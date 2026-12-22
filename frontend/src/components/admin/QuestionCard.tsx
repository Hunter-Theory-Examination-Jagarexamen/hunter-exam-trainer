import {useTranslation} from "react-i18next";
import QuestionImage from "../common/QuestionImage";
import type {Question} from "../../types/question";

interface Props {
    question: Question;
    // True for the question a link pointed to: drawn highlighted.
    linked: boolean;
    // True while another question is being edited or deleted.
    disabled: boolean;
    // Shown under the buttons; "" when there is none.
    error: string;
    onEdit: () => void;
    onToggleArchived: () => void;
    onDelete: () => void;
}

// One question in the admin's question bank, with the correct answer and its buttons.
// It only draws: the page decides what the buttons do.
const QuestionCard = ({question, linked, disabled, error, onEdit, onToggleArchived, onDelete}: Props) => {
    const {t} = useTranslation();

    // The id and tabIndex let the page scroll to a linked question and focus it.
    return <article id={`question-${question.id}`} tabIndex={-1}
        className={`card${linked ? " question-bank-linked" : ""}`}>
        {question.archived && <p className="question-archived-notice"><strong>{t("questionBank.archivedLabel")}</strong> {t("questionBank.archivedHelp")}</p>}
        <QuestionImage imageUrl={question.imageUrl} questionText={question.questionText} />
        <h2 className="card-title">#{question.id}: {question.questionText}</h2>
        <p><strong>{t("questionBank.subjectLabel")}:</strong> {question.subject.name}</p>
        <ol type="A">
            {[question.optionA, question.optionB, question.optionC, question.optionD].map((option, index) => (
                <li key={index}>{option}</li>
            ))}
        </ol>
        <p><strong>{t("questionBank.correctAnswer")}</strong> {question.correctAnswer}</p>
        {question.explanation && <p><strong>{t("questionBank.explanation")}</strong> {question.explanation}</p>}
        <div className="question-bank-actions">
            <button type="button" className="btn btn-secondary" disabled={disabled}
                aria-label={t("questionBank.editAria", {id: question.id})}
                onClick={onEdit}>{t("questionBank.edit")}</button>
            <button type="button" className="btn btn-secondary" disabled={disabled}
                aria-label={t(question.archived ? "questionBank.restoreAria" : "questionBank.archiveAria", {id: question.id})}
                onClick={onToggleArchived}>
                {t(question.archived ? "questionBank.restore" : "questionBank.archive")}</button>
            <button type="button" className="btn btn-danger" disabled={disabled}
                aria-label={t("questionBank.deleteAria", {id: question.id})}
                onClick={onDelete}>{t("questionBank.delete")}</button>
        </div>
        {error && <p role="alert">{error}</p>}
    </article>;
};

export default QuestionCard;
