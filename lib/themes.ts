// 公开站点主题 (管理员在「个性化设置」中选择, 访客统一生效)
// 主题不只换色: 背景纹理 / 圆角 / 字体气质 / 卡片形态都会变

export const THEMES = [
  {
    key: "aurora",
    label: "清风",
    desc: "干净轻盈 · 日常朋友圈",
    mood: "极简轻盈",
    swatch: "linear-gradient(135deg,#dbeafe,#93c5fd 45%,#0a84ff)",
  },
  {
    key: "journal",
    label: "手账",
    desc: "牛皮纸 · 贴纸手账本",
    mood: "手作纸感",
    swatch: "linear-gradient(135deg,#d4b896,#f4e4c8 40%,#c4785a)",
  },
  {
    key: "polaroid",
    label: "相册",
    desc: "叠放拍立得 · 胶片齿孔相簿",
    mood: "回忆相簿",
    swatch: "linear-gradient(135deg,#cfc6bb,#fffef9 42%,#5c6b7c)",
  },
  {
    key: "ink",
    label: "水墨",
    desc: "宣纸淡墨 · 朱砂印章",
    mood: "东方留白",
    swatch: "linear-gradient(135deg, #f0ebe2 0%, #d8d2c8 28%, #1f1f1f 72%, #b33a2b 100%)",
  },
  {
    key: "midnight",
    label: "夜航",
    desc: "灯塔月光 · 深蓝夜海",
    mood: "夜航诗篇",
    swatch: `
      radial-gradient(60% 45% at 22% 28%, rgba(255, 224, 168, 0.85) 0%, rgba(255, 224, 168, 0.35) 18%, transparent 38%),
      radial-gradient(1.5px 1.5px at 14% 16%, rgba(255, 240, 200, 0.95), transparent),
      radial-gradient(1px 1px at 70% 22%, rgba(255, 250, 220, 0.85), transparent),
      radial-gradient(1.2px 1.2px at 86% 12%, rgba(255, 240, 200, 0.9), transparent),
      radial-gradient(1px 1px at 58% 70%, rgba(255, 240, 200, 0.7), transparent),
      radial-gradient(1.2px 1.2px at 32% 84%, rgba(180, 220, 255, 0.7), transparent),
      conic-gradient(from 220deg at 0% 100%, rgba(255, 196, 120, 0.0) 0deg, rgba(255, 196, 120, 0.55) 28deg, rgba(255, 196, 120, 0.0) 70deg),
      linear-gradient(180deg, #0a1a3d 0%, #0d1742 38%, #07112a 78%, #03060f 100%)
    `.replace(/\s+/g, " "),
  },
  {
    key: "neon",
    label: "赛博",
    desc: "控制台 HUD · 终端扫描",
    mood: "电光代码",
    swatch: `
      repeating-linear-gradient(180deg, rgba(0, 255, 245, 0.16) 0 1px, transparent 1px 4px),
      radial-gradient(circle at 18% 18%, rgba(0, 255, 245, 0.55) 0%, transparent 22%),
      radial-gradient(circle at 84% 78%, rgba(255, 42, 109, 0.55) 0%, transparent 32%),
      linear-gradient(160deg, #050b0f 0%, #0a1c24 50%, #050b0f 100%)
    `.replace(/\s+/g, " "),
  },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];

/** 旧主题 key → 新主题 (数据库里可能仍存旧值) */
const THEME_ALIASES: Record<string, ThemeKey> = {
  mint: "aurora",
  sakura: "journal",
  sunset: "polaroid",
  noir: "midnight",
};

export function normalizeTheme(key: string | null | undefined): ThemeKey {
  if (!key) return "aurora";
  if (THEMES.some((t) => t.key === key)) return key as ThemeKey;
  return THEME_ALIASES[key] || "aurora";
}

export function themeLabel(key: string): string {
  const normalized = normalizeTheme(key);
  return THEMES.find((t) => t.key === normalized)?.label || key;
}

export function isThemeKey(key: string): key is ThemeKey {
  return THEMES.some((t) => t.key === key);
}
