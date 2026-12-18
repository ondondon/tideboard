package io.github.ondondon.tideboard;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Synthetic JSON only by default. Pass a query and language for an explicit network smoke test. */
public final class EvidenceTest {
    private static int checks;
    private static final Instant NOW = Instant.parse("2026-12-18T11:00:00Z");

    private static void check(boolean valid) {
        if (!valid) throw new AssertionError("Failed search check " + (checks + 1));
        checks++;
    }

    private static void invalid(String q, String lang) throws Exception {
        try {
            EvidenceSearch.search(q, lang, (url) -> {
                throw new AssertionError("Network request for invalid input");
            }, NOW);
            throw new AssertionError("Invalid search was accepted");
        } catch (IllegalArgumentException expected) {
            checks++;
        }
    }

    private static void links() {
        for (String bad : new String[]{ null, "", "http://site.org/a", "//site.org",
                "javascript:alert()", "file:///tmp/a", "content://abc", "https://example.org:8888/",
                "https://127.0.0.1", "https://127.1/a", "https://[::1]/", "https://localhost/",
                "https://2130706433/", "https://0x7f000001/", "https://0x7f.0.0.1",
                "https://foo.local/a", "https://www.localhost/", "https://printer.lan/",
                "https://example.org@localhost/", "https://me@example.org/",
                "https://example.org:443/a", "https://example.org:/a", "https://example.org%2F/a",
                "https://example.org\\@other.org/a", "https://example.org/a\u202eb",
                "https://example.org/a\nb", "https://example.org/" + "a".repeat(1500) }) {
            check(!EvidenceSearch.isSourceLink(bad));
        }
        check(EvidenceSearch.isSourceLink("https://en.wikipedia.org/?curid=123"));
        check(EvidenceSearch.isSourceLink("https://www.hko.gov.hk/tc/wxinfo/currwx/fnd.htm"));
        check(EvidenceSearch.isSourceLink("https://www.example.org/a?id=4&v=5#article"));
    }

    private static JSONObject wiki() throws Exception {
        JSONArray pages = new JSONArray()
                .put(new JSONObject().put("id", 123).put("title", "Example\nCity")
                        .put("excerpt", "An <span class=\"searchmatch\">example</span> &amp; \u202etest."))
                .put(new JSONObject().put("id", -1).put("title", "Ignored"))
                .put(new JSONObject().put("id", 42).put("title", "Example")
                        .put("description", "😄".repeat(200)))
                .put(new JSONObject().put("id", 4).put("title", "Third valid page"));
        return new JSONObject().put("pages", pages);
    }

    private static JSONObject article(String title, String url, String date) throws Exception {
        return new JSONObject().put("title", title).put("url", url)
                .put("domain", "forged.example.org").put("seendate", date);
    }

    private static JSONObject news() throws Exception {
        String seen = "20261218T101500Z";
        JSONArray articles = new JSONArray()
                .put(article("HTTP", "http://bad.org", seen))
                .put(article("Stale", "https://bad.org", "20260101T000000Z"))
                .put(article("Impossible date", "https://bad.org", "20261231T001500Z"))
                .put(article("Malformed date", "https://bad.org", "never"))
                .put(article("First", "https://www.one.example.org/story", seen))
                .put(article("Duplicate host", "https://one.example.org/2", seen))
                .put(article("First", "https://two.example.org/story", seen))
                .put(article("Second", "https://two.example.org/b", seen))
                .put(article("Third", "https://three.example.org/story", seen))
                .put(article("Fourth", "https://four.example.org/story", seen));
        return new JSONObject().put("articles", articles);
    }

    private static JSONObject weather() throws Exception {
        JSONArray days = new JSONArray()
                .put(new JSONObject().put("forecastDate", "20261219")
                        .put("forecastMintemp", new JSONObject().put("value", 10).put("unit", "C"))
                        .put("forecastMaxtemp", new JSONObject().put("value", 20).put("unit", "C")));
        return new JSONObject().put("weatherForecast", days).put("updateTime", "2026-12-18T16:30:00+08:00");
    }

    private static void formats() throws Exception {
        JSONArray pages = EvidenceSources.pages(wiki(), "https://en.wikipedia.org");
        check(pages.length() == 2);
        check(pages.getJSONObject(0).getString("title").equals("Example City"));
        check(pages.getJSONObject(0).getString("snippet").equals("An example & test."));
        check(pages.getJSONObject(0).getString("source").equals("Wikipedia · CC BY-SA"));
        check(pages.getJSONObject(0).getString("url").equals("https://en.wikipedia.org/?curid=123"));
        check(pages.getJSONObject(0).getString("date").isEmpty());
        String clipped = pages.getJSONObject(1).getString("snippet");
        check(clipped.endsWith("…") && clipped.codePointCount(0, clipped.length()) == 180);
        JSONArray articles = EvidenceSources.news(news(), NOW);
        check(articles.length() == 3);
        JSONObject first = articles.getJSONObject(0);
        check(first.getString("title").equals("First"));
        check(first.getString("snippet").isEmpty());
        check(first.getString("source").equals("one.example.org · GDELT"));
        check(first.getString("date").equals("2026-12-18T10:15:00Z"));
        check(articles.getJSONObject(1).getString("title").equals("Second"));
        check(articles.getJSONObject(2).getString("title").equals("Third"));
        for (String q : new String[]{"Hong Kong weather", "highest temperature in Hong Kong",
                "Wetter Hongkong", "香港天氣", "香港の気温", "temperatura en Hong Kong"}) {
            check(EvidenceSources.hkWeather(q));
        }
        check(!EvidenceSources.hkWeather("New York weather"));
        check(!EvidenceSources.hkWeather("Hong Kong election"));
        for (String lang : new String[]{"en", "zh-HK", "ja", "es", "de"}) {
            JSONObject row = EvidenceSources.weather(weather(), lang, NOW).getJSONObject(0);
            check(row.getString("source").contains("DATA.GOV.HK"));
            check(row.getString("snippet").equals("2026-12-19 10/20"));
            check(row.getString("title").contains("°C"));
        }
        check(EvidenceSources.weather(weather(), "en", NOW.plusSeconds(86400)).length() == 0);
        check(EvidenceSources.weather(weather(), "en", NOW.minusSeconds(86400)).length() == 0);
    }

    private static void requests() throws Exception {
        for (String q : new String[]{null, "", "  ", "x\r\ny", "x".repeat(161), "x\u202e"}) invalid(q, "en");
        for (String lang : new String[]{null, "fr", "zh-CN", "en@evil.net", "../bad"}) invalid("Test", lang);
        Set<String> endpoints = ConcurrentHashMap.newKeySet();
        JSONArray result = new JSONArray(EvidenceSearch.search("香港天氣?&x=#abc", "zh-HK", endpoint -> {
            endpoints.add(endpoint);
            switch (URI.create(endpoint).getHost()) {
                case "data.weather.gov.hk": return weather();
                case "api.gdeltproject.org": return news();
                case "zh.wikipedia.org": return wiki();
                default: throw new AssertionError("Wrong host");
            }
        }, NOW));
        check(result.length() == 5 && endpoints.size() == 3);
        check(result.getJSONObject(0).getString("source").contains("香港天文台"));
        check(result.getJSONObject(4).getString("url").startsWith("https://zh.wikipedia.org/"));
        for (String endpoint : endpoints) {
            check(endpoint.startsWith("https://"));
            if (endpoint.startsWith("https://data.weather.gov.hk/")) {
                check(endpoint.endsWith("?dataType=fnd&lang=tc"));
            } else check(endpoint.contains("%3F%26x%3D%23abc"));
        }
        for (int i = 0; i < result.length(); i++) {
            JSONObject row = result.getJSONObject(i);
            check(row.length() == 5 && EvidenceSearch.isSourceLink(row.getString("url")));
            for (String key : new String[]{"date","snippet","title","source","url"}) check(row.get(key) instanceof String);
        }
        JSONArray partial = new JSONArray(EvidenceSearch.search("topic", "en", endpoint -> {
            if (endpoint.startsWith("https://en.wikipedia.org/")) return wiki();
            throw new IOException("Source offline");
        }, NOW));
        check(partial.length() == 2);
        JSONArray fallback = new JSONArray(EvidenceSearch.search("topic", "de", endpoint -> {
            if (endpoint.startsWith("https://de.wikipedia.org/")) return new JSONObject().put("pages", new JSONArray());
            if (endpoint.startsWith("https://en.wikipedia.org/")) return wiki();
            if (endpoint.startsWith("https://hn.algolia.com/")) {
                JSONArray hits = new JSONArray();
                for (String id : new String[]{"42&x=1", "007", "ABC", "47", "48", "49"}) {
                    hits.put(new JSONObject().put("objectID", id).put("title", "Test " + id)
                            .put("url", "javascript:ignored").put("created_at", "2026-12-16T11:00:00Z"));
                }
                return new JSONObject().put("hits", hits);
            }
            throw new IOException("News unavailable");
        }, NOW));
        check(fallback.length() == 4);
        check(fallback.getJSONObject(0).getString("url").equals("https://news.ycombinator.com/item?id=47"));
        check(fallback.getJSONObject(0).getString("source").equals("Hacker News · Algolia"));
        check(fallback.getJSONObject(1).getString("title").equals("Test 48"));
        check(fallback.getJSONObject(2).getString("url").equals("https://en.wikipedia.org/?curid=123"));
        JSONArray none = new JSONArray(EvidenceSearch.search("topic", "en", endpoint ->
                new JSONObject().put("pages", new JSONArray()).put("articles", new JSONArray())
                        .put("hits", new JSONArray()), NOW));
        check(none.length() == 0);
        try {
            EvidenceSearch.search("topic", "en", endpoint -> { throw new IOException(); }, NOW);
            throw new AssertionError("Failure must not look like no results");
        } catch (IOException expected) { checks++; }
        check(EvidenceSearch.read(new ByteArrayInputStream(new byte[131072])).length() == 131072);
        try {
            EvidenceSearch.read(new ByteArrayInputStream(new byte[131073]));
            throw new AssertionError("Oversize response accepted");
        } catch (IOException expected) { checks++; }
    }

    public static void main(String[] args) throws Exception {
        if (args.length == 2) {
            System.out.println(EvidenceSearch.search(args[0], args[1]));
            return;
        }
        links();
        formats();
        requests();
        System.out.println("Passed " + checks + " offline evidence checks.");
    }
}
