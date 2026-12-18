package io.github.ondondon.tideboard;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.HttpsURLConnection;

/** One opt-in search. Only fixed JSON endpoints receive any network requests. */
final class EvidenceSearch {
    private EvidenceSearch() {}

    private static final int LIMIT = 128 * 1024;
    private static final String AGENT = "OddsBeamAI/0.6.0 (https://github.com/ondondon/tideboard)";
    private static Long lastNews;

    static String search(String query, String lang) throws Exception {
        return search(query, lang, EvidenceSearch::fetch, Instant.now());
    }

    interface Fetch {
        JSONObject get(String endpoint) throws Exception;
    }

    static String search(String query, String lang, Fetch fetch, Instant now) throws Exception {
        if (query == null || query.length() > 160 || query.trim().isEmpty()
                || query.matches("(?s).*[\\p{Cc}\\p{Cf}].*")) throw new IllegalArgumentException();
        if (lang == null || !lang.matches("en|zh-HK|ja|es|de")) throw new IllegalArgumentException();
        String term = query.trim();
        String encoded = URLEncoder.encode(term, "UTF-8");
        String wiki = "zh-HK".equals(lang) ? "zh" : lang;
        String root = "https://" + wiki + ".wikipedia.org";
        String weather = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang="
                + ("zh".equals(wiki) ? "tc" : "en");
        List<Callable<JSONArray>> jobs = new ArrayList<>();
        if (EvidenceSources.hkWeather(term)) {
            jobs.add(() -> EvidenceSources.weather(fetch.get(weather), lang, now));
        }
        jobs.add(() -> recent(encoded, fetch, now));
        jobs.add(() -> {
            String path = "/w/rest.php/v1/search/page?limit=2&q=" + encoded;
            JSONArray pages = EvidenceSources.pages(fetch.get(root + path), root);
            // Market titles are often in English even when the app is not.
            if (pages.length() == 0 && !wiki.equals("en") && term.matches("[ -~]+")) {
                String english = "https://en.wikipedia.org";
                return EvidenceSources.pages(fetch.get(english + path), english);
            }
            return pages;
        });

        // Read sources concurrently but preserve their order. A rate limit at one
        // source should not discard good evidence from the others.
        ExecutorService workers = Executors.newFixedThreadPool(jobs.size());
        JSONArray result = new JSONArray();
        boolean partial = false;
        try {
            for (Future<JSONArray> task : workers.invokeAll(jobs, 9, TimeUnit.SECONDS)) {
                if (task.isCancelled()) {
                    partial = true;
                    continue;
                }
                try {
                    JSONArray items = task.get();
                    for (int i = 0; i < items.length() && result.length() < 5; i++) {
                        result.put(items.getJSONObject(i));
                    }
                } catch (ExecutionException ignored) {
                    partial = true;
                }
            }
        } finally {
            workers.shutdownNow();
        }
        if (partial && result.length() == 0) throw new IOException("Search incomplete");
        return result.toString();
    }

    private static JSONArray recent(String encoded, Fetch fetch, Instant now) throws Exception {
        boolean newsFailed = false;
        try {
            JSONArray articles = EvidenceSources.news(fetch.get("https://api.gdeltproject.org/api/v2/doc/doc?query="
                    + encoded + "&mode=ArtList&format=json&timespan=7d&sort=DateDesc&maxrecords=15"), now);
            if (articles.length() > 0) return articles;
        } catch (IOException | JSONException ignored) {
            newsFailed = true;
        }
        // Fall back to clearly attributed community submissions, not article text.
        JSONArray posts = EvidenceSources.posts(fetch.get("https://hn.algolia.com/api/v1/search_by_date?query="
                + encoded + "&tags=story&hitsPerPage=12&attributesToRetrieve=title,created_at,objectID"
                + "&attributesToHighlight=false&restrictSearchableAttributes=title&typoTolerance=false"
                + "&advancedSyntax=true&numericFilters=points%3E4"), now);
        if (newsFailed && posts.length() == 0) throw new IOException("News unavailable");
        return posts;
    }

    // One GDELT request per five seconds per process. Never retry automatically.
    private static synchronized void limitNews() throws IOException {
        long now = System.nanoTime();
        if (lastNews != null && now - lastNews < TimeUnit.SECONDS.toNanos(5)) {
            throw new IOException("Please wait");
        }
        lastNews = now;
    }

    private static JSONObject fetch(String endpoint) throws Exception {
        if (Thread.currentThread().isInterrupted()) throw new IOException("Search cancelled");
        boolean news = endpoint.startsWith("https://api.gdeltproject.org/");
        if (news) limitNews();
        HttpsURLConnection http = (HttpsURLConnection) URI.create(endpoint).toURL().openConnection();
        try {
            http.setInstanceFollowRedirects(false);
            http.setUseCaches(false);
            http.setAllowUserInteraction(false);
            http.setConnectTimeout(news ? 3000 : 5500);
            http.setReadTimeout(news ? 3000 : 5500);
            http.setRequestProperty("User-Agent", AGENT);
            http.setRequestProperty("Accept", "application/json");
            http.setRequestProperty("Cookie", "");
            if (http.getResponseCode() != 200 || http.getContentLengthLong() > LIMIT) {
                throw new IOException("Source unavailable");
            }
            try (InputStream in = http.getInputStream()) {
                return new JSONObject(read(in));
            }
        } finally {
            http.disconnect();
        }
    }

    static String read(InputStream in) throws IOException {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] bytes = new byte[4096];
        for (int n; (n = in.read(bytes)) != -1; ) {
            if (Thread.currentThread().isInterrupted() || buffer.size() + n > LIMIT) {
                throw new IOException("Response rejected");
            }
            buffer.write(bytes, 0, n);
        }
        return buffer.toString("UTF-8");
    }

    // An external browser may open a result after a user tap. Never fetch these
    // links here. The caller must also require membership in the last result set.
    static boolean isSourceLink(String url) {
        if (url == null || url.length() > 1500 || !url.startsWith("https://")
                || url.matches("(?s).*[\\p{Cc}\\p{Cf}].*")) return false;
        try {
            URI uri = URI.create(url);
            if (uri.getHost() == null || !uri.getHost().equals(uri.getRawAuthority())) return false;
            String host = uri.getHost().toLowerCase(Locale.ROOT);
            return host.length() <= 253 && host.matches("(?:[a-z0-9-]{1,63}[.])+[a-z]{2,24}")
                    && !host.matches(".*[.](?:localhost|local|lan|internal|home|onion|arpa|test|invalid)");
        } catch (IllegalArgumentException ignored) {
            return false;
        }
    }
}
