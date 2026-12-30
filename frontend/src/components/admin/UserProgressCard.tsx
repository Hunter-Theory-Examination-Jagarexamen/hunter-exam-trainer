import { useTranslation } from "react-i18next";
import type { UserProgress } from "../../types/userProgress";
import "../../styles/statistics.css";

// One participant's progress: last activity, mock exam summary and results per
// subject. Shown on a participant's page in the admin views, not on an administrator's.
// Sharing: a null category means the user has not shared it, so it is
// labelled as such instead of being shown as "no results".
const UserProgressCard = ({ progress }: { progress: UserProgress }) => {
    const { t } = useTranslation();

    const mockExams = progress.mockExams;
    // Subjects without active questions are left out, as on the participant's own Statistics page.
    const subjectPerformances = progress.subjectPerformances?.filter(subject => subject.total > 0) ?? null;
    const nothingShared = mockExams === null && subjectPerformances === null;
    const partlyHidden = mockExams === null || subjectPerformances === null;

    if (nothingShared) {
        return (
            <section className="page-section statistics-card">
                <p>{t("adminUsers.nothingShared")}</p>
            </section>
        );
    }

    return (
        <section className="page-section statistics-card">
            <p>
                <strong>{t("adminUsers.lastActivity")}</strong>{" "}
                {progress.lastActivityAt
                    ? new Date(progress.lastActivityAt).toLocaleDateString("sv-SE")
                    : partlyHidden
                        ? t("adminUsers.noSharedActivity")
                        : t("adminUsers.never")}
            </p>

            {/* Mock exam summary */}
            <div className="mock-exam-summary">
                {mockExams === null ? (
                    <p className="mock-exam-empty">{t("adminUsers.notShared")}</p>
                ) : mockExams.count === 0 ? (
                    <p className="mock-exam-empty">{t("adminUsers.noMockExams")}</p>
                ) : (
                    <>
                        <p className="mock-exam-line">
                            <strong>{t("adminUsers.mockExamsCount")}</strong> {mockExams.count} {t("adminUsers.taken")}
                        </p>
                        <p className="mock-exam-line">
                            <strong>{t("adminUsers.latest")}</strong> {mockExams.latestScore}%{" "}
                            ({new Date(mockExams.latestAt!).toLocaleDateString("sv-SE")})
                            {mockExams.latestPassed
                                ? <span className="mock-exam-pass">{t("adminUsers.passed")}</span>
                                : <span className="mock-exam-fail">{t("adminUsers.notPassed")}</span>}
                        </p>
                        <p className="mock-exam-line">
                            <strong>{t("adminUsers.best")}</strong> {mockExams.bestScore}%
                        </p>
                    </>
                )}
            </div>

            {/* Practice subjects */}
            {subjectPerformances === null ? (
                <p>{t("adminUsers.notShared")}</p>
            ) : subjectPerformances.length === 0 ? (
                <p>{t("adminUsers.noAnswers")}</p>
            ) : (
                <div className="subject-performance-grid">
                    {subjectPerformances.map((subject) => (
                        <div
                            key={subject.subjectId}
                            className="subject-performance-item"
                        >
                            <div className="subject-performance-header">
                                <span>{subject.subjectName}</span>
                                <span>{subject.percentage}%</span>
                            </div>
                            <p>{t("statistics.masteredCount", { mastered: subject.mastered, total: subject.total })}</p>
                            <div className="progress-bar-track">
                                <div
                                    className="progress-bar-fill"
                                    style={{ width: `${subject.percentage}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};

export default UserProgressCard;
