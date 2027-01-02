package com.lumiwall.backend.controller;

import com.lumiwall.backend.common.LoginRequired;
import com.lumiwall.backend.common.MultipartJson;
import com.lumiwall.backend.common.Result;
import com.lumiwall.backend.common.UserContext;
import com.lumiwall.backend.service.AiService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.Map;

/** AI 接口：配置 LUMIWALL_AI_API_KEY 后代理真实 OpenAI 兼容大模型，否则自动降级本地启发式规则。 */
@Tag(name = "AI 智能检索与识图")
@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @PostMapping("/search")
    public Result<Map<String, Object>> search(@RequestBody(required = false) Map<String, Object> body) {
        Object query = body == null ? null : body.get("query");
        return Result.ok(aiService.aiSearch(query == null ? "" : query.toString()));
    }

    @PostMapping("/tag-wallpaper")
    @LoginRequired
    public Result<Map<String, Object>> tagWallpaper(MultipartHttpServletRequest request) {
        MultipartFile file = request.getFile("file");
        String metadata = MultipartJson.metadata(request);
        return Result.ok(aiService.aiTagWallpaper(UserContext.userId(), file, metadata));
    }
}
