"use client";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Catalog, CustomList, Problem, ProgressPatch } from "@/lib/types";
import { useStore } from "@/lib/store";
import { saveProgress, addItem, removeItem } from "@/lib/api";
import { companyColor, companyLogoUrl, sortByPopularity } from "@/lib/companies";

/** Small drag handle rendered on the right edge of a resizable <th>.
 *  - drag to resize the column
 *  - double-click to reset ALL column widths to defaults (Excel-like) */
function ResizeHandle({
  onDown,
  onDoubleClick,
}: {
  onDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}) {
  return (
    <span
      onMouseDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDown(e);
      }}
      onClick={(e) => {
        // don't let a click on the handle toggle a HeaderFilter <details>
        e.preventDefault();
        e.stopPropagation();
      }}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDoubleClick();
      }}
      title="Drag to resize · double-click to reset all"
      className="absolute top-0 right-0 z-10 h-full w-[6px] cursor-col-resize select-none hover:bg-signal/40 active:bg-signal/60 transition-colors"
      aria-hidden
    />
  );
}

/** Styled tooltip that escapes the scroll container by portaling to <body>.
 *  Used on column headers to explain what a column means. */
function InfoTip({ text }: { text: string }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);

  const show = () => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ x: r.left + r.width / 2, y: r.bottom + 8 });
  };
  const hide = () => setPos(null);

  return (
    <>
      <span
        ref={ref}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        // Never toggle a parent <details> when the icon is clicked/focused.
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
        }}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full border text-[10px] font-bold cursor-help select-none border-ink-faint/60 text-ink-faint hover:text-signal hover:border-signal transition-colors align-middle"
        tabIndex={0}
        aria-label={text}
        role="img"
      >
        ?
      </span>
      {pos != null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            style={{ position: "fixed", top: pos.y, left: pos.x, transform: "translateX(-50%)" }}
            className="z-[60] pointer-events-none w-64 rounded-lg bg-ink text-white text-[11.5px] leading-relaxed normal-case font-normal tracking-normal p-2.5 shadow-xl"
          >
            <span
              className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-ink rotate-45"
              aria-hidden
            />
            {text}
          </div>,
          document.body
        )}
    </>
  );
}

const diffClass: Record<string, string> = {
  Easy: "text-easy bg-easy-bg",
  Medium: "text-med bg-med-bg",
  Hard: "text-hard bg-hard-bg",
  Unknown: "text-ink-faint bg-black/5",
};
function fmt(d: string | null) {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

/** A column-header cell that opens a MultiSelect popover on click.
 *  - Clicking outside closes the popover.
 *  - Opening one closes all others (single-open invariant across headers). */
function HeaderFilter({
  label,
  options,
  selected,
  onToggle,
  onClear,
  align = "left",
  colSpan,
  className = "",
  labelOf,
  searchable = false,
  widthClass = "w-56",
  renderOption,
  info,
  onResizeStart,
  onResizeReset,
}: {
  label: string;
  options: string[];
  selected: Set<string>;
  onToggle: (v: string) => void;
  onClear?: () => void;
  align?: "left" | "center" | "right";
  colSpan?: number;
  className?: string;
  labelOf?: (v: string) => string;
  searchable?: boolean;
  widthClass?: string;
  renderOption?: (v: string) => React.ReactNode;
  info?: string;
  onResizeStart?: (e: React.MouseEvent) => void;
  onResizeReset?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDetailsElement | null>(null);

  // Outside-click closes this popover; a click on any other [data-header-filter]
  // also counts as "outside" so only one filter is ever open at a time.
  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setOpen(false);
        if (el.open) el.open = false;
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  const handleToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const isOpen = e.currentTarget.open;
    setOpen(isOpen);
    if (isOpen) {
      // Close every other header filter so only one is ever open.
      document
        .querySelectorAll<HTMLDetailsElement>("details[data-header-filter]")
        .forEach((d) => {
          if (d !== e.currentTarget && d.open) d.open = false;
        });
    }
  };

  const active = selected.size > 0;

  return (
    <th
      colSpan={colSpan}
      className={`py-3.5 px-3 font-semibold relative ${align === "center" ? "text-center" : ""} ${className}`}
      title={active ? undefined : `Click to filter by ${label.toLowerCase()}`}
    >
      <details
        ref={ref}
        open={open}
        onToggle={handleToggle}
        data-header-filter
        className="inline-block"
      >
        <summary
          className={`list-none cursor-pointer select-none inline-flex items-center gap-1.5 rounded-md px-2 py-1 -mx-2 -my-1 transition-colors ${
            active
              ? "bg-signal text-white shadow-sm ring-1 ring-signal"
              : "text-ink-soft hover:bg-black/[0.06] hover:text-ink"
          }`}
        >
          <span className={active ? "font-semibold" : "font-semibold"}>{label}</span>
          {active && (
            <span
              aria-label={`${selected.size} filter${selected.size === 1 ? "" : "s"} active`}
              className="min-w-[18px] text-center text-[10px] leading-4 px-1 rounded-full bg-white text-signal font-bold mono normal-case"
            >
              {selected.size}
            </span>
          )}
          <span
            aria-hidden
            className={`text-[11px] leading-none ${active ? "text-white/90" : "text-ink-soft opacity-70"}`}
          >
            ▾
          </span>
          {info && <InfoTip text={info} />}
        </summary>
        <div
          className={`absolute z-30 mt-1 max-h-80 ${widthClass} rounded-lg border border-paper-line bg-paper-card p-1 shadow-lg normal-case flex flex-col ${
            align === "center" ? "left-1/2 -translate-x-1/2" : align === "right" ? "right-0" : "left-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {searchable && (
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to filter…"
              className="mx-1 mt-1 mb-1 px-2 py-1 rounded border border-paper-line bg-paper text-sm focus:outline-none focus:ring-1 focus:ring-signal/40"
              autoFocus
            />
          )}
          <div className="overflow-auto flex-1">
            {options.length === 0 && (
              <div className="px-2 py-1.5 text-xs text-ink-faint">No options</div>
            )}
            {(() => {
              const q = query.trim().toLowerCase();
              const filtered = q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
              // Cap unbounded lists for scroll perf; searching narrows quickly anyway.
              const capped = filtered.slice(0, 500);
              return (
                <>
                  {capped.map((o) => (
                    <label
                      key={o}
                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 cursor-pointer text-sm text-ink"
                    >
                      <input type="checkbox" checked={selected.has(o)} onChange={() => onToggle(o)} />
                      {renderOption ? (
                        renderOption(o)
                      ) : (
                        <span className="truncate">{(labelOf ? labelOf(o) : o) || "—"}</span>
                      )}
                    </label>
                  ))}
                  {filtered.length > capped.length && (
                    <div className="px-2 py-1 text-[11px] text-ink-faint">
                      Showing {capped.length} of {filtered.length}. Refine your search.
                    </div>
                  )}
                  {filtered.length === 0 && (
                    <div className="px-2 py-1.5 text-xs text-ink-faint">No matches</div>
                  )}
                </>
              );
            })()}
          </div>
          {selected.size > 0 && onClear && (
            <button
              onClick={() => {
                onClear();
                setOpen(false);
                if (ref.current) ref.current.open = false;
              }}
              className="w-full text-left px-2 py-1 mt-1 text-xs text-ink-faint hover:text-ink border-t border-paper-line"
            >
              Clear
            </button>
          )}
        </div>
      </details>
      {onResizeStart && onResizeReset && (
        <ResizeHandle onDown={onResizeStart} onDoubleClick={onResizeReset} />
      )}
    </th>
  );
}

/** Row-level "+ list" popover — toggles membership in the user's custom lists. */
const RowListMenu = memo(function RowListMenu({
  problem,
  customLists,
  authed,
  onChange,
}: {
  problem: Problem;
  customLists: CustomList[];
  authed: boolean;
  onChange: (updated: CustomList[]) => void;
}) {
  const [busy, setBusy] = useState<number | null>(null);

  async function toggle(listId: number) {
    if (busy != null) return;
    const list = customLists.find((l) => l.id === listId);
    if (!list) return;
    const has = list.slugs.includes(problem.slug);
    setBusy(listId);
    try {
      if (has) {
        await removeItem(listId, problem.slug);
        onChange(
          customLists.map((l) =>
            l.id === listId ? { ...l, slugs: l.slugs.filter((s) => s !== problem.slug) } : l
          )
        );
      } else {
        await addItem(listId, problem.slug);
        onChange(
          customLists.map((l) =>
            l.id === listId ? { ...l, slugs: [...l.slugs, problem.slug] } : l
          )
        );
      }
    } finally {
      setBusy(null);
    }
  }

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setOpen(false);
        if (el.open) el.open = false;
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  if (!authed) return null;

  return (
    <details
      ref={ref}
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      className="relative inline-block align-middle"
    >
      <summary
        title="Add to a custom list"
        className="list-none cursor-pointer select-none inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-paper-line text-[11px] text-ink-faint hover:bg-black/5 hover:text-ink"
      >
        + list
      </summary>
      {open && (
        <div
          className="absolute z-20 right-0 mt-1 w-52 rounded-lg border border-paper-line bg-paper-card p-1 shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {customLists.length === 0 ? (
            <div className="px-2 py-2 text-xs text-ink-faint">
              No custom lists yet. Create one in the Problem sets panel.
            </div>
          ) : (
            customLists.map((l) => {
              const has = l.slugs.includes(problem.slug);
              return (
                <label
                  key={l.id}
                  className="flex items-center gap-2 px-2 py-1 rounded hover:bg-black/5 cursor-pointer text-sm"
                >
                  <input
                    type="checkbox"
                    checked={has}
                    disabled={busy != null}
                    onChange={() => toggle(l.id)}
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ background: l.color, border: `1.5px solid ${l.color}` }}
                  />
                  <span className="truncate">{l.name}</span>
                </label>
              );
            })
          )}
        </div>
      )}
    </details>
  );
});

/** Compact company logo, with a letter-fallback if we don't have a domain. */
const CompanyLogo = memo(function CompanyLogo({ name, size = 20 }: { name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const url = companyLogoUrl(name);
  const px = `${size}px`;
  if (!url || failed) {
    return (
      <span
        title={name}
        aria-label={name}
        className="inline-flex items-center justify-center rounded-md text-white font-semibold shrink-0"
        style={{ width: px, height: px, fontSize: size * 0.5, background: companyColor(name) }}
      >
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      title={name}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="inline-block rounded-md bg-white shrink-0"
      style={{ width: px, height: px }}
    />
  );
});

/** Row-level companies cell.
 *  - When the user has a Companies filter active, only shows the intersection
 *    of this row's companies with the filter (no "+N" — user picked them).
 *  - Otherwise, ranks by popularity and shows the top N as logos, plus a
 *    "+M" pill that opens a searchable popover of the full list. */
const RowCompanies = memo(function RowCompanies({ companies, selected }: { companies: string[]; selected: Set<string> }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setOpen(false);
        if (el.open) el.open = false;
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  if (!companies || companies.length === 0) {
    return <span className="text-[11px] text-ink-faint">—</span>;
  }

  const ranked = sortByPopularity(companies);

  // Filter-locked view: show only the companies the user actually filtered on.
  if (selected.size > 0) {
    const intersect = ranked.filter((c) => selected.has(c));
    if (intersect.length === 0) {
      // Shouldn't hit — the row wouldn't have passed the filter — but be safe.
      return <span className="text-[11px] text-ink-faint">—</span>;
    }
    return (
      <div className="flex flex-wrap items-center gap-1.5 max-w-[240px]">
        {intersect.map((c) => (
          <CompanyLogo key={c} name={c} />
        ))}
      </div>
    );
  }

  // Two rows of logos (6 per row) — matches Sean Prashad's density and keeps
  // the +N chip compact.
  const PREVIEW = 12;
  const preview = ranked.slice(0, PREVIEW);
  const rest = ranked.length - preview.length;
  const q = query.trim().toLowerCase();
  const inPopover = q ? ranked.filter((c) => c.toLowerCase().includes(q)) : ranked;

  return (
    <details
      ref={ref}
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      className="relative inline-block align-middle"
    >
      <summary
        title={`Asked at ${companies.length} companies — click for full list`}
        className="list-none cursor-pointer select-none"
      >
        <div className="flex flex-wrap items-center gap-1.5 max-w-[300px]">
          {preview.map((c) => (
            <CompanyLogo key={c} name={c} />
          ))}
          {rest > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-signal-soft text-[11px] text-signal font-semibold whitespace-nowrap hover:bg-signal/20 leading-5">
              +{rest}
            </span>
          )}
        </div>
      </summary>
      {open && (
        <div
          className="absolute z-30 right-0 mt-1 w-72 max-h-80 rounded-lg border border-paper-line bg-paper-card p-2 shadow-lg flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-ink-soft">
              {companies.length} compan{companies.length === 1 ? "y" : "ies"}
            </span>
            <span className="text-[10px] text-ink-faint">ranked by popularity</span>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            className="mb-1.5 px-2 py-1 rounded border border-paper-line bg-paper text-xs focus:outline-none focus:ring-1 focus:ring-signal/40"
          />
          <div className="overflow-auto flex-1">
            {inPopover.length === 0 && (
              <span className="text-xs text-ink-faint px-1">No matches</span>
            )}
            <div className="flex flex-wrap gap-1.5">
              {inPopover.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-md bg-black/5 text-[11px] text-ink-soft"
                >
                  <CompanyLogo name={c} size={14} />
                  <span className="whitespace-nowrap">{c}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </details>
  );
});

/** Row-level sets cell — mirrors RowCompanies. Shows first N set names as
 *  pills; the rest live behind a "+M" chip that opens a popover. */
const RowSets = memo(function RowSets({
  lists,
  listNames,
}: {
  lists: string[];
  listNames: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        setOpen(false);
        if (el.open) el.open = false;
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  if (!lists || lists.length === 0) {
    return <span className="text-[11px] text-ink-faint">—</span>;
  }

  const PREVIEW = 4;
  const preview = lists.slice(0, PREVIEW);
  const rest = lists.length - preview.length;

  const pill = (k: string) => (
    <span
      key={k}
      className="px-1.5 py-0.5 rounded bg-black/5 text-[11px] text-ink-soft whitespace-nowrap"
    >
      {listNames[k] ?? k}
    </span>
  );

  return (
    <details
      ref={ref}
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      className="relative inline-block align-middle"
    >
      <summary
        title={`In ${lists.length} curated set${lists.length === 1 ? "" : "s"} — click for full list`}
        className="list-none cursor-pointer select-none"
      >
        <div className="flex flex-wrap items-center gap-1 max-w-[280px]">
          {preview.map(pill)}
          {rest > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-signal-soft text-[11px] text-signal font-semibold whitespace-nowrap hover:bg-signal/20 leading-5">
              +{rest}
            </span>
          )}
        </div>
      </summary>
      {open && (
        <div
          className="absolute z-30 left-0 mt-1 w-56 rounded-lg border border-paper-line bg-paper-card p-2 shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-xs font-medium text-ink-soft mb-1.5">
            In {lists.length} curated set{lists.length === 1 ? "" : "s"}
          </div>
          <div className="flex flex-wrap gap-1">{lists.map(pill)}</div>
        </div>
      )}
    </details>
  );
});

export default function ProblemTable({
  rows,
  authed,
  listNames,
  catalog,
}: {
  rows: Problem[];
  authed: boolean;
  listNames: Record<string, string>;
  catalog: Catalog;
}) {
  const progress = useStore((s) => s.progress);
  const customLists = useStore((s) => s.customLists);
  const setCustomLists = useStore((s) => s.setCustomLists);
  const applyPatch = useStore((s) => s.applyPatch);
  const blind = useStore((s) => s.blindMode);
  const [notesOpen, setNotesOpen] = useState<string | null>(null);

  // Filter state (subset used by header menus)
  const difficulties = useStore((s) => s.difficulties);
  const patterns = useStore((s) => s.patterns);
  const topics = useStore((s) => s.topics);
  const listCounts = useStore((s) => s.listCounts);
  const companies = useStore((s) => s.companies);
  const toggleIn = useStore((s) => s.toggleIn);
  const clearIn = useStore((s) => s.clearIn);
  const activeSets = useStore((s) => s.activeSets);
  const setActiveSets = useStore((s) => s.setActiveSets);

  // Options for the header filters
  const setOptions = useMemo(
    () => catalog.lists.map((l) => l.key),
    [catalog]
  );
  const listCountOptions = useMemo(() => {
    // The full catalog gives us the largest possible count; cap at "7+".
    let max = 0;
    for (const p of catalog.problems) if (p.lists.length > max) max = p.lists.length;
    const opts: string[] = [];
    for (let i = 1; i <= Math.min(max, 6); i++) opts.push(String(i));
    if (max >= 7) opts.push("7+");
    return opts;
  }, [catalog]);
  const activeSetKeys = useMemo(() => new Set(activeSets), [activeSets]);
  const companyOptions = useMemo(
    () => sortByPopularity(catalog.facets.companies ?? []),
    [catalog]
  );

  async function persist(patch: ProgressPatch) {
    applyPatch(patch); // optimistic
    if (!authed) return;
    try {
      await saveProgress(patch);
    } catch {
      /* keep optimistic; a fuller build would toast + revert */
    }
  }

  const Tick = ({ on, onClick, title }: { on: boolean; onClick: () => void; title: string }) => (
    <button
      title={title}
      onClick={onClick}
      className={`h-6 w-6 grid place-items-center rounded-md border text-[13px] transition-colors ${
        on ? "bg-emerald-500 border-emerald-500 text-white" : "border-paper-line hover:bg-black/5 text-transparent"
      }`}
    >
      ✓
    </button>
  );

  // Column count is used by full-width rows (notes editor + empty state).
  // Non-blind: [✓] / Problem (incl. inline ★) / Diff / Topic / Pattern / Rev x 3 / Conf / In / Sets / Companies / Notes = 11
  // Blind: same minus Topic + Pattern = 9
  const colCount = blind ? 9 : 11;

  // -------- Column widths — stored as fractions so table always fits page --------
  const WIDTHS_KEY = "problemTable.fractions.v2";
  // Fractions summing to ≈1.0. Applied as `width: X%` on <col>. This keeps
  // the table = container width; resizing shifts space between neighbors.
  const DEFAULT_FRACTIONS: Record<string, number> = {
    check: 0.028,
    problem: 0.20,
    diff: 0.056,
    topic: 0.08,
    pattern: 0.10,
    rev1: 0.028,
    rev2: 0.028,
    rev3: 0.028,
    conf: 0.048,
    in: 0.036,
    sets: 0.15,
    companies: 0.17,
    notes: 0.05,
  };
  const [fractions, setFractions] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return DEFAULT_FRACTIONS;
    try {
      const raw = window.localStorage.getItem(WIDTHS_KEY);
      if (raw) return { ...DEFAULT_FRACTIONS, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return DEFAULT_FRACTIONS;
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(WIDTHS_KEY, JSON.stringify(fractions));
    } catch {
      /* quota — ignore */
    }
  }, [fractions]);

  // Column order — matches the order of <col>, <th>, and <td>.
  const colKeys = useMemo<string[]>(
    () =>
      blind
        ? ["check", "problem", "diff", "rev1", "rev2", "rev3", "conf", "in", "sets", "companies", "notes"]
        : ["check", "problem", "diff", "topic", "pattern", "rev1", "rev2", "rev3", "conf", "in", "sets", "companies", "notes"],
    [blind]
  );
  // Normalized fractions of the currently-visible columns (sum to 1 exactly).
  const visibleFractions = useMemo(() => {
    const sum = colKeys.reduce((s, k) => s + (fractions[k] ?? DEFAULT_FRACTIONS[k]), 0);
    const out: Record<string, number> = {};
    for (const k of colKeys) out[k] = (fractions[k] ?? DEFAULT_FRACTIONS[k]) / sum;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fractions, colKeys]);

  // Refs to the <col> elements + the <table> + the drag guide — used during
  // drag. The guide is DOM-manipulated directly (no React state) so we don't
  // re-render 367 rows on every mousemove.
  const colRefs = useRef<Record<string, HTMLTableColElement | null>>({});
  const tableRef = useRef<HTMLTableElement | null>(null);
  const guideRef = useRef<HTMLDivElement | null>(null);

  const MIN_FRAC = 0.02;

  const startResize = (key: string) => (e: React.MouseEvent) => {
    // Find the visible right neighbor to steal space from.
    const idx = colKeys.indexOf(key);
    const nextKey = colKeys[idx + 1];
    if (!nextKey || !tableRef.current) return;

    const table = tableRef.current;
    const tableRect = table.getBoundingClientRect();
    const tableWidth = tableRect.width;
    const startX = e.clientX;
    const startA = visibleFractions[key];
    const startB = visibleFractions[nextKey];
    const pair = startA + startB;

    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    if (guideRef.current) {
      guideRef.current.style.display = "block";
      guideRef.current.style.left = `${e.clientX}px`;
    }

    const onMove = (ev: MouseEvent) => {
      // Direct DOM update — no React state, no table reflow.
      if (guideRef.current) guideRef.current.style.left = `${ev.clientX}px`;
    };
    const onUp = (ev: MouseEvent) => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      if (guideRef.current) guideRef.current.style.display = "none";

      const deltaFrac = (ev.clientX - startX) / tableWidth;
      let newA = startA + deltaFrac;
      // Clamp so both neighbors keep >= MIN_FRAC of table width.
      newA = Math.max(MIN_FRAC, Math.min(pair - MIN_FRAC, newA));
      const newB = pair - newA;

      const visibleSum = colKeys.reduce(
        (s, k) => s + (fractions[k] ?? DEFAULT_FRACTIONS[k]),
        0
      );
      setFractions((prev) => ({
        ...prev,
        [key]: newA * visibleSum,
        [nextKey]: newB * visibleSum,
      }));
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };
  const resetWidths = () => setFractions({ ...DEFAULT_FRACTIONS });

  // Only render a resize handle if the column has a right neighbor to trade
  // width with. The last visible column has none — no handle there.
  const handleFor = (key: string) => {
    const idx = colKeys.indexOf(key);
    if (idx < 0 || idx === colKeys.length - 1) return undefined;
    return startResize(key);
  };

  // Shared header cell classes — larger, higher contrast, obvious as a "row".
  const headTh = "py-3.5 px-3 font-semibold";

  return (
    <div className="rounded-lg border border-paper-line bg-paper-card shadow-sm">
      <div className="flex items-center justify-end px-3 py-1.5 text-[11px] text-ink-faint border-b border-paper-line/60">
        <span className="mr-2">↔ Drag column dividers to resize.</span>
        <button
          onClick={resetWidths}
          className="text-signal hover:underline"
          title="Reset every column to its default width"
        >
          Reset widths
        </button>
      </div>
      <div className="relative">
        <div
          ref={guideRef}
          className="fixed top-0 z-50 w-[2px] h-screen bg-signal/70 pointer-events-none shadow-[0_0_6px_rgba(79,70,229,0.4)]"
          style={{ display: "none", left: 0 }}
          aria-hidden
        />
        <table
          ref={tableRef}
          className="w-full text-sm border-collapse"
          style={{ tableLayout: "fixed" }}
        >
          <colgroup>
            {colKeys.map((k) => (
              <col
                key={k}
                ref={(el) => {
                  colRefs.current[k] = el;
                }}
                style={{ width: `${visibleFractions[k] * 100}%` }}
              />
            ))}
          </colgroup>
        <thead>
          <tr className="text-left text-[12.5px] uppercase tracking-wide text-ink-soft border-b-2 border-paper-line bg-paper">
            <th className={`${headTh} pl-4 pr-1 text-center relative`} title="Done">
              <span aria-hidden>✓</span>
              {handleFor("check") && (
                <ResizeHandle onDown={handleFor("check")!} onDoubleClick={resetWidths} />
              )}
            </th>
            <th className={`${headTh} relative`}>
              Problem
              {handleFor("problem") && (
                <ResizeHandle onDown={handleFor("problem")!} onDoubleClick={resetWidths} />
              )}
            </th>
            <HeaderFilter
              label="Diff"
              options={catalog.facets.difficulties}
              selected={difficulties}
              onToggle={(v) => toggleIn("difficulties", v)}
              onClear={() => clearIn("difficulties")}
              onResizeStart={handleFor("diff")}
              onResizeReset={resetWidths}
            />
            {!blind && (
              <HeaderFilter
                label="Topic"
                options={catalog.facets.topics}
                selected={topics}
                onToggle={(v) => toggleIn("topics", v)}
                onClear={() => clearIn("topics")}
                onResizeStart={handleFor("topic")}
                onResizeReset={resetWidths}
              />
            )}
            {!blind && (
              <HeaderFilter
                label="Pattern"
                options={catalog.facets.patterns}
                selected={patterns}
                onToggle={(v) => toggleIn("patterns", v)}
                onClear={() => clearIn("patterns")}
                onResizeStart={handleFor("pattern")}
                onResizeReset={resetWidths}
              />
            )}
            <th className={`${headTh} text-center relative`} colSpan={3}>
              Revisions
              {handleFor("rev3") && (
                <ResizeHandle onDown={handleFor("rev3")!} onDoubleClick={resetWidths} />
              )}
            </th>
            <th className={`${headTh} text-center relative`}>
              <span className="inline-flex items-center gap-1.5">
                Conf
                <InfoTip text="Your confidence on this problem (1–5). Use it to decide what to revisit — low numbers mean you're not fully solid yet, 5 = you can rewrite it cold." />
              </span>
              {handleFor("conf") && (
                <ResizeHandle onDown={handleFor("conf")!} onDoubleClick={resetWidths} />
              )}
            </th>
            <HeaderFilter
              label="In"
              options={listCountOptions}
              selected={listCounts}
              onToggle={(v) => toggleIn("listCounts", v)}
              onClear={() => clearIn("listCounts")}
              align="center"
              className="text-center"
              info="How many curated sets this problem appears in — 9 means every list (Blind 75, NeetCode 150, Grind, Striver, Sean Prashad, etc.) has it. Higher = more universally-recommended."
              onResizeStart={handleFor("in")}
              onResizeReset={resetWidths}
            />
            <HeaderFilter
              label="Sets"
              options={setOptions}
              labelOf={(k) => listNames[k] ?? k}
              selected={activeSetKeys as Set<string>}
              onToggle={(v) => {
                const next = new Set(activeSetKeys);
                next.has(v) ? next.delete(v) : next.add(v);
                // Preserve any custom:* selections already active.
                const preserved = activeSets.filter((k) => k.startsWith("custom:"));
                const catalogKeys = Array.from(next).filter((k) => !k.startsWith("custom:"));
                setActiveSets([...preserved, ...catalogKeys]);
              }}
              onClear={() => setActiveSets(activeSets.filter((k) => k.startsWith("custom:")))}
              onResizeStart={handleFor("sets")}
              onResizeReset={resetWidths}
            />
            <HeaderFilter
              label="Companies"
              options={companyOptions}
              selected={companies}
              onToggle={(v) => toggleIn("companies", v)}
              onClear={() => clearIn("companies")}
              searchable
              widthClass="w-72"
              align="right"
              renderOption={(c) => (
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CompanyLogo name={c} size={16} />
                  <span className="truncate">{c}</span>
                </span>
              )}
              onResizeStart={handleFor("companies")}
              onResizeReset={resetWidths}
            />
            <th className={`${headTh} relative`}>
              Notes
              {handleFor("notes") && (
                <ResizeHandle onDown={handleFor("notes")!} onDoubleClick={resetWidths} />
              )}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => {
            const pr = progress[p.slug];
            return (
              <>
                <tr
                  key={p.slug}
                  className="cv-row border-b border-paper-line/60 odd:bg-transparent even:bg-black/[0.015] hover:bg-signal-soft/40 transition-colors"
                >
                  <td className="py-2.5 pl-4 pr-1 align-middle w-8">
                    <button
                      title={pr?.attemptedAt ? `Marked done ${fmt(pr.attemptedAt)} — click to unmark` : "Mark as done"}
                      onClick={() => persist({ slug: p.slug, attempted: !pr?.attemptedAt })}
                      aria-pressed={!!pr?.attemptedAt}
                      className={`h-[18px] w-[18px] grid place-items-center rounded border transition-colors ${
                        pr?.attemptedAt
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-ink-faint/70 hover:border-signal hover:bg-signal-soft/50 text-transparent hover:text-signal"
                      }`}
                    >
                      <span className="text-[11px] leading-none font-bold">✓</span>
                    </button>
                  </td>
                  <td className="py-2.5 px-3 max-w-[340px] align-middle">
                    <div className="flex items-center gap-2">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`font-semibold hover:text-signal hover:underline underline-offset-2 ${
                          pr?.attemptedAt ? "text-ink-soft line-through decoration-ink-faint/60" : ""
                        }`}
                      >
                        {p.title}
                      </a>
                      <button
                        title={pr?.priority ? "Unmark priority" : "Mark priority — keep on your short list"}
                        onClick={() => persist({ slug: p.slug, priority: !pr?.priority })}
                        className={`text-lg leading-none shrink-0 transition-transform hover:scale-110 ${
                          pr?.priority
                            ? "text-amber-400 drop-shadow-[0_0_2px_rgba(251,191,36,0.5)]"
                            : "text-black/15 hover:text-amber-400/60"
                        }`}
                      >
                        ★
                      </button>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 align-middle">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${diffClass[p.difficulty]}`}>
                      {p.difficulty}
                    </span>
                  </td>
                  {!blind && (
                    <td className="py-2.5 px-3 align-middle">
                      <span className="inline-block px-2 py-0.5 rounded bg-black/5 text-[11px] text-ink-soft whitespace-nowrap">
                        {p.topic}
                      </span>
                    </td>
                  )}
                  {!blind && (
                    <td className="py-2.5 px-3 align-middle">
                      <span className="inline-block px-2 py-0.5 rounded bg-black/5 text-[11px] text-ink-soft whitespace-nowrap">
                        {p.pattern}
                      </span>
                    </td>
                  )}
                  {(["rev1At", "rev2At", "rev3At"] as const).map((rk, idx) => {
                    const key = (`rev${idx + 1}`) as "rev1" | "rev2" | "rev3";
                    return (
                      <td key={rk} className="py-2.5 px-1 align-middle">
                        <div className="flex justify-center" title={fmt(pr?.[rk] ?? null)}>
                          <Tick
                            on={!!pr?.[rk]}
                            title={fmt(pr?.[rk] ?? null) || `Revision ${idx + 1}`}
                            onClick={() => persist({ slug: p.slug, [key]: !pr?.[rk] } as ProgressPatch)}
                          />
                        </div>
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-2 text-center align-middle">
                    <select
                      value={pr?.confidence ?? ""}
                      onChange={(e) => persist({ slug: p.slug, confidence: e.target.value ? Number(e.target.value) : null })}
                      title="Confidence 1–5 · how well you know this problem"
                      className="text-xs rounded-md px-1.5 py-1 border border-paper-line bg-transparent cursor-pointer hover:border-ink-soft"
                    >
                      <option value="">–</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-2 text-center mono text-xs text-ink-soft align-middle" title={`In ${p.lists.length} curated set${p.lists.length === 1 ? "" : "s"}`}>
                    {p.lists.length}
                  </td>
                  <td className="py-2.5 px-3 align-middle">
                    <div className="flex flex-wrap items-center gap-1">
                      <RowSets lists={p.lists} listNames={listNames} />
                      <RowListMenu
                        problem={p}
                        customLists={customLists}
                        authed={authed}
                        onChange={setCustomLists}
                      />
                    </div>
                  </td>
                  <td className="py-2.5 px-3 align-middle">
                    <RowCompanies companies={p.companies} selected={companies} />
                  </td>
                  <td className="py-2.5 px-3 align-middle">
                    <button
                      onClick={() => setNotesOpen(notesOpen === p.slug ? null : p.slug)}
                      className={`text-xs px-2 py-1 rounded-md border border-paper-line hover:bg-black/5 ${pr?.notes ? "text-signal font-medium" : "text-ink-faint"}`}
                    >
                      {pr?.notes ? "Note •" : "Note"}
                    </button>
                  </td>
                </tr>
                {notesOpen === p.slug && (
                  <tr key={p.slug + "-notes"} className="bg-paper">
                    <td colSpan={colCount} className="px-3 py-2">
                      <textarea
                        defaultValue={pr?.notes ?? ""}
                        placeholder="Revision notes — approach, edge cases, why it clicked…"
                        onBlur={(e) => persist({ slug: p.slug, notes: e.target.value })}
                        className="w-full text-sm rounded-md border border-paper-line p-2 bg-white focus:outline-none min-h-[64px]"
                      />
                    </td>
                  </tr>
                )}
              </>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={colCount} className="py-16 text-center text-ink-faint">
                No problems match these filters. Loosen a filter or clear the set selection.
              </td>
            </tr>
          )}
        </tbody>
        </table>
      </div>
    </div>
  );
}
