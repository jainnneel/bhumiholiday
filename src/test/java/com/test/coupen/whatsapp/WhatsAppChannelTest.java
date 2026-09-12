package com.test.coupen.whatsapp;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.test.coupen.ai.model.AgentReply;
import com.test.coupen.ai.model.ChatMessage;
import com.test.coupen.ai.service.ChatService;
import com.test.coupen.dto.WhatsAppWebhookRequest;
import com.test.coupen.whatsapp.client.WhatsAppMessageSender;
import com.test.coupen.whatsapp.config.WhatsAppProperties;
import com.test.coupen.whatsapp.mapper.WhatsAppMessageMapper;
import com.test.coupen.whatsapp.security.WhatsAppSignatureVerifier;
import com.test.coupen.whatsapp.service.DefaultWhatsAppConversationService;
import com.test.coupen.whatsapp.support.InboundMessageDeduplicator;
import com.test.coupen.whatsapp.support.PhoneNumbers;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class WhatsAppChannelTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    private static final String TEXT_PAYLOAD = """
            {"object":"whatsapp_business_account","entry":[{"id":"1","changes":[{"field":"messages",
            "value":{"messaging_product":"whatsapp","metadata":{"display_phone_number":"911111111111",
            "phone_number_id":"555"},"contacts":[{"profile":{"name":"Neel"},"wa_id":"919876543210"}],
            "messages":[{"from":"919876543210","id":"wamid.ABC","timestamp":"1730000000",
            "text":{"body":"Bhai kal Delhi se Goa ki cheapest flight dikha"},"type":"text"}]}}]}]}
            """;

    private static final String STATUS_ONLY_PAYLOAD = """
            {"object":"whatsapp_business_account","entry":[{"id":"1","changes":[{"field":"messages",
            "value":{"messaging_product":"whatsapp","metadata":{"phone_number_id":"555"},
            "statuses":[{"id":"wamid.ABC","status":"delivered"}]}}]}]}
            """;

    private static final String IMAGE_PAYLOAD = """
            {"object":"whatsapp_business_account","entry":[{"id":"1","changes":[{"field":"messages",
            "value":{"messaging_product":"whatsapp","metadata":{"phone_number_id":"555"},
            "messages":[{"from":"919876543210","id":"wamid.IMG","type":"image"}]}}]}]}
            """;

    private WhatsAppWebhookRequest parse(String json) throws Exception {
        return JSON.readValue(json, WhatsAppWebhookRequest.class);
    }

    @Nested
    class Mapper {

        private final WhatsAppMessageMapper mapper = new WhatsAppMessageMapper();

        @Test
        void flattensNestedEnvelopeIntoChatMessage() throws Exception {
            List<ChatMessage> messages = mapper.toChatMessages(parse(TEXT_PAYLOAD));

            assertEquals(1, messages.size());
            ChatMessage message = messages.get(0);
            assertEquals("919876543210", message.senderId());
            assertEquals("Neel", message.senderName());
            assertEquals("Bhai kal Delhi se Goa ki cheapest flight dikha", message.text());
            assertEquals("wamid.ABC", message.externalId());
            assertEquals("whatsapp:919876543210", message.conversationId());
            assertEquals(WhatsAppMessageMapper.CHANNEL, message.channel());
        }

        @Test
        void statusCallbacksProduceNothing() throws Exception {
            assertTrue(mapper.toChatMessages(parse(STATUS_ONLY_PAYLOAD)).isEmpty());
            assertTrue(mapper.unsupportedMessageSenders(parse(STATUS_ONLY_PAYLOAD)).isEmpty());
        }

        @Test
        void nonTextMessagesAreReportedSeparatelyNotFedToTheModel() throws Exception {
            assertTrue(mapper.toChatMessages(parse(IMAGE_PAYLOAD)).isEmpty());
            assertEquals(List.of("919876543210"),
                    mapper.unsupportedMessageSenders(parse(IMAGE_PAYLOAD)));
        }

        @Test
        void nullSafeOnAnEmptyEnvelope() {
            assertTrue(mapper.toChatMessages(null).isEmpty());
            assertTrue(mapper.toChatMessages(
                    new WhatsAppWebhookRequest("whatsapp_business_account", null)).isEmpty());
        }
    }

    @Nested
    class SignatureVerification {

        private WhatsAppSignatureVerifier verifierWithSecret(String secret) {
            WhatsAppProperties properties = new WhatsAppProperties();
            properties.setAppSecret(secret);
            return new WhatsAppSignatureVerifier(properties);
        }

        private String sign(String secret, String body) throws Exception {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return "sha256=" + HexFormat.of()
                    .formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
        }

        @Test
        void acceptsAGenuineSignature() throws Exception {
            var verifier = verifierWithSecret("s3cr3t");
            assertTrue(verifier.isValid(TEXT_PAYLOAD, sign("s3cr3t", TEXT_PAYLOAD)));
        }

        @Test
        void rejectsATamperedBody() throws Exception {
            var verifier = verifierWithSecret("s3cr3t");
            String signature = sign("s3cr3t", TEXT_PAYLOAD);
            assertFalse(verifier.isValid(TEXT_PAYLOAD.replace("Delhi", "Mumbai"), signature));
        }

        @Test
        void rejectsAMissingOrMalformedHeader() {
            var verifier = verifierWithSecret("s3cr3t");
            assertFalse(verifier.isValid(TEXT_PAYLOAD, null));
            assertFalse(verifier.isValid(TEXT_PAYLOAD, "md5=abcd"));
            assertFalse(verifier.isValid(TEXT_PAYLOAD, "sha256=nothex"));
        }

        @Test
        void skipsVerificationWhenNoSecretIsConfigured() {
            var verifier = verifierWithSecret("");
            assertFalse(verifier.isEnabled());
            assertTrue(verifier.isValid(TEXT_PAYLOAD, null));
        }
    }

    @Nested
    class Deduplication {

        @Test
        void redeliveryOfTheSameMessageIdIsSuppressed() {
            var dedupe = new InboundMessageDeduplicator(new WhatsAppProperties());

            assertTrue(dedupe.markIfFirstSeen("wamid.ABC"));
            assertFalse(dedupe.markIfFirstSeen("wamid.ABC"));
            assertTrue(dedupe.markIfFirstSeen("wamid.DEF"));
        }

        @Test
        void messagesWithoutAnIdAreStillProcessed() {
            var dedupe = new InboundMessageDeduplicator(new WhatsAppProperties());
            assertTrue(dedupe.markIfFirstSeen(null));
            assertTrue(dedupe.markIfFirstSeen(""));
        }

        @Test
        void cacheIsBounded() {
            WhatsAppProperties properties = new WhatsAppProperties();
            properties.setDedupeCacheSize(2);
            var dedupe = new InboundMessageDeduplicator(properties);

            dedupe.markIfFirstSeen("a");
            dedupe.markIfFirstSeen("b");
            dedupe.markIfFirstSeen("c");   // evicts "a"

            assertTrue(dedupe.markIfFirstSeen("a"));
            assertFalse(dedupe.markIfFirstSeen("c"));
        }
    }

    @Nested
    class Orchestration {

        private final ChatService chatService = mock(ChatService.class);
        private final WhatsAppMessageSender sender = mock(WhatsAppMessageSender.class);
        private final DefaultWhatsAppConversationService service =
                new DefaultWhatsAppConversationService(chatService, new WhatsAppMessageMapper(),
                        sender, new InboundMessageDeduplicator(new WhatsAppProperties()));

        @Test
        void runsTheAgentOnceAndDeliversItsReply() throws Exception {
            when(chatService.reply(any())).thenReturn(
                    new AgentReply("Cheapest is SpiceJet at 4250", false, 900, 120, 1020, 3400));

            service.handleAsync(parse(TEXT_PAYLOAD));
            service.handleAsync(parse(TEXT_PAYLOAD));   // Meta redelivery

            verify(chatService, times(1)).reply(any());
            verify(sender, times(1)).sendText("919876543210", "Cheapest is SpiceJet at 4250");
        }

        @Test
        void resetCommandClearsMemoryWithoutCallingTheModel() throws Exception {
            String resetPayload = TEXT_PAYLOAD
                    .replace("Bhai kal Delhi se Goa ki cheapest flight dikha", "reset");

            service.handleAsync(parse(resetPayload));

            verify(chatService).resetConversation("whatsapp:919876543210");
            verify(chatService, never()).reply(any());
            verify(sender).sendText(eq("919876543210"), anyString());
        }

        @Test
        void mediaMessageGetsANudgeAndNeverReachesTheModel() throws Exception {
            service.handleAsync(parse(IMAGE_PAYLOAD));

            verify(chatService, never()).reply(any());
            verify(sender).sendText(eq("919876543210"), anyString());
        }

        @Test
        void statusCallbackIsSilentlyIgnored() throws Exception {
            service.handleAsync(parse(STATUS_ONLY_PAYLOAD));

            verify(chatService, never()).reply(any());
            verify(sender, never()).sendText(anyString(), anyString());
        }

        @Test
        void agentFailureStillProducesACustomerReply() throws Exception {
            when(chatService.reply(any()))
                    .thenReturn(AgentReply.degraded("I'm unable to fetch flights right now.", 120));

            service.handleAsync(parse(TEXT_PAYLOAD));

            verify(sender).sendText("919876543210", "I'm unable to fetch flights right now.");
        }
    }

    @Nested
    class Privacy {

        @Test
        void logsNeverCarryAFullMsisdn() {
            assertEquals("********3210", PhoneNumbers.mask("919876543210"));
            assertEquals("unknown", PhoneNumbers.mask(null));
            assertEquals("***", PhoneNumbers.mask("123"));
        }
    }
}
