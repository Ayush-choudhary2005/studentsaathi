import { revalidateTag, unstable_cache } from "next/cache";
import type { NoteItem } from "@/components/notes-list";
import type { NotificationItem } from "@/components/portal-feed";
import type { TestQuestionItem } from "@/components/test-runner";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Cached reads of published content, shared by every student.
 *
 * These use the secret key and so bypass RLS: always filter on is_published, never
 * select correct_option or explanation, and check getCurrentUser() in the calling page.
 * Queries throw on failure so that errors are never cached.
 */

export type ContentTag = "notifications" | "notes" | "tests";

export type TestListItem = {
  id: string;
  title: string;
  exam_category: string;
  description: string | null;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking: number;
  test_questions: Array<{ count: number }>;
};

type PublishedTest = Omit<TestListItem, "description" | "test_questions"> & {
  test_questions: TestQuestionItem[];
};

type Page<T> = { items: T[]; hasMore: boolean };

// Admin edits clear the cache immediately; this only bounds edits made directly in Supabase.
const REVALIDATE_SECONDS = 60;
const PAGE_SIZE = 100;
const MAX_ITEMS = 900; // Supabase returns at most 1000 rows per request by default.

/** Turns `?show=` into a safe multiple of PAGE_SIZE, which also bounds the cache keys. */
export function parseShow(value: string | string[] | undefined): number {
  const pages = Math.ceil(Number(value) / PAGE_SIZE);
  if (!Number.isFinite(pages) || pages < 1) return PAGE_SIZE;
  return Math.min(pages * PAGE_SIZE, MAX_ITEMS);
}

/** The next `?show=` value, or null when there is nothing older to load. */
export function nextShow(show: number, hasMore: boolean): number | null {
  return hasMore && show < MAX_ITEMS ? show + PAGE_SIZE : null;
}

function cachedList<T>(table: ContentTag, columns: string) {
  return unstable_cache(
    async (limit: number): Promise<Page<T>> => {
      const { data, error } = await createAdminClient()
        .from(table)
        .select(columns)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(limit + 1); // One extra row tells us whether older items exist.
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as T[];
      return { items: rows.slice(0, limit), hasMore: rows.length > limit };
    },
    ["published-list", table, columns],
    { tags: [table], revalidate: REVALIDATE_SECONDS },
  );
}

export const getPublishedNotifications = cachedList<NotificationItem>(
  "notifications",
  "id, board, category, title, detail, event_date, status, link_url",
);

export const getPublishedNotes = cachedList<NoteItem>(
  "notes",
  "id, title, exam_category, subject, description, drive_url",
);

export const getPublishedTests = cachedList<TestListItem>(
  "tests",
  "id, title, exam_category, description, duration_minutes, marks_per_question, negative_marking, test_questions(count)",
);

export const getPublishedTest = unstable_cache(
  async (id: string): Promise<PublishedTest | null> => {
    const { data, error } = await createAdminClient()
      .from("tests")
      .select(
        "id, title, exam_category, duration_minutes, marks_per_question, negative_marking, test_questions(id, question_order, question_text, question_text_hi, option_a, option_b, option_c, option_d)",
      )
      .eq("id", id)
      .eq("is_published", true)
      .order("question_order", { referencedTable: "test_questions", ascending: true })
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },
  ["published-test"],
  { tags: ["tests"], revalidate: REVALIDATE_SECONDS },
);

/** Call after an admin write so students see the change on their next request. */
export function refreshContent(tag: ContentTag) {
  revalidateTag(tag, { expire: 0 });
}
