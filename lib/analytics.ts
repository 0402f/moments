// 统计分析封装
// - 流量类(PV/UV/来源/设备): 交由 Umami 自托管, 前端埋 snippet 即可, 不入库。
// - 互动类(点赞/评论/热门): 用 DB 聚合 (见 v_post_stats / API)。

export interface InteractionStat {
  postId: string;
  likeCount: number;
  commentCount: number;
}

/** 取热门说说排行 (互动量降序) */
export async function topPosts(limit = 10) {
  // TODO: 连接 prisma 聚合, 例如:
  // return prisma.post.findMany({ orderBy: { likes: { _count: "desc" } }, take: limit })
  return [] as InteractionStat[];
}

/** Umami 追踪事件 (可选) */
export function track(event: string, data?: Record<string, unknown>) {
  if (typeof window !== "undefined" && (window as any).umami) {
    (window as any).umami.track(event, data);
  }
}
