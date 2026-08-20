"use client";
import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setBusy(false);
    if (res?.error) setErr("Wrong email or password.");
    else router.push(callbackUrl);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        type="email" required autoFocus placeholder="Email"
        value={email} onChange={(e) => setEmail(e.target.value)}
        className="w-full px-3 py-2 rounded-md border border-paper-line bg-paper-card"
      />
      <input
        type="password" required placeholder="Password"
        value={password} onChange={(e) => setPassword(e.target.value)}
        className="w-full px-3 py-2 rounded-md border border-paper-line bg-paper-card"
      />
      {err && <p className="text-sm text-hard">{err}</p>}
      <button disabled={busy} className="w-full py-2 rounded-md bg-ink text-white disabled:opacity-50">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="max-w-sm mx-auto pt-16">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Sign in</h1>
      <p className="text-sm text-ink-faint mb-6">Track your DSA practice across devices.</p>
      <Suspense fallback={<div className="text-sm text-ink-faint">Loading…</div>}>
        <LoginForm />
      </Suspense>
      <p className="text-sm text-ink-faint mt-4">
        No account? <Link href="/signup" className="text-signal hover:underline">Create one</Link>
      </p>
    </div>
  );
}
