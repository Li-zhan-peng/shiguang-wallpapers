
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `lumiwall` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `lumiwall`;
DROP TABLE IF EXISTS `app_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_user` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '主键，自动递增',
  `username` varchar(50) NOT NULL COMMENT '登陆账号',
  `password` varchar(100) NOT NULL COMMENT '以后存 BCrypt 密文，不存明文',
  `nickname` varchar(50) NOT NULL COMMENT '昵称',
  `email` varchar(100) NOT NULL COMMENT '邮箱',
  `role` varchar(20) NOT NULL DEFAULT 'user' COMMENT 'admin / user',
  `status` varchar(20) NOT NULL DEFAULT 'active' COMMENT 'active / disabled',
  `bio` varchar(200) NOT NULL DEFAULT '' COMMENT '个人简介',
  `color` varchar(20) NOT NULL DEFAULT '#258b83' COMMENT '头像颜色',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `avatar` varchar(500) NOT NULL DEFAULT '' COMMENT '头像访问URL',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_username` (`username`),
  UNIQUE KEY `uk_user_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_log` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '审核日志ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `admin_id` bigint NOT NULL COMMENT '操作管理员ID',
  `admin_name` varchar(50) NOT NULL COMMENT '操作时管理员昵称快照',
  `status` varchar(20) NOT NULL COMMENT 'approved / rejected / offline / restored',
  `reason` varchar(500) NOT NULL DEFAULT '' COMMENT '审核/操作原因',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  PRIMARY KEY (`id`),
  KEY `idx_audit_wallpaper` (`wallpaper_id`),
  KEY `idx_audit_admin` (`admin_id`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_admin` FOREIGN KEY (`admin_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_audit_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=81 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='审核日志';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `category` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '分类ID',
  `name` varchar(50) NOT NULL COMMENT '分类名称',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `download_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `download_log` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '下载记录ID',
  `user_id` bigint NOT NULL COMMENT '下载用户ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '下载时间',
  PRIMARY KEY (`id`),
  KEY `idx_dl_user_time` (`user_id`,`created_at`),
  KEY `idx_dl_wallpaper` (`wallpaper_id`),
  CONSTRAINT `fk_dl_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_dl_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=120 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='下载记录';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `favorite`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorite` (
  `user_id` bigint NOT NULL COMMENT '收藏用户ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
  PRIMARY KEY (`user_id`,`wallpaper_id`),
  KEY `idx_fav_wallpaper` (`wallpaper_id`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_fav_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='壁纸收藏';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `report` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '举报ID',
  `wallpaper_id` bigint NOT NULL COMMENT '被举报壁纸ID',
  `user_id` bigint NOT NULL COMMENT '举报人用户ID',
  `reason` varchar(50) NOT NULL COMMENT '版权风险/内容违规/画质问题/重复投稿/其他',
  `description` varchar(500) NOT NULL DEFAULT '' COMMENT '补充说明',
  `status` varchar(20) NOT NULL DEFAULT 'pending' COMMENT 'pending / processed / ignored',
  `remark` varchar(500) NOT NULL DEFAULT '' COMMENT '管理员处理备注',
  `handled_by` bigint DEFAULT NULL COMMENT '处理管理员ID',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '举报时间',
  `handled_at` datetime DEFAULT NULL COMMENT '处理时间',
  PRIMARY KEY (`id`),
  KEY `idx_report_status` (`status`),
  KEY `idx_report_wallpaper` (`wallpaper_id`),
  KEY `idx_report_user` (`user_id`),
  KEY `idx_report_handler` (`handled_by`),
  CONSTRAINT `fk_report_handler` FOREIGN KEY (`handled_by`) REFERENCES `app_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_report_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_report_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='举报';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `share_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `share_log` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '分享记录ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `user_id` bigint DEFAULT NULL COMMENT '分享用户ID，游客分享时可为空',
  `channel` varchar(20) NOT NULL DEFAULT 'link' COMMENT 'link / qrcode / poster / native',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '分享时间',
  PRIMARY KEY (`id`),
  KEY `idx_share_wallpaper_time` (`wallpaper_id`,`created_at`),
  KEY `idx_share_user` (`user_id`),
  CONSTRAINT `fk_share_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_share_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='分享记录';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `tag`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `wallpaper`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wallpaper` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '壁纸ID',
  `title` varchar(100) NOT NULL COMMENT '作品标题',
  `description` varchar(500) NOT NULL DEFAULT '' COMMENT '作品简介',
  `cover` varchar(500) NOT NULL COMMENT '缩略图URL',
  `original` varchar(500) NOT NULL COMMENT '原图URL',
  `width` int NOT NULL COMMENT '宽度(px)',
  `height` int NOT NULL COMMENT '高度(px)',
  `resolution` varchar(30) NOT NULL COMMENT '分辨率，如 3840×2160',
  `colors` json DEFAULT NULL COMMENT '主色数组，可空',
  `category_id` bigint NOT NULL COMMENT '所属分类ID（外键待加）',
  `author_id` bigint NOT NULL COMMENT '作者用户ID（外键待加）',
  `file_size` decimal(8,2) NOT NULL DEFAULT '0.00' COMMENT '文件大小(MB)',
  `file_format` varchar(10) NOT NULL COMMENT 'JPG/PNG/WEBP',
  `status` varchar(20) NOT NULL DEFAULT 'pending' COMMENT 'pending/approved/rejected/offline',
  `reject_reason` varchar(500) NOT NULL DEFAULT '' COMMENT '驳回原因',
  `offline_reason` varchar(500) NOT NULL DEFAULT '' COMMENT '下架原因',
  `audit_remark` varchar(500) NOT NULL DEFAULT '' COMMENT '审核备注',
  `audit_time` datetime DEFAULT NULL COMMENT '最近审核时间',
  `auditor_id` bigint DEFAULT NULL COMMENT '审核管理员ID（外键待加）',
  `auditor_name` varchar(50) NOT NULL DEFAULT '' COMMENT '审核人昵称',
  `ai_suggestion` json DEFAULT NULL COMMENT 'AI审核建议，可空',
  `download_count` int NOT NULL DEFAULT '0' COMMENT '下载次数',
  `favorite_count` int NOT NULL DEFAULT '0' COMMENT '收藏次数',
  `share_count` int NOT NULL DEFAULT '0' COMMENT '分享次数',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  PRIMARY KEY (`id`),
  KEY `idx_wp_category` (`category_id`),
  KEY `idx_wp_author` (`author_id`),
  KEY `idx_wp_status_created` (`status`,`created_at`),
  KEY `idx_wp_download` (`download_count`),
  KEY `idx_wp_auditor` (`auditor_id`),
  CONSTRAINT `fk_wp_auditor` FOREIGN KEY (`auditor_id`) REFERENCES `app_user` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `fk_wp_author` FOREIGN KEY (`author_id`) REFERENCES `app_user` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_wp_category` FOREIGN KEY (`category_id`) REFERENCES `category` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=82 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='壁纸主表';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `wallpaper_comment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wallpaper_comment` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `user_id` bigint NOT NULL COMMENT '评论用户ID',
  `parent_id` bigint DEFAULT NULL COMMENT '父评论ID（顶层评论为空）',
  `reply_to_user_id` bigint DEFAULT NULL COMMENT '被回复用户ID',
  `content` varchar(500) NOT NULL COMMENT '评论内容',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (`id`),
  KEY `idx_comment_wallpaper_time` (`wallpaper_id`,`created_at`),
  KEY `idx_comment_user` (`user_id`),
  KEY `idx_comment_parent` (`parent_id`),
  CONSTRAINT `fk_comment_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_comment_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='壁纸评论';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification` (
  `id` bigint NOT NULL AUTO_INCREMENT COMMENT '通知ID',
  `user_id` bigint NOT NULL COMMENT '接收用户ID',
  `actor_id` bigint DEFAULT NULL COMMENT '触发用户ID',
  `wallpaper_id` bigint DEFAULT NULL COMMENT '关联壁纸ID',
  `comment_id` bigint DEFAULT NULL COMMENT '关联评论ID',
  `type` varchar(32) NOT NULL DEFAULT 'comment' COMMENT 'comment / reply',
  `message` varchar(500) NOT NULL COMMENT '通知内容',
  `is_read` tinyint(1) NOT NULL DEFAULT '0' COMMENT '是否已读',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_notif_user_read` (`user_id`,`is_read`,`created_at`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `app_user` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_notif_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户站内通知';
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `wallpaper_tag`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wallpaper_tag` (
  `wallpaper_id` bigint NOT NULL COMMENT '壁纸ID',
  `tag_id` bigint NOT NULL COMMENT '标签ID',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '打标签时间',
  PRIMARY KEY (`wallpaper_id`,`tag_id`),
  KEY `idx_wt_tag` (`tag_id`),
  CONSTRAINT `fk_wt_tag` FOREIGN KEY (`tag_id`) REFERENCES `tag` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `fk_wt_wallpaper` FOREIGN KEY (`wallpaper_id`) REFERENCES `wallpaper` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='壁纸-标签关联（多对多）';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

