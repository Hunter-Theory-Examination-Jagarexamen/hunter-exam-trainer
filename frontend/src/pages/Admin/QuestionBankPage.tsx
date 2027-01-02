import {useEffect, useRef, useState} from "react";
import DeleteQuestionDialog from "../../components/admin/DeleteQuestionDialog";
import MockExamSupplyNotice from "../../components/admin/MockExamSupplyNotice";
import QuestionCard from "../../components/admin/QuestionCard";
import PageTitle from "../../components/common/PageTitle";
import type {Subject} from "../../types/subject";
import type {Question} from "../../types/question";
import "../../styles/admin.css";
import QuestionForm from "../../components/admin/QuestionForm";
import {
    getQuestion,
    questionMutationError,
    questionSearchEndpoint,
    setQuestionArchived,
    type QuestionSearchResult,
} from "../../services/adminQuestionService";
import {errorStatus} from "../../services/apiErrors";
import {useApiData} from "../../hooks/useApiData";
import {useDebouncedValue} from "../../hooks/useDebouncedValue";
import {useTranslation} from "react-i18next";
import {useSearchParams} from "react-router-dom";

// How long the admin must stop typing before the search runs.
const SEARCH_DELAY_MS = 300;

// Which questions the list shows, and what each choice asks the backend for.
const FILTERS = ["all", "active", "archived"] as const;
type Filter = typeof FILTERS[number];
const ARCHIVED_BY_FILTER: Record<Filter, boolean | undefined> = {all: undefined, active: false, archived: true};

const QuestionBankPage = () => {
    const {t} = useTranslation();

    // What to show. The backend searches, filters and splits into pages.
    const [subjectId, setSubjectId] = useState<number | null>(null); // null: all subjects
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<Filter>("all");
    const [page, setPage] = useState(0); // the first page is 0, as in the backend
    const searchText = useDebouncedValue(search, SEARCH_DELAY_MS).trim();

    const subjects = useApiData<Subject[] | null>("/api/subjects", t("questionBank.loadSubjectsFailed"), null);
    const result = useApiData<QuestionSearchResult | null>(
        questionSearchEndpoint({
            subjectId: subjectId ?? undefined,
            search: searchText,
            archived: ARCHIVED_BY_FILTER[filter],
            page,
        }),
        t("questionBank.loadQuestionsFailed"), null);

    // ?question=12 (e.g. from a feedback report) shows only question 12.
    const [searchParams, setSearchParams] = useSearchParams();
    const linkedId = Number(searchParams.get("question")) || null;
    const [linked, setLinked] = useState<Question | null>(null);
    const [linkError, setLinkError] = useState("");

    useEffect(() => {
        if (linkedId === null) return;
        let ignore = false;
        getQuestion(linkedId).then(question => {
            if (!ignore) setLinked(question);
        }).catch((failure: unknown) => {
            if (ignore) return;
            setLinkError(t(errorStatus(failure) === 404
                ? "questionBank.linkedQuestionNotFound"
                : "questionBank.linkedQuestionFailed", {id: linkedId}));
            setSearchParams({}, {replace: true}); // show the whole list instead
        });
        return () => { ignore = true; };
    }, [linkedId, setSearchParams, t]);

    const [editor, setEditor] = useState<Question | "create" | null>(null);
    const [deleting, setDeleting] = useState<Question | null>(null);
    const [deletedId, setDeletedId] = useState<number | null>(null); // the latest one
    const [success, setSuccess] = useState("");
    // Shown on the question it is about, which may be far down the list.
    const [archiveError, setArchiveError] = useState<{id: number; text: string} | null>(null);
    const archivePending = useRef(false);
    // "Add question", or "Show all questions" when only a linked one is shown.
    const topButton = useRef<HTMLButtonElement>(null);
    // Not while a question is being deleted: that pop-up blocks the page itself, and a
    // disabled button couldn't get the focus back when it closes.
    const busy = editor !== null;

    // Back to the top of the list, where the message is, when the form closes or a
    // question has been deleted. (A cancelled deletion stays where it was.)
    useEffect(() => {
        if (editor === null) topButton.current?.focus();
    }, [editor, deletedId]);

    // "Previous" and "Next" are below the list, so a new page starts from its top:
    // scrolled there, and with the focus there for keyboard users. Not until the
    // new questions have arrived, and not when a search or filter changes the page.
    const list = useRef<HTMLDivElement>(null);
    const toListTop = useRef(false);

    function goToPage(newPage: number) {
        toListTop.current = true;
        setPage(newPage);
    }

    useEffect(() => {
        if (!toListTop.current) return;
        toListTop.current = false;
        list.current?.focus({preventScroll: true});
        list.current?.scrollIntoView?.({block: "start"});
    }, [result.data, result.error]);

    // After every change: the list, and the subjects, which hold the question counts.
    function reload() {
        result.reload();
        subjects.reload();
    }

    // Leaves the linked question: takes ?question off the address.
    function showAll() {
        setSearchParams({}, {replace: true});
    }

    function saved(question: Question) {
        const created = editor === "create";
        const moved = editor !== null && editor !== "create" && editor.subject.id !== question.subject.id;
        if (created) {
            // Show the new question: it is the newest, so it comes first on page
            // one, as long as no search, filter or other subject hides it.
            setSearch("");
            setPage(0);
            if (filter === "archived") setFilter("all");
            if (subjectId !== null) setSubjectId(question.subject.id);
        }
        setLinked(question);
        setSuccess(t(created ? "questionBank.successCreated"
            : moved ? "questionBank.successMoved" : "questionBank.successUpdated",
            {id: question.id, subject: question.subject.name}));
        setEditor(null);
        reload();
    }

    function deleted(question: Question) {
        setSuccess(t("questionBank.successDeleted", {id: question.id}));
        setDeleting(null);
        setDeletedId(question.id);
        if (linkedId !== null) showAll();
        reload();
    }

    // No confirmation step: archiving loses nothing and is undone with the same button.
    async function toggleArchived(question: Question) {
        if (archivePending.current) return;
        archivePending.current = true;
        setSuccess("");
        setArchiveError(null);
        try {
            const saved = await setQuestionArchived(question.id, !question.archived);
            setLinked(saved);
            setSuccess(t(saved.archived ? "questionBank.successArchived" : "questionBank.successRestored", {id: saved.id}));
            reload();
        } catch (error: unknown) {
            setArchiveError({id: question.id, text: questionMutationError(error)});
        } finally {
            archivePending.current = false;
        }
    }

    // Why the list is empty, or "" when it isn't.
    function emptyText(found: QuestionSearchResult): string {
        if (found.questions.length > 0) return "";
        if (searchText) return t("questionBank.noMatch");
        if (found.allCount > 0) return t("questionBank.noneInFilter");
        return t(subjectId === null ? "questionBank.noQuestions" : "questionBank.noQuestionsInSubject");
    }

    function renderCard(question: Question) {
        return <QuestionCard key={question.id} question={question} disabled={busy}
            error={archiveError?.id === question.id ? archiveError.text : ""}
            onEdit={() => { setSuccess(""); setEditor(question); }}
            onToggleArchived={() => toggleArchived(question)}
            onDelete={() => { setSuccess(""); setDeleting(question); }} />;
    }

    // The message after a change, the add/edit form and the delete pop-up.
    function renderForms(allSubjects: Subject[]) {
        return <>
            {success && <p className="success-banner" role="status">{success}</p>}
            {editor !== null && <QuestionForm question={editor === "create" ? undefined : editor}
                subjectId={subjectId} subjects={allSubjects} onSaved={saved} onCancel={() => setEditor(null)} />}
            {deleting && <DeleteQuestionDialog question={deleting} onDeleted={() => deleted(deleting)}
                onCancel={() => setDeleting(null)} />}
        </>;
    }

    function renderLinked(allSubjects: Subject[], id: number) {
        return <>
            <div className="question-bank-toolbar">
                <p>{t("questionBank.linkedOnly", {id})}</p>
                <button ref={topButton} type="button" className="btn btn-primary" disabled={busy}
                    onClick={() => { setSuccess(""); showAll(); }}>{t("questionBank.showAll")}</button>
            </div>
            {renderForms(allSubjects)}
            {linked?.id === id ? <div className="admin-list">{renderCard(linked)}</div>
                : <p role="status">{t("questionBank.loadingQuestions")}</p>}
        </>;
    }

    function renderList(allSubjects: Subject[], found: QuestionSearchResult) {
        const counts: Record<Filter, number> = {
            all: found.allCount, active: found.activeCount, archived: found.archivedCount,
        };
        const empty = emptyText(found);

        return <>
            <div className="question-bank-toolbar">
                <div className="question-filter" role="group" aria-label={t("questionBank.filterLabel")}>
                    {FILTERS.map(value => <button key={value} type="button" aria-pressed={value === filter}
                        className="btn btn-secondary"
                        onClick={() => { setFilter(value); setPage(0); }}>
                        {t(`questionBank.filter.${value}`, {count: counts[value]})}</button>)}
                </div>
                <button ref={topButton} type="button" className="btn btn-primary page-action" disabled={busy}
                    onClick={() => { setSuccess(""); setEditor("create"); }}>{t("questionBank.addQuestion")}</button>
            </div>
            {renderForms(allSubjects)}
            {result.error ? <p role="alert">{result.error}</p> : <>
                {empty && <p>{empty}</p>}
                <div ref={list} tabIndex={-1} className="admin-list" aria-busy={result.isLoading}>
                    {found.questions.map(renderCard)}
                </div>
                {/* found.page, not page: the backend answers with the last page when a later one is gone. */}
                {found.totalPages > 1 && <nav className="question-bank-pagination" aria-label={t("questionBank.pagesAria")}>
                    <button type="button" className="btn btn-secondary" disabled={found.page === 0}
                        onClick={() => goToPage(found.page - 1)}>{t("questionBank.previous")}</button>
                    <span>{t("questionBank.page", {current: found.page + 1, total: found.totalPages})}</span>
                    <button type="button" className="btn btn-primary" disabled={found.page + 1 >= found.totalPages}
                        onClick={() => goToPage(found.page + 1)}>{t("questionBank.next")}</button>
                </nav>}
            </>}
        </>;
    }

    function renderBank() {
        if (!subjects.data) {
            return subjects.error ? <p role="alert">{subjects.error}</p>
                : <p role="status">{t("questionBank.loadingSubjects")}</p>;
        }
        if (subjects.data.length === 0) return <p>{t("questionBank.noSubjects")}</p>;

        if (linkedId !== null) return renderLinked(subjects.data, linkedId);

        // Archived questions too: the list shows both.
        const questionCount = (subject: Subject) => subject.questionCount + (subject.archivedQuestionCount ?? 0);
        const total = subjects.data.reduce((sum, subject) => sum + questionCount(subject), 0);

        return <>
            <div className="admin-field">
                <input id="question-search" type="search" value={search} aria-label={t("questionBank.searchLabel")}
                    placeholder={t("questionBank.searchPlaceholder")}
                    onChange={event => { setSearch(event.target.value); setPage(0); }} />
            </div>
            <div className="admin-field question-subject-field">
                <label htmlFor="question-subject">{t("questionBank.subjectLabel")}</label>
                <select id="question-subject" value={subjectId ?? ""} disabled={busy}
                    onChange={event => {
                        setSuccess("");
                        setSubjectId(event.target.value ? Number(event.target.value) : null);
                        setPage(0);
                    }}>
                    <option value="">{t("questionBank.allSubjects")} ({t("subjects.questionsCount", {count: total})})</option>
                    {subjects.data.map(subject => <option key={subject.id} value={subject.id}>
                        {subject.name} ({t("subjects.questionsCount", {count: questionCount(subject)})})
                    </option>)}
                </select>
            </div>
            {result.data ? renderList(subjects.data, result.data)
                : result.error ? <p role="alert">{result.error}</p>
                : <p role="status">{t("questionBank.loadingQuestions")}</p>}
        </>;
    }

    return <div className="admin-page">
        <PageTitle title={t("questionBank.title")} subtitle={t("questionBank.subtitle")} />
        {/* The subjects are loaded again after every added, archived, moved or deleted question. */}
        {subjects.data && subjects.data.length > 0 && <MockExamSupplyNotice changeKey={subjects.data} />}
        {linkError && <p role="alert">{linkError}</p>}
        {renderBank()}
    </div>;
};

export default QuestionBankPage;
