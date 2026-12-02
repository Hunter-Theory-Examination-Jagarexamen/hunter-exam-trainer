import {useTranslation} from "react-i18next";
import PageTitle from "../../components/common/PageTitle.tsx";
import "../../styles/dashboard.css"
import HomeTiles from "../../components/dashboard/HomeTiles.tsx";
import RecommendedCards from "../../components/dashboard/RecommendedCards.tsx";

const Dashboard = () => {
    const {t} = useTranslation();

    return (
        <div className="dashboard">
            <PageTitle
                title={t("dashboard.title")}
                subtitle={t("dashboard.subtitle")}
            />
            <HomeTiles />
            <RecommendedCards />
        </div>
    );
};

export default Dashboard;
