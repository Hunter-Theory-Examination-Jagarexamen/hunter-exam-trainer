package com.hunterexam.backend.service;

import com.hunterexam.backend.dto.QuestionRequest;
import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.entity.Subject;
import com.hunterexam.backend.exception.ConflictException;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.AttemptQuestionRepository;
import com.hunterexam.backend.repository.QuestionRepository;
import com.hunterexam.backend.repository.SubjectRepository;
import com.hunterexam.backend.repository.projection.QuestionCounts;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QuestionServiceTests {
    @Mock QuestionRepository questions;
    @Mock SubjectRepository subjects;
    @Mock AttemptQuestionRepository attemptQuestions;

    private QuestionRequest request(String answer) {
        return new QuestionRequest("Updated question", "One", "Two", "Three", "Four", answer, "Why", null, 2L);
    }

    @Test
    void createsAndUpdatesAllFieldsWithoutReplacingId() {
        var service = new QuestionService(questions, subjects, attemptQuestions);
        Subject subject = new Subject();
        subject.setId(2L);
        when(subjects.findById(2L)).thenReturn(Optional.of(subject));
        when(questions.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        Question created = service.create(request("A"));
        assertNull(created.getId());
        assertSame(subject, created.getSubject());
        Question existing = new Question();
        existing.setId(7L);
        when(questions.findById(7L)).thenReturn(Optional.of(existing));
        Question updated = service.update(7L, request("B"));
        assertSame(existing, updated);
        assertEquals(7L, updated.getId());
        assertEquals("Updated question", updated.getQuestionText());
        assertEquals("One", updated.getOptionA());
        assertEquals("Two", updated.getOptionB());
        assertEquals("Three", updated.getOptionC());
        assertEquals("Four", updated.getOptionD());
        assertEquals("B", updated.getCorrectAnswer());
        assertEquals("Why", updated.getExplanation());
        assertNull(updated.getImageUrl());
        assertSame(subject, updated.getSubject());
    }


    @Test
    void updateAndDeleteReturnNotFoundForMissingQuestion() {
        var service = new QuestionService(questions, subjects, attemptQuestions);
        assertThrows(NotFoundException.class, () -> service.update(7L, request("One")));
        assertThrows(NotFoundException.class, () -> service.delete(7L));
        assertThrows(NotFoundException.class, () -> service.setArchived(7L, true));
        verify(questions, never()).delete(any());
    }

    @Test
    void archivesAndRestoresAndKeepsTheFirstArchiveDate() {
        var service = new QuestionService(questions, subjects, attemptQuestions);
        var question = new Question();
        when(questions.findById(7L)).thenReturn(Optional.of(question));
        when(questions.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        assertTrue(service.setArchived(7L, true).isArchived());

        var firstDate = LocalDateTime.of(2026, 12, 1, 10, 0);
        question.setArchivedAt(firstDate);
        assertEquals(firstDate, service.setArchived(7L, true).getArchivedAt());

        assertFalse(service.setArchived(7L, false).isArchived());
    }

    @Test
    void searchTreatsTheTypedTextAsPlainText() {
        when(questions.countSearch(any(), any())).thenReturn(new QuestionCounts(0, 0));
        var service = new QuestionService(questions, subjects, attemptQuestions);

        service.search(2L, " 50%_RÄV! ", true, 0);
        verify(questions).search(2L, "%50!%!_räv!!%", true, PageRequest.of(0, 20));

        service.search(null, null, null, 0);
        verify(questions).search(null, "%%", null, PageRequest.of(0, 20));
    }

    @Test
    void searchCountsPagesForTheFilterAndStopsAtTheLastPage() {
        // 41 questions, 20 of them archived, so 21 active.
        when(questions.countSearch(null, "%%")).thenReturn(new QuestionCounts(41, 20));
        var service = new QuestionService(questions, subjects, attemptQuestions);

        assertEquals(3, service.search(null, "", null, 0).totalPages());
        assertEquals(1, service.search(null, "", true, 0).totalPages());

        var active = service.search(null, "", false, 9);
        assertEquals(2, active.totalPages());
        assertEquals(1, active.page());
        assertEquals(21, active.activeCount());
        verify(questions).search(null, "%%", false, PageRequest.of(1, 20));
    }

    @Test
    void refusesToDeleteAUsedQuestion() {
        when(questions.findById(7L)).thenReturn(Optional.of(new Question()));
        when(attemptQuestions.existsByQuestionId(7L)).thenReturn(true);
        var service = new QuestionService(questions, subjects, attemptQuestions);

        assertThrows(ConflictException.class, () -> service.delete(7L));

        verify(questions, never()).delete(any());
    }

    @Test
    void deletesAQuestionThatWasNeverUsed() {
        var question = new Question();
        when(questions.findById(7L)).thenReturn(Optional.of(question));
        new QuestionService(questions, subjects, attemptQuestions).delete(7L);
        verify(questions).delete(question);
    }
}
