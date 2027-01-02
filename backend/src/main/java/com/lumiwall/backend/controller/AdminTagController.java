package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.AdminRequired;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.dto.NameRequest;
import com.lumiwall.backend.entity.Tag;
import com.lumiwall.backend.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import java.util.List;

/**
 * 标签管理接口（仅 admin）：列表、新增、改名、删除；被壁纸引用的标签不可删除。
 * 基础路径（含 context-path）：/api/admin/tags
 */
@io.swagger.v3.oas.annotations.tags.Tag(name = "标签管理")
@RestController
@RequestMapping("/admin/tags")
@RequiredArgsConstructor
@AdminRequired
public class AdminTagController {

    private final TagService tagService;

    @GetMapping
    public Result<List<Tag>> list() {
        return Result.ok(tagService.list());
    }

    @PostMapping
    public Result<Tag> create(@Valid @RequestBody NameRequest request) {
        return Result.ok("标签新增成功", tagService.create(request.getName()));
    }

    @PutMapping("/{id}")
    public Result<Tag> update(@PathVariable Long id, @Valid @RequestBody NameRequest request) {
        return Result.ok("标签修改成功", tagService.update(id, request.getName()));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        tagService.delete(id);
        return Result.ok();
    }
}
