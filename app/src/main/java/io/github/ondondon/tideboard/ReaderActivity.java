package io.github.ondondon.tideboard;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.Html;
import android.text.TextUtils;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/** Isolated, non-exported activity. Only the app's reader markup reaches the display. */
public final class ReaderActivity extends Activity {
    private static boolean configured;
    private static final int MATCH = ViewGroup.LayoutParams.MATCH_PARENT;
    private static final int WRAP = ViewGroup.LayoutParams.WRAP_CONTENT;
    private final ArrayDeque<URI> history = new ArrayDeque<>();
    private final ExecutorService network = Executors.newSingleThreadExecutor();
    private Future<?> task;
    private int generation;
    private int language;
    private URI current;
    private URI document;
    private WebView reader;
    private TextView domain, message, plain;
    private ProgressBar progress;

    static Intent intent(Context context, String url, String locale) {
        return new Intent(context, ReaderActivity.class).putExtra("url", url).putExtra("locale", locale);
    }

    private String t(String en, String zh, String ja, String es, String de) {
        return new String[]{en, zh, ja, es, de}[language];
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private TextView label(String text, int size, int color) {
        TextView label = new TextView(this);
        label.setText(text);
        label.setTextSize(size);
        label.setTextColor(color);
        label.setPadding(dp(16), dp(5), dp(16), dp(5));
        return label;
    }

    private void action(LinearLayout bar, String text, String description, Runnable task, int weight) {
        Button button = new Button(this, null, android.R.attr.borderlessButtonStyle);
        button.setText(text);
        button.setContentDescription(description);
        button.setTextColor(0xff61f1c7);
        button.setTextSize(weight > 1 ? 14 : 20);
        button.setAllCaps(false);
        button.setPadding(0, 0, 0, 0);
        button.setMinWidth(0);
        button.setMinimumWidth(0);
        button.setOnClickListener(v -> task.run());
        bar.addView(button, new LinearLayout.LayoutParams(0, dp(48), weight));
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        String locale = getIntent().getStringExtra("locale");
        language = "zh-HK".equals(locale) ? 1 : "ja".equals(locale) ? 2
                : "es".equals(locale) ? 3 : "de".equals(locale) ? 4 : 0;
        URI initial = ReaderPolicy.parse(getIntent().getStringExtra("url"));
        if (initial == null) {
            Toast.makeText(this, unavailable(), Toast.LENGTH_SHORT).show();
            finish();
            return;
        }
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xff09111f);
        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        action(bar, "←", t("Back","返回","戻る","Atrás","Zurück"), this::back, 1);
        action(bar, "↻", t("Reload","重新載入","再読み込み","Recargar","Neu laden"),
                () -> open(current), 1);
        String external = t("Open externally","外部開啟","外部で開く","Abrir fuera","Extern öffnen");
        action(bar, external + " ↗", external, this::outside, 3);
        action(bar, "×", t("Close","關閉","閉じる","Cerrar","Schließen"), this::finish, 1);
        root.addView(bar, MATCH, WRAP);
        domain = label("", 16, 0xfff6faff);
        domain.setTypeface(Typeface.DEFAULT_BOLD);
        domain.setSingleLine();
        domain.setTextDirection(View.TEXT_DIRECTION_LTR);
        domain.setEllipsize(TextUtils.TruncateAt.START);
        root.addView(domain, MATCH, WRAP);
        root.addView(label(t("Read only · No sign-in or trading", "只供閱讀 · 無法登入或交易",
                "閲覧専用 · ログインや取引はできません", "Solo lectura · Sin acceso ni operaciones",
                "Nur Lesen · Keine Anmeldung oder Trades"), 13, 0xffb8c8dd), MATCH, WRAP);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setIndeterminate(true);
        root.addView(progress, MATCH, dp(4));
        message = label(unavailable(), 16, 0xffe1ebfb);
        root.addView(message, MATCH, WRAP);
        if (Build.VERSION.SDK_INT >= 28) {
            if (!configured) {
                WebView.setDataDirectorySuffix("oddsbeam_reader");
                configured = true;
            }
            reader = new WebView(this);
            configureReader();
            root.addView(reader, new LinearLayout.LayoutParams(MATCH, 0, 1));
        } else {
            // Android 8 cannot isolate a second WebView profile. Use plain text.
            ScrollView scroll = new ScrollView(this);
            plain = label("", 17, 0xffe1ebfb);
            plain.setLineSpacing(dp(5), 1);
            scroll.addView(plain, MATCH, WRAP);
            root.addView(scroll, new LinearLayout.LayoutParams(MATCH, 0, 1));
        }
        setContentView(root);
        open(initial);
    }

    private String unavailable() {
        return t("This page could not be read. Reload it or open it externally.",
                "呢頁未能顯示。請重新載入，或用外部瀏覽器開啟。",
                "ページを表示できません。再読み込みするか、外部ブラウザで開いてください。",
                "No se pudo leer esta página. Recárgala o ábrela en el navegador externo.",
                "Seite nicht lesbar. Neu laden oder im externen Browser öffnen.");
    }

    @SuppressWarnings("deprecation")
    private void configureReader() {
        reader.setBackgroundColor(0xff101c2d);
        WebSettings settings = reader.getSettings();
        settings.setJavaScriptEnabled(false);
        settings.setDomStorageEnabled(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setLoadsImagesAutomatically(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setGeolocationEnabled(false);
        settings.setSupportMultipleWindows(false);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptCookie(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(reader, false);
        reader.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        reader.setDownloadListener((a, b, c, d, e) -> {});
        reader.setOnLongClickListener(v -> true);
        reader.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.hasGesture() && request.isForMainFrame() && "GET".equals(request.getMethod())) {
                    URI next = ReaderPolicy.follow(document, request.getUrl().toString());
                    if (next != null) {
                        if (history.size() == 24) history.removeFirst();
                        history.addLast(current);
                        open(next);
                    }
                }
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // loadData() supplies the sole top-level document as a data URI.
                if (request.isForMainFrame() && "data".equals(request.getUrl().getScheme())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail ignored) {
                ((ViewGroup) view.getParent()).removeView(view);
                view.destroy();
                reader = null;
                finish();
                return true;
            }
        });
    }

    private void open(URI target) {
        current = target;
        document = ReaderPolicy.document(current);
        domain.setText(document.getHost());
        if (task != null) task.cancel(true);
        int turn = ++generation;
        progress.setVisibility(View.VISIBLE);
        message.setVisibility(View.GONE);
        if (reader != null) reader.setVisibility(View.INVISIBLE);
        if (plain != null) plain.setText("");
        task = network.submit(() -> {
            try {
                ReaderPolicy.Page page = ReaderPolicy.fetch(target);
                String html = render(page);
                String fallback = Build.VERSION.SDK_INT < 28
                        ? Html.fromHtml(html, Html.FROM_HTML_MODE_COMPACT).toString() : "";
                runOnUiThread(() -> {
                    if (turn != generation || isDestroyed() || isFinishing()) return;
                    document = page.origin;
                    domain.setText(document.getHost());
                    progress.setVisibility(View.INVISIBLE);
                    if (reader == null) {
                        plain.setText(fallback);
                        ((ScrollView) plain.getParent()).scrollTo(0, 0);
                    } else {
                        String doc = "<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\">"
                                + "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">"
                                + "<style>body{background:#101c2d;color:#e3eaf6;font:17px/1.65 sans-serif;margin:0 auto;padding:18px;max-width:42em;overflow-wrap:anywhere}"
                                + "h1,h2,h3,h4{line-height:1.3;color:#f7fbff}h1{font-size:1.48em;margin-top:0}h2{font-size:1.22em}a{color:#64ead0}"
                                + "p{white-space:pre-line}blockquote{margin:1em 0;padding:0 1em;border-left:3px solid #64ead0}</style>"
                                + "<body dir=auto>" + html;
                        reader.loadData(Base64.encodeToString(doc.getBytes(StandardCharsets.UTF_8),
                                Base64.NO_WRAP), "text/html", "base64");
                        reader.setVisibility(View.VISIBLE);
                    }
                });
            } catch (Exception ignored) {
                runOnUiThread(() -> {
                    if (turn != generation || isDestroyed() || isFinishing()) return;
                    progress.setVisibility(View.INVISIBLE);
                    message.setVisibility(View.VISIBLE);
                });
            }
        });
    }

    private static String text(JSONObject object, String key) {
        return object.isNull(key) ? "" : ReaderPolicy.escape(object.optString(key));
    }

    private static JSONArray values(JSONObject object, String key) {
        Object raw = object.opt(key);
        if (raw instanceof JSONArray) return (JSONArray) raw;
        if (raw instanceof String) {
            try { return new JSONArray((String) raw); }
            catch (org.json.JSONException ignored) { /* An unavailable quote can be omitted. */ }
        }
        return new JSONArray();
    }

    private String render(ReaderPolicy.Page page) throws Exception {
        if (ReaderPolicy.event(page.origin)) {
            JSONObject event = new JSONObject(page.body);
            JSONArray markets = event.getJSONArray("markets");
            StringBuilder html = new StringBuilder("<h1>").append(text(event,"title")).append("</h1><p>")
                    .append(text(event,"updatedAt")).append("</p><p>")
                    .append(text(event,"description")).append("</p>");
            for (int i = 0; i < markets.length() && i < 100 && html.length() < 150000; i++) {
                JSONObject market = markets.getJSONObject(i);
                html.append("<h2>").append(text(market,"question")).append("</h2>");
                if (market.optBoolean("closed")) {
                    html.append("<p>").append(t("Closed", "已關閉", "終了", "Cerrado", "Geschlossen")).append("</p>");
                } else {
                    JSONArray names = values(market, "outcomes");
                    JSONArray prices = values(market, "outcomePrices");
                    for (int j = 0; j < names.length() && j < 32; j++) {
                        double price = prices.optDouble(j, Double.NaN);
                        html.append("<p>").append(ReaderPolicy.escape(names.getString(j)));
                        if (price >= 0 && price <= 1) html.append(String.format(Locale.ROOT, " · %.1f¢", price * 100));
                        html.append("</p>");
                    }
                }
                if (i == 0 && text(event,"description").isEmpty()) {
                    html.append("<p>").append(text(market,"description")).append("</p>");
                }
            }
            return html.toString();
        }
        if (ReaderPolicy.weather(page.origin)) {
            JSONObject data = new JSONObject(page.body);
            StringBuilder html = new StringBuilder("<h1>").append(t("Hong Kong forecast", "香港天氣預報",
                    "香港の天気予報", "Previsión de Hong Kong", "Wettervorhersage Hongkong"))
                    .append("</h1><p>Hong Kong Observatory © HKSAR Government · DATA.GOV.HK<br>")
                    .append(text(data, "updateTime")).append("</p><p>").append(text(data, "generalSituation")).append("</p>");
            JSONArray days = data.getJSONArray("weatherForecast");
            for (int i = 0; i < days.length() && i < 9; i++) {
                JSONObject day = days.getJSONObject(i);
                html.append("<h2>").append(java.time.LocalDate.parse(day.getString("forecastDate"),
                        java.time.format.DateTimeFormatter.BASIC_ISO_DATE)).append(" · ")
                        .append(day.getJSONObject("forecastMintemp").getInt("value")).append("–")
                        .append(day.getJSONObject("forecastMaxtemp").getInt("value")).append("°C</h2><p>")
                        .append(text(day,"forecastWeather")).append("</p>");
            }
            return html.toString();
        }
        String credit = ReaderPolicy.wikiNotice(page.origin, t(
                "Wikipedia contributors · Reformatted extract",
                "維基百科貢獻者 · 已節錄及重新排版",
                "ウィキペディアの執筆者 · 抜粋して再整形",
                "Colaboradores de Wikipedia · Extracto con formato adaptado",
                "Wikipedia-Autoren · Neu formatierter Auszug"));
        return credit + ReaderPolicy.article(page.body, page.origin);
    }

    private void outside() {
        if (current == null) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(current.toASCIIString()))
                    .addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (SecurityException | ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_handler, Toast.LENGTH_SHORT).show();
        }
    }

    private void back() {
        if (history.isEmpty()) finish();
        else open(history.removeLast());
    }

    @Override @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }

    @Override protected void onDestroy() {
        generation++;
        network.shutdownNow();
        if (reader != null) {
            ((ViewGroup) reader.getParent()).removeView(reader);
            reader.destroy();
            reader = null;
        }
        super.onDestroy();
    }
}
