package com.hunterexam.backend.repository;

import com.hunterexam.backend.entity.Role;
import com.hunterexam.backend.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(showSql = false)
@ActiveProfiles("test")
class UserRepositoryTests {

    @Autowired UserRepository users;

    @BeforeEach
    void setUp() {
        users.deleteAll();
        saveUser("Active Participant", "active-participant@example.test", Role.PARTICIPANT, true);
        saveUser("Inactive Participant", "inactive-participant@example.test", Role.PARTICIPANT, false);
        saveUser("Admin", "admin@example.test", Role.ADMIN, true);
    }

    private void saveUser(String fullName, String email, Role role, boolean passwordLoginEnabled) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPassword("irrelevant-for-counting");
        user.setRole(role);
        user.setPasswordLoginEnabled(passwordLoginEnabled);
        user.setCreatedAt(LocalDateTime.now());
        users.saveAndFlush(user);
    }

    @Test
    void countByRoleCountsParticipantsThatCannotUsePasswordLogin() {
        assertEquals(2, users.countByRole(Role.PARTICIPANT));
    }

    @Test
    void countByRoleKeepsAdminsOutOfTheParticipantCount() {
        assertEquals(1, users.countByRole(Role.ADMIN));
    }
}
