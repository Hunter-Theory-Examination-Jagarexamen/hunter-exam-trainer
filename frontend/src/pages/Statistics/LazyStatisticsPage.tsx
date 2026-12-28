import {lazy, Suspense} from "react";
import {useTranslation} from "react-i18next";

// The statistics page (with its chart library) is loaded only when first opened.
const StatisticsPage = lazy(() => import("./StatisticsPage"));

const LazyStatisticsPage = () => {
    const { t } = useTranslation();
    return (
        <Suspense fallback={<p role="status">{t("common.loading")}</p>}>
            <StatisticsPage />
        </Suspense>
    );
};

export default LazyStatisticsPage;
