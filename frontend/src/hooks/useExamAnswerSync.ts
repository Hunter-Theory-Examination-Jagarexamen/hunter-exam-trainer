import { useCallback, useEffect, useRef, useState } from "react";
import apiClient from "../api/apiClient";
import { errorStatus, isServerUnreachable } from "../services/apiErrors";

export type AnswerSyncStatus = "saved" | "saving" | "unsaved" | "blocked";

export type WaitForAllSavedResult = "saved" | "timeout";

interface PendingEntry {
    answer: string;
    version: number;
}

interface UseExamAnswerSyncOptions {
    /** Called once when an answer is permanently refused by the server (any 4xx). */
    onRefused?: (questionId: number, reason: "refused") => void;
}

/**
 * Owns the pending-answer queue for a mock exam (#269).
 *
 * - `answers` is the optimistic UI state: what the student sees is what they chose.
 * - `answerStatus` is derived per question; only "unsaved" and "blocked" are
 *   worth showing the student.
 * - `waitForAllSaved(timeoutMs)` resolves once every pending answer is either
 *   saved or permanently refused. Timeout returns `"timeout"`.
 *
 * Network failures are retried (3 s), 4xx are treated as terminal and moved
 * to `blocked`. Only the latest answer per question is ever sent.
 */
export function useExamAnswerSync(
    attemptId: string | null,
    { onRefused }: UseExamAnswerSyncOptions = {},
) {
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [statuses, setStatuses] = useState<Record<string, AnswerSyncStatus>>({});

    const pendingRef = useRef<Record<string, PendingEntry>>({});
    const confirmedRef = useRef<Record<string, string>>({});
    const blockedRef = useRef<Record<string, "refused">>({});
    const versionRef = useRef(0);
    const syncPromiseRef = useRef<Promise<void> | null>(null);
    const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const mountedRef = useRef(true);
    const retryableRef = useRef(true);
    // True after a save failed and a retry is waiting; false once a sync run
    // empties the queue. Pending answers only show as "unsaved" while stalled,
    // so a normal save shows nothing.
    const stalledRef = useRef(false);

    // Mirrors the refs into React state so the UI can render them.
    const flushStatuses = useCallback(() => {
        if (!mountedRef.current) return;
        const next: Record<string, AnswerSyncStatus> = {};
        for (const [id, entry] of Object.entries(pendingRef.current)) {
            next[id] = stalledRef.current ? "unsaved" : "saving";
        }
        for (const id of Object.keys(blockedRef.current)) {
            next[id] = "blocked";
        }
        setStatuses(next);
    }, []);

    const clearRetry = useCallback(() => {
        if (retryTimerRef.current) {
            clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
        }
    }, []);

    // Sends every pending answer once. Resolves when the queue is empty OR
    // when a permanent refusal or a network failure stops the loop.
    const syncOnce = useCallback(async (): Promise<void> => {
        if (syncPromiseRef.current) return syncPromiseRef.current;
        retryableRef.current = true;
        const run = async () => {
            while (attemptId && Object.keys(pendingRef.current).length > 0) {
                const [id, entry] = Object.entries(pendingRef.current)[0];
                if (confirmedRef.current[id] === entry.answer) {
                    if (pendingRef.current[id]?.version === entry.version) {
                        delete pendingRef.current[id];
                        flushStatuses();
                    }
                    continue;
                }
                try {
                    await apiClient(`/api/exam/${attemptId}/answer`, {
                        method: "POST",
                        body: JSON.stringify({ questionId: Number(id), answer: entry.answer }),
                    });
                    confirmedRef.current[id] = entry.answer;
                    if (pendingRef.current[id]?.version === entry.version) {
                        delete pendingRef.current[id];
                        flushStatuses();
                    }
                } catch (err) {
                    const status = errorStatus(err);
                    if (status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429) {
                        delete pendingRef.current[id];
                        blockedRef.current[id] = "refused";
                        retryableRef.current = false;
                        onRefused?.(Number(id), "refused");
                        flushStatuses();
                        return;
                    }
                    // Retryable: leave in pending, flip to "unsaved".
                    stalledRef.current = true;
                    retryableRef.current = isServerUnreachable(err) || status === undefined || status >= 500 || status === 408 || status === 429;
                    flushStatuses();
                    return;
                }
            }
            stalledRef.current = false;
            flushStatuses();
        };
        syncPromiseRef.current = run().finally(() => { syncPromiseRef.current = null; });
        return syncPromiseRef.current;
    }, [attemptId, flushStatuses, onRefused]);

    // Wrapper that schedules a retry when `syncOnce` bailed on a retryable error.

    // Wrapper that schedules a retry when `syncOnce` bailed on a retryable error.
    const requestSync = useCallback(() => {
        if (!attemptId) return;

        // Plain inner function so the retry loop isn't a self-referencing useCallback.
        const runSync = () => {
            void syncOnce().then(() => {
                if (Object.keys(pendingRef.current).length === 0) {
                    clearRetry();
                    return;
                }
                if (retryableRef.current && mountedRef.current && !retryTimerRef.current) {
                    retryTimerRef.current = setTimeout(() => {
                        retryTimerRef.current = null;
                        runSync();
                    }, 3000);
                }
            });
        };

        runSync();
    }, [attemptId, clearRetry, syncOnce]);

    // Online listener: retry immediately when connectivity returns.
    useEffect(() => {
        mountedRef.current = true;
        const online = () => {
            clearRetry();
            requestSync();
        };
        window.addEventListener("online", online);
        return () => {
            mountedRef.current = false;
            window.removeEventListener("online", online);
            clearRetry();
        };
    }, [clearRetry, requestSync]);

    const recordAnswer = useCallback((questionId: number, answer: string) => {
        versionRef.current += 1;
        const id = String(questionId);
        pendingRef.current[id] = { answer, version: versionRef.current };
        delete blockedRef.current[id];
        setAnswers(prev => ({ ...prev, [id]: answer }));
        flushStatuses();
        requestSync();
    }, [flushStatuses, requestSync]);

    const dismissBlocked = useCallback((questionId: number) => {
        delete blockedRef.current[String(questionId)];
        flushStatuses();
    }, [flushStatuses]);

    const waitForAllSaved = useCallback(async (timeoutMs: number): Promise<WaitForAllSavedResult> => {
        // Kick a sync in case nothing is scheduled.
        requestSync();
        if (Object.keys(pendingRef.current).length === 0) return "saved";
        return new Promise<WaitForAllSavedResult>((resolve) => {
            const deadline = setTimeout(() => {
                cleanup();
                resolve("timeout");
            }, timeoutMs);
            const cleanup = () => {
                clearTimeout(deadline);
            };
            const poll = () => {
                if (Object.keys(pendingRef.current).length === 0) {
                    cleanup();
                    resolve("saved");
                    return;
                }
                setTimeout(poll, 200);
            };
            poll();
        });
    }, [requestSync]);

    return {
        answers,
        statuses,
        recordAnswer,
        dismissBlocked,
        waitForAllSaved,
        pendingCount: Object.values(statuses).filter(s => s === "unsaved" || s === "saving").length,
        blockedCount: Object.values(statuses).filter(s => s === "blocked").length,
    };
}
