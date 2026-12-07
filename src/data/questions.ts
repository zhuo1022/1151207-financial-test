/**
 * 測驗內容設定檔
 * 換測驗主題時只需要修改這個檔案：題目、選項權重、結果類型都在這裡。
 */

// ===== 型別 =====

export type QuizOption = {
  id: string;
  label: string;
  /** 風格權重：0 保守、1 穩健、2 積極、3 冒險 */
  weight: number;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: QuizOption[];
};

export type ResultType = {
  /** 風格代號，會存進 Lead.resulttype */
  code: string;
  name: string;
  summary: string;
  /** 總分範圍（含頭尾） */
  minScore: number;
  maxScore: number;
};

// ===== 測驗資訊 =====

export const quizMeta = {
  title: "你是哪種理財類型的人？",
  description: "8 個情境題，看看你面對金錢時的真實性格。",
};

// ===== 題目 =====
// 選項順序刻意打亂，避免作答者看出「越後面越積極」的規律

export const questions: QuizQuestion[] = [
  {
    id: "q1",
    question: "每個月領到薪水，你第一件事通常會做什麼？",
    options: [
      { id: "a", label: "先撥一筆進定存或儲蓄帳戶，剩下的再花", weight: 0 },
      { id: "b", label: "加碼正在追蹤的個股或加密貨幣", weight: 3 },
      { id: "c", label: "按照比例分配：儲蓄、投資、生活費各一份", weight: 1 },
      { id: "d", label: "定期定額買進 ETF 或基金", weight: 2 },
    ],
  },
  {
    id: "q2",
    question: "如果意外獲得一筆 50 萬元的獎金，你會怎麼運用？",
    options: [
      { id: "a", label: "大部分投入股市，追求更高報酬", weight: 2 },
      { id: "b", label: "全部存起來當緊急預備金", weight: 0 },
      { id: "c", label: "拿去創業或投資高成長的新創、新興市場", weight: 3 },
      { id: "d", label: "一半存起來，一半買穩定配息的商品", weight: 1 },
    ],
  },
  {
    id: "q3",
    question: "你的投資在一個月內下跌了 20%，你會？",
    options: [
      { id: "a", label: "立刻全部賣掉，避免繼續虧損", weight: 0 },
      { id: "b", label: "趁低價大舉加碼，甚至考慮槓桿", weight: 3 },
      { id: "c", label: "先觀望，等回到成本再考慮賣出", weight: 1 },
      { id: "d", label: "不太緊張，照原本計畫繼續扣款", weight: 2 },
    ],
  },
  {
    id: "q4",
    question: "你能接受一年內的投資最多虧損多少？",
    options: [
      { id: "a", label: "10% 左右還能接受", weight: 1 },
      { id: "b", label: "20%～30%，長期看好就沒關係", weight: 2 },
      { id: "c", label: "完全不能虧，本金最重要", weight: 0 },
      { id: "d", label: "就算腰斬也能承受，高風險高報酬", weight: 3 },
    ],
  },
  {
    id: "q5",
    question: "朋友向你推薦一個「保證月報酬 5%」的投資機會，你的反應是？",
    options: [
      { id: "a", label: "先研究清楚，覺得可行就投入一部分資金", weight: 2 },
      { id: "b", label: "直接拒絕，聽起來太危險", weight: 0 },
      { id: "c", label: "有興趣，願意先放一大筆試試看", weight: 3 },
      { id: "d", label: "放一點點小錢試水溫", weight: 1 },
    ],
  },
  {
    id: "q6",
    question: "你最希望的資產配置比較接近哪一種？",
    options: [
      { id: "a", label: "股票、債券、現金大約各占三分之一", weight: 1 },
      { id: "b", label: "以個股、加密貨幣、期貨等高波動資產為主", weight: 3 },
      { id: "c", label: "現金和定存占大部分", weight: 0 },
      { id: "d", label: "七成以上放在股票或股票型基金", weight: 2 },
    ],
  },
  {
    id: "q7",
    question: "你平常多久看一次自己的投資帳戶？",
    options: [
      { id: "a", label: "幾乎不投資，所以很少看", weight: 0 },
      { id: "b", label: "一個月看一次，確認配置有沒有跑掉", weight: 1 },
      { id: "c", label: "每天看好幾次，隨時準備進出場", weight: 3 },
      { id: "d", label: "每週看一次，留意市場趨勢", weight: 2 },
    ],
  },
  {
    id: "q8",
    question: "對你來說，理財最重要的目標是什麼？",
    options: [
      { id: "a", label: "讓資產穩定成長，同時控制風險", weight: 1 },
      { id: "b", label: "保住本金，安心最重要", weight: 0 },
      { id: "c", label: "快速翻倍，盡早達成財富自由", weight: 3 },
      { id: "d", label: "長期累積財富，打敗通膨", weight: 2 },
    ],
  },
];

// ===== 結果類型 =====
// 8 題 × 權重 0～3，總分範圍 0～24

export const resultTypes: ResultType[] = [
  {
    code: "conservative",
    name: "保守型",
    summary: "你重視安全感，本金不受損是第一優先，偏好存款、定存等低風險工具。",
    minScore: 0,
    maxScore: 6,
  },
  {
    code: "steady",
    name: "穩健型",
    summary: "你願意承擔一點風險換取成長，但更在意資產配置的平衡與穩定。",
    minScore: 7,
    maxScore: 12,
  },
  {
    code: "aggressive",
    name: "積極型",
    summary: "你看重長期報酬，能忍受市場波動，股票類資產是你的主力。",
    minScore: 13,
    maxScore: 18,
  },
  {
    code: "adventurous",
    name: "冒險型",
    summary: "你追求高報酬、勇於嘗試新機會，但也要留意風險控管與資金安全。",
    minScore: 19,
    maxScore: 24,
  },
];
