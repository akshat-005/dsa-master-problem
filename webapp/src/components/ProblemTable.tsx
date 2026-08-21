"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Catalog, CustomList, Problem, ProgressPatch, Status } from "@/lib/types";
import { STATUSES } from "@/lib/types";
import { useStore } from "@/lib/store";
import { saveProgress, addItem, removeItem } from "@/lib/api";
import { companyColor, companyLogoUrl, sortByPopularity } from "@/lib/companies";

const diffClass: Record<string, string> = {
  Easy: "text-easy bg-easy-bg",
  Medium: "text-med bg-med-bg",
  Hard: "text-hard bg-hard-bg",
  Unknown: "text-ink-faint bg-black/5",
};
const statusClass: Record<string, string> = {
  Todo: "bg-black/5 text-ink-faint",
  Attempted: "bg-blue-50 text-blue-700",
  Solved: "bg-emerald-50 text-emerald-700",
  "Needs Review": "bg-orange-50 text-orange-700",
  Mastered: "bg-signal-soft text-signal",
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
      className={`py-2.5 px-2 font-medium relative ${align === "center" ? "text-center" : ""} ${className}`}
    >
      <details
        ref={ref}
        open={open}
        onToggle={handleToggle}
        data-header-filter
        className="inline-block"
      >
        <summary
          className={`list-none cursor-pointer select-none inline-flex items-center gap-1 rounded px-1.5 py-0.5 -mx-1.5 -my-0.5 transition-colors ${
            active
              ? "bg-signal text-white shadow-sm ring-1 ring-signal"
              : "text-ink-faint hover:bg-black/5"
          }`}
        >
          <span className={active ? "font-semibold" : ""}>{label}</span>
          {active && (
            <span
              aria-label={`${selected.size} filter${selected.size === 1 ? "" : "s"} active`}
              className="min-w-[16px] text-center text-[10px] leading-4 px-1 rounded-full bg-white text-signal font-bold mono normal-case"
            >
              {selected.size}
            </span>
          )}
          <span
            aria-hidden
            className={`text-[9px] ${active ? "text-white/80" : "text-ink-faint"}`}
          >
            ▾
          </span>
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
    </th>
  );
}

/** Row-level "+ list" popover — toggles membership in the user's custom lists. */
function RowListMenu({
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
    </details>
  );
}

/** Compact company logo, with a letter-fallback if we don't have a domain. */
function CompanyLogo({ name, size = 20 }: { name: string; size?: number }) {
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
}

/** Row-level companies cell.
 *  - When the user has a Companies filter active, only shows the intersection
 *    of this row's companies with the filter (no "+N" — user picked them).
 *  - Otherwise, ranks by popularity and shows the top N as logos, plus a
 *    "+M" pill that opens a searchable popover of the full list. */
function RowCompanies({ companies, selected }: { companies: string[]; selected: Set<string> }) {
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
      <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
        {intersect.map((c) => (
          <CompanyLogo key={c} name={c} />
        ))}
      </div>
    );
  }

  const PREVIEW = 6;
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
        <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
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
    </details>
  );
}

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
  const statuses = useStore((s) => s.statuses);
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
  // +1 for the new Companies column.
  const colCount = blind ? 13 : 15;

  return (
    <div className="overflow-x-auto rounded-lg border border-paper-line bg-paper-card">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-ink-faint border-b border-paper-line bg-paper">
            <th className="py-2.5 pl-3 pr-2 font-medium w-8">#</th>
            <th className="py-2.5 px-2 font-medium">Problem</th>
            <HeaderFilter
              label="Diff"
              options={catalog.facets.difficulties}
              selected={difficulties}
              onToggle={(v) => toggleIn("difficulties", v)}
              onClear={() => clearIn("difficulties")}
            />
            {!blind && (
              <HeaderFilter
                label="Topic"
                options={catalog.facets.topics}
                selected={topics}
                onToggle={(v) => toggleIn("topics", v)}
                onClear={() => clearIn("topics")}
              />
            )}
            {!blind && (
              <HeaderFilter
                label="Pattern"
                options={catalog.facets.patterns}
                selected={patterns}
                onToggle={(v) => toggleIn("patterns", v)}
                onClear={() => clearIn("patterns")}
              />
            )}
            <HeaderFilter
              label="Status"
              options={STATUSES as unknown as string[]}
              selected={statuses}
              onToggle={(v) => toggleIn("statuses", v)}
              onClear={() => clearIn("statuses")}
            />
            <th className="py-2.5 px-2 font-medium text-center">Done</th>
            <th className="py-2.5 px-2 font-medium text-center" colSpan={3}>Revisions</th>
            <th className="py-2.5 px-2 font-medium text-center">Conf</th>
            <th className="py-2.5 px-2 font-medium text-center">★</th>
            <HeaderFilter
              label="In"
              options={listCountOptions}
              selected={listCounts}
              onToggle={(v) => toggleIn("listCounts", v)}
              onClear={() => clearIn("listCounts")}
              align="center"
              className="text-center w-10"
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
            />
            <th className="py-2.5 px-2 font-medium">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => {
            const pr = progress[p.slug];
            const st = (pr?.status ?? "Todo") as Status;
            return (
              <>
                <tr key={p.slug} className="border-b border-paper-line/70 hover:bg-black/[0.015]">
                  <td className="py-1.5 pl-3 pr-2 text-ink-faint mono text-xs">{i + 1}</td>
                  <td className="py-1.5 px-2 max-w-[320px]">
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium hover:text-signal hover:underline underline-offset-2"
                    >
                      {p.title}
                    </a>
                  </td>
                  <td className="py-1.5 px-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${diffClass[p.difficulty]}`}>
                      {p.difficulty}
                    </span>
                  </td>
                  {!blind && <td className="py-1.5 px-2 text-ink-soft text-xs">{p.topic}</td>}
                  {!blind && <td className="py-1.5 px-2 text-ink-soft text-xs">{p.pattern}</td>}
                  <td className="py-1.5 px-2">
                    <select
                      value={st}
                      onChange={(e) => persist({ slug: p.slug, status: e.target.value as Status })}
                      className={`text-xs rounded-md px-1.5 py-1 border-0 font-medium cursor-pointer ${statusClass[st]}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1.5 px-2">
                    <div className="flex justify-center" title={fmt(pr?.attemptedAt ?? null)}>
                      <Tick on={!!pr?.attemptedAt} title={fmt(pr?.attemptedAt ?? null) || "Mark done"} onClick={() => persist({ slug: p.slug, attempted: !pr?.attemptedAt })} />
                    </div>
                  </td>
                  {(["rev1At", "rev2At", "rev3At"] as const).map((rk, idx) => {
                    const key = (`rev${idx + 1}`) as "rev1" | "rev2" | "rev3";
                    return (
                      <td key={rk} className="py-1.5 px-1">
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
                  <td className="py-1.5 px-2 text-center">
                    <select
                      value={pr?.confidence ?? ""}
                      onChange={(e) => persist({ slug: p.slug, confidence: e.target.value ? Number(e.target.value) : null })}
                      className="text-xs rounded-md px-1 py-1 border border-paper-line bg-transparent cursor-pointer"
                    >
                      <option value="">–</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1.5 px-2 text-center">
                    <button
                      title="Priority"
                      onClick={() => persist({ slug: p.slug, priority: !pr?.priority })}
                      className={`text-base leading-none ${pr?.priority ? "text-amber-500" : "text-black/15 hover:text-black/30"}`}
                    >
                      ★
                    </button>
                  </td>
                  <td className="py-1.5 px-2 text-center mono text-xs text-ink-soft" title={`In ${p.lists.length} curated set${p.lists.length === 1 ? "" : "s"}`}>
                    {p.lists.length}
                  </td>
                  <td className="py-1.5 px-2">
                    <div className="flex flex-wrap items-center gap-1 max-w-[260px]">
                      {p.lists.map((k) => (
                        <span key={k} className="px-1.5 py-0.5 rounded bg-black/5 text-[11px] text-ink-soft whitespace-nowrap">
                          {listNames[k] ?? k}
                        </span>
                      ))}
                      <RowListMenu
                        problem={p}
                        customLists={customLists}
                        authed={authed}
                        onChange={setCustomLists}
                      />
                    </div>
                  </td>
                  <td className="py-1.5 px-2">
                    <RowCompanies companies={p.companies} selected={companies} />
                  </td>
                  <td className="py-1.5 px-2">
                    <button
                      onClick={() => setNotesOpen(notesOpen === p.slug ? null : p.slug)}
                      className={`text-xs px-2 py-1 rounded-md border border-paper-line hover:bg-black/5 ${pr?.notes ? "text-signal" : "text-ink-faint"}`}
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
  );
}
