package com.test.coupen.service;

import com.test.coupen.auth.AdminRequiredException;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Decides who is an admin: a signed-in person with the admin role. ADMIN_EMAILS on the server says
 * who gets that role, see {@link AdminRoleSync}. Checked on every admin request, so taking someone
 * off the list and restarting also stops sessions that are already open.
 */
@Service
public class AdminAccessService {

    private final LoginSessionService loginSessionService;
    private final UserRepository userRepository;
    private final Set<String> adminEmails;

    public AdminAccessService(LoginSessionService loginSessionService, UserRepository userRepository,
                              @Value("${app.admin.emails:}") String adminEmails) {
        this.loginSessionService = loginSessionService;
        this.userRepository = userRepository;
        this.adminEmails = Arrays.stream(adminEmails.split(","))
                .map(AdminAccessService::normalise)
                .filter(email -> !email.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }

    /** The emails in ADMIN_EMAILS, in lower case. */
    Set<String> configuredEmails() {
        return adminEmails;
    }

    public boolean isAdmin(String email) {
        if (email == null || email.isBlank()) {
            return false;
        }
        // The list also counts on its own: a failed role update must not lock the owner out.
        return adminEmails.contains(normalise(email))
                || userRepository.findByEmail(normalise(email)).map(user -> user.getRole() == UserRole.ADMIN).orElse(false);
    }

    /**
     * Email of the signed-in admin.
     *
     * @param authorization the Authorization header, null when the request has none
     * @throws com.test.coupen.auth.LoginRequiredException when nobody is signed in
     * @throws AdminRequiredException when the signed-in person is not an admin
     */
    public String requireAdmin(String authorization) {
        String email = loginSessionService.requireEmail(authorization);
        if (!isAdmin(email)) {
            throw new AdminRequiredException();
        }
        return email;
    }

    private static String normalise(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
