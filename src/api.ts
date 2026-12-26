import examples from "./examples.json";
export type Mode = "demo" | "live" | "examples";
export type Run = {
  session_id: string;
  mode: Mode;
  title: string;
  question: string;
  status: string;
  rounds: number;
  updated_ist: string;
  archived: boolean;
  bookmarked: boolean;
  reports?: { pdf?: string; html?: string };
};
type MetricRow = {
  company: string;
  period: string;
  metric: string;
  value: string;
  label: string;
  domain: string;
  excerpt: string;
};
export type Check = {
  executive?: { label: string; finding: string; implication?: string }[];
  fiscal_rows?: MetricRow[];
  snapshot_rows?: MetricRow[];
  excerpt_types?: Record<string, number>;
  search_plan?: { company: string; query: string; domains: string[] }[];
  quarterly_review?: {
    label: string;
    period: string;
    company: string;
    domain: string;
    excerpt: string;
  }[];
  target_period?: string;
  metric_gaps?: string[];
  eligible_labels?: string[];
  route?: string;
  reason?: string;
  round?: number;
  status?: string;
  missing?: string[];
  covered?: string[];
  accepted?: string[];
  warnings?: string[];
  conflicts?: string[];
  rejected?: string[];
  domains?: string[];
};
export type Detail = {
  session_id: string;
  status: string;
  graph_run?: {
    checks?: Check[];
    history?: Check[];
    reason?: string;
    attempts?: number;
    cited_domains?: string[];
    selected?: number;
  };
  history?: { role: string; text: string }[];
  answer?: string;
};
export type Evidence = {
  sentences: { label: string; domain: string; quote: string }[];
  history?: Check[];
  simulation: boolean;
};
export type Page = { items: Run[]; pages: number; total: number };
export type Flags = Partial<Pick<Run, "archived" | "bookmarked" | "title">>;
export type Health = {
  status: string;
  session_store: string;
  live_enabled: boolean;
};
export async function api<T>(
  url: string,
  body?: unknown,
  method = "POST",
  file = false,
): Promise<T> {
  throw Error("This demo contains saved examples only.");
}
export const samples = examples.map((e, i): Run => ({
  mode: "examples",
  session_id: String(i),
  title: e.t,
  status: e.s.toUpperCase(),
  question: e.title,
  updated_ist: "2026-12-24T" + e.time + ":00+05:30",
  archived: false,
  bookmarked: !!e.b,
  rounds: e.n,
  reports: { pdf: "./examples/" + i + ".pdf", html: "./examples/" + i + ".html" },
}));
export function sampleList(
  flags: Record<string, Flags>,
  params: URLSearchParams,
): Page {
  const get = (s: string) => params.get(s) || "";
  const n = +get("page_size"),
    start = (+get("page") - 1) * n;
  const all = samples
    .map((r) => ({ ...r, ...flags[r.session_id] }))
    .filter((r) => {
      const day = r.updated_ist.slice(0, 10);
      return (
        r.archived === (get("scope") === "archived") &&
        (!get("bookmarked") || r.bookmarked) &&
        (!get("status") || r.status === get("status")) &&
        day >= get("date_from") &&
        (!get("date_to") || day <= get("date_to")) &&
        [r.title, r.question, examples[+r.session_id].rows]
          .join(" ")
          .toLowerCase()
          .includes(get("q").toLowerCase())
      );
    });
  if (get("sort") === "oldest") all.reverse();
  return {
    total: all.length,
    pages: Math.ceil(all.length / n),
    items: all.slice(start, start + n),
  };
}
export async function reportFile(r: Run, fmt: "html" | "pdf") {
  const url = r.reports?.[fmt];
  if (!url) throw Error("No report available for this run.");
  if (r.mode === "examples") return (await fetch(url)).blob();
  if (
    r.mode !== "live" ||
    url !== "/reports/sessions/" + r.session_id + "?format=" + fmt
  )
    throw Error("Unexpected report link.");
  const file = await api<Blob>(url, undefined, "GET", true);
  if (!file.type.startsWith(fmt === "pdf" ? "application/pdf" : "text/html"))
    throw Error("Unexpected report format.");
  return file;
}
export function comparison(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const rows = Array.from(
    doc.querySelectorAll<HTMLTableRowElement>("table:first-of-type tr"),
    (tr) => Array.from(tr.cells, (c) => c.textContent.trim()),
  );
  const table = doc.querySelector("table");
  return {
    heading: doc.querySelector("h2")?.textContent,
    summary: doc.querySelector(".lead")?.textContent,
    method: doc.querySelector(".note p")?.textContent,
    rows: table ? rows.slice(0, table.rows.length) : [],
  };
}

export function runTitle(r: Run & { custom_title?: string | null }) {
  if (r.custom_title) return r.custom_title;
  const question = r.question?.trim();
  if (
    !question ||
    r.mode === "examples" ||
    !r.title ||
    !question.startsWith(r.title.slice(0, 40))
  )
    return r.title || question || r.session_id;
  const first = question
    .split(/[.?!\n]/)[0]
    .replace(/^research (?:the )?/i, "")
    .trim();
  const clean =
    first.length > 100
      ? first.slice(0, 100).replace(/\s+\S*$/, "") + "…"
      : first;
  return clean.charAt(0).toUpperCase() + clean.slice(1) || r.title;
}
