import { Activity } from "./Insights";
import { runTitle } from "./api";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
} from "@tanstack/react-query";
import {
  Archive,
  Bookmark,
  LayoutDashboard,
  Workflow,
  History,
  Menu,
  Sun,
  Moon,
  ArrowRight,
  ArrowLeft,
  Plus,
  RefreshCw,
  Pencil,
  ArchiveRestore,
  X,
  Info,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import "./design.css";
import "./app.css";
import {
  api,
  sampleList,
  type Page,
  type Health,
  type Mode,
  type Run,
  type Detail,
  type Flags,
} from "./api";
import { Report, Tag, Err } from "./Report";
const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 20000, refetchOnWindowFocus: false },
  },
});
const pages = [
  ["Overview", LayoutDashboard],
  ["Research", Plus],
  ["Workflow", Workflow],
  ["History", History],
  ["Bookmarks", Bookmark],
  ["Archive", Archive],
] as const;
const empty = {
  q: "",
  status: "",
  date_from: "",
  date_to: "",
  sort: "latest",
  page: "1",
};
const root = {
  page: "Overview",
  mode: "examples" as Mode,
  run: undefined as Run | undefined,
  filter: empty,
  depth: 0,
  popup: "",
};
type Route = typeof root;
const date = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
function Dialog({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Workspace settings"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line">
        <small>MarketMind</small>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function App() {
  const [route, setRoute] = useState<Route>(root);
  const { page, mode, run, filter: f, popup } = route;
  const [flags, setFlags] = useState<Record<string, Flags>>({});
  const [dark, toggle] = useState(localStorage.getItem("mm-theme") === "dark");
  const [drawer, setDrawer] = useState(false);
  const [question, ask] = useState(""),
    [scenario, choose] = useState("retry");
  const [editing, edit] = useState<Run>();
  const [query, search] = useState(f.q);
  const [selected, pick] = useState("");
  const [done, finish] = useState<Run>();
  const example = mode === "examples",
    home = page === "Overview",
    archive = page === "Archive";
  const active = useRef(route);
  function move(next: Partial<Route>, replace = false) {
    const prev = active.current;
    const value = {
      ...prev,
      popup: "",
      ...next,
      depth: prev.depth + (replace ? 0 : 1),
    };
    history[replace ? "replaceState" : "pushState"](
      { mm: value },
      "",
      location.pathname + "#" + value.mode + "/" + value.page,
    );
    active.current = value;
    setRoute(value);
    setDrawer(false);
    if (!replace && !value.popup) scrollTo(0, 0);
  }
  function go(name: string, m: Mode = mode) {
    pick("");
    search("");
    move(
      { page: name, mode: m, filter: empty, run: undefined },
      !!popup || (name === page && m === mode && !run),
    );
  }
  function open(r: Run, v: string) {
    if (run === r && page === v) return;
    move({ page: v, mode: r.mode, run: r });
  }
  function refine(p: Partial<typeof empty>) {
    move({ filter: { ...active.current.filter, page: "1", ...p } }, true);
  }
  useEffect(() => {
    history.replaceState({ mm: route }, "");
    const back = (e: PopStateEvent) => {
      const next = e.state?.mm || root;
      active.current = next;
      setRoute(next);
      search(next.filter.q);
      setDrawer(false);
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    localStorage.setItem("mm-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    if (query === f.q || popup) return;
    const id = setTimeout(() => refine({ q: query }), 300);
    return () => clearTimeout(id);
  }, [query, f.q, popup, page]);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api<Health>("/health"),
    enabled: false,
  });
  const online = health.isSuccess && health.data.status === "ok";
  const live = online && health.data.live_enabled === true;
  const params = new URLSearchParams({
    mode,
    scope: archive ? "archived" : "active",
    page_size: home ? "5" : "10",
    ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)),
  });
  if (page === "Bookmarks") params.set("bookmarked", "true");
  const badDate = !!(f.date_to && f.date_from > f.date_to);
  const list = useQuery({
    queryKey: ["history", params.toString()],
    queryFn: () => api<Page>("/history?" + params),
    enabled: online && !example && !badDate && !run && page !== "Research",
  });
  const data = example
    ? sampleList(flags, params)
    : online
      ? list.data
      : undefined;
  const rows = badDate ? [] : data?.items || [];
  const current = run || rows.find((x) => x.session_id === selected) || rows[0];
  const editItem = useMutation({
    mutationFn: async ({ r, changes }: { r: Run; changes: Flags }) => {
      if (r.mode === "examples") {
        setFlags((old) => ({
          ...old,
          [r.session_id]: { ...old[r.session_id], ...changes },
        }));
        return;
      }
      return api<Run>(
        "/history/" + r.mode + "/" + encodeURIComponent(r.session_id),
        changes,
        "PATCH",
      );
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["history"] });
      if (active.current.popup === "Rename") history.back();
    },
  });
  const research = useMutation({
    mutationFn: async (m: Mode) => {
      const text = m === "demo" ? scenario : question.trim();
      const result = await api<Detail>("/research", {
        mode: m,
        question: text,
      });
      const r: Run = {
        title: text,
        question: text,
        rounds: (result as Detail & { rounds?: number }).rounds || 0,
        updated_ist: new Date().toISOString(),
        archived: false,
        bookmarked: false,
        mode: m,
        session_id: result.session_id,
        status: result.status,
      };
      client.setQueryData(
        ["detail", "/sessions/" + m + "/" + result.session_id],
        result,
        { updatedAt: 0 },
      );
      await client.invalidateQueries({ queryKey: ["history"] });
      const recent = await api<Page>(
        "/history?mode=" + m + "&page_size=10",
      ).catch(() => null);
      return recent?.items.find((x) => x.session_id === r.session_id) || r;
    },
    onSuccess: (r) => {
      finish(r);
      if (
        active.current.page === "Research" &&
        active.current.mode === r.mode &&
        !active.current.popup
      )
        open(r, "Report");
    },
    onError: () => client.invalidateQueries({ queryKey: ["history"] }),
  });
  function nav(start: number, end: number) {
    return pages.slice(start, end).filter(([name])=>name!=="Research").map(([s, I]) => (
      <button
        key={s}
        className={page === s ? "on" : ""}
        onClick={() => go(s, s === "Research" && example ? "demo" : mode)}
      >
        <I />
        {s === "Research" ? "New research" : s}
      </button>
    ));
  }
  function refresh() {
    client.invalidateQueries();
  }
  const sources = <button className="flat" onClick={()=>move({popup:"Guide"})}>Demo guide</button>;
  const offline = !online && !example;
  return (
    <>
      {drawer && (
        <button
          className="scrim"
          aria-label="Close sidebar"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className={drawer ? "open" : ""}>
        <b className="brand">
          <svg viewBox="0 0 32 32">
            <rect rx="9" width="32" height="32" fill="#6de2bd" />
            <path
              d="M6 22V11l10 10 10-10v11M6 10l10 10 10-10"
              fill="none"
              stroke="#0c282e"
              strokeWidth="3"
            />
          </svg>
          MarketMind
        </b>
        <small>Workspace</small>
        {nav(0, 4)}
        <hr />
        <small>Collections</small>
        {nav(4, 6)}
        <div style={{ flex: 1 }} />
        <button onClick={() => move({ popup: "Guide" })}>
          <Info />
          Workspace guide
        </button>
        <hr />
        <div className="profile">
          <div className="avatar">PN</div>
          <div>
            <b>Pratik Nichal</b>
            <br />
            Portfolio demo
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="row">
            <button
              className="menu"
              aria-label="Open sidebar"
              onClick={() => setDrawer(!drawer)}
            >
              <Menu />
            </button>
            {route.depth > 0 && (
              <button
                id="prev"
                aria-label="Back"
                onClick={() => history.back()}
              >
                <ArrowLeft />
              </button>
            )}
            <span className="crumb muted">Workspace &nbsp; /</span>
            <button
              id="home"
              onClick={() =>
                home ? move({ popup: "Navigate" }) : go("Overview")
              }
            >
              Overview{home ? " ⌄" : ""}
            </button>
            {!home && <b id="where">/ {page}</b>}
          </div>
          <div className="row">
            <button aria-label="Toggle theme" onClick={() => toggle(!dark)}>
              {dark ? <Moon /> : <Sun />}
            </button>
          </div>
        </header>
        <section>
          <div className="line">
            <div>
              <small>
                Market intelligence ·{" "}
                {example
                  ? "Saved examples"
                  : mode === "demo"
                    ? "Simulation"
                    : "Live sessions"}
              </small>
              <h1>
                {home
                  ? "Research overview"
                  : page === "Research"
                    ? "New research"
                    : page}
              </h1>
            </div>
            <div className="row">
              {sources}
              <button className="flat" aria-label="Refresh" onClick={()=>location.reload()}>
                <RefreshCw />
              </button>
            </div>
          </div>
          {example && (
            <p className="notice">
              Saved examples · Changes reset on refresh. No live research is
              used.
            </p>
          )}
          {mode === "demo" && (
            <p className="notice">
              Simulated runs use fictional evidence. Report exports are
              available for eligible live runs.
            </p>
          )}
          {offline && (
            <div className="card panel">
              <h2>
                {health.isPending ? "Checking FastAPI…" : "Backend offline"}
              </h2>
              <p>
                Start the Phase 11 API on port 8013, then refresh. You can
                explore saved examples anytime.
              </p>
              <button
                className="primary"
                onClick={() => go("Overview", "examples")}
              >
                Open examples
              </button>{" "}
              <button className="flat" onClick={()=>location.reload()}>
                Reconnect
              </button>
            </div>
          )}
          {research.isPending && (
            <p role="status" className="callout">
              Research in progress. The API returns the workflow after
              completion. Keep this tab open.
            </p>
          )}
          {done && done.session_id !== run?.session_id && (
            <button className="text" onClick={() => open(done, "Report")}>
              Open latest result · {done.status} <ArrowRight />
            </button>
          )}
          <Err error={research.error} />
          <Err error={editItem.error} />
          {page === "Research" ? (
            <form
              className="card panel"
              onSubmit={(e) => {
                e.preventDefault();
                if (!research.isPending && (mode === "demo" || live)) {
                  finish(undefined);
                  research.mutate(mode);
                }
              }}
            >
              {mode === "live" ? (
                <>
                  <label>
                    Research question
                    <textarea
                      required
                      maxLength={1200}
                      value={question}
                      onChange={(e) => ask(e.target.value)}
                      placeholder="Which companies, time period and metrics should the agents compare?"
                    />
                  </label>
                  <div className="line">
                    <button
                      type="button"
                      className="text"
                      onClick={() =>
                        ask(
                          "Compare Blinkit, Zepto and Swiggy Instamart in India for Q1 FY25. Provide one dated finding per company, separate reporting periods, cite independent sources and flag evidence gaps. Do not invent figures.",
                        )
                      }
                    >
                      Use quick commerce example
                    </button>
                    <span>{question.length}/1200</span>
                  </div>
                  <p>
                    {live
                      ? "Live runs may use provider quota. Each submission creates a new session."
                      : "Live research disabled. Start Phase 11 in live mode or choose Demo mode."}
                  </p>
                </>
              ) : (
                <label>
                  Demo scenario{" "}
                  <select
                    className="search"
                    value={scenario}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="retry">Retry with more evidence</option>
                    <option value="limit">Reach search limit</option>
                    <option value="empty">No evidence</option>
                  </select>
                </label>
              )}
              <p>
                <button
                  className="primary"
                  disabled={
                    !online ||
                    research.isPending ||
                    (mode === "live" && (!live || !question.trim()))
                  }
                >
                  Run research <ArrowRight />
                </button>
              </p>
            </form>
          ) : (
            !offline && (
              <>
                {!example && !run && <Err error={list.error} />}
                {!run &&
                  (home ||
                    page === "History" ||
                    page === "Bookmarks" ||
                    archive) && (
                    <Activity
                      rows={rows}
                      total={data?.total || 0}
                      choose={
                        home
                          ? (status) => {
                              search("");
                              move({
                                page: "History",
                                filter: { ...empty, status },
                                run: undefined,
                              });
                            }
                          : undefined
                      }
                    />
                  )}
                {list.isLoading && !example && !run && <p>Loading runs…</p>}
                {(home || page === "Workflow") && !run && rows.length > 0 && (
                  <div className="line pick">
                    <label>
                      Selected run{" "}
                      <select
                        className="search"
                        aria-label="Selected run"
                        value={current?.session_id}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {rows.map((x) => (
                          <option key={x.session_id} value={x.session_id}>
                            {runTitle(x)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {home && (
                      <button
                        className="primary"
                        onClick={() => go("History")}
                      >
                        <Plus />
                        Browse reports
                      </button>
                    )}
                  </div>
                )}
                {(home || page === "Workflow" || run) && current && (
                  <Report
                    key={mode + current.session_id}
                    run={current}
                    view={page}
                    open={open}
                  />
                )}
                {!run && (
                  <div className="card panel">
                    <div className="line">
                      <h2>
                        {home ? "Recent research" : "Research runs"}{" "}
                        {data && <span className="muted">· {data.total}</span>}
                      </h2>
                      {home && (
                        <button className="text" onClick={() => go("History")}>
                          All history <ArrowRight />
                        </button>
                      )}
                    </div>
                    {!home && (
                      <div className="controls">
                        <input
                          className="search"
                          placeholder="Search research…"
                          aria-label="Search"
                          value={query}
                          maxLength={160}
                          onChange={(e) => search(e.target.value)}
                        />
                        <select
                          aria-label="Status"
                          className="search"
                          value={f.status}
                          onChange={(e) => refine({ status: e.target.value })}
                        >
                          <option value="">All statuses</option>
                          {[
                            "DRAFT",
                            "PARTIAL",
                            "LIMITED",
                            "CHECK",
                            "NEW",
                            "STARTED",
                            "HELP",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                        {(["date_from", "date_to"] as const).map((k) => (
                          <label key={k}>
                            {k === "date_from" ? "From" : "To"}{" "}
                            <input
                              className="search"
                              type="date"
                              value={f[k]}
                              onChange={(e) => refine({ [k]: e.target.value })}
                            />
                          </label>
                        ))}
                        <button
                          className="flat"
                          onClick={() =>
                            refine({
                              sort: f.sort === "latest" ? "oldest" : "latest",
                            })
                          }
                        >
                          {f.sort === "latest"
                            ? "Latest first"
                            : "Oldest first"}
                        </button>
                        <button
                          className="text"
                          onClick={() => {
                            search("");
                            refine(empty);
                          }}
                        >
                          Clear
                        </button>
                      </div>
                    )}
                    {badDate ? (
                      <p>Choose an end date on or after the start date.</p>
                    ) : rows.length ? (
                      <table className="runs">
                        <thead>
                          <tr>
                            <th />
                            <th>Research topic</th>
                            <th>Status</th>
                            <th className="hide">Rounds</th>
                            <th className="hide">Time · IST</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.session_id}>
                              <td>
                                <button
                                  aria-label="Toggle bookmark"
                                  aria-pressed={r.bookmarked}
                                  disabled={editItem.isPending}
                                  className={r.bookmarked ? "star" : "muted"}
                                  onClick={() =>
                                    editItem.mutate({
                                      r,
                                      changes: { bookmarked: !r.bookmarked },
                                    })
                                  }
                                >
                                  <Bookmark />
                                </button>
                              </td>
                              <td>
                                <button
                                  className="title"
                                  onClick={() => open(r, "Report")}
                                >
                                  {runTitle(r)}
                                </button>
                              </td>
                              <td>
                                <Tag status={r.status} />
                              </td>
                              <td className="hide">{r.rounds}</td>
                              <td className="hide">{date(r.updated_ist)}</td>
                              <td>
                                <div className="actions">
                                  <button
                                    aria-label="Rename"
                                    title="Rename"
                                    onClick={() => {
                                      edit(r);
                                      move({ popup: "Rename" });
                                    }}
                                  >
                                    <Pencil />
                                  </button>
                                  <button
                                    disabled={editItem.isPending}
                                    aria-label={archive ? "Restore" : "Archive"}
                                    title={archive ? "Restore" : "Archive"}
                                    onClick={() =>
                                      editItem.mutate({
                                        r,
                                        changes: { archived: !archive },
                                      })
                                    }
                                  >
                                    {archive ? <ArchiveRestore /> : <Archive />}
                                  </button>
                                  <button
                                    aria-label="View workflow"
                                    title="View workflow"
                                    onClick={() => open(r, "Workflow")}
                                  >
                                    <Workflow />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      data && (
                        <p>
                          No matching runs.{" "}
                          {home && (
                            <button
                              className="text"
                              onClick={() =>
                                go("History")
                              }
                            >
                              Browse reports
                            </button>
                          )}
                        </p>
                      )
                    )}
                    {!home && data && (data.pages > 1 || +f.page > 1) && (
                      <div className="line">
                        <button
                          disabled={+f.page <= 1}
                          onClick={() => refine({ page: String(+f.page - 1) })}
                        >
                          Previous
                        </button>
                        Page {f.page} of {data.pages}
                        <button
                          disabled={+f.page >= data.pages}
                          onClick={() => refine({ page: String(+f.page + 1) })}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )
          )}
        </section>
      </main>
      {popup && (
        <Dialog close={() => history.back()}>
          <h2>{popup}</h2>
          {popup === "Navigate" && <div className="choices">{nav(0, 6)}</div>}
          {popup === "Connection" && (
            <>
              <p>FastAPI · {online ? "Online" : "Offline"}</p>
              <p>
                Session store ·{" "}
                {online ? health.data.session_store : "Unavailable"}
              </p>
              <p>
                Live research ·{" "}
                {live
                  ? "Enabled (provider availability untested)"
                  : online
                    ? "Disabled"
                    : "Unknown"}
              </p>
              <button className="primary" onClick={()=>location.reload()}>
                Check again
              </button>
            </>
          )}
          {popup === "Guide" && (
            <p>
              Choose a saved comparison and switch between share and units. Select a company to see the source. Open View report to download a PDF or HTML file. Bookmarks and archive changes reset on refresh.
            </p>
          )}
          {popup === "Rename" && editing && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const title = String(
                  new FormData(e.currentTarget).get("title"),
                ).trim();
                if (title) editItem.mutate({ r: editing, changes: { title } });
              }}
            >
              <input
                className="search"
                name="title"
                aria-label="Title"
                maxLength={120}
                defaultValue={editing.title}
                required
                pattern={String.raw`.*\S.*`}
              />
              <button className="primary" disabled={editItem.isPending}>
                Save
              </button>
              <Err error={editItem.error} />
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
);
