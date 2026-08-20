import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  primaryKey,
  serial,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ---------- Auth.js (Drizzle adapter) tables ----------
export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  passwordHash: text("passwordHash"), // NEW — nullable so OAuth users could still work later
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    pk: primaryKey({ columns: [account.provider, account.providerAccountId] }),
  })
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => ({ pk: primaryKey({ columns: [vt.identifier, vt.token] }) })
);

// ---------- App data: per-user progress ----------
// Keyed by problem `slug` (matches the static catalog). One row per user+problem.
export const progress = pgTable(
  "progress",
  {
    id: serial("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    status: text("status").notNull().default("Todo"), // Todo | Attempted | Solved | Needs Review | Mastered
    attemptedAt: timestamp("attemptedAt", { mode: "date" }),
    rev1At: timestamp("rev1At", { mode: "date" }),
    rev2At: timestamp("rev2At", { mode: "date" }),
    rev3At: timestamp("rev3At", { mode: "date" }),
    confidence: integer("confidence"), // 1..5
    priority: boolean("priority").notNull().default(false),
    notes: text("notes").notNull().default(""),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => ({
    userSlug: uniqueIndex("progress_user_slug_uq").on(t.userId, t.slug),
    byUser: index("progress_user_idx").on(t.userId),
  })
);

// ---------- App data: user-defined custom sets (e.g. "Weekend") ----------
export const customLists = pgTable(
  "custom_list",
  {
    id: serial("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull().default("#4f46e5"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (t) => ({ byUser: index("custom_list_user_idx").on(t.userId) })
);

export const customListItems = pgTable(
  "custom_list_item",
  {
    id: serial("id").primaryKey(),
    listId: integer("listId")
      .notNull()
      .references(() => customLists.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
  },
  (t) => ({
    listSlug: uniqueIndex("custom_item_list_slug_uq").on(t.listId, t.slug),
  })
);
