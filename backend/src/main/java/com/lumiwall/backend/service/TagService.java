package com.lumiwall.backend.service;

import com.lumiwall.backend.entity.Tag;

import java.util.List;

public interface TagService {

    List<Tag> list();

    Tag create(String name);

    Tag update(Long id, String name);

    void delete(Long id);
}
