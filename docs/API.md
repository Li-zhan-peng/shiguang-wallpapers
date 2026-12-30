# lumiwall 前后端接口约定

默认前缀 /api，由 VITE_API_BASE_URL 配置。请求和响应使用 JSON，上传接口使用 multipart/form-data。所有响应统一为：

```json
{ "code": 200, "message": "成功", "data": {} }
```

非 200 的 code 会显示 message 并抛出错误。登录后请求头为 `Authorization: Bearer <token>`。服务端必须校验身份、角色、作品归属和状态，前端守卫仅用于界面体验。

## 认证

| 方法 | 路径 | 请求 | data |
| --- | --- | --- | --- |
| POST | /auth/login | username、password | { token, user } |
| POST | /auth/register | username、nickname、email、password | user |
| GET | /auth/me | Bearer token | user |

user 包含 id、username、nickname、email、role（admin 或 user）、status（active 或 disabled）、bio、color、createdAt。响应不得返回密码。

## 壁纸

| 方法 | 路径 | 请求 | data |
| --- | --- | --- | --- |
| GET | /wallpapers | 可选 q、category、color、tags、resolution、sort、mode | { items: Wallpaper[], categories: Category[], tags: Tag[] } |
| GET | /wallpapers/:id | 无 | Wallpaper |
| POST | /wallpapers | file、metadata | Wallpaper |
| PUT | /wallpapers/:id | 可选 file、metadata | Wallpaper |
| DELETE | /wallpapers/:id | 无 | true |
| POST | /wallpapers/:id/favorite | 无 | true |
| DELETE | /wallpapers/:id/favorite | 无 | true |
| POST | /wallpapers/:id/download | 无 | { url, format } |
| POST | /wallpapers/:id/report | reason、description | true |

GET 列表仅返回 approved。当前前端使用完整数组进行本地分页和推荐，接口应返回全部可见匹配记录。category 为分类 ID，color 为蓝色、紫色、金色、绿色或红色，tags 为逗号分隔标签名，resolution 为宽度 1920、2560 或 3840，sort 为 latest、downloads 或 favorites，mode 为 normal 或 ai。

上传的 file 为图片文件，metadata 为 application/json 的 Blob，包含 title、description、categoryId、tags、declared、width、height、colors、aiSuggestion。仅允许不超过 20MB 的横屏 JPEG、PNG、WebP。服务端应重新验证文件内容、尺寸及授权声明。创建或重新提交后状态为 pending。

Wallpaper 字段包括 id、title、description、cover、original、width、height、resolution、colors（十六进制色值数组）、categoryId、categoryName、tags（名称数组）、authorId、authorName、fileSize（MB）、fileFormat、status、rejectReason、offlineReason、auditRemark、auditTime、auditorName、downloadCount、favoriteCount、createdAt、aiSuggestion。时间使用 ISO 8601。下载返回可供浏览器访问的原图 URL，跨域下载需要服务端设置合适的响应头。

## 个人中心

| 方法 | 路径 | 请求 | data |
| --- | --- | --- | --- |
| PUT | /user/profile | nickname、email、bio、color | user |
| PUT | /user/password | oldPassword、newPassword、confirm | true |
| GET | /user/works | 无 | Wallpaper[] |
| GET | /user/favorites | 无 | { userId, wallpaperId, createdAt, wallpaper? }[] |
| GET | /user/downloads | 无 | { id, userId, wallpaperId, createdAt, wallpaper? }[] |

个人记录按登录身份过滤。收藏和下载记录建议附带 wallpaper 对象，以便前端显示未包含在公开列表中的作品信息。

## AI

| 方法 | 路径 | 请求 | data |
| --- | --- | --- | --- |
| POST | /ai/search | { query } | { color, category, minResolution, keywords } |
| POST | /ai/tag-wallpaper | multipart 的 file（可选）、metadata | { title, categoryId, tags, colors, description, risk } |

识别 metadata 包含 name、width、height、colors，以及编辑时的 wallpaperId。搜索解析的 keywords 为字符串数组，未识别的字符串字段为空字符串，minResolution 无限制时为 0。搜索结果通过 GET /wallpapers 的 mode=ai 和 q 参数返回。AI 模型由后端调用，建议结果由用户确认，审核由管理员执行。

## 管理后台

以下接口均要求管理员权限。

| 方法 | 路径 | 请求 | data |
| --- | --- | --- | --- |
| GET | /admin/dashboard | 无 | 统计数据对象 |
| GET | /admin/reviews | 无 | 待审核 Wallpaper[] |
| GET | /admin/audits | 无 | Audit[] |
| PUT | /admin/wallpapers/:id/audit | status、reason | Wallpaper |
| GET | /admin/wallpapers | 无 | Wallpaper[] |
| PUT | /admin/wallpapers/:id | status、reason | Wallpaper |
| DELETE | /admin/wallpapers/:id | 无 | true |
| GET / POST | /admin/categories | 新增时 name | Category[] / Category |
| PUT / DELETE | /admin/categories/:id | 更新时 name | Category / true |
| GET / POST | /admin/tags | 新增时 name | Tag[] / Tag |
| PUT / DELETE | /admin/tags/:id | 更新时 name | Tag / true |
| GET / POST | /admin/users | 新增时 username、nickname、email、password | User[] / User |
| PUT / DELETE | /admin/users/:id | nickname、email、status 或 resetPassword | User / true |
| GET | /admin/reports | 无 | Report[] |
| PUT | /admin/reports/:id | status、remark、offline | Report |

Category 和 Tag 均包含 id、name。Audit 包含 id、wallpaperId、status、reason、adminName、createdAt。Report 包含 id、wallpaperId、userId、reason、description、status、remark、createdAt。

审核 status 为 approved 或 rejected，驳回时 reason 必填。下架和恢复使用 offline、approved。举报状态为 pending、processed、ignored，offline 为 true 时联动下架。分类和标签删除前检查引用。管理员账号禁止禁用、删除或降级，有关联记录的用户禁止直接删除。

当前看板从管理列表计算统计和图表，dashboard 可返回汇总对象。管理端需要返回完整列表以支持当前版本的筛选和分页。后续数据量增大时可将分页、聚合和推荐迁移至服务端，并同步调整 src/stores 和页面的数据读取方式。
