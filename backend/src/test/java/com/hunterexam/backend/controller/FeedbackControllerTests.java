package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.FeedbackRequest;
import com.hunterexam.backend.entity.FeedbackType;
import com.hunterexam.backend.exception.TooManyRequestsException;
import com.hunterexam.backend.service.FeedbackService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = FeedbackController.class)
class FeedbackControllerTests extends ControllerTestBase {

    private static final String EMAIL = "participant@example.test";

    @MockitoBean FeedbackService service;

    private MockHttpServletRequestBuilder postAsParticipant(String body) {
        return post("/api/feedback")
                .with(jwt().jwt(token -> token.subject(EMAIL))
                        .authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    @Test
    void anonymousCannotSendFeedback() throws Exception {
        mvc.perform(post("/api/feedback")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\": \"APP\", \"text\": \"Hej\"}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    void participantSendsAQuestionReport() throws Exception {
        mvc.perform(postAsParticipant("{\"type\": \"QUESTION\", \"text\": \"Fel svar\", \"questionId\": 12}"))
                .andExpect(status().isCreated())
                .andExpect(content().string(""));

        ArgumentCaptor<FeedbackRequest> sent = ArgumentCaptor.forClass(FeedbackRequest.class);
        verify(service).send(eq(EMAIL), sent.capture());
        assertEquals(FeedbackType.QUESTION, sent.getValue().getType());
        assertEquals("Fel svar", sent.getValue().getText());
        assertEquals(12L, sent.getValue().getQuestionId());
    }

    @Test
    void missingTypeOrBlankTextGives400() throws Exception {
        mvc.perform(postAsParticipant("{\"text\": \"Hej\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Feedback type is required"));
        mvc.perform(postAsParticipant("{\"type\": \"APP\", \"text\": \"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Feedback text is required"));
        verifyNoInteractions(service);
    }

    @Test
    void textOverTheMaxLengthGives400() throws Exception {
        String tooLong = "a".repeat(2001);
        mvc.perform(postAsParticipant("{\"type\": \"APP\", \"text\": \"" + tooLong + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Feedback text can be at most 2000 characters"));
        verifyNoInteractions(service);
    }

    @Test
    void dailyLimitGives429() throws Exception {
        doThrow(new TooManyRequestsException("Too much feedback sent today. Please try again tomorrow."))
                .when(service).send(eq(EMAIL), any());

        mvc.perform(postAsParticipant("{\"type\": \"APP\", \"text\": \"Hej\"}"))
                .andExpect(status().isTooManyRequests());
    }
}
