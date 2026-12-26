package com.ishna.leetcodehintbackend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;

@Service
public class HintLimiter {

    private static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");

    private final int perUserLimit;
    private final int totalLimit;

    private final Map<String, Integer> usedByClient = new HashMap<>();
    private int usedInTotal = 0;
    private LocalDate day = LocalDate.now(ZONE);

    public HintLimiter(@Value("${nudge.limit.per-user}") int perUserLimit,
                       @Value("${nudge.limit.total}") int totalLimit) {
        this.perUserLimit = perUserLimit;
        this.totalLimit = totalLimit;
    }

    // Call before asking Gemini. Throws a 429 error if a limit is reached.
    public synchronized void useOne(String clientId) {
        resetIfNewDay();

        int used = usedByClient.getOrDefault(clientId, 0);
        if (used >= perUserLimit) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "You've used all " + perUserLimit + " hints for today. Come back tomorrow!");
        }
        if (usedInTotal >= totalLimit) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Nudge has reached its limit for today. Please try again tomorrow.");
        }

        usedByClient.put(clientId, used + 1);
        usedInTotal++;
    }

    // Call if Gemini failed, so the user doesn't lose a hint.
    public synchronized void giveBack(String clientId) {
        resetIfNewDay();

        int used = usedByClient.getOrDefault(clientId, 0);
        if (used > 0) {
            usedByClient.put(clientId, used - 1);
            usedInTotal--;
        }
    }

    private void resetIfNewDay() {
        LocalDate today = LocalDate.now(ZONE);
        if (!today.equals(day)) {
            day = today;
            usedByClient.clear();
            usedInTotal = 0;
        }
    }
}
