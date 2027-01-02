package com.lumiwall.backend.entity;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 对应数据库表 wallpaper。colors / aiSuggestion 保存的是 JSON 文本。 */
@Data
public class Wallpaper {
    private Long id;
    private String title;
    private String description;
    private String cover;
    private String original;
    private Integer width;
    private Integer height;
    private String resolution;
    private String colors;
    private Long categoryId;
    private Long authorId;
    private BigDecimal fileSize;
    private String fileFormat;
    private String status;
    private String rejectReason;
    private String offlineReason;
    private String auditRemark;
    private LocalDateTime auditTime;
    private Long auditorId;
    private String auditorName;
    private String aiSuggestion;
    private Integer downloadCount;
    private Integer favoriteCount;
    private Integer shareCount;
    private LocalDateTime createdAt;

    /** MyBatis <association> 多表关联查询映射的分类对象 */
    private Category category;
    /** MyBatis <association> 多表关联查询映射的作者对象 */
    private User author;
}
