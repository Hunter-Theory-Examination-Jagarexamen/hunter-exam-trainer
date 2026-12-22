import apiClient from "../api/apiClient";
import {backendReference, errorStatus} from "./apiErrors";
import i18n from "../i18n/config";
import type {Question} from "../types/question";

export interface QuestionRequest {
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctAnswer: string;
    explanation: string;
    imageUrl?: string | null;
    subjectId: number;
}

const endpoint = "/api/admin/questions";

// What to search the question bank for; a filter left out means "any".
export interface QuestionSearchFilter {
    subjectId?: number;
    search?: string;
    archived?: boolean;
    page?: number; // starts at 0
}

// One page of questions. The counts cover all pages, whichever `archived` filter is chosen.
export interface QuestionSearchResult {
    questions: Question[];
    page: number; // the last page when a later one was asked for
    totalPages: number;
    allCount: number;
    activeCount: number;
    archivedCount: number;
}

// The address to load for a search. Only the filters that are set go into it,
// e.g. ?search=r%C3%A4v&archived=false
export const questionSearchEndpoint = ({subjectId, search, archived, page}: QuestionSearchFilter): string => {
    const params = new URLSearchParams();
    if (subjectId !== undefined) params.set("subjectId", String(subjectId));
    if (search?.trim()) params.set("search", search.trim());
    if (archived !== undefined) params.set("archived", String(archived));
    if (page) params.set("page", String(page));
    const query = params.toString();
    return `${endpoint}${query ? `?${query}` : ""}`;
};

// One question, with the correct answer (admin only).
export const getQuestion = (id: number): Promise<Question> =>
    apiClient(`/api/admin/questions/${id}`);

// A mock exam can't start while `available` is lower than `required`.
export interface MockExamSupply {
    available: number;
    required: number;
}

export const getMockExamSupply = (): Promise<MockExamSupply> =>
    apiClient(`${endpoint}/mock-exam-supply`);

export const createQuestion = (request: QuestionRequest): Promise<Question> =>
    apiClient(endpoint, {method: "POST", body: JSON.stringify(request)});

export const updateQuestion = (id: number, request: QuestionRequest): Promise<Question> =>
    apiClient(`${endpoint}/${id}`, {method: "PUT", body: JSON.stringify(request)});

// Archives the question (true) or restores it (false).
export const setQuestionArchived = (id: number, archived: boolean): Promise<Question> =>
    apiClient(`${endpoint}/${id}/archived`, {method: "PATCH", body: JSON.stringify({archived})});

export const deleteQuestion = async (id: number): Promise<void> => {
    await apiClient(`${endpoint}/${id}`, {method: "DELETE"});
};

// Picks the user message from the HTTP status (see "Error responses" in the README),
// not from the wording of the backend's message.
export function questionMutationError(error: unknown): string {
    const fallback = i18n.t("questionBank.errors.requestFailed");
    const status = errorStatus(error);
    if (status === undefined) return fallback; // no response, e.g. the network is down
    switch (status) {
        case 401:
        case 403:
            return i18n.t("questionBank.errors.noPermission");
        case 404:
            // Either the question or its subject was deleted by someone else.
            return i18n.t("questionBank.errors.notFound");
        case 400:
            // The form checks the fields first, so this is rare: a general text, not the backend's.
            return i18n.t("questionBank.errors.invalidInput");
    }
    const reference = backendReference(error);
    if (status >= 500 && reference) return i18n.t("errors.UNEXPECTED_WITH_REFERENCE", {reference});
    return fallback;
}
