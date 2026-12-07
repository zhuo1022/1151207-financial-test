import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const LeadSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true, // 在資料庫建立唯一索引
      trim: true,
      lowercase: true, // 統一小寫，避免 A@x.com 和 a@x.com 被當成不同人
    },
    // 每一題的作答內容；題目格式還沒定，先不限制元素型別
    answers: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    // 分析全文
    result: {
      type: String,
      default: "",
    },
    // 風格代號
    resulttype: {
      type: String,
      default: "",
    },
  },
  {
    // 自動產生 createdAt，不需要 updatedAt
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export type Lead = InferSchemaType<typeof LeadSchema>;

// 開發模式熱更新時避免重複註冊 model（OverwriteModelError）
export const LeadModel: Model<Lead> =
  (models.Lead as Model<Lead>) || model<Lead>("Lead", LeadSchema);

export default LeadModel;
