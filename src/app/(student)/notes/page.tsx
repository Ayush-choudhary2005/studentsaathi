import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { NotesBrowser } from "./notes-browser";

export const metadata: Metadata = {
  title: "Study Notes",
};

export default async function StudentNotesPage() {
  const { supabase, profile } = await requireUser();

  const { data: notes } = await supabase
    .from("notes")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  return (
    <NotesBrowser
      notes={notes ?? []}
      initialLang={profile.preferred_language}
    />
  );
}
