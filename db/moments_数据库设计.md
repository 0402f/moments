# 个人说说发布平台 · 数据库设计方案

> 数据库：MySQL 8.0+ ｜ 引擎：InnoDB ｜ 字符集：utf8mb4
> 对应 SQL 文件：`moments_schema.sql`（可直接执行建库建表）

## 一、整体设计思路

- **5 张核心表** + **1 个统计视图**，覆盖你说的全部需求：文字/图片/视频/实况发布、位置、点赞、评论、数据统计。
- **媒体与业务解耦**：`post` 只存「类型 + 文本 + 坐标」，具体文件（图片/视频）全部在 `media` 表存 URL，文件本体在阿里云 OSS，数据库不存二进制。
- **权限靠 `role` 字段**：`user.role = 'owner' | 'visitor'`，发布/看板接口服务端校验，库层面用外键保证数据一致。
- **主键用 BIGINT 自增**：MySQL 最自然、最高效；若你后面改用 Prisma，可改成 `String @id @default(cuid())`，业务不受影响。
- **软删除/隐藏**：`post.visible` 预留草稿与隐藏能力，不物理删。

## 二、表结构总览

| 表名 | 作用 | 关键关系 |
|---|---|---|
| `user` | 用户/账号/角色 | 1 对 N → post / comment / like |
| `post` | 说说主体 | N 对 1 ← user；1 对 N → media / comment / like |
| `media` | 媒体资源(URL+元数据) | N 对 1 ← post（group_id 配对实况图） |
| `comment` | 评论(支持楼中楼) | N 对 1 ← post / user；自引用 parent_id |
| `like` | 点赞 | N 对 1 ← post / user；联合唯一防重复赞 |

## 三、逐表字段说明

### 1. user（用户表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK | 自增主键 |
| email | VARCHAR(191) | 账号密码登录邮箱，唯一 |
| password_hash | VARCHAR(255) | 密码哈希；QQ 登录为 NULL |
| name / avatar | VARCHAR | 昵称、头像(OSS URL) |
| role | ENUM | **owner / visitor**，权限核心 |
| provider / provider_id | VARCHAR | 登录来源与第三方唯一标识（QQ 接入用） |
| created_at / updated_at | DATETIME(3) | 时间戳(毫秒) |

> 唯一键 `(provider, provider_id)` 保证同一 QQ 账号只对应一个用户；`email` 唯一保证账号密码不重复。

### 2. post（说说表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK |  |
| author_id | BIGINT FK | 作者（必为 owner） |
| content | TEXT | 文字内容 |
| type | ENUM | **text / image / video / live** |
| location | VARCHAR(255) | 逆地理编码文本，如「杭州·西湖」 |
| lat / lng | DECIMAL(10,7) | 经纬度（旅行地图打点用，约 1cm 精度） |
| visible | TINYINT | 是否公开(预留隐藏/草稿) |
| created_at | DATETIME(3) | 发布时间 |

> 索引：`(author_id, created_at)` 个人时间线；`(created_at)` 全局流；`(lat,lng)` 地理查询（后续可升级为 `SPATIAL POINT` 类型做距离圈选）。

### 3. media（媒体资源表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK |  |
| post_id | BIGINT FK | 所属说说 |
| type | ENUM | **image / video / live_cover / live_video** |
| url / thumb_url | VARCHAR(1024) | 原文件 / 缩略图 URL（OSS+CDN） |
| width / height / duration | INT | 尺寸与时长（视频/实况） |
| group_id | BIGINT | 把一条 live 的封面+短片配成一对 |
| sort_order | INT | 九宫格排序 |

> 设计取舍：媒体独立成表（而非 JSON 字段），方便按 `post_id` 查询、做 CDN 刷新、统计媒体数；实况图用 `group_id` 把「封面图 + 短片」绑一起。

### 4. comment（评论表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK |  |
| post_id / user_id | BIGINT FK | 所属说说 / 评论者 |
| parent_id | BIGINT FK(自引用) | 为 NULL 是一级评论，否则是楼中楼回复 |
| content | VARCHAR(2000) | 评论内容 |

> 级联删除：`post` 删 → 评论全删；`user` 删 → 其评论全删；`parent` 删 → 子回复全删。

### 5. like（点赞表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | BIGINT PK |  |
| post_id / user_id | BIGINT FK |  |
| created_at | DATETIME(3) |  |

> **联合唯一键 `(post_id, user_id)`** 从库层面杜绝同一用户重复点赞；前端「再点一次」即取消（删除该行）。

## 四、统计视图 v_post_stats
实时聚合每条说说的 `like_count` / `comment_count`，Owner 看板直接 `SELECT * FROM v_post_stats` 即可，不必每次手写 GROUP BY。

## 五、与之前方案的对应关系
- 框架 Next.js + Prisma 时：`provider='mysql'`，ENUM 字段在 Prisma 里写成 `String` + 代码校验（Prisma 原生不支持 MySQL enum 默认值，但原生 SQL 里用 ENUM 完全没问题）。
- 媒体：`media.url` 指向阿里云 OSS/CDN；实况图 = `live_cover` + `live_video` 两条记录共用 `group_id`。
- 地图：先存 `lat/lng` + `location` 文本，旅行地图直接 `WHERE lat IS NOT NULL` 取点绘制。

## 六、可选增强（按需再加）
- 加 `tag` 表做说说分类/话题；
- `post` 加 `SPATIAL` 索引做「附近说说」；
- 加 `view_log` 表记录浏览（配合 Umami 做 PV/UV 明细）；
- 大流量时对 `post`/`comment` 按时间分区。
