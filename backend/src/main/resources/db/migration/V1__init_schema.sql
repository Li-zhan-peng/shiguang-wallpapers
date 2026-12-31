-- V1: lumiwall 基础表结构（用于全新空库启动；已有库通过 Flyway baseline-on-migrate 自动基线化）
CREATE TABLE IF NOT EXISTS `app_user` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(100) NOT NULL,
  `nickname` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'user',
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `bio` varchar(200) NOT NULL DEFAULT '',
  `color` varchar(20) NOT NULL DEFAULT '#258b83',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `avatar` varchar(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_username` (`username`),
  UNIQUE KEY `uk_user_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `category` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `tag` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `wallpaper` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `title` varchar(100) NOT NULL,
  `description` varchar(500) NOT NULL DEFAULT '',
  `cover` varchar(500) NOT NULL,
  `original` varchar(500) NOT NULL,
  `width` int NOT NULL,
  `height` int NOT NULL,
  `resolution` varchar(30) NOT NULL,
  `colors` json DEFAULT NULL,
  `category_id` bigint NOT NULL,
  `author_id` bigint NOT NULL,
  `file_size` decimal(8,2) NOT NULL DEFAULT '0.00',
  `file_format` varchar(10) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `reject_reason` varchar(500) NOT NULL DEFAULT '',
  `offline_reason` varchar(500) NOT NULL DEFAULT '',
  `audit_remark` varchar(500) NOT NULL DEFAULT '',
  `audit_time` datetime DEFAULT NULL,
  `auditor_id` bigint DEFAULT NULL,
  `auditor_name` varchar(50) NOT NULL DEFAULT '',
  `ai_suggestion` json DEFAULT NULL,
  `download_count` int NOT NULL DEFAULT '0',
  `favorite_count` int NOT NULL DEFAULT '0',
  `share_count` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wp_category` (`category_id`),
  KEY `idx_wp_author` (`author_id`),
  KEY `idx_wp_status_created` (`status`,`created_at`),
  KEY `idx_wp_download` (`download_count`),
  KEY `idx_wp_auditor` (`auditor_id`),
  CONSTRAINT `fk_wp_auditor` FOREIGN KEY (`auditor_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_wp_author` FOREIGN KEY (`author_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_wp_category` FOREIGN KEY (`category_id`) REFERENCES `category` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `wallpaper_tag` (
  `wallpaper_id` bigint NOT NULL,
  `tag_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`wallpaper_id`,`tag_id`),
  KEY `idx_wt_tag` (`tag_id`),
  CONSTRAINT `fk_wt_tag` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wt_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `favorite` (
  `user_id` bigint NOT NULL,
  `wallpaper_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`wallpaper_id`),
  KEY `idx_fav_wallpaper` (`wallpaper_id`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `download_log` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `wallpaper_id` bigint NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dl_user_time` (`user_id`,`created_at`),
  KEY `idx_dl_wallpaper` (`wallpaper_id`),
  CONSTRAINT `fk_dl_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dl_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `share_log` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `wallpaper_id` bigint NOT NULL,
  `user_id` bigint DEFAULT NULL,
  `channel` varchar(20) NOT NULL DEFAULT 'link',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_share_wallpaper_time` (`wallpaper_id`,`created_at`),
  KEY `idx_share_user` (`user_id`),
  CONSTRAINT `fk_share_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_share_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `report` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `wallpaper_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `reason` varchar(50) NOT NULL,
  `description` varchar(500) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `remark` varchar(500) NOT NULL DEFAULT '',
  `handled_by` bigint DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `handled_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_report_status` (`status`),
  KEY `idx_report_wallpaper` (`wallpaper_id`),
  KEY `idx_report_user` (`user_id`),
  KEY `idx_report_handler` (`handled_by`),
  CONSTRAINT `fk_report_handler` FOREIGN KEY (`handled_by`) REFERENCES `app_user` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_report_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_report_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `wallpaper_id` bigint NOT NULL,
  `admin_id` bigint NOT NULL,
  `admin_name` varchar(50) NOT NULL,
  `status` varchar(20) NOT NULL,
  `reason` varchar(500) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_wallpaper` (`wallpaper_id`),
  KEY `idx_audit_admin` (`admin_id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_admin` FOREIGN KEY (`admin_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_audit_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
