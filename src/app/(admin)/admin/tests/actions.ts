"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";
import type { Json } from "@/lib/database.types";

const testSettingsSchema = z.object({
  id: z.string().uuid().optional(),
  category: z.enum(["ssc", "banking", "railway"]),
  title_en: z.string().trim().min(1, "English title is required.").max(200),
  title_hi: z.string().trim().min(1, "Hindi title is required.").max(200),
  duration_minutes: z.coerce
    .number()
    .int()
    .min(1, "Duration must be at least 1 minute.")
    .max(300, "Duration must be 300 minutes or less."),
  marks_per_question: z.coerce
    .number()
    .positive("Marks per question must be greater than 0.")
    .max(100),
  negative_marks: z.coerce
    .number()
    .min(0, "Negative marks cannot be negative.")
    .max(100),
});

const questionItemSchema = z.object({
  id: z.string().uuid().optional(),
  section: z.string().trim().min(1).max(100).default("General"),
  question_en: z.string().trim().min(1, "English question is required."),
  question_hi: z.string().trim().min(1, "Hindi question is required."),
  option_a_en: z.string().trim().min(1, "Option A (English) is required."),
  option_a_hi: z.string().trim().min(1, "Option A (Hindi) is required."),
  option_b_en: z.string().trim().min(1, "Option B (English) is required."),
  option_b_hi: z.string().trim().min(1, "Option B (Hindi) is required."),
  option_c_en: z.string().trim().min(1, "Option C (English) is required."),
  option_c_hi: z.string().trim().min(1, "Option C (Hindi) is required."),
  option_d_en: z.string().trim().min(1, "Option D (English) is required."),
  option_d_hi: z.string().trim().min(1, "Option D (Hindi) is required."),
  correct_option: z.enum(["A", "B", "C", "D"]),
  explanation_en: z.string().trim().default(""),
  explanation_hi: z.string().trim().default(""),
  image_path: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v ? v : null)),
});

export type ActionResult = { ok: boolean; error?: string; id?: string };

export async function saveTestSettingsAction(
  input: z.input<typeof testSettingsSchema>
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = testSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check test settings.",
    };
  }

  const { id, ...payload } = parsed.data;

  if (id) {
    const { error } = await supabase.from("tests").update(payload).eq("id", id);
    if (error) {
      return {
        ok: false,
        error: friendlyErrorMessage(error, "Could not update test settings."),
      };
    }
    revalidatePath(`/admin/tests/${id}`);
    revalidatePath("/admin/tests");
    return { ok: true, id };
  }

  const { data, error } = await supabase
    .from("tests")
    .insert(payload)
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not create test."),
    };
  }

  revalidatePath("/admin/tests");
  revalidatePath("/admin");
  return { ok: true, id: data.id };
}

export async function toggleTestPublishAction(
  id: string,
  isPublished: boolean
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid test ID." };
  }

  const { error } = await supabase
    .from("tests")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not update publish status."),
    };
  }

  revalidatePath(`/admin/tests/${id}`);
  revalidatePath("/admin/tests");
  revalidatePath("/tests");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteTestAction(id: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid test ID." };
  }

  const { count } = await supabase
    .from("attempts")
    .select("*", { count: "exact", head: true })
    .eq("test_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error:
        "This test has student attempts and cannot be deleted. You can unpublish it instead.",
    };
  }

  const { data: questions } = await supabase
    .from("questions")
    .select("image_path")
    .eq("test_id", id);

  const { error } = await supabase.from("tests").delete().eq("id", id);
  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not delete test."),
    };
  }

  const imagePaths = (questions ?? [])
    .map((q) => q.image_path)
    .filter((p): p is string => Boolean(p));
  if (imagePaths.length > 0) {
    await supabase.storage.from("question-images").remove(imagePaths);
  }

  revalidatePath("/admin/tests");
  revalidatePath("/admin");
  revalidatePath("/tests");
  return { ok: true };
}

export async function saveQuestionsAction(input: {
  testId: string;
  questions: Array<z.input<typeof questionItemSchema>>;
  newlyUploadedImagePath?: string | null;
  replacedImagePath?: string | null;
}): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  if (!z.string().uuid().safeParse(input.testId).success) {
    return { ok: false, error: "Invalid test ID." };
  }

  const listSchema = z
    .array(questionItemSchema)
    .min(1, "At least one question is required.")
    .max(200, "Maximum 200 questions per import.");

  const parsed = listSchema.safeParse(input.questions);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid question data.",
    };
  }

  const { error } = await supabase.rpc("save_questions", {
    p_test_id: input.testId,
    p_questions: parsed.data as unknown as Json,
  });

  if (error) {
    if (input.newlyUploadedImagePath) {
      await supabase.storage
        .from("question-images")
        .remove([input.newlyUploadedImagePath]);
    }
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not save questions."),
    };
  }

  if (input.replacedImagePath) {
    await supabase.storage
      .from("question-images")
      .remove([input.replacedImagePath]);
  }

  revalidatePath(`/admin/tests/${input.testId}`);
  revalidatePath("/admin/tests");
  return { ok: true };
}

export async function deleteQuestionAction(
  testId: string,
  questionId: string
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  if (
    !z.string().uuid().safeParse(testId).success ||
    !z.string().uuid().safeParse(questionId).success
  ) {
    return { ok: false, error: "Invalid ID." };
  }

  const { data: question } = await supabase
    .from("questions")
    .select("image_path")
    .eq("id", questionId)
    .eq("test_id", testId)
    .single();

  const { error } = await supabase
    .from("questions")
    .delete()
    .eq("id", questionId)
    .eq("test_id", testId);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not delete question."),
    };
  }

  if (question?.image_path) {
    await supabase.storage
      .from("question-images")
      .remove([question.image_path]);
  }

  revalidatePath(`/admin/tests/${testId}`);
  revalidatePath("/admin/tests");
  return { ok: true };
}
