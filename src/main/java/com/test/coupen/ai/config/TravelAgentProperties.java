package com.test.coupen.ai.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Tunables for the AI travel agent.
 *
 * <p>Everything here is deliberately externalised so the same artifact can be deployed
 * against different client environments without a rebuild.</p>
 */
@ConfigurationProperties(prefix = "travel.agent")
public class TravelAgentProperties {

    /** Brand name the agent introduces itself with. */
    private String agencyName = "Bhumi Holidays";

    /** IANA zone used to resolve relative dates such as "kal" / "tomorrow". */
    private String timezone = "Asia/Kolkata";

    /** Conversation memory settings. */
    private Memory memory = new Memory();

    /** Flight tool settings. */
    private Flight flight = new Flight();

    /** Booking journey settings. */
    private Booking booking = new Booking();

    /** Tool-calling compatibility settings. */
    private Tools tools = new Tools();

    /** Gemini-specific transport compatibility. */
    private Gemini gemini = new Gemini();

    /** Message returned to the customer whenever a downstream call fails. */
    private String fallbackMessage =
            "I'm unable to fetch flights right now. Please try again in a few minutes.";

    public String getAgencyName() {
        return agencyName;
    }

    public void setAgencyName(String agencyName) {
        this.agencyName = agencyName;
    }

    public String getTimezone() {
        return timezone;
    }

    public void setTimezone(String timezone) {
        this.timezone = timezone;
    }

    public Memory getMemory() {
        return memory;
    }

    public void setMemory(Memory memory) {
        this.memory = memory;
    }

    public Flight getFlight() {
        return flight;
    }

    public void setFlight(Flight flight) {
        this.flight = flight;
    }

    public Booking getBooking() {
        return booking;
    }

    public void setBooking(Booking booking) {
        this.booking = booking;
    }

    public Tools getTools() {
        return tools;
    }

    public void setTools(Tools tools) {
        this.tools = tools;
    }

    public Gemini getGemini() {
        return gemini;
    }

    public void setGemini(Gemini gemini) {
        this.gemini = gemini;
    }

    public static class Gemini {

        /**
         * Relay the {@code thought_signature} Gemini attaches to function calls back on the
         * follow-up request.
         *
         * <p>Mandatory for gemini-3 models: without it every tool call fails with
         * {@code INVALID_ARGUMENT} on its second leg, because Spring AI's OpenAI tool-call type
         * has no field to carry the signature. Harmless on gemini-2.5 and inert for every other
         * provider, since the interceptor is scoped by host.</p>
         */
        private boolean relayThoughtSignatures = true;

        /** Host the relay is scoped to. */
        private String openAiCompatibleHost = "generativelanguage.googleapis.com";

        public boolean isRelayThoughtSignatures() {
            return relayThoughtSignatures;
        }

        public void setRelayThoughtSignatures(boolean relayThoughtSignatures) {
            this.relayThoughtSignatures = relayThoughtSignatures;
        }

        public String getOpenAiCompatibleHost() {
            return openAiCompatibleHost;
        }

        public void setOpenAiCompatibleHost(String openAiCompatibleHost) {
            this.openAiCompatibleHost = openAiCompatibleHost;
        }
    }

    public static class Tools {

        /**
         * Advertise numeric tool parameters as accepting a quoted number as well.
         *
         * <p>Required for Groq + Llama: the provider validates the model's tool call against the
         * schema and returns HTTP 400 when the model emits {@code "adults": "5"}, which Llama does
         * routinely. Turn off only for a provider whose validator rejects union types.</p>
         */
        private boolean lenientNumericSchema = true;

        /**
         * Advertise only the tools the booking can currently use, instead of all of them.
         *
         * <p>Tool schemas are re-sent on every leg of every request, so an unreachable tool is a
         * recurring token cost. Turn off to restore the previous behaviour if the model ever
         * appears stuck for want of a tool.</p>
         */
        private boolean stageAwareSelection = true;

        public boolean isLenientNumericSchema() {
            return lenientNumericSchema;
        }

        public void setLenientNumericSchema(boolean lenientNumericSchema) {
            this.lenientNumericSchema = lenientNumericSchema;
        }

        public boolean isStageAwareSelection() {
            return stageAwareSelection;
        }

        public void setStageAwareSelection(boolean stageAwareSelection) {
            this.stageAwareSelection = stageAwareSelection;
        }
    }

    public String getFallbackMessage() {
        return fallbackMessage;
    }

    public void setFallbackMessage(String fallbackMessage) {
        this.fallbackMessage = fallbackMessage;
    }

    public static class Memory {

        /** {@code jdbc} (durable, multi-instance safe) or {@code in-memory} (dev only). */
        private String type = "jdbc";

        /**
         * Sliding window size. Counts user + assistant messages, so 8 keeps roughly the last
         * four turns.
         *
         * <p>Deliberately small. Every retained message is re-sent on every leg of every
         * request, so this is a direct, recurring token cost — and the facts that matter
         * (selected flight, passenger count, passenger details) are not stored here at all.
         * They live in {@code whatsapp_booking_session} and are restated in the system prompt
         * each turn, so the transcript only has to carry recent conversational phrasing.</p>
         */
        private int maxMessages = 8;

        public String getType() {
            return type;
        }

        public void setType(String type) {
            this.type = type;
        }

        public int getMaxMessages() {
            return maxMessages;
        }

        public void setMaxMessages(int maxMessages) {
            this.maxMessages = maxMessages;
        }
    }

    public static class Booking {

        /** Number the customer is asked to forward the completed summary to. */
        private String forwardToNumber = "8980345600";

        /**
         * How long a quoted fare may be selected for. Fares are live; letting a customer pick a
         * two-hour-old quote means quoting a price that no longer exists.
         */
        private int offerValidityMinutes = 30;

        /**
         * Offers retained per conversation. Older ones are evicted, but ids are never reused, so
         * an expired reference is reported as unknown rather than resolving to another flight.
         */
        private int maxRetainedOffers = 20;

        /** Upper bound on passengers in one booking. */
        private int maxPassengers = 9;

        public String getForwardToNumber() {
            return forwardToNumber;
        }

        public void setForwardToNumber(String forwardToNumber) {
            this.forwardToNumber = forwardToNumber;
        }

        public int getOfferValidityMinutes() {
            return offerValidityMinutes;
        }

        public void setOfferValidityMinutes(int offerValidityMinutes) {
            this.offerValidityMinutes = offerValidityMinutes;
        }

        public int getMaxRetainedOffers() {
            return maxRetainedOffers;
        }

        public void setMaxRetainedOffers(int maxRetainedOffers) {
            this.maxRetainedOffers = maxRetainedOffers;
        }

        public int getMaxPassengers() {
            return maxPassengers;
        }

        public void setMaxPassengers(int maxPassengers) {
            this.maxPassengers = maxPassengers;
        }
    }

    public static class Flight {

        /** How many cheapest options are handed back to the LLM. Caps prompt size. */
        private int maxOptionsReturned = 5;

        /** Reject departure dates further out than this many days. */
        private int maxAdvanceBookingDays = 330;

        /** Hard ceiling on passengers per search, mirrors airline booking limits. */
        private int maxPassengers = 9;

        /** Bound on the airport-lookup cache so a hostile input stream cannot grow it forever. */
        private int airportCacheMaxEntries = 500;

        public int getMaxOptionsReturned() {
            return maxOptionsReturned;
        }

        public void setMaxOptionsReturned(int maxOptionsReturned) {
            this.maxOptionsReturned = maxOptionsReturned;
        }

        public int getMaxAdvanceBookingDays() {
            return maxAdvanceBookingDays;
        }

        public void setMaxAdvanceBookingDays(int maxAdvanceBookingDays) {
            this.maxAdvanceBookingDays = maxAdvanceBookingDays;
        }

        public int getMaxPassengers() {
            return maxPassengers;
        }

        public void setMaxPassengers(int maxPassengers) {
            this.maxPassengers = maxPassengers;
        }

        public int getAirportCacheMaxEntries() {
            return airportCacheMaxEntries;
        }

        public void setAirportCacheMaxEntries(int airportCacheMaxEntries) {
            this.airportCacheMaxEntries = airportCacheMaxEntries;
        }
    }
}
