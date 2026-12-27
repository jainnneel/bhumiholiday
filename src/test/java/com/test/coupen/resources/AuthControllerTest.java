package com.test.coupen.resources;

import com.test.coupen.auth.AuthResponse;
import com.test.coupen.auth.LoginRequiredException;
import com.test.coupen.auth.TooManyRequestsException;
import com.test.coupen.service.AuthService;
import com.test.coupen.service.LoginSessionService;
import com.test.coupen.service.RequestLimiter;
import org.apache.coyote.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doReturn;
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

    @MockitoBean
    private RequestLimiter requestLimiter;

    @Test
    void sendOtp_tooOften_is429WithAReason() throws Exception {
        when(requestLimiter.allow(any(), any(), anyInt(), any())).thenReturn(true);
        when(authService.sendOtp("asha@example.com")).thenThrow(new TooManyRequestsException("Please wait."));

        mockMvc.perform(post("/auth/send-otp").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Please wait."));
    }

    @Test
    void sendOtp_oneVisitorForManyEmails_isStopped() throws Exception {
        when(requestLimiter.allow(any(), any(), anyInt(), any())).thenReturn(false);

        mockMvc.perform(post("/auth/send-otp").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isTooManyRequests());
        verifyNoInteractions(authService);
    }

    @Test
    void signup_withoutTheEmailBeingVerified_isRefused() throws Exception {
        String form = """
                {"firstName":"Asha","email":"asha@example.com","phone":"9876543210","company":"Asha","pan":"ABCDE1234F","address":"x"}
                """;
        when(loginSessionService.requireEmail(any())).thenThrow(new LoginRequiredException());
        doReturn("asha@example.com").when(loginSessionService).requireEmail("Bearer asha");
        doReturn("other@example.com").when(loginSessionService).requireEmail("Bearer other");
        when(authService.signup(any())).thenReturn(AuthResponse.ok("done"));

        mockMvc.perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(form))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
        mockMvc.perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(form).header("Authorization", "Bearer other"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(authService);

        mockMvc.perform(post("/auth/signup").contentType(MediaType.APPLICATION_JSON).content(form).header("Authorization", "Bearer asha"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
    }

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
