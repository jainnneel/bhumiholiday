package com.test.coupen.service;

import com.test.coupen.entity.UserEntity;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.Set;

/**
 * Gives the admin role to the emails in ADMIN_EMAILS at every start, and takes it from anyone no
 * longer listed. With an empty list nothing changes, so a forgotten setting cannot leave the site
 * without an admin.
 */
@Component
@RequiredArgsConstructor
public class AdminRoleSync implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminRoleSync.class);

    private final AdminAccessService adminAccessService;
    private final UserRepository userRepository;

    @Override
    public void run(ApplicationArguments args) {
        Set<String> listed = adminAccessService.configuredEmails();
        if (listed.isEmpty()) {
            log.warn("ADMIN_EMAILS is empty: admin roles stay as they are");
            return;
        }
        for (String email : listed) {
            UserEntity user = userRepository.findByEmail(email).orElseGet(() -> newAccount(email));
            if (user.getRole() != UserRole.ADMIN) {
                user.setRole(UserRole.ADMIN);
                userRepository.save(user);
            }
        }
        for (UserEntity user : userRepository.findByRole(UserRole.ADMIN.name())) {
            if (!listed.contains(user.getEmail())) {
                user.setRole(UserRole.TRAVELLER);
                userRepository.save(user);
            }
        }
        log.info("Admin role given to {} listed email(s)", listed.size());
    }

    /** An admin signs in with a code like everyone else, but never filled in the signup form. */
    private static UserEntity newAccount(String email) {
        UserEntity user = new UserEntity();
        user.setEmail(email);
        user.setFirstName("Admin");
        return user;
    }
}
