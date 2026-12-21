import {
  normalizeRuleLabel,
  topicStringsMatch,
  type ExamSubjectWeightRule,
  type ExamTopicWeightRule,
} from "@/lib/config/exam-paper-rules";
import type { BackendTestQuestionResponse } from "@/lib/services/platform-api";
import type {
  TestDifficulty,
  TestPaper,
  TestQuestion,
} from "@/lib/types/platform";

const AUTO_GEN_HISTORY_KEY = "dualedge_auto_gen_history_v1";
const MAX_HISTORY_ENTRIES = 12;

interface AutoGenHistoryEntry {
  paperId: string;
  subject: string;
  questionIds: string[];
  generatedAt: string;
}

export interface AllocatedTopicRule extends ExamTopicWeightRule {
  requiredCount: number;
}

export interface StrictLibraryQuestion extends TestQuestion {
  strictDifficulty: TestDifficulty | null;
  rawDifficultyValue: string;
  /** Set when selected from another topic of the same subject to cover a topic shortage */
  replacementForTopic?: string;
}

export interface TopicReplacementSource {
  donorTopic: string;
  count: number;
}

export interface TopicSubstitutionSummary {
  originalTopic: string;
  required: number;
  originalAvailable: number;
  missingCount: number;
  replacedCount: number;
  donorTopics: TopicReplacementSource[];
}

export interface TopicGenerationPreviewRow {
  topic: string;
  required: number;
  available: number;
  selected: number;
  directSelected: number;
  replacementCount: number;
  shortage: number;
  status: "Complete" | "Replaced" | "Insufficient";
  matchedLibraryTopics: string[];
  replacedFromTopics: TopicReplacementSource[];
}

export interface AutoPaperGenerationResult {
  examLabel: string;
  subCategoryLabel: string;
  subjectLabel: string;
  difficulty: TestDifficulty;
  difficultyPriority: [TestDifficulty, TestDifficulty, TestDifficulty];
  difficultyBreakdown: Record<TestDifficulty, number>;
  totalRequired: number;
  totalAvailableEligible: number;
  totalSelected: number;
  totalReplaced: number;
  totalShortage: number;
  isComplete: boolean;
  excludedInvalidDifficultyCount: number;
  subjectLibraryTotalCount: number;
  topicRows: TopicGenerationPreviewRow[];
  substitutions: TopicSubstitutionSummary[];
  shortageMessages: string[];
  selectedQuestions: StrictLibraryQuestion[];
  selectedQuestionIds: string[];
  extraTotalMarks: number;
}

export function getDifficultyPriorityOrder(
  preferred: TestDifficulty
): [TestDifficulty, TestDifficulty, TestDifficulty] {
  switch (preferred) {
    case "Easy":
      return ["Easy", "Moderate", "Hard"];
    case "Hard":
      return ["Hard", "Moderate", "Easy"];
    case "Moderate":
    default:
      return ["Moderate", "Easy", "Hard"];
  }
}

export function parseStrictDifficulty(raw: unknown): TestDifficulty | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().toUpperCase();
  if (trimmed === "EASY") return "Easy";
  if (trimmed === "MODERATE") return "Moderate";
  if (trimmed === "HARD") return "Hard";
  return null;
}

export function toStrictLibraryQuestion(
  raw: BackendTestQuestionResponse
): StrictLibraryQuestion {
  const strictDifficulty = parseStrictDifficulty(raw.difficulty);
  return {
    id: raw.id,
    subject: raw.subject ?? "",
    topic: raw.topic ?? "",
    difficulty: strictDifficulty ?? "Moderate",
    strictDifficulty,
    rawDifficultyValue:
      typeof raw.difficulty === "string" ? raw.difficulty : String(raw.difficulty ?? ""),
    questionText: raw.questionText,
    questionImage: raw.questionImage ?? undefined,
    options: raw.options,
    correctOptionIndex: raw.correctOptionIndex,
    explanation: raw.explanation ?? "",
    marks: raw.marks,
    negativeMarks: raw.negativeMarks,
  };
}

/**
 * Deterministic Hamilton / largest-remainder allocation so fractional weights
 * sum to the exact configured subject total (e.g., 50 for NEET, 60 for JEE Main).
 */
export function allocateTopicCounts(
  topics: ExamTopicWeightRule[],
  targetTotal: number
): AllocatedTopicRule[] {
  if (topics.length === 0 || targetTotal <= 0) {
    return topics.map((t) => ({ ...t, requiredCount: 0 }));
  }

  const totalWeight = topics.reduce((sum, t) => sum + Math.max(0, t.weight), 0);
  if (totalWeight <= 0) {
    return topics.map((t) => ({ ...t, requiredCount: 0 }));
  }

  const exactQuotas = topics.map(
    (t) => (Math.max(0, t.weight) / totalWeight) * targetTotal
  );
  const floors = exactQuotas.map((q) => Math.floor(q + 1e-9));
  const floorSum = floors.reduce((sum, v) => sum + v, 0);
  const remaining = Math.max(0, targetTotal - floorSum);

  const rankedIndices = topics
    .map((_, idx) => ({
      idx,
      remainder: exactQuotas[idx] - floors[idx],
    }))
    .sort((a, b) => {
      if (Math.abs(b.remainder - a.remainder) > 1e-9) {
        return b.remainder - a.remainder;
      }
      return a.idx - b.idx;
    });

  for (let k = 0; k < remaining && k < rankedIndices.length; k += 1) {
    floors[rankedIndices[k].idx] += 1;
  }

  return topics.map((t, idx) => ({
    ...t,
    requiredCount: floors[idx],
  }));
}

export function loadAutoGenHistory(): AutoGenHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(AUTO_GEN_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AutoGenHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function recordAutoGenHistory(
  paperId: string,
  subject: string,
  questionIds: string[]
): void {
  if (typeof window === "undefined" || questionIds.length === 0) return;
  try {
    const prev = loadAutoGenHistory();
    const next: AutoGenHistoryEntry[] = [
      {
        paperId,
        subject,
        questionIds: Array.from(new Set(questionIds)),
        generatedAt: new Date().toISOString(),
      },
      ...prev,
    ].slice(0, MAX_HISTORY_ENTRIES);
    window.localStorage.setItem(AUTO_GEN_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function subjectMatchesRule(
  questionSubject: string,
  rule: ExamSubjectWeightRule,
  activeSubject: string
): boolean {
  const normQ = normalizeRuleLabel(questionSubject);
  if (!normQ) return false;

  const normActive = normalizeRuleLabel(activeSubject);
  if (normQ === normActive) return true;

  if (normalizeRuleLabel(rule.subject) === normQ) return true;
  return rule.subjectAliases.some((al) => normalizeRuleLabel(al) === normQ);
}

function matchQuestionToTopic(
  questionTopic: string,
  allocatedTopics: AllocatedTopicRule[]
): AllocatedTopicRule | null {
  if (!questionTopic || !normalizeRuleLabel(questionTopic)) return null;

  for (const ruleTopic of allocatedTopics) {
    if (topicStringsMatch(questionTopic, ruleTopic.topic)) {
      return ruleTopic;
    }
  }
  for (const ruleTopic of allocatedTopics) {
    if (ruleTopic.aliases.some((alias) => topicStringsMatch(questionTopic, alias))) {
      return ruleTopic;
    }
  }
  return null;
}

function orderByUsagePenalty(
  items: StrictLibraryQuestion[],
  usagePenaltyMap: Map<string, number>
): StrictLibraryQuestion[] {
  const buckets = new Map<number, StrictLibraryQuestion[]>();
  for (const q of items) {
    const score = usagePenaltyMap.get(q.id) ?? 0;
    const list = buckets.get(score) ?? [];
    list.push(q);
    buckets.set(score, list);
  }
  const sortedScores = Array.from(buckets.keys()).sort((a, b) => a - b);
  const ordered: StrictLibraryQuestion[] = [];
  for (const score of sortedScores) {
    ordered.push(...fisherYatesShuffle(buckets.get(score) ?? []));
  }
  return ordered;
}

function selectWithPreferredDifficultyMix(params: {
  availableForTopic: StrictLibraryQuestion[];
  requiredCount: number;
  priorityOrder: [TestDifficulty, TestDifficulty, TestDifficulty];
  usagePenaltyMap: Map<string, number>;
}): StrictLibraryQuestion[] {
  const { availableForTopic, requiredCount, priorityOrder, usagePenaltyMap } =
    params;
  if (requiredCount <= 0 || availableForTopic.length === 0) return [];

  const [prefDiff, sec1Diff, sec2Diff] = priorityOrder;
  const prefOrdered = orderByUsagePenalty(
    availableForTopic.filter((q) => q.strictDifficulty === prefDiff),
    usagePenaltyMap
  );
  const sec1Ordered = orderByUsagePenalty(
    availableForTopic.filter((q) => q.strictDifficulty === sec1Diff),
    usagePenaltyMap
  );
  const sec2Ordered = orderByUsagePenalty(
    availableForTopic.filter((q) => q.strictDifficulty === sec2Diff),
    usagePenaltyMap
  );

  const secTotalAvail = sec1Ordered.length + sec2Ordered.length;
  const totalAvail = prefOrdered.length + secTotalAvail;

  // Pick secondary items distributing across both secondary difficulties
  const pickSecondary = (needed: number): StrictLibraryQuestion[] => {
    const result: StrictLibraryQuestion[] = [];
    let i1 = 0;
    let i2 = 0;
    while (
      result.length < needed &&
      (i1 < sec1Ordered.length || i2 < sec2Ordered.length)
    ) {
      if (i1 >= sec1Ordered.length) {
        result.push(sec2Ordered[i2++]);
      } else if (i2 >= sec2Ordered.length) {
        result.push(sec1Ordered[i1++]);
      } else {
        const p1 = usagePenaltyMap.get(sec1Ordered[i1].id) ?? 0;
        const p2 = usagePenaltyMap.get(sec2Ordered[i2].id) ?? 0;
        if (p1 + 1 < p2) {
          result.push(sec1Ordered[i1++]);
        } else if (p2 + 1 < p1) {
          result.push(sec2Ordered[i2++]);
        } else {
          // Mild priority bias toward first secondary difficulty while mixing both
          result.push(
            Math.random() < 0.58 ? sec1Ordered[i1++] : sec2Ordered[i2++]
          );
        }
      }
    }
    return result;
  };

  if (totalAvail <= requiredCount) {
    return [
      ...prefOrdered,
      ...pickSecondary(Math.max(0, totalAvail - prefOrdered.length)),
    ].slice(0, requiredCount);
  }

  // Decide preferred count so preferred difficulty stays dominant while
  // mixing in secondary difficulties whenever available
  let desiredPref: number;
  if (secTotalAvail === 0) {
    desiredPref = requiredCount;
  } else if (prefOrdered.length === 0) {
    desiredPref = 0;
  } else if (requiredCount === 1) {
    desiredPref = Math.random() < 0.15 ? 0 : 1;
  } else {
    const prefRatio = 0.62 + Math.random() * 0.26; // 62%–88% preferred target
    desiredPref = Math.min(
      prefOrdered.length,
      Math.max(1, Math.round(requiredCount * prefRatio))
    );
    const shortfallFromSecondary = requiredCount - desiredPref - secTotalAvail;
    if (shortfallFromSecondary > 0) {
      desiredPref = Math.min(
        prefOrdered.length,
        desiredPref + shortfallFromSecondary
      );
    }
  }

  const pickedPref = prefOrdered.slice(0, desiredPref);
  const secondaryNeeded = Math.max(0, requiredCount - pickedPref.length);
  const pickedSec = pickSecondary(secondaryNeeded);
  return [...pickedPref, ...pickedSec];
}

export function generateSubjectPaperSelection(params: {
  libraryQuestions: StrictLibraryQuestion[];
  rule: ExamSubjectWeightRule;
  paperId: string;
  subCategoryLabel: string;
  activeSubject: string;
  difficulty: TestDifficulty;
  existingPaperQuestionIds: Set<string>;
  allTestPapers: TestPaper[];
  extraPenaltyIds?: Set<string>;
}): AutoPaperGenerationResult {
  const {
    libraryQuestions,
    rule,
    paperId,
    subCategoryLabel,
    activeSubject,
    difficulty,
    existingPaperQuestionIds,
    allTestPapers,
    extraPenaltyIds,
  } = params;

  const priorityOrder = getDifficultyPriorityOrder(difficulty);
  const allocatedTopics = rule.usesWeightedAllocation
    ? allocateTopicCounts(rule.topics, rule.targetTotal)
    : rule.topics.map((t) => ({ ...t, requiredCount: Math.round(t.weight) }));

  // Build usage frequency across other saved test papers + local generation history
  const usagePenaltyMap = new Map<string, number>();
  for (const otherPaper of allTestPapers) {
    if (otherPaper.id === paperId) continue;
    for (const qId of otherPaper.questionIds) {
      usagePenaltyMap.set(qId, (usagePenaltyMap.get(qId) ?? 0) + 2);
    }
  }
  const history = loadAutoGenHistory();
  for (const entry of history) {
    for (const qId of entry.questionIds) {
      usagePenaltyMap.set(qId, (usagePenaltyMap.get(qId) ?? 0) + 1);
    }
  }
  if (extraPenaltyIds) {
    for (const qId of extraPenaltyIds) {
      usagePenaltyMap.set(qId, (usagePenaltyMap.get(qId) ?? 0) + 3);
    }
  }

  const subjectQuestions = libraryQuestions.filter((q) =>
    subjectMatchesRule(q.subject, rule, activeSubject)
  );

  let excludedInvalidDifficultyCount = 0;
  const eligibleQuestions: StrictLibraryQuestion[] = [];

  for (const q of subjectQuestions) {
    if (!q.strictDifficulty) {
      excludedInvalidDifficultyCount += 1;
      continue;
    }
    if (existingPaperQuestionIds.has(q.id)) {
      continue;
    }
    eligibleQuestions.push(q);
  }

  // Group eligible questions strictly by their best matched canonical topic
  const candidatesByTopic = new Map<string, StrictLibraryQuestion[]>();
  for (const t of allocatedTopics) {
    candidatesByTopic.set(t.topic, []);
  }
  for (const q of eligibleQuestions) {
    const matchedRule = matchQuestionToTopic(q.topic, allocatedTopics);
    if (!matchedRule) continue;
    candidatesByTopic.get(matchedRule.topic)?.push(q);
  }

  const usedInSelection = new Set<string>();
  const topicRows: TopicGenerationPreviewRow[] = [];
  const shortageMessages: string[] = [];
  const selectedPool: StrictLibraryQuestion[] = [];
  const substitutions: TopicSubstitutionSummary[] = [];

  // Pass 1: Fulfill each topic from its own matched questions (across all 3 difficulties)
  for (const topicRule of allocatedTopics) {
    const rawPool = candidatesByTopic.get(topicRule.topic) ?? [];
    const availableForTopic = rawPool.filter((q) => !usedInSelection.has(q.id));
    const matchedLibraryTopics = Array.from(
      new Set(rawPool.map((q) => q.topic.trim()).filter(Boolean))
    );

    const picked = selectWithPreferredDifficultyMix({
      availableForTopic,
      requiredCount: topicRule.requiredCount,
      priorityOrder,
      usagePenaltyMap,
    });

    for (const q of picked) {
      usedInSelection.add(q.id);
      selectedPool.push({ ...q, replacementForTopic: undefined });
    }

    const availableCount = availableForTopic.length;
    const directCount = picked.length;
    const shortage = Math.max(0, topicRule.requiredCount - directCount);

    topicRows.push({
      topic: topicRule.topic,
      required: topicRule.requiredCount,
      available: availableCount,
      selected: directCount,
      directSelected: directCount,
      replacementCount: 0,
      shortage,
      status: shortage === 0 ? "Complete" : "Insufficient",
      matchedLibraryTopics,
      replacedFromTopics: [],
    });
  }

  // Pass 2: Cross-topic replacement fallback strictly within the SAME subject
  for (const row of topicRows) {
    if (row.shortage <= 0) continue;

    const missingNeeded = row.shortage;
    const remainingPool = eligibleQuestions.filter(
      (q) => !usedInSelection.has(q.id)
    );
    if (remainingPool.length === 0) {
      shortageMessages.push(
        `Insufficient questions in ${row.topic} (${row.available} available) and no remaining unused ${activeSubject} questions in library.`
      );
      continue;
    }

    // Prefer donor topics that have more surplus unused questions
    const donorCounts = new Map<string, number>();
    for (const q of remainingPool) {
      const donorKey = q.topic.trim() || "General";
      donorCounts.set(donorKey, (donorCounts.get(donorKey) ?? 0) + 1);
    }

    const replacementPenaltyMap = new Map<string, number>();
    for (const q of remainingPool) {
      const donorKey = q.topic.trim() || "General";
      const surplus = donorCounts.get(donorKey) ?? 0;
      const surplusPenalty = Math.max(0, 6 - Math.min(6, surplus));
      replacementPenaltyMap.set(
        q.id,
        (usagePenaltyMap.get(q.id) ?? 0) + surplusPenalty
      );
    }

    const pickedReplacements = selectWithPreferredDifficultyMix({
      availableForTopic: remainingPool,
      requiredCount: missingNeeded,
      priorityOrder,
      usagePenaltyMap: replacementPenaltyMap,
    });

    const donorTally = new Map<string, number>();
    for (const rep of pickedReplacements) {
      usedInSelection.add(rep.id);
      selectedPool.push({
        ...rep,
        replacementForTopic: row.topic,
      });
      const donorName = rep.topic.trim() || "Other Topic";
      donorTally.set(donorName, (donorTally.get(donorName) ?? 0) + 1);
    }

    const donorTopics: TopicReplacementSource[] = Array.from(
      donorTally.entries()
    )
      .map(([donorTopic, count]) => ({ donorTopic, count }))
      .sort((a, b) => b.count - a.count);

    row.replacementCount = pickedReplacements.length;
    row.selected = row.directSelected + row.replacementCount;
    row.shortage = Math.max(0, row.required - row.selected);
    row.replacedFromTopics = donorTopics;
    row.status =
      row.shortage === 0
        ? row.replacementCount > 0
          ? "Replaced"
          : "Complete"
        : "Insufficient";

    substitutions.push({
      originalTopic: row.topic,
      required: row.required,
      originalAvailable: row.available,
      missingCount: missingNeeded,
      replacedCount: pickedReplacements.length,
      donorTopics,
    });

    if (row.shortage > 0) {
      shortageMessages.push(
        `Insufficient questions in ${activeSubject}: ${row.topic} required ${row.required}, filled ${row.selected} (${row.replacementCount} via replacement), still short by ${row.shortage}.`
      );
    }
  }

  // Final validation: guarantee unique IDs, valid library membership, and same-subject isolation
  const eligibleIdSet = new Set(eligibleQuestions.map((q) => q.id));
  const validatedUnique: StrictLibraryQuestion[] = [];
  const finalSeen = new Set<string>();
  for (const q of selectedPool) {
    if (
      !finalSeen.has(q.id) &&
      eligibleIdSet.has(q.id) &&
      subjectMatchesRule(q.subject, rule, activeSubject)
    ) {
      finalSeen.add(q.id);
      validatedUnique.push(q);
    }
  }

  const randomizedSelected = fisherYatesShuffle(validatedUnique);
  const difficultyBreakdown: Record<TestDifficulty, number> = {
    Easy: 0,
    Moderate: 0,
    Hard: 0,
  };
  for (const q of randomizedSelected) {
    if (q.strictDifficulty) {
      difficultyBreakdown[q.strictDifficulty] += 1;
    }
  }

  const totalRequired = allocatedTopics.reduce(
    (sum, t) => sum + t.requiredCount,
    0
  );
  const totalSelected = randomizedSelected.length;
  const totalReplaced = substitutions.reduce(
    (sum, s) => sum + s.replacedCount,
    0
  );
  const totalShortage = Math.max(0, totalRequired - totalSelected);

  return {
    examLabel: rule.examLabel,
    subCategoryLabel: subCategoryLabel || rule.examLabel,
    subjectLabel: activeSubject || rule.subject,
    difficulty,
    difficultyPriority: priorityOrder,
    difficultyBreakdown,
    totalRequired,
    totalAvailableEligible: eligibleQuestions.length,
    totalSelected,
    totalReplaced,
    totalShortage,
    isComplete: totalShortage === 0 && totalSelected === totalRequired,
    excludedInvalidDifficultyCount,
    subjectLibraryTotalCount: subjectQuestions.length,
    topicRows,
    substitutions,
    shortageMessages,
    selectedQuestions: randomizedSelected,
    selectedQuestionIds: randomizedSelected.map((q) => q.id),
    extraTotalMarks: randomizedSelected.reduce((sum, q) => sum + (q.marks || 0), 0),
  };
}
