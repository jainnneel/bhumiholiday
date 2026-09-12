package com.test.coupen.ai.tool.flight;

import java.util.Optional;

/**
 * Turns free-text a customer typed ("Delhi", "delhi airport", "DEL") into the provider
 * airport label the flight search API requires.
 */
public interface AirportResolver {

    /**
     * @param keyword free-text city / airport / IATA code
     * @return the best match, or empty when the provider returned nothing usable
     * @throws java.io.IOException when the upstream lookup itself fails
     */
    Optional<Airport> resolve(String keyword) throws java.io.IOException;
}
