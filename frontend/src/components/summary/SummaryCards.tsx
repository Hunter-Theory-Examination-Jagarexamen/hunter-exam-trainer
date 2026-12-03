import Card from "../common/Card.tsx";
import "../../styles/summary-cards.css";
import {useEffect, useState} from "react";
import {useTranslation} from "react-i18next";
import apiClient from "../../api/apiClient.ts";
import type {DashboardInfo} from "../../types/dashboardInfo.ts";

const SummaryCards = () => {
    const {t} = useTranslation();
    const [data, setData] = useState<DashboardInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboardInfo = async () => {
            try {
                setIsLoading(true);
                setError("");

                const dashboardData: DashboardInfo = await apiClient("/api/dashboard");
                setData(dashboardData);
            }
            catch (error) {
                console.error("Failed to load dashboard details:", error);
                setError(t("dashboard.detailsError"));
            }
            finally {
                setIsLoading(false);
            }
        };
        void fetchDashboardInfo();
    }, [t]);

    if (isLoading) {
        return <p>{t("dashboard.loadingDetails")}</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!data) {
        return <p>{t("dashboard.noDetails")}</p>;
    }

    return (
        <div className="summary-cards">
            <Card title={t("dashboard.cardMockExams")}>
                <div className="card-row">
                    <span>{t("dashboard.mockExamCount")}</span>
                    <span>{data.mockExams}</span>
                </div>
                <div className="card-row">
                    <span>{t("dashboard.mockExamAverage")}</span>
                    <span>{data.averageScore}%</span>
                </div>
                <div className="card-row">
                    <span>{t("dashboard.mockExamBest")}</span>
                    <span>{data.bestScore}%</span>
                </div>
            </Card>
            <Card title={t("dashboard.cardQuestionsAnswered")}>
                <div className="card-row">
                    <span>{t("dashboard.questionsAnsweredCount")}</span>
                    <span>{data.questionsAnswered}</span>
                </div>
            </Card>
        </div>
    );
};

export default SummaryCards;
