import { redirect } from "next/navigation";
import { LoadOlderLink } from "@/components/load-older-link";
import { NotesList } from "@/components/notes-list";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedNotes, nextShow, parseShow } from "@/lib/content";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const show = parseShow((await searchParams).show);
  const page = await getPublishedNotes(show).catch(() => null);
  const noteList = page?.items ?? [];

  return (
    <div className="wrap">
      <div className="border-b border-rose pb-5">
        <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">Notes</h1>
        <p className="mt-2 text-base text-soft">
          Subject-wise PDF notes hosted on Google Drive and organized by exam. Managed from the
          admin panel.
        </p>
      </div>

      {!page ? (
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
        <>
          <NotesList notes={noteList} />
          <LoadOlderLink show={nextShow(show, page.hasMore)} />
        </>
      )}
    </div>
  );
}
