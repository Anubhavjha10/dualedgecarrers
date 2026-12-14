"use client";

import React from "react";
import { motion } from "framer-motion";

export type RevealVariant = "up" | "left" | "right" | "scale" | "fade";

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  /** Use true for above-the-fold hero elements so they animate on mount */
  immediate?: boolean;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function ScrollReveal({
  children,
  variant = "up",
  delay = 0,
  duration = 0.72,
  className = "",
  immediate = false,
}: ScrollRevealProps) {
  const getInitial = () => {
    switch (variant) {
      case "left":
        return { opacity: 0, x: -38, y: 0, scale: 1 };
      case "right":
        return { opacity: 0, x: 38, y: 0, scale: 1 };
      case "scale":
        return { opacity: 0, x: 0, y: 22, scale: 0.96 };
      case "fade":
        return { opacity: 0, x: 0, y: 0, scale: 1 };
      case "up":
      default:
        return { opacity: 0, x: 0, y: 40, scale: 1 };
    }
  };

  const target = { opacity: 1, x: 0, y: 0, scale: 1 };

  return (
    <motion.div
      data-sr-reveal="true"
      className={className}
      initial={getInitial()}
      {...(immediate
        ? { animate: target }
        : {
            whileInView: target,
            viewport: { once: true, amount: 0.1 },
          })}
      transition={{
        duration,
        delay,
        ease: EASE_OUT_EXPO,
      }}
    >
      {children}
    </motion.div>
  );
}
