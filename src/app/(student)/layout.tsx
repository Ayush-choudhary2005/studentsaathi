import { requireUser } from "@/lib/auth";
import { PortalHeader } from "@/components/portal-header";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, profile } = await requireUser();

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .gt("created_at", profile.notifications_seen_at);

  return (
    <div className="flex min-h-screen flex-col">
      <PortalHeader profile={profile} unreadCount={unreadCount ?? 0} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
