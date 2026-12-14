import React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: EmptyStateAction;
  compact?: boolean;
  className?: string;
}

/**
 * Consistent empty-state fallback card for Public, Student, and Admin views
 * when no records are available yet.
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 text-center flex flex-col items-center justify-center ${
        compact ? "p-7" : "p-10 sm:p-12"
      } ${className}`}
    >
      <div
        className={`rounded-2xl bg-[#EFF7FF] text-[#0D5EF4] flex items-center justify-center mb-3.5 ${
          compact ? "w-11 h-11" : "w-13 h-13"
        }`}
      >
        <Icon className={compact ? "w-5 h-5" : "w-6 h-6"} />
      </div>
      <h3
        className={`font-bold text-[#0B1C39] ${
          compact ? "text-sm sm:text-base" : "text-base sm:text-lg"
        }`}
      >
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 text-xs sm:text-sm text-[#5C6B7F] max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5">
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
            >
              {action.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full transition-colors"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
