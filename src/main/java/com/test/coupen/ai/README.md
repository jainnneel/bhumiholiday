# AI WhatsApp Travel Assistant

Natural-language flight search and booking-detail collection over WhatsApp, built on Spring AI.

## Choosing the LLM

One environment variable, no rebuild:

```bash
LLM_PROVIDER=hosted  # default — self-hosted model behind a Cloudflare tunnel
LLM_PROVIDER=groq    # llama-3.3-70b-versatile
LLM_PROVIDER=gemini  # gemini-3-flash-preview
LLM_PROVIDER=local   # Ollama on this machine
```

Each value activates `application-llm-<provider>.properties`, which sets the endpoint, model,
credential variable and provider-specific quirks. Override the model without touching the
profile via `GROQ_MODEL` / `GEMINI_MODEL` / `HOSTED_LLM_MODEL`.

The `hosted` profile reads `HOSTED_LLM_BASE_URL` (the `https://….trycloudflare.com` URL printed by
`cloudflared tunnel --url http://localhost:8080`), `HOSTED_LLM_MODEL` and optional
`HOSTED_LLM_API_KEY`. A quick tunnel gets a new URL on every restart — update the variable.

| | Groq | Gemini |
|---|---|---|
| Endpoint | `api.groq.com/openai/v1/chat/completions` | `generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| Key | `GROQ_API_KEY` | `GEMINI_API_KEY` |
| Default model | `llama-3.3-70b-versatile` | `gemini-3.5-flash` |
| Thought-signature relay | n/a | required for gemini-3 |
| Lenient numeric schema | on (required) | off (not needed) |
| `max-tokens` | 1024 | 8192 |

### Gemini 3 and the thought-signature relay

Gemini 3 attaches an opaque `thought_signature` to every `functionCall` and rejects the follow-up
request if it is not echoed back:

```
HTTP 400 INVALID_ARGUMENT — Function call is missing a thought_signature in functionCall parts.
```

Spring AI 1.0.3's `OpenAiApi.ChatCompletionMessage.ToolCall` is a record of `index`, `id`, `type`
and `function` — there is no field for the signature, so Jackson discards it on the way in and
nothing can send it back. Left alone, **every** tool call fails on its second leg and every
booking conversation degrades to the fallback message.

Rather than fork `OpenAiApi`, the signature is relayed *below* Spring AI, on the raw HTTP JSON:

```
Spring AI  ──build request──►  GeminiThoughtSignatureInterceptor  ──►  Gemini
                                  │ re-attaches signature by tool_call id
Spring AI  ◄──parse response──    │ lifts signature off the response
```

- [`ThoughtSignatureRelay`](llm/gemini/ThoughtSignatureRelay.java) — the JSON transformation, pure
  and unit-tested.
- [`GeminiThoughtSignatureInterceptor`](llm/gemini/GeminiThoughtSignatureInterceptor.java) — buffers
  the response so it can be read twice, and corrects `Content-Length` after a rewrite.
- [`GeminiCompatibilityConfig`](llm/gemini/GeminiCompatibilityConfig.java) — installs it as a
  `RestClientCustomizer`, scoped to the Gemini host so Groq is untouched.

It captures **every** field that is not part of the OpenAI tool-call schema, not a hardcoded
`thought_signature` key — the placement in the compatibility shape is not contractual, and this is
correct whichever form arrives. Against a provider that sends nothing extra it is a no-op.

State is per-thread: Spring AI's non-streaming tool loop runs every leg on one thread and
intermediate tool-call messages never reach chat memory, so nothing needs to outlive the call, and
one customer's signatures can never be attached to another's request. **Streaming is not
supported** — the agent uses `ChatClient#call`; SSE chunks are not reassembled.

Disable with `travel.agent.gemini.relay-thought-signatures=false` (only for debugging the relay —
gemini-3 tool calling then fails). `LlmProviderStartupLogger` logs an error at boot if a
signature-requiring model is configured with the relay off.

Both are reached through the **OpenAI-compatible surface**, not through provider SDKs. That is
the reason switching is a config change: `ChatClient`, the advisors, tool calling, chat memory
and the whole booking flow sit above `OpenAiChatModel` and never learn which vendor answered.
Using `google-genai` directly would have meant reimplementing the agent loop, tool calling and
memory against a second API for no functional gain.

`LlmProviderStartupLogger` prints the resolved endpoint and model at boot, and logs an error if
the provider's key is missing — so a 401 storm is diagnosable from line one of the log.

Note the two `max-tokens` values are not arbitrary: Gemini's flash models spend output budget on
internal reasoning before emitting text, so a 1024 cap can be consumed before any reply exists —
which reaches the customer as the fallback message.

## Flow

```
WhatsApp Cloud API
      │  POST /webhook/test  (raw body + X-Hub-Signature-256)
      ▼
WhatsAppWebhook                     transport only: verify → 200 → hand off
      │
      ▼
DefaultWhatsAppConversationService  @Async: dedupe, reset cmd, media nudge, delivery
      │  ChatMessage (channel-agnostic)
      ▼
TravelAgentChatService              renders system prompt, one ChatClient call
      │
      ▼
ChatClient  ── MessageChatMemoryAdvisor (JDBC, 20-message window)
            └─ tools: every AiTool bean
                  │
                  ▼
            FlightSearchTool  @Tool("searchFlights")
                  │  validate → AirportResolver → delegate
                  ▼
            FlightService.getData()   ← existing search, untouched
                  │
                  ▼
            FlightSearchResult (JSON) back to the LLM
      │
      ▼
LLM writes the final WhatsApp text
      │
      ▼
WhatsAppCloudApiSender
```

There is **no keyword routing**. The model decides whether to call a tool, and whether it has
enough information to do so. Missing origin/destination/date means it asks instead.

## The booking journey

Search is the *start* of a booking, not the end. It continues in the same chat, the same chat
memory, and the same conversation id.

```
searchFlights          → offers stamped with Flight IDs 101, 102 … + nextAction
selectFlight(101)      → selection frozen against the conversation
setPassengerCount(2)   → skipped entirely if the search already stated it
savePassengerDetails() → merges partial records across messages
getBookingSummary()    → flight + passengers + fare/taxes/total + forward-to number
getBookingState()      → read state at any time; used to re-orient after a gap
```

### How the model knows where it is

It doesn't infer it, and it doesn't ask. `TravelAgentChatService` loads the booking state once per
turn and writes it straight into the system prompt as a `BOOKING STATE` block:

```
stage: COLLECTING_PASSENGER_DETAILS
next action: ASK_PASSENGER_DETAILS
selected flight: 101 — IndiGo Delhi->Goa 2026-08-05 08:20-10:30
passengers: 2 (1 with details)
still needed: Passenger 2: full name and email
```

Booking tools return the same `BookingStateView` after they run, so the state is refreshed
mid-turn too. The prompt tells the model to trust it over the transcript.

There is deliberately **no `getBookingState` tool**. It existed, and it was expensive twice over:
its schema rode on every request, and each call was a whole extra round trip — prompt, schemas and
history re-sent — to learn something already loaded server-side. Stating it costs ~60 tokens.

This matters because chat memory is a *sliding window*. Twenty messages in, the message where the
customer picked flight 101 has fallen out of context. If the model were inferring state from the
transcript, the booking would quietly restart. Instead the facts live in
`whatsapp_booking_session` and are restated on every tool call.

So: `BookingSession` (durable facts) and `ChatMemory` (recent wording) are deliberately separate
stores keyed by the same conversation id.

### Why a bare "101" is not a new search

`selectFlight`'s description tells the model that in a chat where options were shown, a bare
number — or "the second one", or "IndiGo wala" — is a selection. No Java branches on the message
text.

### Adding a step (seat, meal, payment)

1. Add fields to `BookingSession`. It serialises as one JSON document, so no migration.
2. Add a value to `BookingStage` and `NextAction`.
3. Add the check to `DefaultBookingSessionService#nextAction` in dependency order.
4. Add an `AiTool` bean and a line to the prompt.

`ChatService`, the webhook and the existing tools stay untouched.

### Tool identity, and why it isn't a parameter

Booking tools take the conversation id from Spring AI's `ToolContext`, set by `ChatService` from
the authenticated channel identity — never as a `@ToolParam`. A tool argument is chosen by the
model, and the model reads customer text; a `conversationId` parameter would be one prompt
injection away from reading someone else's booking. `ToolContractTest` asserts the id never
appears in the generated JSON schema.

## Adding a capability

One file. Nothing else changes — not the chat service, not the webhook.

```java
@Component
public class HotelSearchTool implements AiTool {

    private final HotelService hotelService;   // your existing service

    @Tool(name = "searchHotels", description = "Search available hotels for a city and date range.")
    public HotelSearchResult searchHotels(
            @ToolParam(description = "City name") String city,
            @ToolParam(description = "Check-in date, yyyy-MM-dd") String checkIn,
            @ToolParam(description = "Check-out date, yyyy-MM-dd") String checkOut,
            @ToolParam(required = false, description = "Guests, default 2") Integer guests) {
        ...
    }
}
```

`TravelAgentConfig` injects `List<AiTool>` and registers all of them. Then add a line to
`prompts/travel-agent-system.st` describing when the model should reach for it.

Same pattern for bus, train, booking, cancellation, weather and package tools.

## Configuration

| Property | Source | Notes |
|---|---|---|
| `LLM_PROVIDER` | env | `hosted` (default), `groq`, `gemini` or `local` |
| `HOSTED_LLM_BASE_URL` / `HOSTED_LLM_MODEL` | env | tunnel URL and model name for `hosted` |
| `GROQ_API_KEY` / `GEMINI_API_KEY` | env | required for the selected provider |
| `WHATSAPP_PHONE_NUMBER_ID` | env | Cloud API sender id |
| `WHATSAPP_ACCESS_TOKEN` | env | permanent system-user token |
| `WHATSAPP_VERIFY_TOKEN` | env | Meta subscription handshake |
| `WHATSAPP_APP_SECRET` | env | HMAC signature verification — **required in production** |
| `travel.agent.*` | properties | prompt/brand, timezone, memory window, result caps |
| `travel.agent.booking.forward-to-number` | properties | defaults to `8980345600` |
| `travel.agent.booking.offer-validity-minutes` | properties | how long a quote may be selected |
| `whatsapp.*` | properties | API version, timeouts, payload and message limits |

## Token budget

Groq's free tier allows 12,000 tokens/minute across all requests. A tool-calling turn is **at
least two full requests**, each re-sending the system prompt and every tool schema — so fixed
overhead is paid twice or three times per customer message. Measured (≈4 chars/token):

| | Tokens |
|---|---|
| System prompt incl. booking state | ~2,180 |
| Tool schemas — search turn (1 tool) | ~360 |
| Tool schemas — mid-booking (4 tools) | ~980 |
| Tool schemas — all 5 | ~1,110 |

Three things keep this down, all reversible by config:

1. **No `getBookingState` tool** — removes an entire round trip from many turns.
2. **Stage-aware tool selection** (`StageAwareToolSelector`) — a first-time customer is offered
   one schema, not five. `travel.agent.tools.stage-aware-selection=false` to disable.
3. **`memory.max-messages=8`** — every retained message is re-sent on every leg, and the booking
   facts are not in the transcript anyway.

`PromptBudgetTest` fails the build if the system prompt or a turn's schemas exceed budget —
prompt growth is otherwise invisible until a rate limit surfaces it.

The system prompt is now the single largest item by a wide margin. Splitting it so the
booking-journey section only loads once a booking is underway is the next worthwhile cut.

## Conversation memory

`MessageWindowChatMemory` over `JdbcChatMemoryRepository`, keyed `whatsapp:<phone>`, stored in
`SPRING_AI_CHAT_MEMORY` on the existing PostgreSQL datasource. Durable across restarts and
shared across instances, so the customer's context does not depend on which pod answered.

`spring.ai.chat.memory.repository.jdbc.initialize-schema=always` creates the table on boot.
Switch to `never` once the DDL is owned by your migration tool.

Booking facts live separately in `whatsapp_booking_session` (see "The booking journey"), created
by `ddl-auto=update`.

Customers can send `reset` / `restart` / `clear` to drop their history. That clears the transcript
*and* every `ConversationScopedStore` — including the booking session, so a discarded conversation
does not leave a selected flight behind.

## Guardrails

- **Never invents fares.** The system prompt forbids stating any travel fact not present in a
  tool result, forbids arithmetic on fares, and forbids reusing prices after the route, date or
  passenger count changes.
- **Quotes `totalPayablePrice`**, which already includes coupon logic from `FlightService`.
- **The fare breakdown is derived, never invented.** Base fare comes from the supplier's own
  per-passenger-type figure; taxes are computed as `total − base` so the summary always reconciles
  to the amount charged. When the supplier reports no base fare, both fields are null and the
  prompt shows only the total.
- **A fare is never quoted for a passenger mix it wasn't priced for.** Changing the head count
  after selecting sets `RESEARCH_FOR_NEW_PASSENGER_COUNT` and blocks the summary until a fresh
  search runs. The old number is never scaled.
- **A selection cannot drift.** Flight ids are monotonic per conversation and the chosen fare is
  read from a frozen snapshot, so a later search can never make "101" mean a different flight.
- **Quotes expire.** An offer older than `offer-validity-minutes` (default 30) is refused at
  selection time rather than quoted.
- **Turns are serialised per conversation**, so two rapid messages ("101" then "2 passengers")
  cannot both read the same state and have the second write discard the first.
- **Money is `BigDecimal`**, 2dp `HALF_UP`, end to end. A row whose price will not parse is
  dropped rather than quoted as zero.
- **Failures return data, not exceptions.** `FlightSearchResult.status` distinguishes
  `NO_RESULTS` from `UPSTREAM_ERROR`; the customer-safe fallback text is returned verbatim.
  `TravelAgentChatService` also catches everything and degrades to the same message, so the
  customer always gets a reply.
- **Webhook is authenticated** via `X-Hub-Signature-256` HMAC over the raw body, constant-time
  compared. Payload size is capped.
- **Idempotent**: Meta's redeliveries are suppressed by `message.id`.
- **Async**: the webhook acknowledges immediately; the LLM turn runs on an isolated bounded pool
  so a slow model cannot starve the Tomcat threads serving the booking site.
- **PII**: phone numbers are masked in logs; passenger names and emails are never logged, only
  counted; message bodies only at `DEBUG`.
- **No payment, no confirmation.** The agent produces a summary for the customer to forward to
  the booking team, and the prompt forbids claiming a booking is confirmed, held or ticketed.
- **Prompt injection**: customer profile names are stripped of newlines and length-bounded
  before entering the system prompt, and the prompt tells the model to treat customer text as
  data.

## Known limitations

- **Single-instance dedupe.** `InboundMessageDeduplicator` is a per-JVM LRU. Scaling out needs a
  shared store (Redis `SET NX` on the message id, or a unique-constrained table) behind the same
  interface.
- **24-hour window.** WhatsApp only permits free-form text within 24 hours of the customer's last
  message. Outside it, Meta rejects the send and an approved template is required.
- **One-way economy only**, because that is what `FlightService.getData` supports. The prompt
  makes the model say so rather than silently searching something else.
- **No booking.** The agent searches, collects details and produces a summary. A human completes
  the reservation from the forwarded message; nothing is held or ticketed by this code.
- **The quote can age during detail collection.** Freshness is enforced when the customer selects
  a flight, not again at summary time — refusing after they have typed every passenger's details
  would be worse. The summary carries `fareCapturedAt`, and the booking team confirms the fare.
- **Single-instance turn serialisation.** The per-conversation lock is in-JVM, like the
  deduplicator. The `@Version` column on the session row is the backstop if traffic is ever spread
  across instances before a shared lock is introduced.
