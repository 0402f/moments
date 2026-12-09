import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import {
  getPublicSettingsView,
  saveRuntimeConfig,
} from "@/lib/runtimeConfig";
import { resetOssClient } from "@/lib/storage";
import { resetMailer } from "@/lib/mailer";
import { z } from "zod";

export const runtime = "nodejs";

// GET 系统配置 (密钥脱敏, 仅 Owner)
export async function GET() {
  const owner = await requireOwner();
  if (!owner) return NextResponse.json({ error: "无权限" }, { status: 403 });
  const view = await getPublicSettingsView();
  return NextResponse.json(view);
}

const OssSchema = z
  .object({
    region: z.string().optional(),
    bucket: z.string().optional(),
    accessKeyId: z.string().optional(),
    accessKeySecret: z.string().optional(),
    cdnHost: z.string().optional(),
    prefix: z.string().optional(),
  })
  .optional();

const SmtpSchema = z
  .object({
    host: z.string().optional(),
    port: z.string().optional(),
    secure: z.string().optional(),
    user: z.string().optional(),
    pass: z.string().optional(),
    from: z.string().optional(),
  })
  .optional();

const WeatherSchema = z
  .object({
    seniverseKey: z.string().optional(),
  })
  .optional();

const BodySchema = z.object({
  oss: OssSchema,
  smtp: SmtpSchema,
  weather: WeatherSchema,
});

// PUT 保存系统配置 (仅 Owner)
export async function PUT(req: Request) {
  const owner = await requireOwner();
  if (!owner) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "参数错误" }, { status: 400 });
  }

  try {
    await saveRuntimeConfig(parsed.data);
    resetOssClient();
    resetMailer();
    const view = await getPublicSettingsView();
    return NextResponse.json({ ok: true, ...view });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "保存失败" },
      { status: 500 }
    );
  }
}
