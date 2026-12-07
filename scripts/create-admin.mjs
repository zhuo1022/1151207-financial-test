// 一次性建立管理員帳號
// 用法：npm run create-admin
// 資料庫裡已經有管理員時會拒絕執行，避免被重複建立或覆蓋

import readline from "node:readline";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD_LENGTH = 10;

// 和 src/models/Admin.ts 保持一致
const AdminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);
const Admin = mongoose.models.Admin || mongoose.model("Admin", AdminSchema);

/** 問一個問題；hidden = true 時不顯示輸入內容（輸入密碼用） */
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) fail("缺少 MONGODB_URI，請確認 .env.local");

  await mongoose.connect(uri);

  const existing = await Admin.countDocuments();
  if (existing > 0) {
    await mongoose.disconnect();
    fail("資料庫裡已經有管理員帳號，不會再建立。若要重設，請先到 MongoDB 刪除 admins 集合中的那筆資料。");
  }

  console.log("建立管理員帳號（只需要做一次）\n");

  // 可用環境變數 ADMIN_EMAIL / ADMIN_PASSWORD 非互動建立，否則逐項詢問
  const fromEnv = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

  const email = (fromEnv ? process.env.ADMIN_EMAIL : await ask("Email：")).trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) fail("Email 格式不正確");

  const password = fromEnv
    ? process.env.ADMIN_PASSWORD
    : await ask(`密碼（至少 ${MIN_PASSWORD_LENGTH} 字元，輸入時不會顯示）：`, true);
  if (password.length < MIN_PASSWORD_LENGTH) fail(`密碼至少需要 ${MIN_PASSWORD_LENGTH} 個字元`);
  if (Buffer.byteLength(password) > 72) fail("密碼太長（上限 72 bytes）");

  if (!fromEnv) {
    const confirm = await ask("再輸入一次密碼：", true);
    if (confirm !== password) fail("兩次輸入的密碼不一樣");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.create({ email, passwordHash });
  await mongoose.disconnect();

  console.log(`\n✓ 管理員 ${email} 建立完成，可以到 /admin/login 登入`);
}

main().catch(async (error) => {
  await mongoose.disconnect().catch(() => {});
  fail(`建立失敗：${error.message}`);
});
