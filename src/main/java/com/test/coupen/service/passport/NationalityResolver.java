package com.test.coupen.service.passport;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Turns an ICAO three-letter state code into the nationality as printed on the passport.
 *
 * <p>The document shows a demonym ("INDIAN"), while the machine-readable zone carries the state
 * code ("IND"). Both are returned to the caller: the code is the canonical value to store and
 * match on, the demonym exists so a confirmation screen reads like the document in the
 * traveller's hand.</p>
 *
 * <p>Codes outside the table fall back to the country name resolved from the JDK's ISO data, and
 * finally to the code itself — an unmapped nationality degrades to something still recognisable
 * rather than to null.</p>
 */
public final class NationalityResolver {

    private static final Map<String, String> DEMONYMS = Map.ofEntries(
            Map.entry("IND", "INDIAN"),
            Map.entry("GBR", "BRITISH"),
            Map.entry("USA", "AMERICAN"),
            Map.entry("ARE", "EMIRATI"),
            Map.entry("AUS", "AUSTRALIAN"),
            Map.entry("CAN", "CANADIAN"),
            Map.entry("SGP", "SINGAPOREAN"),
            Map.entry("NPL", "NEPALESE"),
            Map.entry("LKA", "SRI LANKAN"),
            Map.entry("BGD", "BANGLADESHI"),
            Map.entry("PAK", "PAKISTANI"),
            Map.entry("DEU", "GERMAN"),
            Map.entry("FRA", "FRENCH"),
            Map.entry("NZL", "NEW ZEALANDER"),
            Map.entry("ZAF", "SOUTH AFRICAN"),
            Map.entry("MYS", "MALAYSIAN"),
            Map.entry("THA", "THAI"),
            Map.entry("JPN", "JAPANESE"),
            Map.entry("CHN", "CHINESE"),
            Map.entry("SAU", "SAUDI ARABIAN"));

    /** Built once from the JDK's ISO tables; alpha-3 to English country name. */
    private static final Map<String, String> COUNTRY_NAMES = buildCountryNames();

    private NationalityResolver() {
    }

    public static String resolve(String alpha3Code) {
        if (alpha3Code == null || alpha3Code.isBlank()) {
            return null;
        }
        String code = alpha3Code.trim().toUpperCase(Locale.ROOT);
        String demonym = DEMONYMS.get(code);
        if (demonym != null) {
            return demonym;
        }
        String country = COUNTRY_NAMES.get(code);
        return country != null ? country.toUpperCase(Locale.ROOT) : code;
    }

    private static Map<String, String> buildCountryNames() {
        Map<String, String> names = new HashMap<>();
        for (String alpha2 : Locale.getISOCountries()) {
            @SuppressWarnings("deprecation") // Locale.of is Java 19+; this module targets 17.
            Locale locale = new Locale("", alpha2);
            try {
                names.put(locale.getISO3Country(), locale.getDisplayCountry(Locale.ENGLISH));
            } catch (RuntimeException ex) {
                // A handful of codes have no three-letter form in the JDK's tables; skip them.
            }
        }
        return Map.copyOf(names);
    }
}
