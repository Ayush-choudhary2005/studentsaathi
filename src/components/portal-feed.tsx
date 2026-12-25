"use client";

import { useState } from "react";

export type NotificationCategory =
  | "Upcoming Exam"
  | "Result"
  | "Notification"
  | "Admit Card";

export type NotificationItem = {
  id: string;
  board: string;
  category: NotificationCategory;
  title: string;
  detail: string;
  event_date: string;
  status: string;
  link_url: string | null;
};

const filters: Array<"All" | NotificationCategory> = [
  "All",
  "Notification",
  "Upcoming Exam",
  "Result",
  "Admit Card",
];

const categoryBadgeClass: Record<NotificationCategory, string> = {
  Notification: "border-pen text-pen",
  "Upcoming Exam": "border-rose text-rose",
  Result: "border-pen bg-pen text-white",
  "Admit Card": "border-ink text-ink",
};

export function PortalFeed({ items }: { items: NotificationItem[] }) {
  const [selectedFilter, setSelectedFilter] = useState<"All" | NotificationCategory>("All");

  const visibleItems =
    selectedFilter === "All"
      ? items
      : items.filter((item) => item.category === selectedFilter);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter updates">
        {filters.map((filter) => {
          const active = selectedFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setSelectedFilter(filter)}
              aria-pressed={active}
              className={`cursor-pointer border px-3.5 py-1.5 text-sm font-semibold transition-colors sm:text-base ${
                active
                  ? "border-pen bg-pen text-white"
                  : "border-rose bg-white text-ink hover:border-pen hover:text-pen"
              }`}
            >
              {filter === "All" ? "All updates" : `${filter}s`}
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div className="mt-5 border border-rose bg-white p-6">
          <p className="text-base text-soft">No updates in this category yet.</p>
        </div>
      ) : (
        <div className="mt-5 divide-y divide-rose border border-rose bg-white">
          {visibleItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                  <span className={`border px-2 py-0.5 ${categoryBadgeClass[item.category]}`}>
                    {item.category}
                  </span>
                  <span className="border border-rose bg-tint px-2 py-0.5 text-ink">
                    {item.board}
                  </span>
                </div>
                <h2 className="mt-2.5 text-xl font-bold font-stretch-[85%] text-ink">
                  {item.title}
                </h2>
                <p className="mt-1 text-base text-soft">{item.detail}</p>
                {item.link_url && (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm font-semibold text-pen underline underline-offset-4"
                  >
                    Open notice
                  </a>
                )}
              </div>

              <div className="flex shrink-0 flex-row items-center gap-3 text-sm sm:flex-col sm:items-end sm:gap-1 sm:text-right">
                <span className="font-semibold text-pen">{item.status}</span>
                <span className="text-soft">{item.event_date}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
