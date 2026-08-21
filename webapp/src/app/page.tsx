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
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    (async () => {
      if (authed) {
        const [p, l] = await Promise.all([api.fetchProgress(), api.fetchCustomLists()]);
        store.hydrate(p, l);
      } else {
        store.hydrate([], []);
      }
      setHydrated(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, authed]);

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
        {!authed && status !== "loading" && (
          <p className="text-xs text-ink-faint">Progress saves locally until you sign in.</p>
        )}
      </div>

      <Sidebar catalog={catalog} authed={authed} />
      <div className="space-y-3">
        <FilterBar catalog={catalog} count={rows.length} />
        {store.activeSets.some((k) => k.startsWith("custom:")) && authed && (
          <AddToListButton catalog={catalog} rows={rows} />
        )}
        {hydrated ? (
          <ProblemTable rows={rows} authed={authed} listNames={listNames} catalog={catalog} />
        ) : (
          <div className="text-sm text-ink-faint py-8 text-center">Loading your progress…</div>
        )}
      </div>
    </div>
  );
}
