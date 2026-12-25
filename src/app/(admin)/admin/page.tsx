import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin Overview",
};

export default async function AdminPage() {
  const { supabase, profile } = await requireAdmin();

  const [examsRes, notificationsRes, notesRes, testsRes, studentsRes, attemptsRes] =
    await Promise.all([
      supabase.from("exams").select("*", { count: "exact", head: true }),
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true }),
      supabase.from("notes").select("*", { count: "exact", head: true }),
      supabase.from("tests").select("*", { count: "exact", head: true }),
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "student"),
      supabase.from("attempts").select("*", { count: "exact", head: true }),
    ]);

  const stats = [
    { label: "Exams", count: examsRes.count ?? 0, href: "/admin/exams" },
    {
      label: "Notifications",
      count: notificationsRes.count ?? 0,
      href: "/admin/notifications",
    },
    { label: "Notes", count: notesRes.count ?? 0, href: "/admin/notes" },
    { label: "Tests", count: testsRes.count ?? 0, href: "/admin/tests" },
    {
      label: "Students",
      count: studentsRes.count ?? 0,
      href: "/admin/students",
    },
    {
      label: "Attempts",
      count: attemptsRes.count ?? 0,
      href: "/admin/records",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
        <p className="text-sm text-slate-600">
          Signed in as @{profile.username}. Manage portal content and student
          accounts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((item) => (
          <Link key={item.href} href={item.href} className="group">
            <Card className="transition-colors group-hover:border-indigo-300">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  {item.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {item.count}
                </div>
                <p className="mt-1 text-xs font-medium text-indigo-600">
                  Manage {item.label.toLowerCase()} →
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
