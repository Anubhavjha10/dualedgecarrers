"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type {
  ExamViolationReason,
  ExamViolationRecord,
  PublicTestQuestion,
  TestPaper,
  TestQuestion,
  TestResult,
} from "@/lib/types/platform";
import { sanitizeQuestionsForExam } from "@/lib/services/backend-adapters";
import { usePlatform } from "@/lib/context/PlatformContext";
import MathText from "@/components/ui/MathText";
import { buildStudentPortalUrl } from "@/lib/config/portal-links";
import {
  MAX_CHEATING_ATTEMPTS,
  VIOLATION_GRACE_SECONDS,
  clearActiveExamAttempt,
  createFreshExamAttempt,
  detectBrowserScreenShare,
  getViolationReasonLabel,
  loadActiveExamAttempt,
  saveActiveExamAttempt,
  syncViolationLogToBackend,
  type ActiveExamAttemptState,
} from "@/lib/services/exam-security";

type QuestionPaletteStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked"
  | "answered_marked";

function formatClock(totalSeconds: number) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function OnlineTestEngine({
  testPaper,
  rawQuestions = [],
  serverQuestions,
}: {
  testPaper: TestPaper;
  rawQuestions?: TestQuestion[];
  serverQuestions?: PublicTestQuestion[];
}) {
  const { submitTestAttempt, currentUser, isTestUnlocked } = usePlatform();
  const hasExamAccess =
    Boolean(currentUser) &&
    (currentUser?.role === "admin" || isTestUnlocked(testPaper));
  const studentUid = currentUser?.id ?? "guest";

  const publicQuestions = useMemo(
    () =>
      serverQuestions && serverQuestions.length > 0
        ? serverQuestions
        : sanitizeQuestionsForExam(rawQuestions),
    [serverQuestions, rawQuestions]
  );

  const subjects = useMemo(
    () =>
      Array.from(
        new Set(publicQuestions.map((q) => q.subject).filter(Boolean))
      ),
    [publicQuestions]
  );

  const totalSeconds = Math.max(60, testPaper.durationMinutes * 60);

  const [initialAttempt] = useState<ActiveExamAttemptState | null>(() => {
    if (typeof window === "undefined" || !hasExamAccess) return null;
    return (
      loadActiveExamAttempt(studentUid, testPaper.id) ??
      createFreshExamAttempt({
        studentId: studentUid,
        testPaperId: testPaper.id,
        durationSeconds: totalSeconds,
        firstQuestionId: publicQuestions[0]?.id,
      })
    );
  });

  const [attemptSessionId, setAttemptSessionId] = useState<string>(
    () => initialAttempt?.attemptSessionId ?? `attsec-${Date.now()}`
  );
  const [startedAtMs, setStartedAtMs] = useState<number>(
    () => initialAttempt?.startedAtMs ?? Date.now()
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | null>>(
    () => initialAttempt?.answers ?? {}
  );
  const [visited, setVisited] = useState<Record<string, boolean>>(() => {
    if (initialAttempt?.visited && Object.keys(initialAttempt.visited).length > 0) {
      return initialAttempt.visited;
    }
    return publicQuestions[0] ? { [publicQuestions[0].id]: true } : {};
  });
  const [markedForReview, setMarkedForReview] = useState<
    Record<string, boolean>
  >(() => initialAttempt?.markedForReview ?? {});
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!initialAttempt) return totalSeconds;
    const elapsed = Math.floor((Date.now() - initialAttempt.startedAtMs) / 1000);
    return Math.max(1, totalSeconds - Math.max(0, elapsed));
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<TestResult | null>(
    null
  );
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(true);
  const [securityArmed, setSecurityArmed] = useState(false);
  const [examLocked, setExamLocked] = useState(false);
  const [cheatingAttempts, setCheatingAttempts] = useState<number>(
    () => initialAttempt?.cheatingAttempts ?? 0
  );
  const [violations, setViolations] = useState<ExamViolationRecord[]>(
    () => initialAttempt?.violations ?? []
  );
  const [activeGraceDeadlineMs, setActiveGraceDeadlineMs] = useState<
    number | null
  >(() => initialAttempt?.activeGraceDeadlineMs ?? null);
  const [activeViolationReason, setActiveViolationReason] =
    useState<ExamViolationReason | null>(
      () => initialAttempt?.activeViolationReason ?? null
    );
  const [activeViolationLabel, setActiveViolationLabel] = useState<
    string | null
  >(() => initialAttempt?.activeViolationLabel ?? null);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number>(() => {
    if (!initialAttempt?.activeGraceDeadlineMs) return VIOLATION_GRACE_SECONDS;
    return Math.max(
      0,
      Math.ceil((initialAttempt.activeGraceDeadlineMs - Date.now()) / 1000)
    );
  });
  const [pendingSync, setPendingSync] = useState<boolean>(
    () => initialAttempt?.pendingSync ?? false
  );
  const [securityBannerNotice, setSecurityBannerNotice] = useState("");
  const [reviewFilter, setReviewFilter] = useState<
    "all" | "correct" | "incorrect" | "unanswered"
  >("all");

  // Mutable refs keep event listeners accurate without rebinding
  const answersRef = useRef(answers);
  const secondsLeftRef = useRef(secondsLeft);
  const cheatingAttemptsRef = useRef(cheatingAttempts);
  const violationsRef = useRef(violations);
  const activeGraceRef = useRef<number | null>(activeGraceDeadlineMs);
  const lastViolationAtRef = useRef<number>(0);
  const autoSubmitLockRef = useRef(false);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const securityArmedAtRef = useRef<number>(0);

  answersRef.current = answers;
  secondsLeftRef.current = secondsLeft;
  cheatingAttemptsRef.current = cheatingAttempts;
  violationsRef.current = violations;
  activeGraceRef.current = activeGraceDeadlineMs;

  useEffect(() => {
    const syncFullscreen = () => {
      const el = document as Document & { webkitFullscreenElement?: Element | null };
      const fs = Boolean(document.fullscreenElement || el.webkitFullscreenElement);
      setIsFullscreen(fs);
      if (fs && !securityArmed) {
        setSecurityArmed(true);
        securityArmedAtRef.current = Date.now();
      }
    };
    const supported = Boolean(
      document.fullscreenEnabled ||
        (document as Document & { webkitFullscreenEnabled?: boolean })
          .webkitFullscreenEnabled
    );
    setFullscreenSupported(supported);
    syncFullscreen();
    if (!supported && !securityArmed) {
      setSecurityArmed(true);
      securityArmedAtRef.current = Date.now();
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
    };
  }, [securityArmed]);

  const requestFullscreenSafe = useCallback(async () => {
    if (typeof document === "undefined") return false;
    if (document.fullscreenElement) return true;
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        return Boolean(document.fullscreenElement);
      }
      if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      void requestFullscreenSafe();
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const exitFullscreenIfActive = () => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  // Persist active attempt state continuously so refresh never resets violations or answers
  useEffect(() => {
    if (!hasExamAccess || submittedResult) return;
    saveActiveExamAttempt({
      attemptSessionId,
      studentId: studentUid,
      testPaperId: testPaper.id,
      startedAtMs,
      durationSeconds: totalSeconds,
      answers,
      markedForReview,
      visited,
      cheatingAttempts,
      violations,
      activeGraceDeadlineMs,
      activeViolationReason,
      activeViolationLabel,
      pendingSync,
      submitted: false,
      integrityHash: "",
    });
  }, [
    hasExamAccess,
    submittedResult,
    attemptSessionId,
    studentUid,
    testPaper.id,
    startedAtMs,
    totalSeconds,
    answers,
    markedForReview,
    visited,
    cheatingAttempts,
    violations,
    activeGraceDeadlineMs,
    activeViolationReason,
    activeViolationLabel,
    pendingSync,
  ]);

  // Retry syncing pending violation records when internet connectivity returns
  useEffect(() => {
    if (!pendingSync || submittedResult) return;
    const flushPending = async () => {
      const ok = await syncViolationLogToBackend({
        testPaperId: testPaper.id,
        attemptSessionId,
        studentId: studentUid,
        cheatingAttempts: cheatingAttemptsRef.current,
        violations: violationsRef.current,
      });
      if (ok) setPendingSync(false);
    };
    window.addEventListener("online", flushPending);
    return () => window.removeEventListener("online", flushPending);
  }, [pendingSync, submittedResult, testPaper.id, attemptSessionId, studentUid]);

  const handleFinalSubmit = useCallback(
    async (cheatMeta?: { reasonLabel: string; violationsOverride?: ExamViolationRecord[] }) => {
      if (submittedResult || submitting) return;
      if (autoSubmitLockRef.current && !cheatMeta) return;
      if (cheatMeta && autoSubmitLockRef.current) return;
      autoSubmitLockRef.current = true;
      setShowSubmitConfirm(false);
      setExamLocked(true);
      setSubmitting(true);

      const finalViolations = cheatMeta?.violationsOverride ?? violationsRef.current;
      const finalAttempts = cheatMeta
        ? Math.max(cheatingAttemptsRef.current, finalViolations.length)
        : cheatingAttemptsRef.current;
      const isCheatingSubmission = Boolean(cheatMeta);

      try {
        if (finalViolations.length > 0) {
          await syncViolationLogToBackend({
            testPaperId: testPaper.id,
            attemptSessionId,
            studentId: studentUid,
            cheatingAttempts: finalAttempts,
            violations: finalViolations,
          });
        }

        const elapsed = Math.max(1, totalSeconds - secondsLeftRef.current);
        const res = await submitTestAttempt({
          testPaperId: testPaper.id,
          answers: answersRef.current,
          timeTakenSeconds: elapsed,
          security: {
            attemptSessionId,
            status: isCheatingSubmission ? "Cheating Detected" : "Completed",
            cheatingAttempts: finalAttempts,
            finalViolationReason: cheatMeta?.reasonLabel,
            autoSubmitted: isCheatingSubmission,
            violations: finalViolations,
          },
        });
        if (res) {
          clearActiveExamAttempt(studentUid, testPaper.id);
          setActiveGraceDeadlineMs(null);
          setSubmittedResult(res);
          exitFullscreenIfActive();
        } else {
          autoSubmitLockRef.current = false;
          setExamLocked(false);
        }
      } catch {
        autoSubmitLockRef.current = false;
        setExamLocked(false);
      } finally {
        setSubmitting(false);
      }
    },
    [
      submittedResult,
      submitting,
      testPaper.id,
      attemptSessionId,
      studentUid,
      totalSeconds,
      submitTestAttempt,
    ]
  );

  // Trigger 3rd-strike auto-submit cleanly if page refreshed with cheatingAttempts >= 3
  useEffect(() => {
    if (
      !hasExamAccess ||
      submittedResult ||
      autoSubmitLockRef.current ||
      publicQuestions.length === 0
    ) {
      return;
    }
    if (cheatingAttempts >= MAX_CHEATING_ATTEMPTS) {
      const lastReason =
        violations[violations.length - 1]?.reasonLabel ||
        "Maximum cheating violations reached";
      void handleFinalSubmit({ reasonLabel: lastReason });
    }
  }, [
    hasExamAccess,
    submittedResult,
    publicQuestions.length,
    cheatingAttempts,
    violations,
    handleFinalSubmit,
  ]);

  const recordViolation = useCallback(
    (reason: ExamViolationReason) => {
      if (
        !hasExamAccess ||
        submittedResult ||
        submitting ||
        autoSubmitLockRef.current ||
        examLocked
      ) {
        return;
      }

      const now = Date.now();
      // Ignore startup fullscreen settlement (400ms)
      if (now - securityArmedAtRef.current < 400) return;

      // Coalesce simultaneous browser events (e.g. fullscreenchange + blur + visibilitychange)
      // or events arriving while an unresolved grace countdown is already active.
      if (activeGraceRef.current !== null || now - lastViolationAtRef.current < 1500) {
        return;
      }

      lastViolationAtRef.current = now;
      const nextCount = Math.min(
        MAX_CHEATING_ATTEMPTS,
        cheatingAttemptsRef.current + 1
      );
      const reasonLabel = getViolationReasonLabel(reason);
      const isThirdStrike = nextCount >= MAX_CHEATING_ATTEMPTS;

      const newRecord: ExamViolationRecord = {
        violationNumber: nextCount,
        reason,
        reasonLabel,
        occurredAt: new Date(now).toISOString(),
        graceDurationSeconds: isThirdStrike ? 0 : VIOLATION_GRACE_SECONDS,
        recoveredWithinGrace: false,
        triggeredAutoSubmit: isThirdStrike,
      };

      const updatedViolations = [...violationsRef.current, newRecord];
      cheatingAttemptsRef.current = nextCount;
      violationsRef.current = updatedViolations;

      setCheatingAttempts(nextCount);
      setViolations(updatedViolations);

      void syncViolationLogToBackend({
        testPaperId: testPaper.id,
        attemptSessionId,
        studentId: studentUid,
        cheatingAttempts: nextCount,
        violations: updatedViolations,
      }).then((synced) => {
        if (!synced) setPendingSync(true);
      });

      if (isThirdStrike) {
        setActiveGraceDeadlineMs(null);
        setActiveViolationReason(reason);
        setActiveViolationLabel(reasonLabel);
        void handleFinalSubmit({
          reasonLabel,
          violationsOverride: updatedViolations,
        });
        return;
      }

      const deadline = now + VIOLATION_GRACE_SECONDS * 1000;
      activeGraceRef.current = deadline;
      setActiveGraceDeadlineMs(deadline);
      setActiveViolationReason(reason);
      setActiveViolationLabel(reasonLabel);
      setGraceSecondsLeft(VIOLATION_GRACE_SECONDS);
    },
    [
      hasExamAccess,
      submittedResult,
      submitting,
      examLocked,
      testPaper.id,
      attemptSessionId,
      studentUid,
      handleFinalSubmit,
    ]
  );

  // Monitor security events while exam is active and armed
  useEffect(() => {
    if (
      !hasExamAccess ||
      !securityArmed ||
      submittedResult ||
      examLocked ||
      publicQuestions.length === 0
    ) {
      return;
    }

    const onFullscreenChange = () => {
      const docEl = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const fs = Boolean(document.fullscreenElement || docEl.webkitFullscreenElement);
      if (fullscreenSupported && !fs) {
        recordViolation("FULLSCREEN_EXIT");
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordViolation("TAB_SWITCH");
      }
    };

    const onWindowBlur = () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
      blurTimerRef.current = setTimeout(() => {
        if (!document.hasFocus() && !document.hidden) {
          recordViolation("WINDOW_BLUR");
        }
      }, 350);
    };

    const onWindowFocus = () => {
      if (blurTimerRef.current) {
        clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    const onPageHide = () => {
      // Persist current state synchronously on navigation/refresh; only count new violation if not already in grace
      if (activeGraceRef.current === null && !autoSubmitLockRef.current) {
        const now = Date.now();
        if (now - lastViolationAtRef.current >= 1500) {
          const nextCount = Math.min(
            MAX_CHEATING_ATTEMPTS,
            cheatingAttemptsRef.current + 1
          );
          const navRecord: ExamViolationRecord = {
            violationNumber: nextCount,
            reason: "NAVIGATION_AWAY",
            reasonLabel: getViolationReasonLabel("NAVIGATION_AWAY"),
            occurredAt: new Date(now).toISOString(),
            graceDurationSeconds:
              nextCount >= MAX_CHEATING_ATTEMPTS ? 0 : VIOLATION_GRACE_SECONDS,
            recoveredWithinGrace: false,
            triggeredAutoSubmit: nextCount >= MAX_CHEATING_ATTEMPTS,
          };
          const updated = [...violationsRef.current, navRecord];
          saveActiveExamAttempt({
            attemptSessionId,
            studentId: studentUid,
            testPaperId: testPaper.id,
            startedAtMs,
            durationSeconds: totalSeconds,
            answers: answersRef.current,
            markedForReview,
            visited,
            cheatingAttempts: nextCount,
            violations: updated,
            activeGraceDeadlineMs:
              nextCount >= MAX_CHEATING_ATTEMPTS
                ? null
                : now + VIOLATION_GRACE_SECONDS * 1000,
            activeViolationReason: "NAVIGATION_AWAY",
            activeViolationLabel: navRecord.reasonLabel,
            pendingSync: true,
            submitted: false,
            integrityHash: "",
          });
        }
      }
    };

    const screenTimer = setInterval(() => {
      const check = detectBrowserScreenShare();
      if (check.detected) {
        recordViolation("SCREEN_SHARE_DETECTED");
      }
    }, 4000);

    const onEnterPiP = () => recordViolation("SCREEN_SHARE_DETECTED");

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("enterpictureinpicture", onEnterPiP);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("focus", onWindowFocus);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
      clearInterval(screenTimer);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("enterpictureinpicture", onEnterPiP);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [
    hasExamAccess,
    securityArmed,
    submittedResult,
    examLocked,
    publicQuestions.length,
    fullscreenSupported,
    recordViolation,
    attemptSessionId,
    studentUid,
    testPaper.id,
    startedAtMs,
    totalSeconds,
    markedForReview,
    visited,
  ]);

  // 10-second Violation Grace Timer & Verified Recovery Check
  useEffect(() => {
    if (!activeGraceDeadlineMs || submittedResult || examLocked) return;

    const tickGrace = () => {
      const docEl = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const fsActive =
        !fullscreenSupported ||
        Boolean(document.fullscreenElement || docEl.webkitFullscreenElement);
      const focusedAndVisible = !document.hidden && document.hasFocus();
      const screenClear = !detectBrowserScreenShare().detected;

      // Cancel grace countdown ONLY once secure state (visible + focused + fullscreen + no screen capture) is restored
      if (fsActive && focusedAndVisible && screenClear) {
        const recoveredAt = new Date().toISOString();
        setViolations((prev) =>
          prev.map((v, i) =>
            i === prev.length - 1 ? { ...v, recoveredWithinGrace: true, recoveredAt } : v
          )
        );
        activeGraceRef.current = null;
        setActiveGraceDeadlineMs(null);
        setActiveViolationReason(null);
        setActiveViolationLabel(null);
        return;
      }

      const remaining = Math.ceil((activeGraceDeadlineMs - Date.now()) / 1000);
      if (remaining <= 0) {
        setGraceSecondsLeft(0);
        const reasonText = activeViolationLabel
          ? `${activeViolationLabel} (did not return within ${VIOLATION_GRACE_SECONDS}s grace period)`
          : `Failed to restore secure exam state within ${VIOLATION_GRACE_SECONDS}s grace period`;
        void handleFinalSubmit({ reasonLabel: reasonText });
        return;
      }
      setGraceSecondsLeft(remaining);
    };

    tickGrace();
    const timer = setInterval(tickGrace, 250);
    return () => clearInterval(timer);
  }, [
    activeGraceDeadlineMs,
    submittedResult,
    examLocked,
    fullscreenSupported,
    activeViolationLabel,
    handleFinalSubmit,
  ]);

  // Countdown timer starts ONLY after fullscreen security checks are armed
  useEffect(() => {
    if (!securityArmed || submittedResult || examLocked || publicQuestions.length === 0) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [securityArmed, submittedResult, examLocked, publicQuestions.length]);

  // Auto-submit when exam countdown timer hits 0
  useEffect(() => {
    if (
      securityArmed &&
      secondsLeft === 0 &&
      !submittedResult &&
      publicQuestions.length > 0
    ) {
      void handleFinalSubmit();
    }
  }, [
    securityArmed,
    secondsLeft,
    submittedResult,
    publicQuestions.length,
    handleFinalSubmit,
  ]);

  const currentQuestion = publicQuestions[currentIdx];

  const goToQuestion = (idx: number) => {
    if (idx < 0 || idx >= publicQuestions.length) return;
    const target = publicQuestions[idx];
    setVisited((prev) => ({ ...prev, [target.id]: true }));
    setCurrentIdx(idx);
    setMobilePaletteOpen(false);
  };

  const jumpToSubject = (subject: string) => {
    const idx = publicQuestions.findIndex((q) => q.subject === subject);
    if (idx >= 0) goToQuestion(idx);
  };

  const selectOption = (optionIdx: number) => {
    if (!currentQuestion || examLocked || submittedResult) return;
    setVisited((prev) => ({ ...prev, [currentQuestion.id]: true }));
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
  };

  const clearResponse = () => {
    if (!currentQuestion || examLocked || submittedResult) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleMarkForReview = () => {
    if (!currentQuestion) return;
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
    if (currentIdx < publicQuestions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const handleSaveAndNext = () => {
    if (currentIdx < publicQuestions.length - 1) {
      goToQuestion(currentIdx + 1);
    }
  };

  const getQuestionStatus = useCallback(
    (qid: string): QuestionPaletteStatus => {
      const isAnswered = answers[qid] !== undefined && answers[qid] !== null;
      const isMarked = Boolean(markedForReview[qid]);
      const isVisited = Boolean(visited[qid]);

      if (isAnswered && isMarked) return "answered_marked";
      if (isMarked) return "marked";
      if (isAnswered) return "answered";
      if (isVisited) return "not_answered";
      return "not_visited";
    },
    [answers, markedForReview, visited]
  );

  const summaryCounts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let marked = 0;
    let notVisited = 0;

    for (const q of publicQuestions) {
      const st = getQuestionStatus(q.id);
      if (st === "answered") answered += 1;
      else if (st === "not_answered") notAnswered += 1;
      else if (st === "marked" || st === "answered_marked") marked += 1;
      else notVisited += 1;
    }

    return {
      answered,
      notAnswered,
      marked,
      notVisited,
      totalAnswered: publicQuestions.filter(
        (q) => answers[q.id] !== undefined && answers[q.id] !== null
      ).length,
    };
  }, [publicQuestions, getQuestionStatus, answers]);

  const handleRetry = () => {
    clearActiveExamAttempt(studentUid, testPaper.id);
    const fresh = createFreshExamAttempt({
      studentId: studentUid,
      testPaperId: testPaper.id,
      durationSeconds: totalSeconds,
      firstQuestionId: publicQuestions[0]?.id,
    });
    autoSubmitLockRef.current = false;
    activeGraceRef.current = null;
    cheatingAttemptsRef.current = 0;
    violationsRef.current = [];
    lastViolationAtRef.current = 0;

    setAttemptSessionId(fresh.attemptSessionId);
    setStartedAtMs(fresh.startedAtMs);
    setAnswers({});
    setMarkedForReview({});
    setVisited(publicQuestions[0] ? { [publicQuestions[0].id]: true } : {});
    setCurrentIdx(0);
    setSecondsLeft(totalSeconds);
    setCheatingAttempts(0);
    setViolations([]);
    setActiveGraceDeadlineMs(null);
    setActiveViolationReason(null);
    setActiveViolationLabel(null);
    setExamLocked(false);
    setPendingSync(false);
    setSecurityArmed(false);
    setSubmittedResult(null);
    setReviewFilter("all");
    void requestFullscreenSafe();
  };

  // POST-SUBMISSION RESULT & SOLUTIONS FULL-SCREEN VIEW
  if (submittedResult) {
    const filteredEvaluations = submittedResult.evaluations.filter((ev) => {
      if (reviewFilter === "correct") return ev.isCorrect;
      if (reviewFilter === "incorrect") return !ev.isUnanswered && !ev.isCorrect;
      if (reviewFilter === "unanswered") return ev.isUnanswered;
      return true;
    });

    return (
      <div className="min-h-screen bg-[#F4F7FB] flex flex-col">
        {/* Top Result Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/test-papers"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1C39] hover:text-[#0D5EF4] bg-[#F3F6FA] px-3.5 py-2 rounded-full shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Test Papers</span>
            </Link>
            <h1 className="text-sm sm:text-base font-bold text-[#0B1C39] truncate">
              Result: {submittedResult.testTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#EFF7FF] hover:bg-blue-100 text-[#0D5EF4] text-xs font-bold px-4 py-2 rounded-full"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs font-bold px-4 py-2 rounded-full"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reattempt</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* Summary Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                {submittedResult.status === "Cheating Detected" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>CHEATING DETECTED — AUTO-SUBMITTED</span>
                  </span>
                ) : (
                  <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                    Test Submitted &amp; Evaluated
                  </span>
                )}
                <h2 className="mt-2 text-2xl font-bold text-[#0B1C39]">
                  {submittedResult.testTitle}
                </h2>
                {submittedResult.status === "Cheating Detected" && (
                  <p className="mt-1.5 text-xs sm:text-sm font-semibold text-rose-700">
                    Cheating Attempts: {submittedResult.cheatingAttempts ?? 3}/
                    {MAX_CHEATING_ATTEMPTS}
                    {submittedResult.finalViolationReason
                      ? ` • Final Reason: ${submittedResult.finalViolationReason}`
                      : ""}
                  </p>
                )}
              </div>
              <a
                href={buildStudentPortalUrl("/student/results")}
                className="text-xs sm:text-sm font-bold text-[#0D5EF4] hover:underline"
              >
                View All Attempts in Student Results →
              </a>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              <div className="rounded-2xl bg-[#EFF7FF] p-4 text-center">
                <Award className="w-5 h-5 text-[#0D5EF4] mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-[#0B1C39]">
                  {submittedResult.score} / {submittedResult.maxMarks}
                </div>
                <div className="text-xs font-semibold text-[#5C6B7F]">
                  Score
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-emerald-800">
                  {submittedResult.correctCount}
                </div>
                <div className="text-xs font-semibold text-emerald-700">
                  Correct
                </div>
              </div>
              <div className="rounded-2xl bg-rose-50 p-4 text-center">
                <XCircle className="w-5 h-5 text-rose-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-rose-800">
                  {submittedResult.incorrectCount}
                </div>
                <div className="text-xs font-semibold text-rose-700">
                  Incorrect
                </div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-4 text-center">
                <AlertTriangle className="w-5 h-5 text-slate-500 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-[#0B1C39]">
                  {submittedResult.unansweredCount}
                </div>
                <div className="text-xs font-semibold text-[#5C6B7F]">
                  Unanswered
                </div>
              </div>
              <div className="rounded-2xl bg-indigo-50 p-4 text-center">
                <div className="text-2xl font-extrabold text-indigo-800 mt-1">
                  {submittedResult.accuracyPercentage}%
                </div>
                <div className="text-xs font-semibold text-indigo-700 mt-1">
                  Accuracy
                </div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4 text-center">
                <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                <div className="text-2xl font-extrabold text-amber-900">
                  {formatClock(submittedResult.timeTakenSeconds)}
                </div>
                <div className="text-xs font-semibold text-amber-800">
                  Time Taken
                </div>
              </div>
            </div>
          </div>

          {/* Question-wise Solutions */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-[#0B1C39]">
                Answer Key &amp; Solutions ({filteredEvaluations.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "correct", label: "Correct" },
                    { id: "incorrect", label: "Incorrect" },
                    { id: "unanswered", label: "Unanswered" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReviewFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      reviewFilter === f.id
                        ? "bg-[#0D5EF4] text-white"
                        : "bg-[#F3F6FA] text-[#5C6B7F] hover:text-[#0B1C39]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredEvaluations.map((ev, index) => (
                <div
                  key={ev.questionId}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-[#FAFCFF]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0D5EF4]">
                      Question {index + 1} • {ev.subject}
                    </span>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        ev.isUnanswered
                          ? "bg-slate-200 text-slate-700"
                          : ev.isCorrect
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {ev.isUnanswered
                        ? "Unanswered (0)"
                        : ev.isCorrect
                          ? `Correct (+${ev.marksAwarded})`
                          : `Incorrect (${ev.marksAwarded})`}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-[#0B1C39]">
                    <MathText text={ev.questionText} />
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    {ev.options.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === ev.correctIndex;
                      const isSelectedWrong =
                        ev.selectedIndex === optIdx && !ev.isCorrect;

                      return (
                        <div
                          key={optIdx}
                          className={`px-3.5 py-2.5 rounded-xl border font-medium flex items-start gap-2 ${
                            isCorrectOpt
                              ? "bg-emerald-50 border-emerald-400 text-emerald-900"
                              : isSelectedWrong
                                ? "bg-rose-50 border-rose-400 text-rose-900"
                                : "bg-white border-slate-200 text-[#5C6B7F]"
                          }`}
                        >
                          <span className="font-bold shrink-0">
                            ({String.fromCharCode(65 + optIdx)})
                          </span>
                          <span className="min-w-0 flex-1">
                            <MathText text={opt} />
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {ev.explanation && (
                    <div className="rounded-xl bg-[#EFF7FF] border border-[#CFE3FF] p-3.5 text-xs sm:text-sm text-[#0B1C39]">
                      <strong className="text-[#0D5EF4]">Solution: </strong>
                      <MathText text={ev.explanation} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!hasExamAccess) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <p className="text-base font-bold text-[#0B1C39]">
            Authentication and enrollment verification are required to access this test.
          </p>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs font-bold px-5 py-2.5 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Test Papers</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-md w-full shadow-sm space-y-4">
          <p className="text-base font-bold text-[#0B1C39]">
            No questions are attached to this test paper yet.
          </p>
          <Link
            href="/test-papers"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] text-white text-xs font-bold px-5 py-2.5 rounded-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Test Papers</span>
          </Link>
        </div>
      </div>
    );
  }

  // FULL-SCREEN DISTRACTION-FREE CBT EXAM INTERFACE
  const paletteSidebarContent = (
    <>
      <div className="p-4 border-b border-slate-100 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0B1C39]">
            Question Palette
          </h3>
          <button
            type="button"
            onClick={() => setMobilePaletteOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
          <div className="rounded-xl bg-emerald-50 text-emerald-800 px-3 py-2 flex justify-between">
            <span>Answered</span>
            <span>{summaryCounts.answered}</span>
          </div>
          <div className="rounded-xl bg-rose-50 text-rose-700 px-3 py-2 flex justify-between">
            <span>Not Answered</span>
            <span>{summaryCounts.notAnswered}</span>
          </div>
          <div className="rounded-xl bg-purple-50 text-purple-800 px-3 py-2 flex justify-between">
            <span>Marked</span>
            <span>{summaryCounts.marked}</span>
          </div>
          <div className="rounded-xl bg-slate-100 text-slate-700 px-3 py-2 flex justify-between">
            <span>Not Visited</span>
            <span>{summaryCounts.notVisited}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto clean-scrollbar p-4">
        <div className="grid grid-cols-5 gap-2.5">
          {publicQuestions.map((q, idx) => {
            const status = getQuestionStatus(q.id);
            const isCurrent = idx === currentIdx;
            const statusStyles: Record<QuestionPaletteStatus, string> = {
              not_visited: "bg-slate-100 text-slate-600 border-slate-200",
              not_answered: "bg-rose-50 text-rose-700 border-rose-300",
              answered: "bg-emerald-500 text-white border-emerald-600",
              marked: "bg-purple-600 text-white border-purple-700",
              answered_marked:
                "bg-purple-600 text-white border-emerald-400 ring-2 ring-emerald-400",
            };

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToQuestion(idx)}
                className={`relative h-10 rounded-xl border text-xs font-bold flex items-center justify-center transition-all ${
                  statusStyles[status]
                } ${isCurrent ? "ring-2 ring-[#0D5EF4] ring-offset-2" : ""}`}
              >
                {idx + 1}
                {status === "answered_marked" && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border border-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 bg-[#FAFCFF] shrink-0 grid grid-cols-2 gap-2 text-[11px] text-[#5C6B7F]">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-500 shrink-0" />
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-rose-50 border border-rose-300 shrink-0" />
          <span>Not Answered</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-purple-600 shrink-0" />
          <span>Marked</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-300 shrink-0" />
          <span>Not Visited</span>
        </div>
      </div>
    </>
  );

  const watermarkText = `${currentUser?.fullName || "Student"} • ${currentUser?.email || studentUid} • ${testPaper.id} • ${attemptSessionId}`;

  return (
    <div
      className="fixed inset-0 z-50 h-screen w-screen flex flex-col bg-[#F4F7FB] overflow-hidden select-none"
      onCopy={(e) => {
        e.preventDefault();
        setSecurityBannerNotice("Copying question text is disabled during the exam.");
      }}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
      onContextMenu={(e) => {
        e.preventDefault();
        setSecurityBannerNotice("Right-click context menu is disabled during the exam.");
      }}
      onKeyDown={(e) => {
        if (
          e.key === "PrintScreen" ||
          ((e.ctrlKey || e.metaKey) &&
            (e.key.toLowerCase() === "p" || e.key.toLowerCase() === "s"))
        ) {
          e.preventDefault();
          setSecurityBannerNotice(
            "Printing and screenshot shortcuts are restricted inside the exam window."
          );
        }
      }}
    >
      {/* Dynamic Student Identity Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden opacity-[0.045] flex flex-wrap items-center justify-center gap-16 -rotate-12"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="text-xs sm:text-sm font-extrabold text-[#0B1C39] whitespace-nowrap"
          >
            {watermarkText}
          </span>
        ))}
      </div>

      {/* Top Fullscreen Exam Bar */}
      <header className="relative z-20 min-h-16 shrink-0 bg-[#041F2F] text-white px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9 h-9 rounded-lg bg-white overflow-hidden shrink-0 hidden sm:block">
            <Image
              src="/DEC-logo.png"
              alt="DualEdge Careers"
              fill
              sizes="36px"
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#60A5FA] truncate">
              {testPaper.examCategory}
            </div>
            <h1 className="text-sm sm:text-base font-bold truncate">
              {testPaper.title}
            </h1>
          </div>
        </div>

        {/* Subject Quick Jump Tabs (Desktop) */}
        {subjects.length > 1 && (
          <div className="hidden xl:flex items-center gap-1.5 bg-white/10 p-1 rounded-full">
            {subjects.map((sub) => {
              const active = currentQuestion.subject === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => jumpToSubject(sub)}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? "bg-[#0D5EF4] text-white"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Security Status + Cheating Attempts + Timer + Fullscreen + Palette + Submit */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 shrink-0">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold ${
              isFullscreen || !fullscreenSupported
                ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                : "bg-rose-500/25 text-rose-100 border border-rose-400/40"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {isFullscreen
                ? "Fullscreen Active"
                : !fullscreenSupported
                  ? "Security Active"
                  : "Fullscreen Required"}
            </span>
          </span>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold border ${
              cheatingAttempts === 0
                ? "bg-white/10 text-slate-100 border-white/20"
                : cheatingAttempts === 1
                  ? "bg-amber-500 text-[#0B1C39] border-amber-300"
                  : "bg-rose-600 text-white border-rose-300"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              Cheating Attempts: {cheatingAttempts}/{MAX_CHEATING_ATTEMPTS}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs sm:text-sm font-bold tabular-nums ${
              secondsLeft <= 120
                ? "bg-rose-500 text-white animate-pulse"
                : secondsLeft <= 300
                  ? "bg-amber-500 text-[#0B1C39]"
                  : "bg-white/15 text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatClock(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            className="hidden sm:inline-flex items-center justify-center p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobilePaletteOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-full"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>
              {currentIdx + 1}/{publicQuestions.length}
            </span>
          </button>

          <button
            type="button"
            disabled={submitting || examLocked}
            onClick={() => setShowSubmitConfirm(true)}
            className="bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full shadow transition-colors"
          >
            {submitting ? "Submitting..." : "Submit Test"}
          </button>
        </div>
      </header>

      {securityBannerNotice && (
        <div className="relative z-20 bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 flex items-center justify-center gap-2">
          <span>{securityBannerNotice}</span>
          <button
            type="button"
            onClick={() => setSecurityBannerNotice("")}
            className="underline font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Pane Split Exam Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left/Center Question Pane */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Question Sub-header */}
          <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#0D5EF4] text-white text-xs font-bold px-3 py-1 rounded-full">
                Question {currentIdx + 1} of {publicQuestions.length}
              </span>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EFF7FF] text-[#0D5EF4]">
                {currentQuestion.subject} • {currentQuestion.topic}
              </span>
            </div>
            <span className="text-xs font-bold text-[#5C6B7F]">
              Marking: +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
            </span>
          </div>

          {/* Independently Scrollable Question & Options Canvas */}
          <div className="flex-1 overflow-y-auto clean-scrollbar p-5 sm:p-8">
            <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-4">
                <p className="text-base sm:text-lg font-semibold text-[#0B1C39] leading-relaxed">
                  <MathText text={currentQuestion.questionText} />
                </p>
                {currentQuestion.questionImage && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden max-w-md bg-slate-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentQuestion.questionImage}
                      alt="Question diagram"
                      className="max-h-60 w-auto mx-auto rounded"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((opt, idx) => {
                  const selected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectOption(idx)}
                      className={`w-full text-left flex items-start sm:items-center gap-3.5 rounded-xl border px-4 py-3.5 text-sm sm:text-base font-medium transition-all ${
                        selected
                          ? "bg-[#EFF7FF] border-[#0D5EF4] text-[#0B1C39] ring-2 ring-[#0D5EF4]/15"
                          : "bg-[#FAFCFF] border-slate-200 text-[#0B1C39] hover:border-slate-300"
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          selected
                            ? "bg-[#0D5EF4] text-white"
                            : "bg-white border border-slate-300 text-[#5C6B7F]"
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <MathText text={opt} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pinned Bottom Action Bar */}
          <div className="shrink-0 bg-white border-t border-slate-200 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => goToQuestion(currentIdx - 1)}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 disabled:opacity-45 text-xs font-bold text-[#0B1C39] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={clearResponse}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#5C6B7F] transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={handleMarkForReview}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold transition-colors ${
                  markedForReview[currentQuestion.id]
                    ? "bg-purple-600 text-white"
                    : "bg-purple-50 hover:bg-purple-100 text-purple-700"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {markedForReview[currentQuestion.id]
                    ? "Marked"
                    : "Mark for Review"}
                </span>
              </button>
            </div>

            {currentIdx < publicQuestions.length - 1 ? (
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="inline-flex items-center gap-1.5 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
              >
                <span>Save &amp; Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-full transition-colors"
              >
                <Flag className="w-4 h-4" />
                <span>Review &amp; Submit</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Desktop Question Palette Sidebar (Independent Scroll Pane) */}
        <aside className="hidden lg:flex w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex-col h-full overflow-hidden">
          {paletteSidebarContent}
        </aside>
      </div>

      {/* Mobile Palette Slide-Over Drawer */}
      {mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/60 lg:hidden flex justify-end"
          onClick={() => setMobilePaletteOpen(false)}
        >
          <aside
            className="w-80 max-w-full h-full bg-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {paletteSidebarContent}
          </aside>
        </div>
      )}

      {/* Initial Fullscreen Activation Overlay if browser blocked auto-fullscreen */}
      {!securityArmed && fullscreenSupported && !activeGraceDeadlineMs && !submittedResult && (
        <div className="fixed inset-0 z-50 bg-[#041F2F]/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mx-auto">
              <Maximize2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-[#0B1C39]">
              Fullscreen Mode Required to Start Exam
            </h2>
            <p className="text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
              Your exam timer will start as soon as you enter fullscreen mode.
              Current violations: <strong>{cheatingAttempts}/{MAX_CHEATING_ATTEMPTS}</strong>.
            </p>
            <button
              type="button"
              onClick={() => void requestFullscreenSafe()}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3.5 rounded-full transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Enter Fullscreen &amp; Start Timer</span>
            </button>
          </div>
        </div>
      )}

      {/* 10-Second Violation Grace Warning Overlay (1st & 2nd violations) */}
      {activeGraceDeadlineMs !== null && !submittedResult && (
        <div className="fixed inset-0 z-50 bg-rose-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-rose-500 max-w-lg w-full p-7 sm:p-8 shadow-2xl space-y-5 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" />
              <span>Cheating Attempts: {cheatingAttempts}/{MAX_CHEATING_ATTEMPTS}</span>
            </div>

            <h2 className="text-2xl font-extrabold text-rose-700 tracking-tight">
              CHEATING ATTEMPT DETECTED
            </h2>

            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Detected Reason
              </div>
              <p className="text-sm sm:text-base font-bold text-[#0B1C39]">
                {activeViolationLabel ||
                  (activeViolationReason
                    ? getViolationReasonLabel(activeViolationReason)
                    : "Security violation detected")}
              </p>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-rose-600 text-white flex items-center justify-center text-3xl font-extrabold tabular-nums shadow-lg shadow-rose-500/30">
                {graceSecondsLeft}s
              </div>
              <p className="mt-3 text-xs sm:text-sm text-[#5C6B7F] leading-relaxed">
                Return to the active exam window and restore fullscreen within{" "}
                <strong className="text-[#0B1C39]">{graceSecondsLeft} seconds</strong>,
                or your test will be submitted automatically as{" "}
                <strong>Cheating Detected</strong>.
              </p>
              {cheatingAttempts === 2 && (
                <p className="mt-2 text-xs font-bold text-rose-700">
                  Final Warning: A 3rd violation will immediately submit your test with no grace period.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void requestFullscreenSafe()}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-6 py-3.5 rounded-full shadow-md transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Restore Fullscreen &amp; Resume Test</span>
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#05283B]/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowSubmitConfirm(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0B1C39]">
                Submit Mock Test?
              </h3>
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <div className="rounded-xl bg-emerald-50 text-emerald-800 p-3">
                <div className="text-lg font-extrabold">
                  {summaryCounts.totalAnswered}
                </div>
                <div>Answered</div>
              </div>
              <div className="rounded-xl bg-rose-50 text-rose-700 p-3">
                <div className="text-lg font-extrabold">
                  {publicQuestions.length - summaryCounts.totalAnswered}
                </div>
                <div>Unanswered</div>
              </div>
              <div className="rounded-xl bg-purple-50 text-purple-800 p-3">
                <div className="text-lg font-extrabold">
                  {summaryCounts.marked}
                </div>
                <div>Marked for Review</div>
              </div>
              <div className="rounded-xl bg-[#EFF7FF] text-[#0D5EF4] p-3">
                <div className="text-lg font-extrabold">
                  {formatClock(secondsLeft)}
                </div>
                <div>Time Remaining</div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#5C6B7F]">
              Once submitted, your answers will be evaluated and detailed
              solutions will be unlocked immediately.
            </p>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#0B1C39]"
              >
                Resume Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinalSubmit()}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? "Submitting..." : "Confirm Submit"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
