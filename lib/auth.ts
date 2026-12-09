import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { verifyCode } from "@/lib/otp";
import { randomAvatar } from "@/lib/defaultAvatars";

// Auth.js v5 配置 (App Router)
export const { handlers, auth, signIn, signOut } = NextAuth({
  // 反向代理(宝塔 Nginx 等)部署时信任上游 Host 头, 否则所有 /api/auth/*(含登出)会报 UntrustedHost
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    // 密码登录 (Owner 主用)
    Credentials({
      id: "credentials",
      credentials: {
        email: { label: "邮箱", type: "email" },
        password: { label: "密码", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({
          where: { email: String(credentials.email) },
        });
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(
          String(credentials.password),
          user.passwordHash
        );
        if (!ok) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatar,
          role: user.role,
          canPublish: user.canPublish,
        } as any;
      },
    }),
    // 邮箱验证码登录 (OTP) — 游客免密登录
    Credentials({
      id: "email-code",
      credentials: {
        email: { label: "邮箱", type: "email" },
        code: { label: "验证码", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.code) return null;
        const ok = await verifyCode(
          String(credentials.email),
          String(credentials.code)
        );
        if (!ok) return null;
        const email = String(credentials.email);
        // 首次登录自动注册为 visitor, 并随机分配一个默认头像
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          user = await prisma.user.create({
            data: {
              email,
              name: email.split("@")[0],
              role: "visitor",
              provider: "email-code",
              avatar: randomAvatar(),
            },
          });
        }
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatar,
          role: user.role,
          canPublish: user.canPublish,
        } as any;
      },
    }),
    // TODO(阶段5): 接入 QQ 登录
    // QQ({ clientId: process.env.QQ_ID!, clientSecret: process.env.QQ_SECRET! })
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role;
        token.canPublish = (user as any).canPublish;
        token.name = (user as any).name;
        token.picture = (user as any).image;
      }
      // 客户端 session.update() 时: 昵称/头像优先用传入值, 权限重读数据库
      if (trigger === "update") {
        const s = session as any;
        if (s) {
          if (typeof s.name === "string") token.name = s.name;
          if (s.image !== undefined) token.picture = s.image || null;
        }
        if (token.id) {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: { role: true, canPublish: true },
          });
          if (dbUser) {
            token.role = dbUser.role;
            token.canPublish = dbUser.canPublish;
          }
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).canPublish = token.canPublish;
        if (typeof token.name === "string") session.user.name = token.name;
        if (typeof token.picture === "string") session.user.image = token.picture;
      }
      return session;
    },
  },
});

// 当前会话用户的基础信息(含权限)
export interface SessionUser {
  id: string;
  role: string;
  canPublish: boolean;
}

// 服务端守卫: 仅 Owner(管理员) 可进入账户管理等后台
export async function requireOwner(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as any;
  if (!u || u.role !== "owner") return null;
  const canPublish = u.role === "owner" || u.canPublish === true;
  return { id: u.id as string, role: u.role as string, canPublish };
}

// 服务端守卫: 有发布权限才能发说说(OSS 直传也走这里)。
// 直接查库取最新 canPublish, 使管理员「收回权限」即时生效, 无需用户重新登录。
export async function requireCanPublish(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) return null;
  const dbUser = await prisma.user.findUnique({
    where: { id: u.id },
    select: { id: true, role: true, canPublish: true },
  });
  if (!dbUser) return null;
  if (dbUser.role !== "owner" && !dbUser.canPublish) return null;
  return {
    id: dbUser.id,
    role: dbUser.role,
    canPublish: dbUser.role === "owner" || dbUser.canPublish,
  };
}
