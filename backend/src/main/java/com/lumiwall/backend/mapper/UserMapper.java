package com.lumiwall.backend.mapper;

import com.lumiwall.backend.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface UserMapper {

    User findByUsername(@Param("username") String username);

    User findById(@Param("id") Long id);

    User findByEmail(@Param("email") String email);

    int insert(User user);

    /** 更新个人资料字段 nickname、email、bio、color（SQL 见 UserMapper.xml）。 */
    int updateProfile(User user);
}
