import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export const ADMIN_COOKIE_NAME = "ss_admin_session";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 12; // 12 hours

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Compares hashes, so the time taken reveals neither the content nor the length. */
function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME ?? "";
  const expectedPass = process.env.ADMIN_PASSWORD ?? "";
  if (!expectedUser || !expectedPass) return false;
  const userOk = safeEqual(username.trim(), expectedUser);
  const passOk = safeEqual(password, expectedPass);
  return userOk && passOk;
}

/** Creates a session in the database and returns the random token for the cookie. */
export async function createAdminSession(): Promise<string> {
  const supabase = createAdminClient();
  const token = randomBytes(32).toString("hex");
  const { error } = await supabase.from("admin_sessions").insert({
    token_hash: sha256(token),
    expires_at: new Date(Date.now() + ADMIN_SESSION_SECONDS * 1000).toISOString(),
  });
  if (error) throw new Error(`Could not create admin session: ${error.message}`);

  await supabase.from("admin_sessions").delete().lt("expires_at", new Date().toISOString());
  return token;
}

/**
 * The only check for "is this an admin?". proxy.ts, the admin page and the admin API all
 * use it, so they can never disagree and cause a redirect loop.
 */
export async function verifyAdminSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const { data, error } = await createAdminClient()
    .from("admin_sessions")
    .select("token_hash")
    .eq("token_hash", sha256(token))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return !error && data !== null;
}

/** Deletes the session, so even a copied cookie stops working. */
export async function endAdminSession(token: string | undefined): Promise<void> {
  if (!token) return;
  const { error } = await createAdminClient()
    .from("admin_sessions")
    .delete()
    .eq("token_hash", sha256(token));
  if (error) throw new Error(`Could not end admin session: ${error.message}`);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminSession(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
}
