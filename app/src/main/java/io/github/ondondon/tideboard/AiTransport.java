package io.github.ondondon.tideboard;

import org.json.JSONException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import javax.net.ssl.HttpsURLConnection;

/** One HTTPS POST. Never follow redirects, retry a request, or forward a raw error body. */
final class AiTransport {
    static final int TIMEOUT_MS = 165000;
    static final int RESPONSE_LIMIT = 1024 * 1024;
    private volatile HttpsURLConnection active;
    private volatile boolean cancelled;

    static final class Result {
        final String status;
        final String text;

        Result(String status) {
            this.status = status;
            this.text = "";
        }

        private Result(String status, String text) {
            this.status = status;
            this.text = text;
        }
    }

    void cancel() {
        cancelled = true;
        HttpsURLConnection http = active;
        if (http != null) http.disconnect();
    }

    Result post(AiProvider provider, String token, String prompt) {
        try {
            HttpsURLConnection http = (HttpsURLConnection) new URL(provider.endpoint).openConnection();
            active = http;
            if (cancelled) return new Result("timeout");
            http.setInstanceFollowRedirects(false);
            http.setUseCaches(false);
            http.setConnectTimeout(15000);
            http.setReadTimeout(TIMEOUT_MS);
            http.setRequestMethod("POST");
            http.setDoOutput(true);
            for (Map.Entry<String, String> entry : provider.headers(token).entrySet()) {
                http.setRequestProperty(entry.getKey(), entry.getValue());
            }
            byte[] body = provider.request(prompt).toString().getBytes(StandardCharsets.UTF_8);
            http.setFixedLengthStreamingMode(body.length);
            if (cancelled) return new Result("timeout");
            try (OutputStream out = http.getOutputStream()) {
                out.write(body);
            }
            int code = http.getResponseCode();
            if (code != 200) return new Result(status(code));
            if (http.getContentLengthLong() > RESPONSE_LIMIT) return new Result("error");
            try (InputStream in = http.getInputStream()) {
                return new Result("ok", provider.response(read(in), token));
            }
        } catch (SocketTimeoutException e) {
            return new Result("timeout");
        } catch (IOException e) {
            return new Result("network");
        } catch (JSONException | IllegalArgumentException e) {
            return new Result("error");
        } finally {
            HttpsURLConnection http = active;
            active = null;
            if (http != null) http.disconnect();
        }
    }

    static String status(int code) {
        switch (code) {
            case 401: case 403: return "auth";
            case 408: case 504: return "timeout";
            case 429: return "rate";
            case 409: case 503: case 529: return "busy";
            case 400: case 404: case 413: case 422: return "invalid";
            default: return "error";
        }
    }

    static String read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        for (int n; (n = in.read(chunk)) != -1; ) {
            if (out.size() + n > RESPONSE_LIMIT) throw new IllegalArgumentException();
            out.write(chunk, 0, n);
        }
        return out.toString("UTF-8");
    }
}
