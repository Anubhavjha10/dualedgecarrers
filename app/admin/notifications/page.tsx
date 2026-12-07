"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Send } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import EmptyState from "@/components/ui/EmptyState";
import { usePlatform } from "@/lib/context/PlatformContext";
import type { PlatformNotification } from "@/lib/types/platform";

export default function AdminNotificationsPage() {
  const { notifications, students, sendNotificationToBackend } = usePlatform();
  const [targetUserId, setTargetUserId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<PlatformNotification["category"]>("Exam Alert");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!targetUserId && students.length > 0) {
      setTargetUserId(students[0].id);
    }
  }, [students, targetUserId]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    if (!targetUserId) {
      setError("Please select a registered student recipient.");
      return;
    }

    setError("");
    setFeedback("");
    setSending(true);
    try {
      await sendNotificationToBackend({
        userId: targetUserId,
        title: title.trim(),
        category,
        message: message.trim(),
      });
      setTitle("");
      setMessage("");
      setFeedback("Notification sent and saved to database.");
      setTimeout(() => setFeedback(""), 3500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send notification."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell
      title="Notifications & Alerts"
      subtitle="Send entrance exam alerts, counseling reminders, and admission updates directly to students."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleBroadcast}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#0B1C39]">
            Send Student Notification
          </h2>

          {feedback && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div>
            <label className="block text-xs font-bold text-[#5C6B7F] mb-1">
              Recipient Student *
            </label>
            <select
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full rounded-xl bg-[#F3F6FA] border border-slate-200 px-3.5 py-2.5 text-sm"
            >
              {students.length === 0 ? (
                <option value="">No registered students found</option>
              ) : (
                students.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.fullName} ({stu.email})
                  </option>
                ))
              )}
            </select>
          </div>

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
            disabled={sending || students.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0D5EF4] hover:bg-[#0A4BD0] disabled:opacity-60 text-white text-sm font-bold py-3 rounded-full"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? "Sending..." : "Send Notification"}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1C39]">
            Sent Alerts ({notifications.length})
          </h2>
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <EmptyState
                compact
                icon={Bell}
                title="No alerts sent yet"
                description="Select a registered student and use the form on the left to send an alert."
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
