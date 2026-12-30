# 学习记录与后续练习

> 说明：最初计划由你亲手写的 3 个模块（分类管理、标签管理、个人资料修改）**已经由助手全部完成并通过接口测试**，本文件不再作为“待办清单”。下面按模块整理每个知识点对应的代码位置，方便你读代码、答辩或以后自己改；最后的“可选加练”不影响项目运行，想做再做。

## 1. 各部分代码在哪里

| 模块 | 关键文件 | 可以学到的知识点 |
| --- | --- | --- |
| 统一返回 / 异常 | `common/Result.java`、`common/BusinessException.java`、`common/GlobalExceptionHandler.java` | `code/message/data` 结构、业务异常 vs 校验异常、全局异常处理 |
| 登录鉴权 | `util/JwtUtil.java`、`common/AuthInterceptor.java`、`config/WebMvcConfig.java` | JWT 生成与解析、BCrypt 密码加密、拦截器、`@LoginRequired` / `@AdminRequired`、CORS |
| 分类管理 | `controller/AdminCategoryController.java`、`service/impl/CategoryServiceImpl.java`、`resources/mapper/CategoryMapper.xml` | 参数校验、`trim()`、重名校验（409）、不存在（404）、被引用禁止删除、MyBatis `useGeneratedKeys` |
| 标签管理 | `controller/AdminTagController.java`、`service/impl/TagServiceImpl.java`、`resources/mapper/TagMapper.xml` | 与分类相同的 CRUD 模式；标签被 `wallpaper_tag` 引用时的删除保护 |
| 个人资料 | `controller/UserController.java`、`service/impl/UserServiceImpl.java`、`resources/mapper/UserMapper.xml` | 只允许改白名单字段、从登录态取 `userId` 不信任前端、邮箱规范化、默认值处理、返回 `UserVO` 不泄露密码 |
| 壁纸与互动核心 | `service/StudioService.java`、`mapper/PlatformMapper.java`、`controller/WallpaperController.java`、`controller/AdminController.java` | 动态查询条件、分页、Multipart 上传（`MultipartJson` 兼容 JSON 字符串与文件字段）、图片格式与尺寸校验、事务、`INSERT IGNORE` 幂等收藏、下载/举报/审核状态机、后台统计 |
| 前端真实接口 | 前端 `src/api/*.js`、`src/stores/studio.js`、`src/mock/index.js` | `VITE_USE_MOCK=false` 切换真实接口、Vite 代理 `/api`、Axios 401 处理、前端与后端字段/响应结构对齐 |

可以先读 `CategoryServiceImpl` → `TagServiceImpl` → `UserServiceImpl.updateProfile` 这三个实现，它们是最典型的“Controller 已接好、补 Service + Mapper XML”写法。

## 2. 已经验证过的行为（可作为修改时的回归标准）

- 分类/标签：列表按 `id` 升序；新增、改名先 `trim()`；空名 400；重名 409；不存在 404；仍有壁纸引用时删除返回 409 且不误删。
- 个人资料：`email` 去空格转小写并查重（被他人占用 409）；`bio` 默认空字符串；`color` 默认 `#258b83`；只更新 `nickname/email/bio/color`；返回结果不含密码。
- 权限：非管理员访问 `/api/admin/**` 返回 `code=403`；未登录/失效 token 返回 `code=401`；被禁用账号不能登录。
- 壁纸：上传必须横屏、JPEG/PNG/WebP 且 ≤20MB；通过审核后才进入公开列表；驳回必须填原因，作者修改后可重新提交；被驳回或已下架可删除，已通过作品不能直接删除。
- 互动：同一用户重复收藏幂等；下载计数与日志同步；同一用户对同一作品只能有一条待处理举报。
- 回归命令（后端 8080 运行中）：

  ```powershell
  cd D:\study\lumiwall-backend
  & "C:\Program Files\nodejs\node.exe" scripts\api-smoke.mjs
  ```

  最近结果：**ALL 140 CHECKS PASSED**（演示数据存在时同样通过；脚本会清理自己的测试数据）。

## 3. 可选加练（不影响运行，想做再做）

1. **把配置搬到环境变量**：`application.yml` 里的数据库密码、JWT 密钥改为 `${DB_PASSWORD}`、`${JWT_SECRET}` 形式，用启动参数或 `.env` 注入，练习配置外置。
2. **分页参数校验**：当前 `size` 上限 50；可以尝试给 `page<1`、`size<1` 增加参数校验与统一错误提示。
3. **接口文档**：给 Controller 加上 springdoc-openapi（注意 Boot 2.7 需用 1.6.x 版本），生成 Swagger UI。
4. **单元测试**：给 `CategoryServiceImpl`、`UserServiceImpl` 写 Mockito 单元测试，覆盖 404/409 分支。
5. **进一步功能**：前端“分享”按钮/链接复制（`share_log` 表已预留）、真实大模型 AI 接口、图片压缩与缩略图、对象存储，这些都属于课设加分项而非当前必做内容。

## 4. 常用命令

```powershell
# 后端测试 / 打包（JDK 17 + Maven 3.9.16）
cd D:\study\lumiwall-backend
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
& "D:\software\apache-maven-3.9.16\bin\mvn.cmd" test
& "D:\software\apache-maven-3.9.16\bin\mvn.cmd" -DskipTests package

# 重新注入演示数据（后端运行中；幂等）
& "C:\Program Files\nodejs\node.exe" scripts\seed-demo.mjs

# 前端启动（真实接口模式已在 .env 配置）
cd C:\Users\jiamu\Downloads\shiguang-wallpapers-main\shiguang-wallpapers-main
& "C:\Program Files\nodejs\npm.cmd" run dev
```

更完整的启动说明、账号表和限制见 [README.md](README.md)。
