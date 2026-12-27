"use client";

import { useCallback, useEffect, useState } from "react";
import {
  downloadMcqCsvTemplate,
  parseMcqFile,
  type StagedQuestion,
} from "@/lib/mcq-import";

type Tab = "notifications" | "notes" | "tests";

type NotificationRow = {
  id: string;
  board: string;
  category: "Notification" | "Upcoming Exam" | "Result" | "Admit Card";
  title: string;
  detail: string;
  event_date: string;
  status: string;
  link_url: string | null;
  is_published: boolean;
};

type NoteRow = {
  id: string;
  title: string;
  exam_category: string;
  subject: string;
  description: string | null;
  drive_url: string;
  is_published: boolean;
};

type TestRow = {
  id: string;
  title: string;
  exam_category: string;
  description: string | null;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking: number;
  is_published: boolean;
  test_questions?: Array<{ count: number }>;
};

type QuestionRow = {
  id: string;
  test_id: string;
  question_order: number;
  question_text: string;
  question_text_hi: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: "A" | "B" | "C" | "D";
  explanation: string | null;
};

const fieldClass =
  "mt-1 block w-full border border-rose bg-white px-3 py-2 text-base text-ink focus:border-pen focus:outline-none";

const emptyNotification = {
  board: "SSC",
  category: "Notification" as NotificationRow["category"],
  title: "",
  detail: "",
  event_date: "",
  status: "Open",
  link_url: "",
  is_published: true,
};

const emptyNote = {
  title: "",
  exam_category: "SSC",
  subject: "",
  description: "",
  drive_url: "",
  is_published: true,
};

const emptyTest = {
  title: "",
  exam_category: "SSC",
  description: "",
  duration_minutes: 15,
  marks_per_question: 1,
  negative_marking: 0.25,
  is_published: true,
};

const emptyQuestion = {
  question_text: "",
  question_text_hi: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A" as "A" | "B" | "C" | "D",
  explanation: "",
};

export function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("notifications");
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [editingNotifId, setEditingNotifId] = useState<string | null>(null);
  const [notifForm, setNotifForm] = useState(emptyNotification);

  // Notes state
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteForm, setNoteForm] = useState(emptyNote);

  // Tests & Questions state
  const [tests, setTests] = useState<TestRow[]>([]);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testForm, setTestForm] = useState(emptyTest);
  const [stagedQuestions, setStagedQuestions] = useState<StagedQuestion[]>([]);
  const [inlineQForm, setInlineQForm] = useState(emptyQuestion);
  const [showInlineQ, setShowInlineQ] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [questionForm, setQuestionForm] = useState(emptyQuestion);

  const loadNotifications = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/admin/notifications");
    if (res.ok) {
      const data = (await res.json()) as { items: NotificationRow[] };
      setNotifications(data.items);
    }
  }, []);

  const loadNotes = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/admin/notes");
    if (res.ok) {
      const data = (await res.json()) as { items: NoteRow[] };
      setNotes(data.items);
    }
  }, []);

  const loadTests = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/admin/tests");
    if (res.ok) {
      const data = (await res.json()) as { items: TestRow[] };
      setTests(data.items);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial admin data load on mount
    void Promise.all([loadNotifications(), loadNotes(), loadTests()]);
  }, [loadNotifications, loadNotes, loadTests]);

  async function loadQuestions(testId: string) {
    setActiveTestId(testId);
    setEditingQuestionId(null);
    setQuestionForm(emptyQuestion);
    const res = await fetch(`/api/admin/tests/${testId}`);
    if (res.ok) {
      const data = (await res.json()) as { questions: QuestionRow[] };
      setQuestions(data.questions);
    }
  }

  function flash(message: string) {
    setError(null);
    setBanner(message);
  }

  // ---- Notifications handlers ----
  async function handleNotifSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const url = editingNotifId
      ? `/api/admin/notifications/${editingNotifId}`
      : "/api/admin/notifications";
    const method = editingNotifId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notifForm),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setError(data?.error ?? "Failed to save notification.");
      return;
    }
    setNotifForm(emptyNotification);
    setEditingNotifId(null);
    flash(editingNotifId ? "Notification updated." : "Notification added.");
    await loadNotifications();
  }

  async function handleNotifDelete(id: string) {
    const res = await fetch(`/api/admin/notifications/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Notification deleted.");
      await loadNotifications();
    }
  }

  async function handleNotifToggle(item: NotificationRow) {
    const res = await fetch(`/api/admin/notifications/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !item.is_published }),
    });
    if (res.ok) await loadNotifications();
  }

  // ---- Notes handlers ----
  async function handleNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const url = editingNoteId ? `/api/admin/notes/${editingNoteId}` : "/api/admin/notes";
    const method = editingNoteId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(noteForm),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setError(data?.error ?? "Failed to save note.");
      return;
    }
    setNoteForm(emptyNote);
    setEditingNoteId(null);
    flash(editingNoteId ? "Note updated." : "Note added.");
    await loadNotes();
  }

  async function handleNoteDelete(id: string) {
    const res = await fetch(`/api/admin/notes/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Note deleted.");
      await loadNotes();
    }
  }

  async function handleNoteToggle(item: NoteRow) {
    const res = await fetch(`/api/admin/notes/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !item.is_published }),
    });
    if (res.ok) await loadNotes();
  }

  // ---- Tests handlers ----
  async function handleStageFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const { rows, errors } = await parseMcqFile(file);
    setImportErrors(errors);
    if (rows.length > 0) {
      setStagedQuestions((prev) => [...prev, ...rows]);
      flash(`Loaded ${rows.length} MCQ(s) from ${file.name}.`);
    }
  }

  function handleAddInlineQuestion() {
    if (
      !inlineQForm.question_text.trim() ||
      !inlineQForm.option_a.trim() ||
      !inlineQForm.option_b.trim() ||
      !inlineQForm.option_c.trim() ||
      !inlineQForm.option_d.trim()
    ) {
      setError("Fill in question text and all 4 options before adding.");
      return;
    }

    setStagedQuestions((prev) => [...prev, { ...inlineQForm }]);
    setInlineQForm(emptyQuestion);
    setShowInlineQ(false);
    setError(null);
  }

  async function handleBulkUploadToExistingTest(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeTestId) return;

    const { rows, errors } = await parseMcqFile(file);
    setImportErrors(errors);
    if (rows.length === 0) return;

    const res = await fetch(`/api/admin/tests/${activeTestId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: rows }),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setError(data?.error ?? "Bulk import failed.");
      return;
    }

    flash(`Imported ${rows.length} MCQ(s) from ${file.name}.`);
    await Promise.all([loadQuestions(activeTestId), loadTests()]);
  }

  async function handleTestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const url = editingTestId ? `/api/admin/tests/${editingTestId}` : "/api/admin/tests";
    const method = editingTestId ? "PATCH" : "POST";

    const payload = editingTestId ? testForm : { ...testForm, questions: stagedQuestions };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setError(data?.error ?? "Failed to save test.");
      return;
    }
    setTestForm(emptyTest);
    setEditingTestId(null);
    setStagedQuestions([]);
    setImportErrors([]);
    setShowInlineQ(false);
    flash(editingTestId ? "Test updated." : "Test created with MCQs.");
    await loadTests();
  }

  async function handleTestDelete(id: string) {
    const res = await fetch(`/api/admin/tests/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (activeTestId === id) {
        setActiveTestId(null);
        setQuestions([]);
      }
      flash("Test deleted.");
      await loadTests();
    }
  }

  async function handleTestToggle(item: TestRow) {
    const res = await fetch(`/api/admin/tests/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !item.is_published }),
    });
    if (res.ok) await loadTests();
  }

  // ---- Questions handlers ----
  async function handleQuestionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTestId) return;
    setError(null);

    const url = editingQuestionId
      ? `/api/admin/questions/${editingQuestionId}`
      : `/api/admin/tests/${activeTestId}/questions`;
    const method = editingQuestionId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(questionForm),
    });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) {
      setError(data?.error ?? "Failed to save question.");
      return;
    }
    setQuestionForm(emptyQuestion);
    setEditingQuestionId(null);
    flash(editingQuestionId ? "Question updated." : "Question added.");
    await Promise.all([loadQuestions(activeTestId), loadTests()]);
  }

  async function handleQuestionDelete(questionId: string) {
    if (!activeTestId) return;
    const res = await fetch(`/api/admin/questions/${questionId}`, { method: "DELETE" });
    if (res.ok) {
      flash("Question deleted.");
      await Promise.all([loadQuestions(activeTestId), loadTests()]);
    }
  }

  const activeTest = tests.find((t) => t.id === activeTestId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {(
          [
            { id: "notifications", label: `Notifications (${notifications.length})` },
            { id: "notes", label: `Notes (${notes.length})` },
            { id: "tests", label: `Tests & MCQs (${tests.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`cursor-pointer border px-4 py-2 text-base font-semibold transition-colors ${
              tab === item.id
                ? "border-pen bg-pen text-white"
                : "border-rose bg-white text-ink hover:border-pen hover:text-pen"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {banner && (
        <p role="status" className="border border-pen bg-white px-4 py-2.5 text-base text-pen">
          {banner}
        </p>
      )}
      {error && (
        <p role="alert" className="border border-rose bg-white px-4 py-2.5 text-base text-rose">
          {error}
        </p>
      )}

      {tab === "notifications" && (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <form
            onSubmit={handleNotifSubmit}
            className="space-y-3 border border-rose bg-white p-5"
          >
            <h2 className="text-xl font-bold">
              {editingNotifId ? "Edit notification" : "Add notification"}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold">
                Board
                <input
                  required
                  value={notifForm.board}
                  onChange={(e) => setNotifForm({ ...notifForm, board: e.target.value })}
                  placeholder="SSC / Banking / Railway"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Category
                <select
                  value={notifForm.category}
                  onChange={(e) =>
                    setNotifForm({
                      ...notifForm,
                      category: e.target.value as NotificationRow["category"],
                    })
                  }
                  className={fieldClass}
                >
                  <option value="Notification">Notification</option>
                  <option value="Upcoming Exam">Upcoming Exam</option>
                  <option value="Result">Result</option>
                  <option value="Admit Card">Admit Card</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Title
              <input
                required
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold">
              Details
              <textarea
                required
                rows={2}
                value={notifForm.detail}
                onChange={(e) => setNotifForm({ ...notifForm, detail: e.target.value })}
                className={fieldClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold">
                Date / Deadline
                <input
                  required
                  value={notifForm.event_date}
                  onChange={(e) => setNotifForm({ ...notifForm, event_date: e.target.value })}
                  placeholder="Exam: 18 Jan 2027"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Status
                <input
                  required
                  value={notifForm.status}
                  onChange={(e) => setNotifForm({ ...notifForm, status: e.target.value })}
                  placeholder="Open / Upcoming"
                  className={fieldClass}
                />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Official Link (optional)
              <input
                type="url"
                value={notifForm.link_url}
                onChange={(e) => setNotifForm({ ...notifForm, link_url: e.target.value })}
                placeholder="https://..."
                className={fieldClass}
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={notifForm.is_published}
                onChange={(e) => setNotifForm({ ...notifForm, is_published: e.target.checked })}
              />
              Published on portal
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white"
              >
                {editingNotifId ? "Save changes" : "Add notification"}
              </button>
              {editingNotifId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNotifId(null);
                    setNotifForm(emptyNotification);
                  }}
                  className="cursor-pointer border border-rose px-3 py-2 text-base"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="divide-y divide-rose border border-rose bg-white">
            {notifications.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase">
                    <span className="border border-rose bg-tint px-2 py-0.5">{item.board}</span>
                    <span className="border border-pen px-2 py-0.5 text-pen">{item.category}</span>
                    {!item.is_published && (
                      <span className="border border-ink px-2 py-0.5 text-soft">Draft</span>
                    )}
                  </div>
                  <p className="mt-1.5 font-bold">{item.title}</p>
                  <p className="text-sm text-soft">
                    {item.status} · {item.event_date}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNotifId(item.id);
                      setNotifForm({
                        board: item.board,
                        category: item.category,
                        title: item.title,
                        detail: item.detail,
                        event_date: item.event_date,
                        status: item.status,
                        link_url: item.link_url ?? "",
                        is_published: item.is_published,
                      });
                    }}
                    className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNotifToggle(item)}
                    className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                  >
                    {item.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNotifDelete(item.id)}
                    className="cursor-pointer border border-rose px-2.5 py-1 text-rose hover:bg-tint"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "notes" && (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <form onSubmit={handleNoteSubmit} className="space-y-3 border border-rose bg-white p-5">
            <h2 className="text-xl font-bold">{editingNoteId ? "Edit note" : "Add PDF note"}</h2>
            <label className="block text-sm font-semibold">
              Title
              <input
                required
                value={noteForm.title}
                onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                className={fieldClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-semibold">
                Exam Category
                <input
                  required
                  value={noteForm.exam_category}
                  onChange={(e) => setNoteForm({ ...noteForm, exam_category: e.target.value })}
                  placeholder="SSC / Banking / Railway"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Subject
                <input
                  required
                  value={noteForm.subject}
                  onChange={(e) => setNoteForm({ ...noteForm, subject: e.target.value })}
                  placeholder="Quantitative Aptitude"
                  className={fieldClass}
                />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Google Drive PDF Link
              <input
                required
                type="url"
                value={noteForm.drive_url}
                onChange={(e) => setNoteForm({ ...noteForm, drive_url: e.target.value })}
                placeholder="https://drive.google.com/..."
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-semibold">
              Description (optional)
              <textarea
                rows={2}
                value={noteForm.description}
                onChange={(e) => setNoteForm({ ...noteForm, description: e.target.value })}
                className={fieldClass}
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={noteForm.is_published}
                onChange={(e) => setNoteForm({ ...noteForm, is_published: e.target.checked })}
              />
              Published on portal
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white"
              >
                {editingNoteId ? "Save changes" : "Add note"}
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteForm(emptyNote);
                  }}
                  className="cursor-pointer border border-rose px-3 py-2 text-base"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="divide-y divide-rose border border-rose bg-white">
            {notes.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase">
                    <span className="border border-rose bg-tint px-2 py-0.5">
                      {item.exam_category}
                    </span>
                    <span className="border border-pen px-2 py-0.5 text-pen">{item.subject}</span>
                    {!item.is_published && (
                      <span className="border border-ink px-2 py-0.5 text-soft">Draft</span>
                    )}
                  </div>
                  <p className="mt-1.5 font-bold">{item.title}</p>
                  <p className="truncate text-sm text-soft">{item.drive_url}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(item.id);
                      setNoteForm({
                        title: item.title,
                        exam_category: item.exam_category,
                        subject: item.subject,
                        description: item.description ?? "",
                        drive_url: item.drive_url,
                        is_published: item.is_published,
                      });
                    }}
                    className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNoteToggle(item)}
                    className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                  >
                    {item.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleNoteDelete(item.id)}
                    className="cursor-pointer border border-rose px-2.5 py-1 text-rose hover:bg-tint"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tests" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <form onSubmit={handleTestSubmit} className="space-y-3 border border-rose bg-white p-5">
              <h2 className="text-xl font-bold">
                {editingTestId ? "Edit test" : "Create test"}
              </h2>
              <label className="block text-sm font-semibold">
                Title
                <input
                  required
                  value={testForm.title}
                  onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Exam Category
                <input
                  required
                  value={testForm.exam_category}
                  onChange={(e) => setTestForm({ ...testForm, exam_category: e.target.value })}
                  placeholder="SSC / Banking / Railway"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold">
                Description (optional)
                <textarea
                  rows={2}
                  value={testForm.description}
                  onChange={(e) => setTestForm({ ...testForm, description: e.target.value })}
                  className={fieldClass}
                />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="block text-xs font-semibold">
                  Mins
                  <input
                    type="number"
                    min={1}
                    required
                    value={testForm.duration_minutes}
                    onChange={(e) =>
                      setTestForm({ ...testForm, duration_minutes: Number(e.target.value) })
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  +Marks
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    required
                    value={testForm.marks_per_question}
                    onChange={(e) =>
                      setTestForm({ ...testForm, marks_per_question: Number(e.target.value) })
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  -Negative
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    required
                    value={testForm.negative_marking}
                    onChange={(e) =>
                      setTestForm({ ...testForm, negative_marking: Number(e.target.value) })
                    }
                    className={fieldClass}
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={testForm.is_published}
                  onChange={(e) => setTestForm({ ...testForm, is_published: e.target.checked })}
                />
                Published on portal
              </label>

              {!editingTestId && (
                <div className="space-y-3 border-t border-rose pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold">
                      MCQs ({stagedQuestions.length} staged)
                    </span>
                    <button
                      type="button"
                      onClick={downloadMcqCsvTemplate}
                      className="cursor-pointer text-xs font-semibold text-pen underline underline-offset-4"
                    >
                      Download CSV template
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer border border-rose bg-tint px-3 py-1.5 text-xs font-semibold text-ink hover:border-pen">
                      Upload CSV / Excel
                      <input
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        onChange={(e) => void handleStageFileUpload(e)}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowInlineQ((v) => !v)}
                      className="cursor-pointer border border-rose bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-pen"
                    >
                      {showInlineQ ? "Hide MCQ form" : "+ Add Question"}
                    </button>
                  </div>

                  {importErrors.length > 0 && (
                    <div className="border border-rose bg-tint p-2.5 text-xs text-rose">
                      {importErrors.map((errMsg, idx) => (
                        <p key={idx}>{errMsg}</p>
                      ))}
                    </div>
                  )}

                  {showInlineQ && (
                    <div className="space-y-2 border border-rose bg-tint/50 p-3">
                      <textarea
                        rows={2}
                        placeholder="Question (English)"
                        value={inlineQForm.question_text}
                        onChange={(e) =>
                          setInlineQForm({ ...inlineQForm, question_text: e.target.value })
                        }
                        className={fieldClass}
                      />
                      <textarea
                        rows={2}
                        placeholder="Question (Hindi, optional)"
                        value={inlineQForm.question_text_hi}
                        onChange={(e) =>
                          setInlineQForm({ ...inlineQForm, question_text_hi: e.target.value })
                        }
                        className={fieldClass}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          placeholder="Option A"
                          value={inlineQForm.option_a}
                          onChange={(e) =>
                            setInlineQForm({ ...inlineQForm, option_a: e.target.value })
                          }
                          className={fieldClass}
                        />
                        <input
                          placeholder="Option B"
                          value={inlineQForm.option_b}
                          onChange={(e) =>
                            setInlineQForm({ ...inlineQForm, option_b: e.target.value })
                          }
                          className={fieldClass}
                        />
                        <input
                          placeholder="Option C"
                          value={inlineQForm.option_c}
                          onChange={(e) =>
                            setInlineQForm({ ...inlineQForm, option_c: e.target.value })
                          }
                          className={fieldClass}
                        />
                        <input
                          placeholder="Option D"
                          value={inlineQForm.option_d}
                          onChange={(e) =>
                            setInlineQForm({ ...inlineQForm, option_d: e.target.value })
                          }
                          className={fieldClass}
                        />
                      </div>
                      <div className="grid grid-cols-[110px_1fr] gap-2">
                        <select
                          value={inlineQForm.correct_option}
                          onChange={(e) =>
                            setInlineQForm({
                              ...inlineQForm,
                              correct_option: e.target.value as "A" | "B" | "C" | "D",
                            })
                          }
                          className={fieldClass}
                        >
                          <option value="A">Ans: A</option>
                          <option value="B">Ans: B</option>
                          <option value="C">Ans: C</option>
                          <option value="D">Ans: D</option>
                        </select>
                        <input
                          placeholder="Explanation (optional)"
                          value={inlineQForm.explanation}
                          onChange={(e) =>
                            setInlineQForm({ ...inlineQForm, explanation: e.target.value })
                          }
                          className={fieldClass}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddInlineQuestion}
                        className="cursor-pointer bg-pen px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Add to test
                      </button>
                    </div>
                  )}

                  {stagedQuestions.length > 0 && (
                    <div className="max-h-48 divide-y divide-rose overflow-y-auto border border-rose">
                      {stagedQuestions.map((sq, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 p-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {idx + 1}. {sq.question_text}
                            </p>
                            <p className="text-soft">Ans: {sq.correct_option}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setStagedQuestions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="shrink-0 cursor-pointer text-rose underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white"
                >
                  {editingTestId
                    ? "Save changes"
                    : stagedQuestions.length > 0
                      ? `Create test (${stagedQuestions.length} MCQs)`
                      : "Create test"}
                </button>
                {editingTestId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTestId(null);
                      setTestForm(emptyTest);
                    }}
                    className="cursor-pointer border border-rose px-3 py-2 text-base"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="divide-y divide-rose border border-rose bg-white">
              {tests.map((item) => {
                const count = item.test_questions?.[0]?.count ?? 0;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase">
                        <span className="border border-rose bg-tint px-2 py-0.5">
                          {item.exam_category}
                        </span>
                        {!item.is_published && (
                          <span className="border border-ink px-2 py-0.5 text-soft">Draft</span>
                        )}
                      </div>
                      <p className="mt-1.5 font-bold">{item.title}</p>
                      <p className="text-sm text-soft">
                        {count} MCQs · {item.duration_minutes} mins · +{item.marks_per_question} / -
                        {item.negative_marking}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => void loadQuestions(item.id)}
                        className="cursor-pointer bg-pen px-2.5 py-1 font-semibold text-white"
                      >
                        Manage MCQs
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTestId(item.id);
                          setTestForm({
                            title: item.title,
                            exam_category: item.exam_category,
                            description: item.description ?? "",
                            duration_minutes: item.duration_minutes,
                            marks_per_question: Number(item.marks_per_question),
                            negative_marking: Number(item.negative_marking),
                            is_published: item.is_published,
                          });
                        }}
                        className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTestToggle(item)}
                        className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                      >
                        {item.is_published ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTestDelete(item.id)}
                        className="cursor-pointer border border-rose px-2.5 py-1 text-rose hover:bg-tint"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {activeTest && (
            <div className="border border-pen bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose pb-3">
                <h2 className="text-xl font-bold">
                  MCQs for: {activeTest.title} ({questions.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadMcqCsvTemplate}
                    className="cursor-pointer text-xs font-semibold text-pen underline underline-offset-4"
                  >
                    Download CSV template
                  </button>
                  <label className="cursor-pointer border border-rose bg-tint px-3 py-1 text-sm font-semibold text-ink hover:border-pen">
                    Bulk Upload CSV / Excel
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) => void handleBulkUploadToExistingTest(e)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTestId(null);
                      setQuestions([]);
                    }}
                    className="cursor-pointer border border-rose px-3 py-1 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-6 lg:grid-cols-[400px_1fr]">
                <form onSubmit={handleQuestionSubmit} className="space-y-3 border border-rose p-4">
                  <h3 className="text-lg font-bold">
                    {editingQuestionId ? "Edit MCQ" : "Add MCQ"}
                  </h3>
                  <label className="block text-sm font-semibold">
                    Question (English)
                    <textarea
                      required
                      rows={2}
                      value={questionForm.question_text}
                      onChange={(e) =>
                        setQuestionForm({ ...questionForm, question_text: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Question (Hindi, optional)
                    <textarea
                      rows={2}
                      value={questionForm.question_text_hi}
                      onChange={(e) =>
                        setQuestionForm({ ...questionForm, question_text_hi: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block text-xs font-semibold">
                      Option A
                      <input
                        required
                        value={questionForm.option_a}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, option_a: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs font-semibold">
                      Option B
                      <input
                        required
                        value={questionForm.option_b}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, option_b: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs font-semibold">
                      Option C
                      <input
                        required
                        value={questionForm.option_c}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, option_c: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs font-semibold">
                      Option D
                      <input
                        required
                        value={questionForm.option_d}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, option_d: e.target.value })
                        }
                        className={fieldClass}
                      />
                    </label>
                  </div>
                  <label className="block text-sm font-semibold">
                    Correct Option
                    <select
                      value={questionForm.correct_option}
                      onChange={(e) =>
                        setQuestionForm({
                          ...questionForm,
                          correct_option: e.target.value as "A" | "B" | "C" | "D",
                        })
                      }
                      className={fieldClass}
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Explanation (optional)
                    <textarea
                      rows={2}
                      value={questionForm.explanation}
                      onChange={(e) =>
                        setQuestionForm({ ...questionForm, explanation: e.target.value })
                      }
                      className={fieldClass}
                    />
                  </label>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white"
                    >
                      {editingQuestionId ? "Save MCQ" : "Add MCQ"}
                    </button>
                    {editingQuestionId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestionId(null);
                          setQuestionForm(emptyQuestion);
                        }}
                        className="cursor-pointer border border-rose px-3 py-2 text-base"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-rose border border-rose">
                  {questions.length === 0 ? (
                    <p className="p-4 text-base text-soft">No questions added to this test yet.</p>
                  ) : (
                    questions.map((q, index) => (
                      <div key={q.id} className="flex items-start justify-between gap-4 p-4">
                        <div>
                          <p className="text-sm font-bold text-pen">
                            Q{index + 1} · Answer: {q.correct_option}
                          </p>
                          <p className="mt-1 font-medium">{q.question_text}</p>
                          <p className="mt-1 text-xs text-soft">
                            A: {q.option_a} | B: {q.option_b} | C: {q.option_c} | D: {q.option_d}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2 text-sm">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestionId(q.id);
                              setQuestionForm({
                                question_text: q.question_text,
                                question_text_hi: q.question_text_hi ?? "",
                                option_a: q.option_a,
                                option_b: q.option_b,
                                option_c: q.option_c,
                                option_d: q.option_d,
                                correct_option: q.correct_option,
                                explanation: q.explanation ?? "",
                              });
                            }}
                            className="cursor-pointer border border-rose px-2.5 py-1 hover:border-pen"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleQuestionDelete(q.id)}
                            className="cursor-pointer border border-rose px-2.5 py-1 text-rose hover:bg-tint"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
