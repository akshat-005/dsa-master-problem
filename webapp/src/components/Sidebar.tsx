"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import type { Catalog } from "@/lib/types";
import * as api from "@/lib/api";

export default function Sidebar({ catalog, authed }: { catalog: Catalog; authed: boolean }) {
  const s = useStore();
  const customLists = useStore((st) => st.customLists);
  const setCustomLists = useStore((st) => st.setCustomLists);
  const open = useStore((st) => st.sidebarOpen);
  const setOpen = useStore((st) => st.setSidebarOpen);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const rowBtn = (key: string, label: string, count: number, color?: string) => {
    const active = s.activeSets.includes(key);
    return (
      <button
        key={key}
        onClick={() => s.toggleSet(key)}
        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm transition-colors ${
          active ? "bg-signal-soft text-signal font-medium" : "hover:bg-black/5 text-ink-soft"
        }`}
      >
        <span
          className="h-2.5 w-2.5 rounded-sm shrink-0"
          style={{ background: active ? color ?? "#4f46e5" : "transparent", border: `1.5px solid ${color ?? "#9ca3af"}` }}
        />
        <span className="truncate text-left flex-1">{label}</span>
        <span className="mono text-xs text-ink-faint">{count}</span>
      </button>
    );
  };

  async function create() {
    if (!newName.trim() || !authed) return;
    setCreating(true);
    try {
      const list = await api.createList(newName.trim(), "#4f46e5");
      setCustomLists([...customLists, list]);
      setNewName("");
    } finally {
      setCreating(false);
    }
  }
  async function remove(id: number) {
    await api.deleteList(id);
    setCustomLists(customLists.filter((l) => l.id !== id));
    if (s.activeSets.includes("custom:" + id)) s.toggleSet("custom:" + id);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden
        className={`fixed inset-0 z-40 bg-black/25 transition-opacity ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
      {/* Drawer */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[290px] bg-paper-card border-r border-paper-line shadow-xl transition-transform ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between px-4 h-14 border-b border-paper-line">
          <h2 className="font-semibold tracking-tight">Problem sets</h2>
          <button
            onClick={() => setOpen(false)}
            className="h-8 w-8 grid place-items-center rounded-md hover:bg-black/5 text-ink-soft"
            aria-label="Close panel"
          >
            ×
          </button>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto h-[calc(100%-3.5rem)]">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Curated</h3>
              {s.activeSets.length > 1 && (
                <button
                  onClick={() => s.setCombine(s.combine === "or" ? "and" : "or")}
                  className="text-[11px] px-1.5 py-0.5 rounded bg-black/5 text-ink-soft hover:bg-black/10"
                  title="How multiple selected sets combine"
                >
                  {s.combine === "or" ? "match ANY" : "match ALL"}
                </button>
              )}
            </div>
            <div className="space-y-0.5">
              {catalog.lists.map((l) => rowBtn(l.key, l.name, l.count))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-faint mb-1.5">My lists</h3>
            {!authed && <p className="text-xs text-ink-faint px-1">Sign in to create custom lists.</p>}
            <div className="space-y-0.5">
              {customLists.map((cl) => (
                <div key={cl.id} className="group flex items-center">
                  {rowBtn("custom:" + cl.id, cl.name, cl.slugs.length, cl.color)}
                  <button
                    onClick={() => remove(cl.id)}
                    className="opacity-0 group-hover:opacity-100 text-ink-faint hover:text-hard px-1 text-sm"
                    title="Delete list"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            {authed && (
              <div className="mt-2 flex gap-1">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && create()}
                  placeholder="New list (e.g. Weekend)"
                  className="flex-1 min-w-0 text-xs px-2 py-1 rounded-md border border-paper-line bg-paper-card"
                />
                <button
                  onClick={create}
                  disabled={creating || !newName.trim()}
                  className="text-xs px-2 py-1 rounded-md bg-ink text-white disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            )}
            {authed && customLists.length > 0 && (
              <p className="mt-3 text-[11px] text-ink-faint leading-relaxed px-1">
                Tip: open a list here, then use the filter bar to narrow, and hit
                <span className="mx-1 px-1 py-0.5 rounded bg-black/5 text-ink-soft">Add all filtered</span>
                to build it. Or use the <span className="mono">+ list</span> button on any row to add one at a time.
              </p>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
