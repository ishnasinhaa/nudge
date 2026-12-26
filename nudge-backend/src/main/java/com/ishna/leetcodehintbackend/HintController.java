package com.ishna.leetcodehintbackend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HintController {

    private final HintService hintService;
    private final HintLimiter hintLimiter;

    public HintController(HintService hintService, HintLimiter hintLimiter) {
        this.hintService = hintService;
        this.hintLimiter = hintLimiter;
    }

    @PostMapping("/api/hint")
    public HintResponse getHint(@RequestBody HintRequest request,
                                @RequestHeader(value = "X-Client-Id", required = false) String clientId) {
        if (clientId == null || clientId.isBlank() || clientId.length() > 64) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Client ID is missing or invalid");
        }
        if (request.title() == null || request.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title is required");
        }
        if (request.description() == null || request.description().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description is required");
        }
        if (request.level() < 1 || request.level() > 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Level must be between 1 and 4");
        }

        hintLimiter.useOne(clientId);
        try {
            return new HintResponse(hintService.getHint(request));
        } catch (RuntimeException e) {
            hintLimiter.giveBack(clientId);
            throw e;
        }
    }
}