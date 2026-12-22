// A small stand-in for the backend's question bank, for tests of the admin page.
// It remembers changes, so a list that is loaded again shows them. Use it with
//     vi.mocked(apiClient).mockImplementation(fakeQuestionBank(subjects, questions));

import type apiClient from "../api/apiClient";
import type {Question} from "../types/question";

interface FakeSubject {
    id: number;
    name: string;
    description: string;
}

const PAGE_SIZE = 20; // as in the backend

export function fakeQuestionBank(subjects: FakeSubject[], initial: Question[]): typeof apiClient {
    let questions = [...initial];

    function search(params: URLSearchParams) {
        const subjectId = params.get("subjectId");
        const text = (params.get("search") ?? "").toLowerCase();
        const archived = params.get("archived");
        const matches = questions.filter(question =>
            (subjectId === null || question.subject.id === Number(subjectId)) &&
            [question.id, question.questionText, question.optionA, question.optionB, question.optionC,
                question.optionD, question.explanation].some(value => String(value).toLowerCase().includes(text)));
        const shown = matches.filter(question => archived === null || !!question.archived === (archived === "true"));
        const totalPages = Math.ceil(shown.length / PAGE_SIZE);
        const page = Math.min(Number(params.get("page") ?? 0), Math.max(0, totalPages - 1));
        const archivedCount = matches.filter(question => question.archived).length;
        return {
            questions: shown.sort((a, b) => b.id - a.id).slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
            page, totalPages, allCount: matches.length, activeCount: matches.length - archivedCount, archivedCount,
        };
    }

    function save(id: number, changes: Partial<Question>) {
        const saved = {...questions.find(question => question.id === id), ...changes, id} as Question;
        questions = [...questions.filter(question => question.id !== id), saved];
        return saved;
    }

    const answer = async (endpoint: string, options: RequestInit = {}) => {
        const url = new URL(endpoint, "http://localhost");
        const id = Number(url.pathname.split("/")[4]); // /api/admin/questions/<id>
        const body = options.body ? JSON.parse(options.body as string) : {};

        if (url.pathname === "/api/subjects") {
            return subjects.map(subject => {
                const own = questions.filter(question => question.subject.id === subject.id);
                const archivedQuestionCount = own.filter(question => question.archived).length;
                return {...subject, questionCount: own.length - archivedQuestionCount, archivedQuestionCount};
            });
        }
        if (url.pathname === "/api/admin/questions/mock-exam-supply") return {available: 100, required: 70};
        if (options.method === "PATCH") return save(id, {archived: body.archived});
        if (options.method === "DELETE") {
            questions = questions.filter(question => question.id !== id);
            return null;
        }
        if (options.method === "POST" || options.method === "PUT") {
            const {subjectId, ...fields} = body;
            const subject = subjects.find(item => item.id === subjectId)!;
            return save(options.method === "PUT" ? id : Math.max(0, ...questions.map(question => question.id)) + 1,
                {...fields, subject});
        }
        if (url.pathname === "/api/admin/questions") return search(url.searchParams);
        const found = questions.find(question => question.id === id);
        if (!found) throw Object.assign(new Error('{"message":"Question not found"}'), {status: 404});
        return found;
    };
    return answer as typeof apiClient;
}
