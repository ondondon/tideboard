package io.github.ondondon.tideboard;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import java.util.function.Consumer;

/** Browser login with a short-lived, phone-local callback. The WebView never sees OAuth data. */
final class OpenRouterLogin {
    private volatile Attempt current;

    private static final class Attempt {
        volatile RouterSession session;
    }

    boolean active() { return current != null; }

    void begin(Activity activity, String locale, Consumer<String> done) {
        if (active()) throw new IllegalStateException();
        Attempt attempt = new Attempt();
        current = attempt;
        new Thread(() -> {
            String result = "";
            try (RouterSession session = new RouterSession()) {
                attempt.session = session;
                if (current != attempt) return;
                String url = session.authorizationUrl();
                activity.runOnUiThread(() -> {
                    if (current != attempt) return;
                    try {
                        activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))
                                .addCategory(Intent.CATEGORY_BROWSABLE));
                    } catch (RuntimeException ignored) {
                        session.close();
                    }
                });
                String code = session.receive(locale == null ? "en" : locale);
                if (current != attempt) return;
                result = code.isEmpty() ? null : session.exchange(code);
            } catch (Exception ignored) { /* Do not surface code, verifier, key or response. */ }
            final String value = result;
            activity.runOnUiThread(() -> {
                if (current != attempt) return;
                current = null;
                done.accept(value);
            });
        }, "TideboardLogin").start();
    }

    void close() {
        Attempt attempt = current;
        current = null;
        if (attempt != null && attempt.session != null) attempt.session.close();
    }
}
