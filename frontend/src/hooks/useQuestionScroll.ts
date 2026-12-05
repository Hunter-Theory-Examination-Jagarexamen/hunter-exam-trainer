import { type RefObject, useEffect, useRef } from "react";

// Space left between the last answer option and the bottom bar.
const GAP_ABOVE_BAR = 8;

// The pinned header's height on a phone (the question's scroll-margin-top, see
// .question-top in global.css): the question must start below it.
const coveredAbove = (questionTop: HTMLElement): number =>
    parseFloat(getComputedStyle(questionTop).scrollMarginTop) || 0;

// Scrolls down just far enough for `content` to end GAP_ABOVE_BAR above the
// bottom bar; not at all if it already does. Never past the question's own
// top: a question taller than the screen starts at its beginning, just below
// the header.
function scrollAboveBar(content: HTMLElement, questionTop: HTMLElement, bottomBar: HTMLElement) {
    const hidden = content.getBoundingClientRect().bottom
        - bottomBar.getBoundingClientRect().top + GAP_ABOVE_BAR;
    const distance = Math.min(hidden, questionTop.getBoundingClientRect().top - coveredAbove(questionTop));
    if (distance > 0) {
        window.scrollBy({ top: distance });
    }
}

// Keeps the current question in view on a phone, shared by Quiz and Övningsprov.
//
// questionId: the shown question's id, undefined while the questions are loading.
// questionTopRef: the question's top edge (what the page scrolls back to).
// answersRef: the answer options; their bottom edge should end above the bar.
// bottomBarRef: the bar pinned to the bottom of the screen ("Föregående / Nästa").
//
// - The first question shown: scroll only as far as needed for its last answer
//   option to end just above the bottom bar, so what sits above the question
//   (the timer, "Avsluta omgången") stays as visible as possible.
// - Every later question: scroll back up to it if the student had scrolled past
//   its start (a long question); otherwise leave the page where it is.
export function useQuestionScroll(
    questionId: string | number | undefined,
    questionTopRef: RefObject<HTMLElement | null>,
    answersRef: RefObject<HTMLElement | null>,
    bottomBarRef: RefObject<HTMLElement | null>,
) {
    const firstQuestionShown = useRef(false);

    useEffect(() => {
        const questionTop = questionTopRef.current;
        if (questionId === undefined || !questionTop) return;
        const covered = coveredAbove(questionTop);

        if (!firstQuestionShown.current) {
            firstQuestionShown.current = true;
            const answers = answersRef.current;
            const bottomBar = bottomBarRef.current;
            if (!answers || !bottomBar) return;
            scrollAboveBar(answers, questionTop, bottomBar);
            return;
        }

        if (questionTop.getBoundingClientRect().top < covered) {
            questionTop.scrollIntoView({ block: "start" });
        }
    }, [questionId, questionTopRef, answersRef, bottomBarRef]);
}

// Quiz: when the shown question's answer has just been checked, scrolls just
// far enough for what appears under the options (the feedback line, "Rapportera
// fel i frågan") to end above the bottom bar, the same way as the first question.
//
// checked: whether the shown question's answer is checked. Only the change from
// unchecked to checked on the same question scrolls, not moving to a question
// that was answered earlier.
// cardRef: the question card; its bottom edge should end above the bar.
export function useFeedbackScroll(
    questionId: string | number | undefined,
    checked: boolean,
    questionTopRef: RefObject<HTMLElement | null>,
    cardRef: RefObject<HTMLElement | null>,
    bottomBarRef: RefObject<HTMLElement | null>,
) {
    const previous = useRef({ questionId, checked });

    useEffect(() => {
        const was = previous.current;
        previous.current = { questionId, checked };
        if (!checked || was.checked || was.questionId !== questionId) return;

        const questionTop = questionTopRef.current;
        const card = cardRef.current;
        const bottomBar = bottomBarRef.current;
        if (questionTop && card && bottomBar) {
            scrollAboveBar(card, questionTop, bottomBar);
        }
    }, [questionId, checked, questionTopRef, cardRef, bottomBarRef]);
}
