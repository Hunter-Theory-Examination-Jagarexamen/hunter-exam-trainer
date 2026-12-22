import {useEffect, useRef, useState} from "react";
import apiClient from "../../api/apiClient";
import MockExamSupplyNotice from "../../components/admin/MockExamSupplyNotice";
import PageTitle from "../../components/common/PageTitle";
import type {Subject} from "../../types/subject";
import type {Question} from "../../types/question";
import "../../styles/admin.css";
import QuestionForm from "./QuestionForm";
import QuestionImage from "../../components/common/QuestionImage";
import {deleteQuestion, questionMutationError, setQuestionArchived} from "../../services/adminQuestionService";
import {useTranslation} from "react-i18next";
import {errorStatus} from "../../services/apiErrors";
import {useSearchParams} from "react-router-dom";

const PAGE_SIZE = 20;

// Which questions the list shows.
const FILTERS = ["all", "active", "archived"] as const;
type Filter = typeof FILTERS[number];

const SubjectQuestions = ({subjectId, subjects, filter, onFilterChange, onCountChange, onBusyChange, onSavedElsewhere, openOnLoad, onOpenedOnLoad}: {
    subjectId: number; subjects: Subject[];
    // Kept by the page, so it stays when the admin picks another subject.
    filter: Filter; onFilterChange: (filter: Filter) => void;
    // Changes one of the subject's two counts: its archived or its active questions.
    onCountChange: (id: number, delta: number, archived: boolean) => void;
    // A question to show once the list has loaded (from a link, ?question=<id>).
    openOnLoad?: number | null; onOpenedOnLoad?: () => void;
    onBusyChange: (busy: boolean) => void;
    onSavedElsewhere: (question: Question, created: boolean) => void;
}) => {
    const {t} = useTranslation();
    const [questions, setQuestions] = useState<Question[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [editor, setEditor] = useState<Question | "create" | null>(null);
    const [deleting, setDeleting] = useState<Question | null>(null);
    const [deleteError, setDeleteError] = useState("");
    // Shown on the question it is about, which may be far down the list.
    const [archiveError, setArchiveError] = useState<{id: number; text: string} | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState("");
    const pending = useRef(false);
    const addButton = useRef<HTMLButtonElement>(null);
    // The linked question and its callback as they were when this list mounted
    // (it mounts again for every subject): used once, after the first load, so
    // they must not make the load below run again.
    const openOnLoadRef = useRef(openOnLoad);
    const onOpenedOnLoadRef = useRef(onOpenedOnLoad);
    // The question a link pointed to: scrolled to and highlighted (not opened for editing).
    const [linkedId, setLinkedId] = useState<number | null>(null);

    useEffect(() => {
        if (linkedId === null) return;
        const card = document.getElementById(`question-${linkedId}`);
        card?.scrollIntoView?.({block: "start"});
        card?.focus();
    }, [linkedId]);

    useEffect(() => {
        // Not when a linked question is shown: focus goes to that question instead.
        if (editor === null && deleting === null && linkedId === null) addButton.current?.focus();
    }, [editor, deleting, linkedId]);

    function closeEditor() {
        setEditor(null);
        onBusyChange(false);
    }

    function saved(question: Question) {
        const oldSubject = editor && editor !== "create" ? editor.subject.id : null;
        setQuestions(previous => {
            const remaining = previous.filter(item => item.id !== question.id);
            return question.subject.id === subjectId ? [question, ...remaining] : remaining;
        });
        if (oldSubject !== question.subject.id) {
            if (oldSubject !== null) onCountChange(oldSubject, -1, !!question.archived);
            onCountChange(question.subject.id, 1, !!question.archived);
        }
        // Keep matching search results, but reveal a saved question if the old
        // search no longer matches it. Browsing stays in the selected subject.
        if (editor === "create" && filter === "archived") onFilterChange("all"); // a new question is active
        if (question.subject.id === subjectId) {
            if (![question.id.toString(), question.questionText, question.optionA, question.optionB,
                question.optionC, question.optionD, question.explanation].some(value =>
                value?.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))) setSearch("");
            setPage(1);
        }
        setSuccess(t(editor === "create" ? "questionBank.successCreated" : "questionBank.successUpdated",
            {id: question.id, subject: question.subject.name}));
        closeEditor();
        if (question.subject.id !== subjectId) onSavedElsewhere(question, editor === "create");
    }

    async function confirmDelete() {
        if (!deleting || pending.current) return;
        pending.current = true;
        setSubmitting(true);
        setDeleteError("");
        try {
            await deleteQuestion(deleting.id);
            setQuestions(previous => previous.filter(question => question.id !== deleting.id));
            onCountChange(subjectId, -1, !!deleting.archived);
            setSuccess(t("questionBank.successDeleted", {id: deleting.id}));
            setDeleting(null);
            onBusyChange(false);
        } catch (error: unknown) {
            // 409: the question has been used in a round, so it can only be archived.
            setDeleteError(errorStatus(error) === 409 ? t("questionBank.errors.inUse") : questionMutationError(error));
        } finally {
            pending.current = false;
            setSubmitting(false);
        }
    }

    // No confirmation step: archiving loses nothing and is undone with the same button.
    async function toggleArchived(question: Question) {
        if (pending.current) return;
        pending.current = true;
        setSuccess("");
        setArchiveError(null);
        onBusyChange(true);
        try {
            const saved = await setQuestionArchived(question.id, !question.archived);
            setQuestions(previous => previous.map(item => item.id === saved.id ? saved : item));
            // Out of one count and into the other: the subject's total stays the same.
            onCountChange(subjectId, -1, !saved.archived);
            onCountChange(subjectId, 1, !!saved.archived);
            setSuccess(t(saved.archived ? "questionBank.successArchived" : "questionBank.successRestored", {id: saved.id}));
        } catch (error: unknown) {
            setArchiveError({id: question.id, text: questionMutationError(error)});
        } finally {
            pending.current = false;
            onBusyChange(false);
        }
    }

    useEffect(() => {
        let active = true;
        apiClient<Question[]>(`/api/admin/questions?subjectId=${subjectId}`).then((data) => {
            if (active) {
                setQuestions(data);
                setIsLoading(false);
                const linked = openOnLoadRef.current;
                const index = linked ? data.findIndex(question => question.id === linked) : -1;
                if (index >= 0) {
                    setPage(Math.floor(index / PAGE_SIZE) + 1);   // the page the question is on
                    setLinkedId(data[index].id);
                    onOpenedOnLoadRef.current?.();
                }
            }
        }).catch(() => {
            if (active) {
                setError(t("questionBank.loadQuestionsFailed"));
                setIsLoading(false);
            }
        });
        return () => { active = false; };
    }, [subjectId, t]);

    if (isLoading) return <p role="status">{t("questionBank.loadingQuestions")}</p>;
    if (error) return <p role="alert">{error}</p>;

    const term = search.trim().toLocaleLowerCase();
    const matches = questions.filter(question => [
        question.id.toString(), question.questionText,
        question.optionA, question.optionB, question.optionC, question.optionD,
        question.explanation,
    ].some(value => value?.toLocaleLowerCase().includes(term)));
    // The search result per filter: the numbers on the filter buttons, and the chosen one is the list.
    const byFilter: Record<Filter, Question[]> = {
        all: matches,
        active: matches.filter(question => !question.archived),
        archived: matches.filter(question => question.archived),
    };
    const filtered = byFilter[filter];
    const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
    const currentPage = Math.min(page, Math.max(1, pageCount));

    return <>
        <div className="question-bank-field">
            <input id="question-search" type="search" value={search} aria-label={t("questionBank.searchLabel")}
                placeholder={t("questionBank.searchPlaceholder")}
                onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <div className="question-bank-toolbar">
            <div className="question-filter" role="group" aria-label={t("questionBank.filterLabel")}>
                {FILTERS.map(value => <button key={value} type="button" aria-pressed={value === filter}
                    className="btn btn-secondary"
                    onClick={() => { onFilterChange(value); setPage(1); }}>
                    {t(`questionBank.filter.${value}`, {count: byFilter[value].length})}</button>)}
            </div>
            <button ref={addButton} type="button" className="btn btn-primary" disabled={editor !== null || deleting !== null}
                onClick={() => { setSuccess(""); setEditor("create"); onBusyChange(true); }}>{t("questionBank.addQuestion")}</button>
        </div>
        {success && <p role="status">{success}</p>}
        {editor !== null && <QuestionForm question={editor === "create" ? undefined : editor}
            subjectId={subjectId} subjects={subjects} onSaved={saved} onCancel={closeEditor} />}
        {deleting && <section className="card question-delete-confirmation" aria-labelledby="delete-question-title">
            <h2 id="delete-question-title">{t("questionBank.deleteTitle", {id: deleting.id})}</h2>
            <p>{deleting.questionText}</p>
            <p>{t("questionBank.deleteWarning")}</p>
            {deleteError && <p role="alert">{deleteError}</p>}
            <div className="question-bank-actions">
                <button autoFocus type="button" className="btn btn-secondary" disabled={submitting} onClick={() => {
                    setDeleting(null); onBusyChange(false);
                }}>{t("questionBank.cancelDeletion")}</button>
                <button type="button" className="btn btn-danger" disabled={submitting} onClick={confirmDelete}>
                    {submitting ? t("questionBank.deleting") : t("questionBank.confirmDeletion")}</button>
            </div>
        </section>}
        {questions.length === 0 && <p>{t("questionBank.noQuestions")}</p>}
        {questions.length > 0 && filtered.length === 0 && <p>{t(term ? "questionBank.noMatch" : "questionBank.noneInFilter")}</p>}
        <div className="question-bank-list">
            {filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(question => (
                <article key={question.id} id={`question-${question.id}`} tabIndex={-1}
                    className={`card${question.id === linkedId ? " question-bank-linked" : ""}`}>
                    {question.archived && <p className="question-archived-notice"><strong>{t("questionBank.archivedLabel")}</strong> {t("questionBank.archivedHelp")}</p>}
                    <QuestionImage imageUrl={question.imageUrl} questionText={question.questionText} />
                    <h2 className="card-title">#{question.id}: {question.questionText}</h2>
                    <ol type="A">
                        {[question.optionA, question.optionB, question.optionC, question.optionD].map((option, index) => (
                            <li key={index}>{option}</li>
                        ))}
                    </ol>
                    <p><strong>{t("questionBank.correctAnswer")}</strong> {question.correctAnswer}</p>
                    {question.explanation && <p><strong>{t("questionBank.explanation")}</strong> {question.explanation}</p>}
                    <div className="question-bank-actions">
                        <button type="button" className="btn btn-secondary" aria-label={t("questionBank.editAria", {id: question.id})} disabled={editor !== null || deleting !== null}
                            onClick={() => { setSuccess(""); setEditor(question); onBusyChange(true); }}>{t("questionBank.edit")}</button>
                        <button type="button" className="btn btn-secondary"
                            aria-label={t(question.archived ? "questionBank.restoreAria" : "questionBank.archiveAria", {id: question.id})}
                            disabled={editor !== null || deleting !== null} onClick={() => toggleArchived(question)}>
                            {t(question.archived ? "questionBank.restore" : "questionBank.archive")}</button>
                        <button type="button" className="btn btn-danger" aria-label={t("questionBank.deleteAria", {id: question.id})}
                            disabled={editor !== null || deleting !== null} onClick={() => {
                                setSuccess(""); setDeleteError(""); setDeleting(question);
                                onBusyChange(true);
                            }}>{t("questionBank.delete")}</button>
                    </div>
                    {archiveError?.id === question.id && <p role="alert">{archiveError.text}</p>}
                </article>
            ))}
        </div>
        {pageCount > 1 && <nav className="question-bank-pagination" aria-label={t("questionBank.pagesAria")}>
            <button type="button" className="btn btn-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>{t("questionBank.previous")}</button>
            <span>{t("questionBank.page", {current: currentPage, total: pageCount})}</span>
            <button type="button" className="btn btn-primary" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>{t("questionBank.next")}</button>
        </nav>}
    </>;
};

const QuestionBank = () => {
    const {t} = useTranslation();
    const [busy, setBusy] = useState(false);
    const [success, setSuccess] = useState("");
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [subjectId, setSubjectId] = useState<number | null>(null);
    const [filter, setFilter] = useState<Filter>("all");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    // ?question=12 (e.g. from a feedback report) shows question 12: its subject, its page, highlighted.
    const [searchParams, setSearchParams] = useSearchParams();
    const [openOnLoad, setOpenOnLoad] = useState<number | null>(() => Number(searchParams.get("question")) || null);
    // The link's question as the page opened: the subjects load below uses it
    // once; openOnLoad itself is cleared afterwards, which must not reload.
    const linkedOnStartRef = useRef(openOnLoad);
    const [linkError, setLinkError] = useState("");

    useEffect(() => {
        let active = true;
        apiClient<Subject[]>("/api/subjects").then(async (data) => {
            // For a linked question, start in its subject; otherwise in the first one.
            let startSubject = data[0]?.id ?? null;
            const linkedId = linkedOnStartRef.current;
            if (linkedId) {
                try {
                    const linked: Question = await apiClient(`/api/admin/questions/${linkedId}`);
                    startSubject = linked.subject.id;
                } catch (failure: unknown) {
                    if (active) {
                        setLinkError(t(errorStatus(failure) === 404
                            ? "questionBank.linkedQuestionNotFound"
                            : "questionBank.linkedQuestionFailed", {id: linkedId}));
                        setOpenOnLoad(null);
                    }
                }
            }
            if (active) {
                setSubjects(data);
                setSubjectId(startSubject);
                setIsLoading(false);
            }
        }).catch(() => {
            if (active) {
                setError(t("questionBank.loadSubjectsFailed"));
                setIsLoading(false);
            }
        });
        return () => { active = false; };
    }, [t]);

    return <div className="question-bank">
        <PageTitle title={t("questionBank.title")} subtitle={t("questionBank.subtitle")} />
        {/* The subjects hold the question counts, so they change with every added, archived, moved or deleted question. */}
        {subjects.length > 0 && <MockExamSupplyNotice changeKey={subjects} />}
        {success && <p role="status">{success}</p>}
        {linkError && <p role="alert">{linkError}</p>}
        {isLoading ? <p role="status">{t("questionBank.loadingSubjects")}</p> : error ? <p role="alert">{error}</p> :
            subjects.length === 0 ? <p>{t("questionBank.noSubjects")}</p> : <>
                <div className="question-bank-field question-subject-field">
                    <label htmlFor="question-subject">{t("questionBank.subjectLabel")}</label>
                    <select id="question-subject" value={subjectId ?? ""} disabled={busy}
                        onChange={event => { setSuccess(""); setSubjectId(Number(event.target.value)); }}>
                        {subjects.map(subject => <option key={subject.id} value={subject.id}>
                            {subject.name} ({t("subjects.questionsCount", {count: subject.questionCount + (subject.archivedQuestionCount ?? 0)})})
                        </option>)}
                    </select>
                </div>
                {subjectId !== null && <SubjectQuestions key={subjectId} subjectId={subjectId} subjects={subjects}
                    filter={filter} onFilterChange={setFilter}
                    openOnLoad={openOnLoad}
                    onOpenedOnLoad={() => {
                        // Only once: clear it, and take ?question off the address.
                        setOpenOnLoad(null);
                        setSearchParams({}, {replace: true});
                    }}
                    onBusyChange={value => { setBusy(value); if (value) setSuccess(""); }}
                    onSavedElsewhere={(question, created) => {
                        setSuccess(t(created ? "questionBank.successCreated" : "questionBank.successUpdated",
                            {id: question.id, subject: question.subject.name}));
                        setSubjectId(question.subject.id);
                    }}
                    onCountChange={(id, delta, archived) => setSubjects(previous => previous.map(subject => {
                        if (subject.id !== id) return subject;
                        return archived
                            ? {...subject, archivedQuestionCount: Math.max(0, (subject.archivedQuestionCount ?? 0) + delta)}
                            : {...subject, questionCount: Math.max(0, subject.questionCount + delta)};
                    }))} />}
            </>}
    </div>;
};

export default QuestionBank;
