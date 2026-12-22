package com.hunterexam.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Represents a single multiple-choice exam question.
 * <p>
 * Belongs to a subject and is used in both practice sessions and mock exams.
 */
@Entity
@Getter
@Setter
@NoArgsConstructor
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String questionText;

    @Column(nullable = false)
    private String optionA;

    @Column(nullable = false)
    private String optionB;

    @Column(nullable = false)
    private String optionC;

    @Column(nullable = false)
    private String optionD;

    // Stores the correct option as a letter: "A", "B", "C", or "D".
    // Column kept as varchar(255) so the migration to letters doesn't need a schema change.
    @Column(nullable = false)
    private String correctAnswer;

    // Optional explanation shown to the user after answering, for learning purposes.
    private String explanation;

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    // When an admin took the question out of use; null while it is active.
    // Archived questions are kept for earlier results, but never picked for new rounds.
    private LocalDateTime archivedAt;

    public boolean isArchived() {
        return archivedAt != null;
    }

}
