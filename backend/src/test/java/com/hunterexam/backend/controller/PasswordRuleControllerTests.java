package com.hunterexam.backend.controller;

import com.hunterexam.backend.service.AccountDeletionService;
import com.hunterexam.backend.service.AuthService;
import com.hunterexam.backend.service.PasswordResetService;
import com.hunterexam.backend.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The password rule (at least 8 characters, at most 72 UTF-8 bytes) is
 * checked on every endpoint that sets a password.
 */
@WebMvcTest(controllers = {AuthController.class, UserController.class})
class PasswordRuleControllerTests extends ControllerTestBase {

    private static final SimpleGrantedAuthority PARTICIPANT = new SimpleGrantedAuthority("ROLE_PARTICIPANT");
    private static final String EMAIL = "student@example.test";

    @MockitoBean AuthService auth;
    @MockitoBean PasswordResetService resets;
    @MockitoBean UserService users;
    @MockitoBean AccountDeletionService deletions;

    private static String changeBody(String newPassword) {
        return "{\"currentPassword\":\"old-password\",\"newPassword\":\"" + newPassword + "\"}";
    }

    @Test
    void changePasswordRejectsTooShortAndBlankPasswords() throws Exception {
        for (String bad : new String[]{"a".repeat(7), " ".repeat(8)}) {
            mvc.perform(put("/api/users/me/password").with(jwt().jwt(j -> j.subject(EMAIL)).authorities(PARTICIPANT))
                            .contentType(MediaType.APPLICATION_JSON).content(changeBody(bad)))
                    .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(users);
    }

    @Test
    void changePasswordAcceptsValidPassword() throws Exception {
        mvc.perform(put("/api/users/me/password").with(jwt().jwt(j -> j.subject(EMAIL)).authorities(PARTICIPANT))
                        .contentType(MediaType.APPLICATION_JSON).content(changeBody("new-password")))
                .andExpect(status().isOk());
        verify(users).changePassword(EMAIL, "old-password", "new-password");
    }

    @Test
    void registerRejectsPasswordOver72Bytes() throws Exception {
        String body = "{\"fullName\":\"Test Student\",\"email\":\"" + EMAIL + "\",\"password\":\"" + "a".repeat(73) + "\"}";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(auth);
    }
}
