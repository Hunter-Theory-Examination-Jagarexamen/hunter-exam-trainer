package com.hunterexam.backend.validation;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordValidatorTest {

    private final PasswordValidator validator = new PasswordValidator();

    @Test
    void acceptsPasswordsWithinTheLimits() {
        assertTrue(validator.isValid("a".repeat(8), null));
        assertTrue(validator.isValid("a".repeat(72), null));
        assertTrue(validator.isValid("é".repeat(36), null)); // 72 bytes: é is 2 bytes in UTF-8
    }

    @Test
    void rejectsTooShortOrTooLongPasswords() {
        assertFalse(validator.isValid("a".repeat(7), null));
        assertFalse(validator.isValid("a".repeat(73), null));
        assertFalse(validator.isValid("é".repeat(37), null)); // 37 characters, but 74 bytes
    }
}
