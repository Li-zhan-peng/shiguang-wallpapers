package com.lumiwall.backend.mapper;

import com.lumiwall.backend.entity.Tag;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/** 标签表 CRUD 与引用计数（SQL 见 resources/mapper/TagMapper.xml）。 */
@Mapper
public interface TagMapper {

    List<Tag> findAll();

    Tag findById(@Param("id") Long id);

    Tag findByName(@Param("name") String name);

    int insert(Tag tag);

    int update(Tag tag);

    int deleteById(@Param("id") Long id);

    /** 统计 wallpaper_tag 中引用了该标签的数量，删除前检查 */
    long countReferences(@Param("tagId") Long tagId);
}
