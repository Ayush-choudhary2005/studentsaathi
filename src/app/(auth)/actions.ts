"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { friendlyErrorMessage } from "@/lib/errors";
import {
  normalizeUsername,
  USERNAME_REGEX,
  usernameToEmail,
} from "@/lib/utils";

const signupSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .refine((val) => USERNAME_REGEX.test(val), {
      message:
        "Username must be 3 to 20 characters using only letters, numbers, and underscores.",
    }),
  fullName: z
    .string()
    .trim()
    .min(1, "Full name is required.")
    .max(80, "Full name must be 80 characters or fewer."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

export interface SignupResult {
  ok: boolean;
  username?: string;
  error?: string;
}

export async function signupAction(input: {
  username: string;
  fullName: string;
  password: string;
}): Promise<SignupResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your details.",
    };
  }

  const { username, fullName, password } = parsed.data;
  const email = usernameToEmail(username);

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (error) {
      return {
        ok: false,
        error: friendlyErrorMessage(error, "Could not create account."),
      };
    }

    return { ok: true, username };
  } catch (err) {
    return {
      ok: false,
      error: friendlyErrorMessage(err, "Could not create account."),
    };
  }
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
