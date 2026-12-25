import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const { profile } = await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {profile.full_name || profile.username}
        </h1>
        <p className="text-sm text-slate-600">
          Your SSC, Banking, and Railway preparation hub.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Student Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Your open tests, upcoming exams, notifications, and latest results
          will appear here once content is published.
        </CardContent>
      </Card>
    </div>
  );
}
