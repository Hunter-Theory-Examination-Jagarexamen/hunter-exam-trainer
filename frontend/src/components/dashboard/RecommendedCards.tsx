import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {BookOpen, ChevronRight, ClipboardCheck, Shuffle, type LucideIcon} from "lucide-react";
import apiClient from "../../api/apiClient.ts";
import type {SubjectPerformance} from "../../types/subjectPerformance.ts";
import type {RecentActivity} from "../../types/dashboardInfo.ts";
import {subjectIcons} from "../../types/subjects.ts";
import {pickRecommendations, type Recommendation} from "../../utils/recommendations.ts";

/** What one card shows and where it leads. */
interface CardView {
    to: string;
    title: string;
    text: string;
    Icon: LucideIcon;
}

const RecommendedCards = () => {
    const {t} = useTranslation();
    const [cards, setCards] = useState<Recommendation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                // Both requests at once: the rule needs the subjects and the latest mock exam.
                const [subjects, recentExams]: [SubjectPerformance[], RecentActivity[]] = await Promise.all([
                    apiClient("/api/statistics/subjects"),
                    apiClient("/api/dashboard/recent"),
                ]);
                // The list is newest first, so the first exam is the latest.
                setCards(pickRecommendations(subjects, recentExams[0]?.completedAt));
            } catch (error) {
                console.error("Failed to load recommendations:", error);
                setError(t("dashboard.recommended.error"));
            } finally {
                setIsLoading(false);
            }
        };
        void fetchRecommendations();
    }, [t]);

    // Turns one recommendation into its link, texts and icon.
    const toView = (card: Recommendation): CardView => {
        switch (card.kind) {
            case "weakestSubject":
                return {
                    to: `/practice/${card.subject.subjectId}`,
                    title: t("dashboard.recommended.weakestSubjectTitle", {subject: card.subject.subjectName}),
                    text: t("dashboard.recommended.weakestSubjectText", {
                        mastered: card.subject.mastered,
                        total: card.subject.total,
                    }),
                    Icon: subjectIcons[card.subject.subjectName] ?? BookOpen,
                };
            case "newSubject":
                return {
                    to: `/practice/${card.subject.subjectId}`,
                    title: t("dashboard.recommended.newSubjectTitle", {subject: card.subject.subjectName}),
                    text: t("dashboard.recommended.newSubjectText"),
                    Icon: subjectIcons[card.subject.subjectName] ?? BookOpen,
                };
            case "mockExam":
                return {
                    to: "/mockexam",
                    title: t("dashboard.recommended.mockExamTitle"),
                    text: t(card.neverTaken
                        ? "dashboard.recommended.mockExamNeverText"
                        : "dashboard.recommended.mockExamAgainText"),
                    Icon: ClipboardCheck,
                };
            case "randomPractice":
                return {
                    to: "/practice/random",
                    title: t("dashboard.recommended.randomPracticeTitle"),
                    text: t("dashboard.recommended.randomPracticeText"),
                    Icon: Shuffle,
                };
        }
    };

    return (
        <section className="dashboard-section recommended-section">
            <h2>{t("dashboard.recommended.title")}</h2>

            {isLoading && <p>{t("dashboard.recommended.loading")}</p>}
            {error && <p role="alert">{error}</p>}

            <ul className="recommended-cards">
                {cards.map((card) => {
                    const {to, title, text, Icon} = toView(card);
                    return (
                        <li key={card.kind}>
                            <Link to={to} className="recommended-card">
                                <Icon className="recommended-card-icon" size={24} aria-hidden="true" />
                                <span className="recommended-card-body">
                                    <span className="recommended-card-title">{title}</span>
                                    <span className="recommended-card-text">{text}</span>
                                </span>
                                <ChevronRight size={20} aria-hidden="true" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default RecommendedCards;
