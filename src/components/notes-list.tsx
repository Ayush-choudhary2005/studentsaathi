"use client";

import { useMemo, useState } from "react";

export type NoteItem = {
  id: string;
  title: string;
  exam_category: string;
  subject: string;
  description: string | null;
  drive_url: string;
};

export function NotesList({ notes }: { notes: NoteItem[] }) {
  const [selectedExam, setSelectedExam] = useState<string>("All");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.exam_category)));
    return ["All", ...unique];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return notes.filter((note) => {
      const matchesExam = selectedExam === "All" || note.exam_category === selectedExam;
      if (!matchesExam) return false;
      if (!trimmed) return true;
      return (
        note.title.toLowerCase().includes(trimmed) ||
        note.subject.toLowerCase().includes(trimmed) ||
        (note.description?.toLowerCase().includes(trimmed) ?? false)
      );
    });
  }, [notes, selectedExam, query]);

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter notes by exam">
          {categories.map((category) => {
            const active = selectedExam === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedExam(category)}
                aria-pressed={active}
                className={`cursor-pointer border px-3.5 py-1.5 text-sm font-semibold transition-colors sm:text-base ${
                  active
                    ? "border-pen bg-pen text-white"
                    : "border-rose bg-white text-ink hover:border-pen hover:text-pen"
                }`}
              >
                {category === "All" ? "All exams" : category}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search notes or subject..."
          aria-label="Search notes"
          className="w-full border border-rose bg-white px-3.5 py-1.5 text-base text-ink focus:border-pen focus:outline-none sm:w-64"
        />
      </div>

      {filteredNotes.length === 0 ? (
        <div className="mt-5 border border-rose bg-white p-6">
          <p className="text-base text-soft">No matching notes found.</p>
        </div>
      ) : (
        <div className="mt-5 divide-y divide-rose border border-rose bg-white">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                  <span className="border border-rose bg-tint px-2 py-0.5 text-ink">
                    {note.exam_category}
                  </span>
                  <span className="border border-pen px-2 py-0.5 text-pen">{note.subject}</span>
                </div>
                <h2 className="mt-2 text-xl font-bold font-stretch-[85%] text-ink">
                  {note.title}
                </h2>
                {note.description && (
                  <p className="mt-1 text-base text-soft">{note.description}</p>
                )}
              </div>

              <div className="shrink-0">
                <a
                  href={note.drive_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-pen px-4 py-2 text-base font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Open PDF
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
