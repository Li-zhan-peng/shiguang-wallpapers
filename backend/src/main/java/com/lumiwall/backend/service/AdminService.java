package com.lumiwall.backend.service;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.dto.UserVO;
import com.lumiwall.backend.dto.WallpaperVO;
import com.lumiwall.backend.entity.AuditLog;
import com.lumiwall.backend.entity.Report;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** 管理后台服务：看板统计、审核、壁纸上下架、用户管理、举报处理。 */
@Service
@RequiredArgsConstructor
public class AdminService {

    private static final Pattern EMAIL = Pattern.compile("^\\S+@\\S+\\.\\S+$");

    private final PlatformMapper platformMapper;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final WallpaperAssembler assembler;

    public Map<String, Object> dashboard() {
        List<Wallpaper> all = platformMapper.listAllWallpapers();
        long pending = all.stream().filter(w -> "pending".equals(w.getStatus())).count();
        long approved = all.stream().filter(w -> "approved".equals(w.getStatus())).count();
        long rejected = all.stream().filter(w -> "rejected".equals(w.getStatus())).count();
        long offline = all.stream().filter(w -> "offline".equals(w.getStatus())).count();
        long downloads = all.stream().mapToLong(w -> w.getDownloadCount() == null ? 0 : w.getDownloadCount()).sum();
        long favorites = all.stream().mapToLong(w -> w.getFavoriteCount() == null ? 0 : w.getFavoriteCount()).sum();
        long reportPending = platformMapper.listReports().stream().filter(r -> "pending".equals(r.getStatus())).count();
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("userCount", platformMapper.listUsers().size());
        data.put("wallpaperCount", all.size());
        data.put("pendingCount", pending);
        data.put("approvedCount", approved);
        data.put("rejectedCount", rejected);
        data.put("offlineCount", offline);
        data.put("downloadTotal", downloads);
        data.put("favoriteTotal", favorites);
        data.put("reportPendingCount", reportPending);
        return data;
    }

    public List<WallpaperVO> adminWallpapers() {
        return assembler.toVOs(platformMapper.listAllWallpapers());
    }

    public List<WallpaperVO> adminReviews() {
        return assembler.toVOs(platformMapper.listAllWallpapers().stream()
                .filter(w -> "pending".equals(w.getStatus())).collect(Collectors.toList()));
    }

    public List<AuditLog> adminAudits() {
        return platformMapper.listAudits();
    }

    public List<Report> adminReports() {
        return platformMapper.listReports();
    }

    @Transactional
    public WallpaperVO audit(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Wallpaper w = assembler.requireWallpaper(id);
        if (!"pending".equals(w.getStatus())) throw new BusinessException(409, "作品已处理");
        String status = WallpaperAssembler.text(body.get("status"));
        String reason = WallpaperAssembler.text(body.get("reason"));
        if (!"approved".equals(status) && !"rejected".equals(status)) throw new BusinessException(400, "审核结果无效");
        if ("rejected".equals(status) && reason.isEmpty()) throw new BusinessException(400, "驳回必须填写原因");
        platformMapper.adminSetStatus(id, status, "rejected".equals(status) ? reason : "", reason, "", adminId, adminName);
        AuditLog log = new AuditLog();
        log.setWallpaperId(id);
        log.setAdminId(adminId);
        log.setAdminName(adminName);
        log.setStatus(status);
        log.setReason(reason);
        platformMapper.insertAuditLog(log);
        return assembler.toVO(assembler.requireWallpaper(id));
    }

    public WallpaperVO adminSetWallpaperStatus(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Wallpaper w = assembler.requireWallpaper(id);
        String status = WallpaperAssembler.text(body.get("status"));
        if (!"offline".equals(status) && !"approved".equals(status)) throw new BusinessException(400, "当前状态无法操作");
        if (!"approved".equals(w.getStatus()) && !"offline".equals(w.getStatus())) throw new BusinessException(409, "当前状态无法操作");
        String reason = WallpaperAssembler.text(body.get("reason"));
        String offlineReason = "offline".equals(status) ? (reason.isEmpty() ? "管理员下架" : reason) : "";
        platformMapper.adminSetStatus(id, status, w.getRejectReason() == null ? "" : w.getRejectReason(),
                "offline".equals(status) ? offlineReason : "", offlineReason, adminId, adminName);
        return assembler.toVO(assembler.requireWallpaper(id));
    }

    @Transactional
    public boolean adminDeleteWallpaper(Long id) {
        Wallpaper w = assembler.requireWallpaper(id);
        assembler.removeWallpaper(w);
        return true;
    }

    public List<UserVO> adminUsers() {
        return platformMapper.listUsers().stream().map(UserVO::from).collect(Collectors.toList());
    }

    @Transactional
    public UserVO adminCreateUser(Map<String, Object> body) {
        String username = WallpaperAssembler.text(body.get("username"));
        String nickname = WallpaperAssembler.text(body.get("nickname"));
        String email = WallpaperAssembler.text(body.get("email")).toLowerCase(Locale.ROOT);
        String password = WallpaperAssembler.text(body.get("password"));
        if (!username.matches("^[a-zA-Z0-9_]{3,20}$")) throw new BusinessException(400, "用户名需为 3-20 位字母、数字或下划线");
        if (userMapper.findByUsername(username) != null) throw new BusinessException(409, "用户名已存在");
        if (nickname.isEmpty() || nickname.length() > 50) throw new BusinessException(400, "昵称不能为空且不超过 50 字");
        if (!EMAIL.matcher(email).matches()) throw new BusinessException(400, "邮箱格式不正确");
        if (platformMapper.findUserIdByEmail(email) != null) throw new BusinessException(409, "邮箱已被使用");
        if (password.length() < 6 || password.length() > 72) throw new BusinessException(400, "初始密码需为 6-72 位");

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(password));
        user.setNickname(nickname);
        user.setEmail(email);
        user.setRole("user");
        user.setStatus("active");
        user.setBio("");
        user.setColor("#258b83");
        user.setAvatar("");
        user.setCreatedAt(LocalDateTime.now());
        userMapper.insert(user);
        return UserVO.from(user);
    }

    @Transactional
    public UserVO adminUpdateUser(Long id, Map<String, Object> body) {
        User target = userMapper.findById(id);
        if (target == null) throw new BusinessException(404, "用户不存在");
        String resetPassword = WallpaperAssembler.text(body.get("resetPassword"));
        if (!resetPassword.isEmpty()) {
            if (resetPassword.length() < 6 || resetPassword.length() > 72) throw new BusinessException(400, "密码至少 6 位");
            platformMapper.updateUserPassword(id, passwordEncoder.encode(resetPassword));
            return UserVO.from(userMapper.findById(id));
        }
        String status = WallpaperAssembler.text(body.get("status"));
        if (status.isEmpty()) status = target.getStatus();
        String role = WallpaperAssembler.text(body.get("role"));
        if ("admin".equals(target.getRole()) && ("disabled".equals(status) || (!role.isEmpty() && !"admin".equals(role)))) {
            throw new BusinessException(400, "管理员账号受保护");
        }
        if (!"active".equals(status) && !"disabled".equals(status)) throw new BusinessException(400, "用户状态无效");
        String nickname = WallpaperAssembler.text(body.get("nickname"));
        String email = WallpaperAssembler.text(body.get("email")).toLowerCase(Locale.ROOT);
        if (nickname.isEmpty() || !EMAIL.matcher(email).matches()) throw new BusinessException(400, "请填写有效昵称和邮箱");
        Long ownerId = platformMapper.findUserIdByEmail(email);
        if (ownerId != null && !Objects.equals(ownerId, id)) throw new BusinessException(409, "邮箱已被其他账号使用");
        platformMapper.updateUserAdmin(id, nickname, email, status);
        return UserVO.from(userMapper.findById(id));
    }

    @Transactional
    public boolean adminDeleteUser(Long id) {
        User target = userMapper.findById(id);
        if (target == null) throw new BusinessException(404, "用户不存在");
        if ("admin".equals(target.getRole())) throw new BusinessException(400, "管理员账号不可删除");
        if (platformMapper.countUserReferences(id) > 0) {
            throw new BusinessException(409, "该用户存在关联作品或互动记录，无法删除");
        }
        platformMapper.deleteUserById(id);
        return true;
    }

    @Transactional
    public Report adminHandleReport(Long adminId, String adminName, Long id, Map<String, Object> body) {
        Report report = platformMapper.findReport(id);
        if (report == null) throw new BusinessException(404, "举报记录不存在");
        if (!"pending".equals(report.getStatus())) throw new BusinessException(409, "举报已处理");
        String status = WallpaperAssembler.text(body.get("status"));
        if (!"processed".equals(status) && !"ignored".equals(status)) throw new BusinessException(400, "处理状态无效");
        String remark = WallpaperAssembler.text(body.get("remark"));
        if (remark.length() > 300) throw new BusinessException(400, "处理备注不能超过 300 字");
        if (WallpaperAssembler.isTrue(body.get("offline"))) {
            Wallpaper w = platformMapper.findWallpaper(report.getWallpaperId());
            if (w != null && "approved".equals(w.getStatus())) {
                String reason = remark.isEmpty() ? "举报处理下架" : remark;
                platformMapper.adminSetStatus(w.getId(), "offline", w.getRejectReason() == null ? "" : w.getRejectReason(),
                        reason, reason, adminId, adminName);
                AuditLog log = new AuditLog();
                log.setWallpaperId(w.getId());
                log.setAdminId(adminId);
                log.setAdminName(adminName);
                log.setStatus("offline");
                log.setReason(reason);
                platformMapper.insertAuditLog(log);
            }
        }
        platformMapper.handleReport(id, status, remark, adminId);
        return platformMapper.findReport(id);
    }
}
