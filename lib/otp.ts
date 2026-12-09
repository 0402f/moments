import prisma from "@/lib/db";
import { sendVerificationCode, isMailConfigured, type CodePurpose } from "@/lib/mailer";

// 验证码有效期与重发间隔
const CODE_TTL_MS = 5 * 60 * 1000; // 5 分钟
const RESEND_MS = 60 * 1000; // 60 秒内不重复生成新码, 复用旧码

function genCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// 生成并发送验证码。返回 devCode 仅用于开发环境(未配 SMTP 时)前端提示, 生产环境为 undefined。
export async function sendCode(
  email: string,
  purpose: CodePurpose = "login"
): Promise<{ ok: boolean; devCode?: string }> {
  const now = Date.now();

  // 限频: 60s 内已有未过期未使用的码, 直接复用, 不再发新信
  const recent = await prisma.verificationCode.findFirst({
    where: { email, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });

  let code: string;
  if (recent && now - recent.createdAt.getTime() < RESEND_MS) {
    code = recent.code;
  } else {
    code = genCode();
    await prisma.verificationCode.create({
      data: { email, code, expiresAt: new Date(now + CODE_TTL_MS) },
    });
    await sendVerificationCode(email, code, purpose);
  }

  // 仅当未配置 SMTP(开发兜底)时才把验证码回传前端; 配了 SMTP 一律只发邮件、绝不回传。
  const mailOk = await isMailConfigured();
  const devCode = !mailOk ? code : undefined;
  return { ok: true, devCode };
}

// 校验验证码: 取最新一条未过期未使用的码进行比对, 通过则置为已用(防重放)。
export async function verifyCode(email: string, input: string): Promise<boolean> {
  if (!input) return false;
  const rec = await prisma.verificationCode.findFirst({
    where: { email, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!rec) return false;
  if (rec.code !== input) return false;
  await prisma.verificationCode.update({
    where: { id: rec.id },
    data: { used: true },
  });
  return true;
}
