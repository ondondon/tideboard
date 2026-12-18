package io.github.ondondon.tideboard;

import java.net.URI;

/** Match raw authorities and paths so encoded separators, credentials and ports fail closed. */
final class Routes {
    private Routes() {}

    static boolean eventLink(String url) {
        return url != null && url.matches("https://polymarket[.]com/event/[a-zA-Z0-9_-]{1,512}");
    }

    // Only these two app-defined credits can open externally. No search text or URL is appended.
    static String creditLink(String id) {
        if ("credit:gdelt".equals(id)) return "https://www.gdeltproject.org/";
        if ("credit:wikipedia".equals(id)) return "https://creativecommons.org/licenses/by-sa/4.0/";
        return null;
    }

    static String assetType(String path) {
        if (path == null) return null;
        switch (path) {
            case "/index.html": return "text/html";
            case "/app.css": return "text/css";
            case "/data.js":
            case "/chart.js":
            case "/translations.js":
            case "/analyst.js":
            case "/ai-strings.js":
            case "/research.js":
            case "/ai-view.js":
            case "/app.js": return "text/javascript";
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
