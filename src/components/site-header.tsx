import Link from "next/link";

const links = [
  { href: "/#exams", label: "Exams" },
  { href: "/#portal", label: "Portal" },
  { href: "/#about", label: "About" },
  { href: "/login", label: "Sign in" },
  { href: "/signup", label: "Create account" },
];

export function SiteHeader() {
  return (
    <header>
      <div className="wrap flex items-center justify-between gap-4 py-4">
        <Link href="/" className="text-xl font-[750] font-stretch-[85%] sm:text-2xl">
          StudentSaathi
        </Link>
        <nav aria-label="Main" className="flex gap-4 text-base sm:gap-6 sm:text-lg">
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
      </div>
    </header>
  );
}
