package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.AdminRequired;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.dto.NameRequest;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;

/**
 * 分类管理接口（仅 admin）：列表、新增、改名、删除；仍有壁纸的分类不可删除。
 * 基础路径（含 context-path）：/api/admin/categories
 */
@Tag(name = "分类管理")
@RestController
@RequestMapping("/admin/categories")
@RequiredArgsConstructor
@AdminRequired
public class AdminCategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public Result<List<Category>> list() {
        return Result.ok(categoryService.list());
    }

    @PostMapping
    public Result<Category> create(@Valid @RequestBody NameRequest request) {
        return Result.ok("分类新增成功", categoryService.create(request.getName()));
    }

    @PutMapping("/{id}")
    public Result<Category> update(@PathVariable Long id, @Valid @RequestBody NameRequest request) {
        return Result.ok("分类修改成功", categoryService.update(id, request.getName()));
    }

    @DeleteMapping("/{id}")
    public Result<Void> delete(@PathVariable Long id) {
        categoryService.delete(id);
        return Result.ok();
    }
}
