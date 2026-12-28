import Card from "../common/Card.tsx";
import "../../styles/summary-cards.css";
import {type ReactNode, useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import PassMark from "../statistics/PassMark.tsx";
import apiClient from "../../api/apiClient.ts";
import type {StatisticsSummary, RecentExam} from "../../types/mockExamStatistics.ts";
import type {SubjectPerformance} from "../../types/subjectPerformance.ts";
import {summarizeSubjects} from "../../utils/subjectSummary.ts";

interface SummaryCardsProps {
    /** The page's subject list; null while it loads or when it failed. */
    subjects: SubjectPerformance[] | null;
    /** The newest scored mock exam, if any. */
    latestExam: RecentExam | null;
}

/** Share of the whole question bank mastered, rounded; null when the bank is empty. */
const masteredPercentage = (subjects: SubjectPerformance[]): number | null => {
    const mastered = subjects.reduce((sum, subject) => sum + subject.mastered, 0);
    const total = subjects.reduce((sum, subject) => sum + subject.total, 0);
    return total === 0 ? null : Math.round((mastered / total) * 100);
};

interface RowProps {
    label: string;
    /** The value; a row without one is a label only. */
    children?: ReactNode;
}

/** One row of a card: a label, and its value on the line under it. */
const Row = ({label, children}: RowProps) => (
    <div className="card-row">
        <span>{label}</span>
        {children !== undefined && <span>{children}</span>}
    </div>
);

const SummaryCards = ({subjects, latestExam}: SummaryCardsProps) => {
    const {t} = useTranslation();
    const correctOfTotal = (correct: number, total: number) =>
        t("statistics.correctOfTotal", {correct, total});
    const [data, setData] = useState<StatisticsSummary | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                setIsLoading(true);
                setError("");

                const summaryData: StatisticsSummary = await apiClient("/api/statistics/summary");
                setData(summaryData);
            }
            catch (error) {
                console.error("Failed to load the statistics summary:", error);
                setError(t("summary.detailsError"));
            }
            finally {
                setIsLoading(false);
            }
        };
        void fetchSummary();
    }, [t]);

    if (isLoading) {
        return <p>{t("summary.loadingDetails")}</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!data) {
        return <p>{t("summary.noDetails")}</p>;
    }

    const percentage = subjects === null ? null : masteredPercentage(subjects);
    const summary = subjects === null ? null : summarizeSubjects(subjects);

    return (
        <div className="summary-cards">
            <Card
                title={t("summary.cardKnowledge")}
                // Like Övningsprov: no number until there is something to count.
                value={summary === null || percentage === null ? undefined : `${percentage}%`}
            >
                {summary === null ? (
                    <p className="card-empty">{t("statistics.noSubjectPerformance")}</p>
                ) : (
                    <>
                        <Row label={t("statistics.strongestSubject")}>
                            {summary.strongest.subjectName}
                        </Row>
                        {summary.weakest && (
                            <Row label={t("statistics.weakestSubject")}>
                                {summary.weakest.subjectName}
                            </Row>
                        )}
                    </>
                )}
            </Card>
            <Card
                title={t("summary.cardMockExams")}
                value={data.mockExams === 0 ? undefined : t("summary.mockExamCount", {count: data.mockExams})}
            >
                {data.mockExams === 0 ? (
                    <p className="card-empty">{t("summary.noMockExams")}</p>
                ) : (
                    <>
                        <Row label={t("summary.mockExamBest")}>
                            {correctOfTotal(data.bestCorrectAnswers, data.bestTotalQuestions)}
                            <PassMark passed={data.bestPassed} />
                        </Row>
                        {latestExam && (
                            <>
                                <Row label={t("summary.mockExamLatest")}>
                                    {correctOfTotal(latestExam.correctAnswers, latestExam.totalQuestions)}
                                    <PassMark passed={latestExam.passed} />
                                </Row>
                            </>
                        )}
                    </>
                )}
            </Card>
        </div>
    );
};

export default SummaryCards;
