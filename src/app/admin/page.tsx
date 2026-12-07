"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminLeadsResponse } from "@/app/api/admin/leads/route";

// 注意：這個頁面本身不含任何名單資料，資料全部來自 /api/admin/leads，
// 該 API 會在後端驗證 JWT，沒登入拿不到資料。這裡的跳轉只是讓使用者體驗比較好。

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: AdminLeadsResponse };

const PAGE_SIZE = 20;

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("zh-TW", { hour12: false });
}

export default function AdminLeadsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(
    async (p: number) => {
      setState({ status: "loading" });
      try {
        const res = await fetch(`/api/admin/leads?page=${p}&limit=${PAGE_SIZE}`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || data?.status !== "success") {
          setState({ status: "error", message: data?.message ?? `載入失敗（HTTP ${res.status}）` });
          return;
        }
        setState({ status: "success", data });
      } catch {
        setState({ status: "error", message: "無法連線到伺服器，請檢查網路後再試" });
      }
    },
    [router]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 換頁時重新載入資料
    load(page);
  }, [page, load]);

  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  async function downloadExcel() {
    setDownloading(true);
    setDownloadError("");
    try {
      const res = await fetch("/api/admin/leads/export", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDownloadError(data?.message ?? `下載失敗（HTTP ${res.status}）`);
        return;
      }
      // 檔名以後端給的為準
      const match = res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "leads.xlsx";

      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError("無法連線到伺服器，請檢查網路後再試");
    } finally {
      setDownloading(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login");
  }

  return (
    <main className="flex flex-1 flex-col bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-stone-900 text-sm text-amber-300">◆</span>
            <h1 className="text-lg font-semibold">名單管理</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={downloadExcel}
              // 沒有資料、還在載入、正在下載時都不能按
              disabled={state.status !== "success" || state.data.total === 0 || downloading}
              className="min-h-10 rounded-lg bg-stone-900 px-4 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              {downloading ? "產生中…" : "下載 Excel"}
            </button>
            <button
              onClick={logout}
              className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium transition-colors hover:bg-stone-100"
            >
              登出
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
        {downloadError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {downloadError}
          </p>
        )}

        {state.status === "loading" && (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-stone-500">載入中…</div>
        )}

        {state.status === "error" && (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5" role="alert">
            <p className="text-red-700">{state.message}</p>
            <button
              onClick={() => load(page)}
              className="min-h-10 rounded-lg border border-red-300 bg-white px-4 text-sm text-red-700 hover:bg-red-100"
            >
              重新載入
            </button>
          </div>
        )}

        {state.status === "success" && (
          <>
            <p className="text-sm text-stone-500">
              共 <span className="font-semibold text-stone-900">{state.data.total}</span> 筆
            </p>

            {state.data.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center text-stone-500">
                目前沒有資料。
              </div>
            ) : (
              <>
                {/* 平板、電腦：表格 */}
                <div className="hidden overflow-hidden rounded-xl border border-stone-200 bg-white sm:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-100 text-xs tracking-wider text-stone-500 uppercase">
                      <tr>
                        <th className="w-14 px-4 py-3 font-medium">#</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 font-medium">風格</th>
                        <th className="px-4 py-3 font-medium">填答時間</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {state.data.items.map((item, i) => (
                        <tr key={item.email} className="hover:bg-stone-50">
                          <td className="px-4 py-3 text-stone-400 tabular-nums">
                            {(state.data.page - 1) * state.data.limit + i + 1}
                          </td>
                          <td className="px-4 py-3 font-medium break-all">{item.email}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                              {item.resultName}
                              <span className="text-amber-600/70">{item.resulttype}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-stone-600 tabular-nums">
                            {formatTime(item.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 手機：卡片 */}
                <ul className="flex flex-col gap-2 sm:hidden">
                  {state.data.items.map((item, i) => (
                    <li key={item.email} className="rounded-xl border border-stone-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium break-all">{item.email}</p>
                        <span className="shrink-0 text-xs text-stone-400 tabular-nums">
                          #{(state.data.page - 1) * state.data.limit + i + 1}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                          {item.resultName} · {item.resulttype}
                        </span>
                        <span className="text-stone-500 tabular-nums">{formatTime(item.createdAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← 上一頁
              </button>
              <span className="text-sm text-stone-600 tabular-nums">
                第 {state.data.page} / {state.data.totalPages} 頁
              </span>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page >= state.data.totalPages}
                className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一頁 →
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
