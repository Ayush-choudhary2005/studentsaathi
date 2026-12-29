import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

type Limit = { max: number; windowSeconds: number };

/** Builds a per-visitor key. The IP address is hashed so it is not stored in readable form. */
export function visitorKey(action: string, request: Request): string {
  const ip =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown";
  return `${action}:${createHash("sha256").update(ip).digest("hex")}`;
}

/** Counts one attempt. Throws if the limiter is unavailable, so callers decide what to do. */
export async function isWithinLimit(key: string, { max, windowSeconds }: Limit): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limiter unavailable: ${error.message}`);
  return data === true;
}

export async function clearLimit(key: string): Promise<void> {
  await createAdminClient().from("rate_limits").delete().eq("key", key);
}
