import { NextResponse, type NextRequest } from "next/server";
import { isWithinLimit, visitorKey } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Generous, because a school or coaching centre can share one IP address.
const SIGNUP_LIMIT = { max: 20, windowSeconds: 60 * 60 };

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
    fullName?: string;
  } | null;

  const email = body?.email?.trim() ?? "";
  const password = body?.password ?? "";
  const fullName = body?.fullName?.trim() ?? "";

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const allowed = await isWithinLimit(visitorKey("signup", request), SIGNUP_LIMIT).catch((error) => {
    // Unlike admin login, a limiter outage should not stop students from joining.
    console.error(error);
    return true;
  });
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many accounts created from this network. Try again in an hour." },
      { status: 429 },
    );
  }

  const metadata = fullName ? { full_name: fullName } : {};
  const supabase = await createClient();

  // Needs a custom email (SMTP) provider in Supabase: the built-in one only emails your own team.
  if (process.env.REQUIRE_EMAIL_CONFIRMATION === "true") {
    // The browser's own address; nextUrl can be "localhost" behind a proxy.
    // Supabase only accepts addresses on the project's redirect allow list.
    const origin = request.headers.get("origin") ?? request.nextUrl.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata, emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, needsConfirmation: !data.session });
  }

  const { error: createError } = await createAdminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (createError) {
    return NextResponse.json({ error: createError.message }, { status: 400 });
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) {
    return NextResponse.json({ error: signInError.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
