package com.lumiwall.backend.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.entity.Tag;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.mapper.TagMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * AI 能力服务：
 * - 配置环境变量 LUMIWALL_AI_API_KEY 后，调用 OpenAI 兼容接口（通义千问 / DeepSeek / OpenAI 等）完成语义解析与多模态识图；
 * - 未配置密钥或远端超时时，自动无缝降级至本地启发式规则，保证零密钥开箱可用。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private final CategoryMapper categoryMapper;
    private final TagMapper tagMapper;
    private final WallpaperAssembler assembler;
    private final ObjectMapper objectMapper;

    @Value("${lumiwall.ai.base-url:https://dashscope.aliyuncs.com/compatible-mode/v1}")
    private String baseUrl;

    @Value("${lumiwall.ai.api-key:}")
    private String apiKey;

    @Value("${lumiwall.ai.model:qwen-plus}")
    private String textModel;

    @Value("${lumiwall.ai.vision-model:qwen-vl-plus}")
    private String visionModel;

    @Value("${lumiwall.ai.timeout-ms:15000}")
    private int timeoutMs;

    public boolean isRemoteAiEnabled() {
        return apiKey != null && !apiKey.isBlank();
    }

    public Map<String, Object> aiSearch(String query) {
        List<Category> categories = categoryMapper.findAll();
        AiQuery parsed = parseQuerySmart(query == null ? "" : query, categories);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("color", parsed.color);
        data.put("category", parsed.category);
        data.put("minResolution", parsed.minResolution);
        data.put("keywords", parsed.keywords);
        data.put("provider", parsed.provider);
        return data;
    }

    public AiQuery parseQuerySmart(String q, List<Category> categories) {
        String clean = q == null ? "" : q.trim();
        if (!clean.isEmpty() && isRemoteAiEnabled()) {
            try {
                AiQuery remote = callRemoteAiSearch(clean, categories);
                if (remote != null) return remote;
            } catch (Exception ex) {
                log.warn("远端 AI 搜索解析失败，已自动降级为本地规则: {}", ex.getMessage());
            }
        }
        return parseAiQueryLocal(clean, categories);
    }

    public Map<String, Object> aiTagWallpaper(Long userId, MultipartFile file, String metadataJson) {
        assembler.requireCreator(userId);
        Map<String, Object> meta = assembler.parseMeta(metadataJson);
        List<Category> cats = categoryMapper.findAll();
        List<Tag> allTags = tagMapper.findAll();
        List<String> colors = assembler.normalizeColors(meta.get("colors"));

        if (isRemoteAiEnabled()) {
            try {
                Map<String, Object> remote = callRemoteAiVisionTag(file, meta, cats, allTags, colors);
                if (remote != null) return remote;
            } catch (Exception ex) {
                log.warn("远端 AI 识图失败，已自动降级为本地规则: {}", ex.getMessage());
            }
        }
        return tagWallpaperLocal(file, meta, cats, allTags, colors);
    }

    // ====================== 远端 OpenAI 兼容大模型调用 ======================

    private AiQuery callRemoteAiSearch(String query, List<Category> categories) throws Exception {
        String catNames = categories.stream().map(Category::getName).collect(Collectors.joining("、"));
        String systemPrompt = "你是桌面壁纸搜索引擎的意图解析器。只返回合法 JSON，不要输出 Markdown 代码块。"
                + "字段：color（可选值：蓝色/紫色/金色/绿色/红色/空字符串），category（可选值：" + catNames + "/空字符串），"
                + "minResolution（数字，0 或 2560 或 3840），keywords（字符串数组，最多4个中文关键词）。";

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", textModel);
        payload.put("temperature", 0.1);
        payload.put("messages", Arrays.asList(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", query)
        ));

        String content = postChatCompletion(payload);
        Map<String, Object> json = parseJsonBlock(content);
        if (json == null) return null;

        String color = WallpaperAssembler.text(json.get("color"));
        if (!Arrays.asList("蓝色", "紫色", "金色", "绿色", "红色").contains(color)) color = "";
        String cat = WallpaperAssembler.text(json.get("category"));
        boolean validCat = categories.stream().anyMatch(c -> c.getName().equals(cat));
        int minRes = 0;
        if (json.get("minResolution") instanceof Number n) minRes = n.intValue();
        List<String> keywords = new ArrayList<>();
        if (json.get("keywords") instanceof List<?> list) {
            for (Object item : list) {
                String k = WallpaperAssembler.text(item);
                if (!k.isEmpty() && keywords.size() < 4) keywords.add(k);
            }
        }
        return new AiQuery(color, validCat ? cat : "", minRes, keywords, "llm:" + textModel);
    }

    private Map<String, Object> callRemoteAiVisionTag(MultipartFile file, Map<String, Object> meta,
                                                      List<Category> cats, List<Tag> allTags,
                                                      List<String> colors) throws Exception {
        String catNames = cats.stream().map(Category::getName).collect(Collectors.joining("、"));
        String tagPool = allTags.stream().map(Tag::getName).limit(40).collect(Collectors.joining("、"));
        String prompt = "请分析这张桌面壁纸图片，严格输出 JSON（不要 Markdown 代码块）："
                + "{\"title\":\"4-16字中文优雅标题\",\"category\":\"从[" + catNames + "]中选一个\","
                + "\"tags\":[\"从[" + tagPool + "]中选2-4个\"],\"description\":\"40字以内意境描述\",\"risk\":\"低/中/高\"}";

        List<Object> userContent = new ArrayList<>();
        userContent.add(Map.of("type", "text", "text", prompt));
        if (file != null && !file.isEmpty() && file.getSize() <= 8L * 1024 * 1024) {
            String mime = file.getContentType() != null && file.getContentType().startsWith("image/")
                    ? file.getContentType() : "image/jpeg";
            String b64 = Base64.getEncoder().encodeToString(file.getBytes());
            userContent.add(Map.of("type", "image_url", "image_url", Map.of("url", "data:" + mime + ";base64," + b64)));
        } else {
            userContent.add(Map.of("type", "text", "text", "参考文件名：" + WallpaperAssembler.text(meta.get("name"))));
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", visionModel);
        payload.put("temperature", 0.3);
        payload.put("messages", List.of(Map.of("role", "user", "content", userContent)));

        String content = postChatCompletion(payload);
        Map<String, Object> json = parseJsonBlock(content);
        if (json == null) return null;

        String title = WallpaperAssembler.text(json.get("title"));
        if (title.length() < 2) title = "拾光画廊作品";
        String wantedCat = WallpaperAssembler.text(json.get("category"));
        Long categoryId = cats.stream().filter(c -> c.getName().equals(wantedCat)).map(Category::getId).findFirst()
                .orElse(cats.isEmpty() ? null : cats.get(0).getId());
        Map<String, String> existing = allTags.stream().collect(Collectors.toMap(Tag::getName, Tag::getName, (a, b) -> a));
        List<String> tags = new ArrayList<>();
        if (json.get("tags") instanceof List<?> list) {
            for (Object item : list) {
                String t = WallpaperAssembler.text(item);
                if (existing.containsKey(t) && !tags.contains(t) && tags.size() < 5) tags.add(t);
            }
        }
        String desc = WallpaperAssembler.text(json.get("description"));
        if (desc.isEmpty()) desc = "以柔和的光影与清晰的画面层次，呈现适合桌面欣赏的原创场景。";
        String risk = WallpaperAssembler.text(json.get("risk"));
        if (!Arrays.asList("低", "中", "高").contains(risk)) risk = "低";

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", title);
        data.put("categoryId", categoryId);
        data.put("tags", tags);
        data.put("colors", colors);
        data.put("description", desc);
        data.put("risk", risk);
        data.put("provider", "llm:" + visionModel);
        return data;
    }

    private String postChatCompletion(Map<String, Object> payload) throws Exception {
        String endpoint = baseUrl.replaceAll("/+$", "") + "/chat/completions";
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(timeoutMs))
                .build();
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .timeout(Duration.ofMillis(timeoutMs))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey.trim())
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("AI HTTP " + resp.statusCode());
        }
        JsonNode root = objectMapper.readTree(resp.body());
        return root.path("choices").path(0).path("message").path("content").asText("");
    }

    private Map<String, Object> parseJsonBlock(String text) {
        if (text == null || text.isBlank()) return null;
        String clean = text.trim();
        int start = clean.indexOf('{');
        int end = clean.lastIndexOf('}');
        if (start < 0 || end <= start) return null;
        try {
            return objectMapper.readValue(clean.substring(start, end + 1), new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            return null;
        }
    }

    // ====================== 本地启发式兜底与颜色匹配 ======================

    private Map<String, Object> tagWallpaperLocal(MultipartFile file, Map<String, Object> meta,
                                                  List<Category> cats, List<Tag> allTags, List<String> colors) {
        String name = WallpaperAssembler.text(meta.get("name"));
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
        final String wantedCategory = categoryName;
        Long categoryId = cats.stream().filter(c -> c.getName().equals(wantedCategory)).map(Category::getId).findFirst()
                .orElse(cats.isEmpty() ? null : cats.get(0).getId());
        Map<String, String> existing = allTags.stream().collect(Collectors.toMap(Tag::getName, Tag::getName, (a, b) -> a));
        List<String> tags = tagNames.stream().filter(existing::containsKey).collect(Collectors.toList());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", title);
        data.put("categoryId", categoryId);
        data.put("tags", tags);
        data.put("colors", colors);
        data.put("description", "以柔和的光影与清晰的画面层次，呈现适合桌面欣赏的原创场景。");
        data.put("risk", "低");
        data.put("provider", "local-heuristic");
        return data;
    }

    public AiQuery parseAiQueryLocal(String q, List<Category> categories) {
        String lower = (q == null ? "" : q).trim().toLowerCase(Locale.ROOT);
        String color = "";
        String[][] colorWords = {
                {"蓝色", "蓝", "青", "海", "海洋"},
                {"紫色", "紫", "霓虹", "薰衣草"},
                {"金色", "金色", "暖黄", "日出"},
                {"绿色", "绿色", "森林"},
                {"红色", "红", "赤", "橙", "粉", "樱"}
        };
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
        String normalized = lower.replace("程序员", "编程").replace("程序开发", "编程");
        List<String> keywords = new ArrayList<>();
        for (String w : Arrays.asList("星空", "极简", "科技", "夜景", "森林", "海洋", "日出", "几何", "编程", "动漫", "动物", "治愈", "国风")) {
            if (normalized.contains(w.toLowerCase(Locale.ROOT))) keywords.add(w);
        }
        return new AiQuery(color, category, minResolution, keywords, "local-heuristic");
    }

    public boolean matchesColor(List<String> colors, String colorName) {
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
        if (hex == null || !WallpaperAssembler.HEX.matcher(hex).matches()) return 0;
        int n = Integer.parseInt(hex.substring(1), 16);
        double r = ((n >> 16) & 255) / 255.0, g = ((n >> 8) & 255) / 255.0, b = (n & 255) / 255.0;
        double max = Math.max(r, Math.max(g, b)), min = Math.min(r, Math.min(g, b)), d = max - min;
        if (d == 0) return 0;
        double h = max == r ? (g - b) / d + (g < b ? 6 : 0) : max == g ? (b - r) / d + 2 : (r - g) / d + 4;
        return (h * 60) % 360;
    }

    public static class AiQuery {
        public final String color;
        public final String category;
        public final int minResolution;
        public final List<String> keywords;
        public final String provider;

        public AiQuery(String color, String category, int minResolution, List<String> keywords, String provider) {
            this.color = color;
            this.category = category;
            this.minResolution = minResolution;
            this.keywords = keywords;
            this.provider = provider;
        }
    }
}
