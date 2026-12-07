"use client";

import React, { useState } from "react";
import { CheckCircle2, Globe, Save } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function AdminWebsiteContentPage() {
  const {
    websiteContent,
    updateWebsiteContent,
    courses,
    testPapers,
    packages,
  } = usePlatform();

  const [announcementBanner, setAnnouncementBanner] = useState(
    websiteContent.announcementBanner
  );
  const [showAnnouncement, setShowAnnouncement] = useState(
    websiteContent.showAnnouncement
  );
  const [promoTitle, setPromoTitle] = useState(websiteContent.promoTitle);
  const [promoSubtitle, setPromoSubtitle] = useState(
    websiteContent.promoSubtitle
  );
  const [featuredCourseIds, setFeaturedCourseIds] = useState<string[]>(
    websiteContent.featuredCourseIds
  );
  const [featuredTestIds, setFeaturedTestIds] = useState<string[]>(
    websiteContent.featuredTestIds
  );
  const [featuredPackageIds, setFeaturedPackageIds] = useState<string[]>(
    websiteContent.featuredPackageIds
  );
  const [saved, setSaved] = useState(false);

  const toggleId = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateWebsiteContent({
      announcementBanner,
      showAnnouncement,
      promoTitle,
      promoSubtitle,
      featuredCourseIds,
      featuredTestIds,
      featuredPackageIds,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AdminShell
      title="Website Content Management"
      subtitle="Manage homepage featured courses, featured test papers, packages, and announcement banners."
    >
      <form onSubmit={handleSave} className="space-y-6">
        {saved && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="w-5 h-5" />
            <span>Homepage content configuration updated for this session.</span>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39] flex items-center gap-2 pb-3 border-b border-slate-100">
            <Globe className="w-4 h-4 text-[#0D5EF4]" />
            <span>Promotional Banner &amp; Announcements</span>
          </h2>

          <label className="inline-flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={showAnnouncement}
              onChange={(e) => setShowAnnouncement(e.target.checked)}
              className="w-4 h-4 accent-[#0D5EF4]"
            />
            <span>Display Homepage Announcement Bar</span>
          </label>

          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Announcement Text
            </label>
            <input
              type="text"
              value={announcementBanner}
              onChange={(e) => setAnnouncementBanner(e.target.value)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Promo Heading
              </label>
              <input
                type="text"
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
                Promo Supporting Message
              </label>
              <input
                type="text"
                value={promoSubtitle}
                onChange={(e) => setPromoSubtitle(e.target.value)}
                className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-4 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Featured Courses */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#0B1C39] pb-2 border-b border-slate-100">
              Featured Homepage Courses
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {courses.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] py-2">
                  No courses created yet.
                </p>
              ) : (
                courses.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-start gap-2.5 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={featuredCourseIds.includes(c.id)}
                      onChange={() =>
                        toggleId(featuredCourseIds, setFeaturedCourseIds, c.id)
                      }
                      className="mt-0.5 accent-[#0D5EF4]"
                    />
                    <span className="font-semibold text-[#0B1C39]">
                      {c.title}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Featured Test Papers */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#0B1C39] pb-2 border-b border-slate-100">
              Featured Homepage Test Papers
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {testPapers.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] py-2">
                  No test papers created yet.
                </p>
              ) : (
                testPapers.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-start gap-2.5 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={featuredTestIds.includes(t.id)}
                      onChange={() =>
                        toggleId(featuredTestIds, setFeaturedTestIds, t.id)
                      }
                      className="mt-0.5 accent-[#0D5EF4]"
                    />
                    <span className="font-semibold text-[#0B1C39]">
                      {t.title}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Featured Packages */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-[#0B1C39] pb-2 border-b border-slate-100">
              Featured Packages
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {packages.length === 0 ? (
                <p className="text-xs text-[#5C6B7F] py-2">
                  No packages created yet.
                </p>
              ) : (
                packages.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-start gap-2.5 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={featuredPackageIds.includes(p.id)}
                      onChange={() =>
                        toggleId(featuredPackageIds, setFeaturedPackageIds, p.id)
                      }
                      className="mt-0.5 accent-[#0D5EF4]"
                    />
                    <span className="font-semibold text-[#0B1C39]">
                      {p.title}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] text-white text-sm font-bold px-7 py-3 rounded-full shadow"
          >
            <Save className="w-4 h-4" />
            <span>Publish Homepage Changes</span>
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
