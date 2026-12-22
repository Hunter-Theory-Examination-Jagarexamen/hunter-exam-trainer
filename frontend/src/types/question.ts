export interface Question {

    id: number;
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    imageUrl?: string | null;
    correctAnswer: string;
    explanation: string;
    // True when an admin has taken the question out of use.
    archived?: boolean;
    subject: {
        id: number;
        name: string;
        description: string;
    }
}
