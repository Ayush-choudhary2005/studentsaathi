"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignOutAllButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOutAll() {
    setLoading(true);
    setError(null);

    // "global" cancels every session this student has, on every device.
    const supabase = createClient();
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });

    // Unlike a normal sign out, this needs the server. Never claim success if it failed.
    if (signOutError) {
      setError("Could not sign out of all devices. Check your connection and try again.");
      setLoading(false);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void handleSignOutAll()}
        disabled={loading}
        className="cursor-pointer border border-rose bg-white px-4 py-1.5 text-base font-semibold text-ink hover:border-pen hover:text-pen disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Signing out..." : "Sign out of all devices"}
      </button>
      <p className="mt-2 text-sm text-soft">
        Use this if you signed in on a shared or lost device. Other devices may take up to an hour
        to be signed out.
      </p>
      {error && (
        <p role="alert" className="mt-2 border border-rose bg-tint px-3.5 py-2.5 text-base text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
