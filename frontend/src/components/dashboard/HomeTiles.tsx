import type {CSSProperties} from "react";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {BookOpen, ClipboardCheck, ChartColumnIncreasing, User} from "lucide-react";

// One entry per tile. A new tile is a new line here.
const tiles = [
    {to: "/practice", textKey: "layout.navPractice", Icon: BookOpen, color: "var(--color-section-quiz)"},
    {to: "/mockexam", textKey: "layout.navMockExam", Icon: ClipboardCheck, color: "var(--color-section-exam)"},
    {to: "/statistics", textKey: "layout.navStatistics", Icon: ChartColumnIncreasing, color: "var(--color-section-results)"},
    {to: "/profile", textKey: "layout.navProfile", Icon: User, color: "var(--color-section-profile)"},
];

const HomeTiles = () => {
    const {t} = useTranslation();

    return (
        <nav className="home-tiles" aria-label={t("dashboard.tilesLabel")}>
            {tiles.map(({to, textKey, Icon, color}) => (
                <Link
                    key={to}
                    to={to}
                    className="home-tile"
                    // A CSS variable, so the stylesheet builds the tile's gradient from it
                    style={{"--tile-color": color} as CSSProperties}
                >
                    <span className="home-tile-icon">
                        <Icon size={22} aria-hidden="true" />
                    </span>
                    <span className="home-tile-label">{t(textKey)}</span>
                </Link>
            ))}
        </nav>
    );
};

export default HomeTiles;
