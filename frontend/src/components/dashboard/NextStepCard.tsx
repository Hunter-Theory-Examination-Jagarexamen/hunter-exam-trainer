import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import type {Recommendation} from "../../utils/recommendations.ts";
import {toRecommendationView} from "./recommendationView.ts";

interface NextStepCardProps {
    card: Recommendation;
}

/** The big card at the top of Hem: the first recommendation, with a progress bar for a subject. */
const NextStepCard = ({card}: NextStepCardProps) => {
    const {t} = useTranslation();
    const {to, title, text, Icon, percentage} = toRecommendationView(card, t);

    return (
        <Link to={to} className="next-step-card">
            <span className="next-step-body">
                <span className="next-step-header">
                    <span className="next-step-label">{t("dashboard.recommended.nextStepLabel")}</span>
                    {percentage !== undefined && <span className="next-step-label">{percentage} %</span>}
            </span>
            <span className="next-step-title">
                <Icon size={24} aria-hidden="true" />
                {title}
            </span>
            <span className="next-step-text">{text}</span>
            {percentage !== undefined && (
                <span className="next-step-bar" aria-hidden="true">
                    <span className="next-step-fill" style={{width: `${percentage}%`}} />
                </span>
            )}
            </span>
            {/* Looks like a button, but the whole card is the link: a button inside a link isn't valid HTML. */}
            <span className="btn btn-primary next-step-button">{t("dashboard.recommended.nextStepButton")}</span>
        </Link>
    );
};

export default NextStepCard;
