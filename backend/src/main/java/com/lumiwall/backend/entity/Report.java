package com.lumiwall.backend.entity;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class Report {
    private Long id;
    private Long wallpaperId;
    private Long userId;
    private String reason;
    private String description;
    private String status;
    private String remark;
    private Long handledBy;
    private LocalDateTime createdAt;
    private LocalDateTime handledAt;
}
