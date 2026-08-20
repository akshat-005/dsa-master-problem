"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Catalog, Problem } from "@/lib/types";
import * as api from "@/lib/api";

export default function AddToListButton({ catalog: _catalog, rows }: { catalog: Catalog; rows: Problem[] }) {
  const customLists = useStore((s) => s.customLists);
  const setCustomLists = useStore((s) => s.setCustomLists);
  const activeSets = useStore((s) => s.activeSets);
  const toggleSet = useStore((s) => s.toggleSet);
  const activeCustom = activeSets.find((k) => k.startsWith("custom:"));
  const [busy, setBusy] = useState(false);

  if (!activeCustom) return null;
  const list = customLists.find((l) => "custom:" + l.id === activeCustom);
  if (!list) return null;

  const alreadyIn = new Set(list.slugs);
  const toAdd = rows.filter((r) => !alreadyIn.has(r.slug));
  const empty = list.slugs.length === 0;
  // Filtering only within this list (activeSet == this list, no other filters narrowing)?
  // If so, "Add all filtered" would mean "re-add already-in items" — not useful.
  const filteredEqualsList = rows.length > 0 && toAdd.length === 0;

  async function addAllFiltered() {
    if (toAdd.length === 0) return;
    setBusy(true);
    try {
      for (const r of toAdd) {
        await api.addItem(list!.id, r.slug);
      }
      setCustomLists(
        customLists.map((l) =>
          l.id === list!.id ? { ...l, slugs: [...l.slugs, ...toAdd.map((r) => r.slug)] } : l
        )
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-signal/30 bg-signal-soft/60 px-3 py-2.5 text-sm">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-ink-soft">
          Editing <span className="font-medium text-ink">{list.name}</span> · {list.slugs.length} problem{list.slugs.length === 1 ? "" : "s"} in list.
        </span>
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={addAllFiltered}
            disabled={busy || toAdd.length === 0}
            title={
              toAdd.length === 0
                ? "Every filtered problem is already in this list"
                : `Add ${toAdd.length} filtered problem${toAdd.length === 1 ? "" : "s"} to this list`
            }
            className="text-xs px-2.5 py-1 rounded-md bg-signal text-white hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Adding…" : filteredEqualsList ? "All filtered already in list" : `+ Add ${toAdd.length} filtered`}
          </button>
          <button
            onClick={() => toggleSet(activeCustom!)}
            className="text-xs text-ink-faint hover:text-ink px-2 py-1"
            title="Stop editing this list"
          >
            Done
          </button>
        </div>
      </div>
      {empty && (
        <p className="mt-1.5 text-[12px] text-ink-faint leading-relaxed">
          List is empty. Use the column-header filters (Diff · Topic · Pattern · In) or the
          <span className="mx-1 px-1 py-0.5 rounded bg-black/5 text-ink-soft">☰ Problem sets</span>
          panel to narrow down, then hit <span className="text-ink">+ Add filtered</span> — or click
          <span className="mx-1 px-1 py-0.5 rounded bg-black/5 text-ink-soft">+ list</span>
          on any row to add it one at a time.
        </p>
      )}
    </div>
  );
}
