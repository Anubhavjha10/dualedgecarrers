import React from "react";
import ScrollReveal from "@/components/motion/ScrollReveal";

export interface DistributionSegment {
  label: string;
  percentage: number;
  color: string;
}

interface DistributionChartProps {
  title: string;
  eyebrow: string;
  segments: DistributionSegment[];
  disclaimer: string;
  centerLabel?: string;
}

export default function DistributionChart({
  title,
  eyebrow,
  segments,
  disclaimer,
  centerLabel = "100%",
}: DistributionChartProps) {
  // Build SVG donut chart stroke-dasharray segments
  const radius = 66;
  const circumference = 2 * Math.PI * radius;

  const computedSegments = segments.reduce<
    Array<DistributionSegment & { dashArray: string; dashOffset: number }>
  >((acc, seg) => {
    const previousTotal = acc.reduce((sum, item) => sum + item.percentage, 0);
    const segmentLength = (seg.percentage / 100) * circumference;
    const dashOffset = -(previousTotal / 100) * circumference;
    return [
      ...acc,
      {
        ...seg,
        dashArray: `${segmentLength} ${circumference - segmentLength}`,
        dashOffset,
      },
    ];
  }, []);

  return (
    <ScrollReveal variant="scale" duration={0.75}>
      <div className="theme-card rounded-2xl p-6 sm:p-8 lg:p-10">
      <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
        {/* Left: SVG Donut Chart */}
        <div className="relative w-48 h-48 sm:w-52 sm:h-52 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={title}
          >
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="transparent"
              stroke="#EFF4FA"
              strokeWidth="22"
            />
            {computedSegments.map((seg) => (
              <circle
                key={seg.label}
                cx="90"
                cy="90"
                r={radius}
                fill="transparent"
                stroke={seg.color}
                strokeWidth="22"
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-2xl font-extrabold text-[#0B1C39]">
              {centerLabel}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6B7F]">
              Indicative Mix
            </span>
          </div>
        </div>

        {/* Right: Heading, Progress Bars & Legend */}
        <div className="flex-1 w-full">
          <p className="text-xs sm:text-sm font-semibold text-[#0D5EF4] uppercase tracking-wider">
            {eyebrow}
          </p>
          <h3 className="mt-1 text-2xl font-bold text-[#0B1C39]">{title}</h3>

          <div className="mt-6 space-y-4">
            {segments.map((seg) => (
              <div key={seg.label}>
                <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
                  <div className="flex items-center gap-2.5 text-[#0B1C39]">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}</span>
                  </div>
                  <span className="text-[#0B1C39] font-bold">
                    {seg.percentage}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#EFF4FA] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${seg.percentage}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#5C6B7F] bg-[#F8FAFC] border border-slate-200/80 rounded-lg px-3.5 py-2.5">
            {disclaimer}
          </p>
        </div>
      </div>
      </div>
    </ScrollReveal>
  );
}
