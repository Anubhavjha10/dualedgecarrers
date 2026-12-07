import React from "react";
import { AlertCircle, Layers, PhoneCall, Users } from "lucide-react";
import { BROCHURE_STATS } from "@/lib/site-data";
import SectionHeading from "./SectionHeading";
import ScrollReveal from "@/components/motion/ScrollReveal";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/StaggerContainer";
import AnimatedCounter from "@/components/motion/AnimatedCounter";

const iconMap = {
  users: Users,
  alert: AlertCircle,
  layers: Layers,
  phone: PhoneCall,
};

interface StatCardGridProps {
  eyebrow?: string;
  title?: string;
  highlight?: string;
}

export default function StatCardGrid({
  eyebrow = "Brochure Insights",
  title = "DualEdge Careers Snapshot",
  highlight = "Snapshot",
}: StatCardGridProps) {
  return (
    <section className="py-16 md:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          highlight={highlight}
          withSideLines
        />

        <StaggerContainer className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {BROCHURE_STATS.map((stat) => {
            const Icon = iconMap[stat.iconKey];
            return (
              <StaggerItem
                key={stat.label}
                className="relative stat-dashed-card rounded-xl bg-white px-6 pt-10 pb-7 text-center"
              >
                {/* Overlapping soft-blue circular icon badge matching Home.jpeg / about.jpeg */}
                <div className="absolute -top-5 left-5 w-12 h-12 rounded-full bg-[#E8F3FF] border-4 border-white shadow-sm flex items-center justify-center text-[#0D5EF4]">
                  <Icon className="w-5 h-5" />
                </div>

                <div className="text-3xl sm:text-[34px] font-extrabold text-[#0B1C39] tracking-tight">
                  <AnimatedCounter value={stat.value} />
                </div>
                <div className="mt-1.5 text-sm font-bold text-[#0D5EF4]">
                  {stat.label}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5C6B7F]">
                  {stat.detail}
                </p>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        <ScrollReveal variant="fade" delay={0.2}>
          <p className="mt-7 text-center text-xs text-[#5C6B7F] max-w-3xl mx-auto">
            Note: The aspirant pool and opportunity-gap percentages above represent DualEdge Careers brochure estimates and service overview figures, presented as guidance context rather than independently verified guarantees.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
