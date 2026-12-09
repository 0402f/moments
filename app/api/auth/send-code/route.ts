import { NextResponse } from "next/server";
import { z } from "zod";
import { sendCode } from "@/lib/otp";

// 发送邮箱验证码 (无需登录); purpose 区分登录 / 修改密码, 决定邮件文案。
const Schema = z.object({
  email: z.string().email(),
  purpose: z.enum(["login", "change-password"]).optional(),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "邮箱格式不正确" }, { status: 400 });
  }

  // 开发期无 SMTP 也能走通(验证码打终端 / 返回 devCode); 生产环境需配置 SMTP。
  const res = await sendCode(parsed.data.email, parsed.data.purpose ?? "login");
  return NextResponse.json({ ok: res.ok, devCode: res.devCode ?? null });
}
