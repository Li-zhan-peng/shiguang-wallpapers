package com.lumiwall.backend.common;

import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * 兼容前端两种 multipart 写法：
 * 1) form.append('metadata', new Blob([JSON.stringify(fields)], {type:'application/json'}))
 *    —— Tomcat 会把它当作文件 part；
 * 2) form.append('metadata', JSON.stringify(fields))
 *    —— 普通表单字段，request.getParameter 可取。
 */
public final class MultipartJson {
    private MultipartJson() {
    }

    public static String metadata(MultipartHttpServletRequest request) {
        String plain = request.getParameter("metadata");
        if (plain != null) return plain;
        MultipartFile part = request.getFile("metadata");
        if (part == null) return null;
        try {
            return new String(part.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new BusinessException(400, "无法读取上传的 metadata");
        }
    }
}
