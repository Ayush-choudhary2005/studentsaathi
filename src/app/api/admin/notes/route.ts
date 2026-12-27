import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    exam_category?: string;
    subject?: string;
    description?: string | null;
    drive_url?: string;
    is_published?: boolean;
  } | null;

  if (
    !body?.title?.trim() ||
    !body?.exam_category?.trim() ||
    !body?.subject?.trim() ||
    !body?.drive_url?.trim()
  ) {
    return NextResponse.json(
      { error: "Title, exam category, subject, and Drive link are required." },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notes")
    .insert({
      title: body.title.trim(),
      exam_category: body.exam_category.trim(),
      subject: body.subject.trim(),
      description: body.description?.trim() || null,
      drive_url: body.drive_url.trim(),
      is_published: body.is_published ?? true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("notes");
  return NextResponse.json({ item: data });
}
