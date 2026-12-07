import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// 開發模式下熱更新會重新載入模組，把快取掛在 globalThis 上才能沿用同一條連線
const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache: MongooseCache = (globalForMongoose.mongooseCache ??= {
  conn: null,
  promise: null,
});

/**
 * 取得 MongoDB 連線（單例）。
 * 第一次呼叫時建立連線，之後都回傳同一條連線；
 * 同時多個請求呼叫時會共用同一個 Promise，不會重複連線。
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("缺少環境變數 MONGODB_URI，請在 .env.local 中設定");
    }

    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // 連線失敗時清掉 Promise，下次呼叫才能重試
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
