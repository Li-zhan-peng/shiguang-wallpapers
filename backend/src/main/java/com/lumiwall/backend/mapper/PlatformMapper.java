package com.lumiwall.backend.mapper;

import com.lumiwall.backend.entity.AuditLog;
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

/** 壁纸、收藏、下载、举报、审核等业务 SQL（MyBatis 注解版）。 */
@Mapper
public interface PlatformMapper {

    // ---------- 壁纸 ----------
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

    // ---------- 分享记录（目前无前台分享接口，删除作品时清理） ----------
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
