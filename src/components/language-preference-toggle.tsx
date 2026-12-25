"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Language } from "@/lib/database.types";
import { updateLanguageAction } from "@/app/(student)/actions";
import { useToast } from "@/components/ui/toast";

export function LanguagePreferenceToggle({
  initialLang,
}: {
  initialLang: Language;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [lang, setLang] = React.useState<Language>(initialLang);
  const [saving, setSaving] = React.useState(false);

  async function handleSelect(next: Language) {
    if (next === lang || saving) return;
    setSaving(true);
    setLang(next);

    const res = await updateLanguageAction(next);
    setSaving(false);

    if (!res.ok) {
      setLang(lang);
      toast(res.error ?? "Could not save language preference.", "error");
      return;
    }

    toast(
      next === "hi"
        ? "Preferred language set to Hindi."
        : "Preferred language set to English.",
      "success"
    );
    router.refresh();
  }

  return (
    <div
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium"
      aria-label="Preferred language"
    >
      <button
        type="button"
        disabled={saving}
        onClick={() => handleSelect("en")}
        className={`rounded-md px-2.5 py-1 cursor-pointer ${
          lang === "en"
            ? "bg-white text-indigo-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        English
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => handleSelect("hi")}
        className={`rounded-md px-2.5 py-1 cursor-pointer ${
          lang === "hi"
            ? "bg-white text-indigo-600 shadow-xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
}
