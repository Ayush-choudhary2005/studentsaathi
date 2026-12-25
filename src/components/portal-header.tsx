"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";

const navItems = [
  { href: "/portal", label: "Notifications" },
  { href: "/portal/tests", label: "Tests" },
  { href: "/portal/notes", label: "Notes" },
];

type PortalHeaderProps = {
  displayName: string;
  email: string;
};

export function PortalHeader({ displayName, email }: PortalHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="border-b border-rose bg-white">
      <div className="wrap flex flex-wrap items-center justify-between gap-4 py-3.5">
        <div className="flex items-center gap-6 sm:gap-8">
          <Link href="/portal" className="text-xl font-[750] font-stretch-[85%] sm:text-2xl">
            StudentSaathi
          </Link>

          <nav aria-label="Portal" className="flex items-center gap-4 text-base sm:gap-6">
            {navItems.map((item) => {
              const isActive =
                item.href === "/portal"
                  ? pathname === "/portal"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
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

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/portal/account"
            aria-current={pathname === "/portal/account" ? "page" : undefined}
            className={`border px-3 py-1.5 text-sm transition-colors sm:text-base ${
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
      </div>
    </header>
  );
}
