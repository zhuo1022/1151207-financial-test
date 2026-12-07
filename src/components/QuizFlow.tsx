"use client";

import { useState } from "react";
import Link from "next/link";
import { questions, resultTypes } from "@/data/questions";
import { Banknotes, WealthCluster } from "@/components/Illustrations";
import type { AnalyzeResponse, AnalyzeSuccess } from "@/app/api/analyze/route";
import type { SaveLeadResponse } from "@/app/api/leads/route";

// 流程：答題 → 填 Email → 送出（等待中）→ 結果 / 失敗
type Step = "answering" | "email" | "submitting" | "result" | "error";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUEST_TIMEOUT_MS = 60_000;

type ApiError = { status: "error"; message: string };

/** 呼叫 API，任何狀況（斷網、逾時、伺服器回非 JSON）都轉成可讀的錯誤 */
async function postJSON<T extends { status: string }>(url: string, body: unknown): Promise<T | ApiError> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return { status: "error", message: "伺服器太久沒有回應，請稍後再試" };
    }
    return { status: "error", message: "無法連線到伺服器，請檢查網路後再試" };
  }

  try {
    return (await res.json()) as T;
  } catch {
    return { status: "error", message: `伺服器回應格式錯誤（HTTP ${res.status}），請稍後再試` };
  }
}

export default function QuizFlow() {
  const [step, setStep] = useState<Step>("answering");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [loadingText, setLoadingText] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  // AI 分析結果。存到資料庫成功之前不會顯示
  const [analysis, setAnalysis] = useState<AnalyzeSuccess | null>(null);

  const total = questions.length;

  // ===== 答題 =====

  function choose(optionId: string) {
    const next = [...answers];
    next[current] = optionId;
    setAnswers(next);
    setAnalysis(null); // 答案變了，舊的分析作廢

    if (current < total - 1) {
      setCurrent(current + 1);
    } else {
      setStep("email");
    }
  }

  function goBack() {
    if (step === "email") {
      setStep("answering");
      setCurrent(total - 1);
    } else if (current > 0) {
      setCurrent(current - 1);
    }
  }

  // ===== 送出：先分析，再存名單 =====

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();

    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError("請輸入有效的 Email");
      setStep("email");
      return;
    }
    setEmailError("");
    setStep("submitting");

    // 1. AI 分析（若上次已經分析成功、只是存檔失敗，就不重打 OpenAI）
    let result = analysis;
    if (!result) {
      setLoadingText("AI 正在分析你的理財性格…");
      const res = await postJSON<AnalyzeResponse>("/api/analyze", { answers });
      if (res.status !== "success") {
        setErrorMessage(`分析失敗：${res.message}`);
        setStep("error");
        return;
      }
      result = res as AnalyzeSuccess;
      setAnalysis(result);
    }

    // 2. 存名單
    setLoadingText("正在儲存結果…");
    const saved = await postJSON<SaveLeadResponse>("/api/leads", {
      email: trimmed,
      answers,
      result: result.analysis,
      resulttype: result.resulttype,
    });
    if (saved.status !== "success") {
      setErrorMessage(`儲存失敗：${saved.message}`);
      setStep("error");
      return;
    }

    // 兩支 API 都成功才顯示結果
    setStep("result");
  }

  function restart() {
    setStep("answering");
    setCurrent(0);
    setAnswers([]);
    setEmail("");
    setEmailError("");
    setAnalysis(null);
    setErrorMessage("");
  }

  // ===== 畫面 =====

  if (step === "answering") {
    const q = questions[current];
    const percent = Math.round((current / total) * 100);
    return (
      <div className="flex flex-col gap-8">
        {/* 進度 */}
        <div className="flex flex-col gap-3">
          <div className="flex items-end justify-between font-display">
            <span className="text-lg tracking-widest text-gold-600">
              Q {String(current + 1).padStart(2, "0")}
              <span className="text-stone-400"> / {String(total).padStart(2, "0")}</span>
            </span>
            <span className="text-sm tracking-widest text-stone-500">{percent}%</span>
          </div>
          <ProgressBar value={current} total={total} />
        </div>

        {/* 題目：key 換題時重新播放進場動畫 */}
        <div key={current} className="animate-slide-in flex flex-col gap-6 sm:gap-8">
          <h2 className="flex gap-3 font-serif text-[clamp(1.35rem,4.5vw,2rem)] leading-snug font-bold sm:gap-4">
            <span className="font-display text-[1.4em] leading-none text-gold-600 italic">Q.</span>
            <span className="pt-1">{q.question}</span>
          </h2>

          <div className="stagger flex flex-col gap-3">
            {q.options.map((o) => {
              const selected = answers[current] === o.id;
              return (
                <button
                  key={o.id}
                  onClick={() => choose(o.id)}
                  className={`group flex min-h-16 w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition-all duration-200 sm:px-5 sm:py-4 ${
                    selected
                      ? "border-gold-400 bg-gold-400/10 shadow-[0_0_0_1px_var(--color-gold-400)]"
                      : "border-gold-400/25 bg-white/80 hover:-translate-y-0.5 hover:border-gold-400/60 hover:bg-white"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-display text-lg font-semibold transition-colors ${
                      selected
                        ? "border-gold-400 bg-gold-400 text-ink-950"
                        : "border-gold-400/40 text-gold-600 group-hover:border-gold-400 group-hover:bg-gold-400/15"
                    }`}
                  >
                    {o.id.toUpperCase()}
                  </span>
                  <span className="text-[15px] leading-relaxed text-stone-800 sm:text-base">{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-6">
          {current > 0 && (
            <button onClick={goBack} className="text-sm tracking-wider text-stone-500 transition-colors hover:text-gold-600">
              ← 上一題
            </button>
          )}
        </div>
      </div>
    );
  }

  if (step === "email") {
    return (
      <form
        onSubmit={submit}
        noValidate
        className="gold-frame animate-fade-up flex flex-col gap-6 rounded-3xl p-6 sm:p-10"
      >
        <ProgressBar value={total} total={total} />
        <div className="flex flex-col items-center gap-3 text-center">
          <Banknotes className="animate-float h-auto w-32 sm:w-36" />
          <span className="font-display text-sm tracking-[0.4em] text-gold-600 uppercase">Final Step</span>
          <h2 className="font-serif text-[clamp(1.5rem,5vw,2.25rem)] font-bold">
            <span className="gold-text">題目完成！</span>
          </h2>
          <p className="max-w-sm leading-relaxed text-stone-600">輸入 Email，解鎖你專屬的 AI 理財性格分析。</p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-xs tracking-widest text-stone-500">
            EMAIL
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoFocus
            className="min-h-14 w-full rounded-xl border border-stone-300 bg-white px-4 text-base text-stone-900 placeholder:text-stone-400 transition-colors outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-400/30"
          />
          {emailError && <p className="text-sm text-red-600">{emailError}</p>}
        </div>

        <button
          type="submit"
          className="btn-gold min-h-14 w-full rounded-full text-base font-semibold tracking-widest sm:text-lg"
        >
          看我的分析結果
        </button>
        <button
          type="button"
          onClick={goBack}
          className="self-center text-sm tracking-wider text-stone-500 transition-colors hover:text-gold-600"
        >
          ← 回上一題
        </button>
      </form>
    );
  }

  if (step === "submitting") {
    return (
      <div className="animate-fade-up flex flex-col items-center gap-8 py-16 text-center" role="status" aria-live="polite">
        <div className="[perspective:600px]">
          <div className="animate-coin flex h-24 w-24 items-center justify-center rounded-full border-2 border-gold-200/60 bg-[radial-gradient(circle_at_35%_30%,#fbeec7,#d4ad5c_45%,#8f6d2b)] font-display text-4xl font-bold text-ink-950 shadow-[0_0_60px_-10px_rgb(212_173_92/0.7)]">
            $
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="font-serif text-xl font-bold text-gold-600">{loadingText}</p>
          <p className="text-sm text-stone-500">大約需要 5～10 秒</p>
        </div>
        <div className="h-px w-48 overflow-hidden bg-stone-200">
          <div className="animate-shimmer h-full w-full bg-[linear-gradient(90deg,transparent,#e2c47f,transparent)]" />
        </div>
      </div>
    );
  }

  if (step === "error") {
    return (
      <div className="gold-frame animate-fade-up flex flex-col gap-6 rounded-3xl border-red-400/30 p-6 sm:p-10" role="alert">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-red-400 text-xl text-red-600">!</span>
          <h2 className="font-serif text-2xl font-bold">出了點問題</h2>
          <p className="max-w-md leading-relaxed break-words text-stone-600">{errorMessage}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button onClick={() => submit()} className="btn-gold min-h-12 flex-1 rounded-full font-semibold tracking-wider">
            再試一次
          </button>
          <button
            onClick={() => setStep("email")}
            className="min-h-12 flex-1 rounded-full border border-gold-400/40 tracking-wider text-gold-600 transition-colors hover:bg-gold-400/10"
          >
            修改 Email
          </button>
        </div>
        <button onClick={restart} className="self-center text-sm tracking-wider text-stone-500 hover:text-gold-600">
          重新作答
        </button>
      </div>
    );
  }

  // step === "result"：只有在填了 Email 且存檔成功後才會到這裡
  if (!analysis) {
    // 理論上不會發生，保險起見不留空白畫面
    return (
      <div className="gold-frame flex flex-col items-center gap-4 rounded-3xl p-8 text-center">
        <p>找不到分析結果，請重新作答。</p>
        <button onClick={restart} className="btn-gold min-h-12 rounded-full px-8 font-semibold">
          重新作答
        </button>
      </div>
    );
  }

  const typeInfo = resultTypes.find((t) => t.code === analysis.resulttype);
  const maxScore = Math.max(...resultTypes.map((t) => t.maxScore));

  return (
    <div className="flex flex-col items-center gap-8">
      {/* 分享卡 */}
      <article className="gold-frame animate-fade-up relative w-full overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-12 sm:py-14">
        {/* 背景光暈 */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-64 w-[120%] -translate-x-[8%] bg-[radial-gradient(ellipse_at_center,rgb(212_173_92/0.25),transparent_65%)]"
        />
        {/* 四角金飾 */}
        {["top-4 left-4 border-t border-l", "top-4 right-4 border-t border-r", "bottom-4 left-4 border-b border-l", "bottom-4 right-4 border-b border-r"].map((c) => (
          <span key={c} aria-hidden className={`absolute h-6 w-6 border-gold-400/60 sm:h-8 sm:w-8 ${c}`} />
        ))}

        <div className="stagger relative flex flex-col items-center">
          <WealthCluster className="mb-6 w-full max-w-[15rem] sm:max-w-xs" />
          <p className="font-display text-xs tracking-[0.45em] text-gold-600 uppercase sm:text-sm">Your Wealth Personality</p>

          <div className="gold-rule mt-6 w-full max-w-[14rem] text-[10px]">◆</div>

          <h2 className="mt-6 font-serif text-[clamp(3rem,14vw,5.5rem)] leading-none font-bold">
            <span className="gold-text">{analysis.resultName}</span>
          </h2>

          <p className="mt-5 font-display text-lg tracking-widest text-stone-500 italic sm:text-xl">
            Score <span className="text-gold-600 not-italic">{analysis.score}</span> / {maxScore}
          </p>

          {typeInfo && (
            <p className="mt-6 max-w-md font-serif text-base leading-relaxed text-gold-700 sm:text-lg">
              「{typeInfo.summary}」
            </p>
          )}

          <div className="gold-rule mt-8 w-full text-[10px]">◆</div>

          <p className="mt-8 text-left text-[15px] leading-[1.95] whitespace-pre-line text-stone-700 sm:text-base">
            {analysis.analysis}
          </p>

          <p className="mt-10 font-display text-xs tracking-[0.35em] text-gold-600/80 uppercase">◆ Wealth Q&amp;A ◆</p>
        </div>
      </article>

      <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <button onClick={restart} className="btn-gold min-h-12 flex-1 rounded-full font-semibold tracking-wider">
          重新測驗
        </button>
        <Link
          href="/"
          className="flex min-h-12 flex-1 items-center justify-center rounded-full border border-gold-400/40 tracking-wider text-gold-600 transition-colors hover:bg-gold-400/10"
        >
          回首頁
        </Link>
      </div>
    </div>
  );
}

function ProgressBar({ value, total }: { value: number; total: number }) {
  return (
    <div
      className="h-1 w-full overflow-hidden rounded-full bg-stone-200"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
    >
      <div
        className="h-full rounded-full bg-[linear-gradient(90deg,#8f6d2b,#e2c47f,#fbeec7)] shadow-[0_0_12px_rgb(226_196_127/0.6)] transition-[width] duration-500 ease-out"
        style={{ width: `${(value / total) * 100}%` }}
      />
    </div>
  );
}
