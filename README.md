# 此刻 · 个人说说发布平台

单人发布（Owner）+ 游客只读 / 点赞 / 评论 的纯个人生活记录站。

## 技术栈
- **Next.js 14 (App Router)** + TypeScript + Tailwind CSS
- **Prisma** ORM + **MySQL**
- **Auth.js v5** 鉴权（账号密码；QQ 登录预留）
- **阿里云 OSS** 媒体存储 + CDN（图片 / 短视频直传）
- **Leaflet + OpenStreetMap** 旅行地图（免 API key）
- **ECharts** 数据看板

## 目录结构
```
app/
  (public)/        公开路由: 首页说说流 / 说说详情 / 旅行地图
  (auth)/login/    登录页
  admin/           Owner 专属: 发布台 / 数据看板
  api/             posts(增查) / like / comment / upload / auth
components/
  feed/            PostCard / MediaGallery / VideoPlayer / LivePhoto
  publish/         PublishForm / MediaUploader / MapPicker
  comments/        CommentList
  charts/          StatsCharts
  map/             MapView
  AuthNav         导航(按登录态切换)
lib/               db / auth(role守卫) / storage(OSS) / 封装层
prisma/schema.prisma  数据模型(数据库唯一事实来源)
scripts/seed-owner.mjs 初始化 Owner 账号
middleware.ts      拦截 /admin (未登录跳登录)
```

## 快速开始
```bash
npm install
cp .env.example .env.local      # 填入 DATABASE_URL / AUTH_SECRET / OSS_*
npx prisma db push              # 按 schema 建/更表 (无迁移文件, 直接同步)
npm run db:seed                 # 创建 Owner 账号(读 .env.local 的 OWNER_*)
npm run dev                     # http://localhost:3000
```
> 改了 `prisma/schema.prisma` 后, 重跑 `npx prisma generate` 再 `npx prisma db push`。

## 环境变量 (.env.local)
| 变量 | 说明 |
|---|---|
| `DATABASE_URL` | `mysql://用户:密码@主机:3306/moments` |
| `AUTH_SECRET` | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `OSS_REGION` | 如 `oss-cn-beijing` |
| `OSS_BUCKET` | 如 `your-bucket` |
| `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET` | 阿里云子账号 RAM 密钥(最小权限) |
| `OSS_CDN_HOST` | 公共访问域名(对象上传时设为 public-read) |
| `OSS_PREFIX` | 媒体目录前缀, 默认 `moments` |
| `OWNER_EMAIL` / `OWNER_PASSWORD` / `OWNER_NAME` | seed 用的 Owner 账号 |

## 功能现状
- ✅ 账号密码登录, `role` 守卫(`middleware` + `requireOwner` 双重拦截)
- ✅ Owner 发布台: 文字 + 图片 + 视频 + 位置(浏览器定位/手填)
- ✅ 媒体直传 OSS(服务端代理, 不走应用服务器带宽), 图片缩略图走 OSS 处理
- ✅ 首页说说流 / 详情页 / 点赞(防重复) / 评论(楼中楼)
- ✅ 旅行地图: Leaflet 打点(带坐标的说说)
- ✅ 数据看板: 总量 + 近14天趋势 + 热门说说
- 🔜 QQ 登录(需备案域名 + HTTPS)、视频转码 VOD、实况图拆分、Umami 流量统计

## 媒体存储约定
- 所有图片/视频存放在 OSS 的 `moments/` 前缀下, 形如
  `moments/2026/08/15/<uuid>.<ext>`, 数据库只存 URL。
- 上传接口 `/api/upload` 仅 Owner 可调用, 对象显式设 `public-read`, 访客可直接查看。
- 换存储后端只改 `lib/storage.ts`, 业务代码不动。

## 安全提示
- OSS 密钥请用**子账号 RAM + 最小权限**(仅该 Bucket 读写), 勿用主账号。
- `.env.local` 已在 `.gitignore`, 切勿提交。
- 本项目为单作者个人站, 发布接口强制校验 `role=owner`。
