package com.hunterexam.backend.controller;

import com.hunterexam.backend.dto.AdminStatsResponse;
import com.hunterexam.backend.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Counts for the admin pages' navigation, protected by the admin path security rule. */
@RestController
@RequestMapping("/api/admin/stats")
public class AdminStatsController {

    private final AdminService adminService;

    public AdminStatsController(AdminService adminService) {
        this.adminService = adminService;
    }

    /**
     * Returns the number of unhandled feedback items, shown on the feedback tab.
     * Protected by the /api/admin/** ADMIN rule in SecurityConfig, so an
     * authenticated participant receives 403 and an anonymous request 401.
     *
     * @return the admin counts
     */
    @GetMapping
    public ResponseEntity<AdminStatsResponse> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }
}
