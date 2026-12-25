"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@/lib/auth";
import type { Language } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";
import { friendlyErrorMessage } from "@/lib/errors";
import { formatIST } from "@/lib/utils";
import { updateProfileAction } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function AccountForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = React.useState(profile.full_name);
  const [preferredLanguage, setPreferredLanguage] = React.useState<Language>(
    profile.preferred_language
  );
  const [savingProfile, setSavingProfile] = React.useState(false);

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);

  async function handleSaveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSavingProfile(true);

    const res = await updateProfileAction({
      fullName,
      preferredLanguage,
    });

    setSavingProfile(false);

    if (!res.ok) {
      toast(res.error ?? "Could not update account.", "error");
      return;
    }

    toast("Account details updated.", "success");
    router.refresh();
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setPasswordError(
          friendlyErrorMessage(error, "Could not update password.")
        );
        return;
      }

      setNewPassword("");
      setConfirmPassword("");
      toast("Password updated successfully.", "success");
    } catch (err) {
      setPasswordError(
        friendlyErrorMessage(err, "Could not update password.")
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Info</h1>
        <p className="text-sm text-slate-600">
          View your profile details, language preference, and security settings.
        </p>
      </div>

      {/* Account Overview & Profile Edit */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                Member since {formatIST(profile.created_at, { dateOnly: true })}
              </CardDescription>
            </div>
            <Badge variant={profile.role === "admin" ? "accent" : "default"}>
              {profile.role === "admin" ? "Admin" : "Student"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Username"
              value={`@${profile.username}`}
              disabled
              helperText="Usernames cannot be changed."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                maxLength={80}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />

              <Select
                label="Preferred language"
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as Language)
                }
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>
            Choose a strong password with at least 8 characters.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {passwordError ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {passwordError}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="New password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Input
                label="Confirm new password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="outline" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
