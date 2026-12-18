package io.github.ondondon.tideboard;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.Socket;
import java.net.URI;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLSocketFactory;

/** The reader fetches only text documents. Android WebView never receives the source HTML. */
final class ReaderPolicy {
    private ReaderPolicy() {}

    private static final int LIMIT = 3 * 1024 * 1024;
    private static final String OBSERVATORY = "https://www.hko.gov.hk/";
    private static final String GOV_API = "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=";
    private static final String EVENTS = "https://gamma-api.polymarket.com/events/slug/";
    private static final Pattern ACTION = Pattern.compile(
            "(?:^|[/?:&=;#])(?:sign[-_]?in|sign[-_]?up|log[-_]?in|logout|account|auth|oauth|register|"
            + "wallet|deposit|withdraw|trade|order|buy|sell|settings|delete|vote|upvote|reply|submit|edit|download)"
            + "(?:$|[/?:&=;#])", Pattern.CASE_INSENSITIVE);

    static URI parse(String text) {
        if (text == null || text.length() > 2048 || !text.startsWith("https://")) return null;
        try {
            URI uri = URI.create(text);
            String host = uri.getHost();
            if (host == null || !host.equals(uri.getRawAuthority()) || host.length() > 253) return null;
            host = host.toLowerCase(Locale.ROOT);
            if (!host.matches("(?:[a-z0-9-]{1,63}[.])+[a-z]{2,24}")
                    || host.matches(".*[.](?:local|localhost|home|lan|internal|onion|arpa|test|invalid)")
                    || host.equals("appassets.androidplatform.net")) return null;
            String path = uri.getPath() + (uri.getQuery() == null ? "" : "?" + uri.getQuery());
            if (path.contains("\\") || path.startsWith("//") || ACTION.matcher(path).find()
                    || path.matches("(?s).*[\\p{Cc}\\p{Cf}].*")
                    || uri.getPath().matches("(?i).*\\.(?:apk|dmg|exe|jar|zip|rar|pdf|msi|bin|gguf)$")) return null;
            if (host.equals("polymarket.com") && !Routes.eventLink(text)) return null;
            if (host.endsWith(".polymarket.com") && !text.matches(
                    "https://gamma-api[.]polymarket[.]com/events/slug/[a-zA-Z0-9_-]{1,512}")) return null;
            if (uri.getRawFragment() != null) uri = URI.create(text.substring(0, text.indexOf('#')));
            return uri.normalize();
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    static URI document(URI userLink) {
        String link = userLink.toString();
        if (Routes.eventLink(link)) return URI.create(EVENTS + link.substring(link.lastIndexOf('/') + 1));
        for (String language : new String[]{"tc", "en"}) {
            if (link.equals(OBSERVATORY + language + "/wxinfo/currwx/fnd.htm")) {
                return URI.create(GOV_API + language);
            }
        }
        return userLink;
    }

    static boolean weather(URI uri) { return uri.toString().startsWith(GOV_API); }
    static boolean event(URI uri) { return uri.toString().startsWith(EVENTS); }

    static URI follow(URI base, String link) {
        if (base == null || link == null || link.isEmpty() || link.length() > 2048
                || link.startsWith("#") || link.startsWith("//")) return null;
        try {
            URI target = parse(base.resolve(link).toString());
            if (target == null || !base.getHost().equalsIgnoreCase(target.getHost())) return null;
            return target.equals(base) ? null : target;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    static boolean publicIp(InetAddress address) {
        if (address == null || address.isAnyLocalAddress() || address.isLoopbackAddress()
                || address.isLinkLocalAddress() || address.isSiteLocalAddress()
                || address.isMulticastAddress()) return false;
        byte[] bytes = address.getAddress();
        int a = bytes[0] & 255, b = bytes[1] & 255, c = bytes[2] & 255;
        if (bytes.length == 4) {
            return a != 0 && a < 224 && !(a == 100 && b >= 64 && b < 128)
                    && !(a == 192 && (b == 0 || (b == 88 && c == 99)))
                    && !(a == 198 && (b == 18 || b == 19 || (b == 51 && c == 100)))
                    && !(a == 203 && b == 0 && c == 113);
        }
        // Only IPv6 global unicast. Exclude transition, reserved and documentation ranges.
        return bytes.length == 16 && (a & 0xe0) == 0x20
                && !(a == 0x20 && b == 1 && (c <= 1 || c == 13 && (bytes[3] & 255) == 184))
                && !(a == 0x20 && b == 2) && !(a == 0x3f && b == 0xff);
    }

    // Verify both DNS results and the actual peer before layering the platform's
    // standard TLS socket. Certificate and hostname checks remain unchanged.
    private static final class PublicTls extends SSLSocketFactory {
        final SSLSocketFactory delegate = HttpsURLConnection.getDefaultSSLSocketFactory();
        @Override public String[] getDefaultCipherSuites() { return delegate.getDefaultCipherSuites(); }
        @Override public String[] getSupportedCipherSuites() { return delegate.getSupportedCipherSuites(); }
        @Override public Socket createSocket(Socket s, String host, int port, boolean close) throws IOException {
            if (!publicIp(s.getInetAddress()) || port != 443) throw new IOException("Blocked address");
            return delegate.createSocket(s, host, port, close);
        }
        @Override public Socket createSocket(String h, int p) throws IOException { throw new IOException(); }
        @Override public Socket createSocket(InetAddress a, int p) throws IOException { throw new IOException(); }
        @Override public Socket createSocket(String h, int p, InetAddress l, int q) throws IOException { throw new IOException(); }
        @Override public Socket createSocket(InetAddress a, int p, InetAddress l, int q) throws IOException { throw new IOException(); }
    }

    static final class Page {
        final URI origin;
        final String body;
        Page(URI origin, String body) { this.origin = origin; this.body = body; }
    }

    static Page fetch(URI initial) throws IOException {
        URI uri = document(initial);
        long start = System.nanoTime();
        for (int hop = 0; hop <= 3; hop++) {
            if (parse(uri.toString()) == null || Thread.currentThread().isInterrupted()) break;
            for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
                if (!publicIp(address)) throw new IOException("Blocked address");
            }
            HttpsURLConnection http = (HttpsURLConnection) uri.toURL().openConnection();
            try {
                http.setSSLSocketFactory(new PublicTls());
                http.setInstanceFollowRedirects(false);
                http.setUseCaches(false);
                http.setAllowUserInteraction(false);
                http.setConnectTimeout(6000);
                http.setReadTimeout(7000);
                http.setRequestProperty("User-Agent", "OddsBeamAI/0.6.1 (https://github.com/ondondon/tideboard)");
                boolean json = weather(uri) || event(uri);
                http.setRequestProperty("Accept", json ? "application/json" : "text/html,application/xhtml+xml");
                http.setRequestProperty("Cookie", "");
                int code = http.getResponseCode();
                if (!json && (code == 301 || code == 302 || code == 303 || code == 307 || code == 308)) {
                    URI next = follow(uri, http.getHeaderField("Location"));
                    if (next == null) break;
                    uri = next;
                    continue;
                }
                String type = http.getContentType();
                if (code != 200 || http.getContentLengthLong() > LIMIT || type == null
                        || http.getHeaderField("Content-Disposition") != null) break;
                String mime = type.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
                if (!(json ? mime.equals("application/json")
                        : mime.equals("text/html") || mime.equals("application/xhtml+xml"))) break;
                ByteArrayOutputStream output = new ByteArrayOutputStream();
                try (InputStream in = http.getInputStream()) {
                    byte[] chunk = new byte[16384];
                    for (int n; (n = in.read(chunk)) != -1; ) {
                        if (Thread.currentThread().isInterrupted() || output.size() + n > LIMIT
                                || System.nanoTime() - start > TimeUnit.SECONDS.toNanos(20)) throw new IOException();
                        output.write(chunk, 0, n);
                    }
                }
                return new Page(uri, output.toString("UTF-8"));
            } finally {
                http.disconnect();
            }
        }
        throw new IOException("Unavailable in reader");
    }

    static String wikiNotice(URI page, String label) {
        if (!page.getHost().toLowerCase(Locale.ROOT).endsWith(".wikipedia.org")) return "";
        // The extracted article omits the site's footer. Include both URLs as text so
        // Android 8 and the isolated reader have the same notice without cross-site loads.
        return "<p><small>" + escape(label) + "<br>" + escape(page.toString())
                + "<br>CC BY-SA 4.0 · " + Routes.creditLink("credit:wikipedia") + "</small></p>";
    }

    static String escape(String text) {
        return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }

    private static final Pattern TAG = Pattern.compile("<(/?)([a-zA-Z0-9]+)([^<>]{0,3000})>");
    private static final Pattern LINK = Pattern.compile("(?i)\\s+href\\s*=\\s*([\"'])([^<>\"']{1,2048})\\1");
    private static final Pattern REMOVE = Pattern.compile(
            "(?i)<!--|<(head|script|style|noscript|iframe|svg|form|nav|footer|aside|template)\\b");
    private static final Pattern BODY = Pattern.compile("(?i)<(article|main)\\b[^>]*>");

    // Walk forward even through malformed markup. Unclosed sections consume the
    // remainder instead of triggering repeated searches for missing end tags.
    private static String prose(String html) throws IOException {
        Matcher start = REMOVE.matcher(html);
        StringBuilder clean = new StringBuilder();
        int offset = 0;
        while (start.find(offset)) {
            if (Thread.currentThread().isInterrupted()) throw new IOException();
            clean.append(html, offset, start.start()).append(' ');
            if (start.group(1) == null) {
                int end = html.indexOf("-->", start.end());
                if (end < 0) return clean.toString();
                offset = end + 3;
            } else {
                Matcher end = Pattern.compile("(?i)</" + start.group(1) + "\\s*>").matcher(html);
                if (!end.find(start.end())) return clean.toString();
                offset = end.end();
            }
        }
        clean.append(html, offset, html.length());
        Matcher body = BODY.matcher(clean);
        if (body.find()) {
            Matcher end = Pattern.compile("(?i)</" + body.group(1) + "\\s*>").matcher(clean);
            if (end.find(body.end()) && end.start() > body.end() + 240) {
                return clean.substring(body.end(), end.start());
            }
        }
        return clean.toString();
    }

    // Construct a fresh document from text and a small fixed set of tags. Raw HTML,
    // styles, IDs and attributes are never copied. Links stay within the same host.
    static String article(String html, URI page) throws IOException {
        String cleaned = prose(html);
        Matcher tags = TAG.matcher(cleaned);
        StringBuilder out = new StringBuilder();
        int index = 0, characters = 0;
        while (out.length() < 200_000) {
            if (Thread.currentThread().isInterrupted()) throw new IOException();
            boolean more = tags.find();
            int end = more ? tags.start() : cleaned.length();
            if (end > index) {
                String text = cleaned.substring(index, Math.min(index + 24000, end))
                        .replaceAll("[\\p{Cc}\\p{Cf}\\p{Z}]+", " ");
                // Leave character references for the browser's text parser.
                out.append(text.replace("<", "&lt;").replace(">", "&gt;"));
                characters += text.trim().length();
            }
            if (!more) break;
            index = tags.end();
            String tag = tags.group(2).toLowerCase(Locale.ROOT);
            String close = tags.group(1);
            switch (tag) {
                case "p": case "h1": case "h2": case "h3": case "h4": case "b": case "strong":
                case "i": case "em": case "ul": case "ol": case "li": case "blockquote":
                    out.append('<').append(close).append(tag).append('>');
                    break;
                case "br": case "hr": out.append("<br>"); break;
                case "div": case "tr": case "section":
                    if (!close.isEmpty()) out.append("<div></div>");
                    break;
                case "td": case "th": out.append(' '); break;
                case "a":
                    if (!close.isEmpty()) {
                        out.append("</a>");
                    } else {
                        Matcher attr = LINK.matcher(tags.group(3));
                        URI link = attr.find() ? follow(page, attr.group(2).replace("&amp;", "&")) : null;
                        if (link != null) out.append("<a href=\"").append(escape(link.toASCIIString())).append("\">");
                    }
                    break;
                default: break;
            }
        }
        if (characters < 45) throw new IOException("Missing article");
        return out.toString();
    }
}
