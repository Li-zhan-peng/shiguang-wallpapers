package com.lumiwall.backend.service.impl;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.LoginRequest;
import com.lumiwall.backend.dto.LoginResponse;
import com.lumiwall.backend.dto.RegisterRequest;
import com.lumiwall.backend.dto.UpdateProfileRequest;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.mapper.UserMapper;
import com.lumiwall.backend.service.UserService;
import com.lumiwall.backend.util.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Override
    public LoginResponse login(LoginRequest request) {
        User user = userMapper.findByUsername(request.getUsername().trim());
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException(401, "用户名或密码错误");
        }
        if (!"active".equals(user.getStatus())) {
            throw new BusinessException(403, "账号已被禁用");
        }
        String token = jwtUtil.generate(user.getId(), user.getUsername(), user.getRole());
        return new LoginResponse(token, UserVO.from(user));
    }

    @Override
    public UserVO register(RegisterRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userMapper.findByUsername(username) != null) {
            throw new BusinessException(409, "用户名已存在");
        }
        if (userMapper.findByEmail(email) != null) {
            throw new BusinessException(409, "邮箱已被注册");
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setNickname(request.getNickname().trim());
        user.setEmail(email);
        user.setRole("user");
        user.setStatus("active");
        user.setBio("");
        user.setColor("#258b83");
        user.setAvatar("");
        user.setCreatedAt(LocalDateTime.now());
        userMapper.insert(user);
        return UserVO.from(user);
    }

    @Override
    public UserVO me(Long userId) {
        User user = userMapper.findById(userId);
        if (user == null) {
            throw new BusinessException(401, "用户不存在");
        }
        return UserVO.from(user);
    }

    @Override
    public UserVO updateProfile(Long userId, UpdateProfileRequest request) {
        User existing = userMapper.findById(userId);
        if (existing == null) {
            throw new BusinessException(401, "用户不存在");
        }

        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        User byEmail = userMapper.findByEmail(email);
        if (byEmail != null && !byEmail.getId().equals(userId)) {
            throw new BusinessException(409, "邮箱已被其他用户使用");
        }

        User update = new User();
        update.setId(userId);
        update.setNickname(request.getNickname().trim());
        update.setEmail(email);
        update.setBio(request.getBio() == null ? "" : request.getBio().trim());
        String color = request.getColor();
        update.setColor(color == null || color.trim().isEmpty() ? "#258b83" : color.trim());

        userMapper.updateProfile(update);
        return UserVO.from(userMapper.findById(userId));
    }
}
