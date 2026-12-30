package com.lumiwall.backend.service.impl;

import com.lumiwall.backend.common.BusinessException;
import com.lumiwall.backend.entity.Tag;
import com.lumiwall.backend.mapper.TagMapper;
import com.lumiwall.backend.service.TagService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 标签管理业务实现。
 */
@Service
@RequiredArgsConstructor
public class TagServiceImpl implements TagService {

    private final TagMapper tagMapper;

    @Override
    public List<Tag> list() {
        return tagMapper.findAll();
    }

    @Override
    public Tag create(String name) {
        String normalized = normalizeName(name);
        if (tagMapper.findByName(normalized) != null) {
            throw new BusinessException(409, "标签名称已存在");
        }
        Tag tag = new Tag();
        tag.setName(normalized);
        tagMapper.insert(tag);
        return tagMapper.findById(tag.getId());
    }

    @Override
    public Tag update(Long id, String name) {
        String normalized = normalizeName(name);
        if (tagMapper.findById(id) == null) {
            throw new BusinessException(404, "标签不存在");
        }
        Tag sameName = tagMapper.findByName(normalized);
        if (sameName != null && !sameName.getId().equals(id)) {
            throw new BusinessException(409, "标签名称已存在");
        }
        Tag tag = new Tag();
        tag.setId(id);
        tag.setName(normalized);
        tagMapper.update(tag);
        return tagMapper.findById(id);
    }

    @Override
    public void delete(Long id) {
        if (tagMapper.findById(id) == null) {
            throw new BusinessException(404, "标签不存在");
        }
        if (tagMapper.countReferences(id) > 0) {
            throw new BusinessException(409, "该标签已被壁纸使用，不能删除");
        }
        tagMapper.deleteById(id);
    }

    private String normalizeName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new BusinessException(400, "标签名称不能为空");
        }
        return name.trim();
    }
}
