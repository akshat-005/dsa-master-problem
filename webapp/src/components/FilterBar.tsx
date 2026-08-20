"use client";
import { useStore } from "@/lib/store";
import type { Catalog } from "@/lib/types";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
        active ? "bg-ink text-white border-ink" : "border-paper-line text-ink-soft hover:bg-black/5"
      }`}
    >
      {children}
    </button>
  );
}

export default function FilterBar({ catalog: _catalog, count }: { catalog: Catalog; count: number }) {
  const s = useStore();
  const activeSetCount = s.activeSets.length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        onClick={() => s.setSidebarOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium border border-paper-line hover:bg-black/5"
        title="Open problem sets panel"
      >
        <span aria-hidden>☰</span>
        <span>Problem sets</span>
        {activeSetCount > 0 && (
          <span className="ml-1 text-[11px] px-1.5 py-0.5 rounded bg-signal-soft text-signal mono">
            {activeSetCount}
          </span>
        )}
      </button>

      <input
        value={s.search}
        onChange={(e) => s.setSearch(e.target.value)}
        placeholder="Search problems…"
        className="px-3 py-1.5 rounded-md border border-paper-line bg-paper-card text-sm w-56 focus:outline-none focus:ring-2 focus:ring-signal/40"
      />

      <Chip active={s.priorityOnly} onClick={() => s.setPriorityOnly(!s.priorityOnly)}>★ Priority</Chip>

      <div className="mx-1 h-5 w-px bg-paper-line" />

      <Chip active={s.blindMode} onClick={() => s.setBlind(!s.blindMode)}>
        {s.blindMode ? "Blind: on" : "Blind mode"}
      </Chip>
      <Chip active={s.shuffleSeed != null} onClick={() => s.setShuffle(s.shuffleSeed == null)}>
        ⤮ Shuffle
      </Chip>
      <select
        value={s.shuffleSeed != null ? "shuffle" : s.sortBy}
        onChange={(e) => (e.target.value === "shuffle" ? s.setShuffle(true) : s.setSortBy(e.target.value))}
        className="text-xs rounded-md px-2 py-1.5 border border-paper-line bg-paper-card"
        title="Sort order"
      >
        <option value="source">Source order</option>
        <option value="difficulty">Difficulty</option>
        <option value="pattern">Pattern</option>
        <option value="topic">Topic</option>
        <option value="title">Title A–Z</option>
        <option value="shuffle">Shuffled</option>
      </select>

      <button onClick={s.clearFilters} className="text-xs text-ink-faint hover:text-ink px-2 py-1.5">
        Clear filters
      </button>
      <span
        className="ml-auto inline-flex items-baseline gap-1.5 px-3 py-1 rounded-md bg-signal-soft border border-signal/30 text-signal"
        title="Problems matching current filters"
      >
        <span className="mono text-base font-bold leading-none tabular-nums">{count}</span>
        <span className="text-xs font-medium">problem{count === 1 ? "" : "s"}</span>
      </span>
    </div>
  );
}
