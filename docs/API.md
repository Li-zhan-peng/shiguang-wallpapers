# 拾光壁纸 API 接口契约文档

本文档列出前端 `src/api/` 期望的后端接口规范，供 Spring Boot + MyBatis + MySQL 后端对接使用。

## 通用约定

- **Base URL**：默认 `/api`（由 `.env` 中 `VITE_API_BASE_URL` 配置）
- **鉴权方式**：请求头 `Authorization: Bearer <token>`
- **统一响应体**：

```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

- `code === 200` 视为成功，前端 `src/api/request.js` 直接返回 `data` 字段；非 `200` 自动弹出 `message` 错误提示并 reject Promise。
- 分页响应约定：`{ items: [], total: 0, page: 1, pageSize: 12 }`。

---

## 一、认证与个人资料（`src/api/auth.js`）

| 方法 | 路径 | 说明 | 请求体 / 参数 | 响应 `data` |
| :--- | :--- | :--- | :--- | :--- |
| POST | `/auth/login` | 登录 | `{ username, password }` | `{ token, user }` |
| POST | `/auth/register` | 注册（默认普通用户） | `{ username, nickname, email, password }` | `{ token, user }` |
| GET | `/auth/me` | 获取当前登录用户信息 | — | `User` |
| PUT | `/user/profile` | 更新个人资料 | `{ nickname, email, bio, avatarColor, avatarText }` | `User` |
| PUT | `/user/password` | 修改密码 | `{ oldPassword, newPassword }` | `{ updated: true }` |

---

## 二、公共壁纸与元数据（`src/api/wallpaper.js`）

| 方法 | 路径 | 说明 | 请求参数 / Body | 响应 `data` |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/categories` | 分类列表（含壁纸计数） | — | `Category[]` |
| GET | `/tags` | 标签列表（含使用次数） | — | `Tag[]` |
| GET | `/wallpapers` | 已通过壁纸列表（筛选/排序/分页） | `q, categoryId, color, tags, resolution, sort(latest/downloads/favorites), aiMode, page, pageSize` | `{ items, total, page, pageSize, aiParsed? }` |
| GET | `/wallpapers/recommendations` | AI 相似推荐 | `limit`（默认 4） | `{ items, personalized }` |
| GET | `/wallpapers/:id` | 壁纸详情与相似推荐 | — | `{ wallpaper, similar: [] }` |
| POST | `/wallpapers` | 上传壁纸（状态置 `pending`，仅普通用户） | `{ title, description, categoryId, tags[], cover, original, width, height, fileSize, fileFormat, colors[], aiSuggestion? }` | `Wallpaper` |
| PUT | `/wallpapers/:id` | 修改壁纸/被驳回后重新提交 | 同上（支持 `resubmit: true`） | `Wallpaper` |
| DELETE | `/wallpapers/:id` | 删除壁纸 | — | `{ deleted: true }` |
| POST | `/wallpapers/:id/favorite` | 收藏壁纸 | — | `{ isFavorited: true, favoriteCount }` |
| DELETE | `/wallpapers/:id/favorite` | 取消收藏 | — | `{ isFavorited: false, favoriteCount }` |
| POST | `/wallpapers/:id/download` | 记录一次下载并返回原图信息 | — | `{ downloadCount, wallpaper }` |
| POST | `/wallpapers/:id/report` | 提交举报 | `{ reason, detail }` | `Report` |

### `Wallpaper` 核心字段

```json
{
  "id": 101,
  "title": "星河雪岭 · 静谧月夜",
  "description": "深蓝夜空下银河斜掠雪峰...",
  "cover": "https://.../cover.webp",
  "original": "https://.../original.png",
  "width": 3840,
  "height": 2160,
  "resolution": "3840×2160",
  "colors": ["#0B1A33", "#2563EB", "#F6C76A"],
  "categoryId": 1,
  "categoryName": "自然风光",
  "tags": ["星空", "蓝色", "4K", "夜景", "治愈"],
  "authorId": 2,
  "authorName": "星野造物",
  "authorAvatar": "#58E0C2",
  "fileSize": 6420480,
  "fileFormat": "PNG",
  "status": "approved",
  "rejectReason": "",
  "auditRemark": "构图通透，画质锐利。",
  "auditTime": "2026-12-08T08:10:00.000Z",
  "auditorName": "拾光策展人",
  "downloadCount": 1286,
  "favoriteCount": 412,
  "isFavorited": false,
  "createdAt": "2026-12-07T02:20:00.000Z",
  "aiSuggestion": {
    "title": "星河雪岭 · 静谧月夜",
    "tags": ["星空", "蓝色", "夜景", "4K"],
    "riskLevel": "low",
    "summary": "高对比深蓝雪山夜景，无文字水印，无版权风险特征。"
  }
}
```

---

## 三、个人中心（`src/api/user.js`）

| 方法 | 路径 | 说明 | 请求参数 | 响应 `data` |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/user/works` | 我的作品 | `status(all/pending/approved/rejected/offline)` | `{ items, counts }` |
| GET | `/user/favorites` | 我的收藏 | — | `{ items, total }` |
| GET | `/user/downloads` | 我的下载历史 | `page, pageSize` | `{ items: [{ recordId, downloadedAt, wallpaper }], total, page, pageSize }` |

---

## 四、AI 智能接口（`src/api/ai.js`）

> 所有 AI 大模型调用均由**后端代理**，前端不持有任何 API Key。

| 方法 | 路径 | 说明 | 请求体 | 响应 `data` |
| :--- | :--- | :--- | :--- | :--- |
| POST | `/ai/tag-wallpaper` | 图片智能识别与推荐标注 | `{ fileName, width, height, imageBase64? }` | `{ title, categoryId, categoryName, tags[], colors[], description, riskLevel, summary }` |
| POST | `/ai/search` | 自然语言语义搜索 | `{ query }` | `{ items, total, page, pageSize, aiParsed: { raw, keywords[], colors[], categories[], minResolution } }` |

---

## 五、管理后台（`src/api/admin.js` & `src/api/report.js`）

所有 `/admin/**` 接口需校验当前用户为管理员角色（`role === 'admin'`）。

### 看板与审核

| 方法 | 路径 | 说明 | 请求参数 / Body | 响应 `data` |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/admin/dashboard` | 看板统计、趋势、分类分布、Top 下载、待审核、热门标签 | — | `{ stats, trend, categoryDistribution, topDownloaded, pendingList, tagStats }` |
| GET | `/admin/reviews` | 审核列表与历史审核日志 | `status(pending/approved/rejected/all)` | `{ items, counts, logs }` |
| PUT | `/admin/wallpapers/:id/audit` | 单条审核/下架/重新上架 | `{ status, reason?, remark? }` | `Wallpaper` |
| PUT | `/admin/wallpapers/batch-approve` | 批量审核通过 | `{ ids: number[] }` | `{ count }` |
| GET | `/admin/wallpapers` | 壁纸管理分页列表 | `q, status, categoryId, page, pageSize` | `{ items, total, page, pageSize }` |

### 分类与标签

| 方法 | 路径 | 说明 | 请求体 |
| :--- | :--- | :--- | :--- |
| POST | `/admin/categories` | 新增分类 | `{ name, color, description }` |
| PUT | `/admin/categories/:id` | 编辑分类 | `{ name, color, description }` |
| DELETE | `/admin/categories/:id` | 删除分类（有壁纸时应返回 400） | — |
| POST | `/admin/tags` | 新增标签 | `{ name }` |
| PUT | `/admin/tags/:id` | 重命名标签 | `{ name }` |
| DELETE | `/admin/tags/:id` | 删除标签 | — |

### 用户与举报

| 方法 | 路径 | 说明 | 请求参数 / Body |
| :--- | :--- | :--- | :--- |
| GET | `/admin/users` | 用户分页列表 | `q, role, status, page, pageSize` |
| POST | `/admin/users` | 新增用户 | `{ username, nickname, email, password, role, status }` |
| PUT | `/admin/users/:id` | 编辑用户/启停（保护 `admin`） | `{ nickname, email, role, status, bio }` |
| PUT | `/admin/users/:id/password` | 重置密码 | `{ newPassword }` |
| DELETE | `/admin/users/:id` | 删除用户（保护 `admin` 及有作品用户） | — |
| GET | `/admin/reports` | 举报列表 | `status(all/pending/resolved/ignored)` |
| PUT | `/admin/reports/:id` | 处理举报（忽略或联动下架壁纸） | `{ action(offline/ignore), remark }` |
