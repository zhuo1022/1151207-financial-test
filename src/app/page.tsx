import Link from "next/link";
import { questions, quizMeta, resultTypes } from "@/data/questions";
import { Banknotes, CoinStack, GoldBars, StockChart, WealthCluster } from "@/components/Illustrations";

export default function Home() {
  return (
    <main className="lux-bg relative flex flex-1 flex-col items-center justify-center overflow-hidden px-5 py-12 sm:px-8 sm:py-16">
      {/* 大螢幕四角的漂浮插圖（手機、平板不顯示，避免擋到文字） */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
        <Banknotes className="animate-float absolute top-[12%] left-[6%] w-44 -rotate-6 opacity-90" />
        <StockChart className="animate-float absolute top-[10%] right-[6%] w-48 rotate-3 opacity-90 [animation-delay:-1.5s]" />
        <GoldBars className="animate-float absolute bottom-[10%] left-[8%] w-44 opacity-90 [animation-delay:-3s]" />
        <CoinStack className="animate-float absolute right-[8%] bottom-[12%] w-36 opacity-90 [animation-delay:-2s]" />
      </div>

      <div className="stagger relative flex w-full max-w-2xl flex-col items-center text-center">
        <WealthCluster className="mb-8 w-full max-w-xs sm:max-w-sm" />

        <p className="font-display text-sm tracking-[0.4em] text-gold-600 uppercase">
          Wealth Personality · Q&amp;A
        </p>

        <h1 className="mt-6 font-serif text-[clamp(2rem,7vw,3.75rem)] leading-tight font-bold">
          <span className="gold-text">{quizMeta.title}</span>
        </h1>

        <p className="mt-6 max-w-md text-base leading-relaxed text-stone-600 sm:text-lg">
          {quizMeta.description}
        </p>

        <div className="gold-rule mt-10 w-full max-w-xs text-xs">◆</div>

        {/* 測驗資訊 */}
        <dl className="mt-8 grid w-full max-w-md grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: "題數", value: questions.length, unit: "題" },
            { label: "時間", value: 2, unit: "分鐘" },
            { label: "類型", value: resultTypes.length, unit: "種" },
          ].map((s) => (
            <div key={s.label} className="gold-frame rounded-xl px-2 py-4">
              <dt className="text-xs tracking-widest text-stone-500">{s.label}</dt>
              <dd className="mt-1">
                <span className="font-display text-3xl font-semibold text-gold-600 sm:text-4xl">{s.value}</span>
                <span className="ml-1 text-xs text-stone-500">{s.unit}</span>
              </dd>
            </div>
          ))}
        </dl>

        <Link
          href="/quiz"
          className="btn-gold mt-12 inline-flex min-h-14 items-center gap-3 rounded-full px-10 text-base font-semibold tracking-widest sm:px-14 sm:text-lg"
        >
          開始測驗
          <span aria-hidden>→</span>
        </Link>

        {/* 結果類型預覽 */}
        <ul className="mt-12 flex flex-wrap justify-center gap-2">
          {resultTypes.map((t) => (
            <li
              key={t.code}
              className="rounded-full border border-gold-400/25 px-4 py-1.5 font-serif text-sm text-gold-700"
            >
              {t.name}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
