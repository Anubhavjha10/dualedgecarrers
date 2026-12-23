import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import { buildAutoSlug } from "@/lib/utils/test-builder";

export type BundleExamTrack = "JEE_MAIN" | "NEET";
export type PlannedTestSourceType = "COMBINED_PAPERS" | "QUESTION_LIBRARY";

export const JEE_SUBJECT_QUOTA = 25;
export const NEET_PHYSICS_QUOTA = 45;
export const NEET_CHEMISTRY_QUOTA = 45;
export const NEET_BIOLOGY_QUOTA = 90;
export const NEET_BOTANY_IDEAL_QUOTA = 45;
export const NEET_ZOOLOGY_IDEAL_QUOTA = 45;

export interface SubjectPoolSummary {
  subject: string;
  count: number;
  papers: TestPaper[];
}

export interface SubjectQuestionBreakdown {
  Physics: number;
  Chemistry: number;
  Mathematics: number;
  Botany: number;
  Zoology: number;
  Biology: number;
}

export interface NeetEnforcementAdjustment {
  Physics: { original: number; trimmed: number; toppedUp: number; final: number };
  Chemistry: { original: number; trimmed: number; toppedUp: number; final: number };
  Biology: { original: number; trimmed: number; toppedUp: number; final: number };
}

export interface PlannedFullCourseTest {
  index: number;
  title: string;
  slug: string;
  mainCategory: "Engineering" | "Medical";
  examCategory: "JEE Main" | "NEET";
  subjectLabel: string;
  sourceType: PlannedTestSourceType;
  sourcePapers: Array<{
    subject: string;
    paperId: string;
    paperTitle: string;
    questionCount: number;
  }>;
  subjectBreakdown: SubjectQuestionBreakdown;
  neetAdjustment?: NeetEnforcementAdjustment;
  questionIds: string[];
  totalQuestions: number;
  totalMarks: number;
  durationMinutes: number;
  price: number;
  isDuplicate: boolean;
  shortageWarning?: string;
}

export interface NeetLibraryAvailability {
  Physics: number;
  Chemistry: number;
  Botany: number;
  Zoology: number;
  Biology: number;
  combinedBiologyTotal: number;
}

export interface FullCourseBundlePlan {
  track: BundleExamTrack;
  trackLabel: string;
  pools: SubjectPoolSummary[];
  detectedBundles: number;
  totalDesired: number;
  fromPapersCount: number;
  fromLibraryCount: number;
  maxBundles: number;
  plannedTests: PlannedFullCourseTest[];
  creatableCount: number;
  duplicateCount: number;
  neetLibraryAvailability?: NeetLibraryAvailability;
  neetLibraryWarnings: string[];
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

type CanonicalSubject =
  | "Physics"
  | "Chemistry"
  | "Mathematics"
  | "Botany"
  | "Zoology"
  | "Biology";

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
  if (norm === "biology" || norm === "bio") return "Biology";
  return null;
}

function emptyBreakdown(): SubjectQuestionBreakdown {
  return {
    Physics: 0,
    Chemistry: 0,
    Mathematics: 0,
    Botany: 0,
    Zoology: 0,
    Biology: 0,
  };
}

function countSubjectsInPaper(
  paper: TestPaper,
  questionById: Map<string, TestQuestion>
): SubjectQuestionBreakdown & { other: number } {
  const counts: SubjectQuestionBreakdown & { other: number } = {
    ...emptyBreakdown(),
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

function countSubjectsFromIds(
  ids: string[],
  questionById: Map<string, TestQuestion>
): SubjectQuestionBreakdown {
  const counts = emptyBreakdown();
  for (const qid of ids) {
    const q = questionById.get(qid);
    if (!q) continue;
    const sub = normalizeBundleSubject(q.subject);
    if (sub) counts[sub] += 1;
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

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects up to `needed` questions from `pool`, excluding `alreadyInTest`,
 * preferring questions with lowest cross-test usage so newly generated tests
 * avoid repeating questions whenever enough unused questions exist.
 */
function pickQuestionsLeastUsed(
  pool: TestQuestion[],
  needed: number,
  alreadyInTest: Set<string>,
  globalUsage: Map<string, number>
): TestQuestion[] {
  if (needed <= 0) return [];
  const eligible = pool.filter((q) => q.id && !alreadyInTest.has(q.id));
  if (eligible.length === 0) return [];

  const byUsage = new Map<number, TestQuestion[]>();
  for (const q of eligible) {
    const u = globalUsage.get(q.id) ?? 0;
    const arr = byUsage.get(u);
    if (arr) arr.push(q);
    else byUsage.set(u, [q]);
  }

  const tiers = Array.from(byUsage.keys()).sort((a, b) => a - b);
  const picked: TestQuestion[] = [];
  for (const tier of tiers) {
    if (picked.length >= needed) break;
    const shuffled = shuffleArray(byUsage.get(tier) ?? []);
    for (const q of shuffled) {
      if (picked.length >= needed) break;
      picked.push(q);
    }
  }
  return picked;
}

/**
 * Picks up to `targetCount` Biology questions (ideally 45 Botany + 45 Zoology,
 * falling back to Biology-labeled questions and remaining unused Botany/Zoology).
 */
function pickNeetBiologyFromLibrary({
  targetCount,
  botanyPool,
  zoologyPool,
  biologyPool,
  alreadyInTest,
  globalUsage,
  initialBotanyCount = 0,
  initialZoologyCount = 0,
}: {
  targetCount: number;
  botanyPool: TestQuestion[];
  zoologyPool: TestQuestion[];
  biologyPool: TestQuestion[];
  alreadyInTest: Set<string>;
  globalUsage: Map<string, number>;
  initialBotanyCount?: number;
  initialZoologyCount?: number;
}): string[] {
  if (targetCount <= 0) return [];

  const pickedIds: string[] = [];
  const desiredBotanyAdd = Math.min(
    targetCount,
    Math.max(0, NEET_BOTANY_IDEAL_QUOTA - initialBotanyCount)
  );
  const desiredZoologyAdd = Math.min(
    targetCount - desiredBotanyAdd,
    Math.max(0, NEET_ZOOLOGY_IDEAL_QUOTA - initialZoologyCount)
  );

  if (desiredBotanyAdd > 0) {
    const botPicked = pickQuestionsLeastUsed(
      botanyPool,
      desiredBotanyAdd,
      alreadyInTest,
      globalUsage
    );
    for (const q of botPicked) {
      alreadyInTest.add(q.id);
      pickedIds.push(q.id);
    }
  }

  if (desiredZoologyAdd > 0 && pickedIds.length < targetCount) {
    const zooPicked = pickQuestionsLeastUsed(
      zoologyPool,
      Math.min(desiredZoologyAdd, targetCount - pickedIds.length),
      alreadyInTest,
      globalUsage
    );
    for (const q of zooPicked) {
      alreadyInTest.add(q.id);
      pickedIds.push(q.id);
    }
  }

  // Fallback 1: explicit "Biology" label questions to complete the 90 Biology quota
  if (pickedIds.length < targetCount) {
    const bioPicked = pickQuestionsLeastUsed(
      biologyPool,
      targetCount - pickedIds.length,
      alreadyInTest,
      globalUsage
    );
    for (const q of bioPicked) {
      alreadyInTest.add(q.id);
      pickedIds.push(q.id);
    }
  }

  // Fallback 2: extra unused Botany / Zoology questions if still below targetCount
  if (pickedIds.length < targetCount) {
    const extraBio = pickQuestionsLeastUsed(
      [...botanyPool, ...zoologyPool],
      targetCount - pickedIds.length,
      alreadyInTest,
      globalUsage
    );
    for (const q of extraBio) {
      alreadyInTest.add(q.id);
      pickedIds.push(q.id);
    }
  }

  return pickedIds;
}

/**
 * Balances and trims Biology-domain question IDs from a combined Biology paper
 * down to at most 90 questions (preferring up to 45 Botany + 45 Zoology + Biology).
 */
function selectBalancedBiologyFromPaper(
  paperBioIds: string[],
  questionById: Map<string, TestQuestion>
): { selectedIds: string[]; originalCount: number; trimmedCount: number } {
  const uniqueIds = Array.from(new Set(paperBioIds.filter(Boolean)));
  const originalCount = uniqueIds.length;
  if (originalCount <= NEET_BIOLOGY_QUOTA) {
    return { selectedIds: uniqueIds, originalCount, trimmedCount: 0 };
  }

  const botIds: string[] = [];
  const zooIds: string[] = [];
  const bioIds: string[] = [];
  const otherIds: string[] = [];

  for (const id of uniqueIds) {
    const q = questionById.get(id);
    const sub = q ? normalizeBundleSubject(q.subject) : null;
    if (sub === "Botany") botIds.push(id);
    else if (sub === "Zoology") zooIds.push(id);
    else if (sub === "Biology") bioIds.push(id);
    else otherIds.push(id);
  }

  const selected: string[] = [
    ...botIds.slice(0, NEET_BOTANY_IDEAL_QUOTA),
    ...zooIds.slice(0, NEET_ZOOLOGY_IDEAL_QUOTA),
  ];

  const remainingPools = [
    ...bioIds,
    ...botIds.slice(NEET_BOTANY_IDEAL_QUOTA),
    ...zooIds.slice(NEET_ZOOLOGY_IDEAL_QUOTA),
    ...otherIds,
  ];

  for (const id of remainingPools) {
    if (selected.length >= NEET_BIOLOGY_QUOTA) break;
    selected.push(id);
  }

  return {
    selectedIds: selected.slice(0, NEET_BIOLOGY_QUOTA),
    originalCount,
    trimmedCount: Math.max(0, originalCount - NEET_BIOLOGY_QUOTA),
  };
}

type BiologyPoolUnit =
  | {
      kind: "single";
      paper: TestPaper;
    }
  | {
      kind: "pair";
      botanyPaper: TestPaper;
      zoologyPaper: TestPaper;
    };

export function buildFullCourseBundlePlan({
  track,
  allPapers,
  libraryQuestions,
  totalDesiredNeetTests,
}: {
  track: BundleExamTrack;
  allPapers: TestPaper[];
  libraryQuestions: TestQuestion[];
  totalDesiredNeetTests?: number;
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
        counts.Physics === JEE_SUBJECT_QUOTA &&
        counts.Chemistry === 0 &&
        counts.Mathematics === 0 &&
        counts.Botany === 0 &&
        counts.Zoology === 0
      ) {
        physicsPool.push(p);
      } else if (
        counts.Chemistry === JEE_SUBJECT_QUOTA &&
        counts.Physics === 0 &&
        counts.Mathematics === 0 &&
        counts.Botany === 0 &&
        counts.Zoology === 0
      ) {
        chemistryPool.push(p);
      } else if (
        counts.Mathematics === JEE_SUBJECT_QUOTA &&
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
        sourceType: "COMBINED_PAPERS",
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
        subjectBreakdown: countSubjectsFromIds(combinedIds, questionById),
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
      detectedBundles: maxBundles,
      totalDesired: maxBundles,
      fromPapersCount: maxBundles,
      fromLibraryCount: 0,
      maxBundles,
      plannedTests,
      creatableCount: plannedTests.filter((t) => !t.isDuplicate).length,
      duplicateCount: plannedTests.filter((t) => t.isDuplicate).length,
      neetLibraryWarnings: [],
    };
  }

  // ---------------------------------------------------------------------------
  // NEET TRACK: Strict 45 Physics / 45 Chemistry / 90 Biology = 180 Qs (720 Marks)
  // ---------------------------------------------------------------------------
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
  const combinedBiologyPapers: TestPaper[] = [];
  const botanyOnlyPool: TestPaper[] = [];
  const zoologyOnlyPool: TestPaper[] = [];

  for (const p of neetPapers) {
    const counts = countSubjectsInPaper(p, questionById);
    const titleHasBiology = /\bbiology\b/i.test(p.title);
    const bioSum = counts.Botany + counts.Zoology + counts.Biology;

    if (
      counts.Physics > 0 &&
      counts.Chemistry === 0 &&
      counts.Mathematics === 0 &&
      bioSum === 0 &&
      !titleHasBiology
    ) {
      physicsPool.push(p);
    } else if (
      counts.Chemistry > 0 &&
      counts.Physics === 0 &&
      counts.Mathematics === 0 &&
      bioSum === 0 &&
      !titleHasBiology
    ) {
      chemistryPool.push(p);
    } else if (
      counts.Physics === 0 &&
      counts.Chemistry === 0 &&
      counts.Mathematics === 0 &&
      (titleHasBiology || bioSum > 0)
    ) {
      if (
        titleHasBiology ||
        counts.Biology > 0 ||
        (counts.Botany > 0 && counts.Zoology > 0)
      ) {
        combinedBiologyPapers.push(p);
      } else if (counts.Botany > 0 && counts.Zoology === 0) {
        botanyOnlyPool.push(p);
      } else if (counts.Zoology > 0 && counts.Botany === 0) {
        zoologyOnlyPool.push(p);
      }
    }
  }

  const fallbackPairCount = Math.min(
    botanyOnlyPool.length,
    zoologyOnlyPool.length
  );
  const biologyPoolUnits: BiologyPoolUnit[] = [
    ...combinedBiologyPapers.map((paper) => ({
      kind: "single" as const,
      paper,
    })),
    ...Array.from({ length: fallbackPairCount }, (_, idx) => ({
      kind: "pair" as const,
      botanyPaper: botanyOnlyPool[idx],
      zoologyPaper: zoologyOnlyPool[idx],
    })),
  ];

  const biologyPoolDisplayPapers: TestPaper[] = [
    ...combinedBiologyPapers,
    ...botanyOnlyPool.slice(0, fallbackPairCount),
    ...zoologyOnlyPool.slice(0, fallbackPairCount),
  ];

  const detectedBundles = Math.min(
    physicsPool.length,
    chemistryPool.length,
    biologyPoolUnits.length
  );

  const desiredTotal =
    totalDesiredNeetTests === undefined
      ? detectedBundles
      : Math.max(0, Math.floor(totalDesiredNeetTests));

  const phase1Count = Math.min(detectedBundles, desiredTotal);
  const phase2Count = Math.max(0, desiredTotal - detectedBundles);

  // Library Question Pools for top-up & Phase 2 generation
  const libPhysics = libraryQuestions.filter(
    (q) => normalizeBundleSubject(q.subject) === "Physics"
  );
  const libChemistry = libraryQuestions.filter(
    (q) => normalizeBundleSubject(q.subject) === "Chemistry"
  );
  const libBotany = libraryQuestions.filter(
    (q) => normalizeBundleSubject(q.subject) === "Botany"
  );
  const libZoology = libraryQuestions.filter(
    (q) => normalizeBundleSubject(q.subject) === "Zoology"
  );
  const libBiology = libraryQuestions.filter(
    (q) => normalizeBundleSubject(q.subject) === "Biology"
  );

  const neetLibraryAvailability: NeetLibraryAvailability = {
    Physics: libPhysics.length,
    Chemistry: libChemistry.length,
    Botany: libBotany.length,
    Zoology: libZoology.length,
    Biology: libBiology.length,
    combinedBiologyTotal:
      libBotany.length + libZoology.length + libBiology.length,
  };

  const globalUsage = new Map<string, number>();
  const plannedTests: PlannedFullCourseTest[] = [];

  // Phase 1: Pair Existing Single-Subject Papers with strict 45 / 45 / 90 enforcement
  for (let i = 0; i < phase1Count; i++) {
    const phy = physicsPool[i];
    const chem = chemistryPool[i];
    const bioUnit = biologyPoolUnits[i];

    const numLabel = String(i + 1).padStart(2, "0");
    const title = `NEET Full Course Test ${numLabel}`;
    const isDuplicate = existingTitleSet.has(title.toLowerCase());

    const alreadyInTest = new Set<string>();

    // Physics: slice to 45 or top up from library to 45
    const rawPhyIds = Array.from(new Set(phy.questionIds.filter(Boolean)));
    const keptPhy = rawPhyIds.slice(0, NEET_PHYSICS_QUOTA);
    keptPhy.forEach((id) => alreadyInTest.add(id));
    const phyTrimmed = Math.max(0, rawPhyIds.length - NEET_PHYSICS_QUOTA);
    const phyNeeded = Math.max(0, NEET_PHYSICS_QUOTA - keptPhy.length);
    const phyTopUp =
      phyNeeded > 0
        ? pickQuestionsLeastUsed(libPhysics, phyNeeded, alreadyInTest, globalUsage)
        : [];
    phyTopUp.forEach((q) => alreadyInTest.add(q.id));
    const finalPhyIds = [...keptPhy, ...phyTopUp.map((q) => q.id)];

    // Chemistry: slice to 45 or top up from library to 45
    const rawChemIds = Array.from(new Set(chem.questionIds.filter(Boolean))).filter(
      (id) => !alreadyInTest.has(id)
    );
    const keptChem = rawChemIds.slice(0, NEET_CHEMISTRY_QUOTA);
    keptChem.forEach((id) => alreadyInTest.add(id));
    const chemTrimmed = Math.max(0, rawChemIds.length - NEET_CHEMISTRY_QUOTA);
    const chemNeeded = Math.max(0, NEET_CHEMISTRY_QUOTA - keptChem.length);
    const chemTopUp =
      chemNeeded > 0
        ? pickQuestionsLeastUsed(
            libChemistry,
            chemNeeded,
            alreadyInTest,
            globalUsage
          )
        : [];
    chemTopUp.forEach((q) => alreadyInTest.add(q.id));
    const finalChemIds = [...keptChem, ...chemTopUp.map((q) => q.id)];

    // Biology (Botany + Zoology): balance & slice to 90 or top up from library to 90
    const rawBioIdsAll =
      bioUnit.kind === "single"
        ? bioUnit.paper.questionIds
        : [...bioUnit.botanyPaper.questionIds, ...bioUnit.zoologyPaper.questionIds];
    const cleanBioInput = Array.from(new Set(rawBioIdsAll.filter(Boolean))).filter(
      (id) => !alreadyInTest.has(id)
    );
    const balancedBio = selectBalancedBiologyFromPaper(
      cleanBioInput,
      questionById
    );
    balancedBio.selectedIds.forEach((id) => alreadyInTest.add(id));

    const keptBioCounts = countSubjectsFromIds(
      balancedBio.selectedIds,
      questionById
    );
    const bioNeeded = Math.max(
      0,
      NEET_BIOLOGY_QUOTA - balancedBio.selectedIds.length
    );
    const bioTopUpIds =
      bioNeeded > 0
        ? pickNeetBiologyFromLibrary({
            targetCount: bioNeeded,
            botanyPool: libBotany,
            zoologyPool: libZoology,
            biologyPool: libBiology,
            alreadyInTest,
            globalUsage,
            initialBotanyCount: keptBioCounts.Botany,
            initialZoologyCount: keptBioCounts.Zoology,
          })
        : [];
    const finalBioIds = [...balancedBio.selectedIds, ...bioTopUpIds];

    const combinedIds = [...finalPhyIds, ...finalChemIds, ...finalBioIds];

    if (!isDuplicate) {
      combinedIds.forEach((qid) =>
        globalUsage.set(qid, (globalUsage.get(qid) ?? 0) + 1)
      );
    }

    const sourcePapers: PlannedFullCourseTest["sourcePapers"] = [
      {
        subject: "Physics",
        paperId: phy.id,
        paperTitle: phy.title,
        questionCount: rawPhyIds.length,
      },
      {
        subject: "Chemistry",
        paperId: chem.id,
        paperTitle: chem.title,
        questionCount: rawChemIds.length,
      },
      ...(bioUnit.kind === "single"
        ? [
            {
              subject: "Biology",
              paperId: bioUnit.paper.id,
              paperTitle: bioUnit.paper.title,
              questionCount: cleanBioInput.length,
            },
          ]
        : [
            {
              subject: "Botany",
              paperId: bioUnit.botanyPaper.id,
              paperTitle: bioUnit.botanyPaper.title,
              questionCount: bioUnit.botanyPaper.questionIds.length,
            },
            {
              subject: "Zoology",
              paperId: bioUnit.zoologyPaper.id,
              paperTitle: bioUnit.zoologyPaper.title,
              questionCount: bioUnit.zoologyPaper.questionIds.length,
            },
          ]),
    ];

    const shortageParts: string[] = [];
    if (finalPhyIds.length < NEET_PHYSICS_QUOTA) {
      shortageParts.push(`Physics ${finalPhyIds.length}/${NEET_PHYSICS_QUOTA}`);
    }
    if (finalChemIds.length < NEET_CHEMISTRY_QUOTA) {
      shortageParts.push(
        `Chemistry ${finalChemIds.length}/${NEET_CHEMISTRY_QUOTA}`
      );
    }
    if (finalBioIds.length < NEET_BIOLOGY_QUOTA) {
      shortageParts.push(`Biology ${finalBioIds.length}/${NEET_BIOLOGY_QUOTA}`);
    }

    const totalQuestions = combinedIds.length;
    const totalMarks = totalQuestions * 4;

    plannedTests.push({
      index: i + 1,
      title,
      slug: allocateUniqueSlug(title, usedSlugs),
      mainCategory: "Medical",
      examCategory: "NEET",
      subjectLabel: "Physics, Chemistry, Botany, Zoology",
      sourceType: "COMBINED_PAPERS",
      sourcePapers,
      subjectBreakdown: countSubjectsFromIds(combinedIds, questionById),
      neetAdjustment: {
        Physics: {
          original: rawPhyIds.length,
          trimmed: phyTrimmed,
          toppedUp: phyTopUp.length,
          final: finalPhyIds.length,
        },
        Chemistry: {
          original: rawChemIds.length,
          trimmed: chemTrimmed,
          toppedUp: chemTopUp.length,
          final: finalChemIds.length,
        },
        Biology: {
          original: balancedBio.originalCount,
          trimmed: balancedBio.trimmedCount,
          toppedUp: bioTopUpIds.length,
          final: finalBioIds.length,
        },
      },
      questionIds: combinedIds,
      totalQuestions,
      totalMarks,
      durationMinutes: 180,
      price: 59,
      isDuplicate,
      shortageWarning:
        shortageParts.length > 0
          ? `Library shortage prevented full 45/45/90 quota: ${shortageParts.join(", ")}`
          : undefined,
    });
  }

  // Phase 2: Auto-Generate Remaining Tests from Question Library (45 Phy + 45 Chem + 90 Bio = 180 Qs)
  let nonDuplicateLibTests = 0;
  for (let offset = 0; offset < phase2Count; offset++) {
    const seqNumber = detectedBundles + offset + 1;
    const numLabel = String(seqNumber).padStart(2, "0");
    const title = `NEET Full Course Test ${numLabel}`;
    const isDuplicate = existingTitleSet.has(title.toLowerCase());

    const alreadyInTest = new Set<string>();
    const pickedPhysics = pickQuestionsLeastUsed(
      libPhysics,
      NEET_PHYSICS_QUOTA,
      alreadyInTest,
      globalUsage
    );
    pickedPhysics.forEach((q) => alreadyInTest.add(q.id));

    const pickedChemistry = pickQuestionsLeastUsed(
      libChemistry,
      NEET_CHEMISTRY_QUOTA,
      alreadyInTest,
      globalUsage
    );
    pickedChemistry.forEach((q) => alreadyInTest.add(q.id));

    const pickedBioIds = pickNeetBiologyFromLibrary({
      targetCount: NEET_BIOLOGY_QUOTA,
      botanyPool: libBotany,
      zoologyPool: libZoology,
      biologyPool: libBiology,
      alreadyInTest,
      globalUsage,
    });

    const combinedIds = [
      ...pickedPhysics.map((q) => q.id),
      ...pickedChemistry.map((q) => q.id),
      ...pickedBioIds,
    ];

    if (!isDuplicate) {
      nonDuplicateLibTests += 1;
      for (const qid of combinedIds) {
        globalUsage.set(qid, (globalUsage.get(qid) ?? 0) + 1);
      }
    }

    const totalQuestions = combinedIds.length;
    const totalMarks = totalQuestions * 4;
    const shortageParts: string[] = [];
    if (pickedPhysics.length < NEET_PHYSICS_QUOTA) {
      shortageParts.push(
        `Physics ${pickedPhysics.length}/${NEET_PHYSICS_QUOTA}`
      );
    }
    if (pickedChemistry.length < NEET_CHEMISTRY_QUOTA) {
      shortageParts.push(
        `Chemistry ${pickedChemistry.length}/${NEET_CHEMISTRY_QUOTA}`
      );
    }
    if (pickedBioIds.length < NEET_BIOLOGY_QUOTA) {
      shortageParts.push(`Biology ${pickedBioIds.length}/${NEET_BIOLOGY_QUOTA}`);
    }

    plannedTests.push({
      index: seqNumber,
      title,
      slug: allocateUniqueSlug(title, usedSlugs),
      mainCategory: "Medical",
      examCategory: "NEET",
      subjectLabel: "Physics, Chemistry, Botany, Zoology",
      sourceType: "QUESTION_LIBRARY",
      sourcePapers: [],
      subjectBreakdown: countSubjectsFromIds(combinedIds, questionById),
      neetAdjustment: {
        Physics: {
          original: 0,
          trimmed: 0,
          toppedUp: pickedPhysics.length,
          final: pickedPhysics.length,
        },
        Chemistry: {
          original: 0,
          trimmed: 0,
          toppedUp: pickedChemistry.length,
          final: pickedChemistry.length,
        },
        Biology: {
          original: 0,
          trimmed: 0,
          toppedUp: pickedBioIds.length,
          final: pickedBioIds.length,
        },
      },
      questionIds: combinedIds,
      totalQuestions,
      totalMarks,
      durationMinutes: 180,
      price: 59,
      isDuplicate,
      shortageWarning:
        shortageParts.length > 0
          ? `Insufficient unique library questions: ${shortageParts.join(", ")}`
          : undefined,
    });
  }

  const neetLibraryWarnings: string[] = [];
  if (phase2Count > 0) {
    if (libPhysics.length < NEET_PHYSICS_QUOTA) {
      neetLibraryWarnings.push(
        `Physics library has ${libPhysics.length} questions (${NEET_PHYSICS_QUOTA} required per NEET test).`
      );
    } else if (libPhysics.length < nonDuplicateLibTests * NEET_PHYSICS_QUOTA) {
      neetLibraryWarnings.push(
        `Physics library has ${libPhysics.length} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * NEET_PHYSICS_QUOTA} to avoid cross-test reuse.`
      );
    }

    if (libChemistry.length < NEET_CHEMISTRY_QUOTA) {
      neetLibraryWarnings.push(
        `Chemistry library has ${libChemistry.length} questions (${NEET_CHEMISTRY_QUOTA} required per NEET test).`
      );
    } else if (
      libChemistry.length <
      nonDuplicateLibTests * NEET_CHEMISTRY_QUOTA
    ) {
      neetLibraryWarnings.push(
        `Chemistry library has ${libChemistry.length} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * NEET_CHEMISTRY_QUOTA} to avoid cross-test reuse.`
      );
    }

    const totalBioAvail = neetLibraryAvailability.combinedBiologyTotal;
    if (totalBioAvail < NEET_BIOLOGY_QUOTA) {
      neetLibraryWarnings.push(
        `Combined Biology library (Botany + Zoology + Biology) has ${totalBioAvail} questions (${NEET_BIOLOGY_QUOTA} required per NEET test).`
      );
    } else if (totalBioAvail < nonDuplicateLibTests * NEET_BIOLOGY_QUOTA) {
      neetLibraryWarnings.push(
        `Combined Biology library has ${totalBioAvail} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * NEET_BIOLOGY_QUOTA} to avoid cross-test reuse.`
      );
    }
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
      {
        subject: "Biology",
        count: biologyPoolUnits.length,
        papers: biologyPoolDisplayPapers,
      },
    ],
    detectedBundles,
    totalDesired: desiredTotal,
    fromPapersCount: phase1Count,
    fromLibraryCount: phase2Count,
    maxBundles: detectedBundles,
    plannedTests,
    creatableCount: plannedTests.filter((t) => !t.isDuplicate).length,
    duplicateCount: plannedTests.filter((t) => t.isDuplicate).length,
    neetLibraryAvailability,
    neetLibraryWarnings,
  };
}
