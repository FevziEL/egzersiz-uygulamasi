package com.fevzi.egzersiz;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * İçerik (web paketi) güncelleyicisi. Android'e bağımlı değildir; JVM'de test edilir.
 * Sunucudaki update.json: {build, version, minApk, files:{yol: sha256}, apk:{versionCode, versionName, url}}
 * Dosyalar önce filesDir/www-new'e indirilip SHA-256 ile doğrulanır, sonra filesDir/www ile değiştirilir.
 */
public final class Updater {
    private Updater() {}

    public static final class Manifest {
        public int build, minApk, apkCode;
        public String version = "", apkName = "", apkUrl;
        public final Map<String, String> files = new LinkedHashMap<>();
    }

    public static final class Result {
        public final String state;   // uptodate | ready | apk | error
        public final Manifest manifest;
        public final String error;
        Result(String state, Manifest m, String error) { this.state = state; this.manifest = m; this.error = error; }
    }

    public interface Http { byte[] get(String url) throws IOException; }
    public interface Progress { void downloading(Manifest m); }

    static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final Pattern SAFE = Pattern.compile("^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*\\.[A-Za-z0-9]+$");
    private static final Pattern HEX = Pattern.compile("^[0-9a-f]{64}$");

    public static boolean safePath(String p) { return p != null && p.length() < 200 && SAFE.matcher(p).matches(); }

    public static Manifest parse(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        Manifest m = new Manifest();
        m.build = o.getInt("build");
        m.version = o.optString("version", "");
        m.minApk = o.optInt("minApk", 0);
        JSONObject f = o.getJSONObject("files");
        for (Iterator<String> it = f.keys(); it.hasNext(); ) {
            String k = it.next(), h = f.getString(k);
            if (!safePath(k) || !HEX.matcher(h).matches()) throw new JSONException("Geçersiz dosya girdisi: " + k);
            m.files.put(k, h);
        }
        if (!m.files.containsKey("index.html")) throw new JSONException("index.html yok");
        JSONObject a = o.optJSONObject("apk");
        if (a != null) {
            m.apkCode = a.optInt("versionCode", 0);
            m.apkName = a.optString("versionName", "");
            String u = a.optString("url", "");
            m.apkUrl = u.startsWith("https://") ? u : null;
        }
        return m;
    }

    /** Diskteki paketin yapı numarası; geçersiz/eksikse -1. */
    public static int bundleBuild(File dir) {
        try {
            File f = new File(dir, "update.json");
            if (!f.isFile()) return -1;
            Manifest m = parse(new String(readAll(new FileInputStream(f)), StandardCharsets.UTF_8));
            for (String p : m.files.keySet()) if (!new File(dir, p).isFile()) return -1;
            return m.build;
        } catch (Exception e) {
            return -1;
        }
    }

    public static Result run(String base, int currentBuild, int versionCode, File filesDir, Http http, Progress pg) {
        File tmp = new File(filesDir, "www-new");
        try {
            byte[] raw = http.get(base + "update.json?t=" + System.currentTimeMillis());
            Manifest m = parse(new String(raw, StandardCharsets.UTF_8));
            boolean apkNewer = m.apkCode > versionCode && m.apkUrl != null;
            if (m.build <= currentBuild) return new Result(apkNewer ? "apk" : "uptodate", m, null);
            if (m.minApk > versionCode) return new Result("apk", m, null);
            if (pg != null) pg.downloading(m);
            deleteTree(tmp);
            for (Map.Entry<String, String> e : m.files.entrySet()) {
                byte[] data = http.get(base + e.getKey() + "?b=" + m.build);
                if (!sha256(data).equals(e.getValue())) throw new IOException("doğrulama hatası (" + e.getKey() + ")");
                write(new File(tmp, e.getKey()), data);
            }
            write(new File(tmp, "update.json"), raw);
            File cur = new File(filesDir, "www"), old = new File(filesDir, "www-old");
            deleteTree(old);
            if (cur.exists() && !cur.renameTo(old)) throw new IOException("eski paket taşınamadı");
            if (!tmp.renameTo(cur)) { old.renameTo(cur); throw new IOException("yeni paket yerleştirilemedi"); }
            deleteTree(old);
            return new Result("ready", m, null);
        } catch (Exception e) {
            deleteTree(tmp);
            return new Result("error", null, message(e));
        }
    }

    static String message(Exception e) {
        String s = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
        if (s.equals("HTTP 404")) return "güncelleme sunucusu bulunamadı (404)";
        if (e instanceof java.net.UnknownHostException) return "internet bağlantısı yok";
        if (e instanceof java.net.SocketTimeoutException) return "bağlantı zaman aşımına uğradı";
        return s;
    }

    public static byte[] httpGet(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setUseCaches(false);
            c.setRequestProperty("Cache-Control", "no-cache");
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code);
            return readAll(c.getInputStream());
        } finally {
            c.disconnect();
        }
    }

    static byte[] readAll(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = i.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BYTES) throw new IOException("dosya çok büyük");
            }
            return out.toByteArray();
        }
    }

    static void write(File f, byte[] data) throws IOException {
        File p = f.getParentFile();
        if (p != null && !p.isDirectory() && !p.mkdirs()) throw new IOException("klasör oluşturulamadı");
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(data); }
    }

    public static String sha256(byte[] d) {
        try {
            StringBuilder sb = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(d)) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }
}
