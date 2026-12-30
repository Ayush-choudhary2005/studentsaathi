import type { NotificationCategory } from "@/components/portal-feed";

/**
 * Reads the latest notices from official exam websites.
 *
 * Each source throws when its website is down or its layout changed, so that a broken
 * source shows up in the logs instead of silently returning nothing.
 *
 * SBI is not here because its website refuses automated requests. Add those by hand.
 */

export type Notice = {
  /** Identifies the notice forever. Changing how it is built imports old notices again. */
  source_key: string;
  board: string;
  category: NotificationCategory;
  title: string;
  detail: string;
  event_date: string;
  status: string;
  link_url: string;
  published_at: string;
};

const TIMEOUT_MS = 20_000;

const statusFor: Record<NotificationCategory, string> = {
  Notification: "Notice",
  "Upcoming Exam": "Schedule released",
  Result: "Declared",
  "Admit Card": "Available",
};

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response;
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Turns a piece of HTML into plain text. */
function toText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:#(\d{1,6})|#x([\da-f]{1,5})|(\w+));/gi, (match, dec, hex, name) => {
      if (name) return entities[name.toLowerCase()] ?? match;
      const code = dec ? Number(dec) : parseInt(hex, 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function postedOn(date: Date): string {
  const day = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  return `Posted: ${day}`;
}

/** Midnight in India on a date such as "24 Dec 2026" or "2026-12-24". */
function indianDate(value: string): Date {
  const date = new Date(`${value} 00:00:00 GMT+0530`);
  if (Number.isNaN(date.getTime())) throw new Error(`Unreadable date: ${value}`);
  return date;
}

export function categoryFromTitle(title: string): NotificationCategory {
  if (/answer key/i.test(title)) return "Notification";
  if (/admit card|admission certificate|call letter|city intimation/i.test(title)) return "Admit Card";
  if (/\bresults?\b|score ?card|shortlist|provisional(ly)? (selected|allotment)/i.test(title)) return "Result";
  if (/schedule|calendar|\bdates? of\b.*\bexam|\bexam(ination)? dates?\b/i.test(title)) return "Upcoming Exam";
  return "Notification";
}

type Draft = Pick<Notice, "source_key" | "board" | "category" | "title" | "detail" | "link_url">;

function buildNotice(draft: Draft, published: Date): Notice {
  return {
    ...draft,
    event_date: postedOn(published),
    status: statusFor[draft.category],
    published_at: published.toISOString(),
  };
}

// ---- SSC: the JSON API behind ssc.gov.in ----

type SscRecord = {
  headline: string;
  createdAt: string;
  attachments?: Array<{ path: string }>;
};

// SSC often posts one notice in two lists. The first list here wins, so the mixed one is last.
const sscTypes: Record<string, NotificationCategory | null> = {
  results: "Result",
  "admit-card": "Admit Card",
  "answer-key": "Notification",
  "notice-boards": null, // Decided from the title.
};

export function parseSsc(records: SscRecord[], category: NotificationCategory | null): Notice[] {
  return records.map((record) => {
    const title = toText(record.headline);
    const published = new Date(record.createdAt);
    const path = record.attachments?.[0]?.path.replaceAll("\\", "/");
    return buildNotice(
      {
        source_key: `ssc:${postedOn(published)}:${title.toLowerCase()}`,
        board: "SSC",
        category: category ?? categoryFromTitle(title),
        title,
        detail: "Published by the Staff Selection Commission. Open the notice for full details.",
        link_url: path ? `https://ssc.gov.in/api/attachment/${encodeURI(path)}` : "https://ssc.gov.in/",
      },
      published,
    );
  });
}

async function fetchSsc(): Promise<Notice[]> {
  const lists = await Promise.all(
    Object.entries(sscTypes).map(async ([contentType, category]) => {
      const query = new URLSearchParams({
        page: "1",
        limit: "25",
        contentType,
        key: "createdAt",
        order: "DESC",
        isPaginationRequired: "true",
        isAttachment: "true",
        language: "english",
        attributes: "id,headline,contentType,createdAt",
      });
      const response = await fetchOk(`https://ssc.gov.in/api/general-website/portal/records?${query}`);
      const body = (await response.json()) as { data?: SscRecord[] };
      if (!body.data?.length) throw new Error(`SSC returned no ${contentType}`);
      return parseSsc(body.data, category);
    }),
  );
  const unique = new Map<string, Notice>();
  for (const notice of lists.flat()) {
    if (!unique.has(notice.source_key)) unique.set(notice.source_key, notice);
  }
  return [...unique.values()];
}

// ---- IBPS: the "Posted on" cards on the ibps.in home page ----

export function parseIbps(html: string): Notice[] {
  const notices = html
    .split('<div class="custom-card">')
    .slice(1)
    .flatMap((card) => {
      const date = card.match(/Posted on\s+(\d{1,2} [A-Za-z]{3})[a-z]*,? (\d{4})/);
      const link = card.match(/<a href="(https:\/\/[^"]+)"[^>]*>\s*<p class="sub-heading"[^>]*>([\s\S]*?)<\/p>/);
      if (!date || !link) return [];
      const title = toText(link[2]);
      const day = `${date[1]} ${date[2]}`;
      return buildNotice(
        {
          source_key: `ibps:${day}:${title}`,
          board: "Banking",
          category: categoryFromTitle(title),
          title: /ibps/i.test(title) ? title : `IBPS: ${title}`,
          detail: "Published by the Institute of Banking Personnel Selection. Open the notice for full details.",
          link_url: link[1].replaceAll("&amp;", "&"),
        },
        indianDate(day),
      );
    });
  if (!notices.length) throw new Error("No notices found on ibps.in; its layout may have changed");
  return notices;
}

// ---- Railway: the dated notice lists on the shared RRB website ----

const rrbSite = "https://rrb.indianrailways.gov.in";
// Boards also post local lists. A notice that two boards both show applies to everyone.
const rrbBoards = ["chandigarh", "mumbai"];

const rrbCategories: Record<string, NotificationCategory> = {
  "Exam Results": "Result",
  "Selection List": "Result",
  "E-Call Letters": "Admit Card",
  "City Intimation (Exam)": "Admit Card",
  "Exam Schedule": "Upcoming Exam",
};

export function parseRrb(pages: string[]): Notice[] {
  const [first, ...others] = pages.map((html) => {
    const found = new Map<string, Notice>();
    const pattern =
      /cenum=(\d+\/\d{4})&(?:amp;)?category=([^"]+)"(?:(?!<\/li>)[\s\S])*?pub_date">\((\d\d)-(\d\d)-(\d{4})\)/g;
    for (const [, cen, rawCategory, day, month, year] of html.matchAll(pattern)) {
      const kind = toText(rawCategory);
      const key = `rrb:${cen}:${kind}:${year}-${month}-${day}`;
      found.set(
        key,
        buildNotice(
          {
            source_key: key,
            board: "Railway",
            category: rrbCategories[kind] ?? "Notification",
            title: `RRB CEN ${cen}: ${kind}`,
            detail: `Published by the Railway Recruitment Boards. Choose your board on the website, then open CEN ${cen}.`,
            // Links to a single notice only open from inside the website.
            link_url: `${rrbSite}/`,
          },
          indianDate(`${year}-${month}-${day}`),
        ),
      );
    }
    if (!found.size) throw new Error("No notices found on the RRB website; its layout may have changed");
    return found;
  });
  return [...first.values()].filter((notice) => others.every((page) => page.has(notice.source_key)));
}

async function fetchText(url: string): Promise<string> {
  return (await fetchOk(url)).text();
}

export const noticeSources: Record<string, () => Promise<Notice[]>> = {
  ssc: fetchSsc,
  ibps: async () => parseIbps(await fetchText("https://www.ibps.in/")),
  railway: async () =>
    parseRrb(await Promise.all(rrbBoards.map((board) => fetchText(`${rrbSite}/${board}`)))),
};
