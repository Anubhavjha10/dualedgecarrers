import type {
  PublicTestQuestion,
  QuestionEvaluation,
  TestPaper,
  TestQuestion,
  TestResult,
} from "@/lib/types/platform";

/**
 * Strips answer keys and explanations before serving questions to a student
 * inside the online test interface.
 */
export function sanitizeQuestionsForExam(
  questions: TestQuestion[]
): PublicTestQuestion[] {
  return questions.map(
    ({ correctOptionIndex: _c, explanation: _e, ...publicQuestion }) =>
      publicQuestion
  );
}

/**
 * Grades a submitted test attempt cleanly on submission and computes metrics.
 * In production, this runs on a secure backend route / Cloud Function.
 */
export function gradeTestSubmission({
  studentId,
  testPaper,
  questions,
  answers,
  timeTakenSeconds,
}: {
  studentId: string;
  testPaper: TestPaper;
  questions: TestQuestion[];
  answers: Record<string, number | null>;
  timeTakenSeconds: number;
}): TestResult {
  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const evaluations: QuestionEvaluation[] = questions.map((q) => {
    const selected =
      answers[q.id] !== undefined && answers[q.id] !== null
        ? answers[q.id]
        : null;

    if (selected === null) {
      unansweredCount += 1;
      return {
        questionId: q.id,
        questionText: q.questionText,
        subject: q.subject,
        options: q.options,
        selectedIndex: null,
        correctIndex: q.correctOptionIndex,
        isCorrect: false,
        isUnanswered: true,
        marksAwarded: 0,
        explanation: q.explanation,
      };
    }

    const isCorrect = selected === q.correctOptionIndex;
    if (isCorrect) {
      correctCount += 1;
      score += q.marks;
    } else {
      incorrectCount += 1;
      score -= q.negativeMarks;
    }

    return {
      questionId: q.id,
      questionText: q.questionText,
      subject: q.subject,
      options: q.options,
      selectedIndex: selected,
      correctIndex: q.correctOptionIndex,
      isCorrect,
      isUnanswered: false,
      marksAwarded: isCorrect ? q.marks : -q.negativeMarks,
      explanation: q.explanation,
    };
  });

  const attempted = correctCount + incorrectCount;
  const accuracyPercentage =
    attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;

  const maxMarks = questions.reduce((sum, q) => sum + q.marks, 0);

  return {
    id: `res-${Date.now()}`,
    attemptId: `att-${Date.now()}`,
    studentId,
    testPaperId: testPaper.id,
    testTitle: testPaper.title,
    examCategory: testPaper.examCategory,
    score,
    maxMarks,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracyPercentage,
    timeTakenSeconds,
    submittedAt: new Date().toISOString().split("T")[0],
    evaluations,
  };
}

/**
 * Future Firebase & Razorpay Integration Contract Placeholders.
 * Kept intentionally unimplemented at this frontend-only stage so backend
 * credentials and server-side verification can be plugged in safely later.
 */
export const BackendIntegrationConfig = {
  authProvider: "spring-security-jwt-refresh" as const,
  databaseProvider: "postgresql-spring-boot" as const,
  paymentGateway: "razorpay-spring-boot-verified" as const,
  isBackendConfigured: true,
};
