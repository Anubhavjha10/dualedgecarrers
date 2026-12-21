import type { NextRequest } from "next/server";
import {
  buildQuestionDuplicateKey,
  normalizeQuestionText,
} from "@/lib/utils/question-csv";

const BACKEND_BASE_URL = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080"
).replace(/\/+$/, "");

const BULK_INSERT_BATCH_SIZE = 50;

interface IncomingQuestionPayload {
  subject?: string;
  topic?: string;
  difficulty?: string;
  questionText?: string;
  questionImage?: string | null;
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  marks?: number;
  negativeMarks?: number;
}

interface ExistingQuestionRow {
  id?: string;
  subject?: string;
  questionText?: string;
}

function buildForwardHeaders(request: NextRequest): Headers {
  const forwardHeaders = new Headers();
  forwardHeaders.set("content-type", "application/json");
  const authorization = request.headers.get("authorization");
  const accept = request.headers.get("accept");
  const cookie = request.headers.get("cookie");

  if (authorization) forwardHeaders.set("authorization", authorization);
  if (accept) forwardHeaders.set("accept", accept);
  if (cookie) forwardHeaders.set("cookie", cookie);
  return forwardHeaders;
}

function wrapApiResponse<T>(data: T, message: string) {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
}

function extractQuestionsList(payload: unknown): ExistingQuestionRow[] {
  if (Array.isArray(payload)) {
    return payload as ExistingQuestionRow[];
  }
  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    Array.isArray((payload as { data?: unknown }).data)
  ) {
    return (payload as { data: ExistingQuestionRow[] }).data;
  }
  return [];
}

/**
 * Non-destructive bulk CSV question import handler.
 *
 * 1. Fetches existing questions in a single batch and builds a normalized
 *    (subject, questionText) lookup set.
 * 2. Never deletes, upserts, or updates existing questions referenced by tests/attempts.
 * 3. Skips duplicate rows cleanly and only inserts genuinely new questions in batches.
 */
export async function POST(request: NextRequest): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      {
        status: 400,
        error: "Bad Request",
        message: "Invalid JSON payload for bulk question import.",
      },
      { status: 400 }
    );
  }

  const incomingItems: IncomingQuestionPayload[] | null = Array.isArray(rawBody)
    ? (rawBody as IncomingQuestionPayload[])
    : rawBody &&
        typeof rawBody === "object" &&
        "questions" in rawBody &&
        Array.isArray((rawBody as { questions?: unknown }).questions)
      ? ((rawBody as { questions: IncomingQuestionPayload[] }).questions)
      : null;

  if (!incomingItems) {
    return Response.json(
      {
        status: 400,
        error: "Bad Request",
        message: "Expected an array of questions in request body.",
      },
      { status: 400 }
    );
  }

  const forwardHeaders = buildForwardHeaders(request);

  // Fetch existing question library once in a single query for duplicate checks
  let existingQuestions: ExistingQuestionRow[] = [];
  try {
    const existingRes = await fetch(`${BACKEND_BASE_URL}/api/v1/questions`, {
      method: "GET",
      headers: forwardHeaders,
      cache: "no-store",
    });

    if (!existingRes.ok) {
      const errBody = await existingRes.text();
      return new Response(errBody || JSON.stringify({
        status: existingRes.status,
        error: existingRes.statusText,
        message: "Unable to verify existing question library before import.",
      }), {
        status: existingRes.status,
        headers: {
          "content-type":
            existingRes.headers.get("content-type") || "application/json",
        },
      });
    }

    const existingJson: unknown = await existingRes.json();
    existingQuestions = extractQuestionsList(existingJson);
  } catch (err) {
    return Response.json(
      {
        status: 502,
        error: "Bad Gateway",
        message:
          err instanceof Error
            ? `Unable to reach backend server: ${err.message}`
            : "Unable to reach backend server.",
      },
      { status: 502 }
    );
  }

  const existingByKey = new Map<string, ExistingQuestionRow>();
  for (const existing of existingQuestions) {
    if (existing.questionText && normalizeQuestionText(existing.questionText)) {
      const key = buildQuestionDuplicateKey(
        existing.questionText,
        existing.subject
      );
      if (!existingByKey.has(key)) {
        existingByKey.set(key, existing);
      }
    }
  }

  const seenInCsvKeys = new Set<string>();
  const toInsert: IncomingQuestionPayload[] = [];
  const existingQuestionIdSet = new Set<string>();
  const matchedQuestionsMap = new Map<string, ExistingQuestionRow>();
  const skippedQuestions: Array<{ subject: string; questionText: string }> = [];

  for (const item of incomingItems) {
    const qText = item.questionText ?? "";
    if (!normalizeQuestionText(qText)) {
      continue;
    }

    const subject = (item.subject || "General").trim();
    const dedupKey = buildQuestionDuplicateKey(qText, subject);
    const existingMatch = existingByKey.get(dedupKey);

    if (existingMatch) {
      skippedQuestions.push({
        subject,
        questionText: qText.trim(),
      });
      if (existingMatch.id) {
        existingQuestionIdSet.add(existingMatch.id);
        matchedQuestionsMap.set(existingMatch.id, existingMatch);
      }
      continue;
    }

    if (seenInCsvKeys.has(dedupKey)) {
      skippedQuestions.push({
        subject,
        questionText: qText.trim(),
      });
      continue;
    }

    seenInCsvKeys.add(dedupKey);
    toInsert.push({
      ...item,
      subject,
      questionText: qText.trim(),
      questionImage: item.questionImage?.trim() || null,
    });
  }

  const totalRows = incomingItems.length;
  const existingQuestionIds = Array.from(existingQuestionIdSet);
  const matchedQuestions = Array.from(matchedQuestionsMap.values());

  // All rows already exist in the question library: return matched IDs with 0 DB writes
  if (toInsert.length === 0) {
    return Response.json(
      wrapApiResponse(
        {
          totalRows,
          addedCount: 0,
          skippedCount: skippedQuestions.length,
          reusedCount: existingQuestionIds.length,
          inserted: [],
          existingQuestionIds,
          matchedQuestions,
          skippedQuestions,
        },
        `All ${skippedQuestions.length} duplicate row(s) already exist in the library (${existingQuestionIds.length} existing question ID(s) reused).`
      )
    );
  }

  const insertedRecords: unknown[] = [];

  // Insert only genuinely new questions in batches; never delete or update existing records
  for (let i = 0; i < toInsert.length; i += BULK_INSERT_BATCH_SIZE) {
    const batch = toInsert.slice(i, i + BULK_INSERT_BATCH_SIZE);
    try {
      const insertRes = await fetch(
        `${BACKEND_BASE_URL}/api/v1/questions/bulk`,
        {
          method: "POST",
          headers: forwardHeaders,
          body: JSON.stringify(batch),
          cache: "no-store",
        }
      );

      if (!insertRes.ok) {
        const errBody = await insertRes.text();
        return new Response(
          errBody ||
            JSON.stringify({
              status: insertRes.status,
              error: insertRes.statusText,
              message: "Bulk question insert failed on backend.",
            }),
          {
            status: insertRes.status,
            headers: {
              "content-type":
                insertRes.headers.get("content-type") || "application/json",
            },
          }
        );
      }

      const insertJson: unknown = await insertRes.json();
      const batchInserted = extractQuestionsList(insertJson);
      insertedRecords.push(...batchInserted);
    } catch (err) {
      return Response.json(
        {
          status: 502,
          error: "Bad Gateway",
          message:
            err instanceof Error
              ? `Unable to reach backend server: ${err.message}`
              : "Unable to reach backend server.",
        },
        { status: 502 }
      );
    }
  }

  return Response.json(
    wrapApiResponse(
      {
        totalRows,
        addedCount: insertedRecords.length,
        skippedCount: skippedQuestions.length,
        reusedCount: existingQuestionIds.length,
        inserted: insertedRecords,
        existingQuestionIds,
        matchedQuestions,
        skippedQuestions,
      },
      `Imported ${insertedRecords.length} new question(s); reused ${existingQuestionIds.length} existing library question(s) (${skippedQuestions.length} duplicate row(s) skipped).`
    )
  );
}
