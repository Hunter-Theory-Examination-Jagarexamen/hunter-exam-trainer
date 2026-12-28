import PracticeQuestionsPage from "./PracticeQuestionsPage";

// Weak-areas practice: the server picks the questions the user last
// answered wrong, from all subjects. The round starts as soon as the page opens.
const WeakPracticePage = () => {
    return <PracticeQuestionsPage mode="weak" />;
};

export default WeakPracticePage;
