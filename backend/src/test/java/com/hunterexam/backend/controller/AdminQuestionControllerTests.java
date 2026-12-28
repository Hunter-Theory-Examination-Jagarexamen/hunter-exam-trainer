package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.MockExamSupplyResponse;
import com.hunterexam.backend.dto.QuestionSearchResponse;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.service.ExamService;
import com.hunterexam.backend.service.QuestionService;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminQuestionController.class)
class AdminQuestionControllerTests extends ControllerTestBase {
    @MockitoBean QuestionService service;
    @MockitoBean ExamService examService;

    private static final String BODY = """
        {"questionText":"Which option?","optionA":"One","optionB":"Two",
         "optionC":"Three","optionD":"Four","correctAnswer":"A","subjectId":1}
        """;

    @Test
    void anonymousAndRegularUsersCannotManageQuestions() throws Exception {
        for (var request : List.of(get("/api/admin/questions"),
                get("/api/admin/questions/mock-exam-supply"),
                post("/api/admin/questions"),
                put("/api/admin/questions/1"), patch("/api/admin/questions/1/archived"),
                delete("/api/admin/questions/1"))) {
            mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(BODY))
                    .andExpect(status().isUnauthorized());
            mvc.perform(request.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_USER"))))
                    .andExpect(status().isForbidden());
        }
        verifyNoInteractions(service);
    }

    @Test
    void adminCanCreateUpdateAndDelete() throws Exception {
        Question question = new Question();
        question.setId(7L);
        when(service.create(any())).thenReturn(question);
        when(service.update(eq(7L), any())).thenReturn(question);
        var admin = jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
        mvc.perform(post("/api/admin/questions").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated()).andExpect(header().string("Location", "/api/admin/questions/7"))
                .andExpect(jsonPath("$.id").value(7));
        mvc.perform(put("/api/admin/questions/7").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/admin/questions/7").with(admin))
                .andExpect(status().isNoContent());
        verify(service).delete(7L);
    }

    @Test
    void adminCanArchiveAndTheAnswerSaysSo() throws Exception {
        Question question = new Question();
        question.setId(7L);
        question.setArchivedAt(LocalDateTime.of(2026, 12, 1, 10, 0));
        when(service.setArchived(7L, true)).thenReturn(question);
        mvc.perform(patch("/api/admin/questions/7/archived")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"archived\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archived").value(true));
    }

    @Test
    void archivingWithoutAValueIsRejected() throws Exception {
        mvc.perform(patch("/api/admin/questions/7/archived")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @Test
    void adminSearchesTheWholeBankWithoutFilters() throws Exception {
        Question question = new Question();
        question.setId(7L);
        question.setCorrectAnswer("A");
        when(service.search(null, null, null, 0))
                .thenReturn(new QuestionSearchResponse(List.of(question), 0, 1, 1, 1, 0));
        mvc.perform(get("/api/admin/questions")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].id").value(7))
                .andExpect(jsonPath("$.questions[0].correctAnswer").value("A"))
                .andExpect(jsonPath("$.totalPages").value(1))
                .andExpect(jsonPath("$.activeCount").value(1));
    }

    @Test
    void adminCanCombineSubjectTextFilterAndPage() throws Exception {
        mvc.perform(get("/api/admin/questions")
                        .param("subjectId", "3").param("search", "räv")
                        .param("archived", "true").param("page", "2")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk());
        verify(service).search(3L, "räv", true, 2);
    }

    @Test
    void adminGetsTheMockExamSupply() throws Exception {
        when(examService.getQuestionSupply()).thenReturn(new MockExamSupplyResponse(69, 70));
        mvc.perform(get("/api/admin/questions/mock-exam-supply")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(69))
                .andExpect(jsonPath("$.required").value(70));
    }

    @Test
    void adminGetsOneQuestionById() throws Exception {
        Question question = new Question();
        question.setId(12L);
        question.setCorrectAnswer("B");
        when(service.findById(12L)).thenReturn(question);
        mvc.perform(get("/api/admin/questions/12")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.correctAnswer").value("B"));
    }

    @Test
    void oneQuestionIsAdminOnlyAndUnknownIdGives404() throws Exception {
        mvc.perform(get("/api/admin/questions/12")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))))
                .andExpect(status().isForbidden());

        when(service.findById(99L)).thenThrow(new NotFoundException("Question not found"));
        mvc.perform(get("/api/admin/questions/99")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidInputBeforeCallingService() throws Exception {
        mvc.perform(post("/api/admin/questions")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
}
