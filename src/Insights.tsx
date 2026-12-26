import { useState } from "react";
import {
  Layers,
  BookMarked,
  ScanSearch,
  Files,
  ChartNoAxesColumn,
  ChevronRight,
} from "lucide-react";
import type { Check, Run } from "./api";
import "./studio.css";

export function Activity({
  rows,
  total,
  choose,
}: {
  rows: Run[];
  total: number;
  choose?: (s: string) => void;
}) {
  if (!rows.length) return null;
  const groups = [...new Set(rows.map((r) => r.status))];
  const series = groups.map((s) => ({
    s,
    n: rows.filter((r) => r.status === s).length,
  }));
  const stats = [
    { Icon: Files, label: "Matching runs", value: total },
    {
      Icon: ScanSearch,
      label: "Search rounds",
      value: rows.reduce((a, r) => a + r.rounds, 0),
    },
    {
      Icon: BookMarked,
      label: "Bookmarked",
      value: rows.filter((r) => r.bookmarked).length,
    },
  ];
  return (
    <div className="mmStats" aria-label="Research activity">
      {stats.map(({ Icon, label, value }, i) => (
        <div key={label}>
          <Icon />
          <div>
            <b>{value}</b>
            <span>{label}</span>
            <small>{i ? "On this page" : "Across pages"}</small>
          </div>
        </div>
      ))}
      <div className="mmMix">
        <span>Outcomes · {rows.length} shown</span>
        <div className="mmStrip">
          {series.map(({ s, n }) => (
            <i key={s} data-s={s} style={{ flex: n }} />
          ))}
        </div>
        <div className="mmKeys">
          {series.map(({ s, n }) =>
            choose ? (
              <button
                key={s}
                onClick={() => choose(s)}
                title={"Open " + s + " history"}
              >
                {s} {n}
                <ChevronRight />
              </button>
            ) : (
              <span key={s}>
                {s} {n}
              </span>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
type Point = {
  company: string;
  label: string;
  value: number;
  shown: string;
  source: string;
};
export function Explorer({
  check,
  rows,
  period,
  source,
}: {
  check?: Check;
  rows: string[][];
  period: string;
  source?: string;
}) {
  const [metric, set] = useState(""),
    [focus, pick] = useState("");
  const groups = new Map<string, Point[]>();
  const add = (key: string, p: Point) => {
    if (Number.isFinite(p.value))
      groups.set(key, [...(groups.get(key) || []), p]);
  };
  if (
    rows[0]?.[1] === "Market share" &&
    period &&
    rows.length > 2 &&
    rows.slice(1).every((r) => /^\d+(\.\d+)?%$/.test(r[1])) &&
    rows.slice(1).reduce((s, r) => s + parseFloat(r[1]), 0) <= 100
  ) {
    for (const [company, share, count] of rows.slice(1)) {
      add("Market share · " + period, {
        company,
        label: source || "Saved comparison",
        source: "",
        value: parseFloat(share),
        shown: share,
      });
      if (rows[0][2] === "Units" && /^\d[\d,]*$/.test(count || ""))
        add("Units · " + period, {
          company,
          value: Number(count.replaceAll(",", "")),
          shown: count,
          label: source || "Saved comparison",
          source: "",
        });
    }
  }
  if (!check?.conflicts?.length)
    for (const x of check?.fiscal_rows || []) {
      if (x.period !== check?.target_period || !/^FY\d{4}$/.test(x.period))
        continue;
      const match =
        /^(₹|INR\s*|USD\s*)?([+-]?\d[\d,]*(?:\.\d+)?)(%| (?:million|billion|crore|lakh|units|vehicles))?(?: · [+-]?\d+(?:\.\d+)?% YoY)?$/.exec(
          x.value,
        );
      if (!match || (!match[1] && !match[3])) continue;
      const unit = (match[1]?.trim() || "") + (match[3] || "");
      const key = x.metric + " · " + x.period + " · " + unit.trim();
      add(key, {
        company: x.company,
        label: x.label,
        source: x.domain + " · " + x.excerpt,
        value: Number(match[2].replaceAll(",", "")),
        shown: (match[1] || "") + match[2] + (match[3] || ""),
      });
    }
  const keys = [...groups.keys()].filter((k) => {
    const a = groups.get(k)!;
    return a.length > 1 && new Set(a.map((v) => v.company)).size === a.length;
  });
  if (!keys.length) return null;
  const current = keys.includes(metric) ? metric : keys[0],
    items = groups.get(current)!;
  const lo = Math.min(0, ...items.map((x) => x.value)),
    hi = Math.max(0, ...items.map((x) => x.value)),
    range = hi - lo || 1;
  const selected = items.find((x) => x.company === focus) ?? items[0];
  return (
    <div className="mmChart">
      <div className="line">
        <strong>
          <ChartNoAxesColumn /> Compare companies
        </strong>
        <select
          aria-label="Comparison metric"
          className="search"
          value={current}
          onChange={(e) => {
            set(e.target.value);
            pick("");
          }}
        >
          {keys.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      {items.map((x) => (
        <button
          key={x.company}
          aria-pressed={x === selected}
          onClick={() => pick(x.company)}
        >
          <span>{x.company}</span>
          <span className="mmTrack">
            <i
              style={{
                left: ((Math.min(x.value, 0) - lo) / range) * 100 + "%",
                width: (Math.abs(x.value) / range) * 100 + "%",
              }}
            />
          </span>
          <b>{x.shown}</b>
        </button>
      ))}
      <div aria-live="polite" className="mmSource">
        <b>
          {selected.company} · {selected.label}
        </b>{" "}
        {selected.source}
      </div>
      <small>
        Review figures · Select a company to see its source. Check definitions
        before ranking.
      </small>
    </div>
  );
}
export function Brief({ check }: { check?: Check }) {
  const pts = check?.executive?.filter((x) =>
    check.accepted?.includes(x.label),
  );
  if (!pts?.length) return null;
  return (
    <div className="mmBrief">
      <strong>
        <Layers /> Executive summary
      </strong>
      {pts.map((x) => (
        <div key={x.label}>
          <p>
            {x.finding} <small>{x.label}</small>
          </p>
          {x.implication && <span>AI interpretation · {x.implication}</span>}
        </div>
      ))}
      {!!check?.missing?.length && (
        <p>Still missing · {check.missing.join(", ")}</p>
      )}
    </div>
  );
}
