package com.ishna.leetcodehintbackend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GeminiService(@Value("${gemini.api.key}") String apiKey,
                         @Value("${gemini.model}") String model) {
        this.restClient = RestClient.create("https://generativelanguage.googleapis.com");
        this.apiKey = apiKey;
        this.model = model;
    }

    public String generate(String systemInstruction, String prompt) {
        Map<String, Object> body = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemInstruction))
                ),
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                )
        );

        GeminiResponse response = restClient.post()
                .uri("/v1beta/models/{model}:generateContent", model)
                .header("x-goog-api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(GeminiResponse.class);

        if (response == null || response.candidates() == null || response.candidates().isEmpty()) {
            throw new IllegalStateException("Gemini returned no hint");
        }
        return response.candidates().get(0).content().parts().get(0).text();
    }

    // The parts of Gemini's JSON reply we care about:
    // {"candidates":[{"content":{"parts":[{"text":"the hint"}]}}]}
    record GeminiResponse(List<Candidate> candidates) {}
    record Candidate(Content content) {}
    record Content(List<Part> parts) {}
    record Part(String text) {}
}