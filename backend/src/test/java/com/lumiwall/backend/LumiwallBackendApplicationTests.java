package com.lumiwall.backend;

import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.ResultCode;
import com.lumiwall.backend.common.SensitiveWordFilter;
import com.lumiwall.backend.service.FileStorageService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LumiwallBackendApplicationTests {

    @Test
    @DisplayName("敏感词过滤器能识别带空格或标点的违规词并放行正常评论")
    void sensitiveWordFilterWorks() {
        SensitiveWordFilter filter = new SensitiveWordFilter();
        assertNotNull(filter.findViolation("加微信 刷单-兼职 日结"));
        assertNull(filter.findViolation("构图非常治愈，色调很适合暗色桌面！"));
    }

    @Test
    @DisplayName("ResultCode 状态码枚举与统一 Result 响应封装一致")
    void resultCodeWorksWithResult() {
        Result<String> ok = Result.ok("hello");
        assertEquals(200, ok.getCode());
        assertEquals("成功", ok.getMessage());
        assertEquals("hello", ok.getData());

        Result<Void> err = Result.error(ResultCode.UNAUTHORIZED);
        assertEquals(401, err.getCode());
        assertEquals("请先登录", err.getMessage());
    }

    @Test
    @DisplayName("图片存储保留原始字节无损落盘并直接返回原图 URL")
    void storeFilePreservesOriginalBytes(@TempDir Path tempDir) throws Exception {
        FileStorageService storage = new FileStorageService();
        ReflectionTestUtils.setField(storage, "uploadDir", tempDir.toString());

        BufferedImage img = new BufferedImage(1280, 720, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(new Color(20, 60, 120));
        g.fillRect(0, 0, 1280, 720);
        g.dispose();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", out);
        byte[] originalBytes = out.toByteArray();

        MockMultipartFile file = new MockMultipartFile("file", "demo.jpg", "image/jpeg", originalBytes);
        FileStorageService.StoredFile stored = storage.storeFile(file);

        assertEquals(1280, stored.width);
        assertEquals(720, stored.height);
        assertEquals("JPEG", stored.format);
        assertEquals(stored.originalUrl, stored.coverUrl, "精简缩略图后 coverUrl 直接复用原图 URL");

        String origName = stored.originalUrl.substring("/api/uploads/".length());
        byte[] savedOrig = Files.readAllBytes(tempDir.resolve(origName));
        assertArrayEquals(originalBytes, savedOrig, "原图必须逐字节无损保存");
    }
}
