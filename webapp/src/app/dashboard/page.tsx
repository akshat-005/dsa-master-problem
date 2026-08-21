"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import catalogJson from "@/data/catalog.json";
import type { Catalog } from "@/lib/types";
import { useStore } from "@/lib/store";
import * as api from "@/lib/api";

const catalog = catalogJson as unknown as Catalog;

function pct(n: number, d: number) {
  if (!d) return 0;
  return Math.round((n / d) * 100);
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const authed = !!session?.user?.id;
  const progress = useStore((s) => s.progress);
  const hydrate = useStore((s) => s.hydrate);
  const customLists = useStore((s) => s.customLists);
  const loaded = useStore((s) => s.loaded);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    if (!authed) {
      if (!loaded) hydrate([], []);
      return;
    }
    if (loaded) return; // already hydrated in this session
    let cancelled = false;
    setSyncing(true);
    (async () => {
      try {
        const [p, l] = await Promise.all([api.fetchProgress(), api.fetchCustomLists()]);
        if (!cancelled) hydrate(p, l);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, authed, loaded]);

  // Counters — new semantics after dropping the Status column from the table:
  //   Solved   = checkbox ticked (attemptedAt is set)
  //   Mastered = confidence >= 4
  //   Review   = starred (priority)
  const countFor = (slugs: string[]) => {
    let solved = 0, mastered = 0, review = 0;
    for (const s of slugs) {
      const p = progress[s];
      if (!p) continue;
      if (p.attemptedAt) solved++;
      if ((p.confidence ?? 0) >= 4) mastered++;
      if (p.priority) review++;
    }
    return { solved, mastered, review };
  };

  const rows = catalog.lists.map((l) => ({
    key: l.key,
    name: l.name,
    total: l.count,
    ...countFor(l.slugs),
  }));

  const overall = {
    total: catalog.problems.length,
    ...countFor(catalog.problems.map((p) => p.slug)),
  };

  const Stat = ({ label, value }: { label: string; value: number | string }) => (
    <div className="rounded-lg border border-paper-line bg-paper-card p-4">
      <div className="text-xs uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="text-2xl font-semibold mono mt-1">{value}</div>
    </div>
  );

  return (
    <div className="pt-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-ink-faint mt-0.5">Progress across every set, in one glance.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total problems" value={overall.total} />
        <Stat label="Solved" value={overall.solved} />
        <Stat label="Mastered" value={overall.mastered} />
        <Stat label="Needs review" value={overall.review} />
      </div>

      <div className="rounded-lg border border-paper-line bg-paper-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-ink-faint border-b border-paper-line bg-paper">
              <th className="py-2.5 px-3 font-medium">Set</th>
              <th className="py-2.5 px-3 font-medium text-right">Total</th>
              <th className="py-2.5 px-3 font-medium text-right" title="Checkbox ticked in the Problems table">Solved</th>
              <th className="py-2.5 px-3 font-medium text-right" title="Confidence set to 4 or 5">Mastered</th>
              <th className="py-2.5 px-3 font-medium text-right" title="Starred (priority) — keep on your short list">Review</th>
              <th className="py-2.5 px-3 font-medium">Done</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-paper-line/70">
                <td className="py-2 px-3 font-medium">{r.name}</td>
                <td className="py-2 px-3 text-right mono text-ink-faint">{r.total}</td>
                <td className="py-2 px-3 text-right mono text-emerald-700">{r.solved}</td>
                <td className="py-2 px-3 text-right mono text-signal">{r.mastered}</td>
                <td className="py-2 px-3 text-right mono text-amber-600">{r.review}</td>
                <td className="py-2 px-3">
                  <div className="flex items-center gap-2 min-w-[180px]">
                    <div className="flex-1 h-2 rounded-full bg-black/5 overflow-hidden">
                      <div
                        className="h-full bg-signal transition-[width]"
                        style={{ width: `${pct(r.solved, r.total)}%` }}
                      />
                    </div>
                    <span className="mono text-xs text-ink-faint w-10 text-right">{pct(r.solved, r.total)}%</span>
                  </div>
                </td>
              </tr>
            ))}
            {customLists.map((cl) => {
              const c = countFor(cl.slugs);
              const total = cl.slugs.length;
              return (
                <tr key={"cl-" + cl.id} className="border-b border-paper-line/70 bg-signal-soft/30">
                  <td className="py-2 px-3 font-medium">
                    {cl.name} <span className="text-ink-faint font-normal text-xs">· custom</span>
                  </td>
                  <td className="py-2 px-3 text-right mono text-ink-faint">{total}</td>
                  <td className="py-2 px-3 text-right mono text-emerald-700">{c.solved}</td>
                  <td className="py-2 px-3 text-right mono text-signal">{c.mastered}</td>
                  <td className="py-2 px-3 text-right mono text-amber-600">{c.review}</td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2 min-w-[180px]">
                      <div className="flex-1 h-2 rounded-full bg-black/5 overflow-hidden">
                        <div className="h-full bg-signal" style={{ width: `${pct(c.solved, total)}%` }} />
                      </div>
                      <span className="mono text-xs text-ink-faint w-10 text-right">{pct(c.solved, total)}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {syncing && <p className="text-xs text-ink-faint animate-pulse">Syncing progress…</p>}
    </div>
  );
}
