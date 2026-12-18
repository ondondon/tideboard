package io.github.ondondon.tideboard;

import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** PocketPal analysis on the same phone and optional public source search. */
final class DeviceAI {
    private static final AtomicBoolean searching = new AtomicBoolean();
    private final WebView web;
    private final Activity activity;
    private final Context context;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicReference<PocketPalClient> running = new AtomicReference<>();
    private volatile Set<String> links = new HashSet<>();
    private volatile String model = "";
    private volatile int connectedPort;
    private volatile boolean closed;

    DeviceAI(Activity activity, WebView web) {
        this.web = web;
        this.activity = activity;
        context = activity.getApplicationContext();
    }

    // Preserve v0.4 downloads on upgrade. Removal is explicit, limited to the four old paths.
    private boolean legacy(boolean remove) {
        boolean present = false;
        for (String digest : new String[]{
                "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db",
                "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"}) {
            for (String suffix : new String[]{".gguf",".partial"}) {
                File f = new File(context.getNoBackupFilesDir(),digest+suffix);
                if (f.isFile() && (!remove || !f.delete())) present = true;
            }
        }
        return present;
    }

    boolean removeOld() { return !legacy(true); }

    String status() {
        try {
            PocketPairing cfg = PocketPairing.read(context);
            return new JSONObject().put("model",model).put("legacy",legacy(false))
                    .put("installed",context.getPackageManager().getLaunchIntentForPackage("com.pocketpalai") != null)
                    .put("port",cfg.port)
                    .put("locked",cfg.locked()).toString();
        } catch (Exception e) {
            return "{\"pairingError\":true}";
        }
    }

    void configure(int port, String action) {
        main.post(() -> {
            if (closed || activity.isFinishing() || activity.isDestroyed()) return;
            if (port < 1024 || port > 65535 || running.get() != null) {
                changed("invalid");
                return;
            }
            if ("clear".equals(action)) {
                model = "";
                try {
                    PocketPairing.clear(context);
                    changed("cleared");
                } catch (Exception e) { changed("error"); }
            } else if ("probe".equals(action)) {
                model = "";
                probe(port);
            } else changed("invalid");
        });
    }

    private void changed(String status) {
        dispatch("window.tidePocket(" + quote(status) + ")");
    }

    private void probe(int port) {
        PocketPalClient client = new PocketPalClient();
        if (!running.compareAndSet(null, client)) {
            changed("busy");
            return;
        }
        new Thread(() -> {
            String status = "error";
            try {
                PocketPairing cfg = PocketPairing.read(context);
                String id = client.probe(port, cfg.tokenFor(port));
                if (closed) return;
                cfg.rememberPort(context, port);
                connectedPort = port;
                model = id;
                status = "ready";
            } catch (PocketPalClient.Failure e) {
                status = e.status;
            } catch (Exception ignored) {
                // No token or response logging.
            } finally {
                running.compareAndSet(client, null);
                changed(status);
            }
        }, "PocketPalProbe").start();
    }

    void run(String id, String url, String prompt, String expected) {
        if (closed || id == null || !id.matches("[0-9a-f]{24}")) return;
        if (!Routes.eventLink(url) || model.isEmpty() || !model.equals(expected)) {
            result(id,"changed","");
            return;
        }
        PocketPalClient client = new PocketPalClient();
        if (!running.compareAndSet(null,client)) {
            result(id,"busy","");
            return;
        }
        new Thread(() -> {
            String status = "error", output = "";
            try {
                PocketPairing cfg = PocketPairing.read(context);
                int port = connectedPort;
                if (cfg.port != port) throw new PocketPalClient.Failure("changed");
                output = client.analyze(port, cfg.tokenFor(port), expected, prompt);
                status = client.incomplete() ? "partial" : "ok";
            } catch (PocketPalClient.Failure e) {
                status = e.status;
                if ("network".equals(status) || "noModel".equals(status) || "changed".equals(status)
                        || "auth".equals(status)) model = "";
            } catch (Exception ignored) {
                // Keep pairing data out of logs.
            } finally {
                running.compareAndSet(client,null);
                result(id,status,output);
            }
        }, "PocketPalAnalysis").start();
    }

    void stop() {
        PocketPalClient client = running.get();
        if (client != null) new Thread(client::cancel, "StopPocketPal").start();
    }

    private static String quote(String text) {
        return JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
    }

    private void dispatch(String js) {
        main.post(() -> {
            if (!closed) web.evaluateJavascript(js, null);
        });
    }

    private void result(String id, String status, String message) {
        dispatch("window.tideAIResult(" + quote(id) + "," + quote(status) + "," + quote(message) + ")");
    }

    void search(String id, String query, String lang) {
        if (closed || id == null || !id.matches("[0-9a-f]{24}")) return;
        if (!searching.compareAndSet(false, true)) {
            dispatch("window.tideEvidence(" + quote(id) + ",null)");
            return;
        }
        links = new HashSet<>();
        new Thread(() -> {
            String data = "null";
            try {
                JSONArray rows = new JSONArray(EvidenceSearch.search(query, lang));
                Set<String> found = new HashSet<>();
                for (int i = 0; i < rows.length(); i++) {
                    String url = rows.getJSONObject(i).getString("url");
                    if (EvidenceSearch.isSourceLink(url)) found.add(url);
                }
                links = found;
                data = quote(rows.toString());
            } catch (Exception ignored) {
                // A failed search is not evidence.
            } finally {
                searching.set(false);
            }
            dispatch("window.tideEvidence(" + quote(id) + "," + data + ")");
        }, "PublicSources").start();
    }

    boolean mayOpen(String url) {
        return !closed && links.contains(url) && EvidenceSearch.isSourceLink(url);
    }

    void close() {
        stop();
        closed = true;
        main.removeCallbacksAndMessages(null);
    }
}
