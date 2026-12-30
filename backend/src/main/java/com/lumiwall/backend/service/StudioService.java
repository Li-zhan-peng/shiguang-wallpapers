package com.lumiwall.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.AuditLog;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.Tag;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.TagMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * lumiwall 壁纸平台的全部业务逻辑：公开壁纸、投稿、互动、个人中心、后台管理、启发式 AI。
 */
@Service
@RequiredArgsConstructor
public class StudioService {

    private static final long MAX_FILE_SIZE = 20L * 1024 * 1024;
    private static final List<String> DEFAULT_COLORS = Arrays.asList("#164e70", "#49c9bc", "#a1e8db");
    private static final Pattern EMAIL = Pattern.compile("^\\S+@\\S+\\.\\S+$");
    private static final Pattern HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");

    private final PlatformMapper platformMapper;
    private final UserMapper userMapper;
    private final CategoryMapper categoryMapper;
    private final TagMapper tagMapper;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Value("${lumiwall.upload-dir}")
    private String uploadDir;

    // ====================== 公开壁纸 ======================

    public Map<String, Object> listWallpapers(String q, String category, String color, String tags,
                                              String resolution, String sort, String mode) {
        List<WallpaperVO> all = toVOs(platformMapper.listAllWallpapers());
        List<Category> categories = categoryMapper.findAll();

        AiQuery aiQuery = "ai".equalsIgnoreCase(mode) && q != null && !q.isBlank() ? parseAiQuery(q, categories) : null;
        String keyword = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);

        List<String> wantedTags = new ArrayList<>();
        if (tags != null && !tags.isBlank()) {
            for (String t : tags.split(",")) if (!t.trim().isEmpty()) wantedTags.add(t.trim());
        }
        List<WallpaperVO> result = new ArrayList<>();
        for (WallpaperVO w : all) {
            if (!"approved".equals(w.getStatus())) continue;
            if (category != null && !category.isBlank() && !String.valueOf(w.getCategoryId()).equals(category.trim())) continue;
            if (color != null && !color.isBlank() && !matchesColor(w.getColors(), color.trim())) continue;
            if (resolution != null && !resolution.isBlank()) {
                try {
                    if (w.getWidth() == null || w.getWidth() != Integer.parseInt(resolution.trim())) continue;
                } catch (NumberFormatException e) {
                    continue;
                }
            }
            if (!wantedTags.isEmpty() && !w.getTags().containsAll(wantedTags)) continue;
            if (!keyword.isEmpty()) {
                if (aiQuery != null) {
                    if (aiQuery.minResolution > 0 && (w.getWidth() == null || w.getWidth() < aiQuery.minResolution)) continue;
                    if (!aiQuery.color.isEmpty() && !matchesColor(w.getColors(), aiQuery.color)) continue;
                    if (!aiQuery.category.isEmpty() && !aiQuery.category.equals(w.getCategoryName())) continue;
                    if (!aiQuery.keywords.isEmpty()) {
                        String hay = (w.getTitle() + " " + w.getCategoryName() + " " + String.join(" ", w.getTags())).toLowerCase(Locale.ROOT);
                        if (!aiQuery.keywords.stream().allMatch(k -> hay.contains(k.toLowerCase(Locale.ROOT)))) continue;
                    }
                    if (aiQuery.color.isEmpty() && aiQuery.category.isEmpty() && aiQuery.keywords.isEmpty() && aiQuery.minResolution == 0
                            && !genericContains(w, keyword)) continue;
                } else if (!genericContains(w, keyword)) {
                    continue;
                }
            }
            result.add(w);
        }
        if ("downloads".equalsIgnoreCase(sort)) {
            result.sort(Comparator.comparing((WallpaperVO w) -> w.getDownloadCount() == null ? 0 : w.getDownloadCount()).reversed());
        } else if ("favorites".equalsIgnoreCase(sort)) {
            result.sort(Comparator.comparing((WallpaperVO w) -> w.getFavoriteCount() == null ? 0 : w.getFavoriteCount()).reversed());
        } else {
            result.sort(Comparator.comparing(WallpaperVO::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())));
        }
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("items", result);
        data.put("categories", categories);
        data.put("tags", tagMapper.findAll());
        return data;
    }

    public WallpaperVO getWallpaper(Long id, Long requesterId) {
        Wallpaper w = requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) {
            User requester = requesterId == null ? null : userMapper.findById(requesterId);
            boolean allowed = requester != null && ("admin".equals(requester.getRole()) || Objects.equals(w.getAuthorId(), requesterId));
            if (!allowed) throw new BusinessException(404, "壁纸不存在");
        }
        return toVO(w);
    }

    public List<WallpaperVO> myWorks(Long userId) {
        return toVOs(platformMapper.listWallpapersByAuthor(userId));
    }

    // ====================== 投稿 ======================

    @Transactional
    public WallpaperVO createWallpaper(Long userId, MultipartFile file, String metadataJson) {
        requireCreator(userId);
        Map<String, Object> meta = parseMeta(metadataJson);
        String title = requiredTitle(meta);
        String description = optionalText(meta.get("description"), 300, "作品简介不能超过 300 字");
        if (!isTrue(meta.get("declared"))) throw new BusinessException(400, "请确认作品原创或授权声明");
        Category category = requireCategory(meta.get("categoryId"));
        List<String> tags = parseTagNames(meta.get("tags"));
        List<String> colors = normalizeColors(meta.get("colors"));
        if (file == null || file.isEmpty()) throw new BusinessException(400, "请选择图片");
        StoredFile stored = storeFile(file);
        Wallpaper w = new Wallpaper();
        applyUploadedBase(w, title, description, category.getId(), tags, colors, meta.get("aiSuggestion"), stored);
        w.setAuthorId(userId);
        try {
            platformMapper.insertWallpaper(w);
            bindTags(w.getId(), tags);
        } catch (RuntimeException ex) {
            deleteStoredUrl(stored.url);
            throw ex;
        }
        return toVO(requireWallpaper(w.getId()));
    }

    @Transactional
    public WallpaperVO updateWallpaper(Long userId, Long id, MultipartFile file, String metadataJson) {
        requireCreator(userId);
        Wallpaper existing = requireWallpaper(id);
        if (!Objects.equals(existing.getAuthorId(), userId)) throw new BusinessException(403, "只能修改自己的作品");
        if (!"rejected".equals(existing.getStatus())) throw new BusinessException(409, "仅可修改自己的驳回作品");
        Map<String, Object> meta = parseMeta(metadataJson);
        String title = requiredTitle(meta);
        String description = optionalText(meta.get("description"), 300, "作品简介不能超过 300 字");
        if (!isTrue(meta.get("declared"))) throw new BusinessException(400, "请确认作品原创或授权声明");
        Category category = requireCategory(meta.get("categoryId"));
        List<String> tags = parseTagNames(meta.get("tags"));
        List<String> colors = normalizeColors(meta.get("colors"));
        StoredFile stored = file != null && !file.isEmpty() ? storeFile(file) : null;
        String oldCover = existing.getCover();
        if (stored == null) {
            existing.setTitle(title);
            existing.setDescription(description);
            existing.setCategoryId(category.getId());
            existing.setColors(writeJson(colors));
            existing.setAiSuggestion(meta.get("aiSuggestion") == null ? null : writeJson(meta.get("aiSuggestion")));
        } else {
            applyUploadedBase(existing, title, description, category.getId(), tags, colors, meta.get("aiSuggestion"), stored);
        }
        try {
            platformMapper.resubmitWallpaper(existing);
            platformMapper.deleteWallpaperTags(id);
            bindTags(id, tags);
        } catch (RuntimeException ex) {
            if (stored != null) deleteStoredUrl(stored.url);
            throw ex;
        }
        if (stored != null) deleteStoredUrl(oldCover);
        return toVO(requireWallpaper(id));
    }

    @Transactional
    public boolean deleteOwnWallpaper(Long userId, Long id) {
        requireCreator(userId);
        Wallpaper w = requireWallpaper(id);
        if (!Objects.equals(w.getAuthorId(), userId)) throw new BusinessException(403, "只能删除自己的作品");
        if (!"rejected".equals(w.getStatus()) && !"offline".equals(w.getStatus())) {
            throw new BusinessException(409, "当前作品不可删除");
        }
        removeWallpaper(w);
        return true;
    }

    // ====================== 互动 ======================

    @Transactional
    public boolean favorite(Long userId, Long id, boolean add) {
        Wallpaper w = requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        if (add) {
            int changed = platformMapper.insertFavorite(userId, id);
            if (changed > 0) platformMapper.addFavoriteCount(id, 1);
        } else {
            int changed = platformMapper.deleteFavorite(userId, id);
            if (changed > 0) platformMapper.addFavoriteCount(id, -1);
        }
        return true;
    }

    @Transactional
    public Map<String, Object> download(Long userId, Long id) {
        Wallpaper w = requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        platformMapper.increaseDownloadCount(id);
        platformMapper.insertDownloadLog(userId, id);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("url", w.getOriginal());
        data.put("format", w.getFileFormat());
        return data;
    }

    @Transactional
    public boolean report(Long userId, Long id, Map<String, Object> body) {
        Wallpaper w = requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        String reason = text(body.get("reason"));
        if (reason.isEmpty()) throw new BusinessException(400, "请选择举报原因");
        String description = optionalText(body.get("description"), 300, "补充说明不能超过 300 字");
        if (platformMapper.countPendingReport(userId, id) > 0) throw new BusinessException(409, "你已举报该作品，请等待处理");
        Report report = new Report();
        report.setWallpaperId(id);
        report.setUserId(userId);
        report.setReason(reason);
        report.setDescription(description);
        platformMapper.insertReport(report);
        return true;
    }

    // ====================== 个人中心 ======================

    public List<Map<String, Object>> myFavorites(Long userId) {
        return withWallpapers(platformMapper.listFavoriteRows(userId));
    }

    public List<Map<String, Object>> myDownloads(Long userId) {
        return withWallpapers(platformMapper.listDownloadRows(userId));
    }

    private List<Map<String, Object>> withWallpapers(List<Map<String, Object>> rows) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.putAll(row);
            Object wid = firstValue(row, "wallpaperId", "wallpaperid");
            if (wid != null) {
                Wallpaper w = platformMapper.findWallpaper(toLong(wid));
                if (w != null) item.put("wallpaper", toVO(w));
            }
            result.add(item);
        }
        return result;
    }

    public boolean changePassword(Long userId, Map<String, Object> body) {
        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");
        String oldPassword = text(body.get("oldPassword"));
        String newPassword = text(body.get("newPassword"));
        String confirm = text(body.get("confirm"));
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) throw new BusinessException(400, "旧密码错误");
        if (newPassword.length() < 6 || newPassword.length() > 72) throw new BusinessException(400, "新密码长度需为 6-72 位");
        if (!newPassword.equals(confirm)) throw new BusinessException(400, "两次输入的新密码不一致");
        if (newPassword.equals(oldPassword)) throw new BusinessException(400, "新密码不能与旧密码相同");
        platformMapper.updateUserPassword(userId, passwordEncoder.encode(newPassword));
        return true;
    }

    // ====================== 后台管理 ======================

    public Map<String, Object> dashboard() {
        List<Wallpaper> all = platformMapper.listAllWallpapers();
        long pending = all.stream().filter(w -> "pending".equals(w.getStatus())).count();
        long approved = all.stream().filter(w -> "approved".equals(w.getStatus())).count();
        long rejected = all.stream().filter(w -> "rejected".equals(w.getStatus())).count();
        long offline = all.stream().filter(w -> "offline".equals(w.getStatus())).count();
        long downloads = all.stream().mapToLong(w -> w.getDownloadCount() == null ? 0 : w.getDownloadCount()).sum();
        long favorites = all.stream().mapToLong(w -> w.getFavoriteCount() == null ? 0 : w.getFavoriteCount()).sum();
        long reportPending = platformMapper.listReports().stream().filter(r -> "pending".equals(r.getStatus())).count();
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("userCount", platformMapper.listUsers().size());
        data.put("wallpaperCount", all.size());
        data.put("pendingCount", pending);
        data.put("approvedCount", approved);
        data.put("rejectedCount", rejected);
        data.put("offlineCount", offline);
        data.put("downloadTotal", downloads);
        data.put("favoriteTotal", favorites);
        data.put("reportPendingCount", reportPending);
        return data;
    }

    public List<WallpaperVO> adminWallpapers() {
        return toVOs(platformMapper.listAllWallpapers());
    }

    public List<WallpaperVO> adminReviews() {
        return toVOs(platformMapper.listAllWallpapers().stream()
                .filter(w -> "pending".equals(w.getStatus())).collect(Collectors.toList()));
    }

    public List<AuditLog> adminAudits() {
        return platformMapper.listAudits();
    }

    public List<Report> adminReports() {
        return platformMapper.listReports();
    }

    @Transactional
    public WallpaperVO audit(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Wallpaper w = requireWallpaper(id);
        if (!"pending".equals(w.getStatus())) throw new BusinessException(409, "作品已处理");
        String status = text(body.get("status"));
        String reason = text(body.get("reason"));
        if (!"approved".equals(status) && !"rejected".equals(status)) throw new BusinessException(400, "审核结果无效");
        if ("rejected".equals(status) && reason.isEmpty()) throw new BusinessException(400, "驳回必须填写原因");
        platformMapper.adminSetStatus(id, status, "rejected".equals(status) ? reason : "", reason, "", adminId, adminName);
        AuditLog log = new AuditLog();
        log.setWallpaperId(id);
        log.setAdminId(adminId);
        log.setAdminName(adminName);
        log.setStatus(status);
        log.setReason(reason);
        platformMapper.insertAuditLog(log);
        return toVO(requireWallpaper(id));
    }

    public WallpaperVO adminSetWallpaperStatus(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Wallpaper w = requireWallpaper(id);
        String status = text(body.get("status"));
        if (!"offline".equals(status) && !"approved".equals(status)) throw new BusinessException(400, "当前状态无法操作");
        if (!"approved".equals(w.getStatus()) && !"offline".equals(w.getStatus())) throw new BusinessException(409, "当前状态无法操作");
        String reason = text(body.get("reason"));
        String offlineReason = "offline".equals(status) ? (reason.isEmpty() ? "管理员下架" : reason) : "";
        platformMapper.adminSetStatus(id, status, w.getRejectReason() == null ? "" : w.getRejectReason(),
                "offline".equals(status) ? offlineReason : "", offlineReason, adminId, adminName);
        return toVO(requireWallpaper(id));
    }

    @Transactional
    public boolean adminDeleteWallpaper(Long id) {
        Wallpaper w = requireWallpaper(id);
        removeWallpaper(w);
        return true;
    }

    public List<UserVO> adminUsers() {
        return platformMapper.listUsers().stream().map(UserVO::from).collect(Collectors.toList());
    }

    @Transactional
    public UserVO adminCreateUser(Map<String, Object> body) {
        String username = text(body.get("username"));
        String nickname = text(body.get("nickname"));
        String email = text(body.get("email")).toLowerCase(Locale.ROOT);
        String password = text(body.get("password"));
        if (!username.matches("^[a-zA-Z0-9_]{3,20}$")) throw new BusinessException(400, "用户名需为 3-20 位字母、数字或下划线");
        if (userMapper.findByUsername(username) != null) throw new BusinessException(409, "用户名已存在");
        if (nickname.isEmpty() || nickname.length() > 50) throw new BusinessException(400, "昵称不能为空且不超过 50 字");
        if (!EMAIL.matcher(email).matches()) throw new BusinessException(400, "邮箱格式不正确");
        if (userMapper.findByEmail(email) != null) throw new BusinessException(409, "邮箱已被注册");
        if (password.length() < 6 || password.length() > 72) throw new BusinessException(400, "密码长度需为 6-72 位");
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setNickname(nickname);
        user.setEmail(email);
        user.setRole("user");
        user.setStatus("active");
        user.setBio("");
        user.setColor("#258b83");
        user.setAvatar("");
        user.setCreatedAt(LocalDateTime.now());
        userMapper.insert(user);
        return UserVO.from(user);
    }

    @Transactional
    public UserVO adminUpdateUser(Long id, Map<String, Object> body) {
        User target = userMapper.findById(id);
        if (target == null) throw new BusinessException(404, "用户不存在");
        Object reset = body.get("resetPassword");
        if (reset != null && !reset.toString().trim().isEmpty()) {
            String pwd = reset.toString().trim();
            if (pwd.length() < 6 || pwd.length() > 72) throw new BusinessException(400, "密码长度需为 6-72 位");
            platformMapper.updateUserPassword(id, passwordEncoder.encode(pwd));
            return UserVO.from(userMapper.findById(id));
        }
        if ("admin".equals(target.getRole()) && (body.containsKey("status") && !"active".equals(text(body.get("status")))
                || body.containsKey("role") && !"admin".equals(text(body.get("role"))))) {
            throw new BusinessException(409, "管理员账号受保护");
        }
        String nickname = text(body.get("nickname"));
        String email = text(body.get("email")).toLowerCase(Locale.ROOT);
        String status = body.containsKey("status") ? text(body.get("status")) : target.getStatus();
        if (nickname.isEmpty() || nickname.length() > 50) throw new BusinessException(400, "请填写有效昵称");
        if (!EMAIL.matcher(email).matches()) throw new BusinessException(400, "请填写有效邮箱");
        if (!"active".equals(status) && !"disabled".equals(status)) throw new BusinessException(400, "用户状态无效");
        User byEmail = userMapper.findByEmail(email);
        if (byEmail != null && !byEmail.getId().equals(id)) throw new BusinessException(409, "邮箱已被其他用户使用");
        platformMapper.updateUserAdmin(id, nickname, email, status);
        return UserVO.from(userMapper.findById(id));
    }

    @Transactional
    public boolean adminDeleteUser(Long id) {
        User target = userMapper.findById(id);
        if (target == null) throw new BusinessException(404, "用户不存在");
        if ("admin".equals(target.getRole())) throw new BusinessException(409, "管理员账号受保护");
        if (platformMapper.countUserReferences(id) > 0) throw new BusinessException(409, "该用户有关联记录，无法删除");
        platformMapper.deleteUserById(id);
        return true;
    }

    @Transactional
    public Report adminHandleReport(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Report report = platformMapper.findReport(id);
        if (report == null) throw new BusinessException(404, "记录不存在");
        String status = text(body.get("status"));
        if (!"processed".equals(status) && !"ignored".equals(status)) throw new BusinessException(400, "处理状态无效");
        String remark = text(body.get("remark"));
        if (remark.length() > 300) throw new BusinessException(400, "处理备注不能超过 300 字");
        if (isTrue(body.get("offline"))) {
            Wallpaper w = platformMapper.findWallpaper(report.getWallpaperId());
            if (w != null) {
                String offlineReason = remark.isEmpty() ? "举报处理下架" : remark;
                platformMapper.adminSetStatus(w.getId(), "offline", w.getRejectReason() == null ? "" : w.getRejectReason(),
                        offlineReason, offlineReason, adminId, adminName);
                AuditLog log = new AuditLog();
                log.setWallpaperId(w.getId());
                log.setAdminId(adminId);
                log.setAdminName(adminName);
                log.setStatus("offline");
                log.setReason(offlineReason);
                platformMapper.insertAuditLog(log);
            }
        }
        platformMapper.handleReport(id, status, remark, adminId);
        return platformMapper.findReport(id);
    }

    // ====================== 启发式 AI（不调用外部模型） ======================

    public Map<String, Object> aiSearch(String query) {
        AiQuery parsed = parseAiQuery(query == null ? "" : query, categoryMapper.findAll());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("color", parsed.color);
        data.put("category", parsed.category);
        data.put("minResolution", parsed.minResolution);
        data.put("keywords", parsed.keywords);
        return data;
    }

    public Map<String, Object> aiTagWallpaper(Long userId, MultipartFile file, String metadataJson) {
        requireCreator(userId);
        Map<String, Object> meta = parseMeta(metadataJson);
        String name = text(meta.get("name"));
        if (name.isEmpty() && file != null) name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String lower = name.toLowerCase(Locale.ROOT);
        String categoryName = "自然风光";
        String title = "山海画廊";
        List<String> tagNames = Arrays.asList("治愈", "森林", "4K");
        if (Pattern.compile("city|城市|街|楼").matcher(lower).find()) {
            categoryName = "城市建筑"; title = "光影之城"; tagNames = Arrays.asList("夜景", "蓝色", "编程");
        } else if (Pattern.compile("tech|科技|机械|未来").matcher(lower).find()) {
            categoryName = "科技未来"; title = "未来脉冲"; tagNames = Arrays.asList("机械", "编程", "蓝色");
        } else if (Pattern.compile("animal|猫|狗|狐|动物").matcher(lower).find()) {
            categoryName = "动物"; title = "林间旅伴"; tagNames = Arrays.asList("治愈", "森林", "插画");
        } else if (Pattern.compile("anime|动漫|动画").matcher(lower).find()) {
            categoryName = "动漫"; title = "梦境来信"; tagNames = Arrays.asList("插画", "治愈", "紫色");
        } else if (Pattern.compile("festival|节日|花火|灯笼").matcher(lower).find()) {
            categoryName = "节日"; title = "灯火长街"; tagNames = Arrays.asList("国风", "日出", "插画");
        } else if (Pattern.compile("minimal|极简|沙丘").matcher(lower).find()) {
            categoryName = "极简主义"; title = "砂丘与光"; tagNames = Arrays.asList("极简", "几何", "治愈");
        } else if (Pattern.compile("abstract|抽象|几何").matcher(lower).find()) {
            categoryName = "抽象艺术"; title = "折光实验"; tagNames = Arrays.asList("几何", "紫色", "极简");
        }
        List<Category> cats = categoryMapper.findAll();
        final String wantedCategory = categoryName;
        Long categoryId = cats.stream().filter(c -> c.getName().equals(wantedCategory)).map(Category::getId).findFirst()
                .orElse(cats.isEmpty() ? null : cats.get(0).getId());
        Map<String, String> existing = tagMapper.findAll().stream().collect(Collectors.toMap(Tag::getName, Tag::getName, (a, b) -> a));
        List<String> tags = tagNames.stream().filter(existing::containsKey).collect(Collectors.toList());
        List<String> colors = normalizeColors(meta.get("colors"));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", title);
        data.put("categoryId", categoryId);
        data.put("tags", tags);
        data.put("colors", colors);
        data.put("description", "以柔和的光影与清晰的画面层次，呈现适合桌面欣赏的原创场景。");
        data.put("risk", "低");
        return data;
    }

    // ====================== VO / 参数工具 ======================

    private Wallpaper requireWallpaper(Long id) {
        Wallpaper w = platformMapper.findWallpaper(id);
        if (w == null) throw new BusinessException(404, "壁纸不存在");
        return w;
    }

    private void requireCreator(Long userId) {
        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");
        if (!"user".equals(user.getRole())) throw new BusinessException(403, "仅普通用户可以投稿");
    }

    private List<WallpaperVO> toVOs(List<Wallpaper> list) {
        Map<Long, String> categories = categoryMapper.findAll().stream().collect(Collectors.toMap(Category::getId, Category::getName));
        Map<Long, String> users = platformMapper.listUsers().stream().collect(Collectors.toMap(User::getId, User::getNickname));
        List<WallpaperVO> result = new ArrayList<>();
        for (Wallpaper w : list) result.add(toVO(w, categories, users));
        return result;
    }

    private WallpaperVO toVO(Wallpaper w) {
        Map<Long, String> categories = new LinkedHashMap<>();
        Category c = categoryMapper.findById(w.getCategoryId());
        if (c != null) categories.put(c.getId(), c.getName());
        Map<Long, String> users = new LinkedHashMap<>();
        User u = userMapper.findById(w.getAuthorId());
        if (u != null) users.put(u.getId(), u.getNickname());
        return toVO(w, categories, users);
    }

    private WallpaperVO toVO(Wallpaper w, Map<Long, String> categories, Map<Long, String> users) {
        WallpaperVO vo = new WallpaperVO();
        vo.setId(w.getId());
        vo.setTitle(w.getTitle());
        vo.setDescription(w.getDescription());
        vo.setCover(w.getCover());
        vo.setOriginal(w.getOriginal());
        vo.setWidth(w.getWidth());
        vo.setHeight(w.getHeight());
        vo.setResolution(w.getResolution());
        vo.setColors(parseColors(w.getColors()));
        vo.setCategoryId(w.getCategoryId());
        vo.setCategoryName(categories.getOrDefault(w.getCategoryId(), ""));
        List<String> tagNames = platformMapper.findTagNames(w.getId());
        vo.setTags(tagNames == null ? new ArrayList<>() : tagNames);
        vo.setAuthorId(w.getAuthorId());
        vo.setAuthorName(users.getOrDefault(w.getAuthorId(), ""));
        vo.setFileSize(w.getFileSize());
        vo.setFileFormat(w.getFileFormat());
        vo.setStatus(w.getStatus());
        vo.setRejectReason(w.getRejectReason());
        vo.setOfflineReason(w.getOfflineReason());
        vo.setAuditRemark(w.getAuditRemark());
        vo.setAuditTime(w.getAuditTime());
        vo.setAuditorName(w.getAuditorName());
        vo.setDownloadCount(w.getDownloadCount() == null ? 0 : w.getDownloadCount());
        vo.setFavoriteCount(w.getFavoriteCount() == null ? 0 : w.getFavoriteCount());
        vo.setShareCount(w.getShareCount() == null ? 0 : w.getShareCount());
        vo.setCreatedAt(w.getCreatedAt());
        vo.setAiSuggestion(parseJson(w.getAiSuggestion()));
        return vo;
    }

    private Map<String, Object> parseMeta(String metadataJson) {
        if (metadataJson == null || metadataJson.isBlank()) throw new BusinessException(400, "缺少作品信息 metadata");
        try {
            return objectMapper.readValue(metadataJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            throw new BusinessException(400, "作品信息格式不正确");
        }
    }

    private String requiredTitle(Map<String, Object> meta) {
        String title = text(meta.get("title"));
        if (title.length() < 2 || title.length() > 40) throw new BusinessException(400, "作品标题需为 2-40 个字符");
        return title;
    }

    private String optionalText(Object value, int max, String message) {
        String s = text(value);
        if (s.length() > max) throw new BusinessException(400, message);
        return s;
    }

    private Category requireCategory(Object categoryId) {
        if (categoryId == null || text(categoryId).isEmpty()) throw new BusinessException(400, "请选择分类");
        Category category;
        try {
            category = categoryMapper.findById(toLong(categoryId));
        } catch (Exception e) {
            throw new BusinessException(400, "请选择分类");
        }
        if (category == null) throw new BusinessException(400, "请选择分类");
        return category;
    }

    private List<String> parseTagNames(Object value) {
        if (!(value instanceof Collection<?>)) return new ArrayList<>();
        Set<String> names = new LinkedHashSet<>();
        for (Object o : (Collection<?>) value) {
            String name = text(o);
            if (!name.isEmpty()) {
                if (name.length() > 50) throw new BusinessException(400, "标签名称不能超过 50 个字符");
                names.add(name);
            }
        }
        if (names.size() > 5) throw new BusinessException(400, "标签最多 5 个");
        return new ArrayList<>(names);
    }

    private List<String> normalizeColors(Object value) {
        List<String> colors = new ArrayList<>();
        if (value instanceof Collection<?>) {
            for (Object o : (Collection<?>) value) {
                String c = text(o);
                if (HEX.matcher(c).matches() && !colors.contains(c)) colors.add(c);
                if (colors.size() >= 8) break;
            }
        }
        return colors.isEmpty() ? new ArrayList<>(DEFAULT_COLORS) : colors;
    }

    private void applyUploadedBase(Wallpaper w, String title, String description, Long categoryId, List<String> tags,
                                   List<String> colors, Object aiSuggestion, StoredFile stored) {
        w.setTitle(title);
        w.setDescription(description);
        w.setCategoryId(categoryId);
        w.setCover(stored.url);
        w.setOriginal(stored.url);
        w.setWidth(stored.width);
        w.setHeight(stored.height);
        w.setResolution(stored.width + "×" + stored.height);
        w.setColors(writeJson(colors));
        w.setFileSize(stored.size);
        w.setFileFormat(stored.format);
        w.setAiSuggestion(aiSuggestion == null ? null : writeJson(aiSuggestion));
    }

    private void bindTags(Long wallpaperId, List<String> names) {
        for (String name : names) {
            Tag tag = tagMapper.findByName(name);
            if (tag == null) {
                Tag created = new Tag();
                created.setName(name);
                tagMapper.insert(created);
                tag = tagMapper.findByName(name);
            }
            if (tag != null) platformMapper.insertWallpaperTag(wallpaperId, tag.getId());
        }
    }

    private void removeWallpaper(Wallpaper w) {
        Long id = w.getId();
        platformMapper.deleteWallpaperTags(id);
        platformMapper.deleteFavoritesByWallpaper(id);
        platformMapper.deleteDownloadsByWallpaper(id);
        platformMapper.deleteSharesByWallpaper(id);
        platformMapper.deleteReportsByWallpaper(id);
        platformMapper.deleteAuditsByWallpaper(id);
        platformMapper.deleteWallpaper(id);
        deleteStoredUrl(w.getCover());
        if (!Objects.equals(w.getCover(), w.getOriginal())) deleteStoredUrl(w.getOriginal());
    }

    private List<String> parseColors(String json) {
        Object parsed = parseJson(json);
        if (parsed instanceof List<?>) {
            List<String> colors = new ArrayList<>();
            for (Object o : (List<?>) parsed) if (o != null && HEX.matcher(o.toString()).matches()) colors.add(o.toString());
            if (!colors.isEmpty()) return colors;
        }
        return new ArrayList<>(DEFAULT_COLORS);
    }

    private Object parseJson(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, Object.class);
        } catch (Exception e) {
            return null;
        }
    }

    private String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new BusinessException(400, "无法序列化作品信息");
        }
    }

    private boolean genericContains(WallpaperVO w, String keyword) {
        String hay = (w.getTitle() + " " + w.getDescription() + " " + w.getCategoryName() + " " + w.getAuthorName()
                + " " + w.getTags()).toLowerCase(Locale.ROOT);
        return hay.contains(keyword);
    }

    private boolean matchesColor(List<String> colors, String colorName) {
        double[] range;
        boolean redWrap = false;
        switch (colorName) {
            case "蓝色": range = new double[]{180, 260}; break;
            case "紫色": range = new double[]{260, 330}; break;
            case "金色": range = new double[]{25, 65}; break;
            case "绿色": range = new double[]{65, 180}; break;
            case "红色": range = new double[]{330, 360}; redWrap = true; break;
            default: return true;
        }
        if (colors == null) return false;
        for (String hex : colors) {
            double h = hue(hex);
            if (h >= range[0] && h <= range[1]) return true;
            if (redWrap && h < 25) return true;
        }
        return false;
    }

    private double hue(String hex) {
        if (hex == null || !HEX.matcher(hex).matches()) return 0;
        int n = Integer.parseInt(hex.substring(1), 16);
        double r = ((n >> 16) & 255) / 255.0, g = ((n >> 8) & 255) / 255.0, b = (n & 255) / 255.0;
        double max = Math.max(r, Math.max(g, b)), min = Math.min(r, Math.min(g, b)), d = max - min;
        if (d == 0) return 0;
        double h = max == r ? (g - b) / d + (g < b ? 6 : 0) : max == g ? (b - r) / d + 2 : (r - g) / d + 4;
        return (h * 60) % 360;
    }

    private AiQuery parseAiQuery(String q, List<Category> categories) {
        String lower = (q == null ? "" : q).trim().toLowerCase(Locale.ROOT);
        String color = "";
        String[][] colorWords = {{"蓝色", "蓝", "海", "海洋"}, {"紫色", "紫", "霓虹"}, {"金色", "金色", "暖黄", "日出"},
                {"绿色", "绿色", "森林"}, {"红色", "红", "赤", "橙"}};
        for (String[] cw : colorWords) {
            if (Arrays.stream(cw).skip(1).anyMatch(lower::contains)) { color = cw[0]; break; }
        }
        String category = "";
        for (Category c : categories) {
            String name = c.getName();
            String[] aliases;
            switch (name) {
                case "自然风光": aliases = new String[]{"自然风光", "自然风景"}; break;
                case "城市建筑": aliases = new String[]{"城市", "建筑"}; break;
                case "极简主义": aliases = new String[]{"极简"}; break;
                case "科技未来": aliases = new String[]{"科技", "未来"}; break;
                case "抽象艺术": aliases = new String[]{"抽象"}; break;
                default: aliases = new String[]{name};
            }
            if (Arrays.stream(aliases).anyMatch(lower::contains)) { category = name; break; }
        }
        int minResolution = lower.contains("4k") ? 3840 : lower.contains("2k") ? 2560 : 0;
        List<String> keywords = new ArrayList<>();
        for (String w : Arrays.asList("星空", "极简", "科技", "夜景", "森林", "海洋", "日出", "几何", "编程", "动漫", "动物", "治愈", "国风")) {
            if (lower.contains(w.toLowerCase(Locale.ROOT))) keywords.add(w);
        }
        return new AiQuery(color, category, minResolution, keywords);
    }

    private static class AiQuery {
        final String color;
        final String category;
        final int minResolution;
        final List<String> keywords;
        AiQuery(String color, String category, int minResolution, List<String> keywords) {
            this.color = color; this.category = category; this.minResolution = minResolution; this.keywords = keywords;
        }
    }

    // ====================== 图片验证与存储 ======================

    private StoredFile storeFile(MultipartFile file) {
        if (file.getSize() > MAX_FILE_SIZE) throw new BusinessException(400, "图片不能超过 20MB");
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (Exception e) {
            throw new BusinessException(400, "读取图片失败");
        }
        if (bytes.length == 0) throw new BusinessException(400, "请选择图片");
        if (bytes.length > MAX_FILE_SIZE) throw new BusinessException(400, "图片不能超过 20MB");
        String format = detectFormat(bytes);
        if (format == null) throw new BusinessException(400, "仅支持 JPEG、PNG、WebP 图片");
        int[] dims = readDimensions(bytes, format);
        int width = dims[0], height = dims[1];
        if (width <= 0 || height <= 0) throw new BusinessException(400, "无法识别图片尺寸");
        if (width <= height) throw new BusinessException(400, "仅支持横屏图片");
        String ext = "JPEG".equals(format) ? "jpg" : format.toLowerCase(Locale.ROOT);
        String filename = UUID.randomUUID().toString().replace("-", "") + "." + ext;
        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(dir);
            Files.write(dir.resolve(filename), bytes);
        } catch (Exception e) {
            throw new BusinessException(500, "图片保存失败");
        }
        StoredFile sf = new StoredFile();
        sf.url = "/api/uploads/" + filename;
        sf.format = format;
        sf.width = width;
        sf.height = height;
        sf.size = BigDecimal.valueOf(bytes.length).divide(BigDecimal.valueOf(1048576), 2, RoundingMode.HALF_UP);
        return sf;
    }

    private void deleteStoredUrl(String url) {
        if (url == null || !url.startsWith("/api/uploads/")) return;
        String filename = url.substring("/api/uploads/".length());
        if (filename.contains("/") || filename.contains("\\") || filename.contains("..")) return;
        try {
            Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path target = dir.resolve(filename).normalize();
            if (target.startsWith(dir)) Files.deleteIfExists(target);
        } catch (Exception ignored) {
        }
    }

    private String detectFormat(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "JPEG";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) return "PNG";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "WEBP";
        return null;
    }

    private int[] readDimensions(byte[] b, String format) {
        if ("WEBP".equals(format)) return webpDimensions(b);
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(b));
            if (img == null) return new int[]{0, 0};
            return new int[]{img.getWidth(), img.getHeight()};
        } catch (Exception e) {
            return new int[]{0, 0};
        }
    }

    private int[] webpDimensions(byte[] b) {
        try {
            if (b.length < 30) return new int[]{0, 0};
            String fourcc = new String(b, 12, 4, java.nio.charset.StandardCharsets.US_ASCII);
            if ("VP8X".equals(fourcc)) {
                int w = 1 + ((b[24] & 0xFF) | ((b[25] & 0xFF) << 8) | ((b[26] & 0xFF) << 16));
                int h = 1 + ((b[27] & 0xFF) | ((b[28] & 0xFF) << 8) | ((b[29] & 0xFF) << 16));
                return new int[]{w, h};
            }
            if ("VP8L".equals(fourcc)) {
                if ((b[20] & 0xFF) != 0x2F) return new int[]{0, 0};
                long bits = (b[21] & 0xFFL) | ((b[22] & 0xFFL) << 8) | ((b[23] & 0xFFL) << 16) | ((b[24] & 0xFFL) << 24);
                return new int[]{(int) (bits & 0x3FFF) + 1, (int) ((bits >> 14) & 0x3FFF) + 1};
            }
            if ("VP8 ".equals(fourcc)) {
                if ((b[23] & 0xFF) != 0x9D || (b[24] & 0xFF) != 0x01 || (b[25] & 0xFF) != 0x2A) return new int[]{0, 0};
                int w = ((b[26] & 0xFF) | ((b[27] & 0xFF) << 8)) & 0x3FFF;
                int h = ((b[28] & 0xFF) | ((b[29] & 0xFF) << 8)) & 0x3FFF;
                return new int[]{w, h};
            }
        } catch (Exception ignored) {
        }
        return new int[]{0, 0};
    }

    private static class StoredFile {
        String url;
        String format;
        int width;
        int height;
        BigDecimal size;
    }

    private static boolean isTrue(Object v) {
        return Boolean.TRUE.equals(v) || "true".equalsIgnoreCase(String.valueOf(v));
    }

    private static String text(Object v) {
        return v == null ? "" : v.toString().trim();
    }

    private static long toLong(Object v) {
        if (v instanceof Number) return ((Number) v).longValue();
        return Long.parseLong(String.valueOf(v).trim());
    }

    private static Object firstValue(Map<String, Object> row, String... keys) {
        for (String k : keys) if (row.containsKey(k)) return row.get(k);
        for (Map.Entry<String, Object> e : row.entrySet()) {
            for (String k : keys) if (e.getKey().equalsIgnoreCase(k)) return e.getValue();
        }
        return null;
    }
}
