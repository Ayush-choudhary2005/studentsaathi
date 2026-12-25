"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Database, ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS } from "@/lib/utils";
import {
  deleteTestAction,
  saveTestSettingsAction,
  toggleTestPublishAction,
} from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
import { useToast } from "@/components/ui/toast";

type TestWithAttempts = Database["public"]["Tables"]["tests"]["Row"] & {
  attemptCount: number;
};

export function TestsManager({ tests }: { tests: TestWithAttempts[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [category, setCategory] = React.useState<ExamCategory>("ssc");
  const [titleEn, setTitleEn] = React.useState("");
  const [titleHi, setTitleHi] = React.useState("");
  const [duration, setDuration] = React.useState("60");
  const [marks, setMarks] = React.useState("2");
  const [negative, setNegative] = React.useState("0.5");
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const res = await saveTestSettingsAction({
      category,
      title_en: titleEn,
      title_hi: titleHi,
      duration_minutes: Number(duration),
      marks_per_question: Number(marks),
      negative_marks: Number(negative),
    });

    setSaving(false);

    if (!res.ok || !res.id) {
      setError(res.error ?? "Could not create test.");
      return;
    }

    toast("Test created. Add questions below.", "success");
    setOpen(false);
    router.push(`/admin/tests/${res.id}`);
  }

  async function handleTogglePublish(test: TestWithAttempts) {
    setBusyId(test.id);
    const res = await toggleTestPublishAction(test.id, !test.is_published);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not update publish status.", "error");
      return;
    }
    toast(test.is_published ? "Test unpublished." : "Test published.", "success");
  }

  async function handleDelete(test: TestWithAttempts) {
    if (!window.confirm(`Delete "${test.title_en}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(test.id);
    const res = await deleteTestAction(test.id);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not delete test.", "error");
      return;
    }
    toast("Test deleted.", "success");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tests</h1>
          <p className="text-sm text-slate-600">
            Create mock tests, add bilingual questions or import CSV, and
            publish.
          </p>
        </div>
        <Button
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          Create test
        </Button>
      </div>

      {tests.length === 0 ? (
        <EmptyState
          title="No tests yet"
          description="Create your first mock test for SSC, Banking, or Railway."
          action={
            <Button onClick={() => setOpen(true)}>Create test</Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Config</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tests.map((test) => {
              const cannotPublishEmpty =
                !test.is_published && test.question_count === 0;
              const cannotDeleteAttempted = test.attemptCount > 0;

              return (
                <TableRow key={test.id}>
                  <TableCell>
                    <Link
                      href={`/admin/tests/${test.id}`}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      {test.title_en}
                    </Link>
                    <div className="text-xs text-slate-500">{test.title_hi}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="accent">
                      {EXAM_CATEGORY_LABELS[test.category]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    <div>
                      {test.question_count} Qs · {test.duration_minutes} min
                    </div>
                    <div>
                      +{test.marks_per_question} / -{test.negative_marks}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <Badge variant={test.is_published ? "success" : "default"}>
                        {test.is_published ? "Published" : "Draft"}
                      </Badge>
                      {test.attemptCount > 0 ? (
                        <span className="text-xs text-slate-500">
                          {test.attemptCount} attempt
                          {test.attemptCount === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Link
                        href={`/admin/tests/${test.id}`}
                        className="inline-flex h-8 items-center rounded-lg bg-slate-100 px-3 text-xs font-medium text-slate-900 hover:bg-slate-200"
                      >
                        Questions &amp; Settings
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === test.id || cannotPublishEmpty}
                        title={
                          cannotPublishEmpty
                            ? "Add at least one question before publishing."
                            : undefined
                        }
                        onClick={() => handleTogglePublish(test)}
                      >
                        {test.is_published ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busyId === test.id || cannotDeleteAttempted}
                        title={
                          cannotDeleteAttempted
                            ? "Attempted tests cannot be deleted (unpublish instead)."
                            : undefined
                        }
                        onClick={() => handleDelete(test)}
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Create test"
        description="Set the exam category, duration, and marking scheme."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ExamCategory)}
          >
            <option value="ssc">SSC</option>
            <option value="banking">Banking</option>
            <option value="railway">Railway</option>
          </Select>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Title (English)"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
            />
            <Input
              label="Title (Hindi)"
              required
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Duration (min)"
              type="number"
              min={1}
              max={300}
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
            <Input
              label="Marks / question"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
            />
            <Input
              label="Negative marks"
              type="number"
              step="0.01"
              min="0"
              required
              value={negative}
              onChange={(e) => setNegative(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create &amp; add questions
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
