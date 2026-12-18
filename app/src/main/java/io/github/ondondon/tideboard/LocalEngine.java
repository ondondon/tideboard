package io.github.ondondon.tideboard;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Local inference only. Call from a worker after validating the private model's digest. */
final class LocalEngine {
    private LocalEngine() {}

    private static final boolean LOADED = load();

    private static boolean load() {
        try {
            System.loadLibrary("oddsbeam");
            return true;
        } catch (LinkageError | SecurityException unavailable) {
            return false;
        }
    }

    static boolean available() { return LOADED; }

    static void cancel() {
        if (LOADED) stop();
    }

    // Only one memory-mapped model and KV cache may exist in this process at a time.
    static synchronized String generate(String modelAbsolutePath, String prompt) throws IOException {
        if (!LOADED || Thread.currentThread().isInterrupted() ||
                modelAbsolutePath == null || !modelAbsolutePath.startsWith("/") ||
                modelAbsolutePath.indexOf('\0') >= 0 || modelAbsolutePath.length() > 1024 ||
                prompt == null || prompt.length() > 16000 || prompt.trim().isEmpty()) {
            throw new IOException("Local model unavailable or invalid input");
        }
        // Pass ordinary UTF-8 bytes across JNI, including supplementary code points.
        byte[] output = infer(modelAbsolutePath.getBytes(StandardCharsets.UTF_8),
                              prompt.getBytes(StandardCharsets.UTF_8));
        if (output == null || Thread.currentThread().isInterrupted())
            throw new IOException("Local analysis stopped or unavailable");
        String text = new String(output, StandardCharsets.UTF_8).trim();
        if (text.isEmpty()) throw new IOException("Empty response");
        return text;
    }

    private static native byte[] infer(byte[] modelPath, byte[] prompt);
    private static native void stop();
}
