package com.lumiwall.backend.service;

import com.lumiwall.backend.entity.Category;

import java.util.List;

public interface CategoryService {

    List<Category> list();

    Category create(String name);

    Category update(Long id, String name);

    void delete(Long id);
}
