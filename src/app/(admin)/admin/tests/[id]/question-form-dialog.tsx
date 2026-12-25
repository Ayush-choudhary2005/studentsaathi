"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";
import { saveQuestionsAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export interface QuestionWithAnswer {
  id: string;
  position: number;
  section: string;
  question_en: string;
  question_hi: string;
  option_a_en: string;
  option_a_hi: string;
  option_b_en: string;
  option_b_hi: string;
  option_c_en: string;
  option_c_hi: string;
  option_d_en: string;
  option_d_hi: string;
  image_path: string | null;
  correct_option: "A" | "B" | "C" | "D";
  explanation_en: string;
  explanation_hi: string;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function getImageExtension(file: File): string {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

interface QuestionFormState {
  id?: string;
  section: string;
  question_en: string;
  question_hi: string;
  option_a_en: string;
  option_a_hi: string;
  option_b_en: string;
  option_b_hi: string;
  option_c_en: string;
  option_c_hi: string;
  option_d_en: string;
  option_d_hi: string;
  correct_option: "A" | "B" | "C" | "D";
  explanation_en: string;
  explanation_hi: string;
  image_path: string | null;
}

const EMPTY_FORM: QuestionFormState = {
  section: "General",
  question_en: "",
  question_hi: "",
  option_a_en: "",
  option_a_hi: "",
  option_b_en: "",
  option_b_hi: "",
  option_c_en: "",
  option_c_hi: "",
  option_d_en: "",
  option_d_hi: "",
  correct_option: "A",
  explanation_en: "",
  explanation_hi: "",
  image_path: null,
};

export function QuestionFormDialog({
  testId,
  open,
  initial,
  onClose,
}: {
  testId: string;
  open: boolean;
  initial: QuestionWithAnswer | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = React.useState<QuestionFormState>(() =>
    initial
      ? {
          id: initial.id,
          section: initial.section,
          question_en: initial.question_en,
          question_hi: initial.question_hi,
          option_a_en: initial.option_a_en,
          option_a_hi: initial.option_a_hi,
          option_b_en: initial.option_b_en,
          option_b_hi: initial.option_b_hi,
          option_c_en: initial.option_c_en,
          option_c_hi: initial.option_c_hi,
          option_d_en: initial.option_d_en,
          option_d_hi: initial.option_d_hi,
          correct_option: initial.correct_option,
          explanation_en: initial.explanation_en,
          explanation_hi: initial.explanation_hi,
          image_path: initial.image_path,
        }
      : EMPTY_FORM
  );
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function copyEnglishToHindi() {
    setForm((prev) => ({
      ...prev,
      question_hi: prev.question_en,
      option_a_hi: prev.option_a_en,
      option_b_hi: prev.option_b_en,
      option_c_hi: prev.option_c_en,
      option_d_hi: prev.option_d_en,
      explanation_hi: prev.explanation_en,
    }));
    toast("Copied English fields to Hindi.", "info");
  }

  function handleImageSelect(file: File | null) {
    setError(null);
    if (!file) {
      setImageFile(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError("Question image must be PNG, JPEG, or WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Question image must be 2 MB or smaller.");
      return;
    }
    setImageFile(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    let nextImagePath = form.image_path;
    let newlyUploaded: string | null = null;
    let replacedPath: string | null = null;

    try {
      if (imageFile) {
        const supabase = createClient();
        const path = `${crypto.randomUUID()}.${getImageExtension(imageFile)}`;
        const { error: uploadError } = await supabase.storage
          .from("question-images")
          .upload(path, imageFile, {
            contentType: imageFile.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(uploadError.message || "Could not upload image.");
        }

        newlyUploaded = path;
        if (initial?.image_path && initial.image_path !== path) {
          replacedPath = initial.image_path;
        }
        nextImagePath = path;
      } else if (initial?.image_path && !form.image_path) {
        replacedPath = initial.image_path;
      }

      const res = await saveQuestionsAction({
        testId,
        questions: [
          {
            ...form,
            image_path: nextImagePath,
          },
        ],
        newlyUploadedImagePath: newlyUploaded,
        replacedImagePath: replacedPath,
      });

      if (!res.ok) {
        setError(res.error ?? "Could not save question.");
        return;
      }

      toast(form.id ? "Question updated." : "Question added.", "success");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save question.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={form.id ? "Edit question" : "Add question"}
      className="max-w-3xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:w-64">
            <Input
              label="Section"
              required
              value={form.section}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, section: e.target.value }))
              }
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copyEnglishToHindi}
          >
            Copy English to Hindi
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Textarea
            label="Question (English)"
            required
            value={form.question_en}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, question_en: e.target.value }))
            }
          />
          <Textarea
            label="Question (Hindi)"
            required
            value={form.question_hi}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, question_hi: e.target.value }))
            }
          />
        </div>

        {(["a", "b", "c", "d"] as const).map((opt) => {
          const upper = opt.toUpperCase();
          const enKey = `option_${opt}_en` as keyof QuestionFormState;
          const hiKey = `option_${opt}_hi` as keyof QuestionFormState;

          return (
            <div key={opt} className="grid gap-4 sm:grid-cols-2">
              <Input
                label={`Option ${upper} (English)`}
                required
                value={String(form[enKey] ?? "")}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [enKey]: e.target.value }))
                }
              />
              <Input
                label={`Option ${upper} (Hindi)`}
                required
                value={String(form[hiKey] ?? "")}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [hiKey]: e.target.value }))
                }
              />
            </div>
          );
        })}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Correct option"
            value={form.correct_option}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                correct_option: e.target.value as "A" | "B" | "C" | "D",
              }))
            }
          >
            <option value="A">Option A</option>
            <option value="B">Option B</option>
            <option value="C">Option C</option>
            <option value="D">Option D</option>
          </Select>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              Question image (optional, max 2 MB)
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={saving}
              onChange={(e) =>
                handleImageSelect(e.target.files?.[0] ?? null)
              }
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
            />
            {form.image_path && !imageFile ? (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Current image attached</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, image_path: null }))
                  }
                  className="text-red-600 hover:underline cursor-pointer"
                >
                  Remove image
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Textarea
            label="Explanation (English)"
            value={form.explanation_en}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, explanation_en: e.target.value }))
            }
          />
          <Textarea
            label="Explanation (Hindi)"
            value={form.explanation_hi}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, explanation_hi: e.target.value }))
            }
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {form.id ? "Save question" : "Add question"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
