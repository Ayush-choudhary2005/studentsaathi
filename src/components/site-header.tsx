"use client";

import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/#exams", label: "Exams" },
  { href: "/#portal", label: "Portal" },
  { href: "/#about", label: "About" },
  { href: "/login", label: "Sign in" },
  { href: "/signup", label: "Create account" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-rose bg-white">
      <div className="wrap flex items-center justify-between gap-4 py-4">
        <Link href="/" className="text-xl font-[750] font-stretch-[85%] sm:text-2xl">
          StudentSaathi
        </Link>

        <nav aria-label="Main" className="hidden gap-6 text-lg md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="py-1.5 underline-offset-4 hover:text-pen hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="site-mobile-menu"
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
        <nav
          id="site-mobile-menu"
          aria-label="Mobile"
          className="border-t border-rose bg-white md:hidden"
        >
          <div className="wrap flex flex-col divide-y divide-rose/50 py-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="py-3 text-base font-medium text-ink hover:text-pen"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
