import { noticeSources } from "@/lib/notice-sources";
import { isWithinLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

// Older notices are ignored, so the first run does not publish years of history.
const MAX_AGE_DAYS = 30;
const ONCE_AN_HOUR = { max: 1, windowSeconds: 60 * 60 };

export type SyncReport = Record<string, { added: number } | { error: string }>;

/** Publishes new official notices. One failing website does not stop the others. */
export async function syncNotices(): Promise<SyncReport> {
  const oldest = Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000;

  const results = await Promise.all(
    Object.entries(noticeSources).map(async ([name, fetchNotices]) => {
      try {
        const recent = (await fetchNotices()).filter((n) => Date.parse(n.published_at) >= oldest);
        const { data, error } = await createAdminClient().rpc("import_notifications", {
          p_items: recent,
        });
        if (error) throw new Error(error.message);
        return [name, { added: data as number }] as const;
      } catch (error) {
        console.error(`Could not import ${name} notices.`, error);
        return [name, { error: error instanceof Error ? error.message : String(error) }] as const;
      }
    }),
  );
  return Object.fromEntries(results);
}

/** Runs the sync unless a visit already started one in the last hour. Never throws. */
export async function syncNoticesIfDue(): Promise<void> {
  try {
    if (await isWithinLimit("notice-sync", ONCE_AN_HOUR)) await syncNotices();
  } catch (error) {
    console.error("Could not check whether a notice sync is due.", error);
  }
}
