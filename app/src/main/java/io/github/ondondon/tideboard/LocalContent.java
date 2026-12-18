package io.github.ondondon.tideboard;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.HashMap;
import java.util.Map;

import javax.net.ssl.HttpsURLConnection;

/** The WebView displays only code bundled in the APK. Network responses are data, never pages. */
final class LocalContent extends WebViewClient {
    private static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    private static final String POLICY = "default-src 'none'; script-src 'self'; "
            + "style-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'; "
            + "img-src 'self' data: https://polymarket-upload.s3.us-east-2.amazonaws.com "
            + "https://polymarket-upload.s3.amazonaws.com https://images.polymarket.com; "
            + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    private static final int MAX_BYTES = 16 * 1024 * 1024;
    private final AssetManager assets;

    LocalContent(AssetManager assets) {
        this.assets = assets;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        return !HOME.equals(request.getUrl().toString());
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!"GET".equals(request.getMethod()) || !"https".equals(uri.getScheme())) return error(403);
        if (request.isForMainFrame() && !HOME.equals(uri.toString())) return error(403);

        String host = uri.getEncodedAuthority();
        if ("polymarket-upload.s3.us-east-2.amazonaws.com".equals(host)
                || "polymarket-upload.s3.amazonaws.com".equals(host)
                || "images.polymarket.com".equals(host)) {
            // WebView may fetch images only, subject to the local document's CSP.
            return null;
        }
        if (!HOST.equals(host)) return error(403);
        String path = uri.getEncodedPath();
        if ("/api".equals(path)) return proxy(uri.getQueryParameter("url"));
        if (path == null || !path.matches("/[A-Za-z0-9_-]+[.](html|js|css|svg|png|webp|woff2)")) {
            return error(404);
        }
        String mime;
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": mime = "text/html"; break;
            case "js": mime = "text/javascript"; break;
            case "css": mime = "text/css"; break;
            case "svg": mime = "image/svg+xml"; break;
            case "png": mime = "image/png"; break;
            case "webp": mime = "image/webp"; break;
            case "woff2": mime = "font/woff2"; break;
            default: return error(404);
        }
        try {
            return response(mime, 200, assets.open(path.substring(1)));
        } catch (IOException e) {
            return error(404);
        }
    }

    // WebView calls this interceptor on worker threads. No JS strings, cookies, authentication,
    // WebView headers or user-provided request headers cross the API boundary.
    private static WebResourceResponse proxy(String url) {
        if (url == null || url.length() > 8192) return error(400);
        HttpsURLConnection http = null;
        try {
            URI uri = URI.create(url);
            if (!Routes.publicApi(uri)) return error(403);
            http = (HttpsURLConnection) uri.toURL().openConnection();
            http.setConnectTimeout(8000);
            http.setReadTimeout(12000);
            http.setUseCaches(false);
            http.setInstanceFollowRedirects(false);
            http.setRequestProperty("Accept", "application/json");
            http.setRequestProperty("User-Agent", "OddsBeamAI/0.5.0 (Android)");
            int status = http.getResponseCode();
            if (status >= 400 && status <= 599) return error(status);
            if (status != 200) return error(502);
            if (http.getContentLengthLong() > MAX_BYTES) return error(413);
            try (InputStream in = http.getInputStream()) {
                Payload buffer = new Payload();
                byte[] chunk = new byte[16384];
                for (int n; (n = in.read(chunk)) != -1; ) {
                    if (buffer.size() + n > MAX_BYTES) return error(413);
                    buffer.write(chunk, 0, n);
                }
                return response("application/json", 200, buffer.stream());
            }
        } catch (IllegalArgumentException e) {
            return error(400);
        } catch (IOException e) {
            return error(502);
        } finally {
            if (http != null) http.disconnect();
        }
    }

    private static final class Payload extends ByteArrayOutputStream {
        InputStream stream() {
            return new ByteArrayInputStream(buf, 0, count);
        }
    }

    private static WebResourceResponse error(int code) {
        return response("application/json", code, new ByteArrayInputStream(new byte[0]));
    }

    private static WebResourceResponse response(String mime, int code, InputStream body) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Content-Security-Policy", POLICY);
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Referrer-Policy", "no-referrer");
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse(mime, "UTF-8", code, code == 200 ? "OK" : "Error", headers, body);
    }
}
