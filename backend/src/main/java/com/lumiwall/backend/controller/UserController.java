package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.UpdateProfileRequest;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** 个人资料接口：PUT /api/user/profile（修改昵称、邮箱、简介、头像颜色）。 */
@Tag(name = "用户资料")
@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@LoginRequired
public class UserController {

    private final UserService userService;

    @PutMapping("/profile")
    public Result<UserVO> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return Result.ok("资料已更新", userService.updateProfile(UserContext.userId(), request));
    }
}
