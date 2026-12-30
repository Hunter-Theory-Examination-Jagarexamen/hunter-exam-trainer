import {useTranslation} from "react-i18next";
import {deleteQuestion, questionMutationError} from "../../services/adminQuestionService";
import {errorStatus} from "../../services/apiErrors";
import type {Question} from "../../types/question";
import ConfirmDeleteDialog from "./ConfirmDeleteDialog";

interface Props {
    question: Question;
    onDeleted: () => void;
    onCancel: () => void;
}

// The pop-up for deleting a question.
const DeleteQuestionDialog = ({question, onDeleted, onCancel}: Props) => {
    const {t} = useTranslation();

    return <ConfirmDeleteDialog
        title={t("questionBank.deleteTitle", {id: question.id})}
        confirmText={t("questionBank.confirmDeletion")}
        onDelete={() => deleteQuestion(question.id)}
        // 409: the question has been used in a round, so it can only be archived.
        errorText={error => errorStatus(error) === 409
            ? t("questionBank.errors.inUse") : questionMutationError(error)}
        onDeleted={onDeleted}
        onCancel={onCancel}
    >
        <p>{question.questionText}</p>
        <p>{t("questionBank.deleteWarning")}</p>
    </ConfirmDeleteDialog>;
};

export default DeleteQuestionDialog;
