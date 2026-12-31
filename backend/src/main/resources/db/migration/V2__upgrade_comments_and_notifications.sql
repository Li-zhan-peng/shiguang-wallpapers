-- V2: 评论表（支持楼中楼回复）与用户提醒表
CREATE TABLE IF NOT EXISTS `wallpaper_comment` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `user_id` bigint NOT NULL COMMENT '评论用户ID',
  `parent_id` bigint DEFAULT NULL COMMENT '父评论ID（顶层评论为空）',
  `reply_to_user_id` bigint DEFAULT NULL COMMENT '被回复用户ID',
  `content` varchar(500) NOT NULL COMMENT '评论内容',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (`id`),
  KEY `idx_comment_wallpaper_time` (`wallpaper_id`, `created_at`),
  KEY `idx_comment_user` (`user_id`),
  KEY `idx_comment_parent` (`parent_id`),
  CONSTRAINT `fk_comment_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='壁纸评论';

-- 兼容已提前手工建好的 wallpaper_comment 表：按需补充 parent_id / reply_to_user_id 列
SET @col_parent := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'wallpaper_comment' AND COLUMN_NAME = 'parent_id');
SET @sql_parent := IF(@col_parent = 0, 'ALTER TABLE wallpaper_comment ADD COLUMN parent_id bigint DEFAULT NULL COMMENT ''父评论ID'' AFTER user_id, ADD KEY idx_comment_parent (parent_id)', 'SELECT 1');
PREPARE stmt1 FROM @sql_parent; EXECUTE stmt1; DEALLOCATE PREPARE stmt1;

SET @col_reply := (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'wallpaper_comment' AND COLUMN_NAME = 'reply_to_user_id');
SET @sql_reply := IF(@col_reply = 0, 'ALTER TABLE wallpaper_comment ADD COLUMN reply_to_user_id bigint DEFAULT NULL COMMENT ''被回复用户ID'' AFTER parent_id', 'SELECT 1');
PREPARE stmt2 FROM @sql_reply; EXECUTE stmt2; DEALLOCATE PREPARE stmt2;

CREATE TABLE IF NOT EXISTS `notification` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '通知ID',
  `user_id` bigint NOT NULL COMMENT '接收用户ID',
  `actor_id` bigint DEFAULT NULL COMMENT '触发用户ID',
  `wallpaper_id` bigint DEFAULT NULL COMMENT '关联壁纸ID',
  `comment_id` bigint DEFAULT NULL COMMENT '关联评论ID',
  `type` varchar(32) NOT NULL DEFAULT 'comment' COMMENT 'comment / reply',
  `message` varchar(500) NOT NULL COMMENT '通知内容',
  `is_read` tinyint(1) NOT NULL DEFAULT 0 COMMENT '是否已读',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_notif_user_read` (`user_id`, `is_read`, `created_at`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notif_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户站内通知';
