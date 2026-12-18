package io.github.ondondon.tideboard;

import java.net.URI;

/** Match raw authorities and paths so encoded separators, credentials and ports fail closed. */
final class Routes {
    private Routes() {}

    static boolean eventLink(String url) {
        return url != null && url.matches("https://polymarket[.]com/event/[a-zA-Z0-9_-]{1,512}");
    }

    // Account pages open outside the WebView. Never accept a redirect address from JavaScript.
    static String account(String provider) {
        if (provider == null) return null;
        switch (provider) {
            case "bridgeGuide": return "https://github.com/ondondon/tideboard/blob/v0.5.1/bridge/README.md";
            case "openrouter": return "https://openrouter.ai/keys";
            case "openai": return "https://platform.openai.com/api-keys";
            case "anthropic": return "https://platform.claude.com/keys/api-keys";
            case "hf": return "https://huggingface.co/settings/tokens";
            case "gemini": return "https://aistudio.google.com/apikey";
            case "deepseek": return "https://platform.deepseek.com/api_keys";
            case "groq": return "https://console.groq.com/keys";
            case "mistral": return "https://console.mistral.ai/api-keys";
            default: return null;
        }
    }

    static boolean publicApi(URI uri) {
        if (!"https".equals(uri.getScheme()) || uri.getRawFragment() != null
                || uri.getRawAuthority() == null || uri.getRawPath() == null) return false;

        String path = uri.getRawPath();
        switch (uri.getRawAuthority()) {
            case "gamma-api.polymarket.com":
                return path.equals("/events") || path.equals("/public-search")
                        || path.matches("/events/slug/[a-zA-Z0-9_-]{1,512}");
            case "clob.polymarket.com":
                return path.equals("/book");
            case "data-api.polymarket.com":
                return path.equals("/v2/prices-history");
            default:
                return false;
        }
    }
}
