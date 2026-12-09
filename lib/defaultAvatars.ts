// 默认随机头像 (已上传 OSS)。新用户注册时随机分配一个。
export const DEFAULT_AVATARS = [
  "/avatars/default-1.svg",
  "/avatars/default-2.svg",
  "/avatars/default-3.svg",
  "/avatars/default-4.svg",
  "/avatars/default-5.svg",
  "/avatars/default-6.svg",
  "/avatars/default-7.svg",
  "/avatars/default-8.svg",
] as const;

export function randomAvatar(): string {
  return DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)];
}
