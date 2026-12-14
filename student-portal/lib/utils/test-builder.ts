import type { TestPaper, TestQuestion } from "@/lib/types/platform";

export const STANDARD_TEST_INSTRUCTIONS = [
  "Each question carries +4 marks for a correct answer and -1 mark for an incorrect answer.",
  "Unanswered questions carry 0 marks.",
  "Use the Question Palette to jump between questions or Mark for Review.",
  "Answers and detailed explanations are revealed immediately after submission.",
];

export function createBlankTestPaper(defaultCategory = ""): TestPaper {
  return {
    id: "new-test-paper",
    slug: "",
    title: "",
    mainCategory: "Engineering",
    examCategory: defaultCategory,
    examYear: String(new Date().getFullYear()),
    subject: "",
    totalQuestions: 0,
    maxMarks: 0,
    durationMinutes: 60,
    difficulty: "Moderate",
    price: 199,
    isFree: false,
    isPublished: false,
    isFeatured: false,
    isArchived: false,
    instructions: [...STANDARD_TEST_INSTRUCTIONS],
    questionIds: [],
  };
}

/**
 * Formats a subject label cleanly while preserving acronyms like GK, GS, IT, PCM.
 */
export function normalizeSubjectLabel(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  if (cleaned === cleaned.toUpperCase() && cleaned.length <= 5) {
    return cleaned;
  }
  return cleaned
    .split(" ")
    .map((word) =>
      word.length > 0 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ""
    )
    .join(" ");
}

/**
 * Splits a comma-separated paper.subject string into a deduplicated ordered array.
 */
export function parseSubjectList(subjectField: string): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const part of subjectField.split(",")) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(cleaned);
    }
  }
  return list;
}

/**
 * Serializes subject chips back to the comma-separated TestPaper.subject string.
 */
export function serializeSubjectList(subjects: string[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of subjects) {
    const cleaned = s.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out.join(", ");
}

/**
 * Builds canonical known subject options dynamically from backend papers & questions.
 * Preserves canonical casing without duplicating case variants.
 */
export function collectKnownSubjects(
  papers: TestPaper[],
  questions: TestQuestion[],
  extraSubjects: string[] = []
): string[] {
  const map = new Map<string, string>();
  const add = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.toLowerCase() === "general") return;
    const key = trimmed.toLowerCase();
    if (!map.has(key)) {
      map.set(key, trimmed);
    }
  };

  for (const sub of extraSubjects) add(sub);
  for (const q of questions) add(q.subject);
  for (const p of papers) {
    for (const part of parseSubjectList(p.subject)) {
      add(part);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

export function buildAutoSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function getLocalDraftStorageKey(paperId: string): string {
  return `dualedge_test_builder_draft_${paperId}`;
}

export interface LocalBuilderDraftPayload {
  paper: TestPaper;
  step: number;
  updatedAt: string;
}

export function readLocalBuilderDraft(
  paperId: string
): LocalBuilderDraftPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getLocalDraftStorageKey(paperId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalBuilderDraftPayload;
    if (!parsed?.paper) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeLocalBuilderDraft(
  paperId: string,
  payload: LocalBuilderDraftPayload
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getLocalDraftStorageKey(paperId),
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalBuilderDraft(paperId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getLocalDraftStorageKey(paperId));
  } catch {
    // Ignore
  }
}
