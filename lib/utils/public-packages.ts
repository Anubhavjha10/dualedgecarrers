import type {
  CoursePackage,
  TestPaper,
  TestSeriesBundle,
} from "@/lib/types/platform";

export type PublicPackageSource = "test_series" | "package";

export interface PublicTestPackageItem {
  key: string;
  id: string;
  source: PublicPackageSource;
  title: string;
  category: "Engineering" | "Medical" | "Other" | "All";
  examCategoryText: string;
  examCategories: string[];
  description: string;
  includedPaperIds: string[];
  includedPapers: TestPaper[];
  totalTests: number;
  totalQuestions: number;
  subjects: string[];
  validity?: string;
  features: string[];
  originalPrice: number;
  discountedPrice: number;
  isFeatured: boolean;
}

function collectUniqueStrings(values: string[]): string[] {
  return Array.from(
    new Map(
      values
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => [v.toLowerCase(), v])
    ).values()
  );
}

function derivePaperDerivedFields(
  paperIds: string[],
  papersById: Map<string, TestPaper>,
  explicitExamCategory?: string
) {
  const uniqueIds = Array.from(new Set(paperIds.filter(Boolean)));
  const includedPapers = uniqueIds
    .map((id) => papersById.get(id))
    .filter((p): p is TestPaper => Boolean(p));

  const examCategories = collectUniqueStrings([
    ...(explicitExamCategory ? [explicitExamCategory] : []),
    ...includedPapers.map((p) => p.examCategory),
  ]);

  const subjects = collectUniqueStrings(
    includedPapers.flatMap((p) => p.subject.split(","))
  );

  const totalQuestions = includedPapers.reduce(
    (sum, p) => sum + (Number(p.totalQuestions) || 0),
    0
  );

  return {
    includedPaperIds: uniqueIds,
    includedPapers,
    examCategories,
    subjects,
    totalQuestions,
  };
}

/**
 * Combines published Test Series Bundles (Test & Series Studio) and published
 * Test Packages (Packages Management) without creating fake data or duplicates.
 */
export function buildPublicTestPackages({
  testSeries,
  coursePackages = [],
  publishedPapers,
}: {
  testSeries: TestSeriesBundle[];
  coursePackages?: CoursePackage[];
  publishedPapers: TestPaper[];
}): PublicTestPackageItem[] {
  const papersById = new Map(publishedPapers.map((p) => [p.id, p]));
  const seriesById = new Map(testSeries.map((s) => [s.id, s]));
  const items: PublicTestPackageItem[] = [];
  const seenKeys = new Set<string>();
  const seenSignatures = new Set<string>();

  for (const bundle of testSeries) {
    if (!bundle.isPublished || !bundle.id || !bundle.title.trim()) continue;
    const derived = derivePaperDerivedFields(bundle.testPaperIds, papersById);
    const examCategoryText =
      derived.examCategories.length > 0
        ? derived.examCategories.join(" · ")
        : `${bundle.category} Exams`;

    const key = `test_series:${bundle.id}`;
    const sig = `${bundle.title.trim().toLowerCase()}::${bundle.discountedPrice}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    seenSignatures.add(sig);

    items.push({
      key,
      id: bundle.id,
      source: "test_series",
      title: bundle.title,
      category: bundle.category,
      examCategoryText,
      examCategories: derived.examCategories,
      description: bundle.description ?? "",
      includedPaperIds: derived.includedPaperIds,
      includedPapers: derived.includedPapers,
      totalTests: derived.includedPaperIds.length,
      totalQuestions: derived.totalQuestions,
      subjects: derived.subjects,
      features: [],
      originalPrice: bundle.originalPrice,
      discountedPrice: bundle.discountedPrice,
      isFeatured: derived.includedPapers.some((p) => Boolean(p.isFeatured)),
    });
  }

  for (const pkg of coursePackages) {
    if (!pkg.isPublished || !pkg.id || !pkg.title.trim()) continue;
    const seriesPaperIds = (pkg.includedTestSeriesIds ?? []).flatMap(
      (sid) => seriesById.get(sid)?.testPaperIds ?? []
    );
    const combinedPaperIds = [
      ...(pkg.includedTestIds ?? []),
      ...seriesPaperIds,
    ];
    const derived = derivePaperDerivedFields(
      combinedPaperIds,
      papersById,
      pkg.examCategory
    );
    const examCategoryText =
      derived.examCategories.length > 0
        ? derived.examCategories.join(" · ")
        : pkg.category === "All"
          ? "Engineering & Medical"
          : `${pkg.category} Exams`;

    const key = `package:${pkg.id}`;
    const sig = `${pkg.title.trim().toLowerCase()}::${pkg.discountedPrice}`;
    if (seenKeys.has(key) || seenSignatures.has(sig)) continue;
    seenKeys.add(key);
    seenSignatures.add(sig);

    items.push({
      key,
      id: pkg.id,
      source: "package",
      title: pkg.title,
      category: pkg.category,
      examCategoryText,
      examCategories: derived.examCategories,
      description: pkg.description ?? "",
      includedPaperIds: derived.includedPaperIds,
      includedPapers: derived.includedPapers,
      totalTests: derived.includedPaperIds.length,
      totalQuestions: derived.totalQuestions,
      subjects: derived.subjects,
      validity: pkg.duration?.trim() || undefined,
      features: (pkg.features ?? []).filter(Boolean),
      originalPrice: pkg.originalPrice,
      discountedPrice: pkg.discountedPrice,
      isFeatured: Boolean(pkg.isFeatured),
    });
  }

  return items;
}

/**
 * Selects at most one package to badge as "Recommended" strictly when justified
 * by admin featured status or highest bundle discount (>= 15% across 2+ items).
 */
export function pickRecommendedPackageKey(
  items: PublicTestPackageItem[]
): string | null {
  if (items.length === 0) return null;
  const featured = items.find((item) => item.isFeatured);
  if (featured) return featured.key;
  if (items.length < 2) return null;

  let bestKey: string | null = null;
  let bestPct = 0;
  for (const item of items) {
    if (item.originalPrice > item.discountedPrice && item.originalPrice > 0) {
      const pct = Math.round(
        ((item.originalPrice - item.discountedPrice) / item.originalPrice) * 100
      );
      if (pct >= 15 && pct > bestPct) {
        bestPct = pct;
        bestKey = item.key;
      }
    }
  }
  return bestKey;
}
