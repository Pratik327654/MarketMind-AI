import { Explorer, Brief } from "./Insights";
import { runTitle } from "./api";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Workflow,
  ShieldCheck,
  FileText,
  Download,
  ArrowRight,
} from "lucide-react";
import { lazy, Suspense } from "react";
const Finding = lazy(() =>
  import("./Finding").catch(() => ({
    default: ({ answer }: { answer: string }) => (
      <p style={{ whiteSpace: "pre-wrap" }}>{answer}</p>
    ),
  })),
);
import {
  api,
  comparison,
  reportFile,
  type Detail,
  type Evidence,
  type Run,
  type Check,
} from "./api";
import samples from "./examples.json";
const colors = ["#009d89", "#4f7ecd", "#f2a34a", "#b17fc4", "#de735d"];
export function Tag({ status }: { status: string }) {
  return (
    <span className={"pill " + (status === "DRAFT" ? "" : "warn")}>
      {status.slice(0, 1) + status.slice(1).toLowerCase()}
    </span>
  );
}
export function Err({ error }: { error: Error | null }) {
  return error ? (
    <p role="alert" className="callout">
      {error.message}
    </p>
  ) : null;
}
function Table({ rows }: { rows: string[][] }) {
  const [cols, ...body] = rows;
  if (!cols || !body.length) return null;
  const shares = body.map((row) => Number(row[1]?.replace("%", "")));
  const total = +shares.reduce((a, v) => a + v, 0).toFixed(3);
  const valid =
    cols[1] === "Market share" &&
    body.length <= 5 &&
    body.every((r) => /^\d+(\.\d+)?%$/.test(r[1])) &&
    total > 0 &&
    total <= 100;
  let sum = 0;
  const stops = shares.map(
    (v, i) => colors[i] + " " + sum + "% " + (sum += v) + "%",
  );
  return (
    <div className="chart">
      {valid && (
        <div
          className="donut"
          style={{
            background:
              "conic-gradient(" +
              stops.join(",") +
              ",var(--stroke) " +
              total +
              "% 100%)",
          }}
        >
          <div>
            <b>{total}%</b>Combined share
          </div>
        </div>
      )}
      <div className="table">
        <table className={cols.includes("Saved finding") ? "comparison" : ""}>
          <thead>
            <tr>
              {cols.map((s, j) => (
                <th key={j}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, i) => (
              <tr key={i}>
                {row.map((s, j) => (
                  <td key={j}>
                    {valid && j === 0 && (
                      <span className="dot" style={{ background: colors[i] }} />
                    )}
                    {s}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {valid && total < 100 && (
          <div className="notice">
            Remaining share · {+(100 - total).toFixed(3)}% by subtraction
          </div>
        )}
      </div>
    </div>
  );
}
function Decisions({ checks }: { checks: Check[] }) {
  return (
    <>
      {checks.map((c, i) => (
        <div key={i} className="divider">
          <b>
            Check {i + 1} · Round {c.round} · {c.status} → {c.route}
          </b>
          <p>{c.reason}</p>
          {c.search_plan?.length ? (
            <details>
              <summary>Search plan · {c.search_plan.length} queries</summary>
              {c.search_plan.map((query, j) => (
                <div key={j}>
                  <strong>
                    Round {j + 1} · {query.company}
                  </strong>
                  <p>{query.query}</p>
                  <p className="muted">
                    {query.domains.length
                      ? query.domains.join(" · ")
                      : "Open web · selected community sites excluded"}
                  </p>
                </div>
              ))}
            </details>
          ) : null}
          {c.excerpt_types && (
            <p className="muted">
              {Object.entries(c.excerpt_types)
                .map(([k, n]) => k + " " + n)
                .join(" · ")}{" "}
              · Before verification
            </p>
          )}
          {c.target_period && (
            <p>
              Requested period · {c.target_period} ·{" "}
              {c.eligible_labels?.length ?? 0} eligible excerpts
            </p>
          )}
          {(
            [
              "covered",
              "missing",
              "accepted",
              "warnings",
              "rejected",
              "conflicts",
              "domains",
            ] as const
          ).map((k) =>
            c[k]?.length ? (
              <p key={k}>
                <strong>{k.toUpperCase()} </strong>
                {c[k]
                  ?.map((x) => (typeof x === "string" ? x : JSON.stringify(x)))
                  .join(" · ")}
              </p>
            ) : null,
          )}
        </div>
      ))}
    </>
  );
}
export function Report({
  run: r,
  view,
  open,
}: {
  run: Run;
  view: string;
  open: (r: Run, v: string) => void;
}) {
  const [error, setError] = useState(""),
    [pending, setPending] = useState("");
  const sample = r.mode === "examples" ? samples[+r.session_id] : undefined;
  const path = "/sessions/" + r.mode + "/" + encodeURIComponent(r.session_id);
  const detail = useQuery({
    queryKey: ["detail", path],
    queryFn: () => api<Detail>(path),
    enabled: !sample,
  });
  const html = useQuery({
    queryKey: ["report", path],
    queryFn: async () => comparison(await (await reportFile(r, "html")).text()),
    enabled: !sample && !!r.reports?.html && view !== "Workflow",
  });
  const evidence = useQuery({
    queryKey: ["evidence", path],
    queryFn: () => api<Evidence>(path + "/evidence"),
    enabled: !sample && view === "Evidence",
  });
  const graph = detail.data?.graph_run;
  const checks = graph?.checks || graph?.history || [];
  const chosen = checks[graph?.selected ?? checks.length - 1];
  const olderFiscal =
    r.mode === "live" &&
    /\bFY\s*\d/i.test(r.question) &&
    !!checks.length &&
    !chosen?.target_period;

  const answer =
    detail.data?.answer ||
    detail.data?.history?.filter((x) => x.role === "assistant").at(-1)?.text;
  const rows = sample?.rows
    ? [
        ["Company", "Market share", ...(r.session_id === "0" ? ["Units"] : [])],
        ...sample.rows.map(([name, v, u]) => [
          String(name),
          v + "%",
          ...(u === "—" ? [] : [String(u)]),
        ]),
      ]
    : html.data?.rows || [];
  const stages = [
    [Search, "Research", r.rounds + " search round(s)"],
    [
      Workflow,
      "Analysis",
      graph?.attempts
        ? graph.attempts + " analysis calls"
        : sample
          ? "Saved example"
          : "See session record",
    ],
    [
      ShieldCheck,
      "Verification",
      checks.length
        ? checks.length + " recorded checks"
        : sample
          ? "Review source notes"
          : "No checks recorded",
    ],
    [FileText, "Research outcome", r.status + " · Human review"],
  ] as const;
  const home = view === "Overview";
  const steps = (
    <div className="run">
      {stages.map(([Icon, name, hint]) => (
        <div className="step" key={name}>
          <i>
            <Icon />
          </i>
          <div>
            <b>{name}</b>
            <span>{hint}</span>
          </div>
        </div>
      ))}
    </div>
  );
  async function save(fmt: "pdf" | "html") {
    setPending(fmt);
    setError("");
    try {
      const blob = await reportFile(r, fmt);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        "MarketMind-" +
        r.mode +
        "-" +
        r.session_id +
        "-" +
        r.status +
        "." +
        fmt;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) {
      setError(String(e));
    } finally {
      setPending("");
    }
  }
  const downloads = (
    <div className="downloads">
      {(["pdf", "html"] as const).map((f) =>
        r.reports?.[f] ? (
          <button
            key={f}
            disabled={!!pending}
            className={f === "pdf" ? "primary" : "flat"}
            onClick={() => save(f)}
          >
            <Download />
            {pending === f ? "Preparing…" : "Download " + f.toUpperCase()}
          </button>
        ) : null,
      )}
      {!r.reports?.pdf && !r.reports?.html && (
        <span className="notice">This session has no report export.</span>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
  const summary = (
    <>
      <div className="line">
        <h2>{sample?.title || runTitle(r)}</h2>
        <Tag status={r.status} />
      </div>
      <p className="muted">{sample?.sub || html.data?.heading || r.question}</p>
      {!home && downloads}
      {olderFiscal && (
        <p className="callout">
          Fiscal period not validated against this question. Review the year and
          quarter of each source before using this saved run.
        </p>
      )}
      {chosen?.target_period && (
        <p className="muted">
          Period check · {chosen.target_period} ·{" "}
          {chosen.eligible_labels?.length ?? 0} eligible excerpts
        </p>
      )}
      {!home && (
        <details>
          <summary>Original question</summary>
          <p>{r.question}</p>
        </details>
      )}
      <Err error={html.error} />
      <Brief check={chosen} />
      <Explorer
        rows={rows}
        check={chosen}
        period={sample?.sub || ""}
        source={sample?.refs}
      />
      {html.isLoading ? <p>Loading comparison…</p> : <Table rows={rows} />}
      <p>
        {sample?.note ||
          html.data?.summary ||
          graph?.reason ||
          (!rows.length && home ? answer?.slice(0, 250) : "")}
      </p>
      {(!home || !sample) && (sample || html.data?.method) && (
        <p className="callout">{sample?.review || html.data?.method}</p>
      )}
      {!home &&
        (["fiscal_rows", "snapshot_rows"] as const).map((field) => {
          const items = chosen?.[field];
          if (!items?.length) return null;
          const annual = field === "fiscal_rows";
          return (
            <div className="quarter" key={field}>
              <h2>{annual ? "Annual metric details" : "March snapshots"}</h2>
              <p className="muted">
                {annual
                  ? "Extracted values for review. Headline coverage counts accepted findings only."
                  : "Point-in-time source claims. Excluded from annual growth and rankings."}
              </p>
              {items.map((row) => (
                <details key={row.label + row.metric}>
                  <summary>
                    {row.company} · {row.metric} · {row.value} · {row.period}
                  </summary>
                  <p>{row.excerpt}</p>
                  <small>
                    {row.label} · {row.domain}
                  </small>
                </details>
              ))}
            </div>
          );
        })}
      {chosen?.quarterly_review?.length ? (
        <div className="quarter">
          <h2>Quarterly context</h2>
          <p className="muted">Review only · Excluded from annual findings</p>
          {chosen.quarterly_review.map((row) => (
            <details key={row.label}>
              <summary>
                {row.company} · {row.period} · {row.label}
              </summary>
              <p>{row.excerpt}</p>
              <small>{row.domain}</small>
            </details>
          ))}
        </div>
      ) : null}
      <p className="muted">
        {sample?.refs || graph?.cited_domains?.join(" · ")}
      </p>
    </>
  );
  if (home)
    return (
      <div className="grid">
        <div className="card">
          {summary}
          <div className="line links">
            <button className="text" onClick={() => open(r, "Report")}>
              View report <ArrowRight />
            </button>
            <button className="text" onClick={() => open(r, "Evidence")}>
              Review evidence <ArrowRight />
            </button>
          </div>
        </div>
        <div className="card">
          <div className="line">
            <h2>Agent workflow</h2>
            <button className="text" onClick={() => open(r, "Workflow")}>
              Details <ArrowRight />
            </button>
          </div>
          {steps}
          <div className="mmBrief">
            <strong>Review checklist</strong>
            {sample ? (
              <p>{sample.review}</p>
            ) : (
              <>
                <p>
                  {chosen?.accepted?.length ?? 0} accepted ·{" "}
                  {chosen?.rejected?.length ?? 0} rejected
                </p>
                <span>
                  {chosen?.metric_gaps?.length
                    ? chosen.metric_gaps.join(" · ")
                    : graph?.reason ||
                      "Confirm the reporting period and source before using these results."}
                </span>
              </>
            )}
            <button className="text" onClick={() => open(r, "Evidence")}>
              Inspect sources <ArrowRight />
            </button>
          </div>
          <Err error={detail.error} />
        </div>
      </div>
    );
  return (
    <div className="card panel">
      <div className="row tabs">
        {["Report", "Evidence", "Workflow"].map((s) => (
          <button
            key={s}
            className={view === s ? "primary" : "flat"}
            onClick={() => open(r, s)}
          >
            {s}
          </button>
        ))}
      </div>
      <Err error={detail.error} />
      {detail.isLoading && <p>Opening session…</p>}
      {view === "Report" ? (
        <>
          {summary}
          {answer && (
            <div className="answer">
              <h2>Research findings</h2>
              <Suspense fallback={<p>Loading findings…</p>}>
                <Finding answer={answer} />
              </Suspense>
            </div>
          )}
          {!answer && !sample && detail.data && (
            <p>No completed answer saved.</p>
          )}
        </>
      ) : (
        <>
          <h2>{runTitle(r)}</h2>
          {view === "Workflow" ? (
            <>
              {steps}
              <h3>Decision history</h3>
              <Decisions checks={checks} />
              {!checks.length && (
                <p>
                  {sample
                    ? "This example includes the outcome only."
                    : "No decision events available."}
                </p>
              )}
              <p>{graph?.reason}</p>
            </>
          ) : (
            <>
              {sample ? (
                <>
                  <p>{sample.refs}</p>
                  <p>{sample.review}</p>
                </>
              ) : (
                <>
                  <Err error={evidence.error} />
                  {evidence.isLoading && <p>Loading sources…</p>}
                  {evidence.data?.simulation && (
                    <Decisions checks={evidence.data.history || []} />
                  )}
                  {evidence.data?.sentences.map((x) => (
                    <div className="divider" key={x.label}>
                      <b>
                        {x.label} · {x.domain}
                      </b>
                      <Excerpt text={x.quote} />
                    </div>
                  ))}
                  {evidence.data && !evidence.data.sentences.length && (
                    <p>No source excerpts for this session.</p>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function Excerpt({ text }: { text: string }) {
  const cleaned = text
    .replace(/(?:#+\s*)?Follow Us\s+[^\n]*?\[\.\.\.\]/gi, " […] ")
    .replace(/^\s*[#*•]+\s*/, "")
    .replace(/\s+#{2,}\s+/g, " · ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || cleaned === text) return <p>{text}</p>;
  return (
    <>
      <p>{cleaned}</p>
      <details>
        <summary>Original excerpt</summary>
        <p>{text}</p>
      </details>
    </>
  );
}
