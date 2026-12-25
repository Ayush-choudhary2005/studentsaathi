import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountForm } from "./account-form";

export const metadata: Metadata = {
  title: "Account Info",
};

export default async function AccountPage() {
  const { profile } = await requireUser();
  return <AccountForm profile={profile} />;
}
