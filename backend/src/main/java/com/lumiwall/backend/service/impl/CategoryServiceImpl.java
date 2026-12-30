package com.lumiwall.backend.service.impl;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.entity.Category;
import com.lumiwall.backend.mapper.CategoryMapper;
import com.lumiwall.backend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 分类管理业务实现。
 */
@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryMapper categoryMapper;

    @Override
    public List<Category> list() {
        return categoryMapper.findAll();
    }

    @Override
    public Category create(String name) {
        String normalized = normalizeName(name);
        if (categoryMapper.findByName(normalized) != null) {
            throw new BusinessException(409, "分类名称已存在");
        }
        Category category = new Category();
        category.setName(normalized);
        categoryMapper.insert(category);
        return categoryMapper.findById(category.getId());
    }

    @Override
    public Category update(Long id, String name) {
        String normalized = normalizeName(name);
        if (categoryMapper.findById(id) == null) {
            throw new BusinessException(404, "分类不存在");
        }
        Category sameName = categoryMapper.findByName(normalized);
        if (sameName != null && !sameName.getId().equals(id)) {
            throw new BusinessException(409, "分类名称已存在");
        }
        Category category = new Category();
        category.setId(id);
        category.setName(normalized);
        categoryMapper.update(category);
        return categoryMapper.findById(id);
    }

    @Override
    public void delete(Long id) {
        if (categoryMapper.findById(id) == null) {
            throw new BusinessException(404, "分类不存在");
        }
        if (categoryMapper.countReferences(id) > 0) {
            throw new BusinessException(409, "该分类下仍有壁纸，不能删除");
        }
        categoryMapper.deleteById(id);
    }

    private String normalizeName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new BusinessException(400, "分类名称不能为空");
        }
        return name.trim();
    }
}
