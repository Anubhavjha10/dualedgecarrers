import type { TestDifficulty, TestQuestion } from "@/lib/types/platform";

export const SAMPLE_QUESTION_CSV = [
  "Subject,Topic,Difficulty,Question,OptA,OptB,OptC,OptD,CorrectIdx(0-3),Explanation,Marks,NegMarks",
  'Physics,Electrostatics,Moderate,"What is the SI unit of electric flux?",N·m²/C,J/C,V/m,C/m²,0,"Electric flux Φ = E·A has units (N/C)·m² = N·m²/C.",4,1',
  'Chemistry,Chemical Bonding,Easy,"What is the hybridization of carbon in methane (CH4)?",sp,sp2,sp3,dsp2,2,"Methane has 4 sigma bonds and 0 lone pairs giving sp3 hybridization.",4,1',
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

export function parseQuestionCsv(raw: string): CsvParseResult {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const valid: TestQuestion[] = [];
  const errors: Array<{ line: number; reason: string }> = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const cols = splitCsvLine(line);

    if (
      idx === 0 &&
      cols[0]?.toLowerCase() === "subject" &&
      cols[3]?.toLowerCase().includes("question")
    ) {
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
      marksRaw = "4",
      negRaw = "1",
    ] = cols;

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

    valid.push({
      id: `q-csv-${Date.now()}-${idx}`,
      subject: subject || "General",
      topic: topic || "General",
      difficulty: parsedDiff,
      questionText,
      options: [
        opt0 || "Option A",
        opt1 || "Option B",
        opt2 || "Option C",
        opt3 || "Option D",
      ],
      correctOptionIndex: Math.trunc(correctIdx),
      explanation,
      marks: Number(marksRaw) > 0 ? Number(marksRaw) : 4,
      negativeMarks: Number(negRaw) >= 0 ? Number(negRaw) : 1,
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
