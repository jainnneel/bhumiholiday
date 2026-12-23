package com.test.coupen.service;

import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.entity.LoginSessionEntity;
import com.test.coupen.repository.LoginSessionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginSessionServiceTest {

    @Mock
    private LoginSessionRepository repository;

    private LoginSessionService service;

    @BeforeEach
    void setUp() {
        service = new LoginSessionService(repository, 30);
    }

    @Test
    @DisplayName("start stores only a hash of the token, for 30 days, with the email normalised")
    void start_storesHashNotToken() {
        String token = service.start("  Asha@Example.com ");

        ArgumentCaptor<LoginSessionEntity> saved = ArgumentCaptor.forClass(LoginSessionEntity.class);
        verify(repository).save(saved.capture());
        assertEquals("asha@example.com", saved.getValue().getEmail());
        assertNotEquals(token, saved.getValue().getTokenHash());
        assertEquals(LoginSessionService.sha256(token), saved.getValue().getTokenHash());
        assertTrue(saved.getValue().getExpiresAt().isAfter(LocalDateTime.now().plusDays(29)));
        assertTrue(saved.getValue().getExpiresAt().isBefore(LocalDateTime.now().plusDays(31)));
    }

    @Test
    void start_givesEverySignInItsOwnToken() {
        assertNotEquals(service.start("asha@example.com"), service.start("asha@example.com"));
        verify(repository, times(2)).save(any());
    }

    @Test
    void requireEmail_knownToken_returnsItsEmail() {
        LoginSessionEntity session = new LoginSessionEntity();
        session.setEmail("asha@example.com");
        when(repository.findByTokenHashAndExpiresAtAfter(eq(LoginSessionService.sha256("abc")), any()))
                .thenReturn(Optional.of(session));

        assertEquals("asha@example.com", service.requireEmail("Bearer abc"));
    }

    @Test
    void requireEmail_unknownOrExpiredToken_isRefused() {
        when(repository.findByTokenHashAndExpiresAtAfter(any(), any())).thenReturn(Optional.empty());

        assertThrows(LoginRequiredException.class, () -> service.requireEmail("Bearer abc"));
    }

    @Test
    void requireEmail_withoutBearerToken_isRefusedWithoutALookup() {
        assertThrows(LoginRequiredException.class, () -> service.requireEmail(null));
        assertThrows(LoginRequiredException.class, () -> service.requireEmail(""));
        assertThrows(LoginRequiredException.class, () -> service.requireEmail("asha@example.com"));
        verifyNoInteractions(repository);
    }
}
