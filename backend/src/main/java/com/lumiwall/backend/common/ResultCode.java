package com.lumiwall.backend.common;

import lombok.Getter;

/**
 * 统一响应状态码枚举（与前端接口约定保持一致）
 */
@Getter
public enum ResultCode {

    SUCCESS(200, "成功"),

    /* 参数错误 */
    BAD_REQUEST(400, "请求参数不合法"),

    /* 用户与权限错误 */
    UNAUTHORIZED(401, "请先登录"),
    TOKEN_INVALID(401, "登录已失效，请重新登录"),
    FORBIDDEN(403, "无访问权限"),
    USER_DISABLED(403, "账号已被禁用"),

    /* 数据与业务错误 */
    NOT_FOUND(404, "资源不存在"),
    CONFLICT(409, "数据冲突或已存在"),

    /* 系统错误 */
    INTERNAL_ERROR(500, "服务器内部错误");

    private final int code;
    private final String message;

    ResultCode(int code, String message) {
        this.code = code;
        this.message = message;
    }
}
