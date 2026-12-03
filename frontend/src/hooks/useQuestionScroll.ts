import { type RefObject, useEffect, useRef } from "react";

// Space left between the last answer option and the bottom bar.
const GAP_ABOVE_BAR = 8;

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
        // The pinned header's height on a phone (the question's scroll-margin-top,
        // see .question-top in global.css): the question must start below it.
        const covered = parseFloat(getComputedStyle(questionTop).scrollMarginTop) || 0;

        if (!firstQuestionShown.current) {
            firstQuestionShown.current = true;
            const answers = answersRef.current;
            const bottomBar = bottomBarRef.current;
            if (!answers || !bottomBar) return;

            const hidden = answers.getBoundingClientRect().bottom
                - bottomBar.getBoundingClientRect().top + GAP_ABOVE_BAR;
            // Never past the question's own top: a question taller than the
            // screen starts at its beginning, just below the header.
            const distance = Math.min(hidden, questionTop.getBoundingClientRect().top - covered);
            if (distance > 0) {
                window.scrollBy({ top: distance });
            }
            return;
        }

        if (questionTop.getBoundingClientRect().top < covered) {
            questionTop.scrollIntoView({ block: "start" });
        }
    }, [questionId, questionTopRef, answersRef, bottomBarRef]);
}
