// 理財主題插圖（純 SVG，無外部圖檔）
// 全部 aria-hidden，只做裝飾

type Props = { className?: string };

/** 共用漸層定義：每個 SVG 都各帶一份，避免依賴其他元件 */
function GoldDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6e3a8" />
        <stop offset="0.5" stopColor="#d4ad5c" />
        <stop offset="1" stopColor="#9c752b" />
      </linearGradient>
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fbefc9" />
        <stop offset="1" stopColor="#e7c983" />
      </linearGradient>
      <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b8913f" />
        <stop offset="1" stopColor="#7a5c22" />
      </linearGradient>
    </defs>
  );
}

function Sparkle({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      d={`M${x} ${y - 6 * s} L${x + 1.6 * s} ${y - 1.6 * s} L${x + 6 * s} ${y} L${x + 1.6 * s} ${y + 1.6 * s} L${x} ${y + 6 * s} L${x - 1.6 * s} ${y + 1.6 * s} L${x - 6 * s} ${y} L${x - 1.6 * s} ${y - 1.6 * s} Z`}
      fill="#e2c47f"
    />
  );
}

/** 金條堆 */
export function GoldBars({ className }: Props) {
  const id = "ill-gold";
  const bar = (dx: number, dy: number) => (
    <g transform={`translate(${dx} ${dy})`}>
      <polygon points="0,30 48,30 41,8 7,8" fill={`url(#${id}-face)`} stroke="#8f6d2b" strokeWidth="1" />
      <polygon points="7,8 41,8 37,2 11,2" fill={`url(#${id}-top)`} stroke="#8f6d2b" strokeWidth="1" />
      <rect x="15" y="15" width="18" height="6" rx="1.5" fill="#b8913f" opacity="0.45" />
      <path d="M9 10 L14 28" stroke="#fff8e1" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden>
      <GoldDefs id={id} />
      <ellipse cx="60" cy="86" rx="54" ry="5" fill="#8f6d2b" opacity="0.15" />
      {bar(6, 52)}
      {bar(62, 52)}
      {bar(34, 22)}
      <Sparkle x={96} y={22} />
      <Sparkle x={20} y={34} s={0.6} />
    </svg>
  );
}

/** 金幣堆 */
export function CoinStack({ className }: Props) {
  const id = "ill-coin";
  const coin = (y: number, key: number) => (
    <g key={key}>
      <ellipse cx="44" cy={y + 7} rx="28" ry="8.5" fill={`url(#${id}-dark)`} />
      <rect x="16" y={y} width="56" height="7" fill={`url(#${id}-dark)`} />
      <ellipse cx="44" cy={y} rx="28" ry="8.5" fill={`url(#${id}-top)`} stroke="#8f6d2b" strokeWidth="1" />
      <ellipse cx="44" cy={y} rx="20" ry="5.5" fill="none" stroke="#b8913f" strokeWidth="1" opacity="0.7" />
    </g>
  );
  return (
    <svg viewBox="0 0 110 100" className={className} aria-hidden>
      <GoldDefs id={id} />
      <ellipse cx="54" cy="94" rx="48" ry="5" fill="#8f6d2b" opacity="0.15" />
      {[84, 74, 64, 54, 44].map((y, i) => coin(y, i))}
      <text x="44" y="48" textAnchor="middle" fontSize="9" fontWeight="700" fill="#8f6d2b" fontFamily="serif">
        $
      </text>
      {/* 立起來的金幣 */}
      <circle cx="86" cy="66" r="18" fill={`url(#${id}-face)`} stroke="#8f6d2b" strokeWidth="1.2" />
      <circle cx="86" cy="66" r="13" fill="none" stroke="#fff3cf" strokeWidth="1.2" opacity="0.8" />
      <text x="86" y="72" textAnchor="middle" fontSize="16" fontWeight="700" fill="#7a5c22" fontFamily="serif">
        $
      </text>
      <Sparkle x={98} y={36} s={0.8} />
    </svg>
  );
}

/** 鈔票 */
export function Banknotes({ className }: Props) {
  const note = (transform: string, fill: string, stroke: string) => (
    <g transform={transform}>
      <rect x="0" y="0" width="96" height="50" rx="5" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <rect x="5" y="5" width="86" height="40" rx="3" fill="none" stroke={stroke} strokeWidth="0.8" opacity="0.7" />
      <circle cx="48" cy="25" r="12" fill="#fdfaf2" stroke={stroke} strokeWidth="1" />
      <text x="48" y="30.5" textAnchor="middle" fontSize="14" fontWeight="700" fill={stroke} fontFamily="serif">
        $
      </text>
      <circle cx="15" cy="25" r="4" fill="none" stroke={stroke} strokeWidth="0.8" />
      <circle cx="81" cy="25" r="4" fill="none" stroke={stroke} strokeWidth="0.8" />
    </g>
  );
  return (
    <svg viewBox="0 0 140 96" className={className} aria-hidden>
      <ellipse cx="70" cy="90" rx="60" ry="5" fill="#5e7559" opacity="0.15" />
      {note("translate(14 18) rotate(-10)", "#c9d6bf", "#5e7559")}
      {note("translate(30 30) rotate(5)", "#dbe5d1", "#5e7559")}
      {/* 金色束帶 */}
      <g transform="translate(30 30) rotate(5)">
        <rect x="34" y="-2" width="16" height="54" rx="2" fill="#d4ad5c" stroke="#8f6d2b" strokeWidth="1" />
        <rect x="37" y="-2" width="3" height="54" fill="#f6e3a8" opacity="0.8" />
      </g>
    </svg>
  );
}

/** 股票走勢卡 */
export function StockChart({ className }: Props) {
  const candles = [
    { x: 30, o: 62, c: 54, h: 50, l: 66, up: true },
    { x: 44, o: 56, c: 60, h: 52, l: 64, up: false },
    { x: 58, o: 58, c: 46, h: 42, l: 62, up: true },
    { x: 72, o: 48, c: 40, h: 36, l: 52, up: true },
    { x: 86, o: 42, c: 46, h: 38, l: 50, up: false },
    { x: 100, o: 44, c: 30, h: 26, l: 48, up: true },
  ];
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden>
      <defs>
        <linearGradient id="ill-chart-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d4ad5c" stopOpacity="0.35" />
          <stop offset="1" stopColor="#d4ad5c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="128" height="86" rx="10" fill="#fffdf8" stroke="#d4ad5c" strokeWidth="1.2" />
      {[30, 50, 70].map((y) => (
        <line key={y} x1="18" y1={y} x2="122" y2={y} stroke="#e9dcc0" strokeWidth="0.8" strokeDasharray="3 3" />
      ))}
      {candles.map((k) => (
        <g key={k.x}>
          <line x1={k.x} y1={k.h} x2={k.x} y2={k.l} stroke={k.up ? "#5e7559" : "#b0573f"} strokeWidth="1" />
          <rect
            x={k.x - 4}
            y={Math.min(k.o, k.c)}
            width="8"
            height={Math.max(2, Math.abs(k.o - k.c))}
            rx="1"
            fill={k.up ? "#7f9c7a" : "#c9775f"}
          />
        </g>
      ))}
      <path d="M18 76 L40 68 L58 70 L76 56 L94 58 L118 34 L118 84 L18 84 Z" fill="url(#ill-chart-area)" />
      <polyline
        points="18,76 40,68 58,70 76,56 94,58 118,34"
        fill="none"
        stroke="#b8913f"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="118,26 126,38 112,36" fill="#b8913f" />
      <circle cx="118" cy="34" r="3" fill="#fffdf8" stroke="#b8913f" strokeWidth="1.5" />
    </svg>
  );
}

/** 首頁／結果卡用的組合插圖：股票＋金條＋金幣 */
export function WealthCluster({ className }: Props) {
  return (
    <div className={`flex items-end justify-center gap-1 sm:gap-3 ${className ?? ""}`} aria-hidden>
      <StockChart className="animate-float h-auto w-[30%] max-w-32 [animation-delay:-1s]" />
      <GoldBars className="animate-float h-auto w-[34%] max-w-36" />
      <CoinStack className="animate-float h-auto w-[28%] max-w-28 [animation-delay:-2s]" />
    </div>
  );
}
