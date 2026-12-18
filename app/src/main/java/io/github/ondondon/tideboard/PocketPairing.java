package io.github.ondondon.tideboard;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** New connections remember just the port. Existing encrypted PocketPal pairings are read-only. */
final class PocketPairing {
    private static final String NAME = "oddsbeam.pocketpal.v1";
    private static final String PORT = "port";
    private static final int DEFAULT_PORT = 8080;

    final int port;
    private final String token;

    private PocketPairing(int port, String token) throws IOException {
        if (port < 1024 || port > 65535 || token == null || !PocketPalClient.validKey(token))
            throw new IOException();
        this.port = port;
        this.token = token;
    }

    boolean locked() { return !token.isEmpty(); }

    String tokenFor(int requestedPort) throws PocketPalClient.Failure {
        if (locked() && requestedPort != port) throw new PocketPalClient.Failure("auth");
        return token;
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(NAME, Context.MODE_PRIVATE);
    }

    private static KeyStore keystore() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        return store;
    }

    static synchronized PocketPairing read(Context context) throws Exception {
        SharedPreferences p = prefs(context);
        String data = p.getString("data", null);
        String iv = p.getString("iv", null);
        if (data == null && iv == null) {
            // A lost preferences file can leave the old key behind. Only an installation
            // without either part of the pairing can start a keyless connection.
            if (keystore().containsAlias(NAME)) throw new IOException();
            return new PocketPairing(p.getInt(PORT, DEFAULT_PORT), "");
        }
        // An unreadable pairing must never silently become an unauthenticated connection.
        if (data == null || iv == null) throw new IOException();
        SecretKey key = (SecretKey) keystore().getKey(NAME, null);
        if (key == null) throw new IOException();
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        byte[] plain = cipher.doFinal(Base64.decode(data, Base64.NO_WRAP));
        try {
            JSONObject record = new JSONObject(new String(plain, StandardCharsets.UTF_8));
            int saved = record.getInt(PORT);
            String token = record.getString("token");
            return new PocketPairing(token.isEmpty() ? p.getInt(PORT, saved) : saved, token);
        } finally {
            Arrays.fill(plain, (byte) 0);
        }
    }

    void rememberPort(Context context, int requestedPort) throws IOException {
        if (requestedPort == port) return;
        if (locked() || requestedPort < 1024 || requestedPort > 65535
                || !prefs(context).edit().putInt(PORT, requestedPort).commit()) throw new IOException();
    }

    static synchronized void clear(Context context) throws Exception {
        keystore().deleteEntry(NAME);
        if (!prefs(context).edit().clear().commit()) throw new IOException();
    }
}
