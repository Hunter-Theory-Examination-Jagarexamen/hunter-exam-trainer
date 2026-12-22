package com.hunterexam.backend.dto;

import jakarta.validation.constraints.NotNull;

/** Request body for {@code PATCH /api/admin/questions/{id}/archived}: true archives, false restores. */
public record QuestionArchivedRequest(
        @NotNull(message = "Archived is required") Boolean archived
) {
}
