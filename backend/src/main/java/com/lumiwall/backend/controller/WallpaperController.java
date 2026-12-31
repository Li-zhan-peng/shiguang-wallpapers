package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.MultipartJson;
import com.lumiwall.backend.common.RateLimit;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.service.CommentService;
import com.lumiwall.backend.service.FileStorageService;
import com.lumiwall.backend.service.InteractionService;
import com.lumiwall.backend.service.WallpaperService;
import com.lumiwall.backend.util.JwtUtil;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/wallpapers")
@RequiredArgsConstructor
public class WallpaperController {

    private final WallpaperService wallpaperService;
    private final InteractionService interactionService;
    private final CommentService commentService;
    private final JwtUtil jwtUtil;

    @GetMapping
    public Result<Map<String, Object>> list(@RequestParam(required = false) String q,
                                            @RequestParam(required = false) String category,
                                            @RequestParam(required = false) String color,
                                            @RequestParam(required = false) String tags,
                                            @RequestParam(required = false, name = "tags[]") List<String> bracketTags,
                                            @RequestParam(required = false) String resolution,
                                            @RequestParam(required = false) String sort,
                                            @RequestParam(required = false) String mode,
                                            @RequestParam(required = false) Integer page,
                                            @RequestParam(required = false) Integer pageSize) {
        String tagParam = tags;
        if (bracketTags != null && !bracketTags.isEmpty()) tagParam = String.join(",", bracketTags);
        return Result.ok(wallpaperService.listWallpapers(q, category, color, tagParam, resolution, sort, mode, page, pageSize));
    }

    @GetMapping("/{id}")
    public Result<WallpaperVO> detail(@PathVariable Long id,
                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        return Result.ok(wallpaperService.getWallpaper(id, optionalUserId(authorization)));
    }

    @PostMapping
    @LoginRequired
    public Result<WallpaperVO> create(MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok("投稿成功，等待管理员审核", wallpaperService.createWallpaper(UserContext.userId(), file, metadata));
    }

    @PutMapping("/{id}")
    @LoginRequired
    public Result<WallpaperVO> update(@PathVariable Long id,
                                      MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok("作品已重新提交审核", wallpaperService.updateWallpaper(UserContext.userId(), id, file, metadata));
    }

    @DeleteMapping("/{id}")
    @LoginRequired
    public Result<Boolean> delete(@PathVariable Long id) {
        return Result.ok(wallpaperService.deleteOwnWallpaper(UserContext.userId(), id));
    }

    @PostMapping("/{id}/favorite")
    @LoginRequired
    public Result<Boolean> favorite(@PathVariable Long id) {
        return Result.ok(interactionService.favorite(UserContext.userId(), id, true));
    }

    @DeleteMapping("/{id}/favorite")
    @LoginRequired
    public Result<Boolean> unfavorite(@PathVariable Long id) {
        return Result.ok(interactionService.favorite(UserContext.userId(), id, false));
    }

    @PostMapping("/{id}/download")
    @LoginRequired
    public Result<Map<String, Object>> download(@PathVariable Long id) {
        return Result.ok(interactionService.download(UserContext.userId(), id));
    }

    /** 原图字节流直下（不做任何重编码或缩放）。 */
    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id,
                                                 @RequestHeader(value = "Authorization", required = false) String authorization) {
        FileStorageService.OriginalFile file = wallpaperService.loadWallpaperFile(id, optionalUserId(authorization));
        FileSystemResource resource = new FileSystemResource(file.path);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.filename, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .contentLength(resource.getFile().length())
                .body(resource);
    }

    @PostMapping("/{id}/report")
    @LoginRequired
    @RateLimit(key = "wallpaper_report", limit = 6, windowSeconds = 60)
    public Result<Boolean> report(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return Result.ok(interactionService.report(UserContext.userId(), id, body == null ? Collections.emptyMap() : body));
    }

    // ---------- 评论（分页 + 楼中楼 + 敏感词过滤 + 举报） ----------
    @GetMapping("/{id}/comments")
    public Result<Map<String, Object>> comments(@PathVariable Long id,
                                                @RequestParam(required = false, defaultValue = "1") Integer page,
                                                @RequestParam(required = false, defaultValue = "10") Integer pageSize) {
        return Result.ok(commentService.listComments(id, page, pageSize));
    }

    @PostMapping("/{id}/comments")
    @LoginRequired
    @RateLimit(key = "wallpaper_comment", limit = 15, windowSeconds = 60)
    public Result<Map<String, Object>> addComment(@PathVariable Long id,
                                                  @RequestBody(required = false) Map<String, Object> body) {
        return Result.ok("评论已发布", commentService.addComment(UserContext.userId(), id, body == null ? Collections.emptyMap() : body));
    }

    @DeleteMapping("/{id}/comments/{commentId}")
    @LoginRequired
    public Result<Boolean> deleteComment(@PathVariable Long id, @PathVariable Long commentId) {
        return Result.ok("评论已删除", commentService.deleteComment(UserContext.userId(), id, commentId));
    }

    @PostMapping("/{id}/comments/{commentId}/report")
    @LoginRequired
    @RateLimit(key = "comment_report", limit = 6, windowSeconds = 60)
    public Result<Boolean> reportComment(@PathVariable Long id,
                                         @PathVariable Long commentId,
                                         @RequestBody(required = false) Map<String, Object> body) {
        return Result.ok("评论举报已提交", commentService.reportComment(
                UserContext.userId(), id, commentId, body == null ? Collections.emptyMap() : body));
    }

    private Long optionalUserId(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) return null;
        try {
            Claims claims = jwtUtil.parse(authorization.substring(7).trim());
            return Long.valueOf(claims.getSubject());
        } catch (Exception e) {
            return null;
        }
    }
}
