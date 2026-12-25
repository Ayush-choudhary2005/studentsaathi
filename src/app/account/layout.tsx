import { requireUser } from "@/lib/auth";
import { PortalHeader } from "@/components/portal-header";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, profile } = await requireUser();

  let unreadCount = 0;
  if (profile.role !== "admin") {
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .gt("created_at", profile.notifications_seen_at);
    unreadCount = count ?? 0;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <PortalHeader profile={profile} unreadCount={unreadCount} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
