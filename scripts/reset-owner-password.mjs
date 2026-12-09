// 重置指定邮箱用户的登录密码 (直接重算 bcrypt 哈希写入 passwordHash)
// 用法 (需 Node 20.6+):
//   node --env-file=.env scripts/reset-owner-password.mjs <邮箱> <新密码>
// 例:
//   node --env-file=.env scripts/reset-owner-password.mjs owner@example.com new-password
//
// 说明: 直接改库把 passwordHash 写成明文会导致无法登录; 此脚本用项目同一套
// bcryptjs 重新计算哈希并覆盖, 等价于后台「账户设置」改密码。

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const email = process.argv[2];
const newPassword = process.argv[3];

if (!email || !newPassword) {
  console.error(
    "用法: node --env-file=.env scripts/reset-owner-password.mjs <邮箱> <新密码>"
  );
  process.exit(1);
}
if (newPassword.length < 6) {
  console.error("密码至少 6 位");
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const hash = await bcrypt.hash(newPassword, 10);
  const res = await prisma.user.updateMany({
    where: { email },
    data: { passwordHash: hash },
  });
  if (res.count === 0) {
    console.error("未找到该邮箱用户:", email);
    process.exit(1);
  }
  console.log("✅ 已重置密码:", email, "| 现在可用新密码登录");
} catch (e) {
  console.error("❌ 失败:", e.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
