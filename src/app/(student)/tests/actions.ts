"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

export async function startAttemptAction(
  testId: string
): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireUser();

  if (!z.string().uuid().safeParse(testId).success) {
    return { ok: false, error: "Invalid test ID." };
  }

  const { data: attempt, error } = await supabase.rpc("start_attempt", {
    p_test_id: testId,
  });

  if (error || !attempt) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not start this test."),
    };
  }

  redirect(`/test/${attempt.id}`);
}
