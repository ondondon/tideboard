package android.content;

/** Host test only. Reject access to anything except the PocketPal preferences. */
public final class Context {
    public static final int MODE_PRIVATE = 0;
    public final SharedPreferences prefs = new SharedPreferences();

    public SharedPreferences getSharedPreferences(String name, int mode) {
        if (!"oddsbeam.pocketpal.v1".equals(name) || mode != MODE_PRIVATE)
            throw new AssertionError("Unexpected preferences");
        return prefs;
    }
}
