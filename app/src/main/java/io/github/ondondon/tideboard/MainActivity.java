package io.github.ondondon.tideboard;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private WebView web;

    @Override
    @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.navy));
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        CookieManager.getInstance().setAcceptCookie(false);

        web.setWebViewClient(new LocalContent(getAssets()));
        web.addJavascriptInterface(new Links(), "Native");
        setContentView(web);
        web.loadUrl(LocalContent.HOME);
    }

    private final class Links {
        @JavascriptInterface
        public void open(String url) {
            if (Routes.eventLink(url)) {
                launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        .addCategory(Intent.CATEGORY_BROWSABLE));
            }
        }

        @JavascriptInterface
        public void share(String url) {
            if (Routes.eventLink(url)) shareText(url);
        }

        @JavascriptInterface
        public void analyze(String eventUrl, String text) {
            if (!Routes.eventLink(eventUrl) || text == null || text.isEmpty()
                    || text.length() > 12000 || !text.contains(eventUrl)) return;
            shareText(text);
        }

        private void shareText(String text) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
                    .putExtra(Intent.EXTRA_TEXT, text);
            launch(Intent.createChooser(send, null));
        }

        private void launch(Intent intent) {
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException | SecurityException e) {
                    Toast.makeText(MainActivity.this, R.string.no_handler, Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("typeof window.tideBack === 'function' && window.tideBack()",
                handled -> {
                    if (!"true".equals(handled) && !isDestroyed()) super.onBackPressed();
                });
    }

    @Override
    protected void onDestroy() {
        web.removeJavascriptInterface("Native");
        setContentView(new android.view.View(this));
        web.destroy();
        super.onDestroy();
    }
}
