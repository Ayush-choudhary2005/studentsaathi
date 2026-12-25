import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { LanguagePreferenceToggle } from "@/components/language-preference-toggle";

const STUDENT_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tests", label: "Tests" },
  { href: "/notes", label: "Notes" },
  { href: "/results", label: "Results" },
  { href: "/exams", label: "Exams" },
];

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

  const unread = unreadCount ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/dashboard"
              className="text-lg font-bold tracking-tight text-indigo-600"
            >
              StudentSaathi
            </Link>
            <div className="flex items-center gap-2 sm:hidden">
              <Link
                href="/notifications"
                aria-label={`Notifications (${unread} unread)`}
                className="relative inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span aria-hidden="true">🔔</span>
                {unread > 0 ? (
                  <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {unread > 99 ? "99+" : unread}
                  </span>
                ) : null}
              </Link>
              <SignOutButton />
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-slate-600">
            {STUDENT_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-indigo-600"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1.5 hover:text-indigo-600"
            >
              <span>Notifications</span>
              {unread > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null}
            </Link>
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <LanguagePreferenceToggle
              initialLang={profile.preferred_language}
            />
            <span className="text-xs font-medium text-slate-500">
              @{profile.username}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
