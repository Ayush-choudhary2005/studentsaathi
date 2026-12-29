import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { clearLimit, isWithinLimit, visitorKey } from "@/lib/rate-limit";

const WINDOW_SECONDS = 15 * 60;
const PER_VISITOR = { max: 5, windowSeconds: WINDOW_SECONDS };
// Also caps guesses spread across many IP addresses.
const EVERYONE = { max: 100, windowSeconds: WINDOW_SECONDS };

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    username?: unknown;
    password?: unknown;
  } | null;
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";

  try {
    // Count the attempt before checking the password, so guesses cannot be made for free.
    const key = visitorKey("admin-login", request);
    const allowed =
      (await isWithinLimit(key, PER_VISITOR)) && (await isWithinLimit("admin-login:all", EVERYONE));
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Try again in 15 minutes." },
        { status: 429, headers: { "Retry-After": String(WINDOW_SECONDS) } },
      );
    }

    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
    }

    const token = await createAdminSession();
    await clearLimit(key);

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_SECONDS,
    });
    return response;
  } catch (error) {
    // Refuse the login rather than allow unlimited guesses.
    console.error("Admin login failed. Has migration 0005_admin_security.sql been run?", error);
    return NextResponse.json({ error: "Admin login is unavailable right now." }, { status: 503 });
  }
}
