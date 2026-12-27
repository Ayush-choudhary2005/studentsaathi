"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SignOutButton } from "@/components/sign-out-button";

// These links prefetch the whole page, not just its loading state, so clicks feel instant.
// That is cheap because the page content is cached on the server (see lib/content.ts).
const navItems = [
  { href: "/portal", label: "Notifications" },
  { href: "/portal/tests", label: "Tests" },
  { href: "/portal/notes", label: "Notes" },
];

type PortalHeaderProps = {
  displayName: ReactNode;
  email: string;
};

export function PortalHeader({ displayName, email }: PortalHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-rose bg-white">
      <div className="wrap flex items-center justify-between gap-4 py-3.5">
        <div className="flex items-center gap-8">
          <Link href="/portal" className="text-xl font-[750] font-stretch-[85%] sm:text-2xl">
            StudentSaathi
          </Link>

          <nav aria-label="Portal" className="hidden items-center gap-6 text-base md:flex">
            {navItems.map((item) => {
              const isActive =
                item.href === "/portal"
                  ? pathname === "/portal"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  aria-current={isActive ? "page" : undefined}
                  className={`py-1.5 underline-offset-4 transition-colors ${
                    isActive
                      ? "font-bold text-pen underline"
                      : "text-ink hover:text-pen hover:underline"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/portal/account"
            aria-current={pathname === "/portal/account" ? "page" : undefined}
            className={`border px-3 py-1.5 text-base transition-colors ${
              pathname === "/portal/account"
                ? "border-pen bg-tint font-semibold text-pen"
                : "border-rose bg-white text-ink hover:border-pen hover:text-pen"
            }`}
            title={email}
          >
            {displayName}
          </Link>
          <SignOutButton />
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="portal-mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="cursor-pointer border border-rose p-2 text-ink hover:border-pen hover:text-pen md:hidden"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6l-12 12" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {open && (
        <div
          id="portal-mobile-menu"
          className="border-t border-rose bg-white md:hidden"
        >
          <nav aria-label="Portal mobile" className="wrap flex flex-col divide-y divide-rose/50 py-2">
            {navItems.map((item) => {
              const isActive =
                item.href === "/portal"
                  ? pathname === "/portal"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`py-3 text-base ${
                    isActive ? "font-bold text-pen" : "font-medium text-ink hover:text-pen"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/portal/account"
              onClick={() => setOpen(false)}
              aria-current={pathname === "/portal/account" ? "page" : undefined}
              className={`py-3 text-base ${
                pathname === "/portal/account"
                  ? "font-bold text-pen"
                  : "font-medium text-ink hover:text-pen"
              }`}
            >
              Account ({displayName})
            </Link>
            <div className="py-3">
              <SignOutButton />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
