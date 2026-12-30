package com.lumiwall.backend.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** 返回给前端的壁纸对象，字段名与 docs/API.md 一致。 */
@Data
public class WallpaperVO {
    private Long id;
    private String title;
    private String description;
    private String cover;
    private String original;
    private Integer width;
    private Integer height;
    private String resolution;
    private List<String> colors;
    private Long categoryId;
    private String categoryName;
    private List<String> tags;
    private Long authorId;
    private String authorName;
    private BigDecimal fileSize;
    private String fileFormat;
    private String status;
    private String rejectReason;
    private String offlineReason;
    private String auditRemark;
    private LocalDateTime auditTime;
    private String auditorName;
    private Integer downloadCount;
    private Integer favoriteCount;
    private Integer shareCount;
    private LocalDateTime createdAt;
    private Object aiSuggestion;
}
