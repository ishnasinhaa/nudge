package com.ishna.leetcodehintbackend;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HintController {

    @PostMapping("/api/hint")
    public HintResponse getHint(@RequestBody HintRequest request) {
        String fakeHint = "Level " + request.level() + " hint for: " + request.title();
        return new HintResponse(fakeHint);
    }
}
