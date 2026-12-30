package com.lumiwall.backend.service;

import com.lumiwall.backend.dto.LoginRequest;
import com.lumiwall.backend.dto.LoginResponse;
import com.lumiwall.backend.dto.RegisterRequest;
import com.lumiwall.backend.dto.UpdateProfileRequest;
import com.lumiwall.backend.dto.UserVO;

public interface UserService {

    LoginResponse login(LoginRequest request);

    UserVO register(RegisterRequest request);

    UserVO me(Long userId);

    UserVO updateProfile(Long userId, UpdateProfileRequest request);
}
