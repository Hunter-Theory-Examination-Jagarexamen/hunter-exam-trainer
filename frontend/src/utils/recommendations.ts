import type { SubjectPerformance } from "../types/subjectPerformance.ts";

/** How long after a mock exam Hem suggests a new one. */
export const MOCK_EXAM_INTERVAL_DAYS = 7;

/** At least this many cards show; random practice fills the gap. */
const MIN_CARDS = 2;

/** One card in Hem's "Recommended for you" section. */
export type Recommendation =
    | { kind: "weakestSubject"; subject: SubjectPerformance }
    | { kind: "newSubject"; subject: SubjectPerformance }
    | { kind: "mockExam"; neverTaken: boolean }
    | { kind: "randomPractice" };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Picks Hem's recommendation cards. The same rule applies to every learner,
 * and the cards always come in this order:
 *
 * 1. The weakest started subject (lowest mastery), unless it is fully mastered.
 *    "Started" means the same as on the Statistics page: the subject has
 *    questions and the learner has answered at least one.
 * 2. The first subject (in the bank's order) that has questions and isn't started.
 * 3. A mock exam, when the learner has never taken one or the latest is
 *    MOCK_EXAM_INTERVAL_DAYS or more old.
 * 4. Random practice, only when fewer than MIN_CARDS cards were picked above.
 *
 * @param subjects mastery per subject, as the statistics endpoint sends it
 * @param latestMockExamAt when the latest mock exam was finished, or undefined if never
 * @param now the current time (a parameter so tests can fix it)
 */
export const pickRecommendations = (
    subjects: SubjectPerformance[],
    latestMockExamAt: string | undefined,
    now: Date = new Date(),
): Recommendation[] => {
    const cards: Recommendation[] = [];
    const withQuestions = subjects.filter((subject) => subject.total > 0);

    const started = withQuestions.filter((subject) => subject.answered > 0);
    if (started.length > 0) {
        // Ties keep the first subject, as on the Statistics page.
        const weakest = started.reduce((worst, subject) =>
            subject.percentage < worst.percentage ? subject : worst
        );
        if (weakest.percentage < 100) {
            cards.push({ kind: "weakestSubject", subject: weakest });
        }
    }

    const notStarted = withQuestions.find((subject) => subject.answered === 0);
    if (notStarted) {
        cards.push({ kind: "newSubject", subject: notStarted });
    }

    if (latestMockExamAt === undefined) {
        cards.push({ kind: "mockExam", neverTaken: true });
    } else {
        const ageMs = now.getTime() - new Date(latestMockExamAt).getTime();
        if (ageMs >= MOCK_EXAM_INTERVAL_DAYS * DAY_MS) {
            cards.push({ kind: "mockExam", neverTaken: false });
        }
    }

    if (cards.length < MIN_CARDS) {
        cards.push({ kind: "randomPractice" });
    }

    return cards;
};
