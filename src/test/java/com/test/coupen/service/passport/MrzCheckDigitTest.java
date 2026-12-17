package com.test.coupen.service.passport;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MrzCheckDigitTest {

    /*
     * Fields taken from the ICAO 9303 TD3 specimen (ANNA MARIA ERIKSSON, Utopia), whose
     * published check digits are reproduced here as independent fixtures:
     *
     *   P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<
     *   L898902C36UTO7408122F1204159ZE184226B<<<<<10
     */

    @Test
    @DisplayName("computes the document number digit from the ICAO TD3 specimen")
    void computesSpecimenDocumentNumber() {
        assertEquals(6, MrzCheckDigit.compute("L898902C3"));
    }

    @Test
    @DisplayName("computes the date digits from the ICAO TD3 specimen")
    void computesSpecimenDates() {
        assertEquals(2, MrzCheckDigit.compute("740812"));
        assertEquals(9, MrzCheckDigit.compute("120415"));
    }

    @Test
    @DisplayName("computes the personal number digit from the ICAO TD3 specimen")
    void computesSpecimenPersonalNumber() {
        assertEquals(1, MrzCheckDigit.compute("ZE184226B<<<<<"));
    }

    @Test
    @DisplayName("weights letters as A=10 through Z=35")
    void weightsLettersAboveNine() {
        // B=11 at weight 7, then 9*3 and 4*1 -> 77 + 27 + 4 = 108, so the digit is 8.
        assertEquals(8, MrzCheckDigit.compute("B94"));
    }

    @Test
    @DisplayName("treats filler as zero")
    void treatsFillerAsZero() {
        assertEquals(0, MrzCheckDigit.compute("<<<<<<"));
    }

    @Test
    @DisplayName("accepts filler as the check digit of an unused optional field")
    void acceptsFillerCheckDigitOnEmptyField() {
        assertTrue(MrzCheckDigit.matches("<<<<<<<<<<<<<<", '<'));
        assertTrue(MrzCheckDigit.matches("<<<<<<<<<<<<<<", '0'));
    }

    @Test
    @DisplayName("rejects filler as the check digit of a populated field")
    void rejectsFillerCheckDigitOnPopulatedField() {
        assertFalse(MrzCheckDigit.matches("B9402031<", '<'));
    }

    @Test
    @DisplayName("rejects a non-digit check digit rather than throwing")
    void rejectsNonDigitCheckDigit() {
        assertFalse(MrzCheckDigit.matches("B9402031<", 'X'));
    }

    @Test
    @DisplayName("rejects characters outside the MRZ alphabet")
    void rejectsInvalidCharacters() {
        assertThrows(IllegalArgumentException.class, () -> MrzCheckDigit.compute("B940-031"));
    }
}
