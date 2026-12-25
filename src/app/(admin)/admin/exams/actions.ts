"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

const examSchema = z.object({
  id: z.string().uuid().optional(),
  category: z.enum(["ssc", "banking", "railway"]),
  title_en: z.string().trim().min(1, "English title is required.").max(200),
  title_hi: z.string().trim().min(1, "Hindi title is required.").max(200),
  details_en: z.string().trim().max(5000).default(""),
  details_hi: z.string().trim().max(5000).default(""),
  application_start: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
  application_end: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
  exam_date: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
  official_url: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https?:\/\//.test(v), {
      message: "Official link must start with http:// or https://.",
    }),
  is_published: z.boolean().default(false),
});

export type ActionResult = { ok: boolean; error?: string };

export async function saveExamAction(
  input: z.input<typeof examSchema>
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = examSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the exam details.",
    };
  }

  const { id, ...payload } = parsed.data;

  const { error } = id
    ? await supabase.from("exams").update(payload).eq("id", id)
    : await supabase.from("exams").insert(payload);

  if (error) {
    return { ok: false, error: friendlyErrorMessage(error, "Could not save exam.") };
  }

  revalidatePath("/admin/exams");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/exams");
  return { ok: true };
}

export async function toggleExamPublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid exam ID." };
  }

  const { error } = await supabase
    .from("exams")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not update publish status."),
    };
  }

  revalidatePath("/admin/exams");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/exams");
  return { ok: true };
}

export async function deleteExamAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid exam ID." };
  }

  const { error } = await supabase.from("exams").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not delete exam."),
    };
  }

  revalidatePath("/admin/exams");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/exams");
  return { ok: true };
}
