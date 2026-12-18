package io.github.ondondon.tideboard;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.HttpsURLConnection;

/** One short-lived loopback redirect per browser sign-in. Never logs codes or keys. */
final class RouterSession implements AutoCloseable {
    private static final String AUTH = "https://openrouter.ai/auth";
    private static final String EXCHANGE = "https://openrouter.ai/api/v1/auth/keys";
    private static final Base64.Encoder BASE64 = Base64.getUrlEncoder().withoutPadding();
    private static final SecureRandom RANDOM = new SecureRandom();
    private final String verifier = nonce();
    private final String path = "/tideboard/" + nonce();
    private final ServerSocket server;
    private final String host;
    private volatile Socket reading;
    private final long deadline = System.nanoTime() + TimeUnit.MINUTES.toNanos(5);

    RouterSession() throws IOException {
        server = new ServerSocket(0, 4, InetAddress.getByName("127.0.0.1"));
        host = "127.0.0.1:" + server.getLocalPort();
    }

    private static String nonce() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return BASE64.encodeToString(bytes);
    }

    static String challenge(String value) throws Exception {
        return BASE64.encodeToString(MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.US_ASCII)));
    }

    String authorizationUrl() throws Exception {
        // The random callback path binds responses to this request independently of PKCE.
        String callback = URLEncoder.encode("http://" + host + path, "UTF-8");
        return AUTH + "?callback_url=" + callback + "&code_challenge=" + challenge(verifier)
                + "&code_challenge_method=S256&key_label=OddsBeam%20AI";
    }

    private static String line(InputStream in, int limit, long end) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (int i = 0; i < limit; i++) {
            if (System.nanoTime() >= end) throw new SocketTimeoutException();
            int b = in.read();
            if (b == '\r' && in.read() == '\n') return out.toString("US-ASCII");
            if (b < 32 || b > 126) throw new IOException();
            out.write(b);
        }
        throw new IOException();
    }

    private String readCode(Socket socket) throws IOException {
        InputStream in = new BufferedInputStream(socket.getInputStream());
        long end = Math.min(deadline, System.nanoTime() + TimeUnit.SECONDS.toNanos(3));
        String request = line(in, 4096, end);
        String prefix = "GET " + path + "?";
        if (!request.startsWith(prefix) || !request.endsWith(" HTTP/1.1")) return null;
        boolean validHost = false;
        for (int i = 0; i < 64; i++) {
            String header = line(in, 4096, end);
            if (header.isEmpty()) break;
            if (i == 63) return null;
            if (header.regionMatches(true, 0, "Host:", 0, 5)) {
                if (validHost || !host.equals(header.substring(5).trim())) return null;
                validHost = true;
            }
        }
        if (!validHost) return null;
        String code = null;
        for (String pair : request.substring(prefix.length(), request.length() - 9).split("&")) {
            if (pair.startsWith("error=")) return "";
            if (!pair.startsWith("code=")) continue;
            if (code != null) return null;
            code = URLDecoder.decode(pair.substring(5), "UTF-8");
            if (!code.matches("[A-Za-z0-9._~+/=-]{1,2048}")) return null;
        }
        return code;
    }

    private static void respond(Socket socket, boolean accepted, String locale) throws IOException {
        String message;
        switch (locale) {
            case "zh-HK": message = "請返回 OddsBeam AI 查看登入結果，並關閉呢一頁。"; break;
            case "es": message = "Vuelve a OddsBeam AI para comprobar el acceso y cierra esta página."; break;
            case "ja": message = "OddsBeam AI に戻ってログイン結果を確認し、このページを閉じてください。"; break;
            case "de": message = "Kehre zu OddsBeam AI zurück, prüfe die Anmeldung und schließe diese Seite."; break;
            default: message = "Return to OddsBeam AI to check sign-in and close this page.";
        }
        byte[] data = (accepted ? "OddsBeam AI\n\n" + message : "").getBytes(StandardCharsets.UTF_8);
        String headers = "HTTP/1.1 " + (accepted ? "200 OK" : "404 Not Found")
                + "\r\nContent-Type: text/plain; charset=utf-8\r\nCache-Control: no-store"
                + "\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'none'"
                + "\r\nConnection: close\r\nContent-Length: " + data.length + "\r\n\r\n";
        OutputStream out = socket.getOutputStream();
        out.write(headers.getBytes(StandardCharsets.US_ASCII));
        out.write(data);
        out.flush();
    }

    String receive(String locale) throws IOException {
        while (!server.isClosed()) {
            long left = TimeUnit.NANOSECONDS.toMillis(deadline - System.nanoTime());
            if (left <= 0) throw new SocketTimeoutException();
            server.setSoTimeout((int) left);
            try (Socket client = server.accept()) {
                reading = client;
                if (server.isClosed()) throw new IOException();
                client.setSoTimeout(1500);
                String code;
                try {
                    code = readCode(client);
                } catch (IOException | IllegalArgumentException e) {
                    continue;
                }
                try { respond(client, code != null, locale); }
                catch (IOException ignored) { /* Browser may have navigated back already. */ }
                if (code != null && !server.isClosed()) {
                    close();
                    return code;
                }
            } finally {
                reading = null;
            }
        }
        throw new IOException();
    }

    String exchange(String code) throws Exception {
        if (code == null || !code.matches("[A-Za-z0-9._~+/=-]{1,2048}")) throw new IOException();
        HttpsURLConnection conn = (HttpsURLConnection) new URL(EXCHANGE).openConnection();
        try {
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(15000);
            conn.setUseCaches(false);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json");
            byte[] bytes = new JSONObject().put("code", code).put("code_verifier", verifier)
                    .put("code_challenge_method", "S256").toString().getBytes(StandardCharsets.UTF_8);
            conn.setFixedLengthStreamingMode(bytes.length);
            try (OutputStream out = conn.getOutputStream()) { out.write(bytes); }
            if (conn.getResponseCode() != 200) throw new IOException();
            try (InputStream in = conn.getInputStream()) {
                Object key = new JSONObject(AiTransport.read(in)).get("key");
                if (!(key instanceof String) || !AiProvider.validToken((String) key)) throw new IOException();
                return (String) key;
            }
        } finally {
            conn.disconnect();
        }
    }

    @Override public void close() {
        try { server.close(); } catch (IOException ignored) { }
        Socket socket = reading;
        if (socket != null) try { socket.close(); } catch (IOException ignored) { }
    }
}
