"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";
import type { Json } from "@/lib/database.types";

const answersSchema = z.record(z.string(), z.enum(["A", "B", "C", "D"]));

export async function submitAttemptAction(input: {
  attemptId: string;
  answers: Record<string, "A" | "B" | "C" | "D">;
}): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireUser();

  if (!z.string().uuid().safeParse(input.attemptId).success) {
    return { ok: false, error: "Invalid attempt ID." };
  }

  const parsedAnswers = answersSchema.safeParse(input.answers);
  if (!parsedAnswers.success) {
    return { ok: false, error: "Invalid answers format." };
  }

  const { error } = await supabase.rpc("submit_attempt", {
    p_attempt_id: input.attemptId,
    p_answers: parsedAnswers.data as unknown as Json,
  });

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not submit test."),
    };
  }

  revalidatePath("/tests");
  revalidatePath("/results");
  revalidatePath(`/results/${input.attemptId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
