package com.lumiwall.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** 壁纸 VO 批量装配器（彻底消除列表查询的 N+1 SQL 问题）及公共校验工具。 */
@Component
@RequiredArgsConstructor
public class WallpaperAssembler {

    public static final List<String> DEFAULT_COLORS = Arrays.asList("#164e70", "#49c9bc", "#a1e8db");
    public static final Pattern HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");

    private final PlatformMapper platformMapper;
    private final CategoryMapper categoryMapper;
    private final UserMapper userMapper;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper;

    public Wallpaper requireWallpaper(Long id) {
        Wallpaper w = platformMapper.findWallpaper(id);
        if (w == null) throw new BusinessException(404, "壁纸不存在");
        return w;
    }

    public void requireCreator(Long userId) {
        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");
        if (!"user".equals(user.getRole())) throw new BusinessException(403, "仅普通用户可以投稿");
    }

    public void removeWallpaper(Wallpaper w) {
        Long id = w.getId();
        platformMapper.deleteWallpaperTags(id);
        platformMapper.deleteFavoritesByWallpaper(id);
        platformMapper.deleteDownloadsByWallpaper(id);
        platformMapper.deleteSharesByWallpaper(id);
        platformMapper.deleteReportsByWallpaper(id);
        platformMapper.deleteAuditsByWallpaper(id);
        platformMapper.deleteCommentsByWallpaper(id);
        platformMapper.deleteWallpaper(id);
        fileStorageService.deleteStoredUrl(w.getCover());
        if (!Objects.equals(w.getCover(), w.getOriginal())) {
            fileStorageService.deleteStoredUrl(w.getOriginal());
        }
    }

    /** 批量转换：优先读取 MyBatis <association> 关联映射的分类与作者对象，并批量加载标签。 */
    public List<WallpaperVO> toVOs(List<Wallpaper> list) {
        if (list == null || list.isEmpty()) return Collections.emptyList();
        boolean needCatLookup = list.stream().anyMatch(w -> w.getCategory() == null || w.getCategory().getName() == null);
        boolean needUserLookup = list.stream().anyMatch(w -> w.getAuthor() == null || w.getAuthor().getNickname() == null);
        Map<Long, String> categories = needCatLookup
                ? categoryMapper.findAll().stream().collect(Collectors.toMap(Category::getId, Category::getName, (a, b) -> a))
                : Collections.emptyMap();
        Map<Long, String> users = needUserLookup
                ? platformMapper.listUsers().stream().collect(Collectors.toMap(User::getId, User::getNickname, (a, b) -> a))
                : Collections.emptyMap();

        List<Long> ids = list.stream().map(Wallpaper::getId).collect(Collectors.toList());
        Map<Long, List<String>> tagsByWallpaper = new LinkedHashMap<>();
        List<Map<String, Object>> tagRows = platformMapper.findTagsByWallpaperIds(ids);
        if (tagRows != null) {
            for (Map<String, Object> row : tagRows) {
                Object wid = firstValue(row, "wallpaperId", "wallpaperid");
                Object tname = firstValue(row, "tagName", "tagname");
                if (wid != null && tname != null) {
                    tagsByWallpaper.computeIfAbsent(toLong(wid), k -> new ArrayList<>()).add(String.valueOf(tname));
                }
            }
        }

        List<WallpaperVO> result = new ArrayList<>(list.size());
        for (Wallpaper w : list) {
            result.add(buildVO(w, categories, users, tagsByWallpaper.getOrDefault(w.getId(), Collections.emptyList())));
        }
        return result;
    }

    public WallpaperVO toVO(Wallpaper w) {
        if (w == null) return null;
        return toVOs(Collections.singletonList(w)).get(0);
    }

    private WallpaperVO buildVO(Wallpaper w, Map<Long, String> categories, Map<Long, String> users, List<String> tags) {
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
        String catName = (w.getCategory() != null && w.getCategory().getName() != null)
                ? w.getCategory().getName()
                : categories.getOrDefault(w.getCategoryId(), "");
        vo.setCategoryName(catName);
        vo.setTags(new ArrayList<>(tags));
        vo.setAuthorId(w.getAuthorId());
        String authorName = (w.getAuthor() != null && w.getAuthor().getNickname() != null)
                ? w.getAuthor().getNickname()
                : users.getOrDefault(w.getAuthorId(), "");
        vo.setAuthorName(authorName);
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

    public Map<String, Object> parseMeta(String metadataJson) {
        if (metadataJson == null || metadataJson.isBlank()) throw new BusinessException(400, "缺少作品信息 metadata");
        try {
            return objectMapper.readValue(metadataJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            throw new BusinessException(400, "作品信息格式不正确");
        }
    }

    public List<String> normalizeColors(Object raw) {
        List<String> colors = new ArrayList<>();
        if (raw instanceof Collection<?> col) {
            for (Object item : col) {
                String c = text(item);
                if (HEX.matcher(c).matches() && colors.size() < 6) colors.add(c);
            }
        }
        return colors.isEmpty() ? new ArrayList<>(DEFAULT_COLORS) : colors;
    }

    public List<String> parseColors(String json) {
        Object parsed = parseJson(json);
        if (parsed instanceof List<?> list) {
            List<String> colors = new ArrayList<>();
            for (Object item : list) if (item != null) colors.add(String.valueOf(item));
            return colors;
        }
        return new ArrayList<>(DEFAULT_COLORS);
    }

    public Object parseJson(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, Object.class);
        } catch (Exception e) {
            return null;
        }
    }

    public String writeJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new BusinessException(500, "数据序列化失败");
        }
    }

    public static String text(Object v) {
        return v == null ? "" : v.toString().trim();
    }

    public static boolean isTrue(Object v) {
        return Boolean.TRUE.equals(v) || "true".equalsIgnoreCase(String.valueOf(v));
    }

    public static long toLong(Object v) {
        if (v instanceof Number n) return n.longValue();
        return Long.parseLong(String.valueOf(v).trim());
    }

    public static Object firstValue(Map<String, Object> row, String... keys) {
        for (String k : keys) if (row.containsKey(k)) return row.get(k);
        for (Map.Entry<String, Object> e : row.entrySet()) {
            for (String k : keys) if (e.getKey().equalsIgnoreCase(k)) return e.getValue();
        }
        return null;
    }
}
