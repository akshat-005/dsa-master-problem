import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { progress } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ progress: [] });
  const rows = await db
    .select()
    .from(progress)
    .where(eq(progress.userId, session.user.id));
  return NextResponse.json({ progress: rows });
}

type Patch = {
  slug: string;
  status?: string;
  confidence?: number | null;
  priority?: boolean;
  notes?: string;
  attempted?: boolean;
  rev1?: boolean;
  rev2?: boolean;
  rev3?: boolean;
};

// Toggling a boolean stamps/clears the matching date server-side (no client clocks).
function dateFor(flag: boolean | undefined, existing: Date | null): Date | null {
  if (flag === undefined) return existing;
  if (flag) return existing ?? new Date();
  return null;
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Sign in to track progress." }, { status: 401 });
  const userId = session.user.id;
  const body = (await req.json()) as Patch;
  if (!body?.slug) return NextResponse.json({ error: "Missing slug." }, { status: 400 });

  const [existing] = await db
    .select()
    .from(progress)
    .where(and(eq(progress.userId, userId), eq(progress.slug, body.slug)));

  const next = {
    status: body.status ?? existing?.status ?? "Todo",
    confidence: body.confidence === undefined ? existing?.confidence ?? null : body.confidence,
    priority: body.priority === undefined ? existing?.priority ?? false : body.priority,
    notes: body.notes === undefined ? existing?.notes ?? "" : body.notes,
    attemptedAt: dateFor(body.attempted, existing?.attemptedAt ?? null),
    rev1At: dateFor(body.rev1, existing?.rev1At ?? null),
    rev2At: dateFor(body.rev2, existing?.rev2At ?? null),
    rev3At: dateFor(body.rev3, existing?.rev3At ?? null),
    updatedAt: new Date(),
  };

  const [row] = await db
    .insert(progress)
    .values({ userId, slug: body.slug, ...next })
    .onConflictDoUpdate({ target: [progress.userId, progress.slug], set: next })
    .returning();

  return NextResponse.json({ row });
}
