import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const current = hasSupabaseEnv ? await getCurrentUser() : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-5">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-indigo-600"
            >
              StudentSaathi
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
              <Link href="/exams" className="hover:text-slate-900">
                Exams
              </Link>
              <Link href="/notifications" className="hover:text-slate-900">
                Notifications
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {current ? (
              <>
                <Link
                  href={
                    current.profile.role === "admin" ? "/admin" : "/dashboard"
                  }
                  className="inline-flex h-8 items-center rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  {current.profile.role === "admin"
                    ? "Admin Panel"
                    : "Dashboard"}
                </Link>
                <SignOutButton />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex h-8 items-center rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500">
          <span>StudentSaathi · SSC, Banking &amp; Railway Exam Prep</span>
          <span>English &amp; हिन्दी</span>
        </div>
      </footer>
    </div>
  );
}
