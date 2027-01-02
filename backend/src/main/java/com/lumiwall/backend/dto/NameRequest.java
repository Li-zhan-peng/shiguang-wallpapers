package com.lumiwall.backend.dto;

import lombok.Data;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 分类 / 标签新增、改名共用的请求体：{ "name": "自然风光" }
 */
@Data
public class NameRequest {

    @NotBlank(message = "名称不能为空")
    @Size(max = 50, message = "名称最多 50 个字符")
    private String name;
}
