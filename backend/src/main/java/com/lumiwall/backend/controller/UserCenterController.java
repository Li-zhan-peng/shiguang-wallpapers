package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.service.InteractionService;
import com.lumiwall.backend.service.WallpaperService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 个人中心接口：改密、我的作品、我的收藏、我的下载、站内提醒。 */
@Tag(name = "个人中心")
@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@LoginRequired
public class UserCenterController {

    private final WallpaperService wallpaperService;
    private final InteractionService interactionService;

    @PutMapping("/password")
    public Result<Boolean> changePassword(@RequestBody Map<String, Object> body) {
        return Result.ok("密码已修改", interactionService.changePassword(UserContext.userId(), body));
    }

    @GetMapping("/works")
    public Result<List<WallpaperVO>> works() {
        return Result.ok(wallpaperService.myWorks(UserContext.userId()));
    }

    @GetMapping("/favorites")
    public Result<List<Map<String, Object>>> favorites() {
        return Result.ok(interactionService.myFavorites(UserContext.userId()));
    }

    @GetMapping("/downloads")
    public Result<List<Map<String, Object>>> downloads() {
        return Result.ok(interactionService.myDownloads(UserContext.userId()));
    }

    @GetMapping("/notifications")
    public Result<Map<String, Object>> notifications() {
        return Result.ok(interactionService.myNotifications(UserContext.userId()));
    }

    @PutMapping("/notifications/read")
    public Result<Boolean> markNotificationsRead() {
        return Result.ok("已全部标为已读", interactionService.markNotificationsRead(UserContext.userId()));
    }
}
