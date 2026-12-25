"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(80, "Full name must be 80 characters or fewer."),
  preferredLanguage: z.enum(["en", "hi"]),
});

export async function updateProfileAction(
  input: z.input<typeof profileSchema>
): Promise<{ ok: boolean; error?: string }> {
  const { supabase, user } = await requireUser();

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      preferred_language: parsed.data.preferredLanguage,
    })
    .eq("id", user.id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not update profile."),
    };
  }

  revalidatePath("/account");
  revalidatePath("/dashboard");
  revalidatePath("/tests");
  revalidatePath("/notes");
  revalidatePath("/results");
  return { ok: true };
}
