package com.test.coupen.service;

import com.test.coupen.auth.AuthResponse;
import com.test.coupen.auth.SignupRequest;
import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.entity.OtpEntity;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.OtpRepository;
import com.test.coupen.repository.UserRepository;
import org.apache.coyote.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String EMAIL = "asha@example.com";

    @Mock
    private OtpRepository otpRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private BackgroundMailer mailer;

    @InjectMocks
    private AuthService service;

    private void savedCode(String code) {
        OtpEntity otp = new OtpEntity();
        otp.setId(7L);
        otp.setEmail(EMAIL);
        otp.setOtpCode(code);
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        when(otpRepository.findTopByEmailAndUsedFalseOrderByCreatedAtDesc(EMAIL)).thenReturn(Optional.of(otp));
    }

    @Test
    void sendOtp_savesASixDigitCodeForTheEmail() throws BadRequestException {
        String code = service.sendOtp(" Asha@Example.com ");

        assertTrue(code.matches("\\d{6}"), code);
        ArgumentCaptor<OtpEntity> saved = ArgumentCaptor.forClass(OtpEntity.class);
        verify(otpRepository).save(saved.capture());
        assertEquals(EMAIL, saved.getValue().getEmail());
        assertEquals(code, saved.getValue().getOtpCode());
        // Handed to the background mailer, so that the visitor does not wait for the mail server.
        ArgumentCaptor<BackgroundMailer.Mail> mail = ArgumentCaptor.forClass(BackgroundMailer.Mail.class);
        verify(mailer).send(eq("sign-in code"), mail.capture());
        assertEquals(EMAIL, mail.getValue().to()[0]);
        assertTrue(mail.getValue().text().contains(code));
    }

    @Test
    void sendOtp_twiceInARow_isRefusedAndTheFirstCodeKeepsWorking() {
        when(otpRepository.countByEmailAndCreatedAtAfter(eq(EMAIL), any())).thenReturn(1L);

        assertThrows(TooManyRequestsException.class, () -> service.sendOtp(EMAIL));
        verify(otpRepository, never()).invalidateAllForEmail(any());
        verify(otpRepository, never()).save(any());
    }

    @Test
    void sendOtp_afterFiveCodesInAnHour_isRefused() {
        when(otpRepository.countByEmailAndCreatedAtAfter(eq(EMAIL), any()))
                .thenReturn(0L, (long) AuthService.MAX_CODES_PER_HOUR);

        assertEquals(3600, assertThrows(TooManyRequestsException.class, () -> service.sendOtp(EMAIL)).getRetryAfterSeconds());
        verify(otpRepository, never()).save(any());
    }

    @Test
    void verifyOtp_rightCode_isUsedUp() throws BadRequestException {
        savedCode("123456");
        when(otpRepository.countAttempt(7L, AuthService.MAX_TRIES_PER_CODE)).thenReturn(1);
        when(otpRepository.markUsed(7L)).thenReturn(1);

        assertTrue(service.verifyOtp(EMAIL, " 123456 "));
        verify(otpRepository).markUsed(7L);
    }

    @Test
    void verifyOtp_wrongCode_countsTheTry() {
        savedCode("123456");
        when(otpRepository.countAttempt(7L, AuthService.MAX_TRIES_PER_CODE)).thenReturn(1);

        assertThrows(BadRequestException.class, () -> service.verifyOtp(EMAIL, "000000"));
        verify(otpRepository).countAttempt(7L, AuthService.MAX_TRIES_PER_CODE);
        verify(otpRepository, never()).markUsed(any());
    }

    @Test
    @DisplayName("after too many wrong codes even the right one is refused")
    void verifyOtp_usedUpCode_isRefused() {
        savedCode("123456");
        when(otpRepository.countAttempt(7L, AuthService.MAX_TRIES_PER_CODE)).thenReturn(0);

        BadRequestException refused = assertThrows(BadRequestException.class, () -> service.verifyOtp(EMAIL, "123456"));
        assertTrue(refused.getMessage().startsWith("Too many wrong codes"));
        verify(otpRepository, never()).markUsed(any());
    }

    @Test
    @DisplayName("the same code sent twice at once signs in one of them")
    void verifyOtp_usedByAnotherRequest_isRefused() {
        savedCode("123456");
        when(otpRepository.countAttempt(7L, AuthService.MAX_TRIES_PER_CODE)).thenReturn(1);
        when(otpRepository.markUsed(7L)).thenReturn(0);

        assertThrows(BadRequestException.class, () -> service.verifyOtp(EMAIL, "123456"));
    }

    @Test
    void signup_givesNoCoupon() throws BadRequestException {
        SignupRequest request = new SignupRequest();
        request.setFirstName("Asha");
        request.setEmail(EMAIL);
        request.setPhone("9876543210");

        AuthResponse response = service.signup(request);

        assertTrue(response.isSuccess());
        assertNull(response.getCoupon());
        ArgumentCaptor<UserEntity> saved = ArgumentCaptor.forClass(UserEntity.class);
        verify(userRepository).save(saved.capture());
        assertNull(saved.getValue().getCoupenCode());
    }
}
