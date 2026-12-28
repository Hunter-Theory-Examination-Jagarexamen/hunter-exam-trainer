package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.AdminResetLinkResponse;
import com.hunterexam.backend.dto.DeleteAccountRequest;
import com.hunterexam.backend.dto.UpdateUserRoleRequest;
import com.hunterexam.backend.dto.UserProgressResponse;
import com.hunterexam.backend.dto.UserSummaryResponse;
import com.hunterexam.backend.service.AccountDeletionService;
import com.hunterexam.backend.service.AdminService;
import com.hunterexam.backend.service.PasswordResetService;
import com.hunterexam.backend.service.UserRoleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * The admin pages for users: the list, one user's progress, and changes to
 * their accounts. The {@code /api/admin/**} rule in SecurityConfig
 * already restricts this to admins; no extra annotation needed.
 */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final AdminService adminService;
    private final AccountDeletionService accountDeletionService;
    private final UserRoleService userRoleService;
    private final PasswordResetService passwordResetService;

    public AdminUserController(AdminService adminService,
                               AccountDeletionService accountDeletionService,
                               UserRoleService userRoleService,
                               PasswordResetService passwordResetService) {
        this.adminService = adminService;
        this.accountDeletionService = accountDeletionService;
        this.userRoleService = userRoleService;
        this.passwordResetService = passwordResetService;
    }

    /** Returns every user (admins first, then participants) as a light list of names. */
    @GetMapping
    public ResponseEntity<List<UserSummaryResponse>> getUsers() {
        return ResponseEntity.ok(adminService.getUsers());
    }

    /**
     * Returns progress for one user (participant or admin). Unknown id
     * answers 404.
     *
     * @param id id of the user to show
     */
    @GetMapping("/{id}")
    public ResponseEntity<UserProgressResponse> getUserProgress(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUserProgress(id));
    }

    /**
     * Deletes a participant account. Admin accounts cannot be deleted here
     * (403 {@code AccessDeniedException}); they must delete themselves.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteParticipant(@PathVariable Long id,
                                  Authentication authentication,
                                  @Valid @RequestBody DeleteAccountRequest request) {
        accountDeletionService.deleteParticipantAsAdmin(id, authentication.getName(), request.password());
    }

    /**
     * Promotes a participant to administrator or demotes an administrator to
     * participant. Unknown id answers 404, a wrong password when demoting
     * yourself 400, a change that is not allowed (last administrator, role
     * already the requested one) 409.
     * <p>
     * The acting administrator comes from the JWT, so the request body can
     * only ever name the target and the wanted role.
     *
     * @param id             id of the user to change
     * @param authentication the logged-in administrator
     * @param request        the wanted role ({@code ADMIN} or {@code PARTICIPANT}),
     *                       plus the caller's password when demoting themselves
     * @return the user's name and new role
     */
    @PutMapping("/{id}/role")
    public ResponseEntity<UserSummaryResponse> updateUserRole(
            @PathVariable Long id,
            Authentication authentication,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        return ResponseEntity.ok(
                userRoleService.changeRole(id, request.getRole(), authentication.getName(), request.getPassword()));
    }

    /**
     * Creates a one-time password reset link for the administrator to pass on
     * when the reset email does not reach the user. The link expires after 30
     * minutes and replaces any link the user already has. Unknown id answers
     * 404, an account without password login 400.
     *
     * @param id id of the user who needs a new password
     * @return the link and when it expires
     */
    @PostMapping("/{id}/password-reset-link")
    public ResponseEntity<AdminResetLinkResponse> createPasswordResetLink(@PathVariable Long id) {
        return ResponseEntity.ok(passwordResetService.createAdminResetLink(id));
    }
}
