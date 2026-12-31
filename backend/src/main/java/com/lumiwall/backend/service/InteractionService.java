package com.lumiwall.backend.service;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** 用户互动与个人中心服务：收藏、下载、举报、改密、站内提醒（均消除 N+1 查询）。 */
@Service
@RequiredArgsConstructor
public class InteractionService {

    private final PlatformMapper platformMapper;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final WallpaperAssembler assembler;

    @Transactional
    public boolean favorite(Long userId, Long id, boolean add) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        if (add) {
            int changed = platformMapper.insertFavorite(userId, id);
            if (changed > 0) platformMapper.addFavoriteCount(id, 1);
        } else {
            int changed = platformMapper.deleteFavorite(userId, id);
            if (changed > 0) platformMapper.addFavoriteCount(id, -1);
        }
        return true;
    }

    @Transactional
    public Map<String, Object> download(Long userId, Long id) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        platformMapper.increaseDownloadCount(id);
        platformMapper.insertDownloadLog(userId, id);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("url", "/api/wallpapers/" + id + "/file");
        data.put("rawUrl", w.getOriginal());
        data.put("format", w.getFileFormat());
        data.put("title", w.getTitle());
        return data;
    }

    @Transactional
    public boolean report(Long userId, Long id, Map<String, Object> body) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "壁纸当前不可操作");
        String reason = WallpaperAssembler.text(body.get("reason"));
        if (reason.isEmpty()) throw new BusinessException(400, "请选择举报原因");
        String description = WallpaperAssembler.text(body.get("description"));
        if (description.length() > 300) throw new BusinessException(400, "补充说明不能超过 300 字");
        if (platformMapper.countPendingReport(userId, id) > 0) throw new BusinessException(409, "你已举报该作品，请等待处理");

        Report report = new Report();
        report.setWallpaperId(id);
        report.setUserId(userId);
        report.setReason(reason);
        report.setDescription(description);
        platformMapper.insertReport(report);
        return true;
    }

    public List<Map<String, Object>> myFavorites(Long userId) {
        return withWallpapersBatch(platformMapper.listFavoriteRows(userId));
    }

    public List<Map<String, Object>> myDownloads(Long userId) {
        return withWallpapersBatch(platformMapper.listDownloadRows(userId));
    }

    public boolean changePassword(Long userId, Map<String, Object> body) {
        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");
        String oldPassword = WallpaperAssembler.text(body.get("oldPassword"));
        String newPassword = WallpaperAssembler.text(body.get("newPassword"));
        String confirm = WallpaperAssembler.text(body.get("confirm"));
        if (!passwordEncoder.matches(oldPassword, user.getPassword())) throw new BusinessException(400, "旧密码错误");
        if (newPassword.length() < 6 || newPassword.length() > 72) throw new BusinessException(400, "新密码长度需为 6-72 位");
        if (!newPassword.equals(confirm)) throw new BusinessException(400, "两次输入的新密码不一致");
        if (newPassword.equals(oldPassword)) throw new BusinessException(400, "新密码不能与旧密码相同");
        platformMapper.updateUserPassword(userId, passwordEncoder.encode(newPassword));
        return true;
    }

    public Map<String, Object> myNotifications(Long userId) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("items", platformMapper.listNotifications(userId));
        data.put("unreadCount", platformMapper.countUnreadNotifications(userId));
        return data;
    }

    @Transactional
    public boolean markNotificationsRead(Long userId) {
        platformMapper.markAllNotificationsRead(userId);
        return true;
    }

    /** 批量加载收藏/下载记录对应的壁纸 VO，消除循环单查 N+1。 */
    private List<Map<String, Object>> withWallpapersBatch(List<Map<String, Object>> rows) {
        if (rows == null || rows.isEmpty()) return Collections.emptyList();
        Set<Long> ids = new LinkedHashSet<>();
        for (Map<String, Object> row : rows) {
            Object wid = WallpaperAssembler.firstValue(row, "wallpaperId", "wallpaperid");
            if (wid != null) ids.add(WallpaperAssembler.toLong(wid));
        }
        Map<Long, WallpaperVO> voMap = ids.isEmpty()
                ? Collections.emptyMap()
                : assembler.toVOs(platformMapper.findWallpapersByIds(new ArrayList<>(ids)))
                .stream().collect(Collectors.toMap(WallpaperVO::getId, v -> v, (a, b) -> a));

        List<Map<String, Object>> result = new ArrayList<>(rows.size());
        for (Map<String, Object> row : rows) {
            Map<String, Object> item = new LinkedHashMap<>(row);
            Object wid = WallpaperAssembler.firstValue(row, "wallpaperId", "wallpaperid");
            if (wid != null) {
                WallpaperVO vo = voMap.get(WallpaperAssembler.toLong(wid));
                if (vo != null) item.put("wallpaper", vo);
            }
            result.add(item);
        }
        return result;
    }
}
