package io.github.ondondon.tideboard;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.net.URI;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** Bounded plain-text search results. No XML, article downloads or model-generated links. */
final class EvidenceSources {
    private EvidenceSources() {}

    private static JSONObject item(String title, String source, String date, String snippet,
                                   String url) throws JSONException {
        return new JSONObject().put("title", title).put("source", source).put("date", date)
                .put("snippet", snippet).put("url", url);
    }

    private static String text(JSONObject obj, String key, int limit) {
        Object raw = obj.opt(key);
        if (!(raw instanceof String) || ((String) raw).length() > 4096) return "";
        String value = ((String) raw).replaceAll("<[^<>]{0,160}>", "")
                .replace("&nbsp;", " ").replace("&amp;", "&").replace("&quot;", "\"")
                .replace("&#39;", "'").replace("&#039;", "'")
                .replaceAll("[<>\\p{Cc}\\p{Cf}\\p{Z}]+", " ").trim();
        if (value.codePointCount(0, value.length()) <= limit) return value;
        return value.substring(0, value.offsetByCodePoints(0, limit - 1)).trim() + "…";
    }

    static JSONArray pages(JSONObject json, String root) throws JSONException {
        JSONArray pages = json.getJSONArray("pages");
        JSONArray out = new JSONArray();
        for (int i = 0; i < pages.length() && out.length() < 2; i++) {
            JSONObject page = pages.optJSONObject(i);
            if (page == null) continue;
            long id = page.optLong("id", -1);
            String title = text(page, "title", 120);
            if (id < 1 || title.isEmpty()) continue;
            String excerpt = text(page, "excerpt", 180);
            if (excerpt.isEmpty()) excerpt = text(page, "description", 180);
            out.put(item(title, "Wikipedia · CC BY-SA", "", excerpt, root + "/?curid=" + id));
        }
        return out;
    }

    static JSONArray news(JSONObject json, Instant now) throws JSONException {
        JSONArray articles = json.getJSONArray("articles");
        JSONArray out = new JSONArray();
        Set<String> hosts = new HashSet<>(), titles = new HashSet<>();
        DateTimeFormatter format = DateTimeFormatter.ofPattern("uuuuMMdd'T'HHmmss'Z'", Locale.ROOT)
                .withResolverStyle(java.time.format.ResolverStyle.STRICT);
        for (int i = 0; i < articles.length() && out.length() < 3; i++) {
            JSONObject article = articles.optJSONObject(i);
            if (article == null) continue;
            String url = article.optString("url");
            String title = text(article, "title", 180);
            if (!EvidenceSearch.isSourceLink(url) || title.isEmpty()) continue;
            String host = URI.create(url).getHost().toLowerCase(Locale.ROOT).replaceFirst("^www[.]", "");
            if (hosts.contains(host) || titles.contains(title)) continue;
            try {
                Instant seen = LocalDateTime.parse(article.optString("seendate"), format)
                        .toInstant(ZoneOffset.UTC);
                if (seen.isAfter(now.plusSeconds(3600)) || seen.isBefore(now.minusSeconds(7 * 86400))) continue;
                // seendate is the indexing time. GDELT supplies no article body.
                out.put(item(title, host + " · GDELT", seen.toString(), "", url));
                hosts.add(host);
                titles.add(title);
            } catch (DateTimeParseException ignored) {
                // Exclude undated news.
            }
        }
        return out;
    }

    static JSONArray posts(JSONObject json, Instant now) throws JSONException {
        JSONArray hits = json.getJSONArray("hits");
        JSONArray out = new JSONArray();
        Set<String> titles = new HashSet<>();
        for (int i = 0; i < hits.length() && out.length() < 2; i++) {
            JSONObject story = hits.optJSONObject(i);
            if (story == null) continue;
            String id = story.optString("objectID");
            String title = text(story, "title", 180);
            if (!id.matches("[1-9][0-9]{0,12}") || title.isEmpty()) continue;
            try {
                Instant date = Instant.parse(story.optString("created_at"));
                if (date.isAfter(now.plusSeconds(3600)) || date.isBefore(now.minusSeconds(7 * 86400))) continue;
                if (titles.add(title)) {
                    out.put(item(title, "Hacker News · Algolia", date.toString(), "",
                            "https://news.ycombinator.com/item?id=" + id));
                }
            } catch (DateTimeParseException ignored) {
                // A submission time is required for recent posts.
            }
        }
        return out;
    }

    static boolean hkWeather(String query) {
        String q = query.toLowerCase(Locale.ROOT);
        return (q.contains("香港") || q.contains("hong kong") || q.contains("hongkong")
                || q.matches(".*\\bhk\\b.*"))
                && q.matches(".*(weather|temperature|temperatur|wetter|tiempo|clima|天氣|天気|氣溫|気温|溫度|高溫|低溫|天文台).*");
    }

    // DATA.GOV.HK open data. These are forecasts, never observed station values.
    static JSONArray weather(JSONObject json, String lang, Instant now) throws JSONException {
        JSONArray days = json.getJSONArray("weatherForecast");
        JSONArray out = new JSONArray();
        OffsetDateTime update = OffsetDateTime.parse(json.getString("updateTime"));
        if (update.toInstant().isBefore(now.minusSeconds(86400))
                || update.toInstant().isAfter(now.plusSeconds(3600))) return out;
        boolean zh = lang.equals("zh-HK");
        StringBuilder rows = new StringBuilder();
        for (int i = 0; i < days.length() && i < 9; i++) {
            JSONObject day = days.getJSONObject(i);
            LocalDate date = LocalDate.parse(day.getString("forecastDate"), DateTimeFormatter.BASIC_ISO_DATE);
            JSONObject min = day.getJSONObject("forecastMintemp"), max = day.getJSONObject("forecastMaxtemp");
            int low = min.getInt("value"), high = max.getInt("value");
            if (!"C".equals(min.getString("unit")) || !"C".equals(max.getString("unit"))
                    || low < -50 || high > 60 || low > high) continue;
            if (rows.length() > 0) rows.append(" · ");
            rows.append(date).append(' ').append(low).append('/').append(high);
        }
        String title;
        switch (lang) {
            case "zh-HK": title = "香港預測最低／最高氣溫 °C（香港時間）"; break;
            case "ja": title = "香港の予想最低／最高気温 °C（香港時間）"; break;
            case "es": title = "Hong Kong · previsión mín./máx. °C (HKT)"; break;
            case "de": title = "Hongkong · Prognose Min./Max. °C (HKT)"; break;
            default: title = "Hong Kong forecast low/high °C (HKT)";
        }
        String source = zh ? "香港天文台 © 香港特區政府 · DATA.GOV.HK"
                : "Hong Kong Observatory © HKSAR Government · DATA.GOV.HK";
        if (rows.length() > 0) out.put(item(title, source, update.toString(), rows.toString(),
                "https://www.hko.gov.hk/" + (zh ? "tc" : "en") + "/wxinfo/currwx/fnd.htm"));
        return out;
    }
}
