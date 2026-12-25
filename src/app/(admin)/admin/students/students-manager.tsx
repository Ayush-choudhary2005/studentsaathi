"use client";

import * as React from "react";
import type { Database } from "@/lib/database.types";
import { formatIST } from "@/lib/utils";
import { resetStudentPasswordAction } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export function StudentsManager({ students }: { students: ProfileRow[] }) {
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [target, setTarget] = React.useState<ProfileRow | null>(null);
  const [password, setPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.username.toLowerCase().includes(q) ||
        s.full_name.toLowerCase().includes(q)
    );
  }, [students, query]);

  function openReset(student: ProfileRow) {
    setTarget(student);
    setPassword("");
    setError(null);
  }

  async function handleReset(event: React.FormEvent) {
    event.preventDefault();
    if (!target) return;

    setSaving(true);
    setError(null);

    const res = await resetStudentPasswordAction({
      userId: target.id,
      password,
    });

    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not reset password.");
      return;
    }

    toast(`Password updated for @${target.username}.`, "success");
    setTarget(null);
    setPassword("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Students</h1>
          <p className="text-sm text-slate-600">
            Search registered accounts and reset forgotten passwords.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <Input
            placeholder="Search username or name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search students"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching accounts"
          description={
            query
              ? "Try a different username or name."
              : "Student accounts will appear here after sign-up."
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Full name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((student) => (
              <TableRow key={student.id}>
                <TableCell className="font-medium text-slate-900">
                  @{student.username}
                </TableCell>
                <TableCell>{student.full_name || "—"}</TableCell>
                <TableCell>
                  <Badge
                    variant={student.role === "admin" ? "accent" : "default"}
                  >
                    {student.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  {formatIST(student.created_at, { dateOnly: true })}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openReset(student)}
                  >
                    Reset password
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={Boolean(target)}
        onClose={() => {
          if (!saving) setTarget(null);
        }}
        title={
          target ? `Reset password for @${target.username}` : "Reset password"
        }
        description="Set a new temporary password and share it with the student."
      >
        <form onSubmit={handleReset} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          <Input
            label="New password"
            type="password"
            required
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => setTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Update password
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
