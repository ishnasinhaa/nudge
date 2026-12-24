package com.ishna.leetcodehintbackend;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HintController {

    private final GeminiService geminiService;

    public HintController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/api/hint")
    public HintResponse getHint(@RequestBody HintRequest request) {
        String prompt = """
                You are a patient coding tutor helping a student who is stuck.
                Give ONE short hint (level %d of 4, where 1 is the smallest nudge)
                for the problem below. Do NOT write any code and do NOT reveal the full solution.

                Problem title: %s
                Problem description: %s
                """.formatted(request.level(), request.title(), request.description());

        String hint = geminiService.generate(prompt);
        return new HintResponse(hint);
    }
}