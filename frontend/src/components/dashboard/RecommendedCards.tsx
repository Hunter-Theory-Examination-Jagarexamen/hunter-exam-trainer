import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {ChevronRight} from "lucide-react";
import type {Recommendation} from "../../utils/recommendations.ts";
import {toRecommendationView} from "./recommendationView.ts";

interface RecommendedCardsProps {
    cards: Recommendation[];
}

/** "Recommended for you": the smaller suggestions under the tiles. */
const RecommendedCards = ({cards}: RecommendedCardsProps) => {
    const {t} = useTranslation();

    if (cards.length === 0) {
        return null;
    }

    return (
        <section className="dashboard-section">
            <h2>{t("dashboard.recommended.title")}</h2>

            <ul className="recommended-cards">
                {cards.map((card) => {
                    const {to, title, text, Icon} = toRecommendationView(card, t);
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
