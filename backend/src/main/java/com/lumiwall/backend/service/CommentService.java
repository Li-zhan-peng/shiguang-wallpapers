package com.lumiwall.backend.service;

import com.github.pagehelper.PageHelper;
import com.github.pagehelper.PageInfo;
import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.common.SensitiveWordFilter;
import com.lumiwall.backend.entity.Comment;
import com.lumiwall.backend.entity.Notification;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** 评论服务：支持分页、楼中楼回复、敏感词过滤、评论举报、作者提醒与后台管理。 */
@Service
@RequiredArgsConstructor
public class CommentService {

    private final PlatformMapper platformMapper;
    private final UserMapper userMapper;
    private final WallpaperAssembler assembler;
    private final SensitiveWordFilter sensitiveWordFilter;

    public Map<String, Object> listComments(Long wallpaperId, Integer page, Integer pageSize) {
        assembler.requireWallpaper(wallpaperId);
        int p = page == null || page < 1 ? 1 : page;
        int ps = pageSize == null || pageSize < 1 ? 10 : Math.min(pageSize, 50);

        PageHelper.startPage(p, ps);
        List<Map<String, Object>> rawTopRows = platformMapper.listTopComments(wallpaperId);
        PageInfo<Map<String, Object>> pageInfo = new PageInfo<>(rawTopRows);
        List<Map<String, Object>> topRows = pageInfo.getList();
        long topTotal = pageInfo.getTotal();
        long allTotal = platformMapper.countAllComments(wallpaperId);

        Map<Long, List<Map<String, Object>>> repliesByParent = new LinkedHashMap<>();
        if (!topRows.isEmpty()) {
            List<Long> parentIds = new ArrayList<>();
            for (Map<String, Object> row : topRows) {
                Object idObj = WallpaperAssembler.firstValue(row, "id");
                if (idObj != null) parentIds.add(WallpaperAssembler.toLong(idObj));
            }
            if (!parentIds.isEmpty()) {
                List<Map<String, Object>> replyRows = platformMapper.listRepliesByParentIds(parentIds);
                for (Map<String, Object> r : replyRows) {
                    Object pidObj = WallpaperAssembler.firstValue(r, "parentId", "parentid");
                    if (pidObj != null) {
                        repliesByParent.computeIfAbsent(WallpaperAssembler.toLong(pidObj), k -> new ArrayList<>()).add(r);
                    }
                }
            }
        }

        List<Map<String, Object>> items = new ArrayList<>(topRows.size());
        for (Map<String, Object> row : topRows) {
            Map<String, Object> item = new LinkedHashMap<>(row);
            Long cid = WallpaperAssembler.toLong(WallpaperAssembler.firstValue(row, "id"));
            item.put("replies", repliesByParent.getOrDefault(cid, Collections.emptyList()));
            items.add(item);
        }

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("items", items);
        data.put("total", topTotal);
        data.put("totalAll", allTotal);
        data.put("page", p);
        data.put("pageSize", ps);
        return data;
    }

    @Transactional
    public Map<String, Object> addComment(Long userId, Long wallpaperId, Map<String, Object> body) {
        Wallpaper w = assembler.requireWallpaper(wallpaperId);
        if (!"approved".equals(w.getStatus())) throw new BusinessException(409, "当前作品暂不支持评论");

        String content = WallpaperAssembler.text(body.get("content"));
        if (content.isEmpty()) throw new BusinessException(400, "请输入评论内容");
        if (content.length() > 300) throw new BusinessException(400, "评论不能超过 300 字");

        String badWord = sensitiveWordFilter.findViolation(content);
        if (badWord != null) {
            throw new BusinessException(400, "评论包含不当词汇，请文明发言后重试");
        }

        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");

        Long parentId = null;
        Long replyToUserId = null;
        String replyToNickname = null;
        Object rawParent = body.get("parentId");
        if (rawParent != null && !WallpaperAssembler.text(rawParent).isEmpty()) {
            Long pid = WallpaperAssembler.toLong(rawParent);
            Comment parent = platformMapper.findComment(pid);
            if (parent == null || !Objects.equals(parent.getWallpaperId(), wallpaperId)) {
                throw new BusinessException(404, "回复的目标评论不存在");
            }
            // 统一扁平为 2 级楼中楼：如果回复的是子评论，归属到其顶层父评论下
            parentId = parent.getParentId() != null ? parent.getParentId() : parent.getId();
            replyToUserId = parent.getUserId();
            User replyUser = userMapper.findById(replyToUserId);
            if (replyUser != null) replyToNickname = replyUser.getNickname();
        }

        Comment comment = new Comment();
        comment.setWallpaperId(wallpaperId);
        comment.setUserId(userId);
        comment.setParentId(parentId);
        comment.setReplyToUserId(replyToUserId);
        comment.setContent(content);
        platformMapper.insertComment(comment);

        // 通知作品作者（非本人评论时）
        String snippet = content.length() > 36 ? content.substring(0, 36) + "…" : content;
        if (!Objects.equals(w.getAuthorId(), userId)) {
            Notification n = new Notification();
            n.setUserId(w.getAuthorId());
            n.setActorId(userId);
            n.setWallpaperId(wallpaperId);
            n.setCommentId(comment.getId());
            n.setType("comment");
            n.setMessage(user.getNickname() + " 评论了你的作品《" + w.getTitle() + "》：" + snippet);
            platformMapper.insertNotification(n);
        }
        // 如果是楼中楼回复且被回复人既不是自己也不是作者，额外发一条回复提醒
        if (replyToUserId != null && !Objects.equals(replyToUserId, userId) && !Objects.equals(replyToUserId, w.getAuthorId())) {
            Notification n = new Notification();
            n.setUserId(replyToUserId);
            n.setActorId(userId);
            n.setWallpaperId(wallpaperId);
            n.setCommentId(comment.getId());
            n.setType("reply");
            n.setMessage(user.getNickname() + " 在《" + w.getTitle() + "》下回复了你：" + snippet);
            platformMapper.insertNotification(n);
        }

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", comment.getId());
        row.put("wallpaperId", wallpaperId);
        row.put("userId", userId);
        row.put("parentId", parentId);
        row.put("replyToUserId", replyToUserId);
        row.put("replyToNickname", replyToNickname);
        row.put("content", content);
        row.put("createdAt", LocalDateTime.now());
        row.put("nickname", user.getNickname());
        row.put("username", user.getUsername());
        row.put("color", user.getColor());
        row.put("avatar", user.getAvatar());
        row.put("role", user.getRole());
        row.put("replies", new ArrayList<>());
        return row;
    }

    @Transactional
    public boolean deleteComment(Long userId, Long wallpaperId, Long commentId) {
        Comment existing = platformMapper.findComment(commentId);
        if (existing == null || !Objects.equals(existing.getWallpaperId(), wallpaperId)) {
            throw new BusinessException(404, "评论不存在");
        }
        User user = userMapper.findById(userId);
        if (user == null) throw new BusinessException(401, "用户不存在");
        boolean isOwner = Objects.equals(existing.getUserId(), userId);
        boolean isAdmin = "admin".equals(user.getRole());
        if (!isOwner && !isAdmin) throw new BusinessException(403, "仅评论作者或管理员可删除");
        platformMapper.deleteCommentWithReplies(commentId);
        return true;
    }

    @Transactional
    public boolean reportComment(Long userId, Long wallpaperId, Long commentId, Map<String, Object> body) {
        Comment existing = platformMapper.findComment(commentId);
        if (existing == null || !Objects.equals(existing.getWallpaperId(), wallpaperId)) {
            throw new BusinessException(404, "评论不存在");
        }
        String reason = WallpaperAssembler.text(body.get("reason"));
        if (reason.isEmpty()) reason = "评论违规";
        String detail = WallpaperAssembler.text(body.get("description"));
        String desc = "[评论#" + commentId + "] " + existing.getContent()
                + (detail.isEmpty() ? "" : " | 补充：" + detail);
        if (desc.length() > 480) desc = desc.substring(0, 480);

        Report report = new Report();
        report.setWallpaperId(wallpaperId);
        report.setUserId(userId);
        report.setReason(reason);
        report.setDescription(desc);
        platformMapper.insertReport(report);
        return true;
    }

    public List<Map<String, Object>> adminListComments() {
        return platformMapper.listAllCommentsAdmin();
    }

    @Transactional
    public boolean adminDeleteComment(Long commentId) {
        Comment existing = platformMapper.findComment(commentId);
        if (existing == null) throw new BusinessException(404, "评论不存在");
        platformMapper.deleteCommentWithReplies(commentId);
        return true;
    }
}
