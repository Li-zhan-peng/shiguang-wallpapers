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
import com.lumiwall.backend.service.AdminService;
import com.lumiwall.backend.service.CommentService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 后台管理接口（分类、标签在 AdminCategoryController / AdminTagController）。 */
@Tag(name = "管理后台")
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@AdminRequired
public class AdminController {

    private final AdminService adminService;
    private final CommentService commentService;
    private final UserMapper userMapper;

    @GetMapping("/dashboard")
    public Result<Map<String, Object>> dashboard() {
        return Result.ok(adminService.dashboard());
    }

    @GetMapping("/reviews")
    public Result<List<WallpaperVO>> reviews() {
        return Result.ok(adminService.adminReviews());
    }

    @GetMapping("/audits")
    public Result<List<AuditLog>> audits() {
        return Result.ok(adminService.adminAudits());
    }

    @PutMapping("/wallpapers/{id}/audit")
    public Result<WallpaperVO> audit(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("审核完成", adminService.audit(UserContext.userId(), adminName(), id, body));
    }

    @GetMapping("/wallpapers")
    public Result<List<WallpaperVO>> wallpapers() {
        return Result.ok(adminService.adminWallpapers());
    }

    @PutMapping("/wallpapers/{id}")
    public Result<WallpaperVO> updateWallpaper(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok(adminService.adminSetWallpaperStatus(UserContext.userId(), adminName(), id, body));
    }

    @DeleteMapping("/wallpapers/{id}")
    public Result<Boolean> deleteWallpaper(@PathVariable Long id) {
        return Result.ok(adminService.adminDeleteWallpaper(id));
    }

    @GetMapping("/users")
    public Result<List<UserVO>> users() {
        return Result.ok(adminService.adminUsers());
    }

    @PostMapping("/users")
    public Result<UserVO> createUser(@RequestBody Map<String, Object> body) {
        return Result.ok("用户新增成功", adminService.adminCreateUser(body));
    }

    @PutMapping("/users/{id}")
    public Result<UserVO> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("用户修改成功", adminService.adminUpdateUser(id, body));
    }

    @DeleteMapping("/users/{id}")
    public Result<Boolean> deleteUser(@PathVariable Long id) {
        return Result.ok(adminService.adminDeleteUser(id));
    }

    @GetMapping("/reports")
    public Result<List<Report>> reports() {
        return Result.ok(adminService.adminReports());
    }

    @PutMapping("/reports/{id}")
    public Result<Report> handleReport(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return Result.ok("举报已处理", adminService.adminHandleReport(UserContext.userId(), adminName(), id, body));
    }

    @GetMapping("/comments")
    public Result<List<Map<String, Object>>> comments() {
        return Result.ok(commentService.adminListComments());
    }

    @DeleteMapping("/comments/{id}")
    public Result<Boolean> deleteComment(@PathVariable Long id) {
        return Result.ok("评论已删除", commentService.adminDeleteComment(id));
    }

    private String adminName() {
        User user = userMapper.findById(UserContext.userId());
        if (user == null) throw new BusinessException(401, "用户不存在");
        return user.getNickname();
    }
}
