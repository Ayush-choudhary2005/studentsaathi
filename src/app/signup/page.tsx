"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { PasswordInput } from "@/components/password-input";

const inputClass =
  "mt-1.5 block w-full border border-rose bg-white px-3.5 py-2.5 text-base text-ink focus:border-pen focus:outline-none";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      error?: string;
      needsConfirmation?: boolean;
    } | null;

    if (!response.ok) {
      setError(data?.error ?? "Could not create account.");
      setLoading(false);
      return;
    }

    if (data?.needsConfirmation) {
      setCheckEmail(true);
      return;
    }

    router.push("/portal");
    router.refresh();
  }

  if (checkEmail) {
    return (
      <AuthShell title="Check your email" subtitle={`We sent a confirmation link to ${email.trim()}.`}>
        <p className="mt-4 text-base">
          Open the link to finish creating your account, then{" "}
          <Link href="/login" className="font-semibold text-pen underline underline-offset-4">
            sign in
          </Link>
          .
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create account" subtitle="Sign up to access the StudentSaathi portal.">
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-base font-semibold">
            Full name
          </label>
          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-base font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-base font-semibold">
            Password
          </label>
          <PasswordInput
            id="password"
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p role="alert" className="border border-rose bg-tint px-3.5 py-2.5 text-base text-ink">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full cursor-pointer bg-pen px-4 py-2.5 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 border-t border-rose pt-4 text-base text-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-pen underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
