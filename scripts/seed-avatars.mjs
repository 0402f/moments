// 一次性脚本: 生成 8 个默认 SVG 头像并上传到 OSS, 输出 URL 列表
// 用法: node scripts/seed-avatars.mjs
import OSS from "ali-oss";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// 手动加载 .env.local
const envPath = resolve(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const region = process.env.OSS_REGION;
const bucket = process.env.OSS_BUCKET;
const client = new OSS({
  region,
  bucket,
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
});

const CDN = (process.env.OSS_CDN_HOST || "").replace(/\/$/, "");
const PREFIX = (process.env.OSS_PREFIX || "moments").replace(/^\/+|\/+$/g, "");

const palette = [
  ["#6366f1", "#8b5cf6"],
  ["#f472b6", "#f43f5e"],
  ["#34d399", "#10b981"],
  ["#fbbf24", "#f97316"],
  ["#38bdf8", "#6366f1"],
  ["#a78bfa", "#ec4899"],
  ["#2dd4bf", "#0ea5e9"],
  ["#fb7185", "#f97316"],
];

function svg(c1, c2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="256" height="256" fill="url(#g)"/><circle cx="128" cy="96" r="42" fill="rgba(255,255,255,0.92)"/><ellipse cx="128" cy="202" rx="66" ry="58" fill="rgba(255,255,255,0.92)"/></svg>`;
}

const urls = [];
for (let i = 0; i < palette.length; i++) {
  const [c1, c2] = palette[i];
  const key = `${PREFIX}/avatars/default-${i + 1}.svg`;
  const body = Buffer.from(svg(c1, c2), "utf8");
  const res = await client.put(key, body, {
    mime: "image/svg+xml",
    headers: { "x-oss-object-acl": "public-read" },
  });
  if (res.res.status !== 200) {
    throw new Error(`上传失败: ${key} -> ${res.res.status}`);
  }
  urls.push(`${CDN}/${key}`);
  console.log(`✔ ${key}`);
}

console.log("\nDEFAULT_AVATARS =");
console.log(JSON.stringify(urls, null, 2));
