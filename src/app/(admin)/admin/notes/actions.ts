"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

const noteSchema = z
  .object({
    id: z.string().uuid().optional(),
    category: z.enum(["ssc", "banking", "railway"]),
    subject: z.string().trim().min(1, "Subject is required.").max(100),
    title_en: z.string().trim().min(1, "English title is required.").max(200),
    title_hi: z.string().trim().min(1, "Hindi title is required.").max(200),
    file_path_en: z
      .string()
      .trim()
      .nullable()
      .transform((v) => (v ? v : null)),
    file_path_hi: z
      .string()
      .trim()
      .nullable()
      .transform((v) => (v ? v : null)),
    is_published: z.boolean().default(false),
    newly_uploaded_paths: z.array(z.string()).default([]),
    replaced_paths: z.array(z.string()).default([]),
  })
  .refine((data) => data.file_path_en !== null || data.file_path_hi !== null, {
    message: "Upload at least one PDF (English or Hindi).",
  });

export type ActionResult = { ok: boolean; error?: string };

export async function saveNoteAction(
  input: z.input<typeof noteSchema>
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = noteSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the note details.",
    };
  }

  const {
    id,
    newly_uploaded_paths,
    replaced_paths,
    ...payload
  } = parsed.data;

  const { error } = id
    ? await supabase.from("notes").update(payload).eq("id", id)
    : await supabase.from("notes").insert(payload);

  if (error) {
    if (newly_uploaded_paths.length > 0) {
      await supabase.storage.from("notes").remove(newly_uploaded_paths);
    }
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not save note."),
    };
  }

  if (replaced_paths.length > 0) {
    await supabase.storage.from("notes").remove(replaced_paths);
  }

  revalidatePath("/admin/notes");
  revalidatePath("/admin");
  revalidatePath("/notes");
  return { ok: true };
}

export async function toggleNotePublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid note ID." };
  }

  const { error } = await supabase
    .from("notes")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not update publish status."),
    };
  }

  revalidatePath("/admin/notes");
  revalidatePath("/admin");
  revalidatePath("/notes");
  return { ok: true };
}

export async function deleteNoteAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid note ID." };
  }

  const { data: note, error: fetchError } = await supabase
    .from("notes")
    .select("file_path_en, file_path_hi")
    .eq("id", id)
    .single();

  if (fetchError) {
    return {
      ok: false,
      error: friendlyErrorMessage(fetchError, "Note not found."),
    };
  }

  const { error } = await supabase.from("notes").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not delete note."),
    };
  }

  const filesToDelete = [note.file_path_en, note.file_path_hi].filter(
    (p): p is string => Boolean(p)
  );
  if (filesToDelete.length > 0) {
    await supabase.storage.from("notes").remove(filesToDelete);
  }

  revalidatePath("/admin/notes");
  revalidatePath("/admin");
  revalidatePath("/notes");
  return { ok: true };
}
