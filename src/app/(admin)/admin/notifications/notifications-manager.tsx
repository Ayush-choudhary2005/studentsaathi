"use client";

import * as React from "react";
import type { Database, ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST } from "@/lib/utils";
import { deleteNotificationAction, saveNotificationAction } from "./actions";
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

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
type ExamSummary = Pick<
  Database["public"]["Tables"]["exams"]["Row"],
  "id" | "title_en" | "category"
>;

interface NotificationFormState {
  id?: string;
  category: "" | ExamCategory;
  exam_id: string;
  title_en: string;
  title_hi: string;
  body_en: string;
  body_hi: string;
}

const EMPTY_FORM: NotificationFormState = {
  category: "",
  exam_id: "",
  title_en: "",
  title_hi: "",
  body_en: "",
  body_hi: "",
};

function toFormState(row: NotificationRow): NotificationFormState {
  return {
    id: row.id,
    category: row.category ?? "",
    exam_id: row.exam_id ?? "",
    title_en: row.title_en,
    title_hi: row.title_hi,
    body_en: row.body_en,
    body_hi: row.body_hi,
  };
}

export function NotificationsManager({
  notifications,
  exams,
}: {
  notifications: NotificationRow[];
  exams: ExamSummary[];
}) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<NotificationFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const examMap = React.useMemo(
    () => new Map(exams.map((e) => [e.id, e.title_en])),
    [exams]
  );

  function openCreate() {
    setForm(EMPTY_FORM);
    setError(null);
    setOpen(true);
  }

  function openEdit(row: NotificationRow) {
    setForm(toFormState(row));
    setError(null);
    setOpen(true);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const res = await saveNotificationAction(form);
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not save notification.");
      return;
    }

    toast(
      form.id ? "Notification updated." : "Notification created.",
      "success"
    );
    setOpen(false);
  }

  async function handleDelete(row: NotificationRow) {
    if (
      !window.confirm(
        `Delete notification "${row.title_en}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusyId(row.id);
    const res = await deleteNotificationAction(row.id);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not delete notification.", "error");
      return;
    }
    toast("Notification deleted.", "success");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">
            Post announcements and exam updates in English and Hindi.
          </p>
        </div>
        <Button onClick={openCreate}>Add notification</Button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Post an update for all students or for a specific exam category."
          action={<Button onClick={openCreate}>Add notification</Button>}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Audience</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notifications.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="font-medium text-slate-900">
                    {item.title_en}
                  </div>
                  <div className="text-xs text-slate-500">{item.title_hi}</div>
                  {item.exam_id && examMap.has(item.exam_id) ? (
                    <div className="mt-1 text-xs text-indigo-600">
                      Exam: {examMap.get(item.exam_id)}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Badge variant={item.category ? "accent" : "default"}>
                    {item.category
                      ? EXAM_CATEGORY_LABELS[item.category]
                      : "All Exams"}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  {formatIST(item.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === item.id}
                      onClick={() => openEdit(item)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === item.id}
                      onClick={() => handleDelete(item)}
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
        title={form.id ? "Edit notification" : "Add notification"}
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
                  category: e.target.value as "" | ExamCategory,
                }))
              }
            >
              <option value="">All Exams</option>
              <option value="ssc">SSC</option>
              <option value="banking">Banking</option>
              <option value="railway">Railway</option>
            </Select>

            <Select
              label="Linked Exam (optional)"
              value={form.exam_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, exam_id: e.target.value }))
              }
            >
              <option value="">None</option>
              {exams.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.title_en}
                </option>
              ))}
            </Select>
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
              label="Body (English)"
              value={form.body_en}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, body_en: e.target.value }))
              }
            />
            <Textarea
              label="Body (Hindi)"
              value={form.body_hi}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, body_hi: e.target.value }))
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {form.id ? "Save changes" : "Post notification"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
