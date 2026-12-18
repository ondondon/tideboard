package io.github.ondondon.tideboard;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.ProxySelector;
import java.net.SocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/** Synthetic PocketPal v1.25.1 responses. No model, phone or external traffic required. */
public final class PocketPalClientTest {
    private static final String ID = "repo/模型 🗣 (v2) \"#?\".gguf";
    private static final String KEY = "private-loopback-fixture";
    private static final String PROMPT = "Market A\n引號 \" / 22°C 🌦";
    private static final PocketPalClient client = new PocketPalClient();
    private static final AtomicInteger checks = new AtomicInteger();
    private static final AtomicInteger posts = new AtomicInteger();
    private static final AtomicInteger redirects = new AtomicInteger();
    private static final CountDownLatch blocked = new CountDownLatch(1);
    private static final CountDownLatch release = new CountDownLatch(1);
    private static volatile Throwable serverFailure;
    private static volatile String scenario = "ok";
    private static int port;

    private static void check(boolean value) {
        if (!value) throw new AssertionError("Case " + scenario);
        checks.incrementAndGet();
    }

    private static JSONObject model(String id, String owner) {
        return new JSONObject().put("id", id).put("object", "model").put("owned_by", owner);
    }

    private static void respond(HttpExchange exchange, int code, String text) throws IOException {
        byte[] payload = text.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(code, payload.length);
        exchange.getResponseBody().write(payload);
    }

    private static void serve(HttpExchange exchange) {
        try (exchange) {
            String route = exchange.getRequestURI().toString();
            if (route.equals("/redirect")) {
                redirects.incrementAndGet();
                respond(exchange, 200, "{}");
                return;
            }
            var headers = exchange.getRequestHeaders();
            check(exchange.getRemoteAddress().getAddress().isLoopbackAddress());
            check(headers.getFirst("Host").equals("127.0.0.1:" + port));
            check(headers.getFirst("Origin") == null && headers.getFirst("Cookie") == null);
            String auth = headers.getFirst("Authorization");
            if ("anonymous".equals(scenario)) check(auth == null);
            else check(("Bearer " + KEY).equals(auth));
            if (route.equals("/v1/models")) {
                check(exchange.getRequestMethod().equals("GET"));
                switch (scenario) {
                    case "blocked":
                        blocked.countDown();
                        release.await(3, TimeUnit.SECONDS);
                        return;
                    case "redirect":
                        exchange.getResponseHeaders().add("Location", "/redirect");
                        respond(exchange, 302, KEY);
                        return;
                    case "auth":
                        respond(exchange, 401, KEY);
                        return;
                    case "bad":
                        respond(exchange, 200, "{");
                        return;
                    case "oversized":
                        exchange.getResponseHeaders().add("Content-Type", "application/json");
                        exchange.sendResponseHeaders(200, 200000);
                        return;
                    default:
                        JSONArray list = new JSONArray();
                        String id = scenario.equals("idEcho") ? KEY : scenario.equals("control") ? "x\r\ny" : ID;
                        if (!"empty".equals(scenario))
                            list.put(model(id, scenario.equals("foreign") ? "other" : "pocketpal"));
                        if ("multi".equals(scenario)) list.put(model("other", "pocketpal"));
                        respond(exchange, 200, new JSONObject().put("object", "list").put("data", list).toString());
                        return;
                }
            }
            check(route.equals("/v1/chat/completions") && exchange.getRequestMethod().equals("POST"));
            posts.incrementAndGet();
            byte[] raw = exchange.getRequestBody().readAllBytes();
            check(Integer.toString(raw.length).equals(headers.getFirst("Content-Length")));
            check(headers.getFirst("Transfer-Encoding") == null);
            JSONObject body = new JSONObject(new String(raw, StandardCharsets.UTF_8));
            check(ID.equals(body.getString("model")) && !body.getBoolean("stream"));
            check(body.getInt("max_tokens") == 144);
            check(body.getDouble("temperature") == 0.15);
            check(body.getJSONArray("messages").length() == 1);
            JSONObject message = body.getJSONArray("messages").getJSONObject(0);
            check(message.getString("role").equals("user") && PROMPT.equals(message.getString("content")));
            check(!body.getJSONObject("chat_template_kwargs").getBoolean("enable_thinking"));
            check(!body.has("tools") && !body.has("tool_choice") && !body.toString().contains(KEY));
            if ("busy".equals(scenario) || "no_model".equals(scenario)) {
                respond(exchange, 503, "{\"error\":{\"code\":\"" + scenario + "\"}}");
                return;
            }
            JSONObject reply = new JSONObject().put("role", "assistant").put("reasoning_content", "not for display")
                    .put("content", "echo".equals(scenario) ? KEY : "reason".equals(scenario) ? "" : "  測試 OK\n");
            if ("tool".equals(scenario)) reply.put("tool_calls", new JSONArray());
            JSONObject choice = new JSONObject().put("index", 0).put("message", reply).put("finish_reason", "short".equals(scenario) ? "length" : "stop");
            respond(exchange, 200, new JSONObject().put("object", "chat.completion")
                    .put("model", "swapped".equals(scenario) ? "unexpected" : ID)
                    .put("choices", new JSONArray().put(choice)).toString());
        } catch (Throwable failure) {
            serverFailure = failure;
        }
    }

    @FunctionalInterface
    interface Request { String call() throws Exception; }

    private static void fails(String expected, Request request) throws Exception {
        try {
            request.call();
            throw new AssertionError("Unexpected success in " + scenario);
        } catch (PocketPalClient.Failure failure) {
            check(failure.status.equals(expected));
            check(failure.getMessage().equals(expected) && failure.getCause() == null);
        }
    }

    private static String analyze() throws Exception {
        return client.analyze(port, KEY, ID, PROMPT);
    }

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        port = server.getAddress().getPort();
        server.createContext("/", PocketPalClientTest::serve);
        server.start();
        ProxySelector existing = ProxySelector.getDefault();
        AtomicBoolean proxyUsed = new AtomicBoolean();
        ProxySelector.setDefault(new ProxySelector() {
            public List<Proxy> select(URI target) { proxyUsed.set(true); return List.of(Proxy.NO_PROXY); }
            public void connectFailed(URI uri, SocketAddress address, IOException failure) {}
        });
        try {
            for (int p : new int[]{-1, 0, 80, 1023, 65536}) fails("invalid", () -> client.probe(p, KEY));
            for (String key : new String[]{"key\r\nX: injected", "key ", "K".repeat(4097)})
                fails("invalid", () -> client.probe(port, key));
            fails("invalid", () -> client.analyze(port, KEY, ID, ""));
            fails("invalid", () -> client.analyze(port, KEY, ID, "a".repeat(12001)));
            fails("invalid", () -> client.analyze(port, KEY, ID + "\n", PROMPT));
            scenario = "anonymous";
            check(ID.equals(client.probe(port, null)));
            check(ID.equals(client.probe(port, "")));
            check("測試 OK".equals(client.analyze(port, "", ID, PROMPT)));
            scenario = "ok";
            check("測試 OK".equals(analyze()));
            fails("changed", () -> client.analyze(port, KEY, "previous", PROMPT));
            for (String name : new String[]{"multi", "control", "idEcho", "bad", "oversized", "foreign", "redirect"}) {
                scenario = name;
                fails("error", PocketPalClientTest::analyze);
            }
            scenario = "empty";
            fails("noModel", PocketPalClientTest::analyze);
            scenario = "auth";
            fails("auth", PocketPalClientTest::analyze);
            check(posts.get() == 2 && redirects.get() == 0);
            for (String name : new String[]{"tool", "reason", "echo"}) {
                scenario = name;
                fails("error", PocketPalClientTest::analyze);
            }
            scenario = "short";
            check("測試 OK".equals(analyze()) && client.incomplete());
            scenario = "ok";
            check("測試 OK".equals(analyze()) && !client.incomplete());
            scenario = "swapped";
            fails("changed", PocketPalClientTest::analyze);
            scenario = "no_model";
            fails("noModel", PocketPalClientTest::analyze);
            scenario = "busy";
            fails("busy", PocketPalClientTest::analyze);
            scenario = "blocked";
            FutureTask<Void> work = new FutureTask<>(() -> {
                fails("timeout", PocketPalClientTest::analyze);
                return null;
            });
            new Thread(work).start();
            check(blocked.await(2, TimeUnit.SECONDS));
            client.cancel();
            work.get(2, TimeUnit.SECONDS);
            fails("timeout", PocketPalClientTest::analyze);
            check(!proxyUsed.get());
        } finally {
            ProxySelector.setDefault(existing);
            release.countDown();
            server.stop(0);
        }
        if (serverFailure != null) throw new AssertionError(serverFailure);
        System.out.println("Passed " + checks.get() + " PocketPal loopback checks.");
    }
}
