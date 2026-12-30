package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.MultipartJson;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.service.StudioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.Collections;
import java.util.Map;

/** 本地启发式 AI 接口（不调用外部大模型，也不消耗 API Key）。 */
@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

    private final StudioService studioService;

    @PostMapping("/search")
    public Result<Map<String, Object>> search(@RequestBody(required = false) Map<String, Object> body) {
        Object query = body == null ? null : body.get("query");
        return Result.ok(studioService.aiSearch(query == null ? "" : query.toString()));
    }

    @PostMapping("/tag-wallpaper")
    @LoginRequired
    public Result<Map<String, Object>> tagWallpaper(MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok(studioService.aiTagWallpaper(UserContext.userId(), file, metadata));
    }
}
