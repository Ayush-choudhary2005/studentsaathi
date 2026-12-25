import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="space-y-3">
        <Badge variant="accent">SSC · Banking · Railway</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          StudentSaathi
        </h1>
        <p className="max-w-2xl text-base text-slate-600">
          Bilingual exam-prep portal for SSC, Banking, and Railway aspirants.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Phase 1: Foundation Ready</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Core Supabase clients, helpers, bilingual theme (Noto Sans &amp; Noto
          Sans Devanagari), and shared UI components are configured.
        </CardContent>
      </Card>
    </main>
  );
}
