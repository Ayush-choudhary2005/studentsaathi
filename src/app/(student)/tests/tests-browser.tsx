"use client";

import * as React from "react";
import Link from "next/link";
import type { Database, ExamCategory, Language } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, localized } from "@/lib/utils";
import { startAttemptAction } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

type TestRow = Database["public"]["Tables"]["tests"]["Row"];

export interface StudentTestItem extends TestRow {
  openAttemptId: string | null;
  completedCount: number;
  latestScore: number | null;
  latestMaxScore: number | null;
}

export function TestsBrowser({
  tests,
  initialLang,
}: {
  tests: StudentTestItem[];
  initialLang: Language;
}) {
  const { toast } = useToast();
  const [category, setCategory] = React.useState<"all" | ExamCategory>("all");
  const [lang, setLang] = React.useState<Language>(initialLang);
  const [startingId, setStartingId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    if (category === "all") return tests;
    return tests.filter((t) => t.category === category);
  }, [tests, category]);

  async function handleStart(testId: string) {
    setStartingId(testId);
    const res = await startAttemptAction(testId);
    setStartingId(null);
    if (res && !res.ok) {
      toast(res.error ?? "Could not start test.", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mock Tests</h1>
          <p className="text-sm text-slate-600">
            Timed bilingual tests with instant scoring and detailed solutions.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`rounded-md px-3 py-1.5 cursor-pointer ${
              lang === "en"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang("hi")}
            className={`rounded-md px-3 py-1.5 cursor-pointer ${
              lang === "hi"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "ssc", "banking", "railway"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              category === cat
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat === "all" ? "All Exams" : EXAM_CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tests available"
          description="Published mock tests for this category will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((test) => (
            <Card key={test.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent">
                    {EXAM_CATEGORY_LABELS[test.category]}
                  </Badge>
                  {test.openAttemptId ? (
                    <Badge variant="warning">In progress</Badge>
                  ) : test.completedCount > 0 ? (
                    <Badge variant="success">
                      Attempted ({test.completedCount})
                    </Badge>
                  ) : null}
                </div>
                <CardTitle className="mt-2">
                  {localized(test, "title", lang)}
                </CardTitle>
              </CardHeader>

              <CardContent className="flex-1 space-y-2 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Questions</span>
                  <span className="font-medium text-slate-900">
                    {test.question_count}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Duration</span>
                  <span className="font-medium text-slate-900">
                    {test.duration_minutes} min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Marking</span>
                  <span className="font-medium text-slate-900">
                    +{test.marks_per_question} / -{test.negative_marks}
                  </span>
                </div>
                {test.latestScore !== null && test.latestMaxScore !== null ? (
                  <div className="flex justify-between border-t border-slate-100 pt-2">
                    <span>Latest score</span>
                    <span className="font-semibold text-indigo-600">
                      {test.latestScore} / {test.latestMaxScore}
                    </span>
                  </div>
                ) : null}
              </CardContent>

              <CardFooter>
                {test.openAttemptId ? (
                  <Link
                    href={`/test/${test.openAttemptId}`}
                    className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Resume test
                  </Link>
                ) : (
                  <Button
                    className="w-full"
                    loading={startingId === test.id}
                    onClick={() => handleStart(test.id)}
                  >
                    {test.completedCount > 0 ? "Retake test" : "Start test"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
