import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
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

export const metadata: Metadata = {
  title: "Exams",
};

type ExamRow = Database["public"]["Tables"]["exams"]["Row"];

export default async function PublicExamsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const { lang: rawLang, category: rawCategory } = await searchParams;
  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  const current = hasSupabaseEnv ? await getCurrentUser() : null;
  const lang: Language =
    rawLang === "hi" || rawLang === "en"
      ? rawLang
      : current?.profile.preferred_language ?? "en";

  const selectedCategory: "all" | ExamCategory =
    rawCategory === "ssc" ||
    rawCategory === "banking" ||
    rawCategory === "railway"
      ? rawCategory
      : "all";

  let exams: ExamRow[] = [];

  if (hasSupabaseEnv) {
    const supabase = await createClient();
    let query = supabase
      .from("exams")
      .select("*")
      .eq("is_published", true)
      .order("exam_date", { ascending: true, nullsFirst: false });

    if (selectedCategory !== "all") {
      query = query.eq("category", selectedCategory);
    }

    const { data } = await query;
    exams = data ?? [];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exam Information</h1>
          <p className="text-sm text-slate-600">
            Important dates, application windows, and official links.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
          <Link
            href={`/exams?lang=en${selectedCategory !== "all" ? `&category=${selectedCategory}` : ""}`}
            className={`rounded-md px-3 py-1.5 ${
              lang === "en"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            English
          </Link>
          <Link
            href={`/exams?lang=hi${selectedCategory !== "all" ? `&category=${selectedCategory}` : ""}`}
            className={`rounded-md px-3 py-1.5 ${
              lang === "hi"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            हिन्दी
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "ssc", "banking", "railway"] as const).map((cat) => (
          <Link
            key={cat}
            href={`/exams?lang=${lang}${cat !== "all" ? `&category=${cat}` : ""}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat === "all" ? "All Exams" : EXAM_CATEGORY_LABELS[cat]}
          </Link>
        ))}
      </div>

      {exams.length === 0 ? (
        <EmptyState
          title="No published exams"
          description="Published exam dates and details will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {exams.map((exam) => (
            <Card key={exam.id}>
              <CardHeader>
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
                <CardTitle className="mt-1">
                  {localized(exam, "title", lang)}
                </CardTitle>
                {exam.application_start || exam.application_end ? (
                  <CardDescription>
                    Applications:{" "}
                    {exam.application_start
                      ? formatIST(exam.application_start, { dateOnly: true })
                      : "Open"}{" "}
                    –{" "}
                    {exam.application_end
                      ? formatIST(exam.application_end, { dateOnly: true })
                      : "TBA"}
                  </CardDescription>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-3">
                {localized(exam, "details", lang) ? (
                  <p className="whitespace-pre-line text-sm text-slate-600">
                    {localized(exam, "details", lang)}
                  </p>
                ) : null}
                {exam.official_url ? (
                  <a
                    href={exam.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm font-medium text-indigo-600 hover:underline"
                  >
                    Official website →
                  </a>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
