package io.github.ondondon.tideboard;

import java.net.URI;

/** Run on a host JDK without Android, JUnit or network access. */
public final class RoutesTest {
    private static int checks;

    private static void check(boolean accepted, boolean expected, String value) {
        if (accepted != expected) throw new AssertionError("Unexpected result for " + value);
        checks++;
    }

    private static void event(boolean expected, String value) {
        check(Routes.eventLink(value), expected, value);
    }

    private static void api(boolean expected, String value) {
        check(Routes.publicApi(URI.create(value)), expected, value);
    }

    public static void main(String[] args) {
        String base = "https://polymarket.com/event/";
        event(true, base + "High-temp_2026");
        event(true, base + "x".repeat(512));
        event(false, base + "x".repeat(513));
        event(false, null);
        event(false, base);
        for (String suffix : new String[]{"/", "?q=test", "#test", "\n", "%2F", "/../a", "."}) {
            event(false, base + "test" + suffix);
        }
        event(false, "http://polymarket.com/event/test");
        event(false, "https://polymarket.com.example.org/event/test");
        event(false, "https://polymarket.com@example.org/event/test");
        event(false, "https://polymarket.com:443/event/test");

        check("https://www.gdeltproject.org/".equals(Routes.creditLink("credit:gdelt")), true, "news");
        check("https://creativecommons.org/licenses/by-sa/4.0/".equals(Routes.creditLink("credit:wikipedia")),
                true, "license");
        for (String id : new String[]{null, "credit:gdelt?query=abc", "credit:wikipedia#fragment",
                "credit:gdelt/extra", "https://www.gdeltproject.org/", "credit:https://example.org/"}) {
            check(Routes.creditLink(id) == null, true, id);
        }
        String gamma = "https://gamma-api.polymarket.com";
        api(true, gamma + "/events?limit=10&active=true");
        api(true, gamma + "/events/slug/High-temp_2026");
        api(true, gamma + "/public-search?q=Hong+Kong");
        api(true, "https://clob.polymarket.com/book?token_id=123");
        api(true, "https://data-api.polymarket.com/v2/prices-history?token_id=123");
        for (String path : new String[]{"/events#test", "/events/slug/", "/events/slug/%2F",
                "/events/slug/..", "/events/slug/test/../a", "/book", "/v2/prices-history"}) {
            api(false, gamma + path);
        }
        api(false, gamma + "@example.org/events");
        api(false, gamma + ".example.org/events");
        api(false, gamma + ":443/events");
        api(false, "https://user@gamma-api.polymarket.com/events");
        api(false, "http://gamma-api.polymarket.com/events");
        api(false, "//gamma-api.polymarket.com/events");
        api(false, "https://clob.polymarket.com/order");
        api(false, "https://data-api.polymarket.com/book");
        check("text/html".equals(Routes.assetType("/index.html")), true, "index");
        check("text/css".equals(Routes.assetType("/app.css")), true, "stylesheet");
        for (String script : new String[]{"data", "chart", "translations", "analyst",
                "ai-strings", "research", "ai-view", "app"}) {
            check("text/javascript".equals(Routes.assetType("/" + script + ".js")), true, script);
        }
        for (String unknown : new String[]{null, "/ai-core.js", "/remote.js", "/app.js%00",
                "/../app.js", "//app.js", "/hidden.html", "app.js", "/app.js/extra"}) {
            check(Routes.assetType(unknown) == null, true, unknown);
        }
        System.out.println("Passed " + checks + " route checks.");
    }
}
