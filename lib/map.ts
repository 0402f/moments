// 地图 / 逆地理编码封装
// GPS 定位成功后: 坐标 → 可读地址(尽量细到区县)

export interface MapPoint {
  lat: number;
  lng: number;
  address?: string;
}

export interface ReverseGeocodeResult {
  /** 展示文案, 如 杭州·西湖区 */
  label: string;
  /** 心知天气兜底查询名, 如 杭州 */
  weatherQuery?: string;
  city?: string;
  district?: string;
  province?: string;
}

function shortCity(name: string): string {
  return name
    .replace(/特别行政区$/, "")
    .replace(/维吾尔自治区$/, "")
    .replace(/壮族自治区$/, "")
    .replace(/回族自治区$/, "")
    .replace(/自治区$/, "")
    .replace(/省$/, "")
    .replace(/市$/, "")
    .trim();
}

function normalizeZh(name: string): string {
  return name.replace(/區/g, "区").replace(/縣/g, "县").trim();
}

function pickDistrict(
  locality: string | undefined,
  administrative: Array<{ name?: string; adminLevel?: number }> | undefined
): string | undefined {
  const fromAdmin = [...(administrative || [])]
    .filter((a) => a.adminLevel === 6 && a.name)
    .map((a) => normalizeZh(String(a.name)))
    .filter(Boolean);
  if (locality) {
    const loc = normalizeZh(locality);
    if (/[区县市]$/.test(loc) || fromAdmin.includes(loc)) return loc;
  }
  // 优先取名称更「区/县」化的一条
  const preferred =
    fromAdmin.find((n) => /区$/.test(n)) ||
    fromAdmin.find((n) => /县$/.test(n)) ||
    fromAdmin[fromAdmin.length - 1];
  return preferred;
}

/** BigDataCloud: 可细到区县 (无需 key) */
async function reverseViaBigDataCloud(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=zh`;
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const cityRaw = data.city ? normalizeZh(String(data.city)) : "";
    const province = data.principalSubdivision
      ? normalizeZh(String(data.principalSubdivision))
      : undefined;
    const district = pickDistrict(
      data.locality ? String(data.locality) : undefined,
      data.localityInfo?.administrative
    );
    const city = cityRaw ? shortCity(cityRaw) : undefined;
    if (!city && !district) return null;

    const label =
      city && district && !district.includes(city)
        ? `${city}·${district}`
        : district || city || "";

    return {
      label,
      weatherQuery: city || undefined,
      city,
      district,
      province,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 心知天气: 经纬度搜索城市 (市级兜底) */
async function reverseViaSeniverse(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult | null> {
  const { getSeniverseKey } = await import("@/lib/weather");
  const key = await getSeniverseKey();
  if (!key) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const q = `${lat}:${lng}`;
    const url = `https://api.seniverse.com/v3/location/search.json?key=${encodeURIComponent(
      key
    )}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const hit = data?.results?.[0];
    if (!hit?.name) return null;

    const pathParts = String(hit.path || "")
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
    // path 形如: 区县,城市,省,中国 或 城市,城市,省,中国
    const name = shortCity(normalizeZh(String(hit.name)));
    let district: string | undefined;
    let city = name;

    if (pathParts.length >= 3) {
      const p0 = shortCity(normalizeZh(pathParts[0]));
      const p1 = shortCity(normalizeZh(pathParts[1]));
      if (p0 && p1 && p0 !== p1) {
        district = normalizeZh(pathParts[0]);
        city = p1;
      }
    }

    const label =
      city && district && district !== city ? `${city}·${district}` : city;

    return {
      label,
      weatherQuery: city,
      city,
      district,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** 逆地理编码: 经纬度 -> 人类可读地址(优先区县级) */
export async function reverseGeocodeDetailed(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult | null> {
  const primary = await reverseViaBigDataCloud(lat, lng);
  if (primary?.label) return primary;
  return reverseViaSeniverse(lat, lng);
}

/** 兼容旧接口: 只返回地址字符串 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const r = await reverseGeocodeDetailed(lat, lng);
  return r?.label || "";
}
