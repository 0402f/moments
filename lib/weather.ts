import { getRuntimeConfig } from "@/lib/runtimeConfig";

// 心知天气 API 封装 (免费版)
// 文档: https://docs.seniverse.com/
// 接口: https://api.seniverse.com/v3/weather/now.json
// 认证: key 来自后台「系统配置」或环境变量 SENIVERSE_KEY
// location 支持: 「纬度:经度」或城市中文名(如 杭州)
//
// 天气只在「发布说说」时查一次, 作为快照存入 post.weather, 之后不再更新。

export interface WeatherSnapshot {
  text: string;
  temp: number;
  emoji: string;
  city?: string;
}

function codeToEmoji(code: string): string {
  const c = Number(code);
  if (c === 0) return "☀️";
  if (c === 1) return "⛅";
  if (c === 2) return "☁️";
  if (c === 6) return "🌨️";
  if ([3, 4, 5, 7, 8, 9, 10, 11, 12, 19, 21, 22, 23, 24, 25].includes(c))
    return "🌧️";
  if ([13, 14, 15, 16, 17, 26, 27, 28].includes(c)) return "🌨️";
  if (c === 20 || c === 31) return "🌪️";
  if (c === 18 || (c >= 29 && c <= 39)) return "🌫️";
  return "🌡️";
}

async function fetchWeatherByLocation(
  location: string
): Promise<WeatherSnapshot | null> {
  const key = (await getRuntimeConfig()).weather.seniverseKey;
  if (!key) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const url = `https://api.seniverse.com/v3/weather/now.json?key=${encodeURIComponent(
      key
    )}&location=${encodeURIComponent(location)}&language=zh-Hans&unit=c`;
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const now = data?.results?.[0]?.now;
    const city = data?.results?.[0]?.location?.name;
    if (!now) return null;
    return {
      text: String(now.text || "未知"),
      temp: Number(now.temperature) || 0,
      emoji: codeToEmoji(String(now.code || "")),
      city: city ? String(city) : undefined,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getWeatherNow(
  lat: number,
  lng: number
): Promise<WeatherSnapshot | null> {
  return fetchWeatherByLocation(`${lat}:${lng}`);
}

export async function getWeatherByPlace(
  placeQuery: string
): Promise<WeatherSnapshot | null> {
  const q = placeQuery.trim();
  if (!q) return null;
  return fetchWeatherByLocation(q);
}

/** 供 map 逆地理兜底使用 */
export async function getSeniverseKey(): Promise<string> {
  return (await getRuntimeConfig()).weather.seniverseKey;
}
