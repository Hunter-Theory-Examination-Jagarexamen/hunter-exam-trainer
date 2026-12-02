import "../../styles/exam.css";
import ExamHeader from "../../components/exam/ExamHeader";
import QuestionPanel from "../../components/exam/QuestionPanel";
import ExamNavigation from "../../components/exam/ExamNavigation";
import ExamOverview from "../../components/exam/ExamOverview";
import LeaveExamDialog from "../../components/exam/LeaveExamDialog";
import { useExamBookmarks } from "../../hooks/useExamBookmarks";
import { useExamAnswerSync } from "../../hooks/useExamAnswerSync";
import type { ExamQuestion } from "../../types/examQuestion.ts";
import { useCallback, useEffect, useRef, useState } from "react";
import { useBlocker, useNavigate } from "react-router-dom";
import apiClient, { ApiError } from "../../api/apiClient.ts";
import { errorStatus } from "../../services/apiErrors.ts";
import { useTranslation } from "react-i18next";

interface ExamStartResponse {
    attemptId: string;
    questions: ExamQuestion[];
}

// How long to wait for pending answers to save before forcing the exam to end.
const GRACE_MS = 120_000;

const Exam = () => {

    const navigate = useNavigate();

    const [attemptId, setAttemptId] = useState<string | null>(null);
    const [questions, setQuestions] = useState<ExamQuestion[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(60 * 60);
    const { t } = useTranslation();

    const [showConfirmModal, setShowConfirmModal] = useState(false);
    // Shown on the page when submitting fails, so the student can read it
    // and try again (#188).
    const [submitError, setSubmitError] = useState<string | null>(null);
    // Shown when a submit is blocked because answers could not be saved in time.
    const [answerSaveError, setAnswerSaveError] = useState<string | null>(null);

    // True while a hand-in is on its way.
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitRequest = useRef(false);
    const [overviewOpen, setOverviewOpen] = useState(false);
    const { bookmarks, toggleBookmark, isBookmarked } = useExamBookmarks(attemptId);

    // The sync logic is now fully encapsulated in this hook.
    const {
        answers,
        statuses,
        recordAnswer,
        waitForAllSaved,
        pendingCount,
        blockedCount,
    } = useExamAnswerSync(attemptId);

    // The start request, shared by both runs of the load effect.
    const startRequest = useRef<Promise<ExamStartResponse> | null>(null);

    // True while the exam runs: from a successful start until it is submitted
    // or abandoned.
    const examActiveRef = useRef(false);

    // Leaving the page while an exam runs (sidebar menu, browser Back, any
    // link) asks first, with "Stay" and "Leave exam" (#186).
    const blocker = useBlocker(({ currentLocation, nextLocation }) =>
        examActiveRef.current && currentLocation.pathname !== nextLocation.pathname
    );

    const [isLeaving, setIsLeaving] = useState(false);
    const [leaveError, setLeaveError] = useState<string | null>(null);
    const [leaveFailed, setLeaveFailed] = useState(false);
    const leaveRequest = useRef(false);

    // Ends the exam on the server without scoring it, then lets the blocked
    // navigation continue. If that fails, stay on the exam and say why (#186).
    const handleLeaveConfirmed = async () => {
        if (leaveRequest.current || !attemptId) {
            return;
        }
        leaveRequest.current = true;
        setIsLeaving(true);
        setLeaveError(null);

        try {
            await apiClient(`/api/exam/${attemptId}/abandon`, { method: "POST" });
            examActiveRef.current = false;
            blocker.proceed?.();
        }
        catch (err) {
            console.error("Failed to abandon exam: ", err);
            const status = errorStatus(err);

            if (status === 409) {
                examActiveRef.current = false;
                blocker.proceed?.();
                return;
            }

            if (status === 401) {
                examActiveRef.current = false;
                return;
            }

            if (leaveFailed) {
                examActiveRef.current = false;
                blocker.proceed?.();
                return;
            }

            setLeaveError(t("exam.leave.failed"));
            setLeaveFailed(true);
        }
        finally {
            leaveRequest.current = false;
            setIsLeaving(false);
        }
    };

    const handleLeaveCancelled = () => {
        setLeaveError(null);
        setLeaveFailed(false);
        blocker.reset?.();
    };

    const submitExam = useCallback(async () => {
        if (submitRequest.current) {
            return;
        }
        submitRequest.current = true;
        setIsSubmitting(true);
        setSubmitError(null);
        setAnswerSaveError(null);

        try {
            // Wait for the hook to flush the pending queue (2s timeout)
            const outcome = await waitForAllSaved(2000);
            if (outcome === "timeout") {
                setAnswerSaveError(t("exam.unsavedSubmit"));
                return;
            }

            const result = await apiClient("/api/exam/submit", {
                method: "POST",
                body: JSON.stringify({ attemptId })
            });

            console.log("Exam result: ", result);
            examActiveRef.current = false;
            navigate("/result", {
                state: {
                    ...result,
                    bookmarkedQuestions: questions.filter(q => bookmarks.has(q.id))
                }
            });
        }
        catch (err) {
            console.error("Failed to submit exam: ", err);

            if (err instanceof ApiError && err.status === 401) {
                examActiveRef.current = false;
                return;
            }

            setSubmitError(t("exam.submitFailed"));
        }
        finally {
            submitRequest.current = false;
            setIsSubmitting(false);
        }
    }, [attemptId, navigate, t, questions, bookmarks, waitForAllSaved]);


    //Load exam questions
    useEffect(() => {
        const fetchExamQuestions = async () => {
            try {
                setIsLoading(true);
                setError("");

                if (!startRequest.current) {
                    startRequest.current = apiClient("/api/exam/start", {
                        method: "POST"
                    });
                }
                const data = await startRequest.current;
                setAttemptId(data.attemptId);
                setQuestions(data.questions);
                examActiveRef.current = true;
            }
            catch (err: unknown) {
                console.error("Failed to load exam questions.", err);
                const errorObj = err as { status?: number; message?: string };
                if (errorObj.status === 409 || (errorObj?.message && errorObj.message.includes("Not enough questions"))) {
                    setError(errorObj.message || t("exam.startNotEnough"));
                } else {
                    setError(t("exam.startError"));
                }
            }
            finally {
                setIsLoading(false);
            }
        };

        void fetchExamQuestions();
    }, [t]);

    // The browser's own prompt (reload, tab close) while an exam is running.
    useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!examActiveRef.current) {
                return;
            }
            event.preventDefault();
            event.returnValue = "";
        };

        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, []);

    // Timer
    useEffect(() => {
        if (timeLeft <= 0) {
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft((previousTime) => Math.max(0, previousTime - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    // Auto-submit when time runs out (or abandon if we can't save in time)
    useEffect(() => {
        if (timeLeft > 0 || questions.length === 0) return;

        let cancelled = false;
        const run = async () => {
            // Wait for pending answers to save within the grace period
            const outcome = await waitForAllSaved(GRACE_MS);
            if (cancelled) return;

            if (outcome === "saved") {
                void submitExam();
                return;
            }

            // Grace exceeded: abandon so backend counts whatever was saved (#187)
            try {
                await apiClient(`/api/exam/${attemptId}/abandon`, { method: "POST" });
                examActiveRef.current = false;
                navigate("/result", { state: { examEnded: true } });
            } catch {
                setSubmitError(t("exam.abandonFailedAfterGrace"));
            }
        };
        void run();
        return () => { cancelled = true; };
    }, [timeLeft, questions.length, attemptId, navigate, submitExam, waitForAllSaved, t]);

    const handleSubmit = () => {
        setShowConfirmModal(true);
    }

    const handleConfirmSubmit = () => {
        setShowConfirmModal(false);
        void submitExam();
    };

    const handleCancelSubmit = () => {
        setShowConfirmModal(false);
    }

    // The "Submit Exam?" pop-up: move focus into it when it opens.
    const confirmDialogRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!showConfirmModal) return;
        confirmDialogRef.current?.focus();
        const closeOnEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") setShowConfirmModal(false);
        };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [showConfirmModal]);

    const currentQuestion = questions[currentQuestionIndex];

    // On a new question, scroll back up to it if the student had scrolled past.
    const questionTopRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const questionTop = questionTopRef.current;
        if (questionTop && questionTop.getBoundingClientRect().top < 0) {
            questionTop.scrollIntoView({ block: "start" });
        }
    }, [currentQuestionIndex]);

    const handleAnswerChange = (answerId: string) => {
        if (answers[String(currentQuestion.id)] === answerId) return;
        recordAnswer(currentQuestion.id, answerId);
        setAnswerSaveError(null);
    };

    const handleJumpToQuestion = (index: number) => {
        setCurrentQuestionIndex(index);
        setOverviewOpen(false);
    };

    const handleToggleBookmark = () => {
        if (!currentQuestion) return;
        toggleBookmark(currentQuestion.id);
    };

    const handleNext = () => {
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1);
        }
    };

    if (isLoading) {
        return (
            <div className="exam">
                <p>{t("exam.loading")}</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="exam">
                <p role="alert">{error}</p>
            </div>
        );
    }

    if (questions.length === 0) {
        return (
            <div className="exam">
                <p>{t("exam.noQuestionsAvailable")}</p>
            </div>
        );
    }

    const answeredCount = Object.keys(answers).length;
    const totalQuestions = questions.length;
    const unansweredCount = totalQuestions - answeredCount;

    return (
        <div className="exam">
            <div className="exam-progress-bar text-center my-2">
                {t("exam.answeredProgress", { answered: answeredCount, total: totalQuestions })}
            </div>

            <ExamHeader
                currentQuestion={currentQuestionIndex + 1}
                totalQuestions={questions.length}
                timeLeft={timeLeft}
                onToggleOverview={() => setOverviewOpen((open) => !open)}
                overviewOpen={overviewOpen}
            />

            <div className="exam-with-overview">
                <div className="exam-main" ref={questionTopRef}>
                    <QuestionPanel
                        question={currentQuestion}
                        selectedAnswer={answers[currentQuestion.id]}
                        onAnswerChange={handleAnswerChange}
                        disabled={isSubmitting}
                        answerStatus={statuses[String(currentQuestion.id)]}
                        isBookmarked={isBookmarked(currentQuestion.id)}
                        onToggleBookmark={handleToggleBookmark}
                    />

                    {/* Handing in early: below the answers. The last question has Submit in the bottom bar instead. */}
                    {currentQuestionIndex < questions.length - 1 && (
                        <div className="exam-submit-early">
                            <button type="button" className="btn btn-secondary submit-exam-button"
                                    onClick={handleSubmit} disabled={isSubmitting}>
                                {isSubmitting ? t("exam.navigation.submitting") : t("exam.navigation.submit")}
                            </button>
                        </div>
                    )}

                    {/* Pinned to the bottom of the screen. */}
                    <div className="exam-bottom-bar">
                        {answerSaveError && (
                            <p role="alert" className="exam-submit-error">{answerSaveError}</p>
                        )}
                        {blockedCount > 0 && (
                            <p role="alert" className="exam-submit-error">
                                {t("exam.blockedSummary", { count: blockedCount })}
                            </p>
                        )}
                        {submitError && (
                            <p role="alert" className="exam-submit-error">{submitError}</p>
                        )}
                        <ExamNavigation
                            onPrevious={handlePrevious}
                            onNext={handleNext}
                            onSubmit={handleSubmit}
                            isFirstQuestion={currentQuestionIndex === 0}
                            isLastQuestion={currentQuestionIndex === questions.length - 1}
                            isSubmitting={isSubmitting}
                        />
                    </div>
                </div>

                <aside className={`exam-overview-sidebar ${overviewOpen ? "is-open" : ""}`}>
                    <ExamOverview
                        questions={questions}
                        answers={answers}
                        answerStatusByQuestion={statuses}
                        bookmarks={bookmarks}
                        currentIndex={currentQuestionIndex}
                        onJumpToQuestion={handleJumpToQuestion}
                    />
                </aside>
            </div>

            {overviewOpen && (
                <div
                    className="exam-overview-backdrop"
                    onClick={() => setOverviewOpen(false)}
                    aria-hidden="true"
                />
            )}

            {showConfirmModal && (
                <div className="exam-leave-backdrop">
                    <div
                        ref={confirmDialogRef}
                        className="exam-leave-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="submit-exam-title"
                        tabIndex={-1}
                    >
                        <h2 id="submit-exam-title">{t("exam.confirm.title")}</h2>
                        <p>
                            {unansweredCount > 0
                                ? t("exam.confirm.unanswered", { count: unansweredCount })
                                : t("exam.confirm.allAnswered")}
                        </p>
                        <div className="exam-leave-actions">
                            <button type="button" className="btn btn-secondary" onClick={handleCancelSubmit}>
                                {t("exam.confirm.goBack")}
                            </button>
                            <button type="button" className="btn btn-primary" onClick={handleConfirmSubmit}>
                                {unansweredCount > 0
                                    ? t("exam.confirm.submitAnyway")
                                    : t("exam.navigation.submit")}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {blocker.state === "blocked" && (
                <LeaveExamDialog
                    onConfirm={handleLeaveConfirmed}
                    onCancel={handleLeaveCancelled}
                    isLeaving={isLeaving}
                    error={leaveError}
                    leaveAnyway={leaveFailed}
                    hasUnsaved={pendingCount > 0}
                />
            )}
        </div>
    );
};

export default Exam;
