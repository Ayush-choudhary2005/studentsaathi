"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

const resetPasswordSchema = z.object({
  userId: z.string().uuid("Invalid student ID."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

export type ActionResult = { ok: boolean; error?: string };

export async function resetStudentPasswordAction(
  input: z.input<typeof resetPasswordSchema>
): Promise<ActionResult> {
  await requireAdmin();

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check the password.",
    };
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.updateUserById(
      parsed.data.userId,
      { password: parsed.data.password }
    );

    if (error) {
      return {
        ok: false,
        error: friendlyErrorMessage(error, "Could not reset password."),
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: friendlyErrorMessage(err, "Could not reset password."),
    };
  }
}
