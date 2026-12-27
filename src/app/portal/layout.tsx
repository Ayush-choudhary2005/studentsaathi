import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { PortalHeader } from "@/components/portal-header";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser, getProfile } from "@/lib/auth";

async function ProfileName({ userId, fallback }: { userId: string; fallback: string }) {
  const profile = await getProfile(userId);
  return profile?.full_name?.trim() || fallback;
}

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Stream the profile name so the layout never holds up the page or its loading state.
  const fallback = user.fullName || user.email || "Account";
  const displayName = (
    <Suspense fallback={fallback}>
      <ProfileName userId={user.id} fallback={fallback} />
    </Suspense>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <PortalHeader displayName={displayName} email={user.email ?? ""} />
      <main className="flex-1 bg-tint py-10 sm:py-12">{children}</main>
      <SiteFooter />
    </div>
  );
}
