<p align="center">
  <img src="docs/banner.svg" alt="此刻 moments — 记录生活的每一刻" width="100%" />
</p>

<p align="center">
  <a href="https://now.jiewei.cloud/"><img src="https://img.shields.io/badge/LIVE%20DEMO-now.jiewei.cloud-0a84ff?style=for-the-badge&logo=googlechrome&logoColor=white" alt="在线体验" /></a>
  <img src="https://img.shields.io/badge/Next.js%2014-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/React%2018-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/MySQL%208-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/Auth.js%20v5-8B5CF6?style=for-the-badge" alt="Auth.js v5" />
  <img src="https://img.shields.io/badge/%E9%98%BF%E9%87%8C%E4%BA%91%20OSS-FF6A00?style=for-the-badge&logo=alibabacloud&logoColor=white" alt="阿里云 OSS" />
  <img src="https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/ECharts-AA344D?style=for-the-badge&logo=apacheecharts&logoColor=white" alt="ECharts" />
</p>

<p align="center">
  <b>此刻 · moments</b> —— 一个移动优先的个人生活记录站：站长一人发布，访客可点赞与评论。<br/>
  朋友圈式的说说流，记录文字、图片、视频、位置、天气与当下的心情。
</p>

<p align="center">
  <a href="#-功能特性">功能特性</a> ·
  <a href="#-界面预览">界面预览</a> ·
  <a href="#-主题外观">主题外观</a> ·
  <a href="#-系统架构">系统架构</a> ·
  <a href="#-快速开始">快速开始</a> ·
  <a href="#-部署">部署</a>
</p>

## ✨ 功能特性

### 🖼️ 朋友圈式说说流

- **按日分组的时间线**：自动归入「今天 / 昨天 / M月D日」，支持按年月跳转到任意日期；回到首页时恢复上次滚动位置
- **实时的公历 + 农历日期**：顶栏显示日期、星期与农历，每分钟自动刷新
- **专属封面**：站点封面支持图片或视频（自动播放、静音循环），搭配头像、昵称与一句话签名
- **朋友圈九宫格**：1 / 2 / 3 / 4 / 6 / 9 张图片自适应排版，点击进入全屏查看器；视频支持内嵌播放
- **说说详情页**：正文、位置、天气快照、媒体与评论区完整展示
- **轻量互动**：点赞（同账号防重复）、评论与楼中楼回复；未登录时点击点赞会唤出登录弹窗

### ✍️ 发布台

- 文字最多 2000 字，图片 / 视频一次最多 9 个，发布前可预览与移除
- **发布时间可选**：默认当前时间，也可以补记过去某一天的心情
- **位置两种方式**：浏览器定位（自动逆地理编码出地名）或省市区三级选择（内置全国行政区划数据，支持搜索），发布时自动抓取**心知天气**快照并按坐标落点
- **媒体直传阿里云 OSS**：图片走 OSS 缩略图处理；视频通过 `ffmpeg-static` 自动压缩为 720p H.264 MP4 后再上传
- 发布权限由账户的 `canPublish` 控制：站长恒可发布，也可在「账户管理」里为访客开启

### 🔐 登录与账号

- **密码登录 + 邮箱验证码登录**两种方式：游客用任意邮箱获取验证码即可注册式登录（自动分配默认头像），首次验证码登录后会引导设置密码
- 登录弹窗在移动端以底部 Bottom Sheet 呈现；管理员入口为独立暗色 HUD 风格登录页 `/moment`
- 验证码 5 分钟有效、60 秒内复用不重复发信、校验成功即置为已用防重放
- 未配置 SMTP 时进入开发模式：验证码打印到终端并随接口返回 `devCode`，方便本地调试
- **双重权限守卫**：中间件拦截 `/admin`（未登录重定向），服务端 `requireOwner` / `requireCanPublish` 再做细粒度校验；密码使用 bcrypt 哈希

### 🗺️ 旅行地图

- 基于 **Leaflet + OpenStreetMap**，无需申请地图 API Key
- 所有带位置的说说自动打点并支持轨迹连线，点击标记可跳转到对应说说
- 仅填写省市区（无 GPS）的说说，会通过腾讯位置服务地理编码自动解析坐标（GCJ-02 → WGS-84）

### 🎨 主题外观

- 内置 **6 套整站主题**：清风 / 手账 / 相册 / 水墨 / 夜航 / 赛博，在后台「主题外观」一键切换、访客统一生效
- 不只是换色：每套主题都会改变**背景纹理、圆角、卡片形态、阴影甚至字体气质**
- 主题随服务端渲染直接写入 `<html data-theme>`，首屏无闪烁

### 🛠️ 管理后台

- **控制台**：问候语、站点数据总览、快捷入口与初始化引导
- **说说管理**：搜索内容、按状态（已发布 / 已隐藏）与时间范围筛选，支持编辑、隐藏 / 公开、删除
- **数据看板**：ECharts 近 14 天说说 / 点赞 / 评论趋势图 + 热门说说排行 + 总量统计
- **账户管理**：查看全部访客与互动数据，一键开关访客的发布权限
- **站点资料**：头像、昵称、签名，以及首页封面背景（图片或视频）
- **主题外观**：6 套主题实时预览与切换
- **系统配置**：阿里云 OSS、SMTP 邮箱、心知天气 API 均可在后台热更新（无需重启），敏感字段脱敏展示、支持一键显隐，并可测试 OSS 上传
- **账户设置**：通过邮箱验证码修改登录密码

### 📮 邮件通知

- 基于 Nodemailer 的 SMTP 发信，内置「登录验证码」与「修改密码」两套 HTML 邮件模板
- 邮件模板预览见 [`docs/verification-email-preview.html`](docs/verification-email-preview.html)

## 🖼️ 界面预览

> 以下截图均来自本地演示数据的手机端实拍（390 × 844 视口，2x / 3x 像素密度）。

**说说流与互动**

<table>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/home.webp" alt="首页说说流" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/post.webp" alt="说说详情与评论" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/post-gallery.webp" alt="九宫格说说" /></td>
  </tr>
  <tr>
    <td align="center"><sub>首页 · 说说流（清风主题）</sub></td>
    <td align="center"><sub>说说详情 · 楼中楼评论</sub></td>
    <td align="center"><sub>九宫格多图与评论</sub></td>
  </tr>
</table>

**发布台 · 旅行地图 · 个人中心**

<table>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/publish.webp" alt="发布台" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/map.webp" alt="旅行地图" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/me.webp" alt="个人中心" /></td>
  </tr>
  <tr>
    <td align="center"><sub>发布台 · 图文 / 时间 / 位置</sub></td>
    <td align="center"><sub>旅行地图 · 8 个地点打点</sub></td>
    <td align="center"><sub>个人中心 · 资料与统计</sub></td>
  </tr>
</table>

## 🎨 主题外观

同一份说说流在 6 套主题下的样子 —— 背景、卡片、圆角与字体气质全部随之改变：

<table>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-aurora.webp" alt="清风主题" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-journal.webp" alt="手账主题" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-polaroid.webp" alt="相册主题" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>清风</b> · 干净轻盈的日常朋友圈</sub></td>
    <td align="center"><sub><b>手账</b> · 牛皮纸与贴纸手账本</sub></td>
    <td align="center"><sub><b>相册</b> · 叠放拍立得与胶片齿孔</sub></td>
  </tr>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-ink.webp" alt="水墨主题" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-midnight.webp" alt="夜航主题" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/theme-neon.webp" alt="赛博主题" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>水墨</b> · 宣纸淡墨与朱砂印章</sub></td>
    <td align="center"><sub><b>夜航</b> · 灯塔月光与深蓝夜海</sub></td>
    <td align="center"><sub><b>赛博</b> · 控制台 HUD 与终端扫描线</sub></td>
  </tr>
</table>

## 🛠️ 管理后台

<table>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-console.webp" alt="后台控制台" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-stats.webp" alt="数据看板" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-posts.webp" alt="说说管理" /></td>
  </tr>
  <tr>
    <td align="center"><sub>控制台 · 数据总览与快捷入口</sub></td>
    <td align="center"><sub>数据看板 · ECharts 趋势与排行</sub></td>
    <td align="center"><sub>说说管理 · 搜索 / 筛选 / 编辑</sub></td>
  </tr>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-users.webp" alt="账户管理" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-personalize.webp" alt="主题外观设置" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-profile.webp" alt="站点资料设置" /></td>
  </tr>
  <tr>
    <td align="center"><sub>账户管理 · 发布权限开关</sub></td>
    <td align="center"><sub>主题外观 · 六套主题切换</sub></td>
    <td align="center"><sub>站点资料 · 头像 / 昵称 / 封面</sub></td>
  </tr>
</table>

**登录入口与系统配置**

<table>
  <tr>
    <td width="33.33%" align="center"><img src="docs/screenshots/login.webp" alt="游客登录弹窗" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-login.webp" alt="管理员登录页" /></td>
    <td width="33.33%" align="center"><img src="docs/screenshots/admin-settings.webp" alt="系统配置" /></td>
  </tr>
  <tr>
    <td align="center"><sub>游客登录 · 密码 / 邮箱验证码</sub></td>
    <td align="center"><sub>管理员登录 · /moment</sub></td>
    <td align="center"><sub>系统配置 · OSS / SMTP / 天气</sub></td>
  </tr>
</table>

## 🏗️ 系统架构

```mermaid
flowchart LR
    U["访客 / 站长<br/>移动端 · 桌面端"] -->|HTTPS| NGINX["Nginx 反向代理"]
    NGINX --> NEXT["Next.js 14 App Router<br/>SSR · API Routes · Middleware"]
    NEXT --> DB[("MySQL 8<br/>Prisma ORM")]
    NEXT --> AUTH["Auth.js v5<br/>JWT · bcrypt · 验证码"]
    NEXT --> OSS["阿里云 OSS + CDN<br/>图片 / 视频存储"]
    NEXT --> SMTP["SMTP 邮件服务<br/>登录验证码 / 改密"]
    NEXT --> EXT["腾讯位置服务 · 心知天气<br/>地理编码 / 天气快照"]
    NEXT --> MAP["Leaflet + OpenStreetMap<br/>旅行地图"]
    ADMIN["/admin 管理后台<br/>发布 · 说说 · 用户 · 主题 · 看板"] --> NEXT
```

一次发布的链路：发布台 → `/api/upload` 校验类型并（视频压缩后）写入阿里云 OSS → 写入 `Post` / `Media` 记录（位置、天气、时间一并入库）→ 首页与地图按需读取并以服务端渲染输出。

## 🧰 技术栈

| 层次 | 技术 |
| --- | --- |
| 框架 | Next.js 14（App Router）、React 18、TypeScript 5 |
| 样式 | Tailwind CSS 3、6 套 CSS 变量主题（`data-theme`） |
| 数据 | Prisma 5、MySQL 8 |
| 认证 | Auth.js v5（JWT + Prisma Adapter）、bcryptjs、邮箱验证码一次性登录 |
| 媒体 | 阿里云 OSS + CDN、ali-oss、ffmpeg-static（视频压缩）、Nodemailer（SMTP） |
| 地图与数据 | Leaflet + OpenStreetMap、腾讯位置服务、心知天气、@vant/area-data、lunar-javascript（农历） |
| 图表 | ECharts + echarts-for-react |
| 部署 | Jenkins 声明式流水线（远程构建发布）、Nginx、systemd |

## 📁 项目结构

```text
moments/
├── app/
│   ├── (public)/                  # 公开路由：说说流 / 说说详情 / 旅行地图
│   ├── (auth)/login/              # 游客登录（底部弹窗）
│   ├── moment/                    # 管理员登录入口（暗色 HUD 页面）
│   ├── publish/                   # 发布台
│   ├── me/                        # 个人中心
│   ├── admin/                     # 管理后台：控制台 / 说说 / 看板 / 账户 / 资料 / 主题 / 系统配置
│   ├── api/                       # posts · like · comment · upload · auth · me · geocode · admin
│   ├── layout.tsx                 # 主题注入（html data-theme）与全局壳
│   └── globals.css                # 全局样式 + 6 套主题变量与纹理
├── components/
│   ├── feed/                      # PostCard · MediaGallery · ImageViewer · VideoPlayer · 日期跳转
│   ├── publish/                   # PublishForm · MediaUploader · MapPicker · TimePicker
│   ├── admin/                     # AdminShell · PostManager · SystemSettingsForm · 主题选择 …
│   ├── auth/                      # LoginModal（密码 / 验证码 / 首次设密）
│   ├── comments/ · charts/ · map/ · me/ · ui/
├── lib/                           # db · auth · otp · mailer · storage(OSS) · runtimeConfig
│                                  # themes · feedDate · geo · geocode · map · places · weather · transcode
├── prisma/schema.prisma           # 数据模型（唯一事实来源）
├── db/                            # 建表 SQL 与数据库设计文档
├── public/avatars/                # 8 个本地默认头像（SVG）
├── scripts/                       # seed-owner · reset-owner-password · test-smtp · gen_favicon · pack_deploy
├── docs/                          # 邮件模板预览 · README 横幅与界面截图
├── middleware.ts                  # 拦截 /admin，未登录跳转
├── Jenkinsfile                    # 远程构建 → 发布流水线
└── next.config.mjs
```

## 🚀 快速开始

### 环境要求

| 依赖 | 版本 |
| --- | --- |
| Node.js | 20+（开发时使用 24） |
| MySQL | 8.0+ |

### 1. 准备数据库

```sql
CREATE DATABASE moments CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. 配置环境变量

在项目根目录创建 `.env`（已被 `.gitignore` 忽略，切勿提交）：

```env
# 数据库
DATABASE_URL="mysql://moments:your_password@127.0.0.1:3306/moments"

# Auth.js（生成方式：node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"）
AUTH_SECRET="replace-with-a-random-32-byte-secret"

# 站点主人（npm run db:seed 使用）
OWNER_EMAIL="owner@example.com"
OWNER_PASSWORD="your-strong-password"
OWNER_NAME="站长昵称"
```

> 阿里云 OSS、SMTP 邮箱、心知天气与腾讯地图等配置既可以写在 `.env` 中，也可以启动后在管理后台「系统配置」里直接填写（数据库中的配置优先且即时生效）。

### 3. 同步表结构

```bash
npm install
npx prisma db push        # 按 prisma/schema.prisma 建表；也可以直接导入 db/moments_schema.sql
```

### 4. 创建站长账号

```bash
npm run db:seed           # 按 .env 中的 OWNER_EMAIL / OWNER_PASSWORD 创建 role=owner 的账号
```

### 5. 启动

```bash
npm run dev               # 开发模式：http://localhost:3000
# 或生产模式
npm run build && npm run start
```

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| 公开站点 | `http://localhost:3000/` | 说说流（访客只读，可登录后点赞 / 评论） |
| 管理员登录 | `http://localhost:3000/moment` | 使用 `OWNER_EMAIL` / `OWNER_PASSWORD` 登录 |
| 管理后台 | `http://localhost:3000/admin` | 发布、管理说说、数据看板、主题与系统配置 |
| 发布台 | `http://localhost:3000/publish` | 发表图文 / 视频说说 |

> 未配置 OSS 时无法上传媒体，后台控制台会给出配置引导；未配置 SMTP 时验证码进入开发模式（直接显示在登录弹窗 / 服务端日志中），可先完整体验流程。

## ⚙️ 配置说明

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | MySQL 连接串，如 `mysql://user:pass@host:3306/moments` |
| `AUTH_SECRET` | Auth.js 加密密钥（生产环境务必使用强随机值） |
| `AUTH_URL` | 可选，站点对外地址（反向代理部署时按需设置） |
| `OWNER_EMAIL` / `OWNER_PASSWORD` / `OWNER_NAME` | `npm run db:seed` 初始化站长账号 |
| `OSS_REGION` / `OSS_BUCKET` / `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET` / `OSS_CDN_HOST` / `OSS_PREFIX` | 阿里云 OSS 媒体存储配置，默认前缀 `moments` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | 邮箱验证码 SMTP 配置（授权码 ≠ 登录密码） |
| `SENIVERSE_KEY` | 心知天气 API Key（发布说说时写入天气快照） |
| `TMAP_WEB_KEY` / `NEXT_PUBLIC_TMAP_KEY` | 腾讯位置服务 WebService Key（无 GPS 坐标时按地名解析坐标） |

> 运行时配置（OSS / SMTP / 天气）读取优先级：**数据库（管理后台保存）→ 环境变量 → 空**（未配置）。

## 🗄️ 数据模型

| 模型 | 说明 |
| --- | --- |
| `User` | 用户：`owner` 站长 / `visitor` 访客，`canPublish` 控制发布权限，支持密码与邮箱验证码两种登录来源 |
| `Post` | 说说：正文、类型（text / image / video）、位置（文本 + 经纬度）、天气快照、可见性、发布时间 |
| `Media` | 媒体：所属说说、类型、URL / 缩略图、宽高、排序 |
| `Comment` | 评论：支持 `parentId` 楼中楼回复，随说说级联删除 |
| `Like` | 点赞：`(postId, userId)` 唯一约束防止重复 |
| `VerificationCode` | 邮箱验证码：一次性使用、5 分钟过期 |
| `SiteProfile` | 站点资料单例：昵称、签名、头像、封面（图片 / 视频）、主题 |
| `SystemConfig` | 系统配置单例：OSS / SMTP / 天气密钥（JSON） |

## 🚢 部署

仓库内置 [Jenkinsfile](Jenkinsfile) 声明式流水线：考虑到 Jenkins 构建机磁盘较小，采用「Jenkins 只打源码包，应用服务器远程构建发布」的策略：

1. **打包源码**：排除 `node_modules`、`.next`、`.git`、`.env` 后压缩上传到应用服务器
2. **远程构建**：执行服务器脚本 `moments-build`（解压 → `npm ci` 缓存 → `prisma generate` → `next build`，支持 `CLEAN_DEPS` 强制重装依赖）
3. **发布**：执行 `moments-release`（rsync 产物到 `/data/moments/app` → 重启 → 健康检查；勾选 `SYNC_DB` 时执行 `prisma db push` 同步表结构）

在 Jenkins 中使用前，请按实际环境修改 `Jenkinsfile` 中的 `DEPLOY_HOST`、`DEPLOY_USER`、凭据 ID（默认 `deploy-ssh-key`）与服务器路径。

手动部署时：

```bash
npm ci
npx prisma generate
npm run build
npm run start          # 默认监听 0.0.0.0:3000
```

反向代理（Nginx）将域名转发到 `127.0.0.1:3000` 即可；应用已开启 `trustHost`，可直接识别反代转发的 Host。

## 🧰 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` / `npm run build` / `npm run start` | 开发 / 构建 / 启动 |
| `npm run db:push` / `npm run db:generate` / `npm run db:studio` | Prisma 同步表结构 / 生成客户端 / 可视化数据 |
| `npm run db:seed` | 初始化或重置站长账号（读取 `OWNER_*`） |
| `node --env-file=.env scripts/reset-owner-password.mjs <邮箱> <新密码>` | 直接重置指定账号密码 |
| `node scripts/test-smtp.mjs` | 使用当前 SMTP 配置发送一封测试邮件 |
| `python scripts/gen_favicon.py` | 重新生成站点图标（icon / apple-icon） |
| `python scripts/pack_deploy.py` | 打离线部署 zip 包 |

## 🔐 安全说明

- `.env` / `.env.local` 已在 `.gitignore` 中，请勿提交任何真实凭据
- 阿里云 OSS 建议使用子账号 RAM 密钥并遵循最小权限原则（仅目标 Bucket 读写）；生产环境建议 Bucket 设为公共读或配置仅允许 `GetObject` 的策略
- 登录与权限在中间件和服务端接口双重校验；发布、上传、后台接口均要求 `owner` 或 `canPublish` 权限
- 验证码一次性消费、`(postId, userId)` 点赞唯一约束、评论与媒体随说说级联清理

---

<p align="center">
  <sub>此刻 · moments —— 记录生活的每一刻。</sub><br/>
  <sub>如果这个项目对你有帮助，欢迎点个 ⭐ Star 支持一下。</sub>
</p>
