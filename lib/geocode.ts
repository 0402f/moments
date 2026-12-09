// 正向地理编码: 地名/地址 -> 经纬度 (WGS-84)
// 用于: 用户发布说说时只填了省市区(无 GPS 坐标), 用地名反查坐标, 让带位置的说说能在地图上落点。
// 服务: 腾讯位置服务 WebService 地理编码 (合规国内服务), 需启用 WebServiceAPI 的 key。

import { gcj02ToWgs84 } from "@/lib/geo";

export interface GeoCoord {
  lat: number;
  lng: number;
}

function getKey(): string {
  // 优先专用 WebService key, 否则复用前端 JS key
  return (
    process.env.TMAP_WEB_KEY ||
    process.env.NEXT_PUBLIC_TMAP_KEY ||
    ""
  );
}

/**
 * 把地名解析成 WGS-84 经纬度。失败/无 key 时返回 null(不抛错, 调用方静默跳过)。
 * 腾讯返回的 GCJ-02 会先转回 WGS-84 与库里 GPS 约定一致。
 */
export async function geocodeText(query: string): Promise<GeoCoord | null> {
  const key = getKey();
  const q = (query || "").trim();
  if (!key || !q) return null;

  // 腾讯 geocoder 对「杭州·西湖区」这类用 · 分隔的地名解析不佳, 先替换成空格再试
  const candidates = [q, q.replace(/[·・·、]/g, " ").trim()].filter(Boolean);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    for (const addr of candidates) {
      const url = `https://apis.map.qq.com/ws/geocoder/v1/?address=${encodeURIComponent(
        addr
      )}&key=${encodeURIComponent(key)}`;
      try {
        const res = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) continue;
        const data = await res.json();
        // status: 0 成功; 110 无权限(需在控制台启用 WebServiceAPI) 等
        if (data?.status !== 0) continue;
        const loc = data?.result?.location;
        if (
          typeof loc?.lat !== "number" ||
          typeof loc?.lng !== "number"
        )
          continue;
        const [wlat, wlng] = gcj02ToWgs84(loc.lat, loc.lng);
        return { lat: wlat, lng: wlng };
      } catch {
        // 该候选失败, 试下一个
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
