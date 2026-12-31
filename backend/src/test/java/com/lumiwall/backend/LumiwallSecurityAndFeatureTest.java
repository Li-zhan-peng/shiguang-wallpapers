package com.lumiwall.backend;

import com.lumiwall.backend.common.AuthInterceptor;
import com.lumiwall.backend.common.GlobalExceptionHandler;
import com.lumiwall.backend.common.RateLimitInterceptor;
import com.lumiwall.backend.common.SensitiveWordFilter;
import com.lumiwall.backend.config.WebMvcConfig;
import com.lumiwall.backend.controller.AdminController;
import com.lumiwall.backend.controller.AiController;
import com.lumiwall.backend.controller.AuthController;
import com.lumiwall.backend.controller.WallpaperController;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.entity.Wallpaper;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.mapper.PlatformMapper;
import com.lumiwall.backend.mapper.TagMapper;
import com.lumiwall.backend.mapper.UserMapper;
import com.lumiwall.backend.service.AdminService;
import com.lumiwall.backend.service.AiService;
import com.lumiwall.backend.service.CommentService;
import com.lumiwall.backend.service.FileStorageService;
import com.lumiwall.backend.service.InteractionService;
import com.lumiwall.backend.service.UserService;
import com.lumiwall.backend.service.WallpaperAssembler;
import com.lumiwall.backend.service.WallpaperService;
import com.lumiwall.backend.util.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;
import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        AuthController.class,
        AdminController.class,
        WallpaperController.class,
        AiController.class
})
@Import({
        WebMvcConfig.class,
        AuthInterceptor.class,
        RateLimitInterceptor.class,
        GlobalExceptionHandler.class,
        JwtUtil.class,
        SensitiveWordFilter.class,
        WallpaperAssembler.class,
        AdminService.class,
        CommentService.class,
        AiService.class
})
@TestPropertySource(properties = {
        "lumiwall.jwt.secret=test-secret-key-with-more-than-32-bytes-length-2026",
        "lumiwall.jwt.expire-seconds=3600",
        "lumiwall.ai.api-key="
})
class LumiwallSecurityAndFeatureTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private RateLimitInterceptor rateLimitInterceptor;

    @MockBean
    private UserMapper userMapper;

    @MockBean
    private PlatformMapper platformMapper;

    @MockBean
    private CategoryMapper categoryMapper;

    @MockBean
    private TagMapper tagMapper;

    @MockBean
    private PasswordEncoder passwordEncoder;

    @MockBean
    private UserService userService;

    @MockBean
    private WallpaperService wallpaperService;

    @MockBean
    private InteractionService interactionService;

    @MockBean
    private FileStorageService fileStorageService;

    private User activeUser;
    private User disabledUser;
    private User adminUser;

    @BeforeEach
    void setUp() {
        rateLimitInterceptor.reset();

        activeUser = new User();
        activeUser.setId(2L);
        activeUser.setUsername("creator");
        activeUser.setNickname("创作者");
        activeUser.setRole("user");
        activeUser.setStatus("active");

        disabledUser = new User();
        disabledUser.setId(3L);
        disabledUser.setUsername("banned");
        disabledUser.setNickname("禁用账号");
        disabledUser.setRole("user");
        disabledUser.setStatus("disabled");

        adminUser = new User();
        adminUser.setId(1L);
        adminUser.setUsername("admin");
        adminUser.setNickname("管理员");
        adminUser.setRole("admin");
        adminUser.setStatus("active");

        when(userMapper.findById(1L)).thenReturn(adminUser);
        when(userMapper.findById(2L)).thenReturn(activeUser);
        when(userMapper.findById(3L)).thenReturn(disabledUser);
    }

    @Test
    @DisplayName("未登录访问需鉴权接口返回 code=401")
    void unauthenticatedReturns401() throws Exception {
        mockMvc.perform(get("/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    @DisplayName("普通用户越权访问管理员接口返回 code=403")
    void nonAdminCannotAccessAdminEndpoints() throws Exception {
        String token = jwtUtil.generate(activeUser.getId(), activeUser.getUsername(), activeUser.getRole());
        mockMvc.perform(get("/admin/dashboard")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(403))
                .andExpect(jsonPath("$.message").value("无管理员权限"));
    }

    @Test
    @DisplayName("禁用账号即使持有有效 Token 也立即被拦截返回 code=403")
    void disabledUserImmediatelyBlocked() throws Exception {
        String token = jwtUtil.generate(disabledUser.getId(), disabledUser.getUsername(), disabledUser.getRole());
        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(403))
                .andExpect(jsonPath("$.message").value("账号已被禁用"));
    }

    @Test
    @DisplayName("审核驳回未填写原因时返回 code=400")
    void auditRejectRequiresReason() throws Exception {
        Wallpaper pending = new Wallpaper();
        pending.setId(10L);
        pending.setStatus("pending");
        when(platformMapper.findWallpaper(10L)).thenReturn(pending);

        String adminToken = jwtUtil.generate(adminUser.getId(), adminUser.getUsername(), adminUser.getRole());
        mockMvc.perform(put("/admin/wallpapers/10/audit")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"rejected\",\"reason\":\"   \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(400))
                .andExpect(jsonPath("$.message").value("驳回必须填写原因"));
    }

    @Test
    @DisplayName("评论包含敏感词时被拦截返回 code=400")
    void commentBlocksSensitiveWords() throws Exception {
        Wallpaper approved = new Wallpaper();
        approved.setId(20L);
        approved.setStatus("approved");
        approved.setAuthorId(1L);
        approved.setTitle("测试壁纸");
        when(platformMapper.findWallpaper(20L)).thenReturn(approved);

        String userToken = jwtUtil.generate(activeUser.getId(), activeUser.getUsername(), activeUser.getRole());
        mockMvc.perform(post("/wallpapers/20/comments")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"加微信刷单兼职日入过千\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    @DisplayName("高频提交举报触发滑动窗口限流返回 code=429")
    void reportRateLimitReturns429() throws Exception {
        when(interactionService.report(any(), any(), any())).thenReturn(true);
        String userToken = jwtUtil.generate(activeUser.getId(), activeUser.getUsername(), activeUser.getRole());

        for (int i = 0; i < 6; i++) {
            mockMvc.perform(post("/wallpapers/20/report")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"reason\":\"画质问题\"}"))
                    .andExpect(jsonPath("$.code").value(200));
        }

        mockMvc.perform(post("/wallpapers/20/report")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"画质问题\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(429));
    }

    @Test
    @DisplayName("AI 自然语言搜索未配置外部 Key 时自动降级本地规则解析")
    void aiSearchLocalFallbackParsesIntent() throws Exception {
        Category c1 = new Category();
        c1.setId(1L);
        c1.setName("科技未来");
        when(categoryMapper.findAll()).thenReturn(Collections.singletonList(c1));

        mockMvc.perform(post("/ai/search")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"蓝色 4K 程序员 科技\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.color").value("蓝色"))
                .andExpect(jsonPath("$.data.category").value("科技未来"))
                .andExpect(jsonPath("$.data.minResolution").value(3840))
                .andExpect(jsonPath("$.data.provider").value("local-heuristic"));
    }
}
