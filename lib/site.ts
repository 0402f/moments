import prisma from "@/lib/db";

// 站点主人资料 (单例): 头像 / 昵称 / 封面背景 / 主题
// 首次创建时, 昵称默认取 Owner 账户的现有名字(而非占位符)
export async function getSiteProfile() {
  let existing = await prisma.siteProfile.findUnique({
    where: { id: "singleton" },
  });
  if (existing) return existing;

  const owner = await prisma.user.findFirst({
    where: { role: "owner" },
    select: { name: true },
  });
  try {
    await prisma.siteProfile.create({
      data: { id: "singleton", nickname: owner?.name || "此刻" },
    });
  } catch {
    // 并发创建时主键冲突, 直接读取已存在的记录
  }
  existing = await prisma.siteProfile.findUnique({
    where: { id: "singleton" },
  });
  return existing!;
}
