import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import { buildAutoSlug } from "@/lib/utils/test-builder";

export type BundleExamTrack = "JEE_MAIN" | "NEET";

export interface SubjectPoolSummary {
  subject: string;
  count: number;
  papers: TestPaper[];
}

export interface PlannedFullCourseTest {
  index: number;
  title: string;
  slug: string;
  mainCategory: "Engineering" | "Medical";
  examCategory: "JEE Main" | "NEET";
  subjectLabel: string;
  sourcePapers: Array<{
    subject: string;
    paperId: string;
    paperTitle: string;
    questionCount: number;
  }>;
  questionIds: string[];
  totalQuestions: number;
  totalMarks: number;
  durationMinutes: number;
  price: number;
  isDuplicate: boolean;
}

export interface FullCourseBundlePlan {
  track: BundleExamTrack;
  trackLabel: string;
  pools: SubjectPoolSummary[];
  maxBundles: number;
  plannedTests: PlannedFullCourseTest[];
  creatableCount: number;
  duplicateCount: number;
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

type CanonicalSubject =
  | "Physics"
  | "Chemistry"
  | "Mathematics"
  | "Botany"
  | "Zoology";

function normalizeBundleSubject(raw: string): CanonicalSubject | null {
  const norm = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!norm) return null;
  if (norm === "physics" || norm === "phy") return "Physics";
  if (norm === "chemistry" || norm === "chem") return "Chemistry";
  if (norm === "mathematics" || norm === "maths" || norm === "math") {
    return "Mathematics";
  }
  if (norm === "botany" || norm === "bot") return "Botany";
  if (norm === "zoology" || norm === "zoo") return "Zoology";
  return null;
}

function countSubjectsInPaper(
  paper: TestPaper,
  questionById: Map<string, TestQuestion>
): Record<CanonicalSubject, number> & { other: number } {
  const counts: Record<CanonicalSubject, number> & { other: number } = {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
    Botany: 0,
    Zoology: 0,
    other: 0,
  };

  for (const qid of new Set(paper.questionIds)) {
    const q = questionById.get(qid);
    if (!q) continue;
    const sub = normalizeBundleSubject(q.subject);
    if (sub) counts[sub] += 1;
    else counts.other += 1;
  }

  return counts;
}

function allocateUniqueSlug(baseTitle: string, usedSlugs: Set<string>): string {
  const base = buildAutoSlug(baseTitle) || `full-course-test-${Date.now()}`;
  let candidate = base;
  let n = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base}-${n}`;
    n += 1;
  }
  usedSlugs.add(candidate);
  return candidate;
}

export function buildFullCourseBundlePlan({
  track,
  allPapers,
  libraryQuestions,
}: {
  track: BundleExamTrack;
  allPapers: TestPaper[];
  libraryQuestions: TestQuestion[];
}): FullCourseBundlePlan {
  const questionById = new Map(libraryQuestions.map((q) => [q.id, q]));
  const existingTitleSet = new Set(
    allPapers.map((p) => p.title.trim().toLowerCase()).filter(Boolean)
  );
  const usedSlugs = new Set(
    allPapers.map((p) => p.slug.trim().toLowerCase()).filter(Boolean)
  );

  if (track === "JEE_MAIN") {
    const jeePapers = allPapers
      .filter(
        (p) =>
          !p.isArchived &&
          p.mainCategory.trim().toLowerCase() === "engineering" &&
          normalizeRuleLabel(p.examCategory) === "jee main"
      )
      .sort((a, b) => naturalCompare(a.title, b.title));

    const physicsPool: TestPaper[] = [];
    const chemistryPool: TestPaper[] = [];
    const mathPool: TestPaper[] = [];

    for (const p of jeePapers) {
      const counts = countSubjectsInPaper(p, questionById);
      if (
        counts.Physics === 25 &&
        counts.Chemistry === 0 &&
        counts.Mathematics === 0 &&
        counts.Botany === 0 &&
        counts.Zoology === 0
      ) {
        physicsPool.push(p);
      } else if (
        counts.Chemistry === 25 &&
        counts.Physics === 0 &&
        counts.Mathematics === 0 &&
        counts.Botany === 0 &&
        counts.Zoology === 0
      ) {
        chemistryPool.push(p);
      } else if (
        counts.Mathematics === 25 &&
        counts.Physics === 0 &&
        counts.Chemistry === 0 &&
        counts.Botany === 0 &&
        counts.Zoology === 0
      ) {
        mathPool.push(p);
      }
    }

    const maxBundles = Math.min(
      physicsPool.length,
      chemistryPool.length,
      mathPool.length
    );

    const plannedTests: PlannedFullCourseTest[] = [];
    for (let i = 0; i < maxBundles; i++) {
      const phy = physicsPool[i];
      const chem = chemistryPool[i];
      const math = mathPool[i];

      const numLabel = String(i + 1).padStart(2, "0");
      const title = `JEE Main Full Course Test ${numLabel}`;
      const isDuplicate = existingTitleSet.has(title.toLowerCase());
      const combinedIds = Array.from(
        new Set([...phy.questionIds, ...chem.questionIds, ...math.questionIds])
      );
      const totalQuestions = combinedIds.length;
      const totalMarks = totalQuestions * 4;

      plannedTests.push({
        index: i + 1,
        title,
        slug: allocateUniqueSlug(title, usedSlugs),
        mainCategory: "Engineering",
        examCategory: "JEE Main",
        subjectLabel: "Physics, Chemistry, Mathematics",
        sourcePapers: [
          {
            subject: "Physics",
            paperId: phy.id,
            paperTitle: phy.title,
            questionCount: phy.questionIds.length,
          },
          {
            subject: "Chemistry",
            paperId: chem.id,
            paperTitle: chem.title,
            questionCount: chem.questionIds.length,
          },
          {
            subject: "Mathematics",
            paperId: math.id,
            paperTitle: math.title,
            questionCount: math.questionIds.length,
          },
        ],
        questionIds: combinedIds,
        totalQuestions,
        totalMarks,
        durationMinutes: 180,
        price: 59,
        isDuplicate,
      });
    }

    return {
      track,
      trackLabel: "JEE Main Full Course Tests",
      pools: [
        { subject: "Physics", count: physicsPool.length, papers: physicsPool },
        {
          subject: "Chemistry",
          count: chemistryPool.length,
          papers: chemistryPool,
        },
        { subject: "Mathematics", count: mathPool.length, papers: mathPool },
      ],
      maxBundles,
      plannedTests,
      creatableCount: plannedTests.filter((t) => !t.isDuplicate).length,
      duplicateCount: plannedTests.filter((t) => t.isDuplicate).length,
    };
  }

  // NEET track
  const neetPapers = allPapers
    .filter((p) => {
      if (p.isArchived) return false;
      const isMedical = p.mainCategory.trim().toLowerCase() === "medical";
      const normExam = normalizeRuleLabel(p.examCategory);
      return isMedical && (normExam === "neet" || normExam === "neet ug");
    })
    .sort((a, b) => naturalCompare(a.title, b.title));

  const physicsPool: TestPaper[] = [];
  const chemistryPool: TestPaper[] = [];
  const botanyPool: TestPaper[] = [];
  const zoologyPool: TestPaper[] = [];

  for (const p of neetPapers) {
    const counts = countSubjectsInPaper(p, questionById);
    if (
      counts.Physics > 0 &&
      counts.Chemistry === 0 &&
      counts.Botany === 0 &&
      counts.Zoology === 0 &&
      counts.Mathematics === 0
    ) {
      physicsPool.push(p);
    } else if (
      counts.Chemistry > 0 &&
      counts.Physics === 0 &&
      counts.Botany === 0 &&
      counts.Zoology === 0 &&
      counts.Mathematics === 0
    ) {
      chemistryPool.push(p);
    } else if (
      counts.Botany > 0 &&
      counts.Physics === 0 &&
      counts.Chemistry === 0 &&
      counts.Zoology === 0 &&
      counts.Mathematics === 0
    ) {
      botanyPool.push(p);
    } else if (
      counts.Zoology > 0 &&
      counts.Physics === 0 &&
      counts.Chemistry === 0 &&
      counts.Botany === 0 &&
      counts.Mathematics === 0
    ) {
      zoologyPool.push(p);
    }
  }

  const maxBundles = Math.min(
    physicsPool.length,
    chemistryPool.length,
    botanyPool.length,
    zoologyPool.length
  );

  const plannedTests: PlannedFullCourseTest[] = [];
  for (let i = 0; i < maxBundles; i++) {
    const phy = physicsPool[i];
    const chem = chemistryPool[i];
    const bot = botanyPool[i];
    const zoo = zoologyPool[i];

    const numLabel = String(i + 1).padStart(2, "0");
    const title = `NEET Full Course Test ${numLabel}`;
    const isDuplicate = existingTitleSet.has(title.toLowerCase());
    const combinedIds = Array.from(
      new Set([
        ...phy.questionIds,
        ...chem.questionIds,
        ...bot.questionIds,
        ...zoo.questionIds,
      ])
    );
    const totalQuestions = combinedIds.length;
    const totalMarks = totalQuestions * 4;

    plannedTests.push({
      index: i + 1,
      title,
      slug: allocateUniqueSlug(title, usedSlugs),
      mainCategory: "Medical",
      examCategory: "NEET",
      subjectLabel: "Physics, Chemistry, Botany, Zoology",
      sourcePapers: [
        {
          subject: "Physics",
          paperId: phy.id,
          paperTitle: phy.title,
          questionCount: phy.questionIds.length,
        },
        {
          subject: "Chemistry",
          paperId: chem.id,
          paperTitle: chem.title,
          questionCount: chem.questionIds.length,
        },
        {
          subject: "Botany",
          paperId: bot.id,
          paperTitle: bot.title,
          questionCount: bot.questionIds.length,
        },
        {
          subject: "Zoology",
          paperId: zoo.id,
          paperTitle: zoo.title,
          questionCount: zoo.questionIds.length,
        },
      ],
      questionIds: combinedIds,
      totalQuestions,
      totalMarks,
      durationMinutes: 200,
      price: 59,
      isDuplicate,
    });
  }

  return {
    track,
    trackLabel: "NEET Full Course Tests",
    pools: [
      { subject: "Physics", count: physicsPool.length, papers: physicsPool },
      {
        subject: "Chemistry",
        count: chemistryPool.length,
        papers: chemistryPool,
      },
      { subject: "Botany", count: botanyPool.length, papers: botanyPool },
      { subject: "Zoology", count: zoologyPool.length, papers: zoologyPool },
    ],
    maxBundles,
    plannedTests,
    creatableCount: plannedTests.filter((t) => !t.isDuplicate).length,
    duplicateCount: plannedTests.filter((t) => t.isDuplicate).length,
  };
}
