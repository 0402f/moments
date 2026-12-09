import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { getRuntimeConfig } from "@/lib/runtimeConfig";

export const runtime = "nodejs";

const ALLOWED = new Set([
  "oss.accessKeySecret",
  "smtp.pass",
  "weather.seniverseKey",
]);

// GET /api/admin/settings/reveal?field=oss.accessKeySecret
// 仅 Owner：查看密钥明文（平时列表只返回脱敏）
export async function GET(req: Request) {
  const owner = await requireOwner();
  if (!owner) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const field = new URL(req.url).searchParams.get("field") || "";
  if (!ALLOWED.has(field)) {
    return NextResponse.json({ error: "不支持的字段" }, { status: 400 });
  }

  const cfg = await getRuntimeConfig();
  let value = "";
  if (field === "oss.accessKeySecret") value = cfg.oss.accessKeySecret;
  if (field === "smtp.pass") value = cfg.smtp.pass;
  if (field === "weather.seniverseKey") value = cfg.weather.seniverseKey;

  if (!value) {
    return NextResponse.json({ error: "该密钥尚未配置" }, { status: 404 });
  }

  return NextResponse.json({ field, value });
}
