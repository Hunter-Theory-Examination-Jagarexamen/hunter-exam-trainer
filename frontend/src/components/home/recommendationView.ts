import type {TFunction} from "i18next";
import {BookOpen, ClipboardCheck, Shuffle, type LucideIcon} from "lucide-react";
import {subjectIcons} from "../../types/subjects.ts";
import type {Recommendation} from "../../utils/recommendations.ts";

/** What one recommendation shows and where it leads. */
export interface RecommendationView {
    to: string;
    title: string;
    text: string;
    Icon: LucideIcon;
    /** Share of the subject's questions mastered, only for subject cards. */
    percentage?: number;
}

/** Turns one recommendation into its link, texts and icon. */
export const toRecommendationView = (card: Recommendation, t: TFunction): RecommendationView => {
    switch (card.kind) {
        case "weakestSubject":
            return {
                to: `/practice/subjects/${card.subject.subjectId}`,
                title: t("home.recommended.weakestSubjectTitle", {subject: card.subject.subjectName}),
                text: t("home.recommended.weakestSubjectText", {
                    mastered: card.subject.mastered,
                    total: card.subject.total,
                }),
                Icon: subjectIcons[card.subject.subjectName] ?? BookOpen,
                percentage: card.subject.percentage,
            };
        case "newSubject":
            return {
                to: `/practice/subjects/${card.subject.subjectId}`,
                title: t("home.recommended.newSubjectTitle", {subject: card.subject.subjectName}),
                text: t("home.recommended.newSubjectText"),
                Icon: subjectIcons[card.subject.subjectName] ?? BookOpen,
                percentage: card.subject.percentage,
            };
        case "mockExam":
            return {
                to: "/mockexam",
                title: t("home.recommended.mockExamTitle"),
                text: t(card.neverTaken
                    ? "home.recommended.mockExamNeverText"
                    : "home.recommended.mockExamAgainText"),
                Icon: ClipboardCheck,
            };
        case "randomPractice":
            return {
                to: "/practice/random",
                title: t("home.recommended.randomPracticeTitle"),
                text: t("home.recommended.randomPracticeText"),
                Icon: Shuffle,
            };
    }
};
