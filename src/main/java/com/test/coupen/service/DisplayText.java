package com.test.coupen.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoField;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Dates, times and places the way the website writes them, for emails, tickets and downloads. */
public final class DisplayText {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter MOMENT = new DateTimeFormatterBuilder().appendPattern("d MMM yyyy, h:mm ")
            .appendText(ChronoField.AMPM_OF_DAY, Map.of(0L, "am", 1L, "pm")).toFormatter(Locale.ENGLISH).withZone(INDIA);
    /** The date as the website sends it with a ticket: "24/12/2026". */
    private static final DateTimeFormatter TICKET_DATE =
            DateTimeFormatter.ofPattern("dd/MM/uuuu").withResolverStyle(ResolverStyle.STRICT);
    /** The flight search writes "01:40 hrs (Non stop)" or "07:15 hrs (2 stops)". */
    private static final Pattern DURATION = Pattern.compile("(\\d{1,2}):(\\d{2}) hrs \\((.+)\\)");

    private DisplayText() {
    }

    /** "28 Dec 2026" */
    public static String day(LocalDate day) {
        return DAY.format(day);
    }

    /** "28 Dec 2026, 9:30 am" in India */
    public static String moment(Instant when) {
        return MOMENT.format(when);
    }

    /** "January 2027" from "2027-01" */
    public static String month(String yearAndMonth) {
        return MONTH.format(YearMonth.parse(yearAndMonth));
    }

    /** "1 hr 40 min, non-stop" from what the flight search returns. Any other text stays as it is. */
    public static String flightTime(String supplied) {
        Matcher parts = DURATION.matcher(supplied == null ? "" : supplied.trim());
        if (!parts.matches()) {
            return supplied;
        }
        int hours = Integer.parseInt(parts.group(1));
        int minutes = Integer.parseInt(parts.group(2));
        String time = hours == 0 ? minutes + " min" : hours + " hr" + (minutes == 0 ? "" : " " + minutes + " min");
        return time + ", " + (parts.group(3).equalsIgnoreCase("Non stop") ? "non-stop" : parts.group(3));
    }

    /** "Mumbai" from "Mumbai, IN - Chhatrapati Shivaji Maharaj International Airport (BOM)" */
    public static String city(String airportLabel) {
        return airportLabel == null ? null : airportLabel.split(",", 2)[0].trim();
    }

    /** Null when the date is missing or unreadable. */
    public static LocalDate ticketDate(String date) {
        if (date == null) {
            return null;
        }
        try {
            return LocalDate.parse(date.trim(), TICKET_DATE);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    /** The day a flight lands: the next one when it lands earlier on the clock than it leaves. */
    public static LocalDate arrivalDate(LocalDate departure, String leaves, String lands) {
        try {
            return LocalTime.parse(lands).isBefore(LocalTime.parse(leaves)) ? departure.plusDays(1) : departure;
        } catch (DateTimeParseException | NullPointerException e) {
            return departure;
        }
    }
}
