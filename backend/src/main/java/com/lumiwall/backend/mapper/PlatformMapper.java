package com.lumiwall.backend.mapper;

import com.lumiwall.backend.entity.AuditLog;
import com.lumiwall.backend.entity.Comment;
import com.lumiwall.backend.entity.Notification;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 壁纸、收藏、下载、举报、审核、评论、通知业务 SQL（含 XML 批量查询与服务端分页）。 */
@Mapper
public interface PlatformMapper {

    // ---------- 壁纸（动态 SQL 分页与批量加载在 PlatformMapper.xml） ----------
    List<Wallpaper> queryApprovedWallpapers(@Param("categoryId") Long categoryId,
                                            @Param("resolution") Integer resolution,
                                            @Param("minResolution") Integer minResolution,
                                            @Param("keyword") String keyword,
                                            @Param("tags") List<String> tags,
                                            @Param("tagCount") int tagCount,
                                            @Param("sort") String sort,
                                            @Param("offset") Integer offset,
                                            @Param("limit") Integer limit);

    long countApprovedWallpapers(@Param("categoryId") Long categoryId,
                                 @Param("resolution") Integer resolution,
                                 @Param("minResolution") Integer minResolution,
                                 @Param("keyword") String keyword,
                                 @Param("tags") List<String> tags,
                                 @Param("tagCount") int tagCount);

    List<Wallpaper> findWallpapersByIds(@Param("ids") List<Long> ids);

    List<Map<String, Object>> findTagsByWallpaperIds(@Param("ids") List<Long> ids);

    @Select("select * from wallpaper order by created_at desc, id desc")
    List<Wallpaper> listAllWallpapers();

    @Select("select * from wallpaper where id = #{id}")
    Wallpaper findWallpaper(@Param("id") Long id);

    @Select("select * from wallpaper where author_id = #{authorId} order by created_at desc, id desc")
    List<Wallpaper> listWallpapersByAuthor(@Param("authorId") Long authorId);

    @Insert("insert into wallpaper (title, description, cover, original, width, height, resolution, colors, category_id, author_id, file_size, file_format, status, reject_reason, offline_reason, audit_remark, ai_suggestion, download_count, favorite_count, share_count) " +
            "values (#{title}, #{description}, #{cover}, #{original}, #{width}, #{height}, #{resolution}, #{colors}, #{categoryId}, #{authorId}, #{fileSize}, #{fileFormat}, 'pending', '', '', '', #{aiSuggestion}, 0, 0, 0)")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertWallpaper(Wallpaper wallpaper);

    @Update("update wallpaper set title=#{title}, description=#{description}, cover=#{cover}, original=#{original}, width=#{width}, height=#{height}, resolution=#{resolution}, colors=#{colors}, category_id=#{categoryId}, file_size=#{fileSize}, file_format=#{fileFormat}, ai_suggestion=#{aiSuggestion}, status='pending', reject_reason='', offline_reason='', audit_remark='', audit_time=null, auditor_id=null, auditor_name='', created_at=CURRENT_TIMESTAMP where id=#{id}")
    int resubmitWallpaper(Wallpaper wallpaper);

    @Update("update wallpaper set status=#{status}, reject_reason=#{rejectReason}, audit_remark=#{auditRemark}, offline_reason=#{offlineReason}, audit_time=now(), auditor_id=#{auditorId}, auditor_name=#{auditorName} where id=#{id}")
    int adminSetStatus(@Param("id") Long id, @Param("status") String status, @Param("rejectReason") String rejectReason,
                       @Param("auditRemark") String auditRemark, @Param("offlineReason") String offlineReason,
                       @Param("auditorId") Long auditorId, @Param("auditorName") String auditorName);

    @Delete("delete from wallpaper where id = #{id}")
    int deleteWallpaper(@Param("id") Long id);

    @Update("update wallpaper set favorite_count = greatest(favorite_count + #{delta}, 0) where id = #{id}")
    int addFavoriteCount(@Param("id") Long id, @Param("delta") int delta);

    @Update("update wallpaper set download_count = download_count + 1 where id = #{id}")
    int increaseDownloadCount(@Param("id") Long id);

    @Insert("insert into wallpaper_tag (wallpaper_id, tag_id) values (#{wallpaperId}, #{tagId})")
    int insertWallpaperTag(@Param("wallpaperId") Long wallpaperId, @Param("tagId") Long tagId);

    @Select("select t.name from wallpaper_tag wt join tag t on t.id = wt.tag_id where wt.wallpaper_id = #{wallpaperId} order by t.id")
    List<String> findTagNames(@Param("wallpaperId") Long wallpaperId);

    @Delete("delete from wallpaper_tag where wallpaper_id = #{wallpaperId}")
    int deleteWallpaperTags(@Param("wallpaperId") Long wallpaperId);

    // ---------- 收藏 ----------
    @Select("select count(*) from favorite where user_id=#{userId} and wallpaper_id=#{wallpaperId}")
    int countFavorite(@Param("userId") Long userId, @Param("wallpaperId") Long wallpaperId);

    @Insert("insert ignore into favorite (user_id, wallpaper_id, created_at) values (#{userId}, #{wallpaperId}, now())")
    int insertFavorite(@Param("userId") Long userId, @Param("wallpaperId") Long wallpaperId);

    @Delete("delete from favorite where user_id=#{userId} and wallpaper_id=#{wallpaperId}")
    int deleteFavorite(@Param("userId") Long userId, @Param("wallpaperId") Long wallpaperId);

    @Select("select f.user_id as userId, f.wallpaper_id as wallpaperId, f.created_at as createdAt from favorite f where f.user_id=#{userId} order by f.created_at desc")
    List<Map<String, Object>> listFavoriteRows(@Param("userId") Long userId);

    @Delete("delete from favorite where wallpaper_id = #{wallpaperId}")
    int deleteFavoritesByWallpaper(@Param("wallpaperId") Long wallpaperId);

    @Delete("delete from favorite where user_id = #{userId}")
    int deleteFavoritesByUser(@Param("userId") Long userId);

    // ---------- 下载记录 ----------
    @Insert("insert into download_log (user_id, wallpaper_id, created_at) values (#{userId}, #{wallpaperId}, now())")
    int insertDownloadLog(@Param("userId") Long userId, @Param("wallpaperId") Long wallpaperId);

    @Select("select d.id as id, d.user_id as userId, d.wallpaper_id as wallpaperId, d.created_at as createdAt from download_log d where d.user_id=#{userId} order by d.created_at desc, d.id desc")
    List<Map<String, Object>> listDownloadRows(@Param("userId") Long userId);

    @Delete("delete from download_log where wallpaper_id = #{wallpaperId}")
    int deleteDownloadsByWallpaper(@Param("wallpaperId") Long wallpaperId);

    @Delete("delete from download_log where user_id = #{userId}")
    int deleteDownloadsByUser(@Param("userId") Long userId);

    // ---------- 举报 ----------
    @Insert("insert into report (wallpaper_id, user_id, reason, description, status, remark) values (#{wallpaperId}, #{userId}, #{reason}, #{description}, 'pending', '')")
    int insertReport(Report report);

    @Select("select count(*) from report where user_id=#{userId} and wallpaper_id=#{wallpaperId} and status='pending'")
    int countPendingReport(@Param("userId") Long userId, @Param("wallpaperId") Long wallpaperId);

    @Select("select * from report order by created_at desc, id desc")
    List<Report> listReports();

    @Select("select * from report where id = #{id}")
    Report findReport(@Param("id") Long id);

    @Update("update report set status=#{status}, remark=#{remark}, handled_by=#{handledBy}, handled_at=now() where id=#{id}")
    int handleReport(@Param("id") Long id, @Param("status") String status, @Param("remark") String remark, @Param("handledBy") Long handledBy);

    @Delete("delete from report where wallpaper_id = #{wallpaperId}")
    int deleteReportsByWallpaper(@Param("wallpaperId") Long wallpaperId);

    @Delete("delete from report where user_id = #{userId}")
    int deleteReportsByUser(@Param("userId") Long userId);

    // ---------- 审核记录 ----------
    @Insert("insert into audit_log (wallpaper_id, admin_id, admin_name, status, reason) values (#{wallpaperId}, #{adminId}, #{adminName}, #{status}, #{reason})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertAuditLog(AuditLog auditLog);

    @Select("select * from audit_log order by created_at desc, id desc")
    List<AuditLog> listAudits();

    @Delete("delete from audit_log where wallpaper_id = #{wallpaperId}")
    int deleteAuditsByWallpaper(@Param("wallpaperId") Long wallpaperId);

    // ---------- 评论（支持分页、楼中楼、后台管理） ----------
    @Select("select c.id as id, c.wallpaper_id as wallpaperId, c.user_id as userId, c.parent_id as parentId, " +
            "c.reply_to_user_id as replyToUserId, c.content as content, c.created_at as createdAt, " +
            "u.nickname as nickname, u.username as username, u.color as color, u.avatar as avatar, u.role as role, " +
            "ru.nickname as replyToNickname " +
            "from wallpaper_comment c " +
            "join app_user u on u.id = c.user_id " +
            "left join app_user ru on ru.id = c.reply_to_user_id " +
            "where c.wallpaper_id = #{wallpaperId} and c.parent_id is null " +
            "order by c.created_at desc, c.id desc limit #{limit} offset #{offset}")
    List<Map<String, Object>> listTopCommentsPaged(@Param("wallpaperId") Long wallpaperId,
                                                   @Param("offset") int offset,
                                                   @Param("limit") int limit);

    @Select("select count(*) from wallpaper_comment where wallpaper_id = #{wallpaperId} and parent_id is null")
    long countTopComments(@Param("wallpaperId") Long wallpaperId);

    @Select("select count(*) from wallpaper_comment where wallpaper_id = #{wallpaperId}")
    long countAllComments(@Param("wallpaperId") Long wallpaperId);

    List<Map<String, Object>> listRepliesByParentIds(@Param("parentIds") List<Long> parentIds);

    @Select("select c.id as id, c.wallpaper_id as wallpaperId, w.title as wallpaperTitle, w.cover as wallpaperCover, " +
            "c.user_id as userId, c.parent_id as parentId, c.content as content, c.created_at as createdAt, " +
            "u.nickname as nickname, u.username as username, u.color as color, u.role as role " +
            "from wallpaper_comment c " +
            "join app_user u on u.id = c.user_id " +
            "join wallpaper w on w.id = c.wallpaper_id " +
            "order by c.created_at desc, c.id desc")
    List<Map<String, Object>> listAllCommentsAdmin();

    @Select("select * from wallpaper_comment where id = #{id}")
    Comment findComment(@Param("id") Long id);

    @Insert("insert into wallpaper_comment (wallpaper_id, user_id, parent_id, reply_to_user_id, content) " +
            "values (#{wallpaperId}, #{userId}, #{parentId}, #{replyToUserId}, #{content})")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertComment(Comment comment);

    @Delete("delete from wallpaper_comment where id = #{id} or parent_id = #{id}")
    int deleteCommentWithReplies(@Param("id") Long id);

    @Delete("delete from wallpaper_comment where wallpaper_id = #{wallpaperId}")
    int deleteCommentsByWallpaper(@Param("wallpaperId") Long wallpaperId);

    // ---------- 站内通知 ----------
    @Insert("insert into notification (user_id, actor_id, wallpaper_id, comment_id, type, message, is_read) " +
            "values (#{userId}, #{actorId}, #{wallpaperId}, #{commentId}, #{type}, #{message}, false)")
    @Options(useGeneratedKeys = true, keyProperty = "id")
    int insertNotification(Notification notification);

    @Select("select n.id as id, n.user_id as userId, n.actor_id as actorId, n.wallpaper_id as wallpaperId, " +
            "n.comment_id as commentId, n.type as type, n.message as message, n.is_read as isRead, n.created_at as createdAt, " +
            "u.nickname as actorName, u.color as actorColor " +
            "from notification n left join app_user u on u.id = n.actor_id " +
            "where n.user_id = #{userId} order by n.created_at desc, n.id desc limit 30")
    List<Map<String, Object>> listNotifications(@Param("userId") Long userId);

    @Select("select count(*) from notification where user_id = #{userId} and is_read = 0")
    long countUnreadNotifications(@Param("userId") Long userId);

    @Update("update notification set is_read = 1 where user_id = #{userId} and is_read = 0")
    int markAllNotificationsRead(@Param("userId") Long userId);

    // ---------- 分享记录 ----------
    @Delete("delete from share_log where wallpaper_id = #{wallpaperId}")
    int deleteSharesByWallpaper(@Param("wallpaperId") Long wallpaperId);

    @Delete("delete from share_log where user_id = #{userId}")
    int deleteSharesByUser(@Param("userId") Long userId);

    // ---------- 后台用户管理 ----------
    @Select("select * from app_user order by id asc")
    List<User> listUsers();

    @Update("update app_user set nickname=#{nickname}, email=#{email}, status=#{status} where id=#{id}")
    int updateUserAdmin(@Param("id") Long id, @Param("nickname") String nickname, @Param("email") String email, @Param("status") String status);

    @Update("update app_user set password=#{password} where id=#{id}")
    int updateUserPassword(@Param("id") Long id, @Param("password") String password);

    @Select("select id from app_user where email=#{email} limit 1")
    Long findUserIdByEmail(@Param("email") String email);

    @Delete("delete from app_user where id=#{id}")
    int deleteUserById(@Param("id") Long id);

    @Select("select (select count(*) from wallpaper where author_id=#{userId}) + (select count(*) from favorite where user_id=#{userId}) + (select count(*) from download_log where user_id=#{userId}) + (select count(*) from report where user_id=#{userId} or handled_by=#{userId}) + (select count(*) from share_log where user_id=#{userId}) as total")
    long countUserReferences(@Param("userId") Long userId);
}
