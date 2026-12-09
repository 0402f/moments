"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Cloud,
  Mail,
  CloudSun,
  Save,
  Check,
  Eye,
  EyeOff,
  Info,
  Pencil,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { PublicSettingsView } from "@/lib/runtimeConfig";

type Props = { initial: PublicSettingsView };

const SOURCE_LABEL: Record<string, string> = {
  database: "已保存在数据库",
  env: "当前使用环境变量",
  builtin: "使用内置默认 · 开箱即用",
  mixed: "部分来自数据库 / 环境变量 / 内置默认",
  none: "尚未配置",
};

type RevealField =
  | "oss.accessKeySecret"
  | "smtp.pass"
  | "weather.seniverseKey";

type FieldTag = "required" | "optional";

function Tag({ kind, children }: { kind: FieldTag; children: ReactNode }) {
  return (
    <span
      className={`ml-1.5 inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${
        kind === "required"
          ? "bg-[color-mix(in_srgb,var(--brand)_14%,transparent)] text-[var(--brand)]"
          : "bg-[var(--bg)] text-[var(--muted)]"
      }`}
    >
      {children}
    </span>
  );
}

function Field({
  label,
  hint,
  tag,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  tag?: { kind: FieldTag; text: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block min-w-0 space-y-1.5 ${className}`}>
      <span className="flex flex-wrap items-center text-sm font-medium text-[var(--text)]">
        {label}
        {tag && <Tag kind={tag.kind}>{tag.text}</Tag>}
      </span>
      {children}
      {hint && <span className="block text-xs text-[var(--muted)]">{hint}</span>}
    </label>
  );
}

function inputClass(extra = "") {
  return `w-full min-w-0 rounded-xl border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none transition focus:border-[var(--brand)] ${extra}`;
}

function SwitchGuide({
  title,
  must,
  optional,
  example,
}: {
  title: string;
  must: string[];
  optional?: string[];
  example?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[color-mix(in_srgb,var(--brand)_35%,var(--hairline))] bg-[color-mix(in_srgb,var(--brand)_6%,transparent)] px-3 py-3 text-xs leading-relaxed text-[var(--muted)]">
      <p className="font-semibold text-[var(--text)]">{title}</p>
      <p className="mt-1.5">
        <span className="text-[var(--brand)]">必改：</span>
        {must.join("、")}
      </p>
      {optional && optional.length > 0 && (
        <p className="mt-1">
          <span className="text-[var(--muted)]">按需改：</span>
          {optional.join("、")}
        </p>
      )}
      {example && <p className="mt-1.5 text-[var(--muted)]">{example}</p>}
    </div>
  );
}

/** 密钥字段: 可「查看明文」拉取完整值, 或「更换」输入新值 */
function SecretField({
  label,
  tag,
  set,
  maskedHint,
  revealField,
  draft,
  dirty,
  onDraft,
  onStartReplace,
  onCancelReplace,
  placeholder,
}: {
  label: string;
  tag?: { kind: FieldTag; text: string };
  set: boolean;
  maskedHint: string;
  revealField: RevealField;
  draft: string;
  dirty: boolean;
  onDraft: (v: string) => void;
  onStartReplace: () => void;
  onCancelReplace: () => void;
  placeholder?: string;
}) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function toggleReveal() {
    setErr("");
    // 正在更换: 只切换当前输入的明文/密文
    if (dirty) {
      setVisible((v) => !v);
      return;
    }
    // 已查看: 再点则收起
    if (revealed !== null && visible) {
      setVisible(false);
      return;
    }
    if (revealed !== null && !visible) {
      setVisible(true);
      return;
    }
    // 首次查看: 向服务端拉取完整密钥
    if (!set) {
      setErr("尚未配置，请直接填写");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/settings/reveal?field=${encodeURIComponent(revealField)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "无法查看");
      setRevealed(String(data.value || ""));
      setVisible(true);
    } catch (e: any) {
      setErr(e.message || "查看失败");
    } finally {
      setLoading(false);
    }
  }

  const showingPlain = dirty ? visible : visible && revealed !== null;
  const displayValue = dirty
    ? draft
    : visible && revealed !== null
      ? revealed
      : maskedHint;

  return (
    <div className="block min-w-0 space-y-1.5 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center text-sm font-medium text-[var(--text)]">
          {label}
          {tag && <Tag kind={tag.kind}>{tag.text}</Tag>}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {set && !dirty && (
            <button
              type="button"
              onClick={toggleReveal}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--brand)] hover:bg-[var(--bg)] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : showingPlain ? (
                <EyeOff size={13} />
              ) : (
                <Eye size={13} />
              )}
              {showingPlain ? "隐藏" : "查看完整"}
            </button>
          )}
          {!dirty ? (
            <button
              type="button"
              onClick={() => {
                setRevealed(null);
                setVisible(true);
                onStartReplace();
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
            >
              <Pencil size={13} />
              更换
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setVisible(false);
                setRevealed(null);
                onCancelReplace();
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--muted)] hover:bg-[var(--bg)]"
            >
              取消更换
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <input
          className={inputClass(
            `pr-10 font-mono text-[13px] tracking-wide ${
              dirty || showingPlain ? "" : "text-[var(--muted)]"
            }`
          )}
          type={dirty && !visible ? "password" : "text"}
          readOnly={!dirty}
          value={displayValue}
          onChange={(e) => onDraft(e.target.value)}
          autoComplete="new-password"
          spellCheck={false}
          placeholder={placeholder || (set ? "点击「更换」输入新密钥" : "请输入")}
        />
        {dirty && (
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)]"
            onClick={() => setVisible((v) => !v)}
            aria-label="切换可见"
          >
            {visible ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      <span className="block text-xs text-[var(--muted)]">
        {dirty
          ? "正在更换：保存后生效；点「取消更换」可放弃"
          : set
            ? "已配置。点「查看完整」显示全部字符；点「更换」可改成新值"
            : "未配置"}
      </span>
      {err && <span className="block text-xs text-red-500">{err}</span>}
    </div>
  );
}

export default function SystemSettingsForm({ initial }: Props) {
  const router = useRouter();
  const [oss, setOss] = useState(initial.oss);
  const [smtp, setSmtp] = useState(initial.smtp);
  const [weather, setWeather] = useState(initial.weather);
  const [sources, setSources] = useState(initial.sources);

  const [ossSecretDraft, setOssSecretDraft] = useState("");
  const [smtpPassDraft, setSmtpPassDraft] = useState("");
  const [weatherKeyDraft, setWeatherKeyDraft] = useState("");
  const [ossSecretDirty, setOssSecretDirty] = useState(false);
  const [smtpPassDirty, setSmtpPassDirty] = useState(false);
  const [weatherKeyDirty, setWeatherKeyDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [ossTesting, setOssTesting] = useState(false);
  const [ossTestMsg, setOssTestMsg] = useState("");

  const smtpSecureBool = useMemo(
    () => smtp.secure === "true",
    [smtp.secure]
  );

  async function testOss() {
    setOssTesting(true);
    setOssTestMsg("");
    try {
      const res = await fetch("/api/admin/settings/oss-test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "探测失败");
      }
      setOssTestMsg(`连通正常，测试文件：${data.url}`);
    } catch (e: any) {
      setOssTestMsg(e.message || "探测失败");
    } finally {
      setOssTesting(false);
    }
  }

  async function onSave() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const body = {
        oss: {
          region: oss.region.trim(),
          bucket: oss.bucket.trim(),
          accessKeyId: oss.accessKeyId.trim(),
          cdnHost: oss.cdnHost.trim(),
          prefix: oss.prefix.trim(),
          accessKeySecret: ossSecretDirty ? ossSecretDraft : "••••",
        },
        smtp: {
          host: smtp.host.trim(),
          port: smtp.port.trim(),
          secure: smtp.secure,
          user: smtp.user.trim(),
          from: smtp.from.trim(),
          pass: smtpPassDirty ? smtpPassDraft : "••••",
        },
        weather: {
          seniverseKey: weatherKeyDirty ? weatherKeyDraft : "••••",
        },
      };
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "保存失败");

      setOss(data.oss);
      setSmtp(data.smtp);
      setWeather(data.weather);
      setSources(data.sources);
      setOssSecretDirty(false);
      setSmtpPassDirty(false);
      setWeatherKeyDirty(false);
      setOssSecretDraft("");
      setSmtpPassDraft("");
      setWeatherKeyDraft("");
      setSaved(true);
      router.refresh();
    } catch (e: any) {
      setError(e.message || "保存出错");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="admin-panel space-y-3 p-4 text-sm text-[var(--muted)]">
        <div className="flex items-start gap-2.5">
          <Info size={16} className="mt-0.5 shrink-0 text-[var(--brand)]" />
          <div className="leading-relaxed">
            <p className="font-medium text-[var(--text)]">切换说明</p>
            <p className="mt-1">
              改完对应区块后点底部「保存配置」立即生效，无需重启。带
              <Tag kind="required">换××必改</Tag>
              的字段换服务时必须一起改全。
            </p>
          </div>
        </div>
        <ul className="space-y-1.5 border-t border-[var(--hairline)] pt-3 text-xs leading-relaxed">
          <li>
            <span className="font-medium text-[var(--text)]">换 OSS：</span>
            Region、Bucket、AccessKey ID、AccessKey Secret、CDN 域名必改；对象前缀一般可保持
            moments。
          </li>
          <li>
            <span className="font-medium text-[var(--text)]">换邮箱（如改 163）：</span>
            SMTP 主机、端口、发信账号、授权码、发件人 From、SSL 勾选状态都要按新邮箱改。
          </li>
          <li>
            <span className="font-medium text-[var(--text)]">换天气接口：</span>
            当前仅支持心知天气，换账号/密钥时只改 Seniverse Key。
          </li>
        </ul>
      </div>

      {/* OSS */}
      <section className="admin-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="admin-action-icon">
            <Cloud size={17} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold">阿里云 OSS</h2>
            <p className="text-xs text-[var(--muted)]">
              媒体上传与访问 · {SOURCE_LABEL[sources.oss] || sources.oss}
            </p>
          </div>
        </div>
        <SwitchGuide
          title="若要换 OSS / 换 Bucket"
          must={[
            "Region",
            "Bucket",
            "AccessKey ID",
            "AccessKey Secret（点更换）",
            "CDN / 公共访问域名",
          ]}
          optional={["对象前缀（可继续用 moments）"]}
          example="例：Region=oss-cn-hangzhou，CDN=https://你的bucket.oss-cn-hangzhou.aliyuncs.com"
        />
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Field
            label="Region"
            tag={{ kind: "required", text: "换OSS必改" }}
            hint="如 oss-cn-beijing"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={oss.region}
              onChange={(e) => setOss({ ...oss, region: e.target.value })}
              placeholder="oss-cn-beijing"
              spellCheck={false}
            />
          </Field>
          <Field
            label="Bucket"
            tag={{ kind: "required", text: "换OSS必改" }}
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={oss.bucket}
              onChange={(e) => setOss({ ...oss, bucket: e.target.value })}
              placeholder="your-bucket"
              spellCheck={false}
            />
          </Field>
          <Field
            label="AccessKey ID"
            tag={{ kind: "required", text: "换OSS必改" }}
            className="sm:col-span-2 min-w-0"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={oss.accessKeyId}
              onChange={(e) => setOss({ ...oss, accessKeyId: e.target.value })}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <SecretField
            label="AccessKey Secret"
            tag={{ kind: "required", text: "换OSS必改" }}
            set={oss.accessKeySecretSet}
            maskedHint={oss.accessKeySecret || "••••"}
            revealField="oss.accessKeySecret"
            draft={ossSecretDraft}
            dirty={ossSecretDirty}
            onDraft={setOssSecretDraft}
            onStartReplace={() => {
              setOssSecretDirty(true);
              setOssSecretDraft("");
            }}
            onCancelReplace={() => {
              setOssSecretDirty(false);
              setOssSecretDraft("");
            }}
          />
          <Field
            label="CDN / 公共访问域名"
            tag={{ kind: "required", text: "换OSS必改" }}
            className="sm:col-span-2 min-w-0"
            hint="一般填 https://Bucket名.Region.aliyuncs.com"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={oss.cdnHost}
              onChange={(e) => setOss({ ...oss, cdnHost: e.target.value })}
              placeholder="https://..."
              spellCheck={false}
            />
          </Field>
          <Field
            label="对象前缀"
            tag={{ kind: "optional", text: "可保持" }}
            hint="默认 moments，换 Bucket 时通常不用改"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={oss.prefix}
              onChange={(e) => setOss({ ...oss, prefix: e.target.value })}
              placeholder="moments"
              spellCheck={false}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
          <button
            type="button"
            onClick={testOss}
            disabled={ossTesting}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-2 text-sm text-[var(--text)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] disabled:opacity-60"
          >
            {ossTesting ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <ShieldCheck size={15} />
            )}
            {ossTesting ? "探测中…" : "测试 OSS 上传"}
          </button>
          {ossTestMsg && (
            <p
              className={`text-xs leading-relaxed ${
                ossTestMsg.startsWith("连通正常")
                  ? "text-emerald-600"
                  : "text-red-500"
              }`}
            >
              {ossTestMsg}
            </p>
          )}
        </div>
      </section>

      {/* SMTP */}
      <section className="admin-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="admin-action-icon">
            <Mail size={17} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold">邮箱 SMTP（验证码）</h2>
            <p className="text-xs text-[var(--muted)]">
              登录验证码发信 · {SOURCE_LABEL[sources.smtp] || sources.smtp}
            </p>
          </div>
        </div>
        <SwitchGuide
          title="若要换邮箱服务（QQ → 163 等）"
          must={[
            "SMTP 主机",
            "端口",
            "发信账号",
            "授权码（点更换）",
            "发件人 From",
            "SSL 勾选",
          ]}
          example="163 示例：主机 smtp.163.com，端口 465，勾选 SSL，授权码≠登录密码；From 填同一邮箱"
        />
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <Field
            label="SMTP 主机"
            tag={{ kind: "required", text: "换邮箱必改" }}
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={smtp.host}
              onChange={(e) => setSmtp({ ...smtp, host: e.target.value })}
              placeholder="smtp.163.com"
              spellCheck={false}
            />
          </Field>
          <Field
            label="端口"
            tag={{ kind: "required", text: "换邮箱必改" }}
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={smtp.port}
              onChange={(e) => setSmtp({ ...smtp, port: e.target.value })}
              placeholder="465"
            />
          </Field>
          <Field
            label="发信账号"
            tag={{ kind: "required", text: "换邮箱必改" }}
            className="sm:col-span-2"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={smtp.user}
              onChange={(e) => setSmtp({ ...smtp, user: e.target.value })}
              placeholder="you@163.com"
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <SecretField
            label="授权码 / 密码"
            tag={{ kind: "required", text: "换邮箱必改" }}
            set={smtp.passSet}
            maskedHint={smtp.pass || "••••"}
            revealField="smtp.pass"
            draft={smtpPassDraft}
            dirty={smtpPassDirty}
            onDraft={setSmtpPassDraft}
            onStartReplace={() => {
              setSmtpPassDirty(true);
              setSmtpPassDraft("");
            }}
            onCancelReplace={() => {
              setSmtpPassDirty(false);
              setSmtpPassDraft("");
            }}
          />
          <Field
            label="发件人 From"
            tag={{ kind: "required", text: "换邮箱必改" }}
            hint="一般与发信账号相同"
            className="sm:col-span-2"
          >
            <input
              className={inputClass("font-mono text-[13px]")}
              value={smtp.from}
              onChange={(e) => setSmtp({ ...smtp, from: e.target.value })}
              placeholder="you@163.com"
              spellCheck={false}
            />
          </Field>
          <Field
            label="SSL / TLS"
            tag={{ kind: "required", text: "换邮箱必改" }}
          >
            <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg)] px-3 text-sm">
              <input
                type="checkbox"
                checked={smtpSecureBool}
                onChange={(e) =>
                  setSmtp({
                    ...smtp,
                    secure: e.target.checked ? "true" : "false",
                  })
                }
              />
              使用 SSL（465 端口请勾选；587 通常不勾）
            </label>
          </Field>
        </div>
      </section>

      {/* Weather */}
      <section className="admin-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="admin-action-icon">
            <CloudSun size={17} />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold">心知天气 API</h2>
            <p className="text-xs text-[var(--muted)]">
              发布说说时的天气快照 ·{" "}
              {SOURCE_LABEL[sources.weather] || sources.weather}
            </p>
          </div>
        </div>
        <SwitchGuide
          title="若要换天气密钥 / 换心知账号"
          must={["Seniverse Key（点更换）"]}
          example="当前只对接心知天气；换别家天气服务暂不支持，只能换心知的 Key"
        />
        <SecretField
          label="Seniverse Key"
          tag={{ kind: "required", text: "换天气必改" }}
          set={weather.seniverseKeySet}
          maskedHint={weather.seniverseKey || "••••"}
          revealField="weather.seniverseKey"
          draft={weatherKeyDraft}
          dirty={weatherKeyDirty}
          onDraft={setWeatherKeyDraft}
          onStartReplace={() => {
            setWeatherKeyDirty(true);
            setWeatherKeyDraft("");
          }}
          onCancelReplace={() => {
            setWeatherKeyDirty(false);
            setWeatherKeyDraft("");
          }}
          placeholder="私钥"
        />
      </section>

      {error && (
        <p className="text-sm text-red-500" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="admin-primary-btn inline-flex items-center gap-2 disabled:opacity-60"
        >
          {saved ? <Check size={16} /> : <Save size={16} />}
          {saving ? "保存中…" : saved ? "已保存" : "保存配置"}
        </button>
        <span className="text-xs text-[var(--muted)]">
          数据库连接与 AUTH_SECRET 仍须写在服务器环境变量中。
        </span>
      </div>
    </div>
  );
}
