package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.service.StudioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** 个人中心除资料修改外的接口。基础路径 /api/user。 */
@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@LoginRequired
public class UserCenterController {

    private final StudioService studioService;

    @PutMapping("/password")
    public Result<Boolean> changePassword(@RequestBody Map<String, Object> body) {
        return Result.ok("密码已修改", studioService.changePassword(UserContext.userId(), body));
    }

    @GetMapping("/works")
    public Result<List<WallpaperVO>> works() {
        return Result.ok(studioService.myWorks(UserContext.userId()));
    }

    @GetMapping("/favorites")
    public Result<List<Map<String, Object>>> favorites() {
        return Result.ok(studioService.myFavorites(UserContext.userId()));
    }

    @GetMapping("/downloads")
    public Result<List<Map<String, Object>>> downloads() {
        return Result.ok(studioService.myDownloads(UserContext.userId()));
    }
}
