import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, endAdminSession } from "@/lib/admin-auth";

export async function POST() {
  const token = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;

  try {
    await endAdminSession(token);
  } catch (error) {
    // Keep the cookie so the admin can see they are still signed in and try again.
    console.error(error);
    return NextResponse.json({ error: "Could not sign out. Try again." }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  return response;
}
