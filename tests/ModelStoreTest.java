package io.github.ondondon.tideboard;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/** JDK-only offline checks. Pass --online explicitly to also fetch both models (1.61 GB). */
public final class ModelStoreTest {
    private static int checks;
    private static final String ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    private interface Operation {
        void run() throws Exception;
    }

    private static void check(boolean value) {
        if (!value) throw new AssertionError("Check " + (checks + 1));
        checks++;
    }

    private static void reject(Operation operation) throws Exception {
        try {
            operation.run();
            throw new AssertionError("Expected an I/O failure");
        } catch (IOException expected) {
            checks++;
        }
    }

    private static ByteArrayInputStream data(String body) {
        return new ByteArrayInputStream(body.getBytes(java.nio.charset.StandardCharsets.US_ASCII));
    }

    public static void main(String[] args) throws Exception {
        check(ModelStore.allowed(URI.create(ModelStore.SOURCE)));
        check(ModelStore.allowed(URI.create(ModelStore.LARGE_SOURCE)));
        check(ModelStore.allowed(URI.create("https://us.aws.cdn.hf.co:443/xet/file?download=1")));
        check(ModelStore.allowed(URI.create("https://us.gcp.cdn.hf.co/file")));
        for (String uri : new String[]{"http://huggingface.co/a", "https://huggingface.co.evil.example/b",
                "https://evil.example@huggingface.co/a", "https://huggingface.co@evil.example/a",
                "https://huggingface.co:444/a", "https://unlisted.hf.co/a", "https://127.0.0.1/a",
                "https://huggingface.co/a#fragment", "file:///tmp/a", "//huggingface.co/a"}) {
            check(!ModelStore.allowed(URI.create(uri)));
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> events = new ArrayList<>();
        ModelStore.transfer(data("abc"), out, 3, ABC, events::add, () -> false);
        check(out.toString("US-ASCII").equals("abc") && events.equals(List.of(99)));
        for (String body : new String[]{"", "ab", "abd", "abcd"}) {
            reject(() -> ModelStore.transfer(data(body), null, 3, ABC, events::add, () -> false));
        }
        reject(() -> ModelStore.transfer(data("abc"), null, 3, ABC, events::add, () -> true));
        check(!events.contains(100));

        Path root = Files.createTempDirectory("oddsbeam-store-");
        ModelStore store = new ModelStore(root.toFile());
        ModelStore large = new ModelStore(root.toFile(), true);
        try {
            check(store.size() == 491_400_032L && large.size() == 1_117_320_736L);
            check(store.file().equals(new ModelStore(root.toFile(), false).file()));
            check(!store.file().equals(large.file()));
            check(!store.ready() && store.remove());
            reject(store::verifiedFile);
            Path partial = root.resolve(ModelStore.SHA256 + ".partial");
            Path largePartial = root.resolve(ModelStore.LARGE_SHA256 + ".partial");
            Files.writeString(partial, "aborted");
            Files.writeString(largePartial, "other aborted download");
            reject(() -> store.download(events::add, () -> true));
            check(!Files.exists(partial) && !store.ready());
            check(Files.exists(largePartial) && !large.ready());
            reject(() -> large.download(events::add, () -> {
                check(!store.remove());
                return true;
            }));
            check(!Files.exists(largePartial) && !large.ready());
            Files.writeString(store.file().toPath(), "truncated");
            Files.writeString(large.file().toPath(), "separate file");
            check(!store.ready() && store.remove() && !store.file().exists());
            check(large.file().exists() && !large.ready() && large.remove());
            System.out.println("Passed " + checks + " offline model checks.");

            if (args.length == 1 && args[0].equals("--online")) {
                for (ModelStore model : List.of(store, large)) {
                    events.clear();
                    model.download(progress -> {
                        check(!events.contains(progress));
                        check(progress == 100 ? model.ready() : !model.ready());
                        events.add(progress);
                    }, () -> false);
                    check(events.get(0) == 0 && events.get(events.size() - 1) == 100);
                    check(model.verifiedFile().length() == model.size());
                    check(!Files.exists(partial) && !Files.exists(largePartial));
                    try (RandomAccessFile damaged = new RandomAccessFile(model.file(), "rw")) {
                        // Corrupt one byte while keeping the same length as the original file.
                        int first = damaged.readUnsignedByte();
                        damaged.seek(0);
                        damaged.writeByte(first ^ 1);
                    }
                    reject(model::verifiedFile);
                    check(model.remove() && !model.ready());
                    System.out.println("Verified download, atomic publication, corruption detection and removal, "
                            + model.size() + " bytes.");
                }
            }
        } finally {
            store.remove();
            large.remove();
            Files.delete(root);
        }
    }
}
