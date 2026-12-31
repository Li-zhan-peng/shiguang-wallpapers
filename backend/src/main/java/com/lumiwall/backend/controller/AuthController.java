package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.RateLimit;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.dto.LoginRequest;
import com.lumiwall.backend.dto.LoginResponse;
import com.lumiwall.backend.dto.RegisterRequest;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;

/**
 * 认证接口：
 * POST /api/auth/login（限流保护）
 * POST /api/auth/register（限流保护）
 * GET  /api/auth/me
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/login")
    @RateLimit(key = "auth_login", limit = 15, windowSeconds = 60)
    public Result<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return Result.ok("登录成功", userService.login(request));
    }

    @PostMapping("/register")
    @RateLimit(key = "auth_register", limit = 10, windowSeconds = 60)
    public Result<UserVO> register(@Valid @RequestBody RegisterRequest request) {
        return Result.ok("注册成功", userService.register(request));
    }

    @GetMapping("/me")
    @LoginRequired
    public Result<UserVO> me() {
        return Result.ok(userService.me(UserContext.userId()));
    }
}
