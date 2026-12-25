import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { AdminSignOutButton } from "@/components/admin-sign-out-button";
import { SiteFooter } from "@/components/site-footer";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export default async function AdminPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-rose bg-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-4">
            <span className="text-xl font-[750] font-stretch-[85%] sm:text-2xl">
              StudentSaathi Admin
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/portal"
              className="border border-rose bg-white px-3.5 py-1.5 text-base font-semibold text-ink hover:border-pen hover:text-pen"
            >
              View Portal
            </Link>
            <AdminSignOutButton />
          </div>
        </div>
      </header>

      <main className="flex-1 bg-tint py-8 sm:py-10">
        <div className="wrap">
          <div className="mb-6 border-b border-rose pb-4">
            <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">
              Portal Content Management
            </h1>
            <p className="mt-1.5 text-base text-soft">
              Add, edit, publish, or delete notifications, PDF Drive notes, and MCQ tests.
            </p>
          </div>

          <AdminDashboard />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
