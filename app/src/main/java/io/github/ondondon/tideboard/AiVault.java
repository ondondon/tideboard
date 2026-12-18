package io.github.ondondon.tideboard;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** The entire profile is authenticated together. A changed endpoint invalidates the record. */
final class AiVault {
    private static final String ALIAS = "tideboard.ai.profile.v1";
    private static final String POCKET = "oddsbeam.pocketpal.v1";
    private static final String KEYSTORE = "AndroidKeyStore";
    private static final String CIPHER = "AES/GCM/NoPadding";

    static final class Profile {
        final AiProvider provider;
        final String token;

        private Profile(AiProvider provider, String token) {
            this.provider = provider;
            this.token = token;
        }
    }

    private static SharedPreferences prefs(Context context, String alias) {
        return context.getSharedPreferences(alias, Context.MODE_PRIVATE);
    }

    private static KeyStore keystore() throws Exception {
        KeyStore store = KeyStore.getInstance(KEYSTORE);
        store.load(null);
        return store;
    }

    static synchronized void save(Context context, AiProvider provider, String token) throws Exception {
        if (!AiProvider.validToken(token)) throw new IllegalArgumentException();
        put(context, ALIAS, provider.metadata().put("token", token));
    }

    static synchronized void savePocket(Context context, int port, String key) throws Exception {
        if (port < 1024 || port > 65535 || (!key.isEmpty() && !AiProvider.validToken(key)))
            throw new IllegalArgumentException();
        put(context, POCKET, new JSONObject().put("port",port).put("token",key));
    }

    static synchronized JSONObject readPocket(Context context) throws Exception {
        return get(context, POCKET);
    }

    private static void put(Context context, String alias, JSONObject record) throws Exception {
        SecretKey key = (SecretKey) keystore().getKey(alias, null);
        if (key == null) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
            generator.init(new KeyGenParameterSpec.Builder(alias,
                    KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setKeySize(256)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build());
            key = generator.generateKey();
        }
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(Cipher.ENCRYPT_MODE, key);
        byte[] plain = record.toString().getBytes(StandardCharsets.UTF_8);
        try {
            byte[] encrypted = cipher.doFinal(plain);
            boolean saved = prefs(context, alias).edit()
                    .putString("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
                    .putString("data", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                    .commit();
            if (!saved) throw new IOException();
        } finally {
            Arrays.fill(plain, (byte) 0);
        }
    }

    static synchronized Profile read(Context context) throws Exception {
        JSONObject record = get(context, ALIAS);
        if (record == null) return null;
        AiProvider provider = new AiProvider(record.getString("kind"), record.getString("endpoint"),
                record.getString("model"));
        String token = record.getString("token");
        if (!AiProvider.validToken(token)) throw new IllegalArgumentException();
        return new Profile(provider, token);
    }

    private static JSONObject get(Context context, String alias) throws Exception {
        SharedPreferences p = prefs(context, alias);
        String data = p.getString("data", null);
        String iv = p.getString("iv", null);
        if (data == null || iv == null) return null;

        SecretKey key = (SecretKey) keystore().getKey(alias, null);
        if (key == null) return null;
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        byte[] plain = cipher.doFinal(Base64.decode(data, Base64.NO_WRAP));
        try {
            return new JSONObject(new String(plain, StandardCharsets.UTF_8));
        } finally {
            Arrays.fill(plain, (byte) 0);
        }
    }

    static synchronized void clear(Context context) throws Exception { clear(context, ALIAS); }

    static synchronized void clearPocket(Context context) throws Exception { clear(context, POCKET); }

    private static void clear(Context context, String alias) throws Exception {
        try {
            keystore().deleteEntry(alias);
        } finally {
            if (!prefs(context, alias).edit().clear().commit()) throw new IOException();
        }
    }
}
