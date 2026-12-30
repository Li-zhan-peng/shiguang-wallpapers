# 拾光壁纸

电脑端 AI 原创桌面壁纸共创画廊。使用 Vue 3、Vite、JavaScript、Vue Router、Pinia、Element Plus、Axios 和 ECharts。项目仅包含前端，默认使用本地 Mock。

## 启动

建议使用 Node.js 20.19+ 或 22.12+，也可使用兼容的更新版本。

```bash
npm install
npm run dev
```

打开终端显示的地址，通常为 http://localhost:5173 。

```bash
npm run build
npm run preview
```

构建产物位于 dist。部署到静态服务器时，请将不存在的前端路由回退至 index.html。

## 演示账号

| 身份 | 用户名 | 密码 |
| --- | --- | --- |
| 管理员 | admin | 123456 |
| 创作者 | creator | 123456 |

登录页可一键填充。管理员登录后进入数据看板，普通用户进入发现页。点击顶部重置图标，或在工作台侧栏选择重置演示数据，可恢复初始状态。重置会清除本机演示修改和上传图片。

## 页面

| 路径 | 内容 |
| --- | --- |
| / | 画廊首页、分类、热门、个性化推荐、下载榜 |
| /wallpapers | 搜索、AI 解析、筛选、排序、分页 |
| /wallpapers/:id | 大图预览、收藏、下载、举报、相似作品 |
| /login、/register | 登录和注册 |
| /user/profile | 个人资料、头像颜色、修改密码 |
| /user/upload | 上传、图片校验、AI 建议 |
| /user/works | 投稿状态、驳回原因、修改重投、删除 |
| /user/edit/:id | 修改被驳回的作品 |
| /user/favorites、/user/downloads | 收藏与下载记录 |
| /admin/dashboard | 六项统计、三张图表、待审核与热门标签 |
| /admin/reviews | 审核通过、填写原因驳回、审核历史 |
| /admin/wallpapers | 筛选、查看、下架、恢复、删除 |
| /admin/categories | 分类与标签维护、关联检查 |
| /admin/users | 用户维护、启禁用、重置密码 |
| /admin/reports | 举报处理、忽略、联动下架 |

## 推荐演示流程

1. 游客浏览首页，进入广场搜索“蓝色星空 4K”，查看作品详情。
2. 使用 creator 登录，收藏、下载或举报已通过的作品。
3. 在创作者中心选择横屏 JPG、PNG 或 WebP 图片，使用 AI 建议，填写原创声明并提交。
4. 退出登录，使用 admin 登录，在审核中心通过或驳回投稿。返回前台即可看到通过的作品。
5. 使用 creator 查看审核反馈。被驳回的作品可以修改后重新提交。
6. 在后台查看举报、分类标签、用户和统计图表。

## Mock 范围

初始数据包含 8 个分类、15 个标签、4 个用户和 24 条壁纸记录，其中 16 条已通过、4 条待审核、2 条已驳回、2 条已下架。封面为项目内生成的 SVG 艺术图，无在线图片或字体依赖。可用 `node scripts/generate-art.mjs` 重新生成封面。

Mock 请求模拟约 300 毫秒延迟。登录、资料、作品状态、收藏、下载、举报及审核操作保存在本机 localStorage。上传原文件保存在 IndexedDB，避免超过 localStorage 容量。清除站点数据会丢失本地记录。AI 搜索使用关键词规则，图片识别使用文件名与本地提取的颜色生成建议，均不调用模型。

演示账号和密码仅供本机 Mock 使用。浏览器端的数据和权限可被用户修改，不适合生产环境。

## 对接真实后端

将 .env 中的 `VITE_USE_MOCK` 改为 `false`，按需设置 `VITE_API_BASE_URL`，然后重新启动 Vite。开发时可在 Vite 配置中设置 /api 代理，或让后端允许当前前端源访问。生产环境建议同源部署。

所有请求集中于 src/api。Axios 自动添加 Bearer token，并解包 `{ code, message, data }`。接口字段、上传格式和权限约定见 [docs/API.md](docs/API.md)。真实模式需要服务端实现认证、鉴权、持久化、图片存储及 AI 调用。前端不包含模型密钥。

## 目录

```text
src/
  api/          接口与 Axios 封装
  assets/       本地壁纸
  components/   卡片、图表、工作台等组件
  layouts/      前台、个人中心、后台布局
  mock/         种子数据与异步业务处理
  router/       路由与权限守卫
  stores/       Pinia 状态与持久化
  styles/       深色画廊主题
  utils/        搜索、图片、格式和交互工具
  views/user/   用户页面
  views/admin/  管理页面
scripts/        壁纸生成与浏览器检查
docs/API.md    后端接口约定
```

## 浏览器检查

启动开发服务后，可使用 Chrome 执行 `node scripts/smoke.mjs`。默认使用 Windows 的 Chrome 安装路径，可通过 `CHROME_PATH` 指定其他路径，通过 `TEST_URL` 指定开发地址。该脚本使用独立临时浏览器配置，检查首页、搜索、登录、收藏和后台图表。