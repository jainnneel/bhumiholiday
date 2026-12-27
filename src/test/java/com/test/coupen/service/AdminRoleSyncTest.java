package com.test.coupen.service;

import com.test.coupen.entity.UserEntity;
import com.test.coupen.entity.UserRole;
import com.test.coupen.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminRoleSyncTest {

    @Mock
    private AdminAccessService adminAccessService;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AdminRoleSync sync;

    @Test
    @DisplayName("a listed email becomes an admin, with an account if it had none")
    void listedEmail_getsTheRole() {
        when(adminAccessService.configuredEmails()).thenReturn(Set.of("owner@example.com"));
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.empty());

        sync.run(null);

        ArgumentCaptor<UserEntity> saved = ArgumentCaptor.forClass(UserEntity.class);
        verify(userRepository).save(saved.capture());
        assertEquals("owner@example.com", saved.getValue().getEmail());
        assertEquals(UserRole.ADMIN, saved.getValue().getRole());
    }

    @Test
    void emailTakenOffTheList_losesTheRole() {
        UserEntity owner = new UserEntity();
        owner.setEmail("owner@example.com");
        owner.setRole(UserRole.ADMIN);
        UserEntity former = new UserEntity();
        former.setEmail("former@example.com");
        former.setRole(UserRole.ADMIN);
        when(adminAccessService.configuredEmails()).thenReturn(Set.of("owner@example.com"));
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(owner));
        when(userRepository.findByRole("ADMIN")).thenReturn(List.of(owner, former));

        sync.run(null);

        assertEquals(UserRole.TRAVELLER, former.getRole());
        assertEquals(UserRole.ADMIN, owner.getRole());
    }

    @Test
    @DisplayName("an empty list changes nobody, so the site keeps its admin")
    void emptyList_changesNothing() {
        when(adminAccessService.configuredEmails()).thenReturn(Set.of());

        sync.run(null);

        verifyNoInteractions(userRepository);
    }
}
