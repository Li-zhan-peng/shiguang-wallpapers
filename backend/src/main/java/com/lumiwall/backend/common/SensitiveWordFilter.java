package com.lumiwall.backend.common;

import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/** 轻量敏感词检测器（支持评论发布前拦截广告/违规内容）。 */
@Component
public class SensitiveWordFilter {

    private static final List<String> BLOCKED_WORDS = Arrays.asList(
            "赌博", "博彩", "代开发票", "刷单兼职", "色情", "黄网", "外挂私服", "傻逼", "操你", "滚蛋", "垃圾网站"
    );

    public String findViolation(String content) {
        if (content == null || content.isBlank()) return null;
        String normalized = content.toLowerCase(Locale.ROOT).replaceAll("[\\s\\p{Punct}]+", "");
        for (String word : BLOCKED_WORDS) {
            if (normalized.contains(word.toLowerCase(Locale.ROOT))) {
                return word;
            }
        }
        return null;
    }
}
