package com.lumiwall.backend.mapper;

import com.lumiwall.backend.entity.Category;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** 分类表 CRUD 与引用计数（SQL 见 resources/mapper/CategoryMapper.xml）。 */
@Mapper
public interface CategoryMapper {

    List<Category> findAll();

    Category findById(@Param("id") Long id);

    Category findByName(@Param("name") String name);

    int insert(Category category);

    int update(Category category);

    int deleteById(@Param("id") Long id);

    /** 统计 wallpaper 中引用了该分类的数量，删除前检查 */
    long countReferences(@Param("categoryId") Long categoryId);
}
