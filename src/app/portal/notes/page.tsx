import { NotesList, type NoteItem } from "@/components/notes-list";
import { createClient } from "@/lib/supabase/server";

export default async function NotesPage() {
  const supabase = await createClient();

  const { data: notes, error } = await supabase
    .from("notes")
    .select("id, title, exam_category, subject, description, drive_url")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  const noteList = (notes ?? []) as NoteItem[];

  return (
    <div className="wrap">
      <div className="border-b border-rose pb-5">
        <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">Notes</h1>
        <p className="mt-2 text-base text-soft">
          Subject-wise PDF notes hosted on Google Drive and organized by exam. Managed from the
          admin panel.
        </p>
      </div>

      {error ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-ink">
            Could not load notes. Make sure the latest database migration has been applied.
          </p>
        </div>
      ) : noteList.length === 0 ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-soft">No published notes available yet.</p>
        </div>
      ) : (
        <NotesList notes={noteList} />
      )}
    </div>
  );
}
