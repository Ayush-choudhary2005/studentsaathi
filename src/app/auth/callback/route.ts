import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Where the link in the confirmation email lands. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let signedIn = false;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    signedIn = !error;
  }

  // Opening the link on another device confirms the email but cannot sign in there.
  // redirect() is relative, so visitors stay on the address they used, even behind a proxy.
  redirect(signedIn ? "/portal" : "/login");
}
