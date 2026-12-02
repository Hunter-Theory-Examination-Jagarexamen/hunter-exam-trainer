package com.hunterexam.backend.dto;

import com.hunterexam.backend.validation.ValidPassword;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResetPasswordRequest {

    @NotBlank(message = "Reset token is required")
    @Pattern(regexp = "[A-Za-z0-9_-]{43}", message = "Invalid reset token. Please request a new reset link.")
    private String token;

    @NotBlank(message = "Password is required")
    @ValidPassword
    private String newPassword;
}
