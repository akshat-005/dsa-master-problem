"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name: name || undefined }),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Signup failed." }));
      setErr(error);
      setBusy(false);
      return;
    }
    // auto-login on success
    await signIn("credentials", { email, password, redirect: false });
    router.push("/");
  }

  return (
    <div className="max-w-sm mx-auto pt-16">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Create your account</h1>
      <p className="text-sm text-ink-faint mb-6">Your progress syncs across every device you log in on.</p>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="text" placeholder="Name (optional)"
          value={name} onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-paper-line bg-paper-card"
        />
        <input
          type="email" required autoFocus placeholder="Email"
          value={email} onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-paper-line bg-paper-card"
        />
        <input
          type="password" required minLength={8} placeholder="Password (min 8 chars)"
          value={password} onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 rounded-md border border-paper-line bg-paper-card"
        />
        {err && <p className="text-sm text-hard">{err}</p>}
        <button disabled={busy} className="w-full py-2 rounded-md bg-ink text-white disabled:opacity-50">
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="text-sm text-ink-faint mt-4">
        Already have an account? <Link href="/login" className="text-signal hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
