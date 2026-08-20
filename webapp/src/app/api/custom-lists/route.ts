import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { customLists, customListItems } from "@/db/schema";

export const dynamic = "force-dynamic";

async function requireUser() {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function GET() {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ lists: [] });
  const lists = await db.select().from(customLists).where(eq(customLists.userId, userId));
  const items = lists.length
    ? await db.select().from(customListItems)
    : [];
  const itemsByList: Record<number, string[]> = {};
  for (const it of items) {
    if (lists.find((l) => l.id === it.listId)) {
      (itemsByList[it.listId] ||= []).push(it.slug);
    }
  }
  return NextResponse.json({
    lists: lists.map((l) => ({ ...l, slugs: itemsByList[l.id] ?? [] })),
  });
}

export async function POST(req: Request) {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json();
  const action = body?.action as string;

  switch (action) {
    case "create": {
      const [row] = await db
        .insert(customLists)
        .values({ userId, name: String(body.name || "Untitled").slice(0, 80), color: body.color || "#4f46e5" })
        .returning();
      return NextResponse.json({ list: { ...row, slugs: [] } });
    }
    case "rename": {
      await db
        .update(customLists)
        .set({ name: String(body.name).slice(0, 80), color: body.color })
        .where(and(eq(customLists.id, body.id), eq(customLists.userId, userId)));
      return NextResponse.json({ ok: true });
    }
    case "delete": {
      await db
        .delete(customLists)
        .where(and(eq(customLists.id, body.id), eq(customLists.userId, userId)));
      return NextResponse.json({ ok: true });
    }
    case "addItem":
    case "removeItem": {
      // verify ownership
      const [owned] = await db
        .select({ id: customLists.id })
        .from(customLists)
        .where(and(eq(customLists.id, body.listId), eq(customLists.userId, userId)));
      if (!owned) return NextResponse.json({ error: "Not found." }, { status: 404 });
      if (action === "addItem") {
        await db
          .insert(customListItems)
          .values({ listId: body.listId, slug: body.slug })
          .onConflictDoNothing();
      } else {
        await db
          .delete(customListItems)
          .where(and(eq(customListItems.listId, body.listId), eq(customListItems.slug, body.slug)));
      }
      return NextResponse.json({ ok: true });
    }
    default:
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }
}
