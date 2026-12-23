import { normalizeRuleLabel } from "@/lib/config/exam-paper-rules";
import type { TestPaper, TestQuestion } from "@/lib/types/platform";
import { buildAutoSlug } from "@/lib/utils/test-builder";

export type BundleExamTrack = "JEE_MAIN" | "NEET";
export type PlannedTestSourceType = "COMBINED_PAPERS" | "QUESTION_LIBRARY";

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
  // NEET TRACK: Phase 1 (Combined Papers with Biology Pool + Bot/Zoo fallback)
  //           + Phase 2 (Auto-Generate remaining from Question Library)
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
      // Combined Biology paper OR Botany/Zoology fallback classification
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
    ...combinedBiologyPapers.map((paper) => ({ kind: "single" as const, paper })),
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

  const plannedTests: PlannedFullCourseTest[] = [];

  // Phase 1: Pair Existing Single-Subject Papers
  for (let i = 0; i < phase1Count; i++) {
    const phy = physicsPool[i];
    const chem = chemistryPool[i];
    const bioUnit = biologyPoolUnits[i];

    const numLabel = String(i + 1).padStart(2, "0");
    const title = `NEET Full Course Test ${numLabel}`;
    const isDuplicate = existingTitleSet.has(title.toLowerCase());

    const bioIds =
      bioUnit.kind === "single"
        ? bioUnit.paper.questionIds
        : [...bioUnit.botanyPaper.questionIds, ...bioUnit.zoologyPaper.questionIds];

    const combinedIds = Array.from(
      new Set([...phy.questionIds, ...chem.questionIds, ...bioIds])
    );

    const sourcePapers: PlannedFullCourseTest["sourcePapers"] = [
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
      ...(bioUnit.kind === "single"
        ? [
            {
              subject: "Biology",
              paperId: bioUnit.paper.id,
              paperTitle: bioUnit.paper.title,
              questionCount: bioUnit.paper.questionIds.length,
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
      questionIds: combinedIds,
      totalQuestions,
      totalMarks,
      durationMinutes: 200,
      price: 59,
      isDuplicate,
    });
  }

  // Library Question Pools for Phase 2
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

  // Seed usage counts with any Phase 1 questions so Phase 2 prefers unused questions
  const globalUsage = new Map<string, number>();
  for (const t of plannedTests) {
    for (const qid of t.questionIds) {
      globalUsage.set(qid, (globalUsage.get(qid) ?? 0) + 1);
    }
  }

  const neetLibraryWarnings: string[] = [];

  // Phase 2: Auto-Generate Remaining Tests from Question Library (50 Phy + 50 Chem + 50 Bot + 50 Zoo)
  let nonDuplicateLibTests = 0;
  for (let offset = 0; offset < phase2Count; offset++) {
    const seqNumber = detectedBundles + offset + 1;
    const numLabel = String(seqNumber).padStart(2, "0");
    const title = `NEET Full Course Test ${numLabel}`;
    const isDuplicate = existingTitleSet.has(title.toLowerCase());

    const alreadyInTest = new Set<string>();
    const pickedPhysics = pickQuestionsLeastUsed(
      libPhysics,
      50,
      alreadyInTest,
      globalUsage
    );
    pickedPhysics.forEach((q) => alreadyInTest.add(q.id));

    const pickedChemistry = pickQuestionsLeastUsed(
      libChemistry,
      50,
      alreadyInTest,
      globalUsage
    );
    pickedChemistry.forEach((q) => alreadyInTest.add(q.id));

    const pickedBotany = pickQuestionsLeastUsed(
      libBotany,
      50,
      alreadyInTest,
      globalUsage
    );
    pickedBotany.forEach((q) => alreadyInTest.add(q.id));

    const pickedZoology = pickQuestionsLeastUsed(
      libZoology,
      50,
      alreadyInTest,
      globalUsage
    );
    pickedZoology.forEach((q) => alreadyInTest.add(q.id));

    // Complete 100-question Biology quota from "Biology" pool if Botany or Zoology < 50
    const bioPickedSoFar = pickedBotany.length + pickedZoology.length;
    const bioFallbackNeeded = Math.max(0, 100 - bioPickedSoFar);
    const pickedBiologyFallback = pickQuestionsLeastUsed(
      libBiology,
      bioFallbackNeeded,
      alreadyInTest,
      globalUsage
    );
    pickedBiologyFallback.forEach((q) => alreadyInTest.add(q.id));

    // If still below 100 Biology quota, allow extra unused Botany/Zoology questions
    const remainingBioQuota = Math.max(
      0,
      100 - (bioPickedSoFar + pickedBiologyFallback.length)
    );
    const pickedExtraBio =
      remainingBioQuota > 0
        ? pickQuestionsLeastUsed(
            [...libBotany, ...libZoology],
            remainingBioQuota,
            alreadyInTest,
            globalUsage
          )
        : [];
    pickedExtraBio.forEach((q) => alreadyInTest.add(q.id));

    const combinedIds = [
      ...pickedPhysics.map((q) => q.id),
      ...pickedChemistry.map((q) => q.id),
      ...pickedBotany.map((q) => q.id),
      ...pickedZoology.map((q) => q.id),
      ...pickedBiologyFallback.map((q) => q.id),
      ...pickedExtraBio.map((q) => q.id),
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
    if (pickedPhysics.length < 50) {
      shortageParts.push(`Physics ${pickedPhysics.length}/50`);
    }
    if (pickedChemistry.length < 50) {
      shortageParts.push(`Chemistry ${pickedChemistry.length}/50`);
    }
    if (
      pickedBotany.length +
        pickedZoology.length +
        pickedBiologyFallback.length +
        pickedExtraBio.length <
      100
    ) {
      const gotBio =
        pickedBotany.length +
        pickedZoology.length +
        pickedBiologyFallback.length +
        pickedExtraBio.length;
      shortageParts.push(`Biology ${gotBio}/100`);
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
      questionIds: combinedIds,
      totalQuestions,
      totalMarks,
      durationMinutes: 200,
      price: 59,
      isDuplicate,
      shortageWarning:
        shortageParts.length > 0
          ? `Insufficient unique library questions: ${shortageParts.join(", ")}`
          : undefined,
    });
  }

  if (phase2Count > 0) {
    if (libPhysics.length < 50) {
      neetLibraryWarnings.push(
        `Physics library has ${libPhysics.length} questions (50 required per full NEET test).`
      );
    } else if (libPhysics.length < nonDuplicateLibTests * 50) {
      neetLibraryWarnings.push(
        `Physics library has ${libPhysics.length} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * 50} to avoid any cross-test reuse.`
      );
    }

    if (libChemistry.length < 50) {
      neetLibraryWarnings.push(
        `Chemistry library has ${libChemistry.length} questions (50 required per full NEET test).`
      );
    } else if (libChemistry.length < nonDuplicateLibTests * 50) {
      neetLibraryWarnings.push(
        `Chemistry library has ${libChemistry.length} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * 50} to avoid any cross-test reuse.`
      );
    }

    const totalBioAvail = neetLibraryAvailability.combinedBiologyTotal;
    if (totalBioAvail < 100) {
      neetLibraryWarnings.push(
        `Combined Biology library (Botany + Zoology + Biology) has ${totalBioAvail} questions (100 required per full NEET test).`
      );
    } else if (totalBioAvail < nonDuplicateLibTests * 100) {
      neetLibraryWarnings.push(
        `Combined Biology library has ${totalBioAvail} unique questions; ${nonDuplicateLibTests} auto-generated tests need ${nonDuplicateLibTests * 100} to avoid any cross-test reuse.`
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
