import { useTranslation } from "react-i18next";
import Card, { CardRow } from "../common/Card";
import PassMark from "../statistics/PassMark";
import ProgressBar from "../statistics/ProgressBar";
import type { UserProgress } from "../../types/userProgress";
import "../../styles/statistics.css";
import "../../styles/summary-cards.css";

// One participant's progress: mock exam summary and results per subject. Shown on a participant's page in the admin views, not on an administrator's.
// Sharing: a null category means the user has not shared it, so it is
// labelled as such instead of being shown as "no results".
const UserProgressCard = ({ progress }: { progress: UserProgress }) => {
    const { t } = useTranslation();

    const mockExams = progress.mockExams;
    // Subjects without active questions are left out, as on the participant's own Statistics page.
    const subjectPerformances = progress.subjectPerformances?.filter(subject => subject.total > 0) ?? null;
    const nothingShared = mockExams === null && subjectPerformances === null;

    if (nothingShared) {
        return (
            <section className="page-section card">
                <p>{t("adminUsers.nothingShared")}</p>
            </section>
        );
    }

    return (
        <>
            {/* The same card as on the Statistics page, with what the admin view knows: percentages */}
            <section className="page-section summary-cards">
                <Card
                    title={t("summary.cardMockExams")}
                    value={mockExams?.count ? t("summary.mockExamCount", { count: mockExams.count }) : undefined}
                >
                    {mockExams === null ? (
                        <p className="card-empty">{t("adminUsers.notShared")}</p>
                    ) : mockExams.count === 0 ? (
                        <p className="card-empty">{t("adminUsers.noMockExams")}</p>
                    ) : (
                        <>
                            <CardRow label={t("summary.mockExamBest")}>{mockExams.bestScore}%</CardRow>
                            <CardRow label={`${t("summary.mockExamLatest")} · ${new Date(mockExams.latestAt!).toLocaleDateString("sv-SE")}`}>
                                {mockExams.latestScore}%
                                <PassMark passed={mockExams.latestPassed === true} />
                            </CardRow>
                        </>
                    )}
                </Card>
            </section>

            {/* Practice subjects: each is a card of its own, as on the Statistics page */}
            <section className="page-section">
                <h2>{t("statistics.subjectPerformanceTitle")}</h2>
                {subjectPerformances === null ? (
                    <p>{t("adminUsers.notShared")}</p>
                ) : subjectPerformances.length === 0 ? (
                    <p>{t("adminUsers.noAnswers")}</p>
                ) : (
                    <div className="subject-performance-grid">
                        {subjectPerformances.map((subject) => (
                            <ProgressBar
                                key={subject.subjectId}
                                subject={subject.subjectName}
                                mastered={subject.mastered}
                                total={subject.total}
                                percentage={subject.percentage}
                            />
                        ))}
                    </div>
                )}
            </section>
        </>
    );
};

export default UserProgressCard;
