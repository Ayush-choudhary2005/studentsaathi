import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-sm font-semibold text-indigo-600">404</p>
        <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="pt-1">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
