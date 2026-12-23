import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";

export interface SubjectMarksSummary {
  subject: string;
  questionCount: number;
  currentMarks: number;
  expectedMarks: number;
  hasMismatch: boolean;
}

export interface PaperMarksFixRow {
  paper: TestPaper;
  totalQuestions: number;
  currentTotalMarks: number;
  expectedTotalMarks: number;
  mismatchedQuestionsCount: number;
  mismatchedQuestionIds: string[];
  subjectBreakdown: SubjectMarksSummary[];
}

export interface MarksNormalizationPlan {
  totalPapersScanned: number;
  affectedPapers: PaperMarksFixRow[];
  uniqueQuestionsToFix: TestQuestion[];
}

export function isJeeOrNeetPaper(paper: TestPaper): boolean {
  if (paper.isArchived) return false;
  const main = paper.mainCategory.trim().toLowerCase();
  const exam = normalizeRuleLabel(paper.examCategory);
  if (main === "engineering" && exam === "jee main") return true;
  if (main === "medical" && (exam === "neet" || exam === "neet ug")) return true;
  return false;
}

/**
 * Scans all active Engineering / JEE Main and Medical / NEET papers to find any
 * questions where marks !== 4 or negativeMarks !== 1, or cached paper maxMarks !== totalQuestions * 4.
 */
export function buildMarksNormalizationPlan({
  allPapers,
  libraryQuestions,
}: {
  allPapers: TestPaper[];
  libraryQuestions: TestQuestion[];
}): MarksNormalizationPlan {
  const targetPapers = allPapers.filter(isJeeOrNeetPaper);
  const questionById = new Map(libraryQuestions.map((q) => [q.id, q]));

  const affectedPapers: PaperMarksFixRow[] = [];
  const uniqueBadQuestions = new Map<string, TestQuestion>();

  for (const paper of targetPapers) {
    const dedupedIds = Array.from(new Set(paper.questionIds.filter(Boolean)));
    const totalQuestions = dedupedIds.length || paper.totalQuestions;
    const expectedTotalMarks = totalQuestions * 4;

    const subjectBuckets = new Map<
      string,
      { count: number; currentMarks: number; hasMismatch: boolean }
    >();
    const mismatchedQuestionIds: string[] = [];
    let attachedMarksSum = 0;

    for (const qid of dedupedIds) {
      const q = questionById.get(qid);
      if (!q) continue;
      const qMarks = Number(q.marks ?? 0);
      const qNeg = Number(q.negativeMarks ?? 0);
      const isBad = qMarks !== 4 || qNeg !== 1;
      attachedMarksSum += qMarks;

      if (isBad) {
        mismatchedQuestionIds.push(q.id);
        if (!uniqueBadQuestions.has(q.id)) {
          uniqueBadQuestions.set(q.id, q);
        }
      }

      const label = q.subject.trim() || "General";
      const existing = subjectBuckets.get(label) ?? {
        count: 0,
        currentMarks: 0,
        hasMismatch: false,
      };
      existing.count += 1;
      existing.currentMarks += qMarks;
      if (qMarks !== 4) existing.hasMismatch = true;
      subjectBuckets.set(label, existing);
    }

    const currentTotalMarks =
      dedupedIds.length > 0 ? attachedMarksSum : Number(paper.maxMarks ?? 0);
    const hasPaperTotalMismatch =
      Number(paper.maxMarks ?? 0) !== expectedTotalMarks ||
      currentTotalMarks !== expectedTotalMarks;

    if (mismatchedQuestionIds.length > 0 || hasPaperTotalMismatch) {
      const subjectBreakdown: SubjectMarksSummary[] = Array.from(
        subjectBuckets.entries()
      ).map(([subject, stats]) => ({
        subject,
        questionCount: stats.count,
        currentMarks: stats.currentMarks,
        expectedMarks: stats.count * 4,
        hasMismatch: stats.hasMismatch,
      }));

      affectedPapers.push({
        paper,
        totalQuestions,
        currentTotalMarks:
          currentTotalMarks !== expectedTotalMarks
            ? currentTotalMarks
            : Number(paper.maxMarks ?? expectedTotalMarks),
        expectedTotalMarks,
        mismatchedQuestionsCount: mismatchedQuestionIds.length,
        mismatchedQuestionIds,
        subjectBreakdown,
      });
    }
  }

  return {
    totalPapersScanned: targetPapers.length,
    affectedPapers,
    uniqueQuestionsToFix: Array.from(uniqueBadQuestions.values()),
  };
}
