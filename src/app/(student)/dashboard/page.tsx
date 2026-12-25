import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import type { ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST, localized } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LanguagePreferenceToggle } from "@/components/language-preference-toggle";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser();
  const lang = profile.preferred_language;

  await supabase.rpc("finalize_expired_attempts");

  const today = new Date().toISOString().slice(0, 10);

  const [openRes, resultsRes, examsRes, notificationsRes] = await Promise.all([
    supabase
      .from("attempts")
      .select("id, expires_at, tests(title_en, title_hi, category)")
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(3),
    supabase
      .from("attempts")
      .select("id, score, max_score, submitted_at, tests(title_en, title_hi, category)")
      .eq("user_id", user.id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(4),
    supabase
      .from("exams")
      .select("*")
      .eq("is_published", true)
      .or(`exam_date.gte.${today},exam_date.is.null`)
      .order("exam_date", { ascending: true, nullsFirst: false })
      .limit(4),
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const openAttempts = openRes.data ?? [];
  const recentResults = resultsRes.data ?? [];
  const upcomingExams = examsRes.data ?? [];
  const recentNotifications = notificationsRes.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {profile.full_name || profile.username}
          </h1>
          <p className="text-sm text-slate-600">
            Your SSC, Banking, and Railway preparation hub.
          </p>
        </div>
        <div className="sm:hidden">
          <LanguagePreferenceToggle initialLang={lang} />
        </div>
      </div>

      {/* Open test to resume */}
      {openAttempts.length > 0 ? (
        <Card className="border-indigo-200 bg-indigo-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-indigo-950">
              Test in progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {openAttempts.map((item) => {
              const rawTest = Array.isArray(item.tests)
                ? item.tests[0]
                : item.tests;
              const test = rawTest as {
                title_en: string;
                title_hi: string;
                category: ExamCategory;
              } | null;

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-white p-3"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {test ? localized(test, "title", lang) : "Mock Test"}
                    </div>
                    <div className="text-xs text-slate-500">
                      Ends at {formatIST(item.expires_at)}
                    </div>
                  </div>
                  <Link
                    href={`/test/${item.id}`}
                    className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    Resume test
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Latest Results */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Latest results
            </h2>
            <Link
              href="/results"
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              View all
            </Link>
          </div>

          {recentResults.length === 0 ? (
            <EmptyState
              title="No completed tests yet"
              description="Take a mock test to track your progress here."
              action={
                <Link
                  href="/tests"
                  className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Start a test
                </Link>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {recentResults.map((res) => {
                const rawTest = Array.isArray(res.tests)
                  ? res.tests[0]
                  : res.tests;
                const test = rawTest as {
                  title_en: string;
                  title_hi: string;
                  category: ExamCategory;
                } | null;

                return (
                  <Link
                    key={res.id}
                    href={`/results/${res.id}`}
                    className="block rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-300"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {test ? localized(test, "title", lang) : "Mock Test"}
                      </span>
                      <span className="font-semibold text-indigo-600">
                        {res.score ?? 0} / {res.max_score ?? 0}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {test ? EXAM_CATEGORY_LABELS[test.category] : ""}
                      </span>
                      <span>{formatIST(res.submitted_at)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Notifications */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Recent notifications
            </h2>
            <Link
              href="/notifications"
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              View all
            </Link>
          </div>

          {recentNotifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Exam alerts and announcements will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {recentNotifications.map((n) => (
                <Card key={n.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={n.category ? "accent" : "default"}>
                        {n.category
                          ? EXAM_CATEGORY_LABELS[n.category]
                          : "All Exams"}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {formatIST(n.created_at, { dateOnly: true })}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-slate-900">
                      {localized(n, "title", lang)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming Exams */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Upcoming exams
          </h2>
          <Link
            href="/exams"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            View all
          </Link>
        </div>

        {upcomingExams.length === 0 ? (
          <EmptyState
            title="No upcoming exams listed"
            description="Published exam schedules will appear here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {upcomingExams.map((exam) => (
              <Card key={exam.id}>
                <CardContent className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="accent">
                      {EXAM_CATEGORY_LABELS[exam.category]}
                    </Badge>
                    {exam.exam_date ? (
                      <span className="text-xs font-medium text-slate-600">
                        Exam: {formatIST(exam.exam_date, { dateOnly: true })}
                      </span>
                    ) : null}
                  </div>
                  <p className="font-semibold text-slate-900">
                    {localized(exam, "title", lang)}
                  </p>
                  {exam.application_end ? (
                    <p className="text-xs text-slate-500">
                      Apply by{" "}
                      {formatIST(exam.application_end, { dateOnly: true })}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
