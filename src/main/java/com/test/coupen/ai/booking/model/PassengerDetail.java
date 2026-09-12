package com.test.coupen.ai.booking.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * One traveller's details.
 *
 * @param position 1-based passenger number as shown to the customer
 * @param fullName full name, or null while still unknown
 * @param email    email address, or null while still unknown
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record PassengerDetail(int position, String fullName, String email) {

    public boolean isComplete() {
        return fullName != null && !fullName.isBlank()
                && email != null && !email.isBlank();
    }

    /** Fills in only the fields the customer actually supplied, keeping what is already known. */
    public PassengerDetail mergedWith(PassengerDetail update) {
        if (update == null) {
            return this;
        }
        return new PassengerDetail(
                position,
                update.fullName() != null && !update.fullName().isBlank() ? update.fullName() : fullName,
                update.email() != null && !update.email().isBlank() ? update.email() : email);
    }

    /** What is still outstanding, for the model to ask about precisely. */
    public String missingFieldsLabel() {
        boolean noName = fullName == null || fullName.isBlank();
        boolean noEmail = email == null || email.isBlank();
        if (noName && noEmail) {
            return "full name and email";
        }
        if (noName) {
            return "full name";
        }
        if (noEmail) {
            return "email";
        }
        return null;
    }
}
