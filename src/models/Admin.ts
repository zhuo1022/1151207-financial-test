import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// 欄位若有變動，scripts/create-admin.mjs 裡的 schema 也要一起改
const AdminSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    // bcrypt 雜湊後的密碼，絕不存明碼
    passwordHash: {
      type: String,
      required: true,
      select: false, // 一般查詢不會帶出來，要用時明確 .select("+passwordHash")
    },
  },
  { timestamps: true }
);

export type Admin = InferSchemaType<typeof AdminSchema>;

export const AdminModel: Model<Admin> =
  (models.Admin as Model<Admin>) || model<Admin>("Admin", AdminSchema);

export default AdminModel;
