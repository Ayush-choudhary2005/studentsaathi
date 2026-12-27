import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Single source of truth for "is this student signed in?" in Server Components.
 *
 * This must use the same check as proxy.ts (getClaims). If a page used getUser()
 * instead, a revoked session with an unexpired JWT would pass the proxy but fail
 * the page, bouncing the browser between /login and /portal forever.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  return {
    id: claims.sub,
    email: claims.email,
    fullName: (claims.user_metadata?.full_name as string | undefined)?.trim(),
  };
});

/** Shared by the portal layout and account page so one request loads the profile once. */
export const getProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, email, created_at")
    .eq("id", userId)
    .maybeSingle();
  return data;
});
