# 拾光壁纸（Shiguang Wallpaper）

**AI 原创桌面壁纸共创平台** — 深色沉浸式“桌面画廊 / 数字艺术馆”风格 PC Web 前端项目。

本仓库仅包含 **Vue 3 前端工程**（JavaScript），默认启用本地 Mock 数据引擎并通过 `localStorage` 持久化全部交互修改，开箱即可完整演示。后端（Spring Boot + MyBatis + MySQL）接口已在 `src/api/` 中集中封装，并在 [docs/API.md](./docs/API.md) 中列出完整契约。

---

## 一、快速启动

要求：Node.js 18+（已验证兼容 Node 24）

```bash
npm install
npm run dev
```

默认访问地址：`http://localhost:5173`

构建生产包：

```bash
npm run build
npm run preview
```

---

## 二、演示账号（登录页支持一键填充）

| 角色 | 用户名 | 密码 | 说明 |
| :--- | :--- | :--- | :--- |
| 管理员 | `admin` | `123456` | 可进入 `/admin` 管理后台，受保护不可禁用/降级/删除 |
| 普通用户 / 创作者 | `creator` | `123456` | 预置多张壁纸（含待审核、已通过、已驳回、已下架）、收藏与下载记录 |
| 禁用账号演示 | `shenmo` | `123456` | 用于演示禁用账号无法登录的拦截提示 |

> **权限说明**：按业务规则，只有普通用户（`role === 'user'`）角色可以上传壁纸；游客仅可浏览已审核通过的壁纸；未登录访问 `/user/**` 会自动跳转登录页并携带 `redirect`；非管理员访问 `/admin/**` 会跳转至 `/403` 无权限页。

---

## 三、技术栈与目录结构

- **Vue 3** + **Vite 6** + **JavaScript**
- **Vue Router 4** + **Pinia 3**
- **Element Plus** + **@element-plus/icons-vue**
- **Axios** + **ECharts 5**
- 纯 CSS 变量深色画廊体系（主背景 `#0B1020`，暖金 `#F6C76A`，青绿 `#58E0C2`），无外链字体/CDN 依赖

```text
src/
├── assets/          # 品牌 Logo 等静态资源
├── components/      # 公共组件（WallpaperCard、WallpaperForm、SafeImage、EmptyState 等）
├── layouts/         # 用户端顶部导航、个人中心侧边栏、管理后台可折叠侧边栏
├── views/
│   ├── user/        # 首页、广场、详情、登录、注册、个人中心 5 页
│   ├── admin/       # 数据看板、审核中心、壁纸管理、分类标签、用户管理、举报处理
│   └── ForbiddenView.vue
├── router/          # 路由与角色守卫
├── stores/          # Pinia 状态模块（user、wallpaper、interaction、admin）
├── api/             # 集中封装的接口层（request/auth/wallpaper/user/admin/ai/report）
├── mock/            # 24 张本地原创 SVG 矢量壁纸、种子数据与持久化 Mock API 引擎
├── styles/          # CSS 变量、Element Plus 暗色画廊覆盖、全局工具类
└── utils/           # localStorage、格式化、图片元数据读取与下载工具
```

---

## 四、已实现页面清单

### 用户端公共页面
- `/` 首页 · 壁纸发现（Hero 大搜索框、分类快捷入口、热门壁纸、Top 6 下载榜、AI 个性化推荐）
- `/wallpapers` 壁纸广场（普通/AI 自然语言双模式搜索、AI 意图解析标签、分类/主色/标签/分辨率/排序筛选、与路由 query 同步、分页）
- `/wallpapers/:id` 壁纸详情（大图点击放大预览、色板点击复制、下载原图记录历史、收藏同步、举报弹窗、相似推荐）
- `/login` 与 `/register`（分栏暗色画廊登录注册页、表单校验、演示账号快捷填充）

### 个人中心（需登录）
- `/user/profile` 个人资料（头像色与标识字定制、编辑资料、修改密码）
- `/user/upload` 创作者上传（拖拽上传、格式/20MB 校验、横屏/竖屏自动检测、AI 智能识别与一键填充）
- `/user/works` 我的作品（状态 Tab 与数量、驳回原因展示、编辑后重新提交、删除）
- `/user/favorites` 我的收藏（卡片网格、收藏时间、取消收藏）
- `/user/downloads` 我的下载（时间倒序表格、分页、再次下载）

### 管理后台（需管理员）
- `/admin/dashboard` 数据看板（6 项统计 KPI、3 个自适应 ECharts 图表、待审核快捷列表、热门标签云）
- `/admin/reviews` 审核中心（状态筛选、批量通过、Drawer 详情、AI 风险提示、快捷驳回原因、审核日志）
- `/admin/wallpapers` 壁纸管理（筛选、分页、下架/重新上架/删除）
- `/admin/categories` 分类与标签管理（分类增删改与关联拦截保护、标签增删改与使用计数）
- `/admin/users` 用户管理（筛选、分页、新增/编辑、启停、重置密码、admin 保护）
- `/admin/reports` 举报处理（筛选、忽略/下架涉事壁纸联动状态、备注记录）

---

## 五、Mock 范围与重置演示数据

- 内置 **24 张完全不同的 16:9 本地矢量艺术壁纸**（16 `approved`、4 `pending`、2 `rejected`、2 `offline`），无任何外部图床破图风险。
- 内置 **8 个分类**、**17 个标签**、**4 个用户**、预置收藏/下载/审核日志/举报记录。
- 所有写操作保存在浏览器 `localStorage`（键名 `shiguang_wallpaper_mock_db_v1`），刷新页面数据不丢失。
- **重置演示数据入口**：
  - 前台页面底部右侧「重置演示数据」按钮
  - 登录后右上角头像下拉菜单「重置演示数据」
  - 管理后台顶部右侧「重置数据」按钮

---

## 六、切换真实后端（Spring Boot + MyBatis + MySQL）

1. 打开根目录 `.env`，将 `VITE_USE_MOCK` 改为 `false`：

```env
VITE_USE_MOCK=false
VITE_API_BASE_URL=/api
```

2. 按需修改 `vite.config.js` 中 `server.proxy['/api'].target` 为后端实际地址（默认 `http://localhost:8080`）。
3. 后端接口请遵循统一响应结构 `{ "code": 200, "message": "ok", "data": ... }`，详见 [docs/API.md](./docs/API.md)。
4. 前端所有请求拦截、Token 注入与错误提示均集中在 `src/api/request.js`，如需调整字段名或鉴权头，仅修改这一处即可。
