package com.test.coupen.dto;

/**
 * What we need for the invoice of a customer who has an account. For the admin only. The name and
 * email are in it so that staff can see whose account it is: the email of a lead is typed by hand.
 */
public record LeadBilling(String name, String email, String phone, String company, String pan, String gst, String address) {
}
