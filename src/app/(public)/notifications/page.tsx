import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Database, ExamCategory, Language } from "@/lib/database.types";
import { EXAM_CATEGORY_LABELS, formatIST, localized } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Notifications",
};

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

export default async function PublicNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; category?: string }>;
}) {
  const { lang: rawLang, category: rawCategory } = await searchParams;
  const hasSupabaseEnv = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  const current = hasSupabaseEnv ? await getCurrentUser() : null;
  const lang: Language =
    rawLang === "hi" || rawLang === "en"
      ? rawLang
      : current?.profile.preferred_language ?? "en";

  const selectedCategory: "all" | ExamCategory =
    rawCategory === "ssc" ||
    rawCategory === "banking" ||
    rawCategory === "railway"
      ? rawCategory
      : "all";

  let notifications: NotificationRow[] = [];

  if (hasSupabaseEnv) {
    const supabase = await createClient();

    if (current) {
      await supabase
        .from("profiles")
        .update({ notifications_seen_at: new Date().toISOString() })
        .eq("id", current.user.id);
    }

    let query = supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (selectedCategory !== "all") {
      query = query.or(`category.eq.${selectedCategory},category.is.null`);
    }

    const { data } = await query;
    notifications = data ?? [];
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">
            Latest recruitment alerts, admit cards, and portal announcements.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
          <Link
            href={`/notifications?lang=en${selectedCategory !== "all" ? `&category=${selectedCategory}` : ""}`}
            className={`rounded-md px-3 py-1.5 ${
              lang === "en"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            English
          </Link>
          <Link
            href={`/notifications?lang=hi${selectedCategory !== "all" ? `&category=${selectedCategory}` : ""}`}
            className={`rounded-md px-3 py-1.5 ${
              lang === "hi"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            हिन्दी
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "ssc", "banking", "railway"] as const).map((cat) => (
          <Link
            key={cat}
            href={`/notifications?lang=${lang}${cat !== "all" ? `&category=${cat}` : ""}`}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {cat === "all" ? "All" : EXAM_CATEGORY_LABELS[cat]}
          </Link>
        ))}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Updates and exam alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={item.category ? "accent" : "default"}>
                    {item.category
                      ? EXAM_CATEGORY_LABELS[item.category]
                      : "All Exams"}
                  </Badge>
                  <span className="text-xs text-slate-500">
                    {formatIST(item.created_at)}
                  </span>
                </div>
                <CardTitle className="mt-1">
                  {localized(item, "title", lang)}
                </CardTitle>
              </CardHeader>
              {localized(item, "body", lang) ? (
                <CardContent className="pt-0">
                  <p className="whitespace-pre-line text-sm text-slate-600">
                    {localized(item, "body", lang)}
                  </p>
                </CardContent>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
