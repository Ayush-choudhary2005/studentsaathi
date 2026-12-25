import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Database, ExamCategory, Language } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST, localized } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

type ExamRow = Database["public"]["Tables"]["exams"]["Row"];
type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

const EXAM_TRACKS: Array<{
  category: ExamCategory;
  name: string;
  description: string;
}> = [
  {
    category: "ssc",
    name: "SSC",
    description:
      "CGL, CHSL, MTS, GD & CPO mock tests, bilingual notes, and exam calendars.",
  },
  {
    category: "banking",
    name: "Banking",
    description:
      "IBPS PO/Clerk, SBI PO/Clerk & RRB practice sets with negative marking.",
  },
  {
    category: "railway",
    name: "Railway",
    description:
      "RRB NTPC, Group D & ALP bilingual tests, PDFs, and recruitment updates.",
  },
];

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang: rawLang } = await searchParams;
  const lang: Language = rawLang === "hi" ? "hi" : "en";

  let exams: ExamRow[] = [];
  let notifications: NotificationRow[] = [];

  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  if (hasSupabaseEnv) {
    const supabase = await createClient();
    const today = new Date().toISOString().slice(0, 10);

    const [examsRes, notificationsRes] = await Promise.all([
      supabase
        .from("exams")
        .select("*")
        .eq("is_published", true)
        .or(`exam_date.gte.${today},exam_date.is.null`)
        .order("exam_date", { ascending: true, nullsFirst: false })
        .limit(6),
      supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    exams = examsRes.data ?? [];
    notifications = notificationsRes.data ?? [];
  }

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="accent">SSC · Banking · Railway</Badge>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
            <Link
              href="/?lang=en"
              className={`rounded-md px-2.5 py-1 ${
                lang === "en"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              English
            </Link>
            <Link
              href="/?lang=hi"
              className={`rounded-md px-2.5 py-1 ${
                lang === "hi"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              हिन्दी
            </Link>
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Focused exam preparation in English &amp; हिन्दी
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
          StudentSaathi gives SSC, Banking, and Railway aspirants timed mock
          tests, bilingual study notes, and verified exam updates in one simple
          portal.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Create free account
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Log in
          </Link>
        </div>
      </section>

      {/* Three Exam Categories */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Exams we cover
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {EXAM_TRACKS.map((track) => (
            <Card key={track.category}>
              <CardHeader>
                <CardTitle>{track.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">{track.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Latest Notifications & Upcoming Exams */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Latest notifications
            </h2>
            <Link
              href="/notifications"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              title="No notifications yet"
              description="Exam alerts and portal updates will appear here once published."
            />
          ) : (
            <div className="space-y-3">
              {notifications.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant={item.category ? "accent" : "default"}>
                        {item.category
                          ? EXAM_CATEGORY_LABELS[item.category]
                          : "All Exams"}
                      </Badge>
                      <span className="text-xs text-slate-500">
                        {formatIST(item.created_at, { dateOnly: true })}
                      </span>
                    </div>
                    <CardTitle className="mt-1 text-base">
                      {localized(item, "title", lang)}
                    </CardTitle>
                  </CardHeader>
                  {localized(item, "body", lang) ? (
                    <CardContent className="pt-0">
                      <p className="whitespace-pre-line text-sm text-slate-600">
                        {localized(item, "body", lang)}
                      </p>
                    </CardContent>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">
              Upcoming exams
            </h2>
            <Link
              href="/exams"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
            </Link>
          </div>

          {exams.length === 0 ? (
            <EmptyState
              title="No upcoming exams listed"
              description="Published exam dates and application windows will appear here."
            />
          ) : (
            <div className="space-y-3">
              {exams.map((exam) => (
                <Card key={exam.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="accent">
                        {EXAM_CATEGORY_LABELS[exam.category]}
                      </Badge>
                      {exam.exam_date ? (
                        <span className="text-xs font-medium text-slate-600">
                          Exam: {formatIST(exam.exam_date, { dateOnly: true })}
                        </span>
                      ) : null}
                    </div>
                    <CardTitle className="mt-1 text-base">
                      {localized(exam, "title", lang)}
                    </CardTitle>
                    {exam.application_end ? (
                      <CardDescription>
                        Apply by{" "}
                        {formatIST(exam.application_end, { dateOnly: true })}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                  {localized(exam, "details", lang) ? (
                    <CardContent className="pt-0">
                      <p className="whitespace-pre-line text-sm text-slate-600">
                        {localized(exam, "details", lang)}
                      </p>
                    </CardContent>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
