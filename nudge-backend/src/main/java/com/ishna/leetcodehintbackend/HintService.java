package com.ishna.leetcodehintbackend;

import org.springframework.stereotype.Service;

@Service
public class HintService {

    private static final String SYSTEM_RULES = """
            You are Nudge, a patient coding tutor for students practicing LeetCode-style problems.
            Your job is to help the student think, not to solve the problem for them.

            Strict rules:
            - Never write code in any programming language, not even one line.
            - Only reveal as much as the requested hint level allows.
            - Keep the answer under 80 words.
            - Use simple, friendly language. No headings.
                                    - Write plain text only. No markdown: no backticks, asterisks or bold. Numbered lines like "1." are fine when steps are requested.
            """;

    private final GeminiService geminiService;

    public HintService(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    public String getHint(HintRequest request) {
        String levelInstruction = switch (request.level()) {
            case 1 -> """
                    LEVEL 1 - REPHRASE: Explain what the problem is asking in simple words,
                    using a tiny example. Do not mention any technique, algorithm or data structure.
                    """;
            case 2 -> """
                    LEVEL 2 - NUDGE: Ask ONE guiding question or point out ONE key observation
                    that moves the student toward the right idea.
                    Do not name the algorithm or data structure.
                    """;
            case 3 -> """
                                case 3 -> ""
            LEVEL 3 - APPROACH: Name the key technique or data structure and explain
            in 1-2 sentences WHY it makes the problem easier, plus the time complexity.
                    Do NOT describe what to do step by step or inside the loop.
                    Leave the student to work out how to apply it.
                    """;
            case 4 -> """
                    LEVEL 4 - STEPS: Give the algorithm as short numbered steps in plain English.
                    No programming language syntax at all.
                    """;
            default -> throw new IllegalArgumentException("Level must be between 1 and 4");
        };

        String userPrompt = """
                %s
                Problem title: %s
                Problem description: %s
                """.formatted(levelInstruction, request.title(), request.description());

        return geminiService.generate(SYSTEM_RULES, userPrompt);
    }
}