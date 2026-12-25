"use client";

import * as React from "react";
import type { AttemptStatus, ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface AdminRecordRow {
  id: string;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  correct_count: number | null;
  wrong_count: number | null;
  skipped_count: number | null;
  score: number | null;
  max_score: number | null;
  username: string;
  full_name: string;
  test_id: string;
  test_title: string;
  category: ExamCategory;
}

export interface TestOption {
  id: string;
  title_en: string;
  category: ExamCategory;
}

const PAGE_SIZE = 25;

/**
 * Escapes a text cell for CSV and prevents spreadsheet formula injection
 * by prefixing leading =, +, -, or @ with an apostrophe.
 */
function escapeCsvText(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Formats a numeric cell as a plain number (so negative scores stay numeric).
 */
function formatCsvNumber(value: number | null): string {
  return value === null ? "" : String(value);
}

export function RecordsManager({
  records,
  tests,
}: {
  records: AdminRecordRow[];
  tests: TestOption[];
}) {
  const [category, setCategory] = React.useState<"all" | ExamCategory>("all");
  const [testId, setTestId] = React.useState<string>("all");
  const [studentQuery, setStudentQuery] = React.useState<string>("");
  const [page, setPage] = React.useState<number>(1);

  const visibleTests = React.useMemo(() => {
    if (category === "all") return tests;
    return tests.filter((t) => t.category === category);
  }, [tests, category]);

  const filtered = React.useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (category !== "all" && r.category !== category) return false;
      if (testId !== "all" && r.test_id !== testId) return false;
      if (
        q &&
        !r.username.toLowerCase().includes(q) &&
        !r.full_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [records, category, testId, studentQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function handleExportCsv() {
    const headers = [
      "Username",
      "Full Name",
      "Category",
      "Test",
      "Status",
      "Correct",
      "Wrong",
      "Skipped",
      "Score",
      "Max Score",
      "Started (IST)",
      "Submitted (IST)",
    ];

    const lines = [
      headers.join(","),
      ...filtered.map((r) =>
        [
          escapeCsvText(r.username),
          escapeCsvText(r.full_name),
          escapeCsvText(EXAM_CATEGORY_LABELS[r.category]),
          escapeCsvText(r.test_title),
          escapeCsvText(r.status),
          formatCsvNumber(r.correct_count),
          formatCsvNumber(r.wrong_count),
          formatCsvNumber(r.skipped_count),
          formatCsvNumber(r.score),
          formatCsvNumber(r.max_score),
          escapeCsvText(formatIST(r.started_at)),
          escapeCsvText(r.submitted_at ? formatIST(r.submitted_at) : ""),
        ].join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "studentsaathi-records.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Records</h1>
          <p className="text-sm text-slate-600">
            View all test attempts across students and export filtered results.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
        >
          Export CSV ({filtered.length})
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label="Exam category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as "all" | ExamCategory);
            setTestId("all");
            setPage(1);
          }}
        >
          <option value="all">All Categories</option>
          <option value="ssc">SSC</option>
          <option value="banking">Banking</option>
          <option value="railway">Railway</option>
        </Select>

        <Select
          label="Test"
          value={testId}
          onChange={(e) => {
            setTestId(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Tests</option>
          {visibleTests.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title_en}
            </option>
          ))}
        </Select>

        <Input
          label="Student"
          placeholder="Search username or name..."
          value={studentQuery}
          onChange={(e) => {
            setStudentQuery(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {pageRows.length === 0 ? (
        <EmptyState
          title="No attempts found"
          description="No test attempts match your current filters."
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Test</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted (IST)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <div className="font-medium text-slate-900">
                      @{row.username}
                    </div>
                    {row.full_name ? (
                      <div className="text-xs text-slate-500">
                        {row.full_name}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-slate-900">
                      {row.test_title}
                    </div>
                    <Badge variant="accent" className="mt-1">
                      {EXAM_CATEGORY_LABELS[row.category]}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-slate-900">
                    {row.status === "submitted" &&
                    row.score !== null &&
                    row.max_score !== null ? (
                      <div>
                        <span>
                          {row.score} / {row.max_score}
                        </span>
                        <div className="text-xs font-normal text-slate-500">
                          {row.correct_count ?? 0}R · {row.wrong_count ?? 0}W ·{" "}
                          {row.skipped_count ?? 0}S
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        row.status === "submitted" ? "success" : "warning"
                      }
                    >
                      {row.status === "submitted" ? "Submitted" : "In progress"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                    {formatIST(row.submitted_at ?? row.started_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
              <span>
                Page {safePage} of {totalPages} ({filtered.length} attempts)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
