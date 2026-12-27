import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const fullName =
    profile?.full_name?.trim() ||
    user.fullName ||
    "—";
  const email = profile?.email || user.email || "—";
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  return (
    <div className="wrap">
      <div className="border-b border-rose pb-5">
        <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">Account details</h1>
        <p className="mt-2 text-base text-soft">Your StudentSaathi profile and login details.</p>
      </div>

      <div className="mt-6 max-w-[36rem] border border-rose bg-white p-6">
        <dl className="divide-y divide-rose">
          <div className="py-3 first:pt-0">
            <dt className="text-sm font-semibold text-soft">Full name</dt>
            <dd className="mt-1 text-base font-medium text-ink">{fullName}</dd>
          </div>
          <div className="py-3">
            <dt className="text-sm font-semibold text-soft">Email</dt>
            <dd className="mt-1 text-base font-medium text-ink">{email}</dd>
          </div>
          <div className="py-3 last:pb-0">
            <dt className="text-sm font-semibold text-soft">Member since</dt>
            <dd className="mt-1 text-base font-medium text-ink">{joined}</dd>
          </div>
        </dl>

        <div className="mt-6 border-t border-rose pt-4">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}
