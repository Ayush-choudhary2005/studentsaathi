import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import type { ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST, localized } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "Results",
};

export default async function ResultsPage() {
  const { supabase, user, profile } = await requireUser();

  await supabase.rpc("finalize_expired_attempts");

  const { data: attempts } = await supabase
    .from("attempts")
    .select("*, tests(title_en, title_hi, category)")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false });

  const rows = attempts ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Your Results</h1>
        <p className="text-sm text-slate-600">
          Review your submitted attempts, scores, and answer explanations.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No attempts yet"
          description="Take a mock test to see your score and detailed review here."
          action={
            <Link
              href="/tests"
              className="inline-flex h-10 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Browse tests
            </Link>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date (IST)</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((attempt) => {
              const rawTest = Array.isArray(attempt.tests)
                ? attempt.tests[0]
                : attempt.tests;
              const test = rawTest as {
                title_en: string;
                title_hi: string;
                category: ExamCategory;
              } | null;

              return (
                <TableRow key={attempt.id}>
                  <TableCell className="font-medium text-slate-900">
                    {test
                      ? localized(test, "title", profile.preferred_language)
                      : "Mock Test"}
                  </TableCell>
                  <TableCell>
                    {test ? (
                      <Badge variant="accent">
                        {EXAM_CATEGORY_LABELS[test.category]}
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-semibold text-slate-900">
                    {attempt.status === "submitted" &&
                    attempt.score !== null &&
                    attempt.max_score !== null
                      ? `${attempt.score} / ${attempt.max_score}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        attempt.status === "submitted" ? "success" : "warning"
                      }
                    >
                      {attempt.status === "submitted"
                        ? "Submitted"
                        : "In progress"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                    {formatIST(attempt.submitted_at ?? attempt.started_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {attempt.status === "submitted" ? (
                      <Link
                        href={`/results/${attempt.id}`}
                        className="inline-flex h-8 items-center rounded-lg bg-indigo-50 px-3 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        Review
                      </Link>
                    ) : (
                      <Link
                        href={`/test/${attempt.id}`}
                        className="inline-flex h-8 items-center rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700"
                      >
                        Resume
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
