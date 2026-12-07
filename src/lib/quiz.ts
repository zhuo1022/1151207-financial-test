import { questions, resultTypes, type ResultType } from "@/data/questions";

export type AnsweredQuestion = {
  question: string;
  answer: string;
  weight: number;
};

/** 驗證結果：成功時回傳每題的作答內容，失敗時回傳可讀的原因 */
export type ValidateResult =
  | { ok: true; answered: AnsweredQuestion[] }
  | { ok: false; message: string };

/**
 * 驗證使用者答案。
 * answers 需為選項 id 陣列，依題目順序排列，例如 ["a", "c", "b", ...]
 */
export function validateAnswers(answers: unknown): ValidateResult {
  if (!Array.isArray(answers)) {
    return { ok: false, message: "answers 必須是陣列，例如 [\"a\", \"b\", ...]" };
  }

  if (answers.length !== questions.length) {
    return {
      ok: false,
      message: `需要 ${questions.length} 題的答案，但收到 ${answers.length} 題`,
    };
  }

  const answered: AnsweredQuestion[] = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const optionId = answers[i];
    const option = q.options.find((o) => o.id === optionId);

    if (!option) {
      const valid = q.options.map((o) => o.id).join("、");
      return {
        ok: false,
        message: `第 ${i + 1} 題的答案「${String(optionId)}」不是有效選項，可選：${valid}`,
      };
    }

    answered.push({ question: q.question, answer: option.label, weight: option.weight });
  }

  return { ok: true, answered };
}

/** 加總權重並找出結果類型 */
export function scoreAnswers(answered: AnsweredQuestion[]): { score: number; type: ResultType } {
  const score = answered.reduce((sum, a) => sum + a.weight, 0);
  return { score, type: findResultType(score) };
}

/** 依總分找出對應的結果類型 */
export function findResultType(score: number): ResultType {
  const found = resultTypes.find((t) => score >= t.minScore && score <= t.maxScore);
  if (!found) {
    throw new Error(`總分 ${score} 沒有對應的結果類型，請檢查 data/questions.ts 的分數範圍`);
  }
  return found;
}
