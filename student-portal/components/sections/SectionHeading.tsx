import React from "react";
import ScrollReveal from "@/components/motion/ScrollReveal";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  highlight?: string;
  description?: string;
  align?: "center" | "left";
  light?: boolean;
  withSideLines?: boolean;
}

export default function SectionHeading({
  eyebrow,
  title,
  highlight,
  description,
  align = "center",
  light = false,
  withSideLines = false,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  const renderTitle = () => {
    if (!highlight || !title.includes(highlight)) {
      return title;
    }
    const parts = title.split(highlight);
    return (
      <>
        {parts[0]}
        <span className="text-[#0D5EF4]">{highlight}</span>
        {parts.slice(1).join(highlight)}
      </>
    );
  };

  return (
    <ScrollReveal
      variant="up"
      duration={0.68}
      className={isCentered ? "text-center max-w-3xl mx-auto" : "text-left"}
    >
      {eyebrow && (
        <p
          className={`text-sm font-semibold tracking-wide mb-2 ${
            light ? "text-[#60A5FA]" : "text-[#0D5EF4]"
          }`}
        >
          {eyebrow}
        </p>
      )}

      {withSideLines && isCentered ? (
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <span className="hidden sm:block h-[1px] w-14 bg-[#B8CCE4]" />
          <h2
            className={`text-2xl sm:text-3xl md:text-[34px] font-bold leading-tight ${
              light ? "text-white" : "text-[#0B1C39]"
            }`}
          >
            {renderTitle()}
          </h2>
          <span className="hidden sm:block h-[1px] w-14 bg-[#B8CCE4]" />
        </div>
      ) : (
        <h2
          className={`text-2xl sm:text-3xl md:text-[36px] font-bold leading-tight ${
            light ? "text-white" : "text-[#0B1C39]"
          }`}
        >
          {renderTitle()}
        </h2>
      )}

      {description && (
        <p
          className={`mt-3 text-sm sm:text-base leading-relaxed ${
            light ? "text-slate-300" : "text-[#5C6B7F]"
          }`}
        >
          {description}
        </p>
      )}
    </ScrollReveal>
  );
}
