"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";
import type { Language } from "@/lib/database.types";

export async function updateLanguageAction(
  lang: Language
): Promise<{ ok: boolean; error?: string }> {
  const { supabase, user } = await requireUser();

  const parsed = z.enum(["en", "hi"]).safeParse(lang);
  if (!parsed.success) {
    return { ok: false, error: "Invalid language." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ preferred_language: parsed.data })
    .eq("id", user.id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not update language."),
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/tests");
  revalidatePath("/notes");
  revalidatePath("/results");
  return { ok: true };
}
