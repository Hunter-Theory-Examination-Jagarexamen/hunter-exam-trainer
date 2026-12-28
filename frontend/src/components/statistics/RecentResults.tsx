import {useTranslation} from "react-i18next";
import PassMark from "./PassMark.tsx";
import "../../styles/statistics.css"
import type { RecentExam } from "../../types/mockExamStatistics.ts";
import { dateLocale, shortDate } from "../../utils/chartDates.ts";

interface RecentResultsProps {
    exam: RecentExam;
}

/** One mock exam in the latest results: date, correct answers, pass/fail. */
const RecentResults = (
    { exam }: RecentResultsProps) => {
    const { t, i18n } = useTranslation();

    return (
        <div className="recent-results">
            <span className="recent-result-date">
                {shortDate(exam.completedAt, dateLocale(i18n.language))}
            </span>
            <span className="detail-text">
                {t("statistics.correctOfTotal", {
                    correct: exam.correctAnswers,
                    total: exam.totalQuestions,
                })}
            </span>
            <PassMark passed={exam.passed} />
        </div>
    );
};

export default RecentResults;
