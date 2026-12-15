import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import { PlatformProvider } from "@/lib/context/PlatformContext";
import SiteShell from "@/components/layout/SiteShell";

export const metadata: Metadata = {
  title: {
    default: "DualEdge Careers | Zero Missed Opportunities — Education Consultancy",
    template: "%s | DualEdge Careers",
  },
  description:
    "DualEdge Careers helps engineering and medical aspirants navigate entrance examinations, application deadlines, counseling procedures, college selection, and pre-college technical skill development.",
  keywords: [
    "DualEdge Careers",
    "Education Consultancy",
    "Engineering Admissions",
    "JEE Main Counseling",
    "Medical Admissions",
    "NEET-UG Counseling",
    "Pre-College Technical Certifications",
    "Admission Profiling",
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
