package io.github.ondondon.tideboard;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Proxy;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Timer;
import java.util.TimerTask;
import java.util.concurrent.atomic.AtomicBoolean;

/** Native, same-device PocketPal API. Use a new instance after cancellation. */
final class PocketPalClient {
    private static final int MAX_RESPONSE = 128 * 1024;
    private static final int PROBE_MS = 6000;
    private static final int GENERATE_MS = 180000;
    private boolean incomplete;

    boolean incomplete() { return incomplete; }

    private volatile boolean cancelled;
    private volatile HttpURLConnection active;

    static final class Failure extends Exception {
        final String status;
        Failure(String status) {
            super(status);
            this.status = status;
        }
    }

    void cancel() {
        cancelled = true;
        HttpURLConnection connection = active;
        if (connection != null) connection.disconnect();
    }

    static boolean validKey(String value) {
        return value == null || value.matches("[!-~]{0,4096}");
    }

    private static boolean validId(String id) {
        if (id == null || id.length() > 1024 || id.trim().isEmpty()) return false;
        for (int i = 0; i < id.length(); i++) {
            char c = id.charAt(i);
            if (Character.isISOControl(c) || Character.getType(c) == Character.FORMAT ||
                    c == '\u2028' || c == '\u2029') return false;
        }
        return true;
    }

    private static boolean echoed(String text, String key) {
        return key != null && !key.isEmpty() && text.contains(key);
    }

    synchronized String probe(int port, String key) throws Failure {
        JSONObject response = request(port, key, null);
        JSONArray data = response.optJSONArray("data");
        if (data == null || !"list".equals(response.opt("object"))) throw new Failure("error");
        if (data.length() == 0) throw new Failure("noModel");
        JSONObject entry = data.optJSONObject(0);
        if (data.length() != 1 || entry == null || !"model".equals(entry.opt("object")) ||
                !"pocketpal".equals(entry.opt("owned_by")) || !(entry.opt("id") instanceof String))
            throw new Failure("error");
        String id = (String) entry.opt("id");
        if (!validId(id) || echoed(id, key)) throw new Failure("error");
        return id;
    }

    synchronized String analyze(int port, String key, String model, String prompt) throws Failure {
        incomplete = false;
        if (!validId(model) || prompt == null || prompt.length() > 12000 || prompt.trim().isEmpty())
            throw new Failure("invalid");
        // PocketPal serves one active model. Passing a name cannot switch or pin it.
        if (!model.equals(probe(port, key))) throw new Failure("changed");
        try {
            JSONObject message = new JSONObject().put("role", "user").put("content", prompt);
            JSONObject body = new JSONObject()
                    .put("model", model)
                    .put("messages", new JSONArray().put(message))
                    .put("stream", false)
                    .put("max_tokens", 144)
                    .put("temperature", 0.15)
                    .put("chat_template_kwargs", new JSONObject().put("enable_thinking", false));
            JSONObject answer = request(port, key, body.toString().getBytes(StandardCharsets.UTF_8));
            if (!"chat.completion".equals(answer.opt("object"))) throw new Failure("error");
            if (!model.equals(answer.opt("model"))) throw new Failure("changed");
            JSONArray choices = answer.getJSONArray("choices");
            JSONObject choice = choices.getJSONObject(0);
            JSONObject reply = choice.getJSONObject("message");
            if (choices.length() != 1 || !"assistant".equals(reply.opt("role")) ||
                    !(reply.opt("content") instanceof String) || !reply.isNull("tool_calls") ||
                    !reply.isNull("function_call")) throw new Failure("error");
            String text = ((String) reply.opt("content")).trim();
            if (text.isEmpty() || text.length() > 8192 || echoed(text, key)) throw new Failure("error");
            incomplete = "length".equals(choice.optString("finish_reason"));
            return text;
        } catch (JSONException e) {
            throw new Failure("error");
        }
    }

    private JSONObject request(int port, String key, byte[] post) throws Failure {
        if (port < 1024 || port > 65535 || !validKey(key)) throw new Failure("invalid");
        if (cancelled) throw new Failure("timeout");
        int timeout = post == null ? PROBE_MS : GENERATE_MS;
        Timer timer = new Timer("PocketPalDeadline", true);
        AtomicBoolean expired = new AtomicBoolean();
        try {
            String path = post == null ? "/v1/models" : "/v1/chat/completions";
            URL url = new URL("http://127.0.0.1:" + port + path);
            HttpURLConnection http = (HttpURLConnection) url.openConnection(Proxy.NO_PROXY);
            active = http;
            // A trickle of data must not renew the read timeout indefinitely.
            timer.schedule(new TimerTask() {
                @Override public void run() {
                    expired.set(true);
                    http.disconnect();
                }
            }, timeout);
            if (cancelled) throw new Failure("timeout");
            http.setConnectTimeout(3000);
            http.setReadTimeout(timeout);
            http.setInstanceFollowRedirects(false);
            http.setUseCaches(false);
            http.setRequestProperty("Connection", "close");
            http.setRequestProperty("Accept-Encoding", "identity");
            http.setRequestProperty("Accept", "application/json");
            if (key != null && !key.isEmpty())
                http.setRequestProperty("Authorization", "Bearer " + key);
            if (post != null) {
                http.setRequestMethod("POST");
                http.setDoOutput(true);
                http.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                // PocketPal rejects chunked bodies with 411.
                http.setFixedLengthStreamingMode(post.length);
                try (OutputStream output = http.getOutputStream()) {
                    if (cancelled || expired.get()) throw new Failure("timeout");
                    output.write(post);
                }
            }
            int code = http.getResponseCode();
            if (code == 401 || code == 403) throw new Failure("auth");
            if (code == 408 || code == 504) throw new Failure("timeout");
            if (code == 429) throw new Failure("busy");
            if (code != 200 && code != 503) throw new Failure("error");
            // The official non-streaming server always writes a fixed-length JSON body.
            String type = http.getContentType();
            long length = http.getContentLengthLong();
            if (type == null || !"application/json".equalsIgnoreCase(type.split(";", 2)[0].trim()) ||
                    length <= 0 || length > MAX_RESPONSE || http.getHeaderField("Transfer-Encoding") != null)
                throw new Failure("error");
            byte[] payload = new byte[(int) length];
            try (InputStream stream = code == 200 ? http.getInputStream() : http.getErrorStream()) {
                if (stream == null) throw new Failure("error");
                for (int index = 0; index < payload.length;) {
                    if (cancelled || expired.get()) throw new Failure("timeout");
                    int n = stream.read(payload, index, payload.length - index);
                    if (n <= 0) throw new Failure("error");
                    index += n;
                }
            }
            if (cancelled || expired.get()) throw new Failure("timeout");
            String json = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(payload)).toString();
            JSONObject result = new JSONObject(json);
            if (code == 503) {
                JSONObject error = result.optJSONObject("error");
                throw new Failure(error != null && "no_model".equals(error.opt("code")) ? "noModel" : "busy");
            }
            if (!result.isNull("error")) throw new Failure("error");
            return result;
        } catch (SocketTimeoutException e) {
            throw new Failure("timeout");
        } catch (IOException e) {
            throw new Failure(cancelled || expired.get() ? "timeout" : "network");
        } catch (JSONException e) {
            throw new Failure("error");
        } catch (RuntimeException | StackOverflowError e) {
            throw new Failure(cancelled || expired.get() ? "timeout" : "error");
        } finally {
            timer.cancel();
            HttpURLConnection connection = active;
            active = null;
            if (connection != null) connection.disconnect();
        }
    }
}
