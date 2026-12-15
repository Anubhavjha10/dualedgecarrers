import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import { PlatformProvider } from "@/lib/context/PlatformContext";
import SiteShell from "@/components/layout/SiteShell";
import { STUDENT_PORTAL_URL } from "@/lib/config/portal-config";

function resolveMetadataBase(): URL {
  try {
    return new URL(STUDENT_PORTAL_URL);
  } catch {
    return new URL("https://students.dualedgecareers.com");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "DualEdge Careers Student Portal | Zero Missed Opportunities",
    template: "%s | DualEdge Careers Student Portal",
  },
  description:
    "Access your DualEdge Careers Student Dashboard, admission profiling applications, enrolled courses, online mock test series, and performance reports.",
  keywords: [
    "DualEdge Careers Student Portal",
    "JEE Mock Tests",
    "NEET Mock Tests",
    "Student Admission Tracking",
    "Technical Certifications",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-white text-[#0B1C39] antialiased">
        <noscript>
          <style>{`[data-sr-reveal]{opacity:1 !important;transform:none !important;}`}</style>
        </noscript>
        <PlatformProvider>
          <SiteShell>{children}</SiteShell>
        </PlatformProvider>
      </body>
    </html>
  );
}
