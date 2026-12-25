"use client";

import * as React from "react";
import Link from "next/link";
import type { Database, ExamCategory } from "@/lib/database.types";
import {
  deleteQuestionAction,
  saveTestSettingsAction,
  toggleTestPublishAction,
} from "../actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  QuestionFormDialog,
  type QuestionWithAnswer,
} from "./question-form-dialog";
import { CsvImportDialog } from "./csv-import-dialog";

type TestRow = Database["public"]["Tables"]["tests"]["Row"];

export function TestDetailManager({
  test,
  questions,
  attemptCount,
}: {
  test: TestRow;
  questions: QuestionWithAnswer[];
  attemptCount: number;
}) {
  const { toast } = useToast();

  const [category, setCategory] = React.useState<ExamCategory>(test.category);
  const [titleEn, setTitleEn] = React.useState(test.title_en);
  const [titleHi, setTitleHi] = React.useState(test.title_hi);
  const [duration, setDuration] = React.useState(String(test.duration_minutes));
  const [marks, setMarks] = React.useState(String(test.marks_per_question));
  const [negative, setNegative] = React.useState(String(test.negative_marks));
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const [questionDialogOpen, setQuestionDialogOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] =
    React.useState<QuestionWithAnswer | null>(null);
  const [csvOpen, setCsvOpen] = React.useState(false);

  const hasAttempts = attemptCount > 0;
  const questionsLocked = test.is_published || hasAttempts;
  const cannotPublish = !test.is_published && questions.length === 0;

  async function handleSaveSettings(event: React.FormEvent) {
    event.preventDefault();
    setSavingSettings(true);

    const res = await saveTestSettingsAction({
      id: test.id,
      category,
      title_en: titleEn,
      title_hi: titleHi,
      duration_minutes: hasAttempts ? test.duration_minutes : Number(duration),
      marks_per_question: hasAttempts ? test.marks_per_question : Number(marks),
      negative_marks: hasAttempts ? test.negative_marks : Number(negative),
    });

    setSavingSettings(false);

    if (!res.ok) {
      toast(res.error ?? "Could not save settings.", "error");
      return;
    }

    toast("Test settings saved.", "success");
  }

  async function handleTogglePublish() {
    setPublishing(true);
    const res = await toggleTestPublishAction(test.id, !test.is_published);
    setPublishing(false);

    if (!res.ok) {
      toast(res.error ?? "Could not update publish status.", "error");
      return;
    }
    toast(test.is_published ? "Test unpublished." : "Test published.", "success");
  }

  async function handleDeleteQuestion(q: QuestionWithAnswer) {
    if (
      !window.confirm(
        `Delete question #${q.position}? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(q.id);
    const res = await deleteQuestionAction(test.id, q.id);
    setDeletingId(null);

    if (!res.ok) {
      toast(res.error ?? "Could not delete question.", "error");
      return;
    }
    toast("Question deleted.", "success");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/tests"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            ← Back to tests
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">
              {test.title_en}
            </h1>
            <Badge variant={test.is_published ? "success" : "default"}>
              {test.is_published ? "Published" : "Draft"}
            </Badge>
            {hasAttempts ? (
              <Badge variant="warning">
                {attemptCount} attempt{attemptCount === 1 ? "" : "s"}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <Button
            variant={test.is_published ? "outline" : "primary"}
            loading={publishing}
            disabled={cannotPublish}
            onClick={handleTogglePublish}
          >
            {test.is_published ? "Unpublish test" : "Publish test"}
          </Button>
          {cannotPublish ? (
            <span className="text-xs text-slate-500">
              Add at least 1 question to publish.
            </span>
          ) : null}
        </div>
      </div>

      {/* Test Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Test settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExamCategory)}
              >
                <option value="ssc">SSC</option>
                <option value="banking">Banking</option>
                <option value="railway">Railway</option>
              </Select>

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
                label="Duration (minutes)"
                type="number"
                min={1}
                max={300}
                required
                disabled={hasAttempts}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                helperText={
                  hasAttempts
                    ? "Locked after the first student attempt."
                    : undefined
                }
              />
              <Input
                label="Marks per question"
                type="number"
                step="0.01"
                min="0.01"
                required
                disabled={hasAttempts}
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                helperText={
                  hasAttempts
                    ? "Locked after the first student attempt."
                    : undefined
                }
              />
              <Input
                label="Negative marks"
                type="number"
                step="0.01"
                min="0"
                required
                disabled={hasAttempts}
                value={negative}
                onChange={(e) => setNegative(e.target.value)}
                helperText={
                  hasAttempts
                    ? "Locked after the first student attempt."
                    : undefined
                }
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingSettings}>
                Save settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Questions Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Questions ({questions.length})
            </h2>
            <p className="text-xs text-slate-600">
              {questionsLocked
                ? "Adding or deleting questions is disabled because this test is published or has attempts. You can still edit questions and answer keys (existing results will re-score)."
                : "Add questions individually or import up to 200 rows from a UTF-8 CSV."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={questionsLocked}
              title={
                questionsLocked
                  ? "Unpublish a test with zero attempts to import CSV."
                  : undefined
              }
              onClick={() => setCsvOpen(true)}
            >
              Import CSV
            </Button>
            <Button
              disabled={questionsLocked}
              title={
                questionsLocked
                  ? "Unpublish a test with zero attempts to add questions."
                  : undefined
              }
              onClick={() => {
                setEditingQuestion(null);
                setQuestionDialogOpen(true);
              }}
            >
              Add question
            </Button>
          </div>
        </div>

        {questions.length === 0 ? (
          <EmptyState
            title="No questions yet"
            description="Add your first question or import from CSV to make this test ready to publish."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Question</TableHead>
                <TableHead>Answer</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questions.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="text-xs font-medium text-slate-500">
                    {q.position}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {q.section}
                  </TableCell>
                  <TableCell>
                    <div className="whitespace-pre-line font-medium text-slate-900">
                      {q.question_en}
                    </div>
                    <div className="mt-0.5 whitespace-pre-line text-xs text-slate-500">
                      {q.question_hi}
                    </div>
                    {q.image_path ? (
                      <Badge variant="outline" className="mt-1">
                        Has image
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant="accent">{q.correct_option}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingQuestion(q);
                          setQuestionDialogOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={questionsLocked || deletingId === q.id}
                        title={
                          questionsLocked
                            ? "Cannot delete questions once published or attempted."
                            : undefined
                        }
                        onClick={() => handleDeleteQuestion(q)}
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
      </div>

      {questionDialogOpen ? (
        <QuestionFormDialog
          key={editingQuestion?.id ?? "new"}
          testId={test.id}
          open={questionDialogOpen}
          initial={editingQuestion}
          onClose={() => setQuestionDialogOpen(false)}
        />
      ) : null}

      {csvOpen ? (
        <CsvImportDialog
          testId={test.id}
          open={csvOpen}
          onClose={() => setCsvOpen(false)}
        />
      ) : null}
    </div>
  );
}
