import prisma from "@/lib/db";

// 运行时配置: 后台 DB 优先, 空值回退环境变量
// 保存后会 invalidate 内存缓存, 进程内立即生效 (无需重启)

// ===== 默认值 (留空) =====
// 邮箱验证码 (SMTP) 与心知天气: 请通过环境变量或后台「系统配置」提供。
// 未配置 SMTP 时不会真实发信, 发码接口会返回 devCode 方便本地开发调试。
// OSS (媒体存储) 同样不提供默认值 — 每个部署需在后台自行配置,
// 未配置时控制台会显示引导横幅。
const BUILTIN_SMTP: SmtpConfig = {
  host: "",
  port: "465",
  secure: "true",
  user: "",
  pass: "",
  from: "",
};

const BUILTIN_WEATHER_KEY = "";

export type OssConfig = {
  region: string;
  bucket: string;
  accessKeyId: string;
  accessKeySecret: string;
  cdnHost: string;
  prefix: string;
};

export type SmtpConfig = {
  host: string;
  port: string;
  secure: string; // "true" | "false"
  user: string;
  pass: string;
  from: string;
};

export type WeatherConfig = {
  seniverseKey: string;
};

export type RuntimeConfig = {
  oss: OssConfig;
  smtp: SmtpConfig;
  weather: WeatherConfig;
};

const SECRET_KEYS = new Set([
  "accessKeySecret",
  "pass",
  "seniverseKey",
]);

type DbBlob = {
  oss?: Partial<OssConfig> | null;
  smtp?: Partial<SmtpConfig> | null;
  weather?: Partial<WeatherConfig> | null;
};

let cache: { at: number; value: RuntimeConfig } | null = null;
const CACHE_MS = 5_000;

function envOss(): OssConfig {
  return {
    region: process.env.OSS_REGION || "",
    bucket: process.env.OSS_BUCKET || "",
    accessKeyId: process.env.OSS_ACCESS_KEY_ID || "",
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || "",
    cdnHost: (process.env.OSS_CDN_HOST || "").replace(/\/$/, ""),
    prefix: (process.env.OSS_PREFIX || "moments").replace(/^\/+|\/+$/g, ""),
  };
}

function envSmtp(): SmtpConfig {
  // 环境变量未填的字段回退默认值 (默认均为空, 即未配置)
  return {
    host: process.env.SMTP_HOST || BUILTIN_SMTP.host,
    port: process.env.SMTP_PORT || BUILTIN_SMTP.port,
    secure: process.env.SMTP_SECURE || BUILTIN_SMTP.secure,
    user: process.env.SMTP_USER || BUILTIN_SMTP.user,
    pass: process.env.SMTP_PASS || BUILTIN_SMTP.pass,
    from: process.env.SMTP_FROM || BUILTIN_SMTP.from,
  };
}

function envWeather(): WeatherConfig {
  return {
    seniverseKey: process.env.SENIVERSE_KEY || BUILTIN_WEATHER_KEY,
  };
}

/** 环境变量的原始值 (不含默认值), 用于区分配置来源 */
function rawEnvOss(): Record<string, string> {
  return {
    region: process.env.OSS_REGION || "",
    bucket: process.env.OSS_BUCKET || "",
    accessKeyId: process.env.OSS_ACCESS_KEY_ID || "",
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || "",
    cdnHost: process.env.OSS_CDN_HOST || "",
    prefix: process.env.OSS_PREFIX || "",
  };
}

function rawEnvSmtp(): Record<string, string> {
  return {
    host: process.env.SMTP_HOST || "",
    port: process.env.SMTP_PORT || "",
    secure: process.env.SMTP_SECURE || "",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "",
  };
}

function rawEnvWeather(): Record<string, string> {
  return {
    seniverseKey: process.env.SENIVERSE_KEY || "",
  };
}

function parseJson<T>(raw: string | null | undefined): Partial<T> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function pickStr(db: unknown, fallback: string): string {
  if (typeof db === "string" && db.trim() !== "") return db.trim();
  return fallback;
}

function mergeOss(db: Partial<OssConfig>, env: OssConfig): OssConfig {
  return {
    region: pickStr(db.region, env.region),
    bucket: pickStr(db.bucket, env.bucket),
    accessKeyId: pickStr(db.accessKeyId, env.accessKeyId),
    accessKeySecret: pickStr(db.accessKeySecret, env.accessKeySecret),
    cdnHost: pickStr(db.cdnHost, env.cdnHost).replace(/\/$/, ""),
    prefix: pickStr(db.prefix, env.prefix || "moments").replace(/^\/+|\/+$/g, ""),
  };
}

function mergeSmtp(db: Partial<SmtpConfig>, env: SmtpConfig): SmtpConfig {
  return {
    host: pickStr(db.host, env.host),
    port: pickStr(db.port, env.port || "587"),
    secure: pickStr(db.secure, env.secure || "false"),
    user: pickStr(db.user, env.user),
    pass: pickStr(db.pass, env.pass),
    from: pickStr(db.from, env.from),
  };
}

function mergeWeather(
  db: Partial<WeatherConfig>,
  env: WeatherConfig
): WeatherConfig {
  return {
    seniverseKey: pickStr(db.seniverseKey, env.seniverseKey),
  };
}

export function invalidateRuntimeConfigCache() {
  cache = null;
}

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.value;

  let row: { oss: string | null; smtp: string | null; weather: string | null } | null =
    null;
  try {
    row = await prisma.systemConfig.findUnique({ where: { id: "singleton" } });
  } catch {
    // 表尚未同步时回退纯环境变量
    row = null;
  }

  const value: RuntimeConfig = {
    oss: mergeOss(parseJson<OssConfig>(row?.oss), envOss()),
    smtp: mergeSmtp(parseJson<SmtpConfig>(row?.smtp), envSmtp()),
    weather: mergeWeather(parseJson<WeatherConfig>(row?.weather), envWeather()),
  };
  cache = { at: now, value };
  return value;
}

export async function getStoredConfigBlobs(): Promise<DbBlob> {
  let row: { oss: string | null; smtp: string | null; weather: string | null } | null =
    null;
  try {
    row = await prisma.systemConfig.findUnique({ where: { id: "singleton" } });
  } catch {
    row = null;
  }
  return {
    oss: parseJson<OssConfig>(row?.oss),
    smtp: parseJson<SmtpConfig>(row?.smtp),
    weather: parseJson<WeatherConfig>(row?.weather),
  };
}

/** 脱敏展示: 密钥只露末尾 4 位; 标记来源 */
export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 4) return "••••";
  return `••••${value.slice(-4)}`;
}

export type PublicSettingsView = {
  oss: {
    region: string;
    bucket: string;
    accessKeyId: string;
    accessKeySecret: string;
    accessKeySecretSet: boolean;
    cdnHost: string;
    prefix: string;
  };
  smtp: {
    host: string;
    port: string;
    secure: string;
    user: string;
    pass: string;
    passSet: boolean;
    from: string;
  };
  weather: {
    seniverseKey: string;
    seniverseKeySet: boolean;
  };
  sources: {
    oss: "database" | "env" | "builtin" | "mixed" | "none";
    smtp: "database" | "env" | "builtin" | "mixed" | "none";
    weather: "database" | "env" | "builtin" | "mixed" | "none";
  };
};

function sectionSource(
  stored: Record<string, unknown>,
  effective: Record<string, unknown>,
  envRaw: Record<string, unknown>,
  keys: string[]
): "database" | "env" | "builtin" | "mixed" | "none" {
  let fromDb = 0;
  let fromEnv = 0;
  let fromBuiltin = 0;
  for (const k of keys) {
    const eff = String(effective[k] || "");
    if (!eff) continue;
    const s = stored[k];
    if (typeof s === "string" && s.trim() !== "") {
      fromDb++;
      continue;
    }
    const e = envRaw[k];
    if (typeof e === "string" && e.trim() !== "") {
      fromEnv++;
      continue;
    }
    fromBuiltin++;
  }
  const total = fromDb + fromEnv + fromBuiltin;
  if (total === 0) return "none";
  if (fromDb === total) return "database";
  if (fromEnv === total) return "env";
  if (fromBuiltin === total) return "builtin";
  return "mixed";
}

/** OSS 是否已配置完整 (图片/视频上传的前提; 未配置时控制台显示引导横幅) */
export function isOssConfigured(oss: OssConfig): boolean {
  return Boolean(
    oss.region &&
      oss.bucket &&
      oss.accessKeyId &&
      oss.accessKeySecret &&
      oss.cdnHost
  );
}

/** 给后台表单用的安全视图 (密钥脱敏) */
export async function getPublicSettingsView(): Promise<PublicSettingsView> {
  const stored = await getStoredConfigBlobs();
  const cfg = await getRuntimeConfig();

  const ossStored = stored.oss || {};
  const smtpStored = stored.smtp || {};
  const weatherStored = stored.weather || {};

  return {
    oss: {
      region: cfg.oss.region,
      bucket: cfg.oss.bucket,
      accessKeyId: cfg.oss.accessKeyId,
      accessKeySecret: maskSecret(cfg.oss.accessKeySecret),
      accessKeySecretSet: !!cfg.oss.accessKeySecret,
      cdnHost: cfg.oss.cdnHost,
      prefix: cfg.oss.prefix || "moments",
    },
    smtp: {
      host: cfg.smtp.host,
      port: cfg.smtp.port,
      secure: cfg.smtp.secure,
      user: cfg.smtp.user,
      pass: maskSecret(cfg.smtp.pass),
      passSet: !!cfg.smtp.pass,
      from: cfg.smtp.from,
    },
    weather: {
      seniverseKey: maskSecret(cfg.weather.seniverseKey),
      seniverseKeySet: !!cfg.weather.seniverseKey,
    },
    sources: {
      oss: sectionSource(ossStored, cfg.oss as any, rawEnvOss(), [
        "region",
        "bucket",
        "accessKeyId",
        "accessKeySecret",
        "cdnHost",
        "prefix",
      ]),
      smtp: sectionSource(smtpStored, cfg.smtp as any, rawEnvSmtp(), [
        "host",
        "port",
        "secure",
        "user",
        "pass",
        "from",
      ]),
      weather: sectionSource(
        weatherStored,
        cfg.weather as any,
        rawEnvWeather(),
        ["seniverseKey"]
      ),
    },
  };
}

const KEEP = "__KEEP__";

function applyField(
  incoming: unknown,
  previous: string | undefined,
  isSecret: boolean
): string {
  if (incoming === undefined || incoming === null) {
    return previous || "";
  }
  const s = String(incoming);
  if (isSecret) {
    // 空串 / 保持标记 / 仍是脱敏串 → 保留原值
    if (s === "" || s === KEEP || s.startsWith("••••")) {
      return previous || "";
    }
  }
  return s.trim();
}

export type SettingsUpdateInput = {
  oss?: Partial<OssConfig>;
  smtp?: Partial<SmtpConfig>;
  weather?: Partial<WeatherConfig>;
};

/** 合并写入 DB (密钥未改则保留原存库值) */
export async function saveRuntimeConfig(
  input: SettingsUpdateInput
): Promise<RuntimeConfig> {
  const prev = await getStoredConfigBlobs();
  const prevOss = prev.oss || {};
  const prevSmtp = prev.smtp || {};
  const prevWeather = prev.weather || {};

  const nextOss: OssConfig = {
    region: applyField(input.oss?.region, prevOss.region, false),
    bucket: applyField(input.oss?.bucket, prevOss.bucket, false),
    accessKeyId: applyField(input.oss?.accessKeyId, prevOss.accessKeyId, false),
    accessKeySecret: applyField(
      input.oss?.accessKeySecret,
      prevOss.accessKeySecret || process.env.OSS_ACCESS_KEY_SECRET,
      true
    ),
    cdnHost: applyField(input.oss?.cdnHost, prevOss.cdnHost, false).replace(
      /\/$/,
      ""
    ),
    prefix: applyField(
      input.oss?.prefix,
      prevOss.prefix || "moments",
      false
    ).replace(/^\/+|\/+$/g, ""),
  };

  const nextSmtp: SmtpConfig = {
    host: applyField(input.smtp?.host, prevSmtp.host, false),
    port: applyField(input.smtp?.port, prevSmtp.port || "587", false),
    secure: applyField(input.smtp?.secure, prevSmtp.secure || "false", false),
    user: applyField(input.smtp?.user, prevSmtp.user, false),
    pass: applyField(
      input.smtp?.pass,
      prevSmtp.pass || process.env.SMTP_PASS,
      true
    ),
    from: applyField(input.smtp?.from, prevSmtp.from, false),
  };

  const nextWeather: WeatherConfig = {
    seniverseKey: applyField(
      input.weather?.seniverseKey,
      prevWeather.seniverseKey || process.env.SENIVERSE_KEY,
      true
    ),
  };

  await prisma.systemConfig.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      oss: JSON.stringify(nextOss),
      smtp: JSON.stringify(nextSmtp),
      weather: JSON.stringify(nextWeather),
    },
    update: {
      oss: JSON.stringify(nextOss),
      smtp: JSON.stringify(nextSmtp),
      weather: JSON.stringify(nextWeather),
    },
  });

  invalidateRuntimeConfigCache();
  return getRuntimeConfig();
}

export { KEEP as SECRET_KEEP, SECRET_KEYS };
