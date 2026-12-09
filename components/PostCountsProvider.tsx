"use client";

import { createContext, useContext, useState } from "react";

interface Counts {
  comments?: number;
  likes?: number;
}

// 全局帖子计数覆盖: 评论/点赞后局部更新计数, 跨页导航(如返回首页)时卡片读取最新值,
// 无需整页 refresh, 避免卡顿。
const Ctx = createContext<{
  overrides: Record<string, Counts>;
  setPostCount: (postId: string, patch: Counts) => void;
}>({ overrides: {}, setPostCount: () => {} });

export function PostCountsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [overrides, setOverrides] = useState<Record<string, Counts>>({});
  const setPostCount = (postId: string, patch: Counts) => {
    setOverrides((prev) => ({
      ...prev,
      [postId]: { ...prev[postId], ...patch },
    }));
  };
  return (
    <Ctx.Provider value={{ overrides, setPostCount }}>{children}</Ctx.Provider>
  );
}

export const usePostCounts = () => useContext(Ctx);
