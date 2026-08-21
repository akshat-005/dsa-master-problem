import type { Catalog, CustomList, Problem, Progress } from "./types";

// deterministic hash for seeded shuffle
function hash(str: string, seed: number): number {
  let h = seed ^ 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967295;
}

const diffRank: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2, Unknown: 3 };

export interface FilterInput {
  search: string;
  difficulties: Set<string>;
  patterns: Set<string>;
  topics: Set<string>;
  statuses: Set<string>;
  listCounts: Set<string>;
  companies: Set<string>;
  priorityOnly: boolean;
  activeSets: string[];
  combine: "or" | "and";
  shuffleSeed: number | null;
  sortBy: string;
}

export function selectRows(
  catalog: Catalog,
  progress: Record<string, Progress>,
  customLists: CustomList[],
  f: FilterInput
): Problem[] {
  const customSlugs = new Map<string, Set<string>>();
  for (const cl of customLists) customSlugs.set("custom:" + cl.id, new Set(cl.slugs));

  const inSet = (p: Problem, key: string) =>
    key.startsWith("custom:") ? customSlugs.get(key)?.has(p.slug) ?? false : p.lists.includes(key);

  const q = f.search.trim().toLowerCase();
  let rows = catalog.problems.filter((p) => {
    if (f.activeSets.length) {
      const test = f.combine === "and"
        ? f.activeSets.every((k) => inSet(p, k))
        : f.activeSets.some((k) => inSet(p, k));
      if (!test) return false;
    }
    if (f.difficulties.size && !f.difficulties.has(p.difficulty)) return false;
    if (f.patterns.size && !f.patterns.has(p.pattern)) return false;
    if (f.topics.size && !f.topics.has(p.topic)) return false;
    if (f.listCounts.size) {
      const n = p.lists.length;
      const bucket = n >= 7 ? "7+" : String(n);
      if (!f.listCounts.has(bucket)) return false;
    }
    if (f.companies.size) {
      // Match if the problem has been asked at ANY selected company (union).
      let hit = false;
      for (const c of p.companies) {
        if (f.companies.has(c)) { hit = true; break; }
      }
      if (!hit) return false;
    }
    if (f.priorityOnly && !progress[p.slug]?.priority) return false;
    if (f.statuses.size) {
      const st = progress[p.slug]?.status ?? "Todo";
      if (!f.statuses.has(st)) return false;
    }
    if (q && !(p.title.toLowerCase().includes(q) || p.slug.includes(q))) return false;
    return true;
  });

  // ordering
  if (f.shuffleSeed != null) {
    rows = [...rows].sort((a, b) => hash(a.slug, f.shuffleSeed!) - hash(b.slug, f.shuffleSeed!));
    return rows;
  }
  // single-set source order
  if (f.sortBy === "source" && f.activeSets.length === 1 && !f.activeSets[0].startsWith("custom:")) {
    const meta = catalog.lists.find((l) => l.key === f.activeSets[0]);
    if (meta) {
      const pos = new Map(meta.slugs.map((s, i) => [s, i]));
      rows = [...rows].sort((a, b) => (pos.get(a.slug) ?? 1e9) - (pos.get(b.slug) ?? 1e9));
      return rows;
    }
  }
  const by = f.sortBy;
  rows = [...rows].sort((a, b) => {
    if (by === "difficulty") return diffRank[a.difficulty] - diffRank[b.difficulty] || a.title.localeCompare(b.title);
    if (by === "pattern") return a.pattern.localeCompare(b.pattern) || a.title.localeCompare(b.title);
    if (by === "topic") return a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title);
    if (by === "title") return a.title.localeCompare(b.title);
    return 0; // source order = catalog order
  });
  return rows;
}
