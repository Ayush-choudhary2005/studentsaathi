import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { NotificationsManager } from "./notifications-manager";

export const metadata: Metadata = {
  title: "Manage Notifications",
};

export default async function AdminNotificationsPage() {
  const { supabase } = await requireAdmin();

  const [notificationsRes, examsRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("exams")
      .select("id, title_en, category")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <NotificationsManager
      notifications={notificationsRes.data ?? []}
      exams={examsRes.data ?? []}
    />
  );
}
