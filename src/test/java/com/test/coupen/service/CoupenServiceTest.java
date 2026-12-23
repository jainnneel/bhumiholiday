package com.test.coupen.service;

import com.test.coupen.entity.CoupenEntity;
import com.test.coupen.repository.CoupenRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CoupenServiceTest {

    @Mock
    private CoupenRepository coupenRepository;

    @InjectMocks
    private CoupenService coupenService;

    @ParameterizedTest
    @ValueSource(strings = {"bhx3k9a", "BHX3K9A", "  BhX3k9a "})
    @DisplayName("an existing code is valid in any letter case and with spaces around it")
    void acceptsExistingCode(String typed) {
        when(coupenRepository.findByCoupenCode("bhx3k9a")).thenReturn(List.of(new CoupenEntity()));

        assertTrue(coupenService.isValidCoupenCode(typed));
    }

    @Test
    @DisplayName("an unknown code is not valid")
    void rejectsUnknownCode() {
        when(coupenRepository.findByCoupenCode("nope")).thenReturn(List.of());

        assertFalse(coupenService.isValidCoupenCode("NOPE"));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   ", "null"})
    @DisplayName("an empty code, or the word the search uses for \"no coupon\", is not valid")
    void rejectsEmptyCodeWithoutLookup(String typed) {
        assertFalse(coupenService.isValidCoupenCode(typed));
        verifyNoInteractions(coupenRepository);
    }
}
