import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Admin Overview",
};

export default async function AdminPage() {
  const { profile } = await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
        <p className="text-sm text-slate-600">
          Signed in as @{profile.username}. Manage exams, notes, tests, and
          student records.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Admin management tools for exams, notifications, notes, tests, and
          students will be added in Phases 3 and 4.
        </CardContent>
      </Card>
    </div>
  );
}
