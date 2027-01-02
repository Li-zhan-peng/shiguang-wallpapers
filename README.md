# lumiwall · 桌面艺术画廊

全栈壁纸分享与投稿审核平台：**Vue 3 前端 + Spring Boot 3.2.5 后端（MyBatis + PageHelper 4.1.1 + Knife4j 4.4.0） + MySQL 8**。  
仓库名沿用 `shiguang-wallpapers`，界面与项目品牌已统一为 **lumiwall**。接口文档地址：`http://127.0.0.1:8080/api/doc.html`。

![lumiwall 首页](screenshots/brand_home.png)

## 功能

- **画廊前台**：首页精选推荐、分类探索、热门壁纸、热门下载榜；壁纸广场支持关键词、分类、主色、标签、分辨率、排序和 AI 模式筛选；详情页支持大图预览、收藏、下载、举报与相似推荐。
- **账号体系**：注册、登录（BCrypt + JWT）、个人资料、修改密码、禁用账号拦截、`401/403` 统一处理。
- **创作者中心**：上传横屏壁纸（JPEG / PNG / WebP，≤20MB）、AI 识别建议（本地启发式规则）、我的作品、被驳回作品修改重提、我的收藏、我的下载。
- **管理后台**：数据看板与图表、审核中心（通过 / 驳回 / 审核记录）、壁纸上下架与删除、分类与标签维护、用户管理、举报处理。
- **互动数据**：收藏、下载计数与日志、举报记录、审核日志；数据库共 10 张表，含外键约束。
- **演示数据**：23 张壁纸（19 已通过 + 2 待审核 + 1 已驳回 + 1 已下架）、5 个账号、8 个分类、30 个标签，由脚本一键重建。

> AI 搜索与识图是本地启发式规则（颜色、标签、分辨率、文件名等），不会调用外部大模型。

## 目录

```text
.
├─ src/                         前端源码（Vue 3 + Vite，仓库根目录即前端工程）
├─ scripts/                     前端工具脚本与生产静态服务器 serve-dist.mjs
├─ docs/API.md                  前后端接口约定
├─ backend/                     Spring Boot 后端源码、演示脚本与 sql/
│  ├─ scripts/seed-demo.mjs     演示数据脚本（幂等）
│  ├─ scripts/import-local-we.mjs  可选：导入本机 Wallpaper Engine 预览图
│  └─ src/main/...              Controller / Service / Mapper / Entity 等
├─ database/lumiwall_schema.sql 建库建表脚本（lumiwall 库与 10 张空表）
└─ screenshots/brand_home.png   新版首页截图
```

## 环境要求

- JDK 17
- Maven 3.9+（或使用 backend 下的 `mvnw.cmd`）
- MySQL 8（已启动）
- Node.js 18+（推荐 20/22，已用 Node 24 验证）

## 从源码启动

下面命令以 Windows PowerShell 为例，假设当前目录是仓库根目录。

### 1. 导入数据库

用 Navicat 运行 `database/lumiwall_schema.sql`，或命令行导入：

```powershell
# mysql.exe 不在 PATH 时改成实际路径
& "C:\Program Files\mysql-8.0.31-winx64\bin\mysql.exe" -uroot -p --default-character-set=utf8mb4 -e "source database/lumiwall_schema.sql"
```

脚本会创建数据库 `lumiwall` 与 10 张空表（`app_user`、`category`、`tag`、`wallpaper`、`wallpaper_tag`、`favorite`、`download_log`、`share_log`、`report`、`audit_log`）。

### 2. 构建并启动后端

```powershell
cd backend
mvn -DskipTests package
java -jar target\lumiwall-backend-0.0.1-SNAPSHOT.jar
```

看到 `Started LumiwallBackendApplication` 即成功，后端地址 `http://127.0.0.1:8080/api`。  
默认连接 `localhost:3306/lumiwall`，用户名 / 密码 `root / root`，上传文件保存在启动目录的 `uploads/`。

需要改连接信息时，在**运行后端和 seed 脚本的同一个终端**里先设置环境变量：

```powershell
$env:LUMIWALL_DB_USERNAME = "root"
$env:LUMIWALL_DB_PASSWORD = "你的MySQL密码"
# 端口或库名不同时再设置：
# $env:LUMIWALL_DB_URL = "jdbc:mysql://localhost:3306/lumiwall?useUnicode=true&characterEncoding=utf8&serverTimezone=Asia/Shanghai&useSSL=false&allowPublicKeyRetrieval=true"
# $env:LUMIWALL_PORT = "8081"
```

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `LUMIWALL_PORT` | `8080` | 后端端口 |
| `LUMIWALL_DB_URL` | `jdbc:mysql://localhost:3306/lumiwall?...` | JDBC 连接串 |
| `LUMIWALL_DB_USERNAME` | `root` | MySQL 用户名 |
| `LUMIWALL_DB_PASSWORD` | `root` | MySQL 密码 |
| `LUMIWALL_UPLOAD_DIR` | `./uploads` | 上传图片保存目录 |
| `LUMIWALL_JWT_SECRET` | 本地练习密钥 | 正式部署请修改 |

### 3. 注入演示数据

保持后端运行，新开终端：

```powershell
cd backend
node scripts\seed-demo.mjs
```

看到 `DEMO DATA READY` 即成功。脚本会创建 5 个账号、8 个分类、30 个标签、23 张壁纸及收藏 / 下载 / 举报 / 审核记录；可重复运行，重跑只会重建演示作品，不影响自己另外上传的内容。

`seed-demo.mjs` 还可读取 `LUMIWALL_API`、`LUMIWALL_DB_NAME`、`LUMIWALL_DB_USERNAME`、`LUMIWALL_DB_PASSWORD`、`LUMIWALL_MYSQL`（`mysql.exe` 路径）等环境变量。

### 4. 启动前端

**开发模式**（需要先 `npm install`）：

```powershell
cd ..            # 回到仓库根目录
npm install
npm run dev      # http://127.0.0.1:5173 ，/api 代理到 8080
```

**构建后免依赖启动**（推荐直接看效果时使用）：

```powershell
npm install
npm run build
node scripts\serve-dist.mjs   # http://127.0.0.1:4173 ，/api 代理到 8080
```

`serve-dist.mjs` 是零依赖静态服务器，支持 SPA 路由回退；可用 `node scripts\serve-dist.mjs 4174` 换端口，或用环境变量 `LUMIWALL_BACKEND` 指向其他后端地址。

## 演示账号

密码均为 `123456`，登录页可一键填充 `creator` / `admin`。

| 账号 | 昵称 | 角色 / 用途 |
| --- | --- | --- |
| `admin` | 平台管理员 | 进入管理后台：看板、审核、壁纸、分类标签、用户、举报 |
| `creator` | lumiwall 创作者 | 投稿、管理作品、查看审核反馈 |
| `starlight` | 星野画廊 | 普通用户：收藏、下载、举报 |
| `nightowl` | 夜航星 | 普通用户 |
| `mintgreen` | 青柠汽水 | 普通用户 |

## 可选：导入本机 Wallpaper Engine 预览图

后端运行且演示数据注入后：

```powershell
cd backend
node scripts\import-local-we.mjs --dry-run --limit 6   # 先看会导入什么
node scripts\import-local-we.mjs --limit 6             # 实际上传（幂等去重）
```

脚本自动查找本机 Steam 工坊目录 `steamapps\workshop\content\431960`，只读取每张壁纸的 `preview.jpg/png/gif` 预览图，裁成 16:9 并缩放到 1920×1080 上传到本机画廊（默认分类“动漫”，标签“本地导入、WE工坊”），不读取 / 不复制壁纸本体，也不修改原文件；找不到 Wallpaper Engine 会自动跳过。可用 `--dir "D:\Steam\steamapps\workshop\content\431960"` 手动指定目录。

> 演示图片来自 Wallpaper Engine 创意工坊预览图裁剪/放大，仅用于本地课程练习演示；版权归原作者所有，请勿分发、商用或作为原创作品发布。

## 接口与更多文档

- 前端接口约定：[docs/API.md](docs/API.md)
- 后端目录、功能与脚本说明：[backend/README.md](backend/README.md)
- 学习 / 练习任务清单：[backend/LEARNING_TASKS.md](backend/LEARNING_TASKS.md)

统一响应格式为 `{ code, message, data }`；除登录 / 注册 / 公开列表等接口外，请求需要 `Authorization: Bearer <token>`。

## 作者

- **lomorin** — 前端 UI 重构、后端接口联调与全栈整合
