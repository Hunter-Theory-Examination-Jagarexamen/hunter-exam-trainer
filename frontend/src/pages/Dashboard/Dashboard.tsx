import {useTranslation} from "react-i18next";
import PageTitle from "../../components/common/PageTitle.tsx";
import "../../styles/dashboard.css"
import HomeTiles from "../../components/dashboard/HomeTiles.tsx";
import NextStepCard from "../../components/dashboard/NextStepCard.tsx";
import RecommendedCards from "../../components/dashboard/RecommendedCards.tsx";
import {useRecommendations} from "../../hooks/useRecommendations.ts";

const Dashboard = () => {
    const {t} = useTranslation();
    const {cards, isLoading, failed} = useRecommendations();
    // The first recommendation is the big card on top; the rest follow under the tiles.
    const [nextStep, ...others] = cards;

    return (
        <div className="dashboard">
            <PageTitle
                title={t("dashboard.title")}
                subtitle={t("dashboard.subtitle")}
            />

            {isLoading && <p>{t("dashboard.recommended.loading")}</p>}
            {failed && <p role="alert">{t("dashboard.recommended.error")}</p>}
            {nextStep && <NextStepCard card={nextStep} />}

            <HomeTiles />
            <RecommendedCards cards={others} />
        </div>
    );
};

export default Dashboard;
