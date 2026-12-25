"use client";

import * as React from "react";
import type { Database, ExamCategory, Language } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, localized } from "@/lib/utils";
import { getSignedNoteUrlAction } from "./actions";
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
import { Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

type NoteRow = Database["public"]["Tables"]["notes"]["Row"];

export function NotesBrowser({
  notes,
  initialLang,
}: {
  notes: NoteRow[];
  initialLang: Language;
}) {
  const { toast } = useToast();
  const [category, setCategory] = React.useState<"all" | ExamCategory>("all");
  const [subject, setSubject] = React.useState<string>("all");
  const [lang, setLang] = React.useState<Language>(initialLang);
  const [openingKey, setOpeningKey] = React.useState<string | null>(null);

  const subjects = React.useMemo(() => {
    const set = new Set<string>();
    for (const n of notes) {
      if (category === "all" || n.category === category) {
        set.add(n.subject);
      }
    }
    return Array.from(set).sort();
  }, [notes, category]);

  const filtered = React.useMemo(() => {
    return notes.filter((n) => {
      if (category !== "all" && n.category !== category) return false;
      if (subject !== "all" && n.subject !== subject) return false;
      return true;
    });
  }, [notes, category, subject]);

  async function handleOpenPdf(noteId: string, pdfLang: "en" | "hi") {
    const key = `${noteId}:${pdfLang}`;
    setOpeningKey(key);
    const res = await getSignedNoteUrlAction(noteId, pdfLang);
    setOpeningKey(null);

    if (!res.ok || !res.url) {
      toast(res.error ?? "Could not open PDF.", "error");
      return;
    }

    window.open(res.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Study Notes</h1>
          <p className="text-sm text-slate-600">
            Download or read bilingual PDF notes for SSC, Banking, and Railway.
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

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "ssc", "banking", "railway"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setSubject("all");
              }}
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

        <div className="w-full sm:w-60">
          <Select
            aria-label="Filter by subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No notes found"
          description="Published study notes matching your filters will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((note) => (
            <Card key={note.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent">
                    {EXAM_CATEGORY_LABELS[note.category]}
                  </Badge>
                  <span className="text-xs font-medium text-slate-500">
                    {note.subject}
                  </span>
                </div>
                <CardTitle className="mt-2">
                  {localized(note, "title", lang)}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 text-xs text-slate-500">
                Signed PDF link (valid for 10 minutes).
              </CardContent>
              <CardFooter className="flex flex-wrap gap-2">
                {note.file_path_en ? (
                  <Button
                    size="sm"
                    variant="primary"
                    loading={openingKey === `${note.id}:en`}
                    onClick={() => handleOpenPdf(note.id, "en")}
                  >
                    Open English PDF
                  </Button>
                ) : null}
                {note.file_path_hi ? (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={openingKey === `${note.id}:hi`}
                    onClick={() => handleOpenPdf(note.id, "hi")}
                  >
                    Open Hindi PDF
                  </Button>
                ) : null}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
