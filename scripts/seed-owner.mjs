// 初始化 Owner 账号 (npm run db:seed)
// 读取 .env.local 中的 DATABASE_URL / OWNER_* 变量, 创建一个 role=owner 的用户。
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// 手动加载环境变量: 优先 .env.local (本地覆盖), 再兜底 .env (服务器部署只有 .env)
// 注意: 普通 `node scripts/seed-owner.mjs` 不会经过 Next.js / Prisma CLI 的 dotenv 加载,
// 必须自己把 .env(.local) 读进 process.env, 否则 DATABASE_URL / OWNER_* 全是 undefined。
for (const f of [".env.local", ".env"]) {
  const envPath = resolve(process.cwd(), f);
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  }
}

const prisma = new PrismaClient();

const email = process.env.OWNER_EMAIL;
const password = process.env.OWNER_PASSWORD;
const name = process.env.OWNER_NAME || "主人";

if (!email || !password) {
  console.error("请先在 .env 中配置 OWNER_EMAIL 与 OWNER_PASSWORD（可选 OWNER_NAME）后再运行 npm run db:seed");
  process.exit(1);
}
if (password.length < 6) {
  console.error("OWNER_PASSWORD 长度至少 6 位");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);

const owner = await prisma.user.upsert({
  where: { email },
  update: { role: "owner", passwordHash: hash, name, canPublish: true },
  create: {
    email,
    name,
    role: "owner",
    passwordHash: hash,
    provider: "credentials",
    canPublish: true,
  },
});

console.log(`✅ Owner 已就绪: ${owner.email} (${owner.id})`);
await prisma.$disconnect();
