import {useTranslation} from "react-i18next";
import {useOutletContext} from "react-router-dom";
import "../../styles/home.css"
import HomeTiles from "../../components/home/HomeTiles.tsx";
import InstallHint from "../../components/home/InstallHint.tsx";
import NextStepCard from "../../components/home/NextStepCard.tsx";
import RecommendedCards from "../../components/home/RecommendedCards.tsx";
import {useRecommendations} from "../../hooks/useRecommendations.ts";
import type {CurrentUserState} from "../../types/user.ts";
import {dayPart, type DayPart, firstName} from "../../utils/greeting.ts";

// The greeting per part of the day, written in full so every key can be found by searching.
const GREETING_KEYS = {
    morning: "home.greeting.morning",
    afternoon: "home.greeting.afternoon",
    evening: "home.greeting.evening",
} as const satisfies Record<DayPart, string>;

const HomePage = () => {
    const {t} = useTranslation();
    const {cards, isLoading, failed} = useRecommendations();
    // The layout passes the logged-in user down; undefined outside the layout (in tests).
    const user = useOutletContext<CurrentUserState | undefined>()?.user;
    const name = user ? firstName(user.fullName) : "";
    // The heading greets the user ("God kväll, Hans"); until the user has
    // loaded (or without a name) it is simply the page name.
    const heading = name
        ? t(GREETING_KEYS[dayPart(new Date().getHours())], {name})
        : t("home.title");
    // The first recommendation is the big card on top; the rest follow under the tiles.
    const [nextStep, ...others] = cards;

    return (
        <div className="home">
            <h1 className="home-greeting">{heading}</h1>
            <InstallHint />

            {isLoading && <p>{t("home.recommended.loading")}</p>}
            {failed && <p role="alert">{t("home.recommended.error")}</p>}
            {nextStep && <NextStepCard card={nextStep} />}

            <HomeTiles />
            <RecommendedCards cards={others} />
        </div>
    );
};

export default HomePage;
