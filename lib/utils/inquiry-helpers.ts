import type { ApplicationStatus, Inquiry } from "@/lib/types/platform";

export const INQUIRY_STATUS_OPTIONS: ApplicationStatus[] = [
  "Submitted",
  "Under Review",
  "Counselor Assigned",
  "Documents Required",
  "Counseling In Progress",
  "Admission Guidance Completed",
  "Closed",
];

export const VERTICAL_BADGE: Record<Inquiry["applicationType"], string> = {
  Engineering: "bg-blue-50 text-[#0D5EF4] border border-blue-100",
  Medical: "bg-teal-50 text-teal-700 border border-teal-100",
  Technical: "bg-indigo-50 text-indigo-700 border border-indigo-100",
  General: "bg-slate-100 text-slate-700 border border-slate-200",
};

export const STATUS_BADGE: Record<ApplicationStatus, string> = {
  Submitted: "bg-[#EFF7FF] text-[#0D5EF4]",
  "Under Review": "bg-amber-50 text-amber-800",
  "Counselor Assigned": "bg-indigo-50 text-indigo-700",
  "Documents Required": "bg-orange-50 text-orange-800",
  "Counseling In Progress": "bg-cyan-50 text-cyan-800",
  "Admission Guidance Completed": "bg-emerald-50 text-emerald-700",
  Closed: "bg-slate-100 text-slate-600",
};

export function formatShortInquiryId(id: string): string {
  if (id.includes("-") && id.length > 16) {
    return `#${id.slice(0, 8).toUpperCase()}`;
  }
  return id;
}

export function parseInquiryCourses(selectedCourse: string): string[] {
  return selectedCourse
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseStructuredInquiryMessage(
  raw: string
): Array<{ label: string; value: string }> | null {
  if (!raw.includes("|")) return null;
  const parts = raw
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);

  const pairs: Array<{ label: string; value: string }> = [];
  for (const part of parts) {
    const colonIdx = part.indexOf(":");
    if (colonIdx <= 0) return null;
    const label = part.slice(0, colonIdx).trim();
    const value = part
      .slice(colonIdx + 1)
      .trim()
      .replace(/%{2,}/g, "%");
    if (label && value) {
      pairs.push({ label, value });
    }
  }
  return pairs.length >= 2 ? pairs : null;
}
