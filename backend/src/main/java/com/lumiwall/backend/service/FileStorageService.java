package com.lumiwall.backend.service;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.entity.Wallpaper;
import lombok.extern.slf4j.Slf4j;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.UUID;

/** 图片校验、无损原图存储与缩略图生成服务。 */
@Slf4j
@Service
public class FileStorageService {

    public static final long MAX_FILE_SIZE = 20L * 1024 * 1024;

    @Value("${lumiwall.upload-dir:./uploads}")
    private String uploadDir;

    @Value("${lumiwall.thumbnail.enabled:true}")
    private boolean thumbnailEnabled;

    @Value("${lumiwall.thumbnail.width:640}")
    private int thumbnailWidth;

    @Value("${lumiwall.thumbnail.quality:0.85}")
    private double thumbnailQuality;

    public StoredFile storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BusinessException(400, "请选择图片");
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
        String baseName = UUID.randomUUID().toString().replace("-", "");
        String originalFilename = baseName + "." + ext;
        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(dir);
            // 原图按原始字节落盘，零重编码、零画质损失
            Files.write(dir.resolve(originalFilename), bytes);
        } catch (Exception e) {
            throw new BusinessException(500, "图片保存失败");
        }

        String originalUrl = "/api/uploads/" + originalFilename;
        String coverUrl = originalUrl;

        // 为列表页额外生成 640px 缩略图，加快首屏加载，不影响原图下载
        if (thumbnailEnabled && width > thumbnailWidth && !"WEBP".equals(format)) {
            String thumbFilename = "thumb_" + baseName + ".jpg";
            Path thumbTarget = dir.resolve(thumbFilename);
            try {
                Thumbnails.of(new ByteArrayInputStream(bytes))
                        .width(thumbnailWidth)
                        .keepAspectRatio(true)
                        .outputFormat("jpg")
                        .outputQuality(thumbnailQuality)
                        .toFile(thumbTarget.toFile());
                if (Files.exists(thumbTarget) && Files.size(thumbTarget) > 0) {
                    coverUrl = "/api/uploads/" + thumbFilename;
                }
            } catch (Exception ex) {
                log.warn("生成缩略图失败，已自动回退使用原图: {}", ex.getMessage());
                deleteIfExists(thumbTarget);
            }
        }

        StoredFile sf = new StoredFile();
        sf.coverUrl = coverUrl;
        sf.originalUrl = originalUrl;
        sf.format = format;
        sf.width = width;
        sf.height = height;
        sf.size = BigDecimal.valueOf(bytes.length).divide(BigDecimal.valueOf(1048576), 2, RoundingMode.HALF_UP);
        return sf;
    }

    public OriginalFile loadOriginalFile(Wallpaper w) {
        String url = w.getOriginal();
        if (url == null || !url.startsWith("/api/uploads/")) {
            throw new BusinessException(404, "原图文件不存在");
        }
        String filename = url.substring("/api/uploads/".length());
        if (filename.contains("/") || filename.contains("\\") || filename.contains("..")) {
            throw new BusinessException(400, "非法文件路径");
        }
        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Path target = dir.resolve(filename).normalize();
        if (!target.startsWith(dir) || !Files.exists(target)) {
            throw new BusinessException(404, "原图文件不存在");
        }
        String ext = "JPEG".equalsIgnoreCase(w.getFileFormat())
                ? "jpg"
                : String.valueOf(w.getFileFormat()).toLowerCase(Locale.ROOT);
        String mime = "jpg".equals(ext) ? "image/jpeg"
                : "png".equals(ext) ? "image/png"
                : "webp".equals(ext) ? "image/webp"
                : "application/octet-stream";
        String safeTitle = (w.getTitle() == null ? "lumiwall" : w.getTitle())
                .replaceAll("[\\\\/:*?\"<>|]+", "_")
                .trim();
        if (safeTitle.isEmpty()) safeTitle = "lumiwall_" + w.getId();
        return new OriginalFile(target, mime, safeTitle + "_" + w.getResolution() + "." + ext);
    }

    public void deleteStoredUrl(String url) {
        if (url == null || !url.startsWith("/api/uploads/")) return;
        String filename = url.substring("/api/uploads/".length());
        if (filename.contains("/") || filename.contains("\\") || filename.contains("..")) return;
        Path dir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Path target = dir.resolve(filename).normalize();
        if (target.startsWith(dir)) {
            deleteIfExists(target);
        }
    }

    public String detectFormat(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "JPEG";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) return "PNG";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "WEBP";
        return null;
    }

    private void deleteIfExists(Path p) {
        try {
            Files.deleteIfExists(p);
        } catch (Exception ignored) {
        }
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
            String fourcc = new String(b, 12, 4, StandardCharsets.US_ASCII);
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

    public static class StoredFile {
        public String coverUrl;
        public String originalUrl;
        public String format;
        public int width;
        public int height;
        public BigDecimal size;
    }

    public static class OriginalFile {
        public final Path path;
        public final String contentType;
        public final String filename;

        public OriginalFile(Path path, String contentType, String filename) {
            this.path = path;
            this.contentType = contentType;
            this.filename = filename;
        }
    }
}
