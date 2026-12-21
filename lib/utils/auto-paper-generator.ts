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
}

export interface TopicGenerationPreviewRow {
  topic: string;
  required: number;
  available: number;
  selected: number;
  shortage: number;
  status: "Complete" | "Insufficient";
  matchedLibraryTopics: string[];
}

export interface AutoPaperGenerationResult {
  examLabel: string;
  subCategoryLabel: string;
  subjectLabel: string;
  difficulty: TestDifficulty;
  totalRequired: number;
  totalAvailableEligible: number;
  totalSelected: number;
  totalShortage: number;
  isComplete: boolean;
  excludedInvalidDifficultyCount: number;
  subjectLibraryTotalCount: number;
  topicRows: TopicGenerationPreviewRow[];
  shortageMessages: string[];
  selectedQuestions: StrictLibraryQuestion[];
  selectedQuestionIds: string[];
  extraTotalMarks: number;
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
    if (q.strictDifficulty !== difficulty) {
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

  for (const topicRule of allocatedTopics) {
    const rawPool = candidatesByTopic.get(topicRule.topic) ?? [];
    const availableForTopic = rawPool.filter((q) => !usedInSelection.has(q.id));
    const matchedLibraryTopics = Array.from(
      new Set(rawPool.map((q) => q.topic.trim()).filter(Boolean))
    );

    // Bucket by ascending penalty, Fisher-Yates shuffle each equal-score bucket
    const buckets = new Map<number, StrictLibraryQuestion[]>();
    for (const q of availableForTopic) {
      const score = usagePenaltyMap.get(q.id) ?? 0;
      const list = buckets.get(score) ?? [];
      list.push(q);
      buckets.set(score, list);
    }

    const sortedScores = Array.from(buckets.keys()).sort((a, b) => a - b);
    const orderedCandidates: StrictLibraryQuestion[] = [];
    for (const score of sortedScores) {
      orderedCandidates.push(...fisherYatesShuffle(buckets.get(score) ?? []));
    }

    const picked = orderedCandidates.slice(0, topicRule.requiredCount);
    for (const q of picked) {
      usedInSelection.add(q.id);
      selectedPool.push(q);
    }

    const availableCount = availableForTopic.length;
    const selectedCount = picked.length;
    const shortage = Math.max(0, topicRule.requiredCount - selectedCount);

    if (shortage > 0) {
      shortageMessages.push(
        `Insufficient ${difficulty} questions in ${topicRule.topic}. Required: ${topicRule.requiredCount}, Available: ${availableCount}.`
      );
    }

    topicRows.push({
      topic: topicRule.topic,
      required: topicRule.requiredCount,
      available: availableCount,
      selected: selectedCount,
      shortage,
      status: shortage === 0 ? "Complete" : "Insufficient",
      matchedLibraryTopics,
    });
  }

  const randomizedSelected = fisherYatesShuffle(selectedPool);
  const totalRequired = allocatedTopics.reduce(
    (sum, t) => sum + t.requiredCount,
    0
  );
  const totalSelected = randomizedSelected.length;
  const totalShortage = Math.max(0, totalRequired - totalSelected);

  return {
    examLabel: rule.examLabel,
    subCategoryLabel: subCategoryLabel || rule.examLabel,
    subjectLabel: activeSubject || rule.subject,
    difficulty,
    totalRequired,
    totalAvailableEligible: eligibleQuestions.length,
    totalSelected,
    totalShortage,
    isComplete: totalShortage === 0 && totalSelected === totalRequired,
    excludedInvalidDifficultyCount,
    subjectLibraryTotalCount: subjectQuestions.length,
    topicRows,
    shortageMessages,
    selectedQuestions: randomizedSelected,
    selectedQuestionIds: randomizedSelected.map((q) => q.id),
    extraTotalMarks: randomizedSelected.reduce((sum, q) => sum + (q.marks || 0), 0),
  };
}
