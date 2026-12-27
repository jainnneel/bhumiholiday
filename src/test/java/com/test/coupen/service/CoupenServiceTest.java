package com.test.coupen.service;

import com.test.coupen.CoupenRequestDto;
import com.test.coupen.CoupenUpdateRequestDto;
import com.test.coupen.entity.CoupenEntity;
import com.test.coupen.entity.DiscountType;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.CoupenRepository;
import com.test.coupen.repository.RangeRepository;
import com.test.coupen.repository.UserRepository;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CoupenServiceTest {

    private static final String ASHA = "asha@example.com";

    @Mock
    private CoupenRepository coupenRepository;

    @Mock
    private RangeRepository rangeRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CoupenService coupenService;

    @ParameterizedTest
    @ValueSource(strings = {"bhx3k9a", "BHX3K9A", "  BhX3k9a "})
    @DisplayName("an existing code is valid in any letter case and with spaces around it")
    void acceptsExistingCode(String typed) {
        when(coupenRepository.findByCoupenCode("bhx3k9a")).thenReturn(List.of(new CoupenEntity()));

        assertTrue(coupenService.isUsableBy(ASHA, typed));
    }

    @Test
    @DisplayName("an unknown code is not valid")
    void rejectsUnknownCode() {
        when(coupenRepository.findByCoupenCode("nope")).thenReturn(List.of());

        assertFalse(coupenService.isUsableBy(ASHA, "NOPE"));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   ", "null"})
    @DisplayName("an empty code, or the word the search uses for \"no coupon\", is not valid")
    void rejectsEmptyCodeWithoutLookup(String typed) {
        assertFalse(coupenService.isUsableBy(ASHA, typed));
        verifyNoInteractions(coupenRepository);
    }

    @Test
    @DisplayName("a coupon given to one customer works for that customer only")
    void personalCoupon_worksOnlyForItsOwner() {
        when(coupenRepository.findByCoupenCode("bhgaj50")).thenReturn(List.of(new CoupenEntity()));
        when(userRepository.existsByCoupenCodeIgnoreCase("BHGAJ50")).thenReturn(true);
        when(userRepository.existsByEmailAndCoupenCodeIgnoreCase("gaj@example.com", "BHGAJ50")).thenReturn(true);

        assertTrue(coupenService.isUsableBy("gaj@example.com", "BHGAJ50"));
        assertFalse(coupenService.isUsableBy(ASHA, "BHGAJ50"));
    }

    private static CoupenEntity coupon(long id, String code) {
        CoupenEntity coupon = new CoupenEntity();
        coupon.setCoupenId(id);
        coupon.setCoupenCode(code);
        return coupon;
    }

    private static UserEntity customer(long id, String email, String code) {
        UserEntity user = new UserEntity();
        user.setId(id);
        user.setEmail(email);
        user.setCoupenCode(code);
        return user;
    }

    private static CoupenUpdateRequestDto change(String code, String ownerEmail) {
        CoupenUpdateRequestDto dto = new CoupenUpdateRequestDto();
        dto.setCoupenCode(code);
        dto.setDiscountType(DiscountType.FLAT);
        dto.setOwnerEmail(ownerEmail);
        return dto;
    }

    @Test
    void update_newCode_keepsThePersonalCouponPersonal() {
        UserEntity gaj = customer(4, "gaj@example.com", "bhgaj50");
        when(coupenRepository.findById(9L)).thenReturn(Optional.of(coupon(9, "bhgaj50")));
        when(userRepository.findByCoupenCodeIgnoreCase("bhgaj50")).thenReturn(List.of(gaj));

        coupenService.updateCoupen(9L, change("BHNEW", null));

        assertEquals("bhnew", gaj.getCoupenCode());
        verify(userRepository).saveAll(List.of(gaj));
    }

    @Test
    void update_withAnOwner_closesTheCouponToEveryoneElse() {
        UserEntity asha = customer(5, ASHA, null);
        when(coupenRepository.findById(9L)).thenReturn(Optional.of(coupon(9, "summer")));
        when(userRepository.findByEmail(ASHA)).thenReturn(Optional.of(asha));

        coupenService.updateCoupen(9L, change("summer", " Asha@Example.com "));

        assertEquals("summer", asha.getCoupenCode());
    }

    @Test
    @DisplayName("a customer who has a coupon does not get a second one, and nothing is changed")
    void update_ownerWithAnotherCoupon_isRefused() {
        when(coupenRepository.findById(9L)).thenReturn(Optional.of(coupon(9, "summer")));
        when(coupenRepository.findByCoupenCode("bhasha")).thenReturn(List.of(coupon(3, "bhasha")));
        when(coupenRepository.findByCoupenCode("summer")).thenReturn(List.of(coupon(9, "summer")));
        when(userRepository.findByEmail(ASHA)).thenReturn(Optional.of(customer(5, ASHA, "bhasha")));

        assertThrows(IllegalArgumentException.class, () -> coupenService.updateCoupen(9L, change("summer", ASHA)));
        assertThrows(IllegalArgumentException.class, () -> coupenService.updateCoupen(9L, change("summer", "nobody@example.com")));
        verify(userRepository, never()).saveAll(any());
        verify(coupenRepository, never()).save(any());
    }

    @Test
    void save_codeInUse_saysSo() {
        when(coupenRepository.findByCoupenCode("summer")).thenReturn(List.of(coupon(9, "summer")));
        CoupenRequestDto dto = new CoupenRequestDto();
        dto.setCoupenCode("SUMMER");

        assertEquals("Another coupon has this code.",
                assertThrows(IllegalArgumentException.class, () -> coupenService.saveCoupen(dto)).getMessage());
    }
}
