package io.github.ondondon.tideboard;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.io.OutputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BooleanSupplier;
import java.util.function.IntConsumer;

import javax.net.ssl.HttpsURLConnection;

/** One opt-in Qwen model in the app's private no-backup directory. */
final class ModelStore {
    static final long SIZE = 491_400_032L;
    static final String SHA256 = "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db";
    static final String SOURCE = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/"
            + "9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf";
    static final long LARGE_SIZE = 1_117_320_736L;
    static final String LARGE_SHA256 = "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e";
    static final String LARGE_SOURCE = "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/"
            + "91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf";
    private static final long RESERVE = 64L * 1024 * 1024;
    private static final long MAX_NANOS = 45L * 60 * 1_000_000_000;
    // During activity recreation an old worker may still be unwinding after cancellation.
    private static final AtomicBoolean WRITING = new AtomicBoolean();
    private final File directory;
    private final File target;
    private final File partial;
    private final String source;
    private final String sha256;
    private final long size;

    ModelStore(File directory) {
        this(directory, false);
    }

    ModelStore(File directory, boolean large) {
        this.directory = directory;
        source = large ? LARGE_SOURCE : SOURCE;
        sha256 = large ? LARGE_SHA256 : SHA256;
        size = large ? LARGE_SIZE : SIZE;
        target = new File(directory, sha256 + ".gguf");
        partial = new File(directory, sha256 + ".partial");
    }

    long size() {
        return size;
    }

    /** Fast presence check. Only a verified transfer is published under this name. */
    boolean ready() {
        return Files.isRegularFile(target.toPath(), LinkOption.NOFOLLOW_LINKS) && target.length() == size;
    }

    File file() {
        return target;
    }

    /** Preflight on the inference worker. Never hash a model on the UI thread. */
    File verifiedFile() throws Exception {
        if (!ready()) throw new IOException("Model unavailable");
        try (InputStream in = new FileInputStream(target)) {
            transfer(in, null, size, sha256, value -> {}, () -> false);
        }
        return target;
    }

    boolean remove() {
        if (!WRITING.compareAndSet(false, true)) return false;
        try {
            Files.deleteIfExists(target.toPath());
            Files.deleteIfExists(partial.toPath());
            return true;
        } catch (IOException | SecurityException failed) {
            return false;
        } finally {
            WRITING.set(false);
        }
    }

    /** Call on a background worker after the user requests the download. */
    void download(IntConsumer percent, BooleanSupplier cancelled) throws Exception {
        if (!WRITING.compareAndSet(false, true)) throw new IOException("Model store busy");
        long started = System.nanoTime();
        BooleanSupplier stop = () -> cancelled.getAsBoolean() || System.nanoTime() - started >= MAX_NANOS;
        try {
            Files.createDirectories(directory.toPath());
            Files.deleteIfExists(partial.toPath());
            check(stop);
            if (!ready()) {
                if (directory.getUsableSpace() < size + RESERVE) throw new IOException("Insufficient space");
                percent.accept(0);
                fetch(percent, stop);
                check(stop);
                Files.move(partial.toPath(), target.toPath(),
                        StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            }
            percent.accept(100);
        } finally {
            try {
                Files.deleteIfExists(partial.toPath());
            } finally {
                WRITING.set(false);
            }
        }
    }

    // Hugging Face model download endpoints. Never follow arbitrary redirects or pass credentials.
    static boolean allowed(URI uri) {
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getRawUserInfo() != null
                || uri.getRawFragment() != null || (uri.getPort() != -1 && uri.getPort() != 443)) return false;
        switch (uri.getHost()) {
            case "huggingface.co":
            case "us.aws.cdn.hf.co":
            case "us.gcp.cdn.hf.co":
            case "cdn-lfs-us-1.hf.co":
            case "cdn-lfs-eu-1.hf.co":
            case "cas-bridge.xethub.hf.co":
            case "cas-bridge.xethub-eu.hf.co":
                return true;
            default:
                return false;
        }
    }

    private void fetch(IntConsumer percent, BooleanSupplier stop) throws Exception {
        URI uri = URI.create(source);
        for (int hops = 0; hops <= 4; hops++) {
            check(stop);
            if (!allowed(uri)) throw new IOException("Unexpected model host");
            HttpsURLConnection http = (HttpsURLConnection) uri.toURL().openConnection();
            try {
                http.setInstanceFollowRedirects(false);
                http.setUseCaches(false);
                http.setConnectTimeout(15_000);
                http.setReadTimeout(20_000);
                http.setRequestProperty("Accept-Encoding", "identity");
                int status = http.getResponseCode();
                if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                    String location = http.getHeaderField("Location");
                    if (location == null || location.isEmpty()) throw new IOException("Missing destination");
                    uri = uri.resolve(location);
                    continue;
                }
                if (status != 200) throw new IOException("Model unavailable");
                long length = http.getContentLengthLong();
                if (length != -1 && length != size) throw new IOException("Unexpected model size");
                check(stop);
                try (InputStream in = http.getInputStream(); FileOutputStream out = new FileOutputStream(partial)) {
                    transfer(in, out, size, sha256, percent, stop);
                    out.getFD().sync();
                }
                return;
            } finally {
                http.disconnect();
            }
        }
        throw new IOException("Too many redirects");
    }

    private static void check(BooleanSupplier cancelled) throws InterruptedIOException {
        if (cancelled.getAsBoolean() || Thread.currentThread().isInterrupted()) {
            throw new InterruptedIOException("Model transfer stopped");
        }
    }

    /** Stream and verify without loading the model into the Java heap. 100% is reserved for publication. */
    static void transfer(InputStream in, OutputStream out, long expected, String sha,
                         IntConsumer percent, BooleanSupplier cancelled) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[128 * 1024];
        long bytes = 0;
        int last = 0;
        while (true) {
            check(cancelled);
            int n = in.read(buffer);
            if (n == -1) break;
            bytes += n;
            if (bytes > expected) throw new IOException("Oversized model");
            if (out != null) out.write(buffer, 0, n);
            digest.update(buffer, 0, n);
            int value = (int) Math.min(99, 100 * bytes / expected);
            if (value > last) {
                last = value;
                percent.accept(value);
            }
        }
        check(cancelled);
        if (bytes != expected) throw new IOException("Truncated model");
        byte[] hash = digest.digest();
        for (int i = 0; i < hash.length; i++) {
            if ((hash[i] & 255) != Integer.parseInt(sha.substring(i * 2, i * 2 + 2), 16)) {
                throw new IOException("Model checksum mismatch");
            }
        }
    }
}
