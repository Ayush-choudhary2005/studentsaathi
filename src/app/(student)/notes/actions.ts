"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

export async function getSignedNoteUrlAction(
  noteId: string,
  lang: "en" | "hi"
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const { supabase } = await requireUser();

  if (!z.string().uuid().safeParse(noteId).success) {
    return { ok: false, error: "Invalid note ID." };
  }

  const { data: note, error } = await supabase
    .from("notes")
    .select("file_path_en, file_path_hi, is_published")
    .eq("id", noteId)
    .eq("is_published", true)
    .single();

  if (error || !note) {
    return { ok: false, error: "This note is no longer available." };
  }

  const path = lang === "hi" ? note.file_path_hi : note.file_path_en;
  if (!path) {
    return { ok: false, error: "PDF not available in this language." };
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("notes")
    .createSignedUrl(path, 600);

  if (signError || !signed?.signedUrl) {
    return {
      ok: false,
      error: friendlyErrorMessage(signError, "Could not open PDF."),
    };
  }

  return { ok: true, url: signed.signedUrl };
}
