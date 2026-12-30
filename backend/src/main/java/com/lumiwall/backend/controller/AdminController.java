package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.AdminRequired;
import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.AuditLog;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.mapper.UserMapper;
import com.lumiwall.backend.service.StudioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 后台管理接口（分类、标签在 AdminCategoryController / AdminTagController）。 */
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@AdminRequired
public class AdminController {

    private final StudioService studioService;
    private final UserMapper userMapper;

    @GetMapping("/dashboard")
    public Result<Map<String, Object>> dashboard() {
        return Result.ok(studioService.dashboard());
    }

    @GetMapping("/reviews")
    public Result<List<WallpaperVO>> reviews() {
        return Result.ok(studioService.adminReviews());
    }

    @GetMapping("/audits")
    public Result<List<AuditLog>> audits() {
        return Result.ok(studioService.adminAudits());
    }

    @PutMapping("/wallpapers/{id}/audit")
    public Result<WallpaperVO> audit(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("审核完成", studioService.audit(UserContext.userId(), adminName(), id, body));
    }

    @GetMapping("/wallpapers")
    public Result<List<WallpaperVO>> wallpapers() {
        return Result.ok(studioService.adminWallpapers());
    }

    @PutMapping("/wallpapers/{id}")
    public Result<WallpaperVO> updateWallpaper(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok(studioService.adminSetWallpaperStatus(UserContext.userId(), adminName(), id, body));
    }

    @DeleteMapping("/wallpapers/{id}")
    public Result<Boolean> deleteWallpaper(@PathVariable Long id) {
        return Result.ok(studioService.adminDeleteWallpaper(id));
    }

    @GetMapping("/users")
    public Result<List<UserVO>> users() {
        return Result.ok(studioService.adminUsers());
    }

    @PostMapping("/users")
    public Result<UserVO> createUser(@RequestBody Map<String, Object> body) {
        return Result.ok("用户新增成功", studioService.adminCreateUser(body));
    }

    @PutMapping("/users/{id}")
    public Result<UserVO> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("用户修改成功", studioService.adminUpdateUser(id, body));
    }

    @DeleteMapping("/users/{id}")
    public Result<Boolean> deleteUser(@PathVariable Long id) {
        return Result.ok(studioService.adminDeleteUser(id));
    }

    @GetMapping("/reports")
    public Result<List<Report>> reports() {
        return Result.ok(studioService.adminReports());
    }

    @PutMapping("/reports/{id}")
    public Result<Report> handleReport(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("举报已处理", studioService.adminHandleReport(UserContext.userId(), adminName(), id, body));
    }

    private String adminName() {
        User user = userMapper.findById(UserContext.userId());
        if (user == null) throw new BusinessException(401, "用户不存在");
        return user.getNickname();
    }
}
