package com.ishna.leetcodehintbackend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HintController {

    private final HintService hintService;

    public HintController(HintService hintService) {
        this.hintService = hintService;
    }

    @PostMapping("/api/hint")
    public HintResponse getHint(@RequestBody HintRequest request) {
        if (request.title() == null || request.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title is required");
        }
        if (request.description() == null || request.description().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description is required");
        }
        if (request.level() < 1 || request.level() > 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Level must be between 1 and 4");
        }

        return new HintResponse(hintService.getHint(request));
    }
}