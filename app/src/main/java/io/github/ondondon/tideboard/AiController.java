package io.github.ondondon.tideboard;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import org.json.JSONObject;

import java.util.concurrent.atomic.AtomicReference;

/** Native UI and request lifecycle. Only bootstrap metadata and validated output reach JavaScript. */
final class AiController {
    private static final AtomicReference<Analysis> ACTIVE = new AtomicReference<>();
    private static long generation; // Guarded by AiVault.class. Clearing revokes pending saves.
    private static boolean writing; // Also guarded by AiVault.class, shared across activities.
    private final Activity activity;
    private final Context context;
    private final WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final OpenRouterLogin login = new OpenRouterLogin();
    private AlertDialog dialog;
    private volatile boolean closed;

    AiController(Activity activity, WebView web) {
        this.activity = activity;
        context = activity.getApplicationContext();
        this.web = web;
    }

    private void callback(String js) {
        ui.post(() -> {
            if (!closed && !activity.isFinishing() && !activity.isDestroyed()) {
                web.evaluateJavascript(js, null);
            }
        });
    }

    private void configChanged(String status) {
        callback("window.tideConfigChanged(" + JSONObject.quote(status) + ")");
    }

    void configure(String kind, String endpoint, String model, String locale) {
        ui.post(() -> {
            if (closed || activity.isFinishing() || activity.isDestroyed()) return;
            if (dialog != null || login.active() || ACTIVE.get() != null) {
                configChanged("error");
                return;
            }
            try {
                AiProvider provider = new AiProvider(kind, endpoint, model);
                final long version;
                synchronized (AiVault.class) {
                    if (writing) {
                        configChanged("error");
                        return;
                    }
                    version = generation;
                }
                if ("openrouter".equals(provider.kind)) {
                    login.begin(activity, locale, token -> {
                        if (closed) return;
                        if (token == null) {
                            configChanged("cancelled");
                        } else if (token.isEmpty()) {
                            configChanged("error");
                        } else {
                            queueSave(provider, token, version, false);
                        }
                    });
                    return;
                }
                dialog = AiDialog.create(activity, provider, locale, token -> {
                    dialog = null;
                    if (token == null) {
                        configChanged("cancelled");
                        return;
                    }
                    queueSave(provider, token, version, false);
                });
                dialog.show();
            } catch (RuntimeException e) {
                dialog = null;
                configChanged("error");
            }
        });
    }

    void changeRouterModel(String model) {
        final long version;
        synchronized (AiVault.class) {
            version = generation;
        }
        ui.post(() -> {
            if (closed || activity.isFinishing() || activity.isDestroyed()) return;
            if (dialog != null || login.active()) {
                configChanged("error");
                return;
            }
            try {
                AiProvider router = new AiProvider("openrouter", AiProvider.OPENROUTER, model);
                queueSave(router, null, version, true);
            } catch (IllegalArgumentException e) {
                configChanged("error");
            }
        });
    }

    private void queueSave(AiProvider provider, String token, long version, boolean routerModelOnly) {
        synchronized (AiVault.class) {
            if (writing || ACTIVE.get() != null || version != generation) {
                configChanged(!routerModelOnly && version != generation ? "cancelled" : "error");
                return;
            }
            writing = true;
        }
        new Thread(() -> save(provider, token, version, routerModelOnly), "SaveAI").start();
    }

    private void save(AiProvider provider, String token, long version, boolean routerModelOnly) {
        synchronized (AiVault.class) {
            try {
                if (version != generation) {
                    configChanged(routerModelOnly ? "error" : "cancelled");
                    return;
                }
                if (routerModelOnly) {
                    AiVault.Profile profile = AiVault.read(context);
                    if (profile == null || !"openrouter".equals(profile.provider.kind)
                            || !AiProvider.OPENROUTER.equals(profile.provider.endpoint)
                            || !"openrouter".equals(provider.kind)
                            || !AiProvider.OPENROUTER.equals(provider.endpoint)) {
                        configChanged("error");
                        return;
                    }
                    token = profile.token;
                }
                AiVault.save(context, provider, token);
                generation++;
                configChanged("saved");
            } catch (Exception e) {
                configChanged("error");
            } finally {
                writing = false;
            }
        }
    }

    String status() {
        try {
            AiVault.Profile profile = AiVault.read(context);
            return profile == null ? "{}" : profile.provider.metadata().toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    void cancelLogin() {
        ui.post(() -> {
            if (login.active()) {
                login.close();
                configChanged("cancelled");
            }
        });
    }

    void clear() {
        Analysis current = ACTIVE.get();
        if (current != null) current.cancel("invalid");
        synchronized (AiVault.class) {
            generation++;
            try {
                AiVault.clear(context);
            } catch (Exception e) {
                configChanged("error");
            }
        }
        ui.post(() -> {
            login.close();
            if (dialog != null) dialog.cancel();
        });
    }

    private void result(String id, AiTransport.Result response) {
        String text = JSONObject.quote(response.text)
                .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
        callback("window.tideAIResult(" + JSONObject.quote(id) + ","
                + JSONObject.quote(response.status) + "," + text + ")");
    }

    void run(String id, String eventUrl, String prompt) {
        if (closed) return;
        if (id == null || !id.matches("[0-9a-f]{24}")) {
            result("", new AiTransport.Result("invalid"));
            return;
        }
        if (!AiProvider.validPrompt(eventUrl, prompt)) {
            result(id, new AiTransport.Result("invalid"));
            return;
        }
        Analysis job = new Analysis(id);
        synchronized (AiVault.class) {
            if (writing || !ACTIVE.compareAndSet(null, job)) {
                result(id, new AiTransport.Result("busy"));
                return;
            }
        }
        ui.postDelayed(job.deadline, AiTransport.TIMEOUT_MS);
        new Thread(() -> job.execute(prompt), "AnalyzeAI").start();
    }

    void close() {
        closed = true;
        login.close();
        if (dialog != null) dialog.dismiss();
        Analysis job = ACTIVE.get();
        if (job != null && job.owner == this) job.cancel("invalid");
    }

    private final class Analysis {
        final AiController owner = AiController.this;
        final String id;
        final AiTransport transport = new AiTransport();
        final Runnable deadline = () -> cancel("timeout");

        Analysis(String id) {
            this.id = id;
        }

        void execute(String prompt) {
            AiTransport.Result response;
            try {
                AiVault.Profile profile = AiVault.read(context);
                if (ACTIVE.get() != this) return;
                response = profile == null ? new AiTransport.Result("invalid")
                        : transport.post(profile.provider, profile.token, prompt);
            } catch (Exception e) {
                response = new AiTransport.Result("error");
            }
            if (ACTIVE.compareAndSet(this, null)) {
                ui.removeCallbacks(deadline);
                result(id, response);
            }
        }

        void cancel(String status) {
            if (!ACTIVE.compareAndSet(this, null)) return;
            ui.removeCallbacks(deadline);
            result(id, new AiTransport.Result(status));
            new Thread(transport::cancel, "CancelAI").start();
        }
    }
}
