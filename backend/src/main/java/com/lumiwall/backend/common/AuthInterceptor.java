package com.lumiwall.backend.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lumiwall.backend.entity.User;
import com.lumiwall.backend.mapper.UserMapper;
import com.lumiwall.backend.util.JwtUtil;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * 根据 Controller 上的 @LoginRequired / @AdminRequired 做登录与角色校验。
 * 角色和状态以数据库为准，不只信任 token 里的旧信息。
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    private final JwtUtil jwtUtil;
    private final UserMapper userMapper;
    private final ObjectMapper objectMapper;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        if (!(handler instanceof HandlerMethod handlerMethod)) {
            return true;
        }

        boolean needAdmin = hasAnnotation(handlerMethod, AdminRequired.class);
        boolean needLogin = hasAnnotation(handlerMethod, LoginRequired.class);
        if (!needLogin && !needAdmin) {
            return true;
        }

        String authorization = request.getHeader("Authorization");
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return writeError(response, 401, "请先登录");
        }

        String token = authorization.substring(7).trim();
        if (token.isEmpty()) {
            return writeError(response, 401, "请先登录");
        }

        Long userId;
        try {
            Claims claims = jwtUtil.parse(token);
            userId = Long.valueOf(claims.getSubject());
        } catch (JwtException | IllegalArgumentException e) {
            return writeError(response, 401, "登录已失效，请重新登录");
        }

        User user = userMapper.findById(userId);
        if (user == null) {
            return writeError(response, 401, "用户不存在");
        }
        if (!"active".equals(user.getStatus())) {
            return writeError(response, 403, "账号已被禁用");
        }
        if (needAdmin && !"admin".equals(user.getRole())) {
            return writeError(response, 403, "无管理员权限");
        }

        UserContext.set(new UserContext.CurrentUser(user.getId(), user.getUsername(), user.getRole()));
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        UserContext.clear();
    }

    private boolean hasAnnotation(HandlerMethod handlerMethod, Class<? extends java.lang.annotation.Annotation> type) {
        if (handlerMethod.getMethodAnnotation(type) != null) {
            return true;
        }
        return AnnotatedElementUtils.findMergedAnnotation(handlerMethod.getBeanType(), type) != null;
    }

    private boolean writeError(HttpServletResponse response, int code, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_OK);
        response.setCharacterEncoding("UTF-8");
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write(objectMapper.writeValueAsString(Result.error(code, message)));
        return false;
    }
}
