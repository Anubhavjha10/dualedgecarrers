import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import { buildAutoSlug, serializeSubjectList } from "@/lib/utils/test-builder";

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

export type PaperRebalanceAction = "TOP_UP" | "SPLIT" | "NO_CHANGE";

export interface SplitPaperDraftSpec {
  partNumber: number;
  title: string;
  slug: string;
  subject: JeeTopUpSubject;
  questionIds: string[];
  totalQuestions: number;
  maxMarks: number;
}

export interface PaperTopUpPlanRow {
  paper: TestPaper;
  action: PaperRebalanceAction;
  activeSubjects: JeeTopUpSubject[];
  ignoredSubjects: JeeTopUpSubject[];
  currentCounts: SubjectTopUpCounts;
  neededCounts: SubjectTopUpCounts;
  plannedAddCounts: SubjectTopUpCounts;
  shortageCounts: SubjectTopUpCounts;
  addedQuestionIds: string[];
  nextQuestionIds: string[];
  nextSubjectString: string;
  nextTotalQuestions: number;
  nextMaxMarks: number;
  splitPapers: SplitPaperDraftSpec[];
  totalAdded: number;
  totalNeeded: number;
  totalShortage: number;
  needsUpdate: boolean;
}

export interface JeeTopUpDryRunPlan {
  targetPapers: PaperTopUpPlanRow[];
  papersFound: number;
  papersToTopUp: number;
  papersToSplit: number;
  newSplitPapersCount: number;
  papersNeedingUpdate: number;
  papersAlreadyComplete: number;
  ignoredZeroSubjectsCount: number;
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
  if (norm === "mathematics" || norm === "maths" || norm === "math") {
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

function chunkIds(ids: string[], chunkSize: number): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    chunks.push(ids.slice(i, i + chunkSize));
  }
  return chunks;
}

function allocateUniqueSlug(baseTitle: string, usedSlugs: Set<string>): string {
  const rawBase = buildAutoSlug(baseTitle) || `jee-paper-${Date.now()}`;
  let candidate = rawBase;
  let counter = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${rawBase}-${counter}`;
    counter += 1;
  }
  usedSlugs.add(candidate);
  return candidate;
}

function allocateUniqueTitle(
  desiredTitle: string,
  usedTitles: Set<string>
): string {
  const trimmed = desiredTitle.trim();
  if (!usedTitles.has(trimmed.toLowerCase())) {
    usedTitles.add(trimmed.toLowerCase());
    return trimmed;
  }
  let counter = 2;
  let candidate = `${trimmed} (${counter})`;
  while (usedTitles.has(candidate.toLowerCase())) {
    counter += 1;
    candidate = `${trimmed} (${counter})`;
  }
  usedTitles.add(candidate.toLowerCase());
  return candidate;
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
 * Computes a non-destructive Dry-Run Top-Up & Rebalance plan across all
 * Engineering / JEE Main test papers:
 * - Strictly ignores any subject with 0 questions in a paper.
 * - Case A (multi-subject > 0): tops up active subjects < 25 to 25 (leaves >= 25 untouched).
 * - Case B (single-subject > 0): if > 25, keeps first 25 in original and splits excess
 *   into new 25-max papers; if < 25, tops up that single active subject to 25.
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

  const usedSlugs = new Set(
    allPapers.map((p) => p.slug.trim().toLowerCase()).filter(Boolean)
  );
  const usedTitles = new Set(
    allPapers.map((p) => p.title.trim().toLowerCase()).filter(Boolean)
  );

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

  let ignoredZeroSubjectsCount = 0;

  const rows: PaperTopUpPlanRow[] = targetPapers.map((paper) => {
    const dedupedIds = Array.from(new Set(paper.questionIds.filter(Boolean)));
    const existingIdSet = new Set(dedupedIds);

    const currentCounts: SubjectTopUpCounts = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };

    for (const qid of dedupedIds) {
      const q = questionById.get(qid);
      if (!q) continue;
      const sub = normalizeJeeSubject(q.subject);
      if (sub) {
        currentCounts[sub] += 1;
      }
    }

    // Strictly distinguish active (>0) vs ignored (0) subjects
    const activeSubjects = JEE_MAIN_TOP_UP_SUBJECTS.filter(
      (sub) => currentCounts[sub] > 0
    );
    const ignoredSubjects = JEE_MAIN_TOP_UP_SUBJECTS.filter(
      (sub) => currentCounts[sub] === 0
    );
    ignoredZeroSubjectsCount += ignoredSubjects.length;

    const neededCounts: SubjectTopUpCounts = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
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

    const computeMarks = (ids: string[]) =>
      ids.reduce((sum, qid) => {
        const q = questionById.get(qid);
        return sum + (q ? Number(q.marks) || 0 : 4);
      }, 0);

    // CASE B (Split): Single active subject with > targetPerSubject questions
    if (
      activeSubjects.length === 1 &&
      currentCounts[activeSubjects[0]] > targetPerSubject
    ) {
      const singleSubject = activeSubjects[0];
      const activeIds = dedupedIds.filter((qid) => {
        const q = questionById.get(qid);
        return q ? normalizeJeeSubject(q.subject) === singleSubject : false;
      });
      const nonSubjectIds = dedupedIds.filter((qid) => !activeIds.includes(qid));

      const keptActiveIds = activeIds.slice(0, targetPerSubject);
      const remainingActiveIds = activeIds.slice(targetPerSubject);
      const nextQuestionIds = [...keptActiveIds, ...nonSubjectIds];

      const chunks = chunkIds(remainingActiveIds, targetPerSubject);
      const splitPapers: SplitPaperDraftSpec[] = chunks.map((chunk, idx) => {
        const desiredTitle =
          chunks.length === 1
            ? `${paper.title.trim()} - New`
            : `${paper.title.trim()} - Part ${idx + 2} (New)`;
        const title = allocateUniqueTitle(desiredTitle, usedTitles);
        const slug = allocateUniqueSlug(title, usedSlugs);
        return {
          partNumber: idx + 2,
          title,
          slug,
          subject: singleSubject,
          questionIds: chunk,
          totalQuestions: chunk.length,
          maxMarks: computeMarks(chunk),
        };
      });

      const nextSubjectString = serializeSubjectList([singleSubject]) || paper.subject;

      return {
        paper,
        action: "SPLIT",
        activeSubjects,
        ignoredSubjects,
        currentCounts,
        neededCounts,
        plannedAddCounts,
        shortageCounts,
        addedQuestionIds: [],
        nextQuestionIds,
        nextSubjectString,
        nextTotalQuestions: nextQuestionIds.length,
        nextMaxMarks: computeMarks(nextQuestionIds),
        splitPapers,
        totalAdded: 0,
        totalNeeded: 0,
        totalShortage: 0,
        needsUpdate: true,
      };
    }

    // CASE A (Multi-Subject) or CASE B (< 25 Single-Subject):
    // Top up ONLY active (>0) subjects that have < targetPerSubject; ignore 0-count subjects.
    const addedQuestionIds: string[] = [];

    for (const subject of activeSubjects) {
      const curr = currentCounts[subject];
      if (curr >= targetPerSubject) continue;

      const needed = targetPerSubject - curr;
      neededCounts[subject] = needed;
      totalNeededBySubject[subject] += needed;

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

    const nextQuestionIds = [...dedupedIds, ...addedQuestionIds];

    const existingSubjectParts = paper.subject
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const sub of activeSubjects) {
      if (!existingSubjectParts.some((s) => normalizeJeeSubject(s) === sub)) {
        existingSubjectParts.push(sub);
      }
    }
    const nextSubjectString =
      serializeSubjectList(existingSubjectParts) || paper.subject;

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

    const action: PaperRebalanceAction =
      totalAdded > 0 ? "TOP_UP" : "NO_CHANGE";

    return {
      paper,
      action,
      activeSubjects,
      ignoredSubjects,
      currentCounts,
      neededCounts,
      plannedAddCounts,
      shortageCounts,
      addedQuestionIds,
      nextQuestionIds,
      nextSubjectString,
      nextTotalQuestions: nextQuestionIds.length,
      nextMaxMarks: computeMarks(nextQuestionIds),
      splitPapers: [],
      totalAdded,
      totalNeeded,
      totalShortage,
      needsUpdate: addedQuestionIds.length > 0,
    };
  });

  const papersToTopUp = rows.filter((r) => r.action === "TOP_UP").length;
  const papersToSplit = rows.filter((r) => r.action === "SPLIT").length;
  const newSplitPapersCount = rows.reduce(
    (sum, r) => sum + r.splitPapers.length,
    0
  );
  const papersNeedingUpdate = rows.filter((r) => r.needsUpdate).length;
  const papersAlreadyComplete = rows.filter(
    (r) => r.action === "NO_CHANGE" && r.totalShortage === 0
  ).length;
  const totalQuestionsToAttach =
    totalAttachBySubject.Physics +
    totalAttachBySubject.Chemistry +
    totalAttachBySubject.Mathematics;

  return {
    targetPapers: rows,
    papersFound: rows.length,
    papersToTopUp,
    papersToSplit,
    newSplitPapersCount,
    papersNeedingUpdate,
    papersAlreadyComplete,
    ignoredZeroSubjectsCount,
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
