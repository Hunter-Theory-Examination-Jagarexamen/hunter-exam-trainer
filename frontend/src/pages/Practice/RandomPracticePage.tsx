import PracticeQuestionsPage from "./PracticeQuestionsPage";

// Random practice: the server picks questions from all subjects and
// checks every answer. The round starts as soon as the page opens, the same
// way choosing a subject starts a subject round.
const RandomPracticePage = () => {
    return <PracticeQuestionsPage mode="random" />;
};

export default RandomPracticePage;
