package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.MultipartJson;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.service.StudioService;
import com.lumiwall.backend.util.JwtUtil;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/wallpapers")
@RequiredArgsConstructor
public class WallpaperController {

    private final StudioService studioService;
    private final JwtUtil jwtUtil;

    @GetMapping
    public Result<Map<String, Object>> list(@RequestParam(required = false) String q,
                                            @RequestParam(required = false) String category,
                                            @RequestParam(required = false) String color,
                                            @RequestParam(required = false) String tags,
                                            @RequestParam(required = false, name = "tags[]") List<String> bracketTags,
                                            @RequestParam(required = false) String resolution,
                                            @RequestParam(required = false) String sort,
                                            @RequestParam(required = false) String mode) {
        String tagParam = tags;
        if (bracketTags != null && !bracketTags.isEmpty()) tagParam = String.join(",", bracketTags);
        return Result.ok(studioService.listWallpapers(q, category, color, tagParam, resolution, sort, mode));
    }

    @GetMapping("/{id}")
    public Result<WallpaperVO> detail(@PathVariable Long id,
                                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        return Result.ok(studioService.getWallpaper(id, optionalUserId(authorization)));
    }

    @PostMapping
    @LoginRequired
    public Result<WallpaperVO> create(MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok("投稿成功，等待管理员审核", studioService.createWallpaper(UserContext.userId(), file, metadata));
    }

    @PutMapping("/{id}")
    @LoginRequired
    public Result<WallpaperVO> update(@PathVariable Long id,
                                      MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok("作品已重新提交审核", studioService.updateWallpaper(UserContext.userId(), id, file, metadata));
    }

    @DeleteMapping("/{id}")
    @LoginRequired
    public Result<Boolean> delete(@PathVariable Long id) {
        return Result.ok(studioService.deleteOwnWallpaper(UserContext.userId(), id));
    }

    @PostMapping("/{id}/favorite")
    @LoginRequired
    public Result<Boolean> favorite(@PathVariable Long id) {
        return Result.ok(studioService.favorite(UserContext.userId(), id, true));
    }

    @DeleteMapping("/{id}/favorite")
    @LoginRequired
    public Result<Boolean> unfavorite(@PathVariable Long id) {
        return Result.ok(studioService.favorite(UserContext.userId(), id, false));
    }

    @PostMapping("/{id}/download")
    @LoginRequired
    public Result<Map<String, Object>> download(@PathVariable Long id) {
        return Result.ok(studioService.download(UserContext.userId(), id));
    }

    @PostMapping("/{id}/report")
    @LoginRequired
    public Result<Boolean> report(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        return Result.ok(studioService.report(UserContext.userId(), id, body == null ? Collections.emptyMap() : body));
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
