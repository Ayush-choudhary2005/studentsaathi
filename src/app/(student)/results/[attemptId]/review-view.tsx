"use client";

import * as React from "react";
import Link from "next/link";
import type { Database, Language } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST, localized } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AttemptRow = Database["public"]["Tables"]["attempts"]["Row"];
type TestRow = Database["public"]["Tables"]["tests"]["Row"];
type QuestionRow = Database["public"]["Tables"]["questions"]["Row"];

export interface ReviewQuestion extends QuestionRow {
  imageUrl: string | null;
  correct_option: "A" | "B" | "C" | "D";
  explanation_en: string;
  explanation_hi: string;
}

export function ReviewView({
  attempt,
  test,
  questions,
  initialLang,
}: {
  attempt: AttemptRow;
  test: TestRow;
  questions: ReviewQuestion[];
  initialLang: Language;
}) {
  const [lang, setLang] = React.useState<Language>(initialLang);
  const answers = attempt.answers ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/results"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            ← Back to results
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {localized(test, "title", lang)}
            </h1>
            <Badge variant="accent">
              {EXAM_CATEGORY_LABELS[test.category]}
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            Submitted: {formatIST(attempt.submitted_at)}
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

      {/* Score Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Score
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-indigo-600">
            {attempt.score ?? 0} / {attempt.max_score ?? 0}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Correct
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {attempt.correct_count ?? 0}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Wrong
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-red-600">
            {attempt.wrong_count ?? 0}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-slate-500">
              Skipped
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-slate-700">
            {attempt.skipped_count ?? 0}
          </CardContent>
        </Card>
      </div>

      {/* Question-by-question review */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Question review
        </h2>

        {questions.map((q, idx) => {
          const chosen = answers[q.id];
          const isCorrect = chosen === q.correct_option;
          const isSkipped = !chosen;
          const explanation = localized(q, "explanation", lang);

          return (
            <Card key={q.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Q{idx + 1}
                    </span>
                    <Badge variant="outline">{q.section}</Badge>
                  </div>
                  <Badge
                    variant={
                      isSkipped
                        ? "default"
                        : isCorrect
                          ? "success"
                          : "danger"
                    }
                  >
                    {isSkipped
                      ? "Skipped"
                      : isCorrect
                        ? "Correct"
                        : "Wrong"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="whitespace-pre-line text-sm font-medium text-slate-900 sm:text-base">
                  {localized(q, "question", lang)}
                </p>

                {q.imageUrl ? (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={q.imageUrl}
                      alt={`Question ${idx + 1} figure`}
                      className="max-h-64 w-auto object-contain"
                    />
                  </div>
                ) : null}

                <div className="grid gap-2 sm:grid-cols-2">
                  {(["A", "B", "C", "D"] as const).map((opt) => {
                    const isAnswer = opt === q.correct_option;
                    const isUserPick = opt === chosen;
                    const field = `option_${opt.toLowerCase()}`;

                    let style = "border-slate-200 bg-white text-slate-800";
                    if (isAnswer) {
                      style =
                        "border-emerald-500 bg-emerald-50 text-emerald-950 font-medium";
                    } else if (isUserPick) {
                      style =
                        "border-red-400 bg-red-50 text-red-950";
                    }

                    return (
                      <div
                        key={opt}
                        className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm ${style}`}
                      >
                        <span className="font-bold">{opt}.</span>
                        <span className="whitespace-pre-line flex-1">
                          {localized(q, field, lang)}
                        </span>
                        {isAnswer ? (
                          <span className="text-xs font-semibold text-emerald-700">
                            Correct
                          </span>
                        ) : isUserPick ? (
                          <span className="text-xs font-semibold text-red-700">
                            Your pick
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {explanation ? (
                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 text-sm text-slate-800">
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                      Explanation
                    </p>
                    <p className="mt-1 whitespace-pre-line">{explanation}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
