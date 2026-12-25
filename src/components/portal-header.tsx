import Link from "next/link";
import type { Profile } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { LanguagePreferenceToggle } from "@/components/language-preference-toggle";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";

const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tests", label: "Tests" },
  { href: "/notes", label: "Notes" },
  { href: "/results", label: "Results" },
  { href: "/exams", label: "Exams" },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/exams", label: "Exams" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/notes", label: "Notes" },
  { href: "/admin/tests", label: "Tests" },
  { href: "/admin/records", label: "Records" },
  { href: "/admin/students", label: "Students" },
];

export function PortalHeader({
  profile,
  unreadCount = 0,
}: {
  profile: Profile;
  unreadCount?: number;
}) {
  const isAdmin = profile.role === "admin";
  const navItems: NavItem[] = isAdmin
    ? ADMIN_NAV
    : [
        ...STUDENT_NAV,
        {
          href: "/notifications",
          label: "Notifications",
          badge: unreadCount,
        },
      ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href={isAdmin ? "/admin" : "/dashboard"}
              className="text-lg font-bold tracking-tight text-indigo-600"
            >
              StudentSaathi
            </Link>
            {isAdmin ? <Badge variant="accent">Admin</Badge> : null}
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            {!isAdmin ? (
              <Link
                href="/notifications"
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span aria-hidden="true">🔔</span>
                {unreadCount > 0 ? (
                  <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <Link
              href="/account"
              prefetch={false}
              className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Account
            </Link>
            <SignOutButton />
          </div>
        </div>

        <NavLinks items={navItems} />

        <div className="hidden items-center gap-2.5 sm:flex">
          {!isAdmin ? (
            <LanguagePreferenceToggle
              initialLang={profile.preferred_language}
            />
          ) : null}
          <Link
            href="/account"
            prefetch={false}
            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            title="Account info & password"
          >
            @{profile.username}
          </Link>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
