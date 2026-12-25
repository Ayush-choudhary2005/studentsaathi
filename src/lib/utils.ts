import type { ExamCategory, Language } from "@/lib/database.types";

export const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export const EXAM_CATEGORY_LABELS: Record<ExamCategory, string> = {
  ssc: "SSC",
  banking: "Banking",
  railway: "Railway",
};

/**
 * Joins truthy CSS class names cleanly without external dependencies.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Normalizes a username to lowercase trimmed form.
 */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

/**
 * Converts a StudentSaathi username to the internal Supabase Auth email.
 * No real email is ever sent or shown to users.
 */
export function usernameToEmail(username: string): string {
  return `${normalizeUsername(username)}@users.studentsaathi.invalid`;
}

/**
 * Picks the `_en` or `_hi` field from a bilingual row, falling back to `_en`
 * when the Hindi value is empty or missing.
 */
export function localized<T extends object>(
  row: T,
  field: string,
  lang: Language
): string {
  const record = row as Record<string, unknown>;
  const hiKey = `${field}_hi`;
  const enKey = `${field}_en`;
  const hiVal = record[hiKey];
  const enVal = record[enKey];

  if (lang === "hi" && typeof hiVal === "string" && hiVal.trim().length > 0) {
    return hiVal;
  }
  return typeof enVal === "string" ? enVal : "";
}

/**
 * Formats a UTC ISO timestamp or YYYY-MM-DD date string in Asia/Kolkata (IST).
 */
export function formatIST(
  value: string | Date | null | undefined,
  options: { dateOnly?: boolean } = {}
): string {
  if (!value) return "—";

  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  if (options.dateOnly) {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Returns the current server epoch time in milliseconds.
 */
export function getServerNowMs(): number {
  return Date.now();
}
