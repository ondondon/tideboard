package io.github.ondondon.tideboard;

import org.json.JSONObject;

import javax.net.ssl.HttpsURLConnection;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLDecoder;
import java.net.URLStreamHandler;
import java.nio.charset.StandardCharsets;
import java.security.cert.Certificate;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;

/** Only 127.0.0.1 sockets are real. HTTPS calls terminate in this test process. */
public final class RouterSessionTest {
    private static final String CODE = "fixture+code/=";
    private static final String MOCK_KEY = "router-fixture-key";
    private static final int LOCAL_TIMEOUT_MS = 3000;
    private static int passed;

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError("Router check failed at " + (passed + 1));
        passed++;
    }

    private static String query(URI uri, String name) {
        for (String item : uri.getRawQuery().split("&")) {
            if (item.startsWith(name + "=")) {
                return URLDecoder.decode(item.substring(name.length() + 1), StandardCharsets.UTF_8);
            }
        }
        throw new AssertionError("Missing parameter " + name);
    }

    private static URI callback(RouterSession session) throws Exception {
        URI auth = URI.create(session.authorizationUrl());
        check(auth.toString().startsWith("https://openrouter.ai/auth?"));
        check(!auth.getRawQuery().contains("code_verifier"));
        check(query(auth, "code_challenge_method").equals("S256"));
        check(query(auth, "code_challenge").matches("[A-Za-z0-9_-]{43}"));
        URI target = URI.create(query(auth, "callback_url"));
        check("http".equals(target.getScheme()) && "127.0.0.1".equals(target.getHost()));
        check(target.getPort() > 0 && target.getRawPath().matches("/tideboard/[a-zA-Z0-9_-]{43}"));
        return target;
    }

    private static FutureTask<String> listen(RouterSession session) {
        FutureTask<String> result = new FutureTask<>(() -> session.receive("zh-HK"));
        Thread thread = new Thread(result, "TestLoopback");
        thread.setDaemon(true);
        thread.start();
        return result;
    }

    private static String request(URI callback, String method, String target, String host) throws Exception {
        String headers = method + " " + target + " HTTP/1.1\r\n"
                + (host == null ? "" : "Host: " + host + "\r\n") + "\r\n";
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", callback.getPort()), LOCAL_TIMEOUT_MS);
            socket.setSoTimeout(LOCAL_TIMEOUT_MS);
            socket.getOutputStream().write(headers.getBytes(StandardCharsets.US_ASCII));
            return new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static void loopback() throws Exception {
        // RFC 7636 Appendix B, public test vector for the S256 method.
        check(RouterSession.challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")
                .equals("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"));
        try (RouterSession session = new RouterSession(); RouterSession other = new RouterSession()) {
            URI local = callback(session);
            URI second = callback(other);
            String path = local.getRawPath();
            String host = local.getRawAuthority();
            String challenge = query(URI.create(session.authorizationUrl()), "code_challenge");
            check(!path.equals(second.getRawPath()));
            check(!challenge.equals(query(URI.create(other.authorizationUrl()), "code_challenge")));
            check(!path.contains(challenge));

            FutureTask<String> received = listen(session);
            String valid = path + "?code=fixture%2Bcode%2F%3D";
            for (String invalid : new String[]{null, "localhost", "wrong.example", host + "\r\nHost: " + host}) {
                check(request(local, "GET", valid, invalid).startsWith("HTTP/1.1 404"));
            }
            for (String bad : new String[]{second.getRawPath() + "?code=other", path + "?code=a&code=b",
                    path + "?code=", path + "?code=bad%20code", path + "?nothing=here"}) {
                check(request(local, "GET", bad, host).startsWith("HTTP/1.1 404"));
            }
            check(request(local, "POST", valid, host).startsWith("HTTP/1.1 404"));
            check(!received.isDone() && Fake.calls == 0);
            String response = request(local, "GET", valid, host);
            check(response.startsWith("HTTP/1.1 200") && response.contains("OddsBeam AI"));
            check(response.contains("Cache-Control: no-store") && response.contains("Referrer-Policy: no-referrer"));
            check(!response.contains("fixture") && !response.contains(path));
            String code = received.get(LOCAL_TIMEOUT_MS, TimeUnit.MILLISECONDS);
            check(CODE.equals(code));

            check(session.exchange(code).equals(MOCK_KEY));
            Fake conn = Fake.last;
            check(Fake.calls == 1 && conn.closed);
            check(conn.getURL().toString().equals("https://openrouter.ai/api/v1/auth/keys"));
            check(conn.getRequestMethod().equals("POST") && !conn.getUseCaches());
            check(!conn.getInstanceFollowRedirects() && conn.getConnectTimeout() > 0 && conn.getReadTimeout() > 0);
            check("application/json".equals(conn.getRequestProperty("Content-Type")));
            JSONObject body = new JSONObject(conn.request.toString(StandardCharsets.UTF_8));
            check(code.equals(body.getString("code")) && body.getString("code_challenge_method").equals("S256"));
            String verifier = body.getString("code_verifier");
            check(verifier.matches("[A-Za-z0-9_-]{43}") && RouterSession.challenge(verifier).equals(challenge));
            check(!session.authorizationUrl().contains(verifier));
        }
    }

    private static void cancellation() throws Exception {
        try (RouterSession denied = new RouterSession()) {
            URI local = callback(denied);
            FutureTask<String> received = listen(denied);
            request(local, "GET", local.getRawPath() + "?error=access_denied", local.getRawAuthority());
            check(received.get(LOCAL_TIMEOUT_MS, TimeUnit.MILLISECONDS).isEmpty());
        }
        try (RouterSession closed = new RouterSession(); Socket partial = new Socket()) {
            URI address = callback(closed);
            FutureTask<String> cancelled = listen(closed);
            partial.connect(new InetSocketAddress("127.0.0.1", address.getPort()), LOCAL_TIMEOUT_MS);
            partial.getOutputStream().write("GET /".getBytes(StandardCharsets.US_ASCII));
            closed.close();
            closed.close();
            expectCancelled(cancelled);
        }
        try (RouterSession idle = new RouterSession()) {
            FutureTask<String> cancelled = listen(idle);
            idle.close();
            expectCancelled(cancelled);
        }
    }

    private static void expectCancelled(FutureTask<String> cancelled) throws Exception {
        try {
            cancelled.get(LOCAL_TIMEOUT_MS, TimeUnit.MILLISECONDS);
            throw new AssertionError("Closed listener returned a code");
        } catch (ExecutionException expected) {
            check(expected.getCause() instanceof IOException);
        }
    }

    private static final class Fake extends HttpsURLConnection {
        static Fake last;
        static int calls;
        static int status = 200;
        static String reply = "{\"key\":\"" + MOCK_KEY + "\"}";
        final ByteArrayOutputStream request = new ByteArrayOutputStream();
        boolean closed;

        Fake(URL url) {
            super(url);
            last = this;
            calls++;
        }
        public void connect() {}
        public void disconnect() { closed = true; }
        public boolean usingProxy() { return false; }
        public String getCipherSuite() { return ""; }
        public Certificate[] getLocalCertificates() { return null; }
        public Certificate[] getServerCertificates() { return null; }
        public int getResponseCode() { return status; }
        public OutputStream getOutputStream() { return request; }
        public InputStream getInputStream() {
            if (status != 200) throw new AssertionError("Read redirect or error body");
            return new ByteArrayInputStream(reply.getBytes(StandardCharsets.UTF_8));
        }
    }

    private static void reject(RouterSession session, String code, int calls) {
        int before = Fake.calls;
        try {
            session.exchange(code);
            throw new AssertionError("Unexpected token from rejected exchange");
        } catch (Exception expected) {
            check(Fake.calls == before + calls);
            if (calls > 0) check(Fake.last.closed && !Fake.last.getInstanceFollowRedirects());
        }
    }

    private static void negativeExchanges() throws Exception {
        try (RouterSession session = new RouterSession()) {
            for (int status : new int[]{301, 302, 307, 308, 400, 403, 500}) {
                Fake.status = status;
                reject(session, CODE, 1);
            }
            Fake.status = 200;
            for (String reply : new String[]{"{}", "{\"key\":\"\"}", "{\"key\":123}", "{\"key\":\"two words\"}"}) {
                Fake.reply = reply;
                reject(session, CODE, 1);
            }
            Fake.reply = "{\"key\":\"" + MOCK_KEY + "\"}";
            reject(session, "", 0);
            reject(session, null, 0);
            reject(session, " ", 0);
            reject(session, "x".repeat(2049), 0);
        }
    }

    public static void main(String[] args) throws Exception {
        URL.setURLStreamHandlerFactory(protocol -> new URLStreamHandler() {
            @Override protected URLConnection openConnection(URL url) {
                if (!"https".equals(protocol)) throw new AssertionError("Unexpected URL protocol");
                return new Fake(url);
            }
        });
        loopback();
        cancellation();
        negativeExchanges();
        System.out.println("Passed " + passed + " offline OpenRouter checks.");
    }
}
