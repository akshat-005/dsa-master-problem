"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

export default function Header() {
  const { data: session, status } = useSession();
  const path = usePathname();
  const tab = (href: string, label: string) => (
    <Link
      href={href}
      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        path === href ? "bg-ink text-white" : "text-ink-soft hover:bg-black/5"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-paper-line bg-paper/85 backdrop-blur">
      <div className="mx-auto max-w-[1500px] px-4 h-14 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="grid place-items-center h-7 w-7 rounded-md bg-signal text-white font-bold text-sm mono">›_</span>
          <span className="font-semibold tracking-tight">DSA Practice</span>
        </Link>
        <nav className="flex items-center gap-1 ml-2">
          {tab("/", "Problems")}
          {tab("/dashboard", "Dashboard")}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {status === "loading" ? null : session?.user ? (
            <>
              <span className="text-sm text-ink-faint hidden sm:inline">
                {session.user.name || session.user.email}
              </span>
              {session.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={session.user.image} alt="" className="h-7 w-7 rounded-full" />
              ) : null}
              <button
                onClick={() => signOut()}
                className="text-sm px-3 py-1.5 rounded-md border border-paper-line hover:bg-black/5"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="text-sm px-3 py-1.5 rounded-md bg-ink text-white hover:opacity-90"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
