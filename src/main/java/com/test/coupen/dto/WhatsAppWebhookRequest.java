package com.test.coupen.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record WhatsAppWebhookRequest(
        String object,
        List<Entry> entry
) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Entry(
            String id,
            List<Change> changes
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Change(
            Value value,
            String field
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Value(
            String messaging_product,
            Metadata metadata,
            List<Contact> contacts,
            List<Message> messages
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Metadata(
            String display_phone_number,
            String phone_number_id
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Contact(
            Profile profile,
            String wa_id,
            String user_id,
            String country_code
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Profile(
            String name
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Message(
            String from,
            String from_user_id,
            String id,
            String timestamp,
            Text text,
            String from_logical_id,
            String type
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Text(
            String body
    ) {
    }
}