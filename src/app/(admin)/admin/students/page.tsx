import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { StudentsManager } from "./students-manager";

export const metadata: Metadata = {
  title: "Manage Students",
};

export default async function AdminStudentsPage() {
  const { supabase } = await requireAdmin();
  const { data: students } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return <StudentsManager students={students ?? []} />;
}
