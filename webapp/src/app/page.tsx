"use client";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import catalogJson from "@/data/catalog.json";
import type { Catalog } from "@/lib/types";
import { useStore } from "@/lib/store";
import * as api from "@/lib/api";
import { selectRows } from "@/lib/select";
import Sidebar from "@/components/Sidebar";
import FilterBar from "@/components/FilterBar";
import ProblemTable from "@/components/ProblemTable";
import AddToListButton from "@/components/AddToListButton";

const catalog = catalogJson as unknown as Catalog;
const listNames = Object.fromEntries(catalog.lists.map((l) => [l.key, l.name]));

export default function Home() {
  const { data: session, status } = useSession();
  const authed = !!session?.user?.id;
  const store = useStore();
  const loaded = useStore((s) => s.loaded);
  // Show the table immediately with empty progress. Real progress and custom
  // lists stream in from the API in the background — a memoized row-level
  // update, so we don't wait for a network round-trip before painting.
  // Also: skip the fetch entirely if the Zustand store is already hydrated
  // from a previous page visit in this session.
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    if (!authed) {
      if (!loaded) store.hydrate([], []);
      return;
    }
    if (loaded) return; // already hydrated in this session — don't re-fetch
    let cancelled = false;
    setSyncing(true);
    (async () => {
      try {
        const [p, l] = await Promise.all([api.fetchProgress(), api.fetchCustomLists()]);
        if (!cancelled) store.hydrate(p, l);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, authed, loaded]);

  const filterInput = {
    search: store.search,
    difficulties: store.difficulties,
    patterns: store.patterns,
    topics: store.topics,
    statuses: store.statuses,
    listCounts: store.listCounts,
    companies: store.companies,
    priorityOnly: store.priorityOnly,
    activeSets: store.activeSets,
    combine: store.combine,
    shuffleSeed: store.shuffleSeed,
    sortBy: store.sortBy,
  };
  const rows = useMemo(
    () => selectRows(catalog, store.progress, store.customLists, filterInput),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      store.progress, store.customLists,
      store.search, store.difficulties, store.patterns, store.topics, store.statuses, store.listCounts, store.companies,
      store.priorityOnly, store.activeSets, store.combine, store.shuffleSeed, store.sortBy,
    ]
  );

  return (
    <div className="pt-6">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Practice</h1>
          <p className="text-sm text-ink-faint mt-0.5">
            {catalog.problems.length} problems across {catalog.lists.length} curated sets. Filter, combine, and track.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          {!authed && status !== "loading" && (
            <p className="text-xs text-ink-faint">Progress saves locally until you sign in.</p>
          )}
          {syncing && (
            <p className="text-xs text-ink-faint animate-pulse">Syncing progress…</p>
          )}
        </div>
      </div>

      <Sidebar catalog={catalog} authed={authed} />
      <div className="space-y-3">
        <FilterBar catalog={catalog} count={rows.length} />
        {store.activeSets.some((k) => k.startsWith("custom:")) && authed && (
          <AddToListButton catalog={catalog} rows={rows} />
        )}
        <ProblemTable rows={rows} authed={authed} listNames={listNames} catalog={catalog} />
      </div>
    </div>
  );
}
