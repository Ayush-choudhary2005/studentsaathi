import { PortalFeed, type NotificationItem } from "@/components/portal-feed";
import { createClient } from "@/lib/supabase/server";

export default async function PortalPage() {
  const supabase = await createClient();

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("id, board, category, title, detail, event_date, status, link_url")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  const items = (notifications ?? []) as NotificationItem[];

  return (
    <div className="wrap">
      <div className="border-b border-rose pb-5">
        <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">
          Notifications, Upcoming Exams &amp; Results
        </h1>
        <p className="mt-2 text-base text-soft">
          Latest exam notifications, application deadlines, admit cards, and declared results across
          SSC, Banking, and Railway boards. Managed from the admin panel.
        </p>
      </div>

      {error ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-ink">
            Could not load notifications. Make sure the latest database migration has been applied.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-soft">No published notifications yet.</p>
        </div>
      ) : (
        <PortalFeed items={items} />
      )}
    </div>
  );
}
