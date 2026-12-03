import {useEffect, useState} from "react";
import apiClient from "../api/apiClient";
import type {SubjectPerformance} from "../types/subjectPerformance";
import type {RecentActivity} from "../types/dashboardInfo";
import {pickRecommendations, type Recommendation} from "../utils/recommendations";

/**
 * Loads what Hem's recommendations need and picks the cards.
 * Hem shows the first card as the big "next step" card and the rest as a list.
 */
export const useRecommendations = () => {
    const [cards, setCards] = useState<Recommendation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [failed, setFailed] = useState(false);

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
                setFailed(true);
            } finally {
                setIsLoading(false);
            }
        };
        void fetchRecommendations();
    }, []);

    return {cards, isLoading, failed};
};
