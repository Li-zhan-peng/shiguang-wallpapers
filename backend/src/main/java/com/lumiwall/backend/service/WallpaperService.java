package com.lumiwall.backend.service;

import com.github.pagehelper.PageHelper;
import com.github.pagehelper.PageInfo;
import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.entity.Tag;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.TagMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** 壁纸核心业务服务：SQL 筛选分页、详情、投稿、驳回重提、删除。 */
@Service
@RequiredArgsConstructor
public class WallpaperService {

    private final PlatformMapper platformMapper;
    private final UserMapper userMapper;
    private final CategoryMapper categoryMapper;
    private final TagMapper tagMapper;
    private final FileStorageService fileStorageService;
    private final WallpaperAssembler assembler;
    private final AiService aiService;

    public Map<String, Object> listWallpapers(String q, String category, String color, String tags,
                                              String resolution, String sort, String mode,
                                              Integer page, Integer pageSize) {
        List<Category> categories = categoryMapper.findAll();
        boolean hasPaging = page != null || pageSize != null;
        int p = page == null || page < 1 ? 1 : page;
        int ps = pageSize == null || pageSize < 1 ? 12 : Math.min(pageSize, 100);

        Long categoryId = parseOptionalLong(category);
        Integer exactRes = parseOptionalInt(resolution);
        Integer minRes = null;
        String effectiveColor = color == null ? "" : color.trim();
        String sqlKeyword = q == null ? "" : q.trim();

        List<String> wantedTags = new ArrayList<>();
        if (tags != null && !tags.isBlank()) {
            for (String t : tags.split(",")) if (!t.trim().isEmpty()) wantedTags.add(t.trim());
        }

        AiService.AiQuery aiQuery = null;
        if ("ai".equalsIgnoreCase(mode) && !sqlKeyword.isEmpty()) {
            aiQuery = aiService.parseQuerySmart(sqlKeyword, categories);
            if (aiQuery.minResolution > 0) minRes = aiQuery.minResolution;
            if (!aiQuery.color.isEmpty() && effectiveColor.isEmpty()) effectiveColor = aiQuery.color;
            if (!aiQuery.category.isEmpty() && categoryId == null) {
                for (Category c : categories) {
                    if (c.getName().equals(aiQuery.category)) {
                        categoryId = c.getId();
                        break;
                    }
                }
            }
            // 有结构化意图时不再把整句自然语言塞进 SQL LIKE，否则会漏检
            if (!aiQuery.color.isEmpty() || !aiQuery.category.isEmpty()
                    || !aiQuery.keywords.isEmpty() || aiQuery.minResolution > 0) {
                sqlKeyword = "";
            }
        }

        boolean needsPostFilter = !effectiveColor.isEmpty() || (aiQuery != null && !aiQuery.keywords.isEmpty());
        String normalizedSort = "downloads".equalsIgnoreCase(sort) ? "downloads"
                : "favorites".equalsIgnoreCase(sort) ? "favorites" : "latest";

        List<WallpaperVO> items;
        long total;
        if (!needsPostFilter) {
            if (hasPaging) {
                PageHelper.startPage(p, ps);
            }
            List<Wallpaper> rows = platformMapper.queryApprovedWallpapers(
                    categoryId, exactRes, minRes, sqlKeyword, wantedTags, wantedTags.size(), normalizedSort);
            if (hasPaging) {
                PageInfo<Wallpaper> pageInfo = new PageInfo<>(rows);
                total = pageInfo.getTotal();
                items = assembler.toVOs(pageInfo.getList());
            } else {
                total = rows.size();
                items = assembler.toVOs(rows);
            }
        } else {
            // SQL 先做分类/标签/分辨率/排序预筛，再对 JSON 主色与 AI 多关键词做精确过滤与分页
            List<Wallpaper> candidates = platformMapper.queryApprovedWallpapers(
                    categoryId, exactRes, minRes, sqlKeyword, wantedTags, wantedTags.size(), normalizedSort);
            List<WallpaperVO> allVOs = assembler.toVOs(candidates);
            List<WallpaperVO> filtered = new ArrayList<>();
            for (WallpaperVO w : allVOs) {
                if (!effectiveColor.isEmpty() && !aiService.matchesColor(w.getColors(), effectiveColor)) continue;
                if (aiQuery != null && !aiQuery.keywords.isEmpty()) {
                    String hay = (w.getTitle() + " " + w.getCategoryName() + " " + String.join(" ", w.getTags()))
                            .toLowerCase(Locale.ROOT);
                    if (!aiQuery.keywords.stream().allMatch(k -> hay.contains(k.toLowerCase(Locale.ROOT)))) continue;
                }
                filtered.add(w);
            }
            total = filtered.size();
            if (hasPaging) {
                int from = Math.min((p - 1) * ps, filtered.size());
                int to = Math.min(from + ps, filtered.size());
                items = filtered.subList(from, to);
            } else {
                items = filtered;
            }
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("items", items);
        data.put("total", total);
        data.put("page", p);
        data.put("pageSize", hasPaging ? ps : Math.max(items.size(), 1));
        data.put("categories", categories);
        data.put("tags", tagMapper.findAll());
        return data;
    }

    public WallpaperVO getWallpaper(Long id, Long requesterId) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) {
            User requester = requesterId == null ? null : userMapper.findById(requesterId);
            boolean allowed = requester != null && ("admin".equals(requester.getRole()) || Objects.equals(w.getAuthorId(), requesterId));
            if (!allowed) throw new BusinessException(404, "壁纸不存在");
        }
        return assembler.toVO(w);
    }

    public List<WallpaperVO> myWorks(Long userId) {
        return assembler.toVOs(platformMapper.listWallpapersByAuthor(userId));
    }

    public FileStorageService.OriginalFile loadWallpaperFile(Long id, Long requesterId) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) {
            boolean allowed = false;
            if (requesterId != null) {
                User u = userMapper.findById(requesterId);
                allowed = u != null && ("admin".equals(u.getRole()) || Objects.equals(w.getAuthorId(), requesterId));
            }
            if (!allowed) throw new BusinessException(403, "壁纸当前不可下载");
        }
        return fileStorageService.loadOriginalFile(w);
    }

    @Transactional
    public WallpaperVO createWallpaper(Long userId, MultipartFile file, String metadataJson) {
        assembler.requireCreator(userId);
        Map<String, Object> meta = assembler.parseMeta(metadataJson);
        String title = requiredTitle(meta);
        String description = optionalText(meta.get("description"), 300, "作品简介不能超过 300 字");
        if (!WallpaperAssembler.isTrue(meta.get("declared"))) throw new BusinessException(400, "请确认作品原创或授权声明");
        Category category = requireCategory(meta.get("categoryId"));
        List<String> tags = parseTagNames(meta.get("tags"));
        List<String> colors = assembler.normalizeColors(meta.get("colors"));
        FileStorageService.StoredFile stored = fileStorageService.storeFile(file);

        Wallpaper w = new Wallpaper();
        applyUploadedBase(w, title, description, category.getId(), colors, meta.get("aiSuggestion"), stored);
        w.setAuthorId(userId);
        try {
            platformMapper.insertWallpaper(w);
            bindTags(w.getId(), tags);
        } catch (RuntimeException ex) {
            fileStorageService.deleteStoredUrl(stored.coverUrl);
            if (!Objects.equals(stored.coverUrl, stored.originalUrl)) {
                fileStorageService.deleteStoredUrl(stored.originalUrl);
            }
            throw ex;
        }
        return assembler.toVO(assembler.requireWallpaper(w.getId()));
    }

    @Transactional
    public WallpaperVO updateWallpaper(Long userId, Long id, MultipartFile file, String metadataJson) {
        assembler.requireCreator(userId);
        Wallpaper existing = assembler.requireWallpaper(id);
        if (!Objects.equals(existing.getAuthorId(), userId)) throw new BusinessException(403, "只能修改自己的作品");
        if (!"rejected".equals(existing.getStatus())) throw new BusinessException(409, "仅可修改自己的驳回作品");

        Map<String, Object> meta = assembler.parseMeta(metadataJson);
        String title = requiredTitle(meta);
        String description = optionalText(meta.get("description"), 300, "作品简介不能超过 300 字");
        if (!WallpaperAssembler.isTrue(meta.get("declared"))) throw new BusinessException(400, "请确认作品原创或授权声明");
        Category category = requireCategory(meta.get("categoryId"));
        List<String> tags = parseTagNames(meta.get("tags"));
        List<String> colors = assembler.normalizeColors(meta.get("colors"));

        FileStorageService.StoredFile stored = file != null && !file.isEmpty() ? fileStorageService.storeFile(file) : null;
        String oldCover = existing.getCover();
        String oldOriginal = existing.getOriginal();
        if (stored == null) {
            existing.setTitle(title);
            existing.setDescription(description);
            existing.setCategoryId(category.getId());
            existing.setColors(assembler.writeJson(colors));
            existing.setAiSuggestion(meta.get("aiSuggestion") == null ? null : assembler.writeJson(meta.get("aiSuggestion")));
        } else {
            applyUploadedBase(existing, title, description, category.getId(), colors, meta.get("aiSuggestion"), stored);
        }
        try {
            platformMapper.resubmitWallpaper(existing);
            platformMapper.deleteWallpaperTags(id);
            bindTags(id, tags);
        } catch (RuntimeException ex) {
            if (stored != null) {
                fileStorageService.deleteStoredUrl(stored.coverUrl);
                if (!Objects.equals(stored.coverUrl, stored.originalUrl)) {
                    fileStorageService.deleteStoredUrl(stored.originalUrl);
                }
            }
            throw ex;
        }
        if (stored != null) {
            fileStorageService.deleteStoredUrl(oldCover);
            if (!Objects.equals(oldCover, oldOriginal)) fileStorageService.deleteStoredUrl(oldOriginal);
        }
        return assembler.toVO(assembler.requireWallpaper(id));
    }

    @Transactional
    public boolean deleteOwnWallpaper(Long userId, Long id) {
        assembler.requireCreator(userId);
        Wallpaper w = assembler.requireWallpaper(id);
        if (!Objects.equals(w.getAuthorId(), userId)) throw new BusinessException(403, "只能删除自己的作品");
        if (!"rejected".equals(w.getStatus()) && !"offline".equals(w.getStatus())) {
            throw new BusinessException(409, "当前作品不可删除");
        }
        assembler.removeWallpaper(w);
        return true;
    }

    private void applyUploadedBase(Wallpaper w, String title, String description, Long categoryId,
                                   List<String> colors, Object aiSuggestion, FileStorageService.StoredFile stored) {
        w.setTitle(title);
        w.setDescription(description);
        w.setCategoryId(categoryId);
        w.setCover(stored.coverUrl);
        w.setOriginal(stored.originalUrl);
        w.setWidth(stored.width);
        w.setHeight(stored.height);
        w.setResolution(stored.width + "×" + stored.height);
        w.setColors(assembler.writeJson(colors));
        w.setFileSize(stored.size);
        w.setFileFormat(stored.format);
        w.setAiSuggestion(aiSuggestion == null ? null : assembler.writeJson(aiSuggestion));
    }

    private void bindTags(Long wallpaperId, List<String> tagNames) {
        for (String name : tagNames) {
            Tag tag = tagMapper.findByName(name);
            if (tag == null) {
                tag = new Tag();
                tag.setName(name);
                tagMapper.insert(tag);
            }
            platformMapper.insertWallpaperTag(wallpaperId, tag.getId());
        }
    }

    private String requiredTitle(Map<String, Object> meta) {
        String title = WallpaperAssembler.text(meta.get("title"));
        if (title.length() < 2 || title.length() > 40) throw new BusinessException(400, "作品标题需为 2-40 个字符");
        return title;
    }

    private String optionalText(Object value, int max, String message) {
        String s = WallpaperAssembler.text(value);
        if (s.length() > max) throw new BusinessException(400, message);
        return s;
    }

    private Category requireCategory(Object categoryId) {
        if (categoryId == null || WallpaperAssembler.text(categoryId).isEmpty()) throw new BusinessException(400, "请选择分类");
        try {
            Category category = categoryMapper.findById(WallpaperAssembler.toLong(categoryId));
            if (category == null) throw new BusinessException(400, "所选分类不存在");
            return category;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(400, "分类 ID 不合法");
        }
    }

    private List<String> parseTagNames(Object raw) {
        Set<String> names = new LinkedHashSet<>();
        if (raw instanceof Collection<?> col) {
            for (Object item : col) {
                String n = WallpaperAssembler.text(item);
                if (!n.isEmpty()) names.add(n);
            }
        }
        if (names.size() > 5) throw new BusinessException(400, "标签最多选择 5 个");
        for (String n : names) if (n.length() > 24) throw new BusinessException(400, "单个标签不能超过 24 字");
        return new ArrayList<>(names);
    }

    private Long parseOptionalLong(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return Long.valueOf(s.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Integer parseOptionalInt(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            return Integer.valueOf(s.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
