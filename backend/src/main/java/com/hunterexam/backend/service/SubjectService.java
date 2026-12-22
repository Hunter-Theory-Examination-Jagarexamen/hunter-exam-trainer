package com.hunterexam.backend.service;

import com.hunterexam.backend.dto.SubjectRequest;
import com.hunterexam.backend.dto.SubjectResponse;
import com.hunterexam.backend.entity.Subject;
import com.hunterexam.backend.exception.NotFoundException;
import com.hunterexam.backend.repository.QuestionRepository;
import com.hunterexam.backend.repository.SubjectRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

/**
 * Handles retrieval of hunter-exam subjects.
 * <p>
 * This service fetches all available subjects along with the number of
 * questions in each, used for the subject selection screen.
 */
@Service
public class SubjectService  {

    private final SubjectRepository subjectRepository;
    private final QuestionRepository questionRepository;

    public SubjectService(
            SubjectRepository subjectRepository,
            QuestionRepository questionRepository)
    {
        this.subjectRepository = subjectRepository;
        this.questionRepository = questionRepository;
    }


    /**
     * Fetches all subjects along with their number of active questions, in a
     * fixed order: oldest first. Without a sort the database may return them
     * in any order, and PostgreSQL moves an edited row last.
     *
     * @return list of subject responses (id, name, description and question count)
     */
    public List<SubjectResponse> findAllSubjects() {

        return subjectRepository.findAll(Sort.by("id"))
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Retrieves a single subject by ID or throws a 404 if not found.
    public SubjectResponse findSubjectById(Long id) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Subject not found with id: " + id));

        return mapToResponse(subject);
    }

    // Creates a new subject category
    public SubjectResponse createSubject(SubjectRequest request) {
        Subject subject = new Subject();
        subject.setName(request.getName());
        subject.setDescription(descriptionOrEmpty(request));
        subject.setIncludedInMockExam(request.isIncludedInMockExam());

        // Save entity to database
        Subject savedSubject = subjectRepository.save(subject);
        return mapToResponse(savedSubject);
    }

    // Updates an existing subject category
    public SubjectResponse updateSubject(Long id, SubjectRequest request) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Subject not found with id: " + id));

        //Update entity fields from request
        subject.setName(request.getName());
        subject.setDescription(descriptionOrEmpty(request));
        subject.setIncludedInMockExam(request.isIncludedInMockExam());

        // Save updated entity to database
        Subject updatedSubject = subjectRepository.save(subject);
        return mapToResponse(updatedSubject);
    }

    // Deletes a subject category by ID
    public void deleteSubject(Long id) {
        if (!subjectRepository.existsById(id)) {
            throw new NotFoundException("Subject not found with id: " + id);
        }

        // Delete entity from database
        subjectRepository.deleteById(id);
    }

    // The description is optional, but the column is not nullable: a missing one is stored as "".
    private static String descriptionOrEmpty(SubjectRequest request) {
        return Objects.requireNonNullElse(request.getDescription(), "");
    }

    // Helper method to map a Subject entity to SubjectResponse DTO
    private SubjectResponse mapToResponse(Subject subject) {
        // Counted separately, since Subject doesn't hold a direct reference to its questions.
        long questionCount = questionRepository.countActiveBySubjectId(subject.getId());
        long archivedQuestionCount = questionRepository.countBySubjectIdAndArchivedAtIsNotNull(subject.getId());

        // Return populated DTO
        return new SubjectResponse(
                subject.getId(),
                subject.getName(),
                subject.getDescription(),
                questionCount,
                archivedQuestionCount,
                subject.isIncludedInMockExam()
        );
    }


}
