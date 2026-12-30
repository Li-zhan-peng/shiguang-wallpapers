package com.lumiwall.backend.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 对应数据库表 app_user
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    private Long id;
    private String username;
    /** BCrypt 密文，绝不能原样返回给前端 */
    private String password;
    private String nickname;
    private String email;
    /** admin / user */
    private String role;
    /** active / disabled */
    private String status;
    private String bio;
    private String color;
    private String avatar;
    private LocalDateTime createdAt;
}
