package io.github.ondondon.tideboard;

import android.content.Context;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Key;
import java.security.KeyStoreSpi;
import java.security.Provider;
import java.security.Security;
import java.security.cert.Certificate;
import java.util.Base64;
import java.util.Date;
import java.util.Enumeration;
import java.util.Map;

import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;

/** Host-side v0.5.1 pairing fixtures. No device, credentials, network or persistent storage. */
public final class PocketPairingTest {
    private static final Context context = new Context();
    private static final Map<String, Object> prefs = context.prefs.values;
    private static final int PORT = 8111;
    private static final String TOKEN = "test-only-pairing";

    // Only the key survives across KeyStore.load(null) calls, independently of preferences.
    public static final class Store extends KeyStoreSpi {
        static Key key;

        public void engineLoad(InputStream in, char[] password) {}
        public Key engineGetKey(String name, char[] password) {
            if (!"oddsbeam.pocketpal.v1".equals(name)) throw new AssertionError("Unexpected alias");
            return key;
        }
        public boolean engineContainsAlias(String name) { return engineGetKey(name, null) != null; }
        public void engineDeleteEntry(String name) { if (engineContainsAlias(name)) key = null; }

        public void engineStore(OutputStream out, char[] p) { throw new AssertionError(); }
        public void engineSetKeyEntry(String a, Key k, char[] p, Certificate[] c) { throw new AssertionError(); }
        public void engineSetKeyEntry(String a, byte[] k, Certificate[] c) { throw new AssertionError(); }
        public void engineSetCertificateEntry(String a, Certificate c) { throw new AssertionError(); }
        public Certificate engineGetCertificate(String a) { throw new AssertionError(); }
        public Certificate[] engineGetCertificateChain(String a) { throw new AssertionError(); }
        public String engineGetCertificateAlias(Certificate c) { throw new AssertionError(); }
        public Date engineGetCreationDate(String a) { throw new AssertionError(); }
        public Enumeration<String> engineAliases() { throw new AssertionError(); }
        public int engineSize() { throw new AssertionError(); }
        public boolean engineIsKeyEntry(String a) { throw new AssertionError(); }
        public boolean engineIsCertificateEntry(String a) { throw new AssertionError(); }
    }

    private static void legacy(String token) throws Exception {
        prefs.clear();
        Store.key = new SecretKeySpec(new byte[32], "AES");
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, Store.key);
        String json = new JSONObject().put("port", PORT).put("token", token).toString();
        byte[] data = cipher.doFinal(json.getBytes(StandardCharsets.UTF_8));
        prefs.put("iv", Base64.getEncoder().encodeToString(cipher.getIV()));
        prefs.put("data", Base64.getEncoder().encodeToString(data));
    }

    private static void check(boolean condition, String why) {
        if (!condition) throw new AssertionError(why);
    }

    private static void rejects(String damage) throws Exception {
        try {
            PocketPairing.read(context);
            throw new AssertionError("Accepted pairing with " + damage);
        } catch (IOException | GeneralSecurityException expected) {
            // No fallback to an anonymous connection.
        }
    }

    public static void main(String[] args) throws Exception {
        Security.addProvider(new Provider("PairingFixture", "1", "Test-only AndroidKeyStore") {{
            put("KeyStore.AndroidKeyStore", Store.class.getName());
        }});
        PocketPairing fresh = PocketPairing.read(context);
        check(!fresh.locked() && fresh.port == 8080 && fresh.tokenFor(PORT).isEmpty(), "Fresh install");
        fresh.rememberPort(context, PORT);
        check(prefs.equals(Map.of("port", PORT)) && Store.key == null, "Save only the port");

        legacy("");
        PocketPairing.read(context).rememberPort(context, PORT + 1);
        check(PocketPairing.read(context).port == PORT + 1, "Legacy anonymous port change");

        legacy(TOKEN);
        prefs.put("port", PORT + 1);
        Map<String, Object> before = Map.copyOf(prefs);
        PocketPairing paired = PocketPairing.read(context);
        check(paired.locked() && paired.port == PORT && TOKEN.equals(paired.tokenFor(PORT)), "Original port");
        try {
            paired.tokenFor(PORT + 1);
            throw new AssertionError("Token allowed on a different port");
        } catch (PocketPalClient.Failure expected) {
            check("auth".equals(expected.status), "Wrong failure");
        }
        try {
            paired.rememberPort(context, PORT + 1);
            throw new AssertionError("Changed a locked port");
        } catch (IOException expected) {
            check(before.equals(prefs), "Pairing overwritten");
        }

        prefs.clear();
        rejects("missing data and IV but surviving key");
        prefs.put("port", PORT);
        rejects("only a plaintext port and surviving key");
        for (String field : new String[]{"data", "iv"}) {
            legacy(TOKEN);
            prefs.remove(field);
            rejects("missing " + field);
        }
        legacy(TOKEN);
        byte[] damaged = Base64.getDecoder().decode((String) prefs.get("data"));
        damaged[0] ^= 1;
        prefs.put("data", Base64.getEncoder().encodeToString(damaged));
        rejects("modified ciphertext");
        legacy(TOKEN);
        Store.key = null;
        rejects("missing key");

        legacy(TOKEN);
        PocketPairing.clear(context);
        check(Store.key == null && prefs.isEmpty() && !PocketPairing.read(context).locked(), "Explicit clear");
        System.out.println("Passed PocketPal pairing checks.");
    }
}
