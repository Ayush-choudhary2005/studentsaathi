import { redirect } from "next/navigation";
import { LoadOlderLink } from "@/components/load-older-link";
import { PortalFeed } from "@/components/portal-feed";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedNotifications, nextShow, parseShow } from "@/lib/content";

export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const show = parseShow((await searchParams).show);
  const page = await getPublishedNotifications(show).catch(() => null);
  const items = page?.items ?? [];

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

      {!page ? (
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
        <>
          <PortalFeed items={items} />
          <LoadOlderLink show={nextShow(show, page.hasMore)} />
        </>
      )}
    </div>
  );
}
