"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type State =
  | { status: "checking" }
  | { status: "idle"; error?: string }
  | { status: "submitting" }
  | { status: "loggedIn"; email: string };

export default function AdminLoginPage() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "checking" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 進頁面先確認是否已經登入
  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((d) => setState(d.loggedIn ? { status: "loggedIn", email: d.email } : { status: "idle" }))
      .catch(() => setState({ status: "idle" }));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "submitting" });
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.status === "success") {
        setPassword("");
        setState({ status: "loggedIn", email: data.email });
        router.replace("/admin");
      } else {
        setState({ status: "idle", error: data?.message ?? `登入失敗（HTTP ${res.status}）` });
      }
    } catch {
      setState({ status: "idle", error: "無法連線到伺服器，請檢查網路後再試" });
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    setState({ status: "idle" });
  }

  const inputClass =
    "min-h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10";

  return (
    <main className="flex flex-1 items-center justify-center bg-stone-50 px-4 py-10 text-stone-900">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-stone-900 text-amber-300">◆</span>
          <h1 className="text-xl font-semibold">管理員登入</h1>
        </div>

        {state.status === "checking" && <p className="py-6 text-center text-stone-500">確認登入狀態中…</p>}

        {state.status === "loggedIn" && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-stone-600">
              已登入：<span className="font-medium break-all text-stone-900">{state.email}</span>
            </p>
            <Link
              href="/admin"
              className="flex min-h-12 items-center justify-center rounded-lg bg-stone-900 font-medium text-white hover:bg-stone-700"
            >
              前往名單頁
            </Link>
            <button
              onClick={logout}
              className="min-h-12 rounded-lg border border-stone-300 font-medium hover:bg-stone-100"
            >
              登出
            </button>
          </div>
        )}

        {(state.status === "idle" || state.status === "submitting") && (
          <form onSubmit={login} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="username"
                required
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
              密碼
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className={inputClass}
              />
            </label>
            {state.status === "idle" && state.error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {state.error}
              </p>
            )}
            <button
              type="submit"
              disabled={state.status === "submitting"}
              className="mt-2 min-h-12 rounded-lg bg-stone-900 font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-400"
            >
              {state.status === "submitting" ? "登入中…" : "登入"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
