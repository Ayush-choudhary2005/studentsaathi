import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center border-t border-rose bg-tint py-12">
        <div className="wrap">
          <div className="mx-auto max-w-[28rem] border border-rose bg-white p-6 sm:p-8">
            <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">{title}</h1>
            <p className="mt-2 text-base text-soft">{subtitle}</p>
            {children}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
