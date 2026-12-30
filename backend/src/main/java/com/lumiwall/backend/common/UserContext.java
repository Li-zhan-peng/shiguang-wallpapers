package com.lumiwall.backend.common;

/**
 * 保存当前请求的登录用户，由 AuthInterceptor 写入、请求结束后清理。
 * 使用 ThreadLocal，不要在异步线程里直接读取。
 */
public final class UserContext {

    public record CurrentUser(Long id, String username, String role) {
    }

    private static final ThreadLocal<CurrentUser> HOLDER = new ThreadLocal<>();

    private UserContext() {
    }

    public static void set(CurrentUser user) {
        HOLDER.set(user);
    }

    public static CurrentUser get() {
        return HOLDER.get();
    }

    public static Long userId() {
        CurrentUser current = get();
        return current == null ? null : current.id();
    }

    public static void clear() {
        HOLDER.remove();
    }
}
