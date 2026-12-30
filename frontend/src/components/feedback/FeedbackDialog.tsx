import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { sendFeedback, sendFeedbackErrorKey, type SendFeedbackErrorKey } from "../../services/feedbackService";
import { FEEDBACK_MAX_LENGTH, type FeedbackType } from "../../types/feedback";
import Dialog from "../common/Dialog";
import "../../styles/feedback.css";

interface FeedbackDialogProps {
    onClose: () => void;
    // Preset type; "QUESTION" when opened from a question.
    initialType?: FeedbackType;
    // Set when reporting a specific question, so the user doesn't have to describe which.
    questionId?: number;
}

const TYPES: FeedbackType[] = ["QUESTION", "APP", "OTHER"];

// Keys written in full, so a text search finds them.
const TYPE_LABEL_KEYS = {
    QUESTION: "feedback.types.QUESTION",
    APP: "feedback.types.APP",
    OTHER: "feedback.types.OTHER",
} as const;

// A form for sending feedback or reporting a problem with a question, in a pop-up.
const FeedbackDialog = ({ onClose, initialType = "APP", questionId }: FeedbackDialogProps) => {
    const { t } = useTranslation();
    const [type, setType] = useState<FeedbackType>(initialType);
    const [text, setText] = useState("");
    const [status, setStatus] = useState<"editing" | "sending" | "sent">("editing");
    const [errorKey, setErrorKey] = useState<SendFeedbackErrorKey | null>(null);

    // The message gets the focus, not the type above it, which is already chosen.
    const textRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setStatus("sending");
        setErrorKey(null);
        try {
            // The question only goes along when the report is still about it.
            await sendFeedback({
                type,
                text: text.trim(),
                ...(questionId !== undefined && type === "QUESTION" ? { questionId } : {}),
            });
            setStatus("sent");
        } catch (error) {
            setErrorKey(sendFeedbackErrorKey(error));
            setStatus("editing");
        }
    };

    return (
        <Dialog
            title={t("feedback.title")}
            busy={status === "sending"}
            initialFocusRef={textRef}
            wide
            onClose={onClose}
        >
            {status === "sent" ? (
                <>
                    <p role="status">{t("feedback.sent")}</p>
                    <div className="dialog-actions">
                        <button type="button" className="btn btn-primary" onClick={onClose}>
                            {t("feedback.close")}
                        </button>
                    </div>
                </>
            ) : (
                <form className="feedback-form" onSubmit={handleSubmit}>
                    <label htmlFor="feedback-type">{t("feedback.typeLabel")}</label>
                    <select id="feedback-type" value={type}
                            onChange={event => setType(event.target.value as FeedbackType)}>
                        {TYPES.map(option => (
                            <option key={option} value={option}>{t(TYPE_LABEL_KEYS[option])}</option>
                        ))}
                    </select>

                    <label htmlFor="feedback-text">{t("feedback.textLabel")}</label>
                    <textarea id="feedback-text" ref={textRef} value={text} rows={6}
                              maxLength={FEEDBACK_MAX_LENGTH}
                              aria-describedby="feedback-hint feedback-count"
                              onChange={event => setText(event.target.value)} />
                    <div className="feedback-meta">
                        <span id="feedback-hint">{t("feedback.privacyHint")}</span>
                        <span id="feedback-count" className="feedback-count">{text.length} / {FEEDBACK_MAX_LENGTH}</span>
                    </div>

                    {errorKey && <p className="dialog-error" role="alert">{t(errorKey)}</p>}

                    <div className="dialog-actions">
                        <button type="button" className="btn btn-secondary" onClick={onClose}
                                disabled={status === "sending"}>
                            {t("feedback.cancel")}
                        </button>
                        <button type="submit" className="btn btn-primary"
                                disabled={status === "sending" || text.trim() === ""}>
                            {status === "sending" ? t("feedback.sending") : t("feedback.send")}
                        </button>
                    </div>
                </form>
            )}
        </Dialog>
    );
};

export default FeedbackDialog;
