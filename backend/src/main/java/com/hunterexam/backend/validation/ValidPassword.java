package com.hunterexam.backend.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * The app's password rule: at least 8 characters and at most 72 UTF-8 bytes.
 * <p>
 * The 72-byte limit comes from BCrypt, which ignores everything after the
 * first 72 bytes. Put this on every request field that sets a new password,
 * so the rule is the same everywhere. A {@code null} value passes; combine
 * with {@code @NotBlank} to make the field required.
 */
@Documented
@Constraint(validatedBy = PasswordValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidPassword {

    String message() default "Password must be at least 8 characters and at most 72 UTF-8 bytes";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
