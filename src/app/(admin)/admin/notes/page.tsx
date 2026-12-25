import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { NotesManager } from "./notes-manager";

export const metadata: Metadata = {
  title: "Manage Notes",
};

export default async function AdminNotesPage() {
  const { supabase } = await requireAdmin();
  const { data: notes } = await supabase
    .from("notes")
    .select("*")
    .order("created_at", { ascending: false });

  return <NotesManager notes={notes ?? []} />;
}
