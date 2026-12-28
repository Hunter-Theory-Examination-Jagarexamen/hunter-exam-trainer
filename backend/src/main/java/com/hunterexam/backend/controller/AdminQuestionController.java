package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.MockExamSupplyResponse;
import com.hunterexam.backend.dto.QuestionArchivedRequest;
import com.hunterexam.backend.dto.QuestionRequest;
import com.hunterexam.backend.dto.QuestionSearchResponse;
import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.service.ExamService;
import com.hunterexam.backend.service.QuestionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;

/** Question management, protected by the admin path security rule. */
@RestController
@RequestMapping("/api/admin/questions")
public class AdminQuestionController {
    private final QuestionService questionService;
    private final ExamService examService;

    public AdminQuestionController(QuestionService questionService, ExamService examService) {
        this.questionService = questionService;
        this.examService = examService;
    }

    /**
     * Searches the question bank, newest first, one page at a time. The
     * questions include the correct answer; participants get questions without it
     * from the practice and mock exam endpoints.
     *
     * @param subjectId only this subject; left out, all subjects
     * @param search    only questions containing this text; left out, every question
     * @param archived  only archived ({@code true}) or active ({@code false})
     *                  questions; left out, both
     * @param page      the page number, starting at 0
     */
    @GetMapping
    public QuestionSearchResponse search(
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean archived,
            @RequestParam(defaultValue = "0") int page
    ) {
        return questionService.search(subjectId, search, archived, page);
    }

    /**
     * Returns one question, including the correct answer, so another page
     * (e.g. a feedback report) can open it in the editor. Unknown id gives 404.
     */
    @GetMapping("/{id}")
    public Question getOne(@PathVariable Long id) {
        return questionService.findById(id);
    }

    /** How many questions a mock exam can pick from now, and how many it needs. */
    @GetMapping("/mock-exam-supply")
    public MockExamSupplyResponse getMockExamSupply() {
        return examService.getQuestionSupply();
    }

    @PostMapping
    public ResponseEntity<Question> create(@Valid @RequestBody QuestionRequest request) {
        Question question = questionService.create(request);
        return ResponseEntity.created(URI.create("/api/admin/questions/" + question.getId()))
                .body(question);
    }

    @PutMapping("/{id}")
    public Question update(@PathVariable Long id, @Valid @RequestBody QuestionRequest request) {
        return questionService.update(id, request);
    }

    /** Archives a question, or restores it, and returns it. Unknown id gives 404. */
    @PatchMapping("/{id}/archived")
    public Question setArchived(@PathVariable Long id, @Valid @RequestBody QuestionArchivedRequest request) {
        return questionService.setArchived(id, request.archived());
    }

    /** Deletes a question that has never been used in a round; a used one gives 409. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        questionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
