"use client";

import { apiV1Request } from "@/lib/services/api-client";
import type {
  ExamViolationReason,
  ExamViolationRecord,
  TestSubmissionStatus,
} from "@/lib/types/platform";

export const MAX_CHEATING_ATTEMPTS = 3;
export const VIOLATION_GRACE_SECONDS = 10;

const ACTIVE_ATTEMPT_PREFIX = "dualedge_exam_attempt_v1";
const GUARD_MIRROR_PREFIX = "dualedge_exam_guard_v1";
const RESULT_SECURITY_ARCHIVE_KEY = "dualedge_exam_result_security_v1";
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ActiveExamAttemptState {
  attemptSessionId: string;
  studentId: string;
  testPaperId: string;
  startedAtMs: number;
  durationSeconds: number;
  answers: Record<string, number | null>;
  markedForReview: Record<string, boolean>;
  visited: Record<string, boolean>;
  cheatingAttempts: number;
  violations: ExamViolationRecord[];
  activeGraceDeadlineMs: number | null;
  activeViolationReason: ExamViolationReason | null;
  activeViolationLabel: string | null;
  pendingSync: boolean;
  submitted: boolean;
  integrityHash: string;
}

export interface StoredResultSecurityMetadata {
  attemptId?: string;
  testPaperId: string;
  studentId: string;
  studentName?: string;
  status: TestSubmissionStatus;
  cheatingAttempts: number;
  finalViolationReason?: string;
  autoSubmitted: boolean;
  violations: ExamViolationRecord[];
  recordedAt: string;
}

function computeIntegrityHash(payload: {
  attemptSessionId: string;
  studentId: string;
  testPaperId: string;
  cheatingAttempts: number;
  violationCount: number;
  submitted: boolean;
}): string {
  const raw = `${payload.attemptSessionId}|${payload.studentId}|${payload.testPaperId}|${payload.cheatingAttempts}|${payload.violationCount}|${payload.submitted ? 1 : 0}|dec-exam-sec`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function activeAttemptKey(studentId: string, testPaperId: string): string {
  return `${ACTIVE_ATTEMPT_PREFIX}:${studentId}:${testPaperId}`;
}

function guardMirrorKey(studentId: string, testPaperId: string): string {
  return `${GUARD_MIRROR_PREFIX}:${studentId}:${testPaperId}`;
}

export function getViolationReasonLabel(reason: ExamViolationReason): string {
  switch (reason) {
    case "FULLSCREEN_EXIT":
      return "Exited fullscreen exam mode";
    case "TAB_SWITCH":
      return "Switched to another browser tab";
    case "VISIBILITY_HIDDEN":
      return "Exam window became hidden or minimized";
    case "WINDOW_BLUR":
      return "Exam window lost focus (switched window or application)";
    case "NAVIGATION_AWAY":
      return "Attempted to refresh or navigate away from active exam";
    case "SCREEN_SHARE_DETECTED":
      return "Browser screen sharing or Picture-in-Picture capture detected";
    case "EXTENSION_INTERFERENCE":
      return "Unauthorized overlay or extension interference detected";
    default:
      return "Exam security policy violation detected";
  }
}

/**
 * Inspects only browser-exposed capture state (PiP or live displaySurface MediaStream
 * attached in DOM/session) without prompting getDisplayMedia permission.
 */
export function detectBrowserScreenShare(): {
  detected: boolean;
  reason?: string;
} {
  if (typeof document === "undefined") {
    return { detected: false };
  }

  if (document.pictureInPictureElement) {
    return {
      detected: true,
      reason: "Active Picture-in-Picture overlay detected.",
    };
  }

  const mediaEls = Array.from(
    document.querySelectorAll("video, audio")
  ) as HTMLMediaElement[];
  for (const el of mediaEls) {
    const stream = el.srcObject as MediaStream | null | undefined;
    if (!stream || typeof stream.getTracks !== "function") continue;
    for (const track of stream.getTracks()) {
      if (track.readyState !== "live") continue;
      const settings = (track.getSettings?.() ?? {}) as {
        displaySurface?: string;
      };
      const label = (track.label || "").toLowerCase();
      if (
        settings.displaySurface === "monitor" ||
        settings.displaySurface === "window" ||
        settings.displaySurface === "browser" ||
        label.includes("screen") ||
        label.includes("window:") ||
        label.includes("tab:")
      ) {
        return {
          detected: true,
          reason: "Active browser screen capture stream detected.",
        };
      }
    }
  }

  return { detected: false };
}

export function loadActiveExamAttempt(
  studentId: string,
  testPaperId: string
): ActiveExamAttemptState | null {
  if (typeof window === "undefined") return null;
  try {
    const rawMain = window.localStorage.getItem(
      activeAttemptKey(studentId, testPaperId)
    );
    const rawMirror = window.sessionStorage.getItem(
      guardMirrorKey(studentId, testPaperId)
    );
    const mainParsed = rawMain
      ? (JSON.parse(rawMain) as ActiveExamAttemptState)
      : null;
    const mirrorParsed = rawMirror
      ? (JSON.parse(rawMirror) as {
          attemptSessionId: string;
          cheatingAttempts: number;
          violations: ExamViolationRecord[];
        })
      : null;

    if (!mainParsed) return null;
    if (mainParsed.submitted) return null;

    const expectedHash = computeIntegrityHash({
      attemptSessionId: mainParsed.attemptSessionId,
      studentId: mainParsed.studentId,
      testPaperId: mainParsed.testPaperId,
      cheatingAttempts: mainParsed.cheatingAttempts,
      violationCount: mainParsed.violations?.length ?? 0,
      submitted: mainParsed.submitted,
    });

    let reconciledAttempts = Math.max(
      0,
      Number(mainParsed.cheatingAttempts ?? 0)
    );
    let reconciledViolations = Array.isArray(mainParsed.violations)
      ? mainParsed.violations
      : [];

    if (
      mirrorParsed &&
      mirrorParsed.attemptSessionId === mainParsed.attemptSessionId
    ) {
      if (mirrorParsed.cheatingAttempts > reconciledAttempts) {
        reconciledAttempts = mirrorParsed.cheatingAttempts;
      }
      if (
        Array.isArray(mirrorParsed.violations) &&
        mirrorParsed.violations.length > reconciledViolations.length
      ) {
        reconciledViolations = mirrorParsed.violations;
      }
    }

    // Detect if localStorage counter was tampered downward below recorded count
    if (mainParsed.integrityHash !== expectedHash) {
      reconciledAttempts = Math.max(
        reconciledAttempts,
        reconciledViolations.length
      );
    }

    return {
      ...mainParsed,
      cheatingAttempts: Math.min(MAX_CHEATING_ATTEMPTS, reconciledAttempts),
      violations: reconciledViolations,
    };
  } catch {
    return null;
  }
}

export function createFreshExamAttempt(payload: {
  studentId: string;
  testPaperId: string;
  durationSeconds: number;
  firstQuestionId?: string;
}): ActiveExamAttemptState {
  const attemptSessionId = `attsec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const state: ActiveExamAttemptState = {
    attemptSessionId,
    studentId: payload.studentId,
    testPaperId: payload.testPaperId,
    startedAtMs: Date.now(),
    durationSeconds: payload.durationSeconds,
    answers: {},
    markedForReview: {},
    visited: payload.firstQuestionId ? { [payload.firstQuestionId]: true } : {},
    cheatingAttempts: 0,
    violations: [],
    activeGraceDeadlineMs: null,
    activeViolationReason: null,
    activeViolationLabel: null,
    pendingSync: false,
    submitted: false,
    integrityHash: computeIntegrityHash({
      attemptSessionId,
      studentId: payload.studentId,
      testPaperId: payload.testPaperId,
      cheatingAttempts: 0,
      violationCount: 0,
      submitted: false,
    }),
  };
  saveActiveExamAttempt(state);
  return state;
}

export function saveActiveExamAttempt(state: ActiveExamAttemptState): void {
  if (typeof window === "undefined") return;
  try {
    const nextHash = computeIntegrityHash({
      attemptSessionId: state.attemptSessionId,
      studentId: state.studentId,
      testPaperId: state.testPaperId,
      cheatingAttempts: state.cheatingAttempts,
      violationCount: state.violations.length,
      submitted: state.submitted,
    });
    const toSave: ActiveExamAttemptState = {
      ...state,
      integrityHash: nextHash,
    };
    window.localStorage.setItem(
      activeAttemptKey(state.studentId, state.testPaperId),
      JSON.stringify(toSave)
    );
    window.sessionStorage.setItem(
      guardMirrorKey(state.studentId, state.testPaperId),
      JSON.stringify({
        attemptSessionId: state.attemptSessionId,
        cheatingAttempts: state.cheatingAttempts,
        violations: state.violations,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearActiveExamAttempt(
  studentId: string,
  testPaperId: string
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(activeAttemptKey(studentId, testPaperId));
    window.sessionStorage.removeItem(guardMirrorKey(studentId, testPaperId));
  } catch {
    // Ignore storage errors
  }
}

export function saveResultSecurityMetadata(
  resultId: string,
  meta: StoredResultSecurityMetadata
): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(RESULT_SECURITY_ARCHIVE_KEY);
    const archive = raw
      ? (JSON.parse(raw) as Record<string, StoredResultSecurityMetadata>)
      : {};
    archive[resultId] = meta;
    if (meta.attemptId) {
      archive[meta.attemptId] = meta;
    }
    window.localStorage.setItem(
      RESULT_SECURITY_ARCHIVE_KEY,
      JSON.stringify(archive)
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadResultSecurityArchive(): Record<
  string,
  StoredResultSecurityMetadata
> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(RESULT_SECURITY_ARCHIVE_KEY);
    return raw
      ? (JSON.parse(raw) as Record<string, StoredResultSecurityMetadata>)
      : {};
  } catch {
    return {};
  }
}

/**
 * Syncs violation log to the Spring Boot backend if an endpoint is available.
 * Safe when offline or when optional endpoint is unimplemented (returns false without crashing).
 */
export async function syncViolationLogToBackend(payload: {
  testPaperId: string;
  attemptSessionId: string;
  studentId: string;
  cheatingAttempts: number;
  violations: ExamViolationRecord[];
}): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }
  if (!UUID_REGEX.test(payload.testPaperId)) {
    return true;
  }
  try {
    await apiV1Request<unknown>(
      `/api/v1/tests/${encodeURIComponent(payload.testPaperId)}/violations`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return true;
  } catch {
    // Keep queued in pendingSync if network dropped or endpoint unavailable
    return false;
  }
}
