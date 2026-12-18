package io.github.ondondon.tideboard;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLStreamHandler;
import java.nio.charset.StandardCharsets;
import java.security.cert.Certificate;
import java.util.Map;

import javax.net.ssl.HttpsURLConnection;

/** Standalone offline contract tests. The process intercepts every HTTPS connection in memory. */
public final class AiProviderTest {
    private static final String TOKEN = "test-dummy-credential";
    private static final String BRIDGE = "https://bridge.example:8443/api/v1/analyze";
    private static final String COMPATIBLE = "https://chat.example/v1/chat/completions";
    private static final String EVENT = "https://polymarket.com/event/test-id";
    private static final String PROMPT = "Market 香港\n\"sample\" " + EVENT;
    private static int passed;

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError("Failed check " + (passed + 1));
        passed++;
    }

    private interface Example { void run() throws Exception; }

    private static void reject(Example example) {
        try {
            example.run();
        } catch (Exception expected) {
            passed++;
            return;
        }
        throw new AssertionError("Accepted invalid input at check " + (passed + 1));
    }

    private static void settings() {
        check(AiProvider.validPrompt(EVENT, PROMPT));
        check(AiProvider.validPrompt(EVENT, EVENT + "x".repeat(12000 - EVENT.length())));
        check(!AiProvider.validPrompt(EVENT, EVENT + "x".repeat(12001 - EVENT.length())));
        check(!AiProvider.validPrompt(EVENT, "no URL"));
        check(!AiProvider.validPrompt(EVENT, null));
        check(!AiProvider.validPrompt(EVENT + "?x=1", EVENT + "?x=1"));
        check(!AiProvider.validToken("bad\r\nheader"));
        check(!AiProvider.validToken(" "));
        check(!AiProvider.validToken("x".repeat(4097)));
        check(AiProvider.validToken(TOKEN));
        check(new AiProvider("openai", "", "test").endpoint.equals(AiProvider.OPENAI));
        check(new AiProvider("anthropic", "", "test").endpoint.equals(AiProvider.ANTHROPIC));
        check(new AiProvider("openrouter", "", "openrouter/free").endpoint.equals(AiProvider.OPENROUTER));
        check(new AiProvider("openrouter", AiProvider.OPENROUTER, "vendor/model:free")
                .endpoint.equals("https://openrouter.ai/api/v1/chat/completions"));
        reject(() -> new AiProvider("openrouter", COMPATIBLE, "test"));
        reject(() -> new AiProvider("openrouter", "", ""));
        reject(() -> new AiProvider("unknown", BRIDGE, "test"));
        reject(() -> new AiProvider("openai", BRIDGE, "test"));
        reject(() -> new AiProvider("anthropic", BRIDGE, "test"));
        reject(() -> new AiProvider("compatible", COMPATIBLE, ""));
        reject(() -> new AiProvider("compatible", BRIDGE, "test"));
        reject(() -> new AiProvider("compatible", COMPATIBLE, "bad\nname"));
        for (String engine : new String[]{"claude","codex","agy","copilot"}) {
            reject(() -> new AiProvider(engine, BRIDGE, "unexpected-model"));
            reject(() -> new AiProvider(engine, COMPATIBLE, ""));
            reject(() -> new AiProvider(engine, "http://localhost/v1/analyze", ""));
        }
        for (String url : new String[]{"http://host/v1/analyze", "https://user@host/v1/analyze",
                "https://host:0/v1/analyze", "https://host:65536/v1/analyze",
                "https://host/a/../v1/analyze", "https://host//v1/analyze", "https://host/%2f/v1/analyze",
                BRIDGE + "#x", BRIDGE + "?secret=private", BRIDGE + "/", COMPATIBLE}) {
            reject(() -> new AiProvider("codex", url, ""));
        }
    }

    private static void protocol() throws Exception {
        for (String kind : new String[]{"claude", "codex", "agy", "copilot", "compatible", "openai", "anthropic", "openrouter"}) {
            boolean cli = java.util.Set.of("claude", "codex", "agy", "copilot").contains(kind);
            String endpoint = cli ? BRIDGE : kind.equals("compatible") ? COMPATIBLE : "";
            String model = cli ? "" : "vendor/model:version";
            AiProvider provider = new AiProvider(kind, endpoint, model);
            JSONObject meta = provider.metadata();
            check(meta.length() == 3 && kind.equals(meta.getString("kind"))
                    && model.equals(meta.getString("model")) && provider.endpoint.equals(meta.getString("endpoint")));
            Map<String, String> headers = provider.headers(TOKEN);
            if (kind.equals("anthropic")) {
                check(TOKEN.equals(headers.get("x-api-key")) && !headers.containsKey("Authorization"));
                check(headers.get("anthropic-version").matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"));
            } else {
                check(("Bearer " + TOKEN).equals(headers.get("Authorization")) && !headers.containsKey("x-api-key"));
            }
            reject(() -> provider.headers("bad\nheader"));
            JSONObject body = provider.request(PROMPT);
            check(!body.toString().contains(TOKEN));
            String fixture;
            if (cli) {
                check(body.length() == 2 && body.getString("engine").equals(kind)
                        && body.getString("prompt").equals(PROMPT));
                fixture = "{\"text\":\"OK\"}";
                reject(() -> provider.response("{\"text\":123}", TOKEN));
                reject(() -> provider.response(new JSONObject().put("text", TOKEN).toString(), TOKEN));
                reject(() -> provider.response(new JSONObject().put("text", "a".repeat(65537)).toString(), TOKEN));
            } else if (kind.equals("openai")) {
                check(body.getString("model").equals(model) && !body.getBoolean("store"));
                check(body.getString("input").equals(PROMPT));
                fixture = """
                        {"output":[{"type":"reasoning","text":"ignored"},
                          {"type":"message","content":[{"type":"output_text","text":"OK"}]}]}
                        """;
            } else {
                check(body.getString("model").equals(model));
                JSONObject user = body.getJSONArray("messages").getJSONObject(0);
                check(user.getString("role").equals("user") && user.getString("content").equals(PROMPT));
                if (kind.equals("compatible") || kind.equals("openrouter")) {
                    check(!body.getBoolean("stream"));
                    fixture = """
                            {"choices":[{"message":{"content":"OK"}}]}
                            """;
                } else {
                    check(body.getInt("max_tokens") == 1800);
                    fixture = """
                            {"content":[{"type":"thinking","text":"ignored"},{"type":"text","text":"OK"}]}
                            """;
                }
            }
            check(provider.response(fixture, TOKEN).equals("OK"));
            reject(() -> provider.response("{}", TOKEN));
            reject(() -> provider.response("{\"error\":\"blocked\",\"text\":\"ignore\"}", TOKEN));
        }
    }

    private static final class Fake extends HttpsURLConnection {
        static Fake last;
        static int calls;
        static int code;
        static byte[] reply;
        final ByteArrayOutputStream request = new ByteArrayOutputStream();
        boolean closed;

        Fake(URL url) {
            super(url);
            calls++;
            last = this;
        }
        public void connect() {}
        public void disconnect() { closed = true; }
        public boolean usingProxy() { return false; }
        public String getCipherSuite() { return ""; }
        public Certificate[] getLocalCertificates() { return null; }
        public Certificate[] getServerCertificates() { return null; }
        public OutputStream getOutputStream() { return request; }
        public int getResponseCode() throws SocketTimeoutException {
            if (code == -1) throw new SocketTimeoutException();
            return code;
        }
        public long getContentLengthLong() { return -1; }
        public InputStream getInputStream() {
            if (code != 200) throw new AssertionError("An error body was read");
            return new ByteArrayInputStream(reply);
        }
    }

    private static void transport() throws Exception {
        URL.setURLStreamHandlerFactory(protocol -> new URLStreamHandler() {
            @Override protected URLConnection openConnection(URL url) {
                if (!protocol.equals("https")) throw new AssertionError("Not HTTPS");
                return new Fake(url);
            }
        });
        AiProvider provider = new AiProvider("codex", BRIDGE, "");
        Fake.code = 200;
        Fake.reply = "{\"text\":\"測試\"}".getBytes(StandardCharsets.UTF_8);
        AiTransport.Result ok = new AiTransport().post(provider, TOKEN, PROMPT);
        check(ok.status.equals("ok") && ok.text.equals("測試"));
        Fake http = Fake.last;
        check(http.getURL().toString().equals(BRIDGE) && http.closed);
        check(http.getRequestMethod().equals("POST") && !http.getInstanceFollowRedirects());
        check(!http.getUseCaches() && http.getReadTimeout() == 165000);
        check(http.getRequestProperty("Authorization").equals("Bearer " + TOKEN));
        check(new JSONObject(http.request.toString("UTF-8")).getString("prompt").equals(PROMPT));
        for (int code : new int[]{301, 302, 307, 308, 401, 403, 429, 504, 500, -1}) {
            Fake.code = code;
            int count = Fake.calls;
            AiTransport.Result error = new AiTransport().post(provider, TOKEN, PROMPT);
            check(error.text.isEmpty() && Fake.calls == count + 1 && Fake.last.closed);
            String expected = switch (code) {
                case 401, 403 -> "auth";
                case 429 -> "rate";
                case 504, -1 -> "timeout";
                default -> "error";
            };
            check(error.status.equals(expected));
        }
        Fake.code = 200;
        Fake.reply = new byte[AiTransport.RESPONSE_LIMIT + 1];
        check(new AiTransport().post(provider, TOKEN, PROMPT).status.equals("error"));
        check(AiTransport.read(new ByteArrayInputStream(new byte[1048576])).length() == 1048576);
        reject(() -> AiTransport.read(new ByteArrayInputStream(new byte[1048577])));
    }

    public static void main(String[] args) throws Exception {
        settings();
        protocol();
        transport();
        System.out.println("Passed " + passed + " offline AI checks.");
    }
}
