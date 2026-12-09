import nodemailer from "nodemailer";
import { getRuntimeConfig } from "@/lib/runtimeConfig";

// 邮件发送封装: 配置 SMTP 则真实发信; 未配置(开发期)则把内容打到终端。
// 配置来源: 后台「系统配置」优先, 未填回退环境变量。

let transporter: nodemailer.Transporter | null = null;
let transporterSig = "";

export function resetMailer() {
  transporter = null;
  transporterSig = "";
}

async function getTransporter(): Promise<nodemailer.Transporter | null> {
  const cfg = (await getRuntimeConfig()).smtp;
  if (!cfg.host) {
    transporter = null;
    transporterSig = "";
    return null;
  }
  const sig = `${cfg.host}|${cfg.port}|${cfg.secure}|${cfg.user}|${cfg.pass}`;
  if (transporter && transporterSig === sig) return transporter;
  transporter = nodemailer.createTransport({
    host: cfg.host,
    port: Number(cfg.port || 587),
    secure: cfg.secure === "true",
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
  });
  transporterSig = sig;
  return transporter;
}

export async function isMailConfigured(): Promise<boolean> {
  const cfg = (await getRuntimeConfig()).smtp;
  return !!cfg.host;
}

export async function sendMail(
  to: string,
  subject: string,
  text: string,
  html?: string
) {
  const t = await getTransporter();
  const cfg = (await getRuntimeConfig()).smtp;
  if (!t) {
    console.log(
      `\n[mailer] (开发模式未配置 SMTP) 邮件 -> ${to}\n主题: ${subject}\n${text}\n`
    );
    return;
  }
  await t.sendMail({
    from: cfg.from || cfg.user,
    to,
    subject,
    text,
    ...(html ? { html } : {}),
  });
}

export type CodePurpose = "login" | "change-password";

// 不同场景的验证码邮件: 文案 + 配色 + 布局都不相同, 避免「改密码」却收到「登录」样式。
const PURPOSE_CONTENT: Record<
  CodePurpose,
  {
    subject: string;
    title: string;
    desc: string;
    extra?: string;
    text: (code: string) => string;
    // 视觉风格: 登录用品牌蓝, 改密码用安全琥珀色, 一眼可区分
    style: { accent: string; accentSoft: string; badgeBg: string };
    // 仅敏感操作(改密码)显示顶部安全横幅
    banner?: string;
  }
> = {
  login: {
    subject: "【此刻】你的登录验证码",
    title: "此刻 · 登录验证码",
    desc: "你正在登录「此刻」，本次的登录验证码是：",
    text: (code) =>
      `你的登录验证码是 ${code}，5 分钟内有效。如非本人操作请忽略。`,
    style: { accent: "#0a84ff", accentSoft: "#eef4ff", badgeBg: "#0a84ff" },
  },
  "change-password": {
    subject: "【此刻】修改密码验证码",
    title: "此刻 · 修改密码验证码",
    desc: "你正在修改「此刻」的登录密码，本次的验证码是：",
    extra: "验证码验证通过后，你的登录密码将被更新。",
    text: (code) =>
      `你正在修改此刻的登录密码，本次验证码是 ${code}，5 分钟内有效。如非本人操作请忽略。`,
    style: { accent: "#d97706", accentSoft: "#fff7ed", badgeBg: "#f59e0b" },
    banner: "密码安全 · 敏感操作提醒",
  },
};

export async function sendVerificationCode(
  email: string,
  code: string,
  purpose: CodePurpose = "login"
) {
  const c = PURPOSE_CONTENT[purpose] ?? PURPOSE_CONTENT.login;
  await sendMail(email, c.subject, c.text(code), buildVerificationEmailHtml(code, c));
}

// 验证码邮件 HTML 模板 —— 简洁文艺的卡片风, 契合「此刻」的品牌气质。
// 注意: 邮件客户端对 CSS 支持有限, 统一用 table 布局 + 内联样式, 不用 flex/grid。
function buildVerificationEmailHtml(
  code: string,
  content: (typeof PURPOSE_CONTENT)[CodePurpose]
): string {
  const { accent, accentSoft, badgeBg } = content.style;
  // 顶部安全横幅 (仅改密码等敏感操作): 满铺强调色 + 白字
  const bannerHtml = content.banner
    ? `<tr>
        <td style="background:${accent};padding:13px 30px;">
          <span style="font-size:13px;font-weight:600;color:#ffffff;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">&#128274; ${content.banner}</span>
        </td>
      </tr>`
    : "";
  // 敏感操作提示卡 (仅改密码): 琥珀色描边 + 浅底, 与登录版式明显不同
  const calloutHtml = content.extra
    ? `<div style="margin-top:20px;padding:14px 16px;border:1px solid ${accent}33;background:${accentSoft};border-radius:12px;">
        <p style="margin:0;font-size:13px;color:#92640f;line-height:1.7;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">${content.extra}</p>
        <p style="margin:8px 0 0;font-size:12px;color:#a9772a;line-height:1.6;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">若非你本人操作，请忽略本邮件；如担心账号安全，请登录后尽快修改密码。</p>
      </div>`
    : "";
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${content.title}</title>
</head>
<body style="margin:0;padding:0;background:#f4f6fb;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">

          <!-- 品牌区 -->
          <tr>
            <td align="center" style="padding:8px 0 4px;">
              <span style="display:inline-block;width:40px;height:40px;line-height:40px;border-radius:12px;background:${badgeBg};color:#ffffff;font-size:20px;font-weight:700;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">此</span>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 0 6px;">
              <span style="font-size:22px;font-weight:700;color:#1f2733;letter-spacing:4px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">此刻</span>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 0 28px;">
              <span style="font-size:13px;color:#8a94a6;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">记录生活的每一刻</span>
            </td>
          </tr>

          <!-- 白色卡片 -->
          <tr>
            <td style="background:#ffffff;border-radius:16px;box-shadow:0 6px 28px rgba(15,35,70,0.08);overflow:hidden;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${bannerHtml}
                <tr>
                  <td style="padding:${content.banner ? "30px" : "36px"} 30px 32px;">
                    <p style="margin:0 0 6px;font-size:16px;font-weight:600;color:#1f2733;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">你好 &#128075;</p>
                    <p style="margin:0 0 8px;font-size:14px;color:#4a5568;line-height:1.7;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">${content.desc}</p>

                    <!-- 验证码大字 -->
                    <div style="margin:26px 0;text-align:center;">
                      <span style="display:inline-block;padding:16px 30px;border-radius:12px;background:${accentSoft};color:${accent};font-size:34px;font-weight:700;letter-spacing:10px;font-family:'SF Mono','SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace;">${code}</span>
                    </div>

                    <p style="margin:0;font-size:13px;color:#8a94a6;line-height:1.7;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">验证码 <strong style="color:#4a5568;">5 分钟</strong> 内有效，请勿转发给他人。如非本人操作，请忽略这封邮件。</p>
${calloutHtml}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 30px 28px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="border-top:1px solid #eef1f6;padding-top:20px;text-align:center;">
                          <span style="font-size:12px;color:#b0b8c4;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">此刻 · 记录生活的每一刻</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 底部提示 -->
          <tr>
            <td align="center" style="padding:24px 16px 0;">
              <span style="font-size:11px;color:#c3c9d4;line-height:1.8;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;">这封邮件由系统自动发出，请勿直接回复。</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
