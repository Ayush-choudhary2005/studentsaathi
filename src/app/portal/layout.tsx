import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/portal-header";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const user = await getCurrentUser();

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
    user.fullName ||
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
