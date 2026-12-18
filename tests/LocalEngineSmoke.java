package io.github.ondondon.tideboard;

import java.io.IOException;

/** Optional Linux JNI check using a separately downloaded and verified GGUF. */
public final class LocalEngineSmoke {
    public static void main(String[] args) throws Exception {
        if (!LocalEngine.available()) throw new AssertionError("Library unavailable");
        String path = args[0];
        rejected("relative.gguf", "Hello");
        rejected(path, " ");
        rejected(path, "x".repeat(16001));
        rejected(path + ".missing", "Hello");
        String output = LocalEngine.generate(path, "In English, briefly summarize why this quote "
            + "is uncertain. Question: Will it rain tomorrow? Price 34 cents. No weather report.");
        if (!output.matches("[A-E][0-5]")) throw new AssertionError("Bad output");
        System.out.println("Local classification: " + output);
        output = LocalEngine.generate(path, "請用繁體中文簡述資料不足嘅影響。市場問題：明天會落雨嗎？未有天氣預報。🌦");
        if (!output.matches("[A-E][0-5]")) throw new AssertionError("Bad output");
        System.out.println("Local classification: " + output);
        if (!output.matches("[A-E][0-5]")) throw new AssertionError("Bad output");
        System.out.println("JNI inference passed.");
    }

    private static void rejected(String path, String input) throws Exception {
        try {
            LocalEngine.generate(path, input);
            throw new AssertionError("Invalid inputs should be rejected");
        } catch (IOException expected) {
            // As expected.
        }
    }
}
