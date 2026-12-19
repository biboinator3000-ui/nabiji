import "dotenv/config";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import { app } from "./app.js";
import { User } from "./models.js";
const env = process.env;
if (
  process.argv.includes("--local") &&
  !env.MONGODB_URI &&
  env.NODE_ENV !== "production"
) {
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  const dbPath = resolve(".mongo/data");
  await mkdir(dbPath, { recursive: true });
  const db = await MongoMemoryServer.create({
    binary: { version: "8.0.12", downloadDir: resolve(".mongo") },
    instance: { dbPath, storageEngine: "wiredTiger" },
  });
  env.MONGODB_URI = db.getUri("nabiji");
  env.JWT_SECRET ||= randomBytes(48).toString("hex");
}
if (
  !env.MONGODB_URI ||
  !(env.JWT_SECRET?.length >= 32) ||
  (env.NODE_ENV === "production" && !env.CLIENT_ORIGIN)
)
  throw Error("Check MONGODB_URI, JWT_SECRET and CLIENT_ORIGIN");
await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
await User.init();
app.listen(Number(env.PORT) || 4000, () => console.log("Nabiji API ready"));
