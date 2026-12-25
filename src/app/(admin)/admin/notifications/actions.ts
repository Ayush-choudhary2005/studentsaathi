"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { friendlyErrorMessage } from "@/lib/errors";

const notificationSchema = z.object({
  id: z.string().uuid().optional(),
  category: z
    .enum(["", "ssc", "banking", "railway"])
    .transform((v) => (v === "" ? null : v)),
  exam_id: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.string().uuid().safeParse(v).success, {
      message: "Invalid linked exam.",
    }),
  title_en: z.string().trim().min(1, "English title is required.").max(200),
  title_hi: z.string().trim().min(1, "Hindi title is required.").max(200),
  body_en: z.string().trim().max(5000).default(""),
  body_hi: z.string().trim().max(5000).default(""),
});

export type ActionResult = { ok: boolean; error?: string };

export async function saveNotificationAction(
  input: z.input<typeof notificationSchema>
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = notificationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check the notification details.",
    };
  }

  const { id, ...payload } = parsed.data;

  const { error } = id
    ? await supabase.from("notifications").update(payload).eq("id", id)
    : await supabase.from("notifications").insert(payload);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not save notification."),
    };
  }

  revalidatePath("/admin/notifications");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteNotificationAction(
  id: string
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid notification ID." };
  }

  const { error } = await supabase.from("notifications").delete().eq("id", id);

  if (error) {
    return {
      ok: false,
      error: friendlyErrorMessage(error, "Could not delete notification."),
    };
  }

  revalidatePath("/admin/notifications");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  return { ok: true };
}
