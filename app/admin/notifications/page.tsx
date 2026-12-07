"use client";

import React, { useState } from "react";
import { Bell, Send } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { PlatformNotification } from "@/lib/types/platform";

export default function AdminNotificationsPage() {
  const { notifications, addNotification } = usePlatform();
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<PlatformNotification["category"]>("Exam Alert");
  const [message, setMessage] = useState("");

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    addNotification({ title, category, message });
    setTitle("");
    setMessage("");
  };

  return (
    <AdminShell
      title="Notifications & Alerts"
      subtitle="Publish entrance exam alerts, counseling reminders, and test updates to the Student Portal."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleBroadcast}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#0B1C39]">
            Publish Student Alert
          </h2>
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as PlatformNotification["category"])
              }
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              <option value="Exam Alert">Exam Alert</option>
              <option value="Counseling">Counseling</option>
              <option value="Test Series">Test Series</option>
              <option value="System">System</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Alert Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., JEE Main Session 2 Window Reminder"
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Message *
            </label>
            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] text-white text-sm font-bold py-3 rounded-full"
          >
            <Send className="w-4 h-4" />
            <span>Send to Student Portal</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39]">
            Published Alerts ({notifications.length})
          </h2>
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <EmptyState
                compact
                icon={Bell}
                title="No alerts published yet"
                description="Use the form on the left to send an entrance exam or counseling alert to the Student Portal."
                className="border-0"
              />
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl bg-[#FAFCFF] border border-slate-200 p-4 flex items-start gap-3"
                >
                  <Bell className="w-4 h-4 text-[#0D5EF4] shrink-0 mt-1" />
                  <div>
                    <div className="text-xs font-bold text-[#0D5EF4]">
                      {n.category} • {n.date}
                    </div>
                    <h3 className="text-sm font-bold text-[#0B1C39]">
                      {n.title}
                    </h3>
                    <p className="text-xs text-[#5C6B7F] mt-0.5">{n.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
