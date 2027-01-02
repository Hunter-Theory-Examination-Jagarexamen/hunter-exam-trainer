import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageTitle from "../common/PageTitle";

// Why the exam can't be handed in. Each reason is also the key of its text
// under "exam.ended" in the translation files.
export type ExamEndReason = "late" | "submitted" | "noResult";

interface ExamEndedProps {
    reason: ExamEndReason;
}

// Shown instead of the questions when the server says the exam is over:
// what happened, whether there is a result, and the ways on.
const ExamEnded = ({ reason }: ExamEndedProps) => {
    const { t } = useTranslation();

    return (
        <div className="exam">
            <PageTitle title={t("exam.ended.title")} />
            <section className="card">
                <p role="alert">{t(`exam.ended.${reason}`)}</p>
                <div className="card-actions exam-ended-actions">
                    <Link to="/home" className="btn btn-secondary">
                        {t("notFound.homeButton")}
                    </Link>
                    <Link to="/mockexam" className="btn btn-primary">
                        {t("exam.ended.mockExamButton")}
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default ExamEnded;
