export type Difficulty = "Easy" | "Medium" | "Hard" | "Unknown";

export interface Problem {
  slug: string;
  title: string;
  url: string;
  difficulty: Difficulty;
  topic: string;
  pattern: string;
  lists: string[]; // built-in list keys this problem belongs to
  companies: string[]; // companies that have asked this problem (from liquidslr/leetcode-company-wise-problems)
}

export interface ListMeta {
  key: string;
  name: string;
  count: number;
  slugs: string[]; // source order
}

export interface Catalog {
  lists: ListMeta[];
  problems: Problem[];
  facets: { difficulties: string[]; patterns: string[]; topics: string[]; companies: string[] };
  version: number;
  generatedAt: string;
}

export type Status = "Todo" | "Attempted" | "Solved" | "Needs Review" | "Mastered";
export const STATUSES: Status[] = ["Todo", "Attempted", "Solved", "Needs Review", "Mastered"];

export interface Progress {
  slug: string;
  status: Status;
  attemptedAt: string | null;
  rev1At: string | null;
  rev2At: string | null;
  rev3At: string | null;
  confidence: number | null;
  priority: boolean;
  notes: string;
}

export interface CustomList {
  id: number;
  name: string;
  color: string;
  slugs: string[];
}

export interface ProgressPatch {
  slug: string;
  status?: Status;
  confidence?: number | null;
  priority?: boolean;
  notes?: string;
  attempted?: boolean;
  rev1?: boolean;
  rev2?: boolean;
  rev3?: boolean;
}
