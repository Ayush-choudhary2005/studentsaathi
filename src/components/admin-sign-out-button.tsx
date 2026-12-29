"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminSignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    const response = await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    if (!response?.ok) {
      setFailed(true);
      setLoading(false);
      return;
    }
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      disabled={loading}
      className="cursor-pointer border border-rose bg-white px-4 py-1.5 text-base font-semibold text-ink hover:border-pen hover:text-pen disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? "Signing out..." : failed ? "Sign out failed, retry" : "Sign out"}
    </button>
  );
}
