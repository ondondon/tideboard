package android.content;

import java.util.HashMap;
import java.util.Map;

/** In-memory values with immediate edits. No persistence or commit failures. */
public final class SharedPreferences {
    public final Map<String, Object> values = new HashMap<>();

    public String getString(String key, String fallback) { return (String) values.getOrDefault(key, fallback); }
    public int getInt(String key, int fallback) { return (Integer) values.getOrDefault(key, fallback); }
    public SharedPreferences edit() { return this; }
    public SharedPreferences putInt(String key, int value) { values.put(key, value); return this; }
    public SharedPreferences clear() { values.clear(); return this; }
    public boolean commit() { return true; }
}
