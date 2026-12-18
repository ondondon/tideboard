package io.github.ondondon.tideboard;

import java.net.URI;

/** Match raw authorities and paths so encoded separators, credentials and ports fail closed. */
final class Routes {
    private Routes() {}

    static boolean eventLink(String url) {
        return url != null && url.matches("https://polymarket[.]com/event/[a-zA-Z0-9_-]{1,512}");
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
