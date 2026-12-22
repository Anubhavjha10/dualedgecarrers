import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import { serializeSubjectList } from "@/lib/utils/test-builder";

export const JEE_MAIN_TOP_UP_SUBJECTS = [
  "Physics",
  "Chemistry",
  "Mathematics",
] as const;

export type JeeTopUpSubject = (typeof JEE_MAIN_TOP_UP_SUBJECTS)[number];

export const TARGET_QUESTIONS_PER_SUBJECT = 25;

export interface SubjectTopUpCounts {
  Physics: number;
  Chemistry: number;
  Mathematics: number;
}

export interface PaperTopUpPlanRow {
  paper: TestPaper;
  currentCounts: SubjectTopUpCounts;
  neededCounts: SubjectTopUpCounts;
  plannedAddCounts: SubjectTopUpCounts;
  shortageCounts: SubjectTopUpCounts;
  addedQuestionIds: string[];
  nextQuestionIds: string[];
  nextSubjectString: string;
  nextTotalQuestions: number;
  nextMaxMarks: number;
  totalAdded: number;
  totalNeeded: number;
  totalShortage: number;
  needsUpdate: boolean;
}

export interface JeeTopUpDryRunPlan {
  targetPapers: PaperTopUpPlanRow[];
  papersFound: number;
  papersNeedingUpdate: number;
  papersAlreadyComplete: number;
  totalQuestionsToAttach: number;
  totalNeededBySubject: SubjectTopUpCounts;
  totalAttachBySubject: SubjectTopUpCounts;
  totalShortageBySubject: SubjectTopUpCounts;
  libraryAvailableBySubject: SubjectTopUpCounts;
}

/**
 * Normalizes a subject string into one of the three JEE Main subjects.
 */
export function normalizeJeeSubject(raw: string): JeeTopUpSubject | null {
  const norm = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!norm) return null;
  if (norm === "physics" || norm === "phy") return "Physics";
  if (norm === "chemistry" || norm === "chem") return "Chemistry";
  if (
    norm === "mathematics" ||
    norm === "maths" ||
    norm === "math"
  ) {
    return "Mathematics";
  }
  return null;
}

/**
 * Matches Engineering / JEE Main papers case-insensitively without modifying archived papers.
 */
export function isTargetJeeMainPaper(paper: TestPaper): boolean {
  if (paper.isArchived) return false;
  const isEngineering =
    paper.mainCategory.trim().toLowerCase() === "engineering";
  const isJeeMain = normalizeRuleLabel(paper.examCategory) === "jee main";
  return isEngineering && isJeeMain;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks `needed` unique questions for a subject, excluding any already in the paper,
 * preferring questions with lower usage across other JEE Main papers and balancing
 * across topics using round-robin topic buckets.
 */
function pickBalancedTopUpQuestions(
  pool: TestQuestion[],
  needed: number,
  excludedIds: Set<string>,
  usageCountMap: Map<string, number>
): TestQuestion[] {
  if (needed <= 0) return [];

  const eligible = pool.filter((q) => q.id && !excludedIds.has(q.id));
  if (eligible.length === 0) return [];

  // Group into usage-tier buckets (lowest usage first) so least-used questions are preferred
  const byUsage = new Map<number, TestQuestion[]>();
  for (const q of eligible) {
    const count = usageCountMap.get(q.id) ?? 0;
    const arr = byUsage.get(count);
    if (arr) arr.push(q);
    else byUsage.set(count, [q]);
  }

  const sortedTiers = Array.from(byUsage.keys()).sort((a, b) => a - b);
  const selected: TestQuestion[] = [];

  for (const tier of sortedTiers) {
    if (selected.length >= needed) break;
    const tierQuestions = shuffleArray(byUsage.get(tier) ?? []);

    // Round-robin across topics within this usage tier to keep topic variety balanced
    const topicQueues = new Map<string, TestQuestion[]>();
    for (const q of tierQuestions) {
      const topicKey = (q.topic || "General").trim().toLowerCase();
      const qList = topicQueues.get(topicKey);
      if (qList) qList.push(q);
      else topicQueues.set(topicKey, [q]);
    }

    const keys = shuffleArray(Array.from(topicQueues.keys()));
    let madeProgress = true;
    while (selected.length < needed && madeProgress) {
      madeProgress = false;
      for (const k of keys) {
        if (selected.length >= needed) break;
        const queue = topicQueues.get(k);
        const nextQ = queue?.shift();
        if (nextQ) {
          selected.push(nextQ);
          madeProgress = true;
        }
      }
    }
  }

  return selected;
}

/**
 * Computes a deterministic/non-destructive Dry-Run Top-Up plan across all
 * Engineering / JEE Main test papers without mutating backend state.
 */
export function buildJeeTopUpPlan({
  allPapers,
  libraryQuestions,
  targetPerSubject = TARGET_QUESTIONS_PER_SUBJECT,
}: {
  allPapers: TestPaper[];
  libraryQuestions: TestQuestion[];
  targetPerSubject?: number;
}): JeeTopUpDryRunPlan {
  const targetPapers = allPapers.filter(isTargetJeeMainPaper);
  const questionById = new Map(libraryQuestions.map((q) => [q.id, q]));

  // Bucket library questions by canonical JEE Main subject
  const libraryBySubject: Record<JeeTopUpSubject, TestQuestion[]> = {
    Physics: [],
    Chemistry: [],
    Mathematics: [],
  };
  for (const q of libraryQuestions) {
    const sub = normalizeJeeSubject(q.subject);
    if (sub) {
      libraryBySubject[sub].push(q);
    }
  }

  // Track existing cross-paper usage across JEE Main papers to distribute additions evenly
  const usageCountMap = new Map<string, number>();
  for (const paper of targetPapers) {
    const uniqueInPaper = new Set(paper.questionIds);
    for (const qid of uniqueInPaper) {
      usageCountMap.set(qid, (usageCountMap.get(qid) ?? 0) + 1);
    }
  }

  const totalNeededBySubject: SubjectTopUpCounts = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
  };
  const totalAttachBySubject: SubjectTopUpCounts = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
  };
  const totalShortageBySubject: SubjectTopUpCounts = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
  };

  const rows: PaperTopUpPlanRow[] = targetPapers.map((paper) => {
    const existingIds = [...paper.questionIds];
    const existingIdSet = new Set(existingIds);

    const currentCounts: SubjectTopUpCounts = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };

    for (const qid of existingIdSet) {
      const q = questionById.get(qid);
      if (!q) continue;
      const sub = normalizeJeeSubject(q.subject);
      if (sub) {
        currentCounts[sub] += 1;
      }
    }

    const neededCounts: SubjectTopUpCounts = {
      Physics: Math.max(0, targetPerSubject - currentCounts.Physics),
      Chemistry: Math.max(0, targetPerSubject - currentCounts.Chemistry),
      Mathematics: Math.max(0, targetPerSubject - currentCounts.Mathematics),
    };

    const plannedAddCounts: SubjectTopUpCounts = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };
    const shortageCounts: SubjectTopUpCounts = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };

    const addedQuestionIds: string[] = [];

    for (const subject of JEE_MAIN_TOP_UP_SUBJECTS) {
      const needed = neededCounts[subject];
      totalNeededBySubject[subject] += needed;
      if (needed <= 0) continue;

      const picked = pickBalancedTopUpQuestions(
        libraryBySubject[subject],
        needed,
        existingIdSet,
        usageCountMap
      );

      for (const q of picked) {
        existingIdSet.add(q.id);
        addedQuestionIds.push(q.id);
        usageCountMap.set(q.id, (usageCountMap.get(q.id) ?? 0) + 1);
      }

      plannedAddCounts[subject] = picked.length;
      shortageCounts[subject] = Math.max(0, needed - picked.length);
      totalAttachBySubject[subject] += picked.length;
      totalShortageBySubject[subject] += shortageCounts[subject];
    }

    // Preserve existing order and append only the new unique question IDs
    const nextQuestionIds = [...existingIds, ...addedQuestionIds];

    const existingSubjectParts = paper.subject
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sub of JEE_MAIN_TOP_UP_SUBJECTS) {
      if (
        (currentCounts[sub] > 0 || plannedAddCounts[sub] > 0) &&
        !existingSubjectParts.some((s) => normalizeJeeSubject(s) === sub)
      ) {
        existingSubjectParts.push(sub);
      }
    }
    const nextSubjectString =
      serializeSubjectList(existingSubjectParts) || paper.subject;

    const nextMaxMarks = nextQuestionIds.reduce((sum, qid) => {
      const q = questionById.get(qid);
      return sum + (q ? Number(q.marks) || 0 : 4);
    }, 0);

    const totalAdded =
      plannedAddCounts.Physics +
      plannedAddCounts.Chemistry +
      plannedAddCounts.Mathematics;
    const totalNeeded =
      neededCounts.Physics + neededCounts.Chemistry + neededCounts.Mathematics;
    const totalShortage =
      shortageCounts.Physics +
      shortageCounts.Chemistry +
      shortageCounts.Mathematics;

    return {
      paper,
      currentCounts,
      neededCounts,
      plannedAddCounts,
      shortageCounts,
      addedQuestionIds,
      nextQuestionIds,
      nextSubjectString,
      nextTotalQuestions: nextQuestionIds.length,
      nextMaxMarks,
      totalAdded,
      totalNeeded,
      totalShortage,
      needsUpdate: addedQuestionIds.length > 0,
    };
  });

  const papersNeedingUpdate = rows.filter((r) => r.needsUpdate).length;
  const papersAlreadyComplete = rows.filter(
    (r) => r.totalNeeded === 0
  ).length;
  const totalQuestionsToAttach =
    totalAttachBySubject.Physics +
    totalAttachBySubject.Chemistry +
    totalAttachBySubject.Mathematics;

  return {
    targetPapers: rows,
    papersFound: rows.length,
    papersNeedingUpdate,
    papersAlreadyComplete,
    totalQuestionsToAttach,
    totalNeededBySubject,
    totalAttachBySubject,
    totalShortageBySubject,
    libraryAvailableBySubject: {
      Physics: libraryBySubject.Physics.length,
      Chemistry: libraryBySubject.Chemistry.length,
      Mathematics: libraryBySubject.Mathematics.length,
    },
  };
}
