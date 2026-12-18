package io.github.ondondon.tideboard;

import java.net.InetAddress;
import java.net.URI;

/** The default suite never resolves a hostname or fetches a page. */
public final class ReaderPolicyTest {
    private static int checks;

    private static void check(boolean ok) {
        if (!ok) throw new AssertionError("Failed reader check " + (checks + 1));
        checks++;
    }

    private static void addresses() throws Exception {
        for (String bad : new String[]{null, "javascript:void(0)", "intent://x", "about:blank",
                "content://user/photos", "http://example.org/", "file:///etc/hosts", "data:text/html,hello",
                "https://localhost/", "https://127.0.0.1/", "https://[::1]/", "https://example.org:443/",
                "https://192.168.0.1", "https://localhost.evil.local/", "https://foo.lan",
                "https://foo.internal", "https://foo.invalid", "https://appassets.androidplatform.net/",
                "https://example.org@other.com/", "https://example.org%40other.com/",
                "https://example.org/\\a", "https://example.org/%0Afoo", "https://example.org/path.apk",
                "https://example.org/%6cogin", "https://example.org/auth/start",
                "https://example.org/a?do=delete", "https://polymarket.com/settings",
                "https://polymarket.com/event/a?ref=b", "https://clob.polymarket.com/order",
                "https://example.org/" + "a".repeat(2049)}) check(ReaderPolicy.parse(bad) == null);
        for (String privateIp : new String[]{"0.1.2.3", "10.2.3.4", "100.64.8.1", "100.127.255.255",
                "127.0.0.1", "169.254.169.254", "172.31.1.1", "172.16.0.1", "192.0.2.2", "192.168.0.1",
                "198.18.1.1", "198.51.100.1", "203.0.113.2", "224.0.0.1", "255.255.255.255",
                "::", "::1", "fc00::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1", "2001:db8::123",
                "2002:aaaa::1", "64:ff9b::10.0.0.1"}) {
            check(!ReaderPolicy.publicIp(InetAddress.getByName(privateIp)));
        }
        check(ReaderPolicy.publicIp(InetAddress.getByName("8.8.8.8")));
        check(ReaderPolicy.publicIp(InetAddress.getByName("2606:4700:4700::1111")));
    }

    private static void links() {
        URI base = ReaderPolicy.parse("https://en.wikipedia.org/wiki/Example#References");
        check(base.toString().equals("https://en.wikipedia.org/wiki/Example"));
        for (String rejected : new String[]{"", null, "#ref", "//evil.org/path", "https://en.wikipedia.org.evil.org",
                "http://en.wikipedia.org/wiki/Foo", "https://user@en.wikipedia.org/foo", "/login",
                "https://en.wikipedia.org:8443/a", "javascript:alert(1)", "data:text/plain,1",
                "file:///tmp/", "intent:example", "/bar.zip", "https://en.wikipedia.org/%00a"}) {
            check(ReaderPolicy.follow(base, rejected) == null);
        }
        check(ReaderPolicy.follow(base, "/wiki/Test").toString().equals("https://en.wikipedia.org/wiki/Test"));
        String credit = ReaderPolicy.wikiNotice(base, "Extract & changes");
        check(credit.contains("Extract &amp; changes"));
        check(credit.contains("https://en.wikipedia.org/wiki/Example"));
        check(credit.contains("CC BY-SA 4.0") && credit.contains("https://creativecommons.org/licenses/by-sa/4.0/"));
        check(!credit.contains("href="));
        check(ReaderPolicy.wikiNotice(URI.create("https://en.wikipedia.org.other.org/"), "not wiki").isEmpty());
        check(ReaderPolicy.wikiNotice(URI.create("https://zh.wikipedia.org/?curid=1&index=2"), "維基百科")
                .contains("?curid=1&amp;index=2"));
        URI event = ReaderPolicy.document(ReaderPolicy.parse("https://polymarket.com/event/sample-slug"));
        check(ReaderPolicy.event(event) && event.toString().equals("https://gamma-api.polymarket.com/events/slug/sample-slug"));
        check(ReaderPolicy.parse(event.toString()) != null);
        for (String lang : new String[]{"tc", "en"}) {
            URI api = ReaderPolicy.document(ReaderPolicy.parse("https://www.hko.gov.hk/" + lang + "/wxinfo/currwx/fnd.htm"));
            check(ReaderPolicy.weather(api) && api.getHost().equals("data.weather.gov.hk"));
            check(ReaderPolicy.parse(api.toString()) != null);
        }
    }

    private static void text() throws Exception {
        URI page = URI.create("https://example.org/first");
        String html = "<!doctype html><head><title>hidden</title></head><body>"
                + "<script>window.location='https://out.example.org';</script><style>body{color:red}</style>"
                + "<form><input value='a'>Sensitive</form><iframe>ignored</iframe><img src='secret'>"
                + "<h1 onclick='alert()'>Story</h1><p>Evidence &amp; notes from an independent publication today.</p>"
                + "<a href='/more?x=1&amp;y=2'>more</a><a href='https://other.org/'>other</a>"
                + "<a href='intent://example'>no</a><a href='file:///data'>files</a><a href='/login'>sign in</a>"
                + "<meta http-equiv=refresh content='0;url=https://other.org/'><svg onload=x>svg</svg></body>";
        String safe = ReaderPolicy.article(html, page);
        check(safe.contains("<h1>Story</h1>"));
        check(safe.contains("Evidence &amp; notes"));
        check(safe.contains("href=\"https://example.org/more?x=1&amp;y=2\""));
        for (String forbidden : new String[]{"<script", "onclick", "<style", "<form", "<img", "<iframe",
                "Sensitive", "ignored", "secret", "<meta", "<svg", "other.org", "intent://", "file://", "/login"}) {
            check(!safe.contains(forbidden));
        }
        check(ReaderPolicy.escape("<input type='text'>").equals("&lt;input type=&#39;text&#39;&gt;"));
        check(ReaderPolicy.escape("A & B").equals("A &amp; B"));
        try {
            ReaderPolicy.article("<body></body>", page);
            throw new AssertionError("Missing page was accepted");
        } catch (java.io.IOException expected) { checks++; }
    }

    public static void main(String[] args) throws Exception {
        addresses();
        links();
        text();
        System.out.println("Passed " + checks + " offline reader checks.");
        if (args.length == 1 && args[0].equals("--public")) {
            for (String link : new String[]{"https://zh.wikipedia.org/?curid=116299",
                    "https://www.hko.gov.hk/tc/wxinfo/currwx/fnd.htm",
                    "https://polymarket.com/event/highest-temperature-in-hong-kong-on-december-19-2026"}) {
                ReaderPolicy.Page page = ReaderPolicy.fetch(ReaderPolicy.parse(link));
                String body = page.body;
                if (body.startsWith("<")) body = ReaderPolicy.article(body, page.origin);
                System.out.println(page.origin.getHost() + " " + body.length());
                check(body.length() > 45);
            }
        }
    }
}
