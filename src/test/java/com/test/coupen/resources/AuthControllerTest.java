package com.test.coupen.resources;

import com.test.coupen.service.AuthService;
import com.test.coupen.service.LoginSessionService;
import org.apache.coyote.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
class AuthControllerTest {

    private static final String BODY = "{\"email\":\"asha@example.com\",\"otp\":\"123456\"}";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private LoginSessionService loginSessionService;

    @Test
    void verifyOtp_correctCode_returnsASignInToken() throws Exception {
        when(authService.verifyOtp("asha@example.com", "123456")).thenReturn(true);
        when(loginSessionService.start("asha@example.com")).thenReturn("good-token");

        mockMvc.perform(post("/auth/verify-otp").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.token").value("good-token"));
    }

    @Test
    void verifyOtp_wrongCode_startsNoSession() throws Exception {
        when(authService.verifyOtp("asha@example.com", "123456"))
                .thenThrow(new BadRequestException("Invalid OTP. Please try again."));

        mockMvc.perform(post("/auth/verify-otp").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.token").doesNotExist());
        verifyNoInteractions(loginSessionService);
    }
}
