// 临时测试脚本: 用 .env.local 的 SMTP 配置, 真发一封验证码邮件, 验证收件箱能收到。
import nodemailer from "nodemailer";
import { readFileSync } from "fs";

// 极简解析 .env.local (支持双引号/无引号值)
function loadEnv(path) {
  const raw = readFileSync(path, "utf8");
  const out = {};
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1).trim();
    v = v.split("#")[0].trim(); // 去掉行内注释 (如 "xxx" # 说明)
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

const env = loadEnv(".env.local");
if (!env.SMTP_HOST) {
  console.error("缺少 SMTP_HOST, 请在 .env.local 配置 SMTP_*");
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT || 587),
  secure: env.SMTP_SECURE === "true",
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

// 先做连通性验证
try {
  const ok = await transporter.verify();
  console.log("SMTP 连通性验证:", ok ? "OK" : "FAILED");
  if (!ok) process.exit(1);
} catch (e) {
  console.error("SMTP 连通失败:", e.message);
  process.exit(1);
}

const code = String(Math.floor(100000 + Math.random() * 900000));
const target = process.argv[2] || env.SMTP_USER; // 默认发给自己
await transporter.sendMail({
  from: env.SMTP_FROM || env.SMTP_USER,
  to: target,
  subject: "【此刻】你的登录验证码",
  text: `你的登录验证码是 ${code}，5 分钟内有效。如非本人操作请忽略。\n\n（这是一封来自 moments 项目的 SMTP 连通性测试邮件）`,
});
console.log(`已发送测试验证码 ${code} -> ${target}`);
