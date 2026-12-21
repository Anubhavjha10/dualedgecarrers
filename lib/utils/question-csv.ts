import type { TestDifficulty, TestQuestion } from "@/lib/types/platform";

export const SAMPLE_QUESTION_CSV = [
  "Subject,Topic,Difficulty,Question,OptA,OptB,OptC,OptD,CorrectIdx(0-3),Explanation,ImageURL,Marks,NegMarks",
  'Physics,Electrostatics,Moderate,"What is the SI unit of electric flux?",N·m²/C,J/C,V/m,C/m²,0,"Electric flux Φ = E·A has units (N/C)·m² = N·m²/C.",,4,1',
  'Chemistry,Chemical Bonding,Easy,"What is the hybridization of carbon in methane (CH4)?",sp,sp2,sp3,dsp2,2,"Methane has 4 sigma bonds and 0 lone pairs giving sp3 hybridization.",,4,1',
].join("\n");

/**
 * Splits a single CSV row while preserving quoted fields containing commas.
 */
function splitCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

export interface CsvParseResult {
  valid: TestQuestion[];
  errors: Array<{ line: number; reason: string }>;
}

export function normalizeQuestionText(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function normalizeQuestionSubject(subject?: string): string {
  return (subject || "General").trim().replace(/\s+/g, " ").toLowerCase();
}

export function buildQuestionDuplicateKey(
  questionText: string,
  subject?: string
): string {
  return `${normalizeQuestionSubject(subject)}::${normalizeQuestionText(questionText)}`;
}

interface CsvHeaderLayout {
  imageCol: number;
  marksCol: number;
  negMarksCol: number;
}

function normalizeHeaderName(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, "");
}

function isNumericCell(value: string | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && Number.isFinite(Number(trimmed));
}

export function parseQuestionCsv(raw: string): CsvParseResult {
  const lines = raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const valid: TestQuestion[] = [];
  const errors: Array<{ line: number; reason: string }> = [];
  let headerLayout: CsvHeaderLayout | null = null;

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const cols = splitCsvLine(line);

    if (
      idx === 0 &&
      normalizeHeaderName(cols[0] ?? "") === "subject" &&
      cols.some((c) => normalizeHeaderName(c).includes("question"))
    ) {
      const normalized = cols.map(normalizeHeaderName);
      headerLayout = {
        imageCol: normalized.findIndex(
          (h) =>
            h === "imageurl" ||
            h === "questionimage" ||
            h === "questionimageurl" ||
            h === "image" ||
            h === "imgurl"
        ),
        marksCol: normalized.findIndex(
          (h) => h === "marks" || h === "positivemarks"
        ),
        negMarksCol: normalized.findIndex(
          (h) =>
            h === "negmarks" ||
            h === "negativemarks" ||
            h.startsWith("neg")
        ),
      };
      return;
    }

    if (cols.length < 10) {
      errors.push({
        line: lineNum,
        reason: `Expected at least 10 columns, found ${cols.length}.`,
      });
      return;
    }

    const [
      subject,
      topic,
      diff,
      questionText,
      opt0,
      opt1,
      opt2,
      opt3,
      correctIdxRaw,
      explanation = "",
    ] = cols;

    let imageUrlRaw = "";
    let marksRaw = "4";
    let negRaw = "1";

    if (headerLayout) {
      imageUrlRaw =
        headerLayout.imageCol >= 0 ? (cols[headerLayout.imageCol] ?? "") : "";
      marksRaw =
        headerLayout.marksCol >= 0
          ? (cols[headerLayout.marksCol] ?? "4")
          : (cols[headerLayout.imageCol >= 0 ? 11 : 10] ?? "4");
      negRaw =
        headerLayout.negMarksCol >= 0
          ? (cols[headerLayout.negMarksCol] ?? "1")
          : (cols[headerLayout.imageCol >= 0 ? 12 : 11] ?? "1");
    } else if (cols.length >= 13) {
      imageUrlRaw = cols[10] ?? "";
      marksRaw = cols[11] ?? "4";
      negRaw = cols[12] ?? "1";
    } else if (cols.length === 12) {
      if (isNumericCell(cols[10]) && isNumericCell(cols[11])) {
        marksRaw = cols[10] ?? "4";
        negRaw = cols[11] ?? "1";
      } else {
        imageUrlRaw = cols[10] ?? "";
        marksRaw = cols[11] ?? "4";
      }
    } else if (cols.length === 11) {
      if (isNumericCell(cols[10])) {
        marksRaw = cols[10] ?? "4";
      } else {
        imageUrlRaw = cols[10] ?? "";
      }
    }

    if (!questionText) {
      errors.push({ line: lineNum, reason: "Question text is empty." });
      return;
    }

    const parsedDiff: TestDifficulty =
      diff === "Easy" || diff === "Hard" ? diff : "Moderate";
    const correctIdx = Number(correctIdxRaw);
    if (!Number.isFinite(correctIdx) || correctIdx < 0 || correctIdx > 3) {
      errors.push({
        line: lineNum,
        reason: `CorrectIdx must be 0–3 (got "${correctIdxRaw}").`,
      });
      return;
    }

    const questionImage = imageUrlRaw.trim() || undefined;
    const parsedMarks =
      marksRaw.trim() !== "" && Number(marksRaw) > 0 ? Number(marksRaw) : 4;
    const parsedNeg =
      negRaw.trim() !== "" && Number(negRaw) >= 0 ? Number(negRaw) : 1;

    valid.push({
      id: `q-csv-${Date.now()}-${idx}`,
      subject: subject || "General",
      topic: topic || "General",
      difficulty: parsedDiff,
      questionText,
      ...(questionImage ? { questionImage } : {}),
      options: [
        opt0 || "Option A",
        opt1 || "Option B",
        opt2 || "Option C",
        opt3 || "Option D",
      ],
      correctOptionIndex: Math.trunc(correctIdx),
      explanation,
      marks: parsedMarks,
      negativeMarks: parsedNeg,
    });
  });

  return { valid, errors };
}

export function downloadSampleQuestionCsv() {
  const blob = new Blob([SAMPLE_QUESTION_CSV], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dualedge-questions-template.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
