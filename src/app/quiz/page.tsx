import Link from "next/link";
import QuizFlow from "@/components/QuizFlow";
import { Banknotes, CoinStack, GoldBars, StockChart } from "@/components/Illustrations";

export default function QuizPage() {
  return (
    <main className="lux-bg relative flex flex-1 flex-col overflow-hidden px-5 py-6 sm:px-8 sm:py-10">
      {/* 大螢幕兩側的淡淡插圖，不搶題目的焦點 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
        <StockChart className="animate-float absolute top-[14%] left-[5%] w-40 -rotate-3 opacity-50" />
        <GoldBars className="animate-float absolute bottom-[12%] left-[7%] w-36 opacity-50 [animation-delay:-2s]" />
        <CoinStack className="animate-float absolute top-[18%] right-[6%] w-32 opacity-50 [animation-delay:-1s]" />
        <Banknotes className="animate-float absolute right-[5%] bottom-[14%] w-40 rotate-6 opacity-50 [animation-delay:-3s]" />
      </div>

      <header className="relative mx-auto w-full max-w-2xl">
        <Link href="/" className="font-display text-sm tracking-[0.35em] text-gold-600 uppercase hover:text-gold-700">
          ◆ Wealth Q&amp;A
        </Link>
      </header>
      <div className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-8">
        <QuizFlow />
      </div>
    </main>
  );
}
