"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronRight, LocateFixed, MapPin, Search, X } from "lucide-react";
import {
  buildSelection,
  listCities,
  listCounties,
  listProvinces,
  searchAreas,
  shortPlaceName,
  type AreaSearchHit,
} from "@/lib/places";

export interface LocationValue {
  /** 展示用地名 */
  address?: string;
  lat?: number;
  lng?: number;
  /** 心知天气查询用城市名 (手动选区时) */
  placeQuery?: string;
  /** 区划编码: 区县码优先, 否则地级市码 */
  placeId?: string;
  /** gps = 浏览器定位; place = 行政区划 */
  source?: "gps" | "place";
}

type Step = "province" | "city" | "county";

// 位置选择:
// 1) 用我的位置 → 经纬度, 发布时按坐标查天气
// 2) 选择地区 → 省 / 市 / 区县 三级, 发布时按地级市名查天气
export default function MapPicker({
  value,
  onChange,
}: {
  value: LocationValue;
  onChange: (v: LocationValue) => void;
}) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [picking, setPicking] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [step, setStep] = useState<Step>("province");
  const [provinceCode, setProvinceCode] = useState<string>("");
  const [cityCode, setCityCode] = useState<string>("");

  const provinces = useMemo(() => listProvinces(), []);
  const cities = useMemo(
    () => (provinceCode ? listCities(provinceCode) : []),
    [provinceCode]
  );
  const counties = useMemo(
    () => (cityCode ? listCounties(cityCode) : []),
    [cityCode]
  );
  const searchHits = useMemo(
    () => (keyword.trim() ? searchAreas(keyword.trim()) : []),
    [keyword]
  );

  const provinceName = provinces.find((p) => p.code === provinceCode)?.name;
  const cityName = cities.find((c) => c.code === cityCode)?.name;

  async function useMyLocation() {
    setGeoError("");
    setPicking(false);
    if (!navigator.geolocation) {
      setGeoError("当前浏览器不支持定位，请从下方选择地区");
      setPicking(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        let address = "";
        let placeQuery: string | undefined;

        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          if (res.ok) {
            const d = await res.json();
            address = d.label || "";
            placeQuery = d.weatherQuery || d.city || undefined;
          }
        } catch {
          // 逆地理失败不阻塞定位结果
        }

        onChange({
          source: "gps",
          lat,
          lng,
          address: address || undefined,
          placeQuery,
          placeId: undefined,
        });
        if (!address) {
          setGeoError("已获取坐标，但未能解析出详细地名");
        }
        setLocating(false);
      },
      (err) => {
        if (err.code === 1) {
          setGeoError("定位被拒绝：可改用下方选择地区");
        } else if (err.code === 2) {
          setGeoError("无法获取位置，请选择省市区");
        } else if (err.code === 3) {
          setGeoError("定位超时，请选择省市区");
        } else {
          setGeoError("定位失败，请选择省市区");
        }
        setPicking(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 }
    );
  }

  function applySelection(params: {
    provinceCode: string;
    cityCode: string;
    countyCode?: string;
  }) {
    const sel = buildSelection(params);
    if (!sel) return;
    onChange({
      source: "place",
      placeId: sel.countyCode || sel.cityCode,
      placeQuery: sel.weatherQuery,
      address: sel.label,
      lat: undefined,
      lng: undefined,
    });
    setPicking(false);
    setKeyword("");
    setGeoError("");
  }

  function applySearchHit(hit: AreaSearchHit) {
    applySelection({
      provinceCode: hit.provinceCode,
      cityCode: hit.cityCode,
      countyCode: hit.countyCode,
    });
  }

  function clearLocation() {
    onChange({});
    setGeoError("");
    setPicking(false);
    setKeyword("");
    setStep("province");
    setProvinceCode("");
    setCityCode("");
  }

  function openPicker() {
    setPicking((v) => !v);
    setGeoError("");
    if (!picking) {
      setKeyword("");
      setStep("province");
      setProvinceCode("");
      setCityCode("");
    }
  }

  const hasLocation = Boolean(
    value.address ||
      value.placeId ||
      (value.lat != null && value.lng != null)
  );

  const listItems =
    step === "province" ? provinces : step === "city" ? cities : counties;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text)]">
          <MapPin size={16} className="text-[var(--brand)]" />
          位置
          <span className="font-normal text-[var(--muted)]">（选填）</span>
        </div>
        {hasLocation && (
          <button
            type="button"
            onClick={clearLocation}
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] transition hover:text-[var(--text)]"
          >
            <X size={13} />
            清除
          </button>
        )}
      </div>

      {hasLocation && !picking && (
        <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-3">
          {value.source === "gps" ? (
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--text)]">
                已定位 · {value.address || "坐标已获取"}
              </p>
              <p className="text-xs tabular-nums text-[var(--muted)]">
                {value.lat}, {value.lng}
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                发布时将按经纬度获取天气
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--text)]">
                {value.address}
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                发布时将按「{value.placeQuery || value.address}」获取天气
              </p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-3.5 py-2 text-sm text-[var(--brand)] transition hover:opacity-90 disabled:opacity-50"
        >
          <LocateFixed size={15} />
          {locating ? "定位中…" : "用我的位置"}
        </button>
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--card)] px-3.5 py-2 text-sm text-[var(--text)] transition hover:bg-[var(--surface-2)]"
        >
          {picking ? "收起地区" : "选择省市区"}
        </button>
      </div>

      {geoError && <p className="text-xs text-red-500">{geoError}</p>}

      {picking && (
        <div className="space-y-2.5 rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-3">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              className="dash-input w-full py-2.5 pl-9 pr-3 text-sm"
              placeholder="搜索区县 / 城市，如：西湖、余杭、义乌"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          {/* 搜索结果 */}
          {keyword.trim() ? (
            <div className="max-h-64 space-y-1 overflow-y-auto overscroll-contain">
              {searchHits.length === 0 && (
                <p className="py-6 text-center text-sm text-[var(--muted)]">
                  没有匹配的地区
                </p>
              )}
              {searchHits.map((hit) => (
                <button
                  key={`${hit.cityCode}-${hit.countyCode || "city"}-${hit.label}`}
                  type="button"
                  onClick={() => applySearchHit(hit)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-2)]"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-[var(--text)]">
                      {hit.label}
                    </span>
                    <span className="block text-[11px] text-[var(--muted)]">
                      {hit.provinceName}
                      {hit.countyName ? ` · ${hit.cityName}` : ""}
                    </span>
                  </span>
                  <Check size={14} className="shrink-0 text-[var(--brand)] opacity-0" />
                </button>
              ))}
            </div>
          ) : (
            <>
              {/* 面包屑 */}
              <div className="flex flex-wrap items-center gap-1 text-xs text-[var(--muted)]">
                <button
                  type="button"
                  onClick={() => {
                    setStep("province");
                    setProvinceCode("");
                    setCityCode("");
                  }}
                  className={`rounded-full px-2 py-1 ${
                    step === "province"
                      ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                      : "hover:bg-[var(--surface-2)]"
                  }`}
                >
                  省份
                </button>
                {provinceName && (
                  <>
                    <ChevronRight size={12} />
                    <button
                      type="button"
                      onClick={() => {
                        setStep("city");
                        setCityCode("");
                      }}
                      className={`rounded-full px-2 py-1 ${
                        step === "city"
                          ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                          : "hover:bg-[var(--surface-2)]"
                      }`}
                    >
                      {shortPlaceName(provinceName) || provinceName}
                    </button>
                  </>
                )}
                {cityName && (
                  <>
                    <ChevronRight size={12} />
                    <span
                      className={`rounded-full px-2 py-1 ${
                        step === "county"
                          ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                          : ""
                      }`}
                    >
                      {shortPlaceName(cityName) || cityName}
                    </span>
                  </>
                )}
              </div>

              {step !== "province" && (
                <button
                  type="button"
                  onClick={() => {
                    if (step === "county") {
                      setStep("city");
                      setCityCode("");
                    } else {
                      setStep("province");
                      setProvinceCode("");
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <ArrowLeft size={13} />
                  返回上一级
                </button>
              )}

              <div className="max-h-64 space-y-1 overflow-y-auto overscroll-contain">
                {/* 选到地级市后可选「全市」 */}
                {step === "county" && cityCode && provinceCode && (
                  <button
                    type="button"
                    onClick={() =>
                      applySelection({ provinceCode, cityCode })
                    }
                    className="flex w-full items-center justify-between rounded-xl border border-dashed border-[var(--hairline)] px-3 py-2.5 text-left transition hover:bg-[var(--surface-2)]"
                  >
                    <span className="text-sm text-[var(--text)]">
                      {shortPlaceName(cityName || "") || cityName}
                      <span className="ml-1 text-[var(--muted)]">（全市）</span>
                    </span>
                    <ChevronRight size={14} className="text-[var(--muted)]" />
                  </button>
                )}

                {listItems.map((item) => {
                  const active =
                    (step === "province" && provinceCode === item.code) ||
                    (step === "city" && cityCode === item.code) ||
                    (step === "county" && value.placeId === item.code);

                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        if (step === "province") {
                          setProvinceCode(item.code);
                          setCityCode("");
                          setStep("city");
                          return;
                        }
                        if (step === "city") {
                          setCityCode(item.code);
                          const next = listCounties(item.code);
                          if (next.length === 0) {
                            applySelection({
                              provinceCode,
                              cityCode: item.code,
                            });
                          } else {
                            setStep("county");
                          }
                          return;
                        }
                        applySelection({
                          provinceCode,
                          cityCode,
                          countyCode: item.code,
                        });
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                          : "hover:bg-[var(--surface-2)]"
                      }`}
                    >
                      <span className="text-sm">{item.name}</span>
                      {step === "county" ? (
                        active ? (
                          <Check size={14} />
                        ) : null
                      ) : (
                        <ChevronRight size={14} className="text-[var(--muted)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
