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

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(ALIAS, Context.MODE_PRIVATE);
    }

    private static KeyStore keystore() throws Exception {
        KeyStore store = KeyStore.getInstance(KEYSTORE);
        store.load(null);
        return store;
    }

    static synchronized void save(Context context, AiProvider provider, String token) throws Exception {
        if (!AiProvider.validToken(token)) throw new IllegalArgumentException();
        SecretKey key = (SecretKey) keystore().getKey(ALIAS, null);
        if (key == null) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE);
            generator.init(new KeyGenParameterSpec.Builder(ALIAS,
                    KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setKeySize(256)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build());
            key = generator.generateKey();
        }
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(Cipher.ENCRYPT_MODE, key);
        byte[] plain = provider.metadata().put("token", token).toString().getBytes(StandardCharsets.UTF_8);
        try {
            byte[] encrypted = cipher.doFinal(plain);
            boolean saved = prefs(context).edit()
                    .putString("iv", Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP))
                    .putString("data", Base64.encodeToString(encrypted, Base64.NO_WRAP))
                    .commit();
            if (!saved) throw new IOException();
        } finally {
            Arrays.fill(plain, (byte) 0);
        }
    }

    static synchronized Profile read(Context context) throws Exception {
        SharedPreferences p = prefs(context);
        String data = p.getString("data", null);
        String iv = p.getString("iv", null);
        if (data == null || iv == null) return null;

        SecretKey key = (SecretKey) keystore().getKey(ALIAS, null);
        if (key == null) return null;
        Cipher cipher = Cipher.getInstance(CIPHER);
        cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
        byte[] plain = cipher.doFinal(Base64.decode(data, Base64.NO_WRAP));
        try {
            JSONObject record = new JSONObject(new String(plain, StandardCharsets.UTF_8));
            AiProvider provider = new AiProvider(record.getString("kind"), record.getString("endpoint"),
                    record.getString("model"));
            String token = record.getString("token");
            if (!AiProvider.validToken(token)) throw new IllegalArgumentException();
            return new Profile(provider, token);
        } finally {
            Arrays.fill(plain, (byte) 0);
        }
    }

    static synchronized void clear(Context context) throws Exception {
        try {
            keystore().deleteEntry(ALIAS);
        } finally {
            if (!prefs(context).edit().clear().commit()) throw new IOException();
        }
    }
}
