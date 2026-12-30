# Lumiwall 壁纸平台（全栈）

> 本文件是后端开发记录，文中出现的 `D:\study\...`、`C:\Users\...` 是原开发机器路径；克隆仓库后请以当前 `backend/` 目录和仓库根目录 `README.md` 为准。

lumiwall 壁纸平台：Vue 3 前端 + Spring Boot 2.7.14 后端 + MySQL 8（库名 `lumiwall`）。
当前版本已完成前后端联调，后端所有接口不再有 TODO 占位；前端已切到真实接口并内置演示数据。

| 部分 | 位置 | 技术栈 |
| --- | --- | --- |
| 后端 | `D:\study\lumiwall-backend` | Java 17、Spring Boot 2.7.14、MyBatis 2.3.1、MySQL 8、JWT、BCrypt、Lombok |
| 前端 | `C:\Users\jiamu\Downloads\shiguang-wallpapers-main\shiguang-wallpapers-main` | Vue 3、Vite 6、Pinia、Vue Router、Element Plus、Axios、ECharts |
| 数据库 | MySQL `localhost:3306` / `lumiwall` | 10 张表：`app_user`、`category`、`tag`、`wallpaper`、`wallpaper_tag`、`favorite`、`download_log`、`share_log`、`report`、`audit_log` |

## 已实现的功能

- 账号：注册、登录（BCrypt + JWT）、当前用户、`401/403` 拦截、个人资料、修改密码、禁用账号拦截。
- 壁纸：公开列表（关键词、分类、颜色、标签、分辨率、排序、AI 模式）、详情、横屏图片上传（JPEG/PNG/WebP，≤20MB，自动读取尺寸）、“我的作品”、被驳回作品修改重提、删除被驳回/已下架作品。
- 互动：收藏/取消收藏（幂等）、下载（返回原图地址并记录日志与计数）、举报（同用户同作品仅一条待处理）。
- 管理后台：看板统计、待审核队列、审核通过/驳回（驳回必须填原因）、审核日志、壁纸下架/恢复/删除、分类与标签 CRUD（被引用时禁止删除）、用户管理（新增、编辑、禁用、重置密码、删除，管理员账号受保护）、举报处理（可同时下架）、举报记录。
- AI 接口：`POST /api/ai/search` 与 `POST /api/ai/tag-wallpaper` 为**本地启发式规则**（不调用外部大模型），用于保证前端 AI 模式可完整演示。
- 静态资源：上传文件默认保存在启动目录下的 `uploads/`（可用环境变量 `LUMIWALL_UPLOAD_DIR` 覆盖），通过 `/api/uploads/<文件名>` 访问；`/api` 前缀、统一响应 `{ code, message, data }` 与前端 `docs/API.md` 对齐。

## 目录

```text
src/main/java/com/lumiwall/backend/
  controller/   AuthController, UserController, UserCenterController, WallpaperController,
                AiController, AdminController, AdminCategoryController, AdminTagController
  service/      UserService, CategoryService, TagService, StudioService
  service/impl/ UserServiceImpl, CategoryServiceImpl, TagServiceImpl, StudioServiceImpl
  mapper/       UserMapper, CategoryMapper, TagMapper, PlatformMapper(注解 SQL)
  entity/ dto/  User, Category, Tag, Wallpaper, Report, AuditLog, 请求/响应对象
  common/       Result, BusinessException, GlobalExceptionHandler, AuthInterceptor,
                UserContext, LoginRequired, AdminRequired, MultipartJson
  config/       PasswordConfig, WebMvcConfig (CORS + 静态资源)
  util/         JwtUtil
src/main/resources/
  application.yml
  mapper/       UserMapper.xml, CategoryMapper.xml, TagMapper.xml
scripts/
  api-smoke.mjs              140 项接口冒烟测试
  seed-demo.mjs              演示数据脚本（幂等）
  prepare-demo-assets.ps1    从本机 Wallpaper Engine 工坊预览图裁出 16:9 演示图（仅本地练习用）
  convert-local-we.ps1       扫描本机 Wallpaper Engine 工坊，只把预览图裁成 16:9（可选导入用）
  import-local-we.mjs        把组员本机的一小部分 Wallpaper Engine 工坊预览图导入本地演示画廊
  demo-assets/               生成的演示图片
```

## 启动（当前机器已就绪）

### 1. 数据库

确认本机 MySQL 8 已启动，数据库 `lumiwall` 与 10 张表存在（当前机器上已经建好，无需重跑建表脚本）。
本机连接配置见 `src/main/resources/application.yml`（`localhost:3306/lumiwall`，本地练习账号 `root/root`）。

> ⚠️ `D:\AIwork\deepseek\shiguang_schema.sql` 是早期旧方案（库名 `shiguang`、会 DROP 表），**不要执行**。当前使用的是手动建好的 `lumiwall`。

### 2. 后端

IDEA 中打开 `D:\study\lumiwall-backend`，JDK 选 17，运行 `com.lumiwall.backend.LumiwallBackendApplication`；或命令行：

```powershell
cd D:\study\lumiwall-backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
& "D:\software\apache-maven-3.9.16\bin\mvn.cmd" -DskipTests package
& "C:\Program Files\Java\jdk-17\bin\java.exe" -jar target\lumiwall-backend-0.0.1-SNAPSHOT.jar
```

- 服务地址：`http://127.0.0.1:8080/api`（端口 8080，context-path `/api`）。
- 当前会话中已有一个后端实例在运行（可先用浏览器/前端验证）。

可选环境变量（换电脑/不同 MySQL 密码时不用改代码）：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `LUMIWALL_DB_URL` | `jdbc:mysql://localhost:3306/lumiwall?...` | 数据库连接地址 |
| `LUMIWALL_DB_USERNAME` | `root` | MySQL 用户名 |
| `LUMIWALL_DB_PASSWORD` | `root` | MySQL 密码 |
| `LUMIWALL_UPLOAD_DIR` | `./uploads` | 上传图片目录（相对启动目录） |
| `LUMIWALL_PORT` | `8080` | 后端端口 |
| `LUMIWALL_JWT_SECRET` | 本地练习密钥 | 正式部署请更换 |

`seed-demo.mjs` 还会读取 `LUMIWALL_API`、`LUMIWALL_MYSQL`（mysql.exe 路径）、`LUMIWALL_DB_HOST/PORT/USERNAME/PASSWORD/NAME`。

### 3. 前端

```powershell
cd C:\Users\jiamu\Downloads\shiguang-wallpapers-main\shiguang-wallpapers-main
& "C:\Program Files\nodejs\npm.cmd" run dev
```

- 打开 `http://127.0.0.1:5173`。
- `.env` 已改为 `VITE_USE_MOCK=false`；`vite.config.js` 已配置 `/api` → `http://127.0.0.1:8080` 代理；`src/api/request.js` 已处理 401 清理登录态与跳转。
- 修改 `.env`/Vite 配置后需要重启 dev server。当前前端 dev server 已停止；需要看页面时按上面的 `npm.cmd run dev` 启动即可。
- 打包：`& "C:\Program Files\nodejs\npm.cmd" run build`（输出到前端 `dist/`；大 chunk 警告不影响运行）。
- 如果 PowerShell 报“禁止运行脚本”，就用 `npm.cmd` 或直接调用 `node node_modules/vite/bin/vite.js`。

### 4. 演示账号（本地练习用，密码均为 `123456`）

| 账号 | 昵称 | 角色 | 说明 |
| --- | --- | --- | --- |
| `admin` | 平台管理员 | admin | 后台管理、审核、举报处理、用户管理；**不能投稿** |
| `creator` | lumiwall 创作者 | user | 投稿、管理作品；全部 23 个演示作品的作者 |
| `starlight` | 星野画廊 | user | 普通演示用户（用于收藏/下载/举报） |
| `nightowl` | 夜航星 | user | 普通演示用户 |
| `mintgreen` | 青柠汽水 | user | 普通演示用户 |

登录页在真实模式下也显示 `creator` / `admin` 一键填充按钮。

### 5. 演示数据（已注入，可重复运行）

```powershell
cd D:\study\lumiwall-backend
& "C:\Program Files\nodejs\node.exe" scripts\seed-demo.mjs
```

- 前提：后端 8080 正在运行，MySQL 可访问。
- 当前已注入：**19 张已通过 + 2 张待审核 + 1 张已驳回 + 1 张已下架 = 23 张壁纸**，8 个分类、30 个标签、5 个账号；60 条收藏、37 条下载记录、2 条待处理举报、1 条已处理（忽略）举报。
- 脚本是幂等的：重跑只会删除并重建标题属于演示集的作品（连带清理旧上传图、互动与审核记录），不影响其他真实数据。
- 演示图片来源：本机 `D:\steam\steamapps\workshop\content\431960` 的 Wallpaper Engine 工坊 `preview.jpg`，由 `prepare-demo-assets.ps1` 居中裁剪为 16:9 并放大到 1920/2560/3840 宽度（脚本在缺图时会自动调用）。**仅用于本地课程练习演示，请勿分发或商用，原作品版权归原作者所有。**
- 图片均为本地生成的低体积演示图（约 0.1–0.6MB/张）；真实上传仍按后端校验（横屏、≤20MB、JPEG/PNG/WebP）执行。

### 6. 可选：从组员本机 Wallpaper Engine 导入一点预览图（本地演示）

如果运行这套项目的人电脑上也装了 Wallpaper Engine，可以让脚本自动从他本机的创意工坊壁纸里挑几张预览图，传进**他自己的本地画廊**（只影响他本机的数据库和 `D:/study/lumiwall-uploads`，不联网、不改 Wallpaper Engine 原文件、不复制壁纸本体）：

```powershell
cd D:\study\lumiwall-backend
& "C:\Program Files\nodejs\node.exe" scripts\import-local-we.mjs --limit 6
```

- 前提：后端 8080 已启动，并且已经运行过 `node scripts\seed-demo.mjs`（需要演示账号 `admin` / `creator` 和分类）。
- 自动查找 Steam 注册表、`libraryfolders.vdf` 和常见 Steam 库目录下的 `steamapps\workshop\content\431960`；找不到会自动跳过，不影响原有演示数据。
- 只读取每张工坊壁纸的 `preview.jpg`（或 `preview.png` / `preview.gif`），居中裁成 16:9 后缩放到 `1920x1080` 的 JPEG；默认取最近更新的 6 张，`--limit` 可设 1–20。
- 默认导入到“动漫”分类，标签为“本地导入、WE工坊”；以 `creator` 账号提交、`admin` 自动审核通过。标题与已有作品重复时会自动加 ` #工坊ID后6位` 后缀；同一工坊图片重复运行不会反复堆叠。
- 常用选项：

```powershell
# 只扫描裁剪并列出结果，不上传（适合先看会导入哪些）
& "C:\Program Files\nodejs\node.exe" scripts\import-local-we.mjs --dry-run --limit 6

# 手动指定 Wallpaper Engine 工坊目录 / 分类 / 标签
& "C:\Program Files\nodejs\node.exe" scripts\import-local-we.mjs --dir "D:\Steam\steamapps\workshop\content\431960" --limit 4 --category "动漫" --tags "本地导入,WE工坊"
```

- 帮助：`node scripts\import-local-we.mjs --help`；接口地址可用环境变量 `LUMIWALL_API` 覆盖（默认 `http://127.0.0.1:8080/api`）。
- 本机已验证：自动查出 `D:\steam\steamapps\workshop\content\431960` 的 198 张候选预览图；`--dry-run` 只裁剪不上传；`--limit 2` 上传后以 `creator` 提交、`admin` 审核通过并在公开画廊可见（19 → 21）；重复运行同一工坊图片会自动跳过；测试导入项已删除，画廊恢复 19 张已通过作品、30 个标签，`api-smoke.mjs` 140 项全部通过。
- 该脚本面向 Windows + Steam 版 Wallpaper Engine；其它环境找不到工坊目录时会直接跳过导入，不影响项目启动和已有演示数据。
- 免责声明：导入的只是预览图，用于本地课程演示；壁纸版权归原作者所有，请勿分发、商用或当作自己的原创作品。

## 测试与验证

```powershell
# 后端单元测试（Spring Boot 上下文加载）
cd D:\study\lumiwall-backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
& "D:\software\apache-maven-3.9.16\bin\mvn.cmd" test

# 接口冒烟（需后端运行中；会自行清理测试临时数据，不影响演示数据）
& "C:\Program Files\nodejs\node.exe" scripts\api-smoke.mjs
```

最近一次结果：`mvn test` 通过（1 test, 0 failures）；`api-smoke.mjs` **ALL 140 CHECKS PASSED**（含演示数据存在时复跑）；`seed-demo.mjs` 重跑通过，图片 URL 全部可访问。

## 已知限制（课程演示版）

- AI 是本地启发式解析（颜色词、分类别名、4K/2K 分辨率词、标签关键词），不是真实大模型；按需求未接入外部 AI。
- 前端未做“分享”功能（需求阶段已确认可后置）；`share_log` 表已保留。
- 没有接入对象存储/图片压缩，只保存一份原图（`cover` 与 `original` 当前指向同一地址）；演示图是放大后的预览图，非真正 4K 原画。
- JWT 密钥、数据库密码和演示账号均为本地练习配置，正式部署前必须改为环境变量并更换密码。
- 前端项目仍在下载目录 `C:\Users\jiamu\Downloads\shiguang-wallpapers-main\shiguang-wallpapers-main`，后端在 `D:\study\lumiwall-backend`；如需统一到 `D:\study` 可整体移动前端目录后重新安装依赖。

更多学习记录与可选练习见 [LEARNING_TASKS.md](LEARNING_TASKS.md)。
