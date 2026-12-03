package com.hunterexam.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Ends mock exams that are still open after their deadline (tab closed,
 * connection lost, never submitted), so their answers count in the
 * statistics. The work itself is {@link ExamService#endExpiredExams}.
 * <p>
 * Runs once when the backend has started (the deployed backend sleeps when
 * nobody uses it, so exams may have run out meanwhile), and then every
 * 5 minutes while it is awake.
 * <p>
 * Turned off with {@code app.exam-cleanup.enabled=false} (the test profile
 * does this, so the job never ends exams in the middle of a test).
 */
@Component
@EnableScheduling
@ConditionalOnProperty(name = "app.exam-cleanup.enabled", havingValue = "true", matchIfMissing = true)
public class ExpiredExamCleanup {

    private static final Logger log = LoggerFactory.getLogger(ExpiredExamCleanup.class);

    private final ExamService examService;

    public ExpiredExamCleanup(ExamService examService) {
        this.examService = examService;
    }

    /** The run at startup, once the backend is ready. */
    @EventListener(ApplicationReadyEvent.class)
    public void atStartup() {
        endExpiredExams();
    }

    /**
     * The regular run: every 5 minutes, counted from the end of the previous
     * run. The first one waits 5 minutes, since {@link #atStartup} has just run.
     */
    @Scheduled(fixedDelayString = "PT5M", initialDelayString = "PT5M")
    public void everyFiveMinutes() {
        endExpiredExams();
    }

    private void endExpiredExams() {
        int ended = examService.endExpiredExams();
        if (ended > 0) {
            log.info("Ended {} mock exams past their deadline", ended);
        }
    }
}
