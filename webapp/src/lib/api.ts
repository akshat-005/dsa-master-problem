"use client";
import type { CustomList, Progress, ProgressPatch } from "./types";

async function jpost(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || "Request failed");
  return res.json();
}

export async function fetchProgress(): Promise<Progress[]> {
  const res = await fetch("/api/progress", { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.progress ?? []).map((r: Record<string, unknown>) => ({
    slug: r.slug,
    status: r.status,
    attemptedAt: r.attemptedAt ?? null,
    rev1At: r.rev1At ?? null,
    rev2At: r.rev2At ?? null,
    rev3At: r.rev3At ?? null,
    confidence: r.confidence ?? null,
    priority: !!r.priority,
    notes: r.notes ?? "",
  }));
}

export async function saveProgress(patch: ProgressPatch): Promise<void> {
  await jpost("/api/progress", patch);
}

export async function fetchCustomLists(): Promise<CustomList[]> {
  const res = await fetch("/api/custom-lists", { cache: "no-store" });
  if (!res.ok) return [];
  return (await res.json()).lists ?? [];
}
export const createList = (name: string, color: string) =>
  jpost("/api/custom-lists", { action: "create", name, color }).then((d) => d.list as CustomList);
export const renameList = (id: number, name: string, color: string) =>
  jpost("/api/custom-lists", { action: "rename", id, name, color });
export const deleteList = (id: number) =>
  jpost("/api/custom-lists", { action: "delete", id });
export const addItem = (listId: number, slug: string) =>
  jpost("/api/custom-lists", { action: "addItem", listId, slug });
export const removeItem = (listId: number, slug: string) =>
  jpost("/api/custom-lists", { action: "removeItem", listId, slug });
