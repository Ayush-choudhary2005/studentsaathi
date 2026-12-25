import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();
  if (current) {
    redirect(current.profile.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <Link
        href="/"
        className="mb-6 text-xl font-bold tracking-tight text-indigo-600"
      >
        StudentSaathi
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
