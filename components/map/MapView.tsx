"use client";

import { useEffect, useRef } from "react";

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  title?: string;
  location?: string;
}

// 旅行地图: 用 Leaflet + OpenStreetMap 瓦片(免 API key) 渲染打点。
// 在 useEffect 中动态加载 Leaflet(CDN), 避免 SSR 问题。
export default function MapView({ points }: { points: MapPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!ref.current || loadedRef.current) return;
    loadedRef.current = true;

    const L_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    const L_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

    // 注入 CSS
    if (!document.querySelector(`link[href="${L_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = L_CSS;
      document.head.appendChild(link);
    }

    function init() {
      if (!ref.current || mapRef.current) return;
      const L = (window as any).L;
      const center =
        points.length > 0
          ? [points[0].lat, points[0].lng]
          : [30.25, 120.15]; // 默认杭州附近
      const map = L.map(ref.current).setView(center, points.length > 0 ? 4 : 3);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      points.forEach((p) => {
        const marker = L.marker([p.lat, p.lng]).addTo(map);
        marker.bindPopup(
          `<b>${p.title || "说说"}</b><br/>${p.location || ""}`
        );
      });
      mapRef.current = map;
    }

    if ((window as any).L) {
      init();
    } else {
      const script = document.createElement("script");
      script.src = L_JS;
      script.onload = init;
      document.body.appendChild(script);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        loadedRef.current = false;
      }
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <p className="text-[var(--muted)]">
        还没有带位置的说说。在发布台添加位置后，这里会出现你的足迹。
      </p>
    );
  }

  return <div ref={ref} className="h-[420px] w-full rounded-xl shadow-sm" />;
}
