package com.lumiwall.backend.entity;

import lombok.Data;
import java.time.LocalDateTime;

/** 对应数据库表 notification（用户站内评论/回复提醒）。 */
@Data
public class Notification {
    private Long id;
    private Long userId;
    private Long actorId;
    private Long wallpaperId;
    private Long commentId;
    private String type;
    private String message;
    private Boolean isRead;
    private LocalDateTime createdAt;
}
