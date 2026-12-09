"use client";

import { useEffect, useMemo, useState } from "react";
import ReactECharts from "echarts-for-react";

interface Props {
  totals: { posts: number; likes: number; comments: number };
  days: string[];
  postsSeries: number[];
  likesSeries: number[];
  commentsSeries: number[];
  topPosts: { content: string; likes: number; comments: number }[];
}

type ChartPalette = {
  c: string[];
  text: string;
  muted: string;
  grid: string;
};

function readPalette(): ChartPalette {
  if (typeof window === "undefined") {
    return {
      c: ["#0a84ff", "#5ac8fa", "#10b981"],
      text: "#1c1c1e",
      muted: "#8e8e93",
      grid: "rgba(60,60,67,0.12)",
    };
  }
  const s = getComputedStyle(document.documentElement);
  const brand = s.getPropertyValue("--brand").trim() || "#0a84ff";
  const brand2 = s.getPropertyValue("--brand-2").trim() || "#5ac8fa";
  const muted = s.getPropertyValue("--muted").trim() || "#8e8e93";
  const text = s.getPropertyValue("--text").trim() || "#1c1c1e";
  const hairline = s.getPropertyValue("--hairline").trim() || "rgba(60,60,67,0.2)";
  return {
    c: [brand, brand2, "#10b981"],
    text,
    muted,
    grid: hairline,
  };
}

export default function StatsCharts({
  totals,
  days,
  postsSeries,
  likesSeries,
  commentsSeries,
  topPosts,
}: Props) {
  const [p, setP] = useState<ChartPalette>(() => readPalette());

  useEffect(() => {
    setP(readPalette());
  }, []);

  const trendOption = useMemo(
    () => ({
      color: p.c,
      tooltip: { trigger: "axis" },
      legend: {
        data: ["说说", "点赞", "评论"],
        textStyle: { color: p.muted },
      },
      grid: { left: 4, right: 12, top: 36, bottom: 4, containLabel: true },
      xAxis: {
        type: "category",
        data: days,
        axisLine: { lineStyle: { color: p.grid } },
        axisLabel: { color: p.muted },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { color: p.muted },
        splitLine: { lineStyle: { color: p.grid } },
      },
      series: [
        { name: "说说", type: "line", data: postsSeries, smooth: true },
        { name: "点赞", type: "line", data: likesSeries, smooth: true },
        { name: "评论", type: "line", data: commentsSeries, smooth: true },
      ],
    }),
    [p, days, postsSeries, likesSeries, commentsSeries]
  );

  const topOption = useMemo(
    () => ({
      color: p.c,
      tooltip: { trigger: "axis" },
      grid: { left: 4, right: 16, top: 10, bottom: 4, containLabel: true },
      xAxis: {
        type: "value",
        minInterval: 1,
        axisLabel: { color: p.muted },
        splitLine: { lineStyle: { color: p.grid } },
      },
      yAxis: {
        type: "category",
        data: topPosts.map((x) => x.content).reverse(),
        axisLine: { lineStyle: { color: p.grid } },
        axisLabel: { color: p.muted },
      },
      series: [
        {
          name: "点赞",
          type: "bar",
          data: topPosts.map((x) => x.likes).reverse(),
          itemStyle: { borderRadius: [0, 6, 6, 0] },
        },
      ],
    }),
    [p, topPosts]
  );

  return (
    <div className="space-y-4">
      <div className="admin-stats">
        {[
          { label: "说说总数", value: totals.posts },
          { label: "点赞总数", value: totals.likes },
          { label: "评论总数", value: totals.comments },
        ].map((c) => (
          <div key={c.label} className="admin-stat">
            <div className="admin-stat-num text-[var(--brand)]">{c.value}</div>
            <div className="admin-stat-label">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="admin-panel p-4 sm:p-5">
          <p className="mb-3 text-sm font-medium text-[var(--muted)]">
            近 14 天互动趋势
          </p>
          <ReactECharts option={trendOption} style={{ height: 260 }} />
        </div>
        <div className="admin-panel p-4 sm:p-5">
          <p className="mb-3 text-sm font-medium text-[var(--muted)]">
            热门说说（按点赞）
          </p>
          {topPosts.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">还没有数据。</p>
          ) : (
            <ReactECharts option={topOption} style={{ height: 260 }} />
          )}
        </div>
      </div>
    </div>
  );
}
