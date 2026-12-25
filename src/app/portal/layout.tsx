import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/portal-header";
import { SiteFooter } from "@/components/site-footer";
import { createClient } from "@/lib/supabase/server";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.full_name?.trim() ||
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email ||
    "Account";

  return (
    <div className="flex min-h-screen flex-col">
      <PortalHeader displayName={displayName} email={user.email ?? ""} />
      <main className="flex-1 bg-tint py-10 sm:py-12">{children}</main>
      <SiteFooter />
    </div>
  );
}
