"use client";

import React, { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

interface AnimatedCounterProps {
  value: string;
  durationMs?: number;
}

/**
 * Animates the numeric portion of a stat string (e.g. "38 Lakh+", "65%+", "3", "2")
 * from 0 up to the exact target number once when entering the viewport.
 */
export default function AnimatedCounter({
  value,
  durationMs = 850,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();

  const match = value.match(/^([^0-9]*)(\d+)(.*)$/);
  const prefix = match?.[1] ?? "";
  const targetNumber = match ? parseInt(match[2], 10) : null;
  const suffix = match?.[3] ?? "";

  const [displayNum, setDisplayNum] = useState<number>(targetNumber ?? 0);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (
      targetNumber === null ||
      prefersReducedMotion ||
      !isInView ||
      hasAnimated
    ) {
      return;
    }

    setHasAnimated(true);
    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * targetNumber);
      setDisplayNum(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayNum(targetNumber);
      }
    };

    setDisplayNum(0);
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, targetNumber, durationMs, prefersReducedMotion, hasAnimated]);

  if (targetNumber === null) {
    return <span ref={ref}>{value}</span>;
  }

  return (
    <span ref={ref}>
      {prefix}
      {displayNum}
      {suffix}
    </span>
  );
}
