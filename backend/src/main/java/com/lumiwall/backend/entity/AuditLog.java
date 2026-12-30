package com.lumiwall.backend.entity;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AuditLog {
    private Long id;
    private Long wallpaperId;
    private Long adminId;
    private String adminName;
    private String status;
    private String reason;
    private LocalDateTime createdAt;
}
