import Link from "next/link";

export function LoadOlderLink({ show }: { show: number | null }) {
  if (show === null) return null;

  return (
    <div className="mt-5">
      <Link
        href={`?show=${show}`}
        scroll={false}
        prefetch={false}
        className="inline-block border border-rose bg-white px-4 py-2 text-base font-semibold text-ink hover:border-pen hover:text-pen"
      >
        Load older
      </Link>
    </div>
  );
}
