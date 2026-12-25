"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database, ExamCategory } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS } from "@/lib/utils";
import {
  deleteNoteAction,
  saveNoteAction,
  toggleNotePublishAction,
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

type NoteRow = Database["public"]["Tables"]["notes"]["Row"];

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

interface NoteFormState {
  id?: string;
  category: ExamCategory;
  subject: string;
  title_en: string;
  title_hi: string;
  file_path_en: string | null;
  file_path_hi: string | null;
  is_published: boolean;
}

const EMPTY_FORM: NoteFormState = {
  category: "ssc",
  subject: "",
  title_en: "",
  title_hi: "",
  file_path_en: null,
  file_path_hi: null,
  is_published: false,
};

function validatePdfFile(file: File): string | null {
  const isPdfType = file.type === "application/pdf";
  const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
  if (!isPdfType || !isPdfExt) {
    return "Only PDF files (.pdf) are allowed.";
  }
  if (file.size > MAX_PDF_BYTES) {
    return "PDF must be 20 MB or smaller.";
  }
  return null;
}

async function uploadPdfWithProgress(
  file: File,
  onProgress: (percent: number) => void
): Promise<string> {
  const supabase = createClient();
  const path = `${crypto.randomUUID()}.pdf`;

  const { data, error } = await supabase.storage
    .from("notes")
    .createSignedUploadUrl(path);

  if (error || !data) {
    throw new Error(error?.message || "Could not start upload.");
  }

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", data.signedUrl);
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));

    const formData = new FormData();
    formData.append("cacheControl", "3600");
    formData.append("", file);
    xhr.send(formData);
  });

  return path;
}

export function NotesManager({ notes }: { notes: NoteRow[] }) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<NoteFormState>(EMPTY_FORM);
  const [originalPaths, setOriginalPaths] = React.useState<{
    en: string | null;
    hi: string | null;
  }>({ en: null, hi: null });
  const [fileEn, setFileEn] = React.useState<File | null>(null);
  const [fileHi, setFileHi] = React.useState<File | null>(null);
  const [progressEn, setProgressEn] = React.useState<number | null>(null);
  const [progressHi, setProgressHi] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function openCreate() {
    setForm(EMPTY_FORM);
    setOriginalPaths({ en: null, hi: null });
    setFileEn(null);
    setFileHi(null);
    setProgressEn(null);
    setProgressHi(null);
    setError(null);
    setOpen(true);
  }

  function openEdit(note: NoteRow) {
    setForm({
      id: note.id,
      category: note.category,
      subject: note.subject,
      title_en: note.title_en,
      title_hi: note.title_hi,
      file_path_en: note.file_path_en,
      file_path_hi: note.file_path_hi,
      is_published: note.is_published,
    });
    setOriginalPaths({ en: note.file_path_en, hi: note.file_path_hi });
    setFileEn(null);
    setFileHi(null);
    setProgressEn(null);
    setProgressHi(null);
    setError(null);
    setOpen(true);
  }

  function handleFileChange(lang: "en" | "hi", file: File | null) {
    setError(null);
    if (!file) {
      if (lang === "en") setFileEn(null);
      else setFileHi(null);
      return;
    }

    const validationError = validatePdfFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (lang === "en") setFileEn(file);
    else setFileHi(file);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!fileEn && !form.file_path_en && !fileHi && !form.file_path_hi) {
      setError("Upload at least one PDF (English or Hindi).");
      return;
    }

    setSaving(true);
    const newlyUploaded: string[] = [];
    const replaced: string[] = [];

    try {
      let nextPathEn = form.file_path_en;
      let nextPathHi = form.file_path_hi;

      if (fileEn) {
        setProgressEn(0);
        const uploaded = await uploadPdfWithProgress(fileEn, setProgressEn);
        newlyUploaded.push(uploaded);
        if (originalPaths.en && originalPaths.en !== uploaded) {
          replaced.push(originalPaths.en);
        }
        nextPathEn = uploaded;
      } else if (originalPaths.en && !form.file_path_en) {
        replaced.push(originalPaths.en);
      }

      if (fileHi) {
        setProgressHi(0);
        const uploaded = await uploadPdfWithProgress(fileHi, setProgressHi);
        newlyUploaded.push(uploaded);
        if (originalPaths.hi && originalPaths.hi !== uploaded) {
          replaced.push(originalPaths.hi);
        }
        nextPathHi = uploaded;
      } else if (originalPaths.hi && !form.file_path_hi) {
        replaced.push(originalPaths.hi);
      }

      const res = await saveNoteAction({
        id: form.id,
        category: form.category,
        subject: form.subject,
        title_en: form.title_en,
        title_hi: form.title_hi,
        file_path_en: nextPathEn,
        file_path_hi: nextPathHi,
        is_published: form.is_published,
        newly_uploaded_paths: newlyUploaded,
        replaced_paths: replaced,
      });

      if (!res.ok) {
        setError(res.error ?? "Could not save note.");
        return;
      }

      toast(form.id ? "Note updated." : "Note created.", "success");
      setOpen(false);
    } catch (err) {
      if (newlyUploaded.length > 0) {
        const supabase = createClient();
        await supabase.storage.from("notes").remove(newlyUploaded);
      }
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(note: NoteRow) {
    setBusyId(note.id);
    const res = await toggleNotePublishAction(note.id, !note.is_published);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not update publish status.", "error");
      return;
    }
    toast(note.is_published ? "Note unpublished." : "Note published.", "success");
  }

  async function handleDelete(note: NoteRow) {
    if (
      !window.confirm(
        `Delete "${note.title_en}" and its PDF files? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusyId(note.id);
    const res = await deleteNoteAction(note.id);
    setBusyId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not delete note.", "error");
      return;
    }
    toast("Note and PDF files deleted.", "success");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notes</h1>
          <p className="text-sm text-slate-600">
            Upload bilingual study PDFs (up to 20 MB each). At least one PDF is
            required.
          </p>
        </div>
        <Button onClick={openCreate}>Add note</Button>
      </div>

      {notes.length === 0 ? (
        <EmptyState
          title="No notes yet"
          description="Upload your first study PDF for SSC, Banking, or Railway."
          action={<Button onClick={openCreate}>Add note</Button>}
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title &amp; Subject</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>PDFs</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notes.map((note) => (
              <TableRow key={note.id}>
                <TableCell>
                  <div className="font-medium text-slate-900">
                    {note.title_en}
                  </div>
                  <div className="text-xs text-slate-500">{note.title_hi}</div>
                  <div className="mt-1 text-xs text-slate-600">
                    Subject: {note.subject}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="accent">
                    {EXAM_CATEGORY_LABELS[note.category]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    {note.file_path_en ? (
                      <Badge variant="outline">EN PDF</Badge>
                    ) : null}
                    {note.file_path_hi ? (
                      <Badge variant="outline">HI PDF</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={note.is_published ? "success" : "default"}>
                    {note.is_published ? "Published" : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === note.id}
                      onClick={() => handleTogglePublish(note)}
                    >
                      {note.is_published ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busyId === note.id}
                      onClick={() => openEdit(note)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyId === note.id}
                      onClick={() => handleDelete(note)}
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
        onClose={() => {
          if (!saving) setOpen(false);
        }}
        title={form.id ? "Edit note" : "Add note"}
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
              label="Subject"
              required
              placeholder="e.g. Quantitative Aptitude"
              value={form.subject}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, subject: e.target.value }))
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
            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <label className="block text-sm font-medium text-slate-800">
                English PDF (max 20 MB)
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={saving}
                onChange={(e) =>
                  handleFileChange("en", e.target.files?.[0] ?? null)
                }
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
              />
              {form.file_path_en && !fileEn ? (
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Current PDF attached</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, file_path_en: null }))
                    }
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              {progressEn !== null ? (
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${progressEn}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Uploading EN PDF: {progressEn}%
                  </p>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <label className="block text-sm font-medium text-slate-800">
                Hindi PDF (max 20 MB)
              </label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={saving}
                onChange={(e) =>
                  handleFileChange("hi", e.target.files?.[0] ?? null)
                }
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
              />
              {form.file_path_hi && !fileHi ? (
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Current PDF attached</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, file_path_hi: null }))
                    }
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
              {progressHi !== null ? (
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${progressHi}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Uploading HI PDF: {progressHi}%
                  </p>
                </div>
              ) : null}
            </div>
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
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {form.id ? "Save changes" : "Create note"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
