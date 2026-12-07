"use client";

import React from "react";
import { Bell, CheckCheck } from "lucide-react";
import StudentShell from "@/components/student/StudentShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";

export default function StudentNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } =
    usePlatform();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <StudentShell
      title="Notifications"
      subtitle="Admission deadline alerts, counseling schedules, and payment updates."
    >
      <div className="space-y-4">
        {unreadCount > 0 && (
          <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 px-5 py-3 shadow-sm">
            <span className="text-xs sm:text-sm text-[#5C6B7F]">
              <strong className="text-[#0B1C39]">{unreadCount}</strong> unread
              notification{unreadCount === 1 ? "" : "s"}
            </span>
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] bg-[#EFF7FF] px-4 py-2 rounded-full hover:bg-blue-100 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark All Read</span>
            </button>
          </div>
        )}

        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            description="Admission deadline alerts, counseling schedules, and updates will appear here."
          />
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                n.isRead
                  ? "bg-white border-slate-200"
                  : "bg-[#EFF7FF] border-[#CFE3FF]"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    n.isRead
                      ? "bg-slate-100 text-slate-500"
                      : "bg-[#0D5EF4] text-white"
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="text-[#0D5EF4]">{n.category}</span>
                    <span className="text-[#5C6B7F]">• {n.date}</span>
                    {!n.isRead && (
                      <span className="bg-[#0D5EF4] text-white text-[10px] px-2 py-0.5 rounded-full">
                        New
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[#0B1C39]">
                    {n.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#5C6B7F]">{n.message}</p>
                </div>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5EF4] bg-white border border-[#CFE3FF] px-4 py-2 rounded-full shrink-0 hover:bg-blue-50"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Mark Read</span>
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </StudentShell>
  );
}
