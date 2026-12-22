package com.hunterexam.backend.service;

import com.hunterexam.backend.dto.QuestionRequest;
import com.hunterexam.backend.dto.QuestionSearchResponse;
import com.hunterexam.backend.entity.Question;
import com.hunterexam.backend.exception.ConflictException;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.AttemptQuestionRepository;
import com.hunterexam.backend.repository.QuestionRepository;
import com.hunterexam.backend.repository.SubjectRepository;
import com.hunterexam.backend.repository.projection.QuestionCounts;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

/** The admin's question management: searching, adding, editing, archiving and deleting. */
@Service
public class QuestionService {

    /** How many questions one page of the admin's question search holds. */
    static final int SEARCH_PAGE_SIZE = 20;

    private final QuestionRepository questionRepository;
    private final SubjectRepository subjectRepository;
    private final AttemptQuestionRepository attemptQuestionRepository;

    public QuestionService(
            QuestionRepository questionRepository,
            SubjectRepository subjectRepository,
            AttemptQuestionRepository attemptQuestionRepository
    ) {
        this.questionRepository = questionRepository;
        this.subjectRepository = subjectRepository;
        this.attemptQuestionRepository = attemptQuestionRepository;
    }

    @Transactional
    public Question create(QuestionRequest request) {
        Question question = new Question();
        applyRequest(question, request);
        return questionRepository.save(question);
    }

    @Transactional
    public Question update(Long id, QuestionRequest request) {
        Question question = findQuestion(id);
        applyRequest(question, request);
        return questionRepository.save(question);
    }

    /**
     * Archives a question (takes it out of use) or restores it.
     * <p>
     * Archiving an archived question changes nothing, so it keeps the date it
     * was first archived.
     *
     * @throws NotFoundException if no question has this id
     */
    @Transactional
    public Question setArchived(Long id, boolean archived) {
        Question question = findQuestion(id);
        if (question.isArchived() != archived) {
            question.setArchivedAt(archived ? LocalDateTime.now() : null);
        }
        return questionRepository.save(question);
    }

    /**
     * Deletes a question for good. Only possible while it has never been part
     * of a practice round or mock exam: earlier results still need it, so a
     * used question can only be archived ({@link #setArchived}).
     *
     * @throws NotFoundException if no question has this id
     * @throws ConflictException if the question has been used in a round
     */
    @Transactional
    public void delete(Long id) {
        Question question = findQuestion(id);
        if (attemptQuestionRepository.existsByQuestionId(id)) {
            throw new ConflictException(
                    "The question has been used in practice or a mock exam. Archive it instead.");
        }
        questionRepository.delete(question);
    }

    /**
     * One question, with the correct answer, for the admin editor.
     *
     * @throws NotFoundException if no question has this id
     */
    public Question findById(Long id) {
        return findQuestion(id);
    }

    /**
     * One page of the admin's question search, newest first. The questions
     * include the correct answer, so only admin endpoints may return them.
     *
     * @param subjectId the subject to search in, or {@code null} for all subjects
     * @param search    the text to look for, in upper or lower case; {@code null}
     *                  or blank matches every question
     * @param archived  {@code true} for archived questions only, {@code false} for
     *                  active ones only, {@code null} for both
     * @param page      the page number, starting at 0. After the last page, the
     *                  last one is returned: the page may have disappeared, e.g.
     *                  when its only question was deleted.
     */
    public QuestionSearchResponse search(Long subjectId, String search, Boolean archived, int page) {
        String pattern = likePattern(search);
        QuestionCounts counts = questionRepository.countSearch(subjectId, pattern);
        long found = archived == null ? counts.total()
                : archived ? counts.archived()
                : counts.active();
        int totalPages = Math.ceilDiv((int) found, SEARCH_PAGE_SIZE);
        int existingPage = Math.min(page, Math.max(0, totalPages - 1));

        List<Question> questions = questionRepository.search(
                subjectId, pattern, archived, PageRequest.of(existingPage, SEARCH_PAGE_SIZE));
        return new QuestionSearchResponse(questions, existingPage, totalPages,
                counts.total(), counts.active(), counts.archived());
    }

    /**
     * The LIKE pattern for "contains this text". {@code %} and {@code _} are
     * wildcards in LIKE, so the ones the user typed get a {@code !} in front
     * and match themselves. {@code !} goes first, or it would also double the
     * ones just added.
     */
    private static String likePattern(String search) {
        String text = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return "%" + text.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }

    private Question findQuestion(Long id) {
        return questionRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Question not found"));
    }

    private void applyRequest(Question question, QuestionRequest request) {
        // Correct answer format is enforced by @Pattern on QuestionRequest

        // (must be A, B, C, or D). No need to match against option texts.

        var subject = subjectRepository.findById(request.subjectId())
            .orElseThrow(() -> new NotFoundException("Subject not found"));
        question.setQuestionText(request.questionText());
        question.setOptionA(request.optionA());
        question.setOptionB(request.optionB());
        question.setOptionC(request.optionC());
        question.setOptionD(request.optionD());
        question.setCorrectAnswer(request.correctAnswer());
        question.setExplanation(request.explanation());
        question.setImageUrl(request.imageUrl());
        question.setSubject(subject);
    }
}
