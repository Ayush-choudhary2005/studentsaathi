import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

/**
 * Returns the currently signed-in user and profile, or null if signed out.
 * Uses getClaims() for fast local JWT verification (avoiding an extra Auth
 * network round-trip on every request) and React.cache() to deduplicate across
 * layout and page renders. Role is always read from `profiles.role`.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (!profile) {
    return null;
  }

  return { supabase, user: { id: userId }, profile };
});

/**
 * Requires an authenticated user with a valid profile.
 * Redirects to /login if signed out.
 */
export async function requireUser() {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }
  return current;
}

/**
 * Requires an authenticated admin user (verified via `profiles.role`).
 * Redirects to /login if signed out, or /dashboard if not an admin.
 */
export async function requireAdmin() {
  const current = await requireUser();
  if (current.profile.role !== "admin") {
    redirect("/dashboard");
  }
  return current;
}
