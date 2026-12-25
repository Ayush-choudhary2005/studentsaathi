import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

const STUDENT_NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tests", label: "Tests" },
  { href: "/notes", label: "Notes" },
  { href: "/results", label: "Results" },
  { href: "/exams", label: "Exams" },
  { href: "/notifications", label: "Notifications" },
];

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireUser();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/dashboard"
              className="text-lg font-bold tracking-tight text-indigo-600"
            >
              StudentSaathi
            </Link>
            <div className="flex items-center gap-2 sm:hidden">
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
