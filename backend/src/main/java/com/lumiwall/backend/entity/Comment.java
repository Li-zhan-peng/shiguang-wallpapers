package com.lumiwall.backend.entity;

import lombok.Data;
import java.time.LocalDateTime;

/** 对应数据库表 wallpaper_comment（支持顶层评论与楼中楼回复）。 */
@Data
public class Comment {
    private Long id;
    private Long wallpaperId;
    private Long userId;
    private Long parentId;
    private Long replyToUserId;
    private String content;
    private LocalDateTime createdAt;
}
