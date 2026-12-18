package io.github.ondondon.tideboard;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;

/** A validated destination and its wire format. No credentials are held in this object. */
final class AiProvider {
    static final String OPENAI = "https://api.openai.com/v1/responses";
    static final String ANTHROPIC = "https://api.anthropic.com/v1/messages";
    static final String OPENROUTER = "https://openrouter.ai/api/v1/chat/completions";

    final String kind;
    final String endpoint;
    final String model;

    AiProvider(String kind, String endpoint, String model) {
        if (kind == null || endpoint == null || model == null) throw new IllegalArgumentException();
        boolean bridge = "codex".equals(kind) || "claude".equals(kind)
                || "agy".equals(kind) || "copilot".equals(kind);
        if (bridge ? !model.isEmpty() : !model.matches("[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}")) {
            throw new IllegalArgumentException();
        }
        switch (kind) {
            case "openai":
                this.endpoint = fixed(endpoint, OPENAI);
                break;
            case "anthropic":
                this.endpoint = fixed(endpoint, ANTHROPIC);
                break;
            case "openrouter":
                this.endpoint = fixed(endpoint, OPENROUTER);
                break;
            case "compatible":
            case "claude":
            case "codex":
            case "agy":
            case "copilot":
                validateUrl(endpoint, bridge ? "/v1/analyze" : "/chat/completions");
                this.endpoint = endpoint;
                break;
            default:
                throw new IllegalArgumentException();
        }
        this.kind = kind;
        this.model = model;
    }

    private static String fixed(String supplied, String expected) {
        if (!supplied.isEmpty() && !expected.equals(supplied)) throw new IllegalArgumentException();
        return expected;
    }

    private static void validateUrl(String endpoint, String suffix) {
        if (endpoint.length() > 1024 || !endpoint.matches("https://[A-Za-z0-9.-]+(:[0-9]+)?/[A-Za-z0-9._~/-]+")) {
            throw new IllegalArgumentException();
        }
        URI uri = URI.create(endpoint);
        String path = uri.getRawPath();
        if (uri.getHost() == null || uri.getRawAuthority().endsWith(":")
                || uri.getPort() == 0 || uri.getPort() > 65535
                || !path.endsWith(suffix) || path.contains("//")
                || path.contains("/./") || path.contains("/../")) {
            throw new IllegalArgumentException();
        }
    }

    static boolean validPrompt(String eventUrl, String prompt) {
        return Routes.eventLink(eventUrl) && prompt != null && prompt.length() <= 12000
                && prompt.contains(eventUrl);
    }

    static boolean validToken(String token) {
        return token != null && token.matches("[!-~]{1,4096}");
    }

    JSONObject metadata() throws JSONException {
        return new JSONObject().put("kind", kind).put("endpoint", endpoint).put("model", model);
    }

    Map<String, String> headers(String token) {
        if (!validToken(token)) throw new IllegalArgumentException();
        Map<String, String> headers = new LinkedHashMap<>();
        headers.put("Content-Type", "application/json; charset=utf-8");
        headers.put("Accept", "application/json");
        if ("anthropic".equals(kind)) {
            headers.put("x-api-key", token);
            headers.put("anthropic-version", "2026-10-21");
        } else {
            headers.put("Authorization", "Bearer " + token);
        }
        return headers;
    }

    JSONObject request(String prompt) throws JSONException {
        JSONObject body = new JSONObject();
        switch (kind) {
            case "openai":
                return body.put("model", model).put("input", prompt).put("store", false);
            case "anthropic":
            case "openrouter":
            case "compatible":
                JSONObject user = new JSONObject().put("role", "user").put("content", prompt);
                body.put("model", model).put("messages", new JSONArray().put(user));
                return "anthropic".equals(kind) ? body.put("max_tokens", 1800) : body.put("stream", false);
            default:
                return body.put("engine", kind).put("prompt", prompt);
        }
    }

    String response(String json, String token) throws JSONException {
        JSONObject body = new JSONObject(json);
        if (!body.isNull("error")) throw new IllegalArgumentException();
        StringBuilder answer = new StringBuilder();
        switch (kind) {
            case "openai":
                JSONArray output = body.getJSONArray("output");
                for (int i = 0; i < output.length(); i++) {
                    JSONObject item = output.getJSONObject(i);
                    if ("message".equals(item.optString("type"))) {
                        appendText(answer, item.getJSONArray("content"), "output_text");
                    }
                }
                break;
            case "anthropic":
                appendText(answer, body.getJSONArray("content"), "text");
                break;
            case "openrouter":
            case "compatible":
                JSONObject message = body.getJSONArray("choices").getJSONObject(0).getJSONObject("message");
                answer.append(text(message, "content"));
                break;
            default:
                answer.append(text(body, "text"));
        }
        String result = answer.toString().trim();
        // Never surface error bodies, headers, or a credential echoed by an endpoint.
        if (result.isEmpty() || result.length() > 65536 || result.contains(token)) throw new IllegalArgumentException();
        return result;
    }

    private static String text(JSONObject object, String field) throws JSONException {
        Object value = object.get(field);
        if (!(value instanceof String)) throw new IllegalArgumentException();
        return (String) value;
    }

    private static void appendText(StringBuilder answer, JSONArray parts, String type) throws JSONException {
        for (int i = 0; i < parts.length(); i++) {
            JSONObject part = parts.getJSONObject(i);
            if (!type.equals(part.optString("type"))) continue;
            if (answer.length() > 0) answer.append('\n');
            answer.append(text(part, "text"));
        }
    }
}
