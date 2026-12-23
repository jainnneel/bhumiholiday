package com.test.coupen.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "tickets")
@Data
public class TicketEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String flightName;
    private String route;
    private String pnr;
    private String email;

    @Column(columnDefinition="bytea")
    private byte[] pdfBlob;

    private LocalDateTime ticketGeneratedAt;

    // Trip details for My Trips. Empty on tickets made before these columns existed.
    private LocalDate travelDate;
    /** Local time at the departure airport, "HH:mm". */
    private String departureTime;
    /** Local time at the arrival airport, "HH:mm". */
    private String arrivalTime;
    private String fromCity;
    private String toCity;
    /** Airline with flight numbers, e.g. "IndiGo (6E-123)". */
    private String flightLabel;
}
