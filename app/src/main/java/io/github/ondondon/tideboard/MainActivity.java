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
    private AiController ai;
    private DeviceAI device;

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
        ai = new AiController(this, web);
        device = new DeviceAI(web);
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
        public void aiConfigure(String kind, String endpoint, String model, String locale) {
            ai.configure(kind, endpoint, model, locale);
        }

        @JavascriptInterface
        public void aiAccount(String provider) {
            String url = Routes.account(provider);
            if (url != null) {
                launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        .addCategory(Intent.CATEGORY_BROWSABLE));
            }
        }

        @JavascriptInterface
        public void aiCancelLogin() {
            ai.cancelLogin();
        }

        @JavascriptInterface
        public void aiRouterModel(String model) {
            ai.changeRouterModel(model);
        }

        @JavascriptInterface
        public String aiStatus() {
            return ai.status();
        }

        @JavascriptInterface
        public void aiClear() {
            ai.clear();
        }

        @JavascriptInterface
        public void aiRun(String id, String eventUrl, String prompt) {
            ai.run(id, eventUrl, prompt);
        }

        @JavascriptInterface
        public String modelStatus(boolean large) { return device.status(large); }

        @JavascriptInterface
        public void modelManage(String action, boolean large) { device.manage(action, large); }

        @JavascriptInterface
        public void stopLocal() { device.stop(); }

        @JavascriptInterface
        public void runLocal(String id, String eventUrl, String prompt, boolean large) {
            device.run(id, eventUrl, prompt, large);
        }

        @JavascriptInterface
        public void searchSources(String id, String query, String locale) {
            device.search(id, query, locale);
        }

        @JavascriptInterface
        public void openSource(String url) {
            if (device.mayOpen(url)) {
                launch(new Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        .addCategory(Intent.CATEGORY_BROWSABLE));
            }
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
        device.close();
        ai.close();
        web.removeJavascriptInterface("Native");
        setContentView(new android.view.View(this));
        web.destroy();
        super.onDestroy();
    }
}
