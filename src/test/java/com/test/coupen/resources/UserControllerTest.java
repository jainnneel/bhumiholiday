package com.test.coupen.resources;

import com.test.coupen.agency.model.AgentRepository;
import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.entity.CoupenEntity;
import com.test.coupen.entity.UserEntity;
import com.test.coupen.repository.UserRepository;
import com.test.coupen.service.AdminAccessService;
import com.test.coupen.service.CoupenService;
import com.test.coupen.service.LoginSessionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = UserController.class)
@Import(AdminAccessService.class)
@TestPropertySource(properties = "app.admin.emails=owner@example.com")
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private CoupenService coupenService;

    @MockitoBean
    private AgentRepository agentRepository;

    @MockitoBean
    private LoginSessionService loginSessionService;

    @BeforeEach
    void setUp() {
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        doReturn("asha@example.com").when(loginSessionService).requireEmail("Bearer asha");
        doReturn("owner@example.com").when(loginSessionService).requireEmail("Bearer owner");
        UserEntity asha = new UserEntity();
        asha.setEmail("asha@example.com");
        asha.setFirstName("Asha");
        asha.setCoupenCode("bhash1");
        when(userRepository.findByEmail("asha@example.com")).thenReturn(Optional.of(asha));
        CoupenEntity coupon = new CoupenEntity();
        coupon.setCoupenCode("bhash1");
        when(coupenService.getCoupenByCoupenCode("bhash1")).thenReturn(Optional.of(coupon));
    }

    @Test
    @DisplayName("typing someone's email in the address shows nothing without a sign-in")
    void guest_seesNoProfile() throws Exception {
        mockMvc.perform(get("/user/profile").param("email", "asha@example.com")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/user/coupon").param("email", "asha@example.com")).andExpect(status().isUnauthorized());
        verifyNoInteractions(userRepository);
    }

    @Test
    @DisplayName("a signed-in customer gets their own profile and coupon, whatever email they ask for")
    void customer_seesOnlyThemselves() throws Exception {
        mockMvc.perform(get("/user/profile").param("email", "other@example.com").header("Authorization", "Bearer asha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("asha@example.com"))
                .andExpect(jsonPath("$.coupon.coupenCode").value("bhash1"))
                .andExpect(jsonPath("$.admin").value(false));
        mockMvc.perform(get("/user/coupon").param("email", "other@example.com").header("Authorization", "Bearer asha"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.coupenCode").value("bhash1"));
        verify(userRepository, never()).findByEmail("other@example.com");
    }

    @Test
    @DisplayName("the admin can sign in without a customer account")
    void admin_withoutAccount() throws Exception {
        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.empty());

        mockMvc.perform(get("/user/profile").header("Authorization", "Bearer owner"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("owner@example.com"))
                .andExpect(jsonPath("$.admin").value(true));
    }
}
