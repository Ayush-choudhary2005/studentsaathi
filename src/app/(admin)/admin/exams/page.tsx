import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { ExamsManager } from "./exams-manager";

export const metadata: Metadata = {
  title: "Manage Exams",
};

export default async function AdminExamsPage() {
  const { supabase } = await requireAdmin();
  const { data: exams } = await supabase
    .from("exams")
    .select("*")
    .order("created_at", { ascending: false });

  return <ExamsManager exams={exams ?? []} />;
}
