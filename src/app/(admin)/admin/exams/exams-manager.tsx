"use client";

import * as React from "react";
import type { Database, ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST } from "@/lib/utils";
import {
  deleteExamAction,
  saveExamAction,
  toggleExamPublishAction,
} from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";

type ExamRow = Database["public"]["Tables"]["exams"]["Row"];

interface ExamFormState {
  id?: string;
  category: ExamCategory;
  title_en: string;
  title_hi: string;
  details_en: string;
  details_hi: string;
  application_start: string;
  application_end: string;
  exam_date: string;
  official_url: string;
  is_published: boolean;
}

const EMPTY_FORM: ExamFormState = {
  category: "ssc",
  title_en: "",
  title_hi: "",
  details_en: "",
  details_hi: "",
  application_start: "",
  application_end: "",
  exam_date: "",
  official_url: "",
  is_published: false,
};

function toFormState(exam: ExamRow): ExamFormState {
  return {
    id: exam.id,
    category: exam.category,
    title_en: exam.title_en,
    title_hi: exam.title_hi,
    details_en: exam.details_en,
    details_hi: exam.details_hi,
    application_start: exam.application_start ?? "",
    application_end: exam.application_end ?? "",
    exam_date: exam.exam_date ?? "",
    official_url: exam.official_url ?? "",
    is_published: exam.is_published,
  };
}

export function ExamsManager({ exams }: { exams: ExamRow[] }) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<ExamFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function openCreate() {
    setForm(EMPTY_FORM);
    setError(null);
    setOpen(true);
  }

  function openEdit(exam: ExamRow) {
    setForm(toFormState(exam));
    setError(null);
    setOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const res = await saveExamAction(form);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not save exam.");
      return;
    }

    toast(form.id ? "Exam updated." : "Exam created.", "success");
    setOpen(false);
  }

  async function handleTogglePublish(exam: ExamRow) {
    setBusyId(exam.id);
    const res = await toggleExamPublishAction(exam.id, !exam.is_published);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not update publish status.", "error");
      return;
    }
    toast(exam.is_published ? "Exam unpublished." : "Exam published.", "success");
  }

  async function handleDelete(exam: ExamRow) {
    if (!window.confirm(`Delete "${exam.title_en}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(exam.id);
    const res = await deleteExamAction(exam.id);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not delete exam.", "error");
      return;
    }
    toast("Exam deleted.", "success");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exams</h1>
          <p className="text-sm text-slate-600">
            Manage recruitment exam schedules and details in English and Hindi.
          </p>
        </div>
        <Button onClick={openCreate}>Add exam</Button>
      </div>

      {exams.length === 0 ? (
        <EmptyState
          title="No exams yet"
          description="Create your first SSC, Banking, or Railway exam entry."
          action={<Button onClick={openCreate}>Add exam</Button>}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Exam</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exams.map((exam) => (
              <TableRow key={exam.id}>
                <TableCell>
                  <div className="font-medium text-slate-900">{exam.title_en}</div>
                  <div className="text-xs text-slate-500">{exam.title_hi}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="accent">
                    {EXAM_CATEGORY_LABELS[exam.category]}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-600">
                  <div>
                    Exam:{" "}
                    {exam.exam_date
                      ? formatIST(exam.exam_date, { dateOnly: true })
                      : "TBA"}
                  </div>
                  {exam.application_end ? (
                    <div>
                      Apply by:{" "}
                      {formatIST(exam.application_end, { dateOnly: true })}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Badge variant={exam.is_published ? "success" : "default"}>
                    {exam.is_published ? "Published" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === exam.id}
                      onClick={() => handleTogglePublish(exam)}
                    >
                      {exam.is_published ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === exam.id}
                      onClick={() => openEdit(exam)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === exam.id}
                      onClick={() => handleDelete(exam)}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={form.id ? "Edit exam" : "Add exam"}
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  category: e.target.value as ExamCategory,
                }))
              }
            >
              <option value="ssc">SSC</option>
              <option value="banking">Banking</option>
              <option value="railway">Railway</option>
            </Select>

            <Input
              label="Official URL (optional)"
              type="url"
              placeholder="https://ssc.gov.in"
              value={form.official_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, official_url: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Title (English)"
              required
              value={form.title_en}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title_en: e.target.value }))
              }
            />
            <Input
              label="Title (Hindi)"
              required
              value={form.title_hi}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title_hi: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Textarea
              label="Details (English)"
              value={form.details_en}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, details_en: e.target.value }))
              }
            />
            <Textarea
              label="Details (Hindi)"
              value={form.details_hi}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, details_hi: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Application start"
              type="date"
              value={form.application_start}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  application_start: e.target.value,
                }))
              }
            />
            <Input
              label="Application end"
              type="date"
              value={form.application_end}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  application_end: e.target.value,
                }))
              }
            />
            <Input
              label="Exam date"
              type="date"
              value={form.exam_date}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, exam_date: e.target.value }))
              }
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_published: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
            />
            Publish immediately
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {form.id ? "Save changes" : "Create exam"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
