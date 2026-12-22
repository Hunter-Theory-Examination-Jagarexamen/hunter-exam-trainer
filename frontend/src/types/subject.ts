export interface Subject {

    id: number;
    name: string;
    description: string;
    // Active questions: the ones participants get.
    questionCount: number;
    archivedQuestionCount?: number;
    includedInMockExam: boolean;
}