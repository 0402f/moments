// 中国行政区划 (省 / 地级市 / 区县)
// 数据来源: @vant/area-data
// 天气查询: 用心知免费版更稳的「地级市短名」(如 杭州), 展示文案可细到区县

import { areaList } from "@vant/area-data";

export type AreaNode = {
  code: string;
  name: string;
};

export type SelectedArea = {
  provinceCode: string;
  provinceName: string;
  cityCode: string;
  cityName: string;
  countyCode?: string;
  countyName?: string;
  /** 展示: 杭州·西湖区 / 杭州市 */
  label: string;
  /** 心知天气查询用: 杭州 */
  weatherQuery: string;
};

const { province_list, city_list, county_list } = areaList;

/** 去掉常见行政区后缀, 便于心知天气按城市名查询 */
export function shortPlaceName(name: string): string {
  return name
    .replace(/特别行政区$/, "")
    .replace(/维吾尔自治区$/, "")
    .replace(/壮族自治区$/, "")
    .replace(/回族自治区$/, "")
    .replace(/自治区$/, "")
    .replace(/自治州$/, "")
    .replace(/地区$/, "")
    .replace(/盟$/, "")
    .replace(/省$/, "")
    .replace(/市$/, "")
    .replace(/林区$/, "")
    .replace(/特区$/, "")
    .trim();
}

export function listProvinces(): AreaNode[] {
  return Object.entries(province_list).map(([code, name]) => ({ code, name }));
}

export function listCities(provinceCode: string): AreaNode[] {
  const prefix = provinceCode.slice(0, 2);
  return Object.entries(city_list)
    .filter(([code]) => code.startsWith(prefix))
    .map(([code, name]) => ({ code, name }));
}

export function listCounties(cityCode: string): AreaNode[] {
  const prefix = cityCode.slice(0, 4);
  return Object.entries(county_list)
    .filter(([code]) => code.startsWith(prefix))
    .map(([code, name]) => ({ code, name }));
}

export function buildSelection(params: {
  provinceCode: string;
  cityCode: string;
  countyCode?: string;
}): SelectedArea | null {
  const provinceName = province_list[params.provinceCode];
  const cityName = city_list[params.cityCode];
  if (!provinceName || !cityName) return null;

  const countyName = params.countyCode
    ? county_list[params.countyCode]
    : undefined;

  const cityShort = shortPlaceName(cityName);
  const label = countyName
    ? `${cityShort}·${countyName}`
    : shortPlaceName(cityName) === cityName
      ? cityName
      : cityShort;

  return {
    provinceCode: params.provinceCode,
    provinceName,
    cityCode: params.cityCode,
    cityName,
    countyCode: params.countyCode,
    countyName,
    label,
    weatherQuery: cityShort || cityName,
  };
}

export type AreaSearchHit = {
  provinceCode: string;
  provinceName: string;
  cityCode: string;
  cityName: string;
  countyCode?: string;
  countyName?: string;
  label: string;
};

/** 按关键字搜索省/市/区县, 优先匹配区县与城市 */
export function searchAreas(keyword: string, limit = 40): AreaSearchHit[] {
  const q = keyword.trim();
  if (!q) return [];

  const hits: AreaSearchHit[] = [];

  for (const [countyCode, countyName] of Object.entries(county_list)) {
    if (!countyName.includes(q)) continue;
    const cityCode = `${countyCode.slice(0, 4)}00`;
    const provinceCode = `${countyCode.slice(0, 2)}0000`;
    const cityName = city_list[cityCode];
    const provinceName = province_list[provinceCode];
    if (!cityName || !provinceName) continue;
    hits.push({
      provinceCode,
      provinceName,
      cityCode,
      cityName,
      countyCode,
      countyName,
      label: `${shortPlaceName(cityName)}·${countyName}`,
    });
    if (hits.length >= limit) return hits;
  }

  for (const [cityCode, cityName] of Object.entries(city_list)) {
    if (!cityName.includes(q) && !shortPlaceName(cityName).includes(q))
      continue;
    const provinceCode = `${cityCode.slice(0, 2)}0000`;
    const provinceName = province_list[provinceCode];
    if (!provinceName) continue;
    hits.push({
      provinceCode,
      provinceName,
      cityCode,
      cityName,
      label: shortPlaceName(cityName) || cityName,
    });
    if (hits.length >= limit) return hits;
  }

  for (const [provinceCode, provinceName] of Object.entries(province_list)) {
    if (!provinceName.includes(q) && !shortPlaceName(provinceName).includes(q))
      continue;
    const cities = listCities(provinceCode);
    const first = cities[0];
    if (!first) continue;
    hits.push({
      provinceCode,
      provinceName,
      cityCode: first.code,
      cityName: first.name,
      label: shortPlaceName(provinceName) || provinceName,
    });
    if (hits.length >= limit) return hits;
  }

  return hits;
}
