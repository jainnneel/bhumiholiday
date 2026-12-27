package com.test.coupen.service;

import com.test.coupen.auth.AdminRequiredException;
import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAccessServiceTest {

    @Mock
    private LoginSessionService loginSessionService;

    @Mock
    private UserRepository userRepository;

    @Test
    @DisplayName("an email on the server's list is an admin, whatever its case and spacing")
    void listedEmail_isAdmin() {
        AdminAccessService service = new AdminAccessService(loginSessionService, userRepository, " Owner@Example.com , second@example.com");
        when(loginSessionService.requireEmail("Bearer t")).thenReturn("owner@example.com");

        assertEquals("owner@example.com", service.requireAdmin("Bearer t"));
    }

    @Test
    @DisplayName("the admin role counts, the agent role does not")
    void role_decides() {
        AdminAccessService service = new AdminAccessService(loginSessionService, userRepository, "");
        UserEntity user = new UserEntity();
        when(userRepository.findByEmail("second@example.com")).thenReturn(Optional.of(user));

        assertFalse(service.isAdmin("second@example.com"));
        user.setRole(UserRole.AGENT);
        assertFalse(service.isAdmin("second@example.com"));
        user.setRole(UserRole.ADMIN);
        assertTrue(service.isAdmin("Second@Example.com"));
    }

    @Test
    void customer_isRefused() {
        AdminAccessService service = new AdminAccessService(loginSessionService, userRepository, "owner@example.com");
        when(loginSessionService.requireEmail("Bearer t")).thenReturn("asha@example.com");

        assertThrows(AdminRequiredException.class, () -> service.requireAdmin("Bearer t"));
    }

    @Test
    void guest_isAskedToSignIn() {
        AdminAccessService service = new AdminAccessService(loginSessionService, userRepository, "owner@example.com");
        when(loginSessionService.requireEmail(null)).thenThrow(new LoginRequiredException());

        assertThrows(LoginRequiredException.class, () -> service.requireAdmin(null));
    }

    @ParameterizedTest
    @DisplayName("with an empty list nobody is an admin, not even an empty email")
    @ValueSource(strings = {"", " ", ",", " , "})
    void emptyList_nobodyIsAdmin(String list) {
        AdminAccessService service = new AdminAccessService(loginSessionService, userRepository, list);

        assertFalse(service.isAdmin("owner@example.com"));
        assertFalse(service.isAdmin(""));
        assertFalse(service.isAdmin(null));
    }
}
