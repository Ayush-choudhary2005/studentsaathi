import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/components/sign-out-button";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/exams", label: "Exams" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/notes", label: "Notes" },
  { href: "/admin/tests", label: "Tests" },
  { href: "/admin/records", label: "Records" },
  { href: "/admin/students", label: "Students" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="text-lg font-bold tracking-tight text-indigo-600"
              >
                StudentSaathi
              </Link>
              <Badge variant="accent">Admin</Badge>
            </div>
            <div className="flex items-center gap-2 sm:hidden">
              <SignOutButton />
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-slate-600">
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-indigo-600"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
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
