package io.github.ondondon.tideboard;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

/** Device inference never has an API credential or a remote fallback. */
final class DeviceAI {
    private static final Object LOCK = new Object();
    private static volatile String state = "idle";
    private static volatile int progress;
    private static volatile boolean cancel;
    private static final AtomicBoolean searching = new AtomicBoolean();
    private final ModelStore small, big;
    private static Object owner;
    private final Object identity = new Object();
    private static volatile boolean interrupted;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile Set<String> links = new HashSet<>();
    private volatile boolean closed;

    DeviceAI(WebView web) {
        this.web = web;
        small = new ModelStore(web.getContext().getNoBackupFilesDir());
        big = new ModelStore(web.getContext().getNoBackupFilesDir(), true);
    }

    String status(boolean large) {
        ModelStore store = large ? big : small;
        synchronized (LOCK) {
            if (!LocalEngine.available()) return "unsupported";
            if (state.equals("downloading")) return "download:" + progress;
            if (state.equals("running")) return state;
            return store.ready() ? "ready" : state;
        }
    }

    void manage(String action, boolean large) {
        ModelStore store = large ? big : small;
        synchronized (LOCK) {
            if (closed || !LocalEngine.available()) return;
            if ("cancel".equals(action) && state.equals("downloading")) {
                cancel = true;
                return;
            }
            if (state.equals("running") || state.equals("downloading")) return;
            if ("delete".equals(action)) {
                state = store.remove() ? "idle" : "failed";
            } else if ("download".equals(action) && !store.ready()) {
                if (store.file().getParentFile().getUsableSpace() < store.size() + (64L << 20)) {
                    state = "storage";
                    return;
                }
                progress = 0;
                cancel = false;
                state = "downloading";
                // Rotation can recreate the Activity. Never hold it while transferring a model.
                startDownload(store);
            }
        }
    }

    private static void startDownload(ModelStore store) {
        new Thread(() -> {
            try {
                store.download(p -> progress = p, () -> cancel);
                state = "idle";
            } catch (Exception e) {
                state = cancel ? "idle" : "failed";
            }
        }, "ModelDownload").start();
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

    void run(String id, String url, String prompt, boolean large) {
        ModelStore store = large ? big : small;
        if (closed || id == null || !id.matches("[0-9a-f]{24}")) return;
        if (!Routes.eventLink(url) || prompt == null || prompt.isEmpty() || prompt.length() > 4000) {
            result(id, "invalid", "");
            return;
        }
        synchronized (LOCK) {
            if (!status(large).equals("ready")) {
                result(id, "busy", "");
                return;
            }
            ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
            ((ActivityManager) web.getContext().getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(info);
            if (info.lowMemory || info.availMem < ((large ? 1650L : 900L) << 20)) {
                result(id, "memory", "");
                return;
            }
            owner = identity;
            interrupted = false;
            state = "running";
        }
        new Thread(() -> {
            String output = "";
            try {
                String path = store.verifiedFile().getAbsolutePath();
                String text = interrupted ? "" : LocalEngine.generate(path, prompt);
                if (text != null && text.length() <= 8192) output = text.trim();
            } catch (Exception | LinkageError | OutOfMemoryError ignored) {
                // Do not log model text or send it elsewhere on failure.
            } finally {
                synchronized (LOCK) {
                    owner = null;
                    state = "idle";
                }
            }
            result(id, output.isEmpty() ? "localError" : "ok", output);
        }, "OnDeviceAI").start();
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

    void stop() {
        synchronized (LOCK) {
            if (owner != identity) return;
            interrupted = true;
            LocalEngine.cancel();
        }
    }

    void close() {
        stop();
        closed = true;
        main.removeCallbacksAndMessages(null);
    }
}
