"use client";
import { create } from "zustand";
import type { CustomList, Progress, ProgressPatch, Status } from "./types";

type Combine = "or" | "and";

interface State {
  // filters
  search: string;
  difficulties: Set<string>;
  patterns: Set<string>;
  topics: Set<string>;
  statuses: Set<string>;
  listCounts: Set<string>; // "1".."6" and "7+" — how many built-in sets a problem appears in
  companies: Set<string>; // filter by companies that have asked the problem
  priorityOnly: boolean;
  // set selection (built-in list keys and `custom:<id>`)
  activeSets: string[];
  combine: Combine;
  // view
  sidebarOpen: boolean; // sets drawer
  blindMode: boolean;
  shuffleSeed: number | null;
  sortBy: string; // "source" | "difficulty" | "pattern" | "topic" | "title"
  // data
  progress: Record<string, Progress>;
  customLists: CustomList[];
  loaded: boolean;

  setSearch: (v: string) => void;
  toggleIn: (key: "difficulties" | "patterns" | "topics" | "statuses" | "listCounts" | "companies", v: string) => void;
  clearIn: (key: "difficulties" | "patterns" | "topics" | "statuses" | "listCounts" | "companies") => void;
  clearFilters: () => void;
  setPriorityOnly: (v: boolean) => void;
  toggleSet: (key: string) => void;
  setActiveSets: (keys: string[]) => void;
  setCombine: (c: Combine) => void;
  setSidebarOpen: (v: boolean) => void;
  setBlind: (v: boolean) => void;
  setShuffle: (on: boolean) => void;
  setSortBy: (v: string) => void;

  hydrate: (p: Progress[], lists: CustomList[]) => void;
  applyPatch: (patch: ProgressPatch) => void;
  setCustomLists: (lists: CustomList[]) => void;
}

const emptyProgress = (slug: string): Progress => ({
  slug,
  status: "Todo",
  attemptedAt: null,
  rev1At: null,
  rev2At: null,
  rev3At: null,
  confidence: null,
  priority: false,
  notes: "",
});

export const useStore = create<State>((set, get) => ({
  search: "",
  difficulties: new Set(),
  patterns: new Set(),
  topics: new Set(),
  statuses: new Set(),
  listCounts: new Set(),
  companies: new Set(),
  priorityOnly: false,
  activeSets: [],
  combine: "or",
  sidebarOpen: false,
  blindMode: false,
  shuffleSeed: null,
  sortBy: "source",
  progress: {},
  customLists: [],
  loaded: false,

  setSearch: (v) => set({ search: v }),
  toggleIn: (key, v) =>
    set((s) => {
      const next = new Set(s[key]);
      next.has(v) ? next.delete(v) : next.add(v);
      return { [key]: next } as Partial<State>;
    }),
  clearIn: (key) => set(({ [key]: new Set() } as unknown as Partial<State>)),
  clearFilters: () =>
    set({
      search: "",
      difficulties: new Set(),
      patterns: new Set(),
      topics: new Set(),
      statuses: new Set(),
      listCounts: new Set(),
      companies: new Set(),
      priorityOnly: false,
    }),
  setPriorityOnly: (v) => set({ priorityOnly: v }),
  toggleSet: (key) =>
    set((s) => ({
      activeSets: s.activeSets.includes(key)
        ? s.activeSets.filter((k) => k !== key)
        : [...s.activeSets, key],
    })),
  setActiveSets: (keys) => set({ activeSets: keys }),
  setCombine: (c) => set({ combine: c }),
  setSidebarOpen: (v) => set({ sidebarOpen: v }),
  setBlind: (v) => set({ blindMode: v }),
  setShuffle: (on) => set({ shuffleSeed: on ? Date.now() % 2147483647 : null }),
  setSortBy: (v) => set({ sortBy: v, shuffleSeed: null }),

  hydrate: (p, lists) => {
    const map: Record<string, Progress> = {};
    for (const row of p) map[row.slug] = row;
    set({ progress: map, customLists: lists, loaded: true });
  },
  setCustomLists: (lists) => set({ customLists: lists }),
  applyPatch: (patch) =>
    set((s) => {
      const cur = s.progress[patch.slug] ?? emptyProgress(patch.slug);
      const next: Progress = { ...cur };
      if (patch.status !== undefined) next.status = patch.status as Status;
      if (patch.confidence !== undefined) next.confidence = patch.confidence;
      if (patch.priority !== undefined) next.priority = patch.priority;
      if (patch.notes !== undefined) next.notes = patch.notes;
      const stamp = (flag: boolean | undefined, val: string | null) =>
        flag === undefined ? val : flag ? val ?? new Date().toISOString() : null;
      next.attemptedAt = stamp(patch.attempted, cur.attemptedAt);
      next.rev1At = stamp(patch.rev1, cur.rev1At);
      next.rev2At = stamp(patch.rev2, cur.rev2At);
      next.rev3At = stamp(patch.rev3, cur.rev3At);
      return { progress: { ...s.progress, [patch.slug]: next } };
    }),
}));
