package com.fevzi.egzersiz;

import static org.junit.Assert.*;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.ServerSocket;
import java.net.Socket;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;

public class UpdaterTest {
    private ServerSocket server;
    private final Map<String, byte[]> served = new HashMap<>();
    private File filesDir;
    private String base;

    @Before public void setUp() throws Exception {
        server = new ServerSocket(0, 50, java.net.InetAddress.getByName("127.0.0.1"));
        Thread t = new Thread(() -> {
            while (!server.isClosed()) {
                try (Socket c = server.accept()) {
                    BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8));
                    String line = r.readLine(), h;
                    while ((h = r.readLine()) != null && !h.isEmpty()) {}
                    String p = line.split(" ")[1].substring(1);
                    if (p.contains("?")) p = p.substring(0, p.indexOf('?'));
                    byte[] d = served.get(p);
                    OutputStream o = c.getOutputStream();
                    if (d == null) o.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
                    else { o.write(("HTTP/1.1 200 OK\r\nContent-Length: " + d.length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII)); o.write(d); }
                    o.flush();
                } catch (Exception ignored) {}
            }
        });
        t.setDaemon(true); t.start();
        base = "http://127.0.0.1:" + server.getLocalPort() + "/";
        filesDir = Files.createTempDirectory("upd").toFile();
    }

    @After public void tearDown() throws Exception { server.close(); Updater.deleteTree(filesDir); }

    private void publish(int build, int minApk, String indexBody, boolean corrupt) {
        byte[] idx = indexBody.getBytes(StandardCharsets.UTF_8), js = ("var b=" + build).getBytes(StandardCharsets.UTF_8);
        served.put("index.html", corrupt ? "kurcalanmış".getBytes(StandardCharsets.UTF_8) : idx);
        served.put("icons/a.js", js);
        String json = "{\"version\":\"1." + build + "\",\"build\":" + build + ",\"minApk\":" + minApk
                + ",\"files\":{\"index.html\":\"" + Updater.sha256(idx) + "\",\"icons/a.js\":\"" + Updater.sha256(js) + "\"},"
                + "\"apk\":{\"versionCode\":2,\"versionName\":\"1.1.0\",\"url\":\"https://example.org/a.apk\"}}";
        served.put("update.json", json.getBytes(StandardCharsets.UTF_8));
    }

    private String read(String p) throws Exception { return new String(Files.readAllBytes(new File(filesDir, p).toPath()), StandardCharsets.UTF_8); }

    @Test public void downloadsVerifiesAndSwaps() throws Exception {
        publish(3, 2, "<h1>v3</h1>", false);
        Updater.Result r = Updater.run(base, 2, 2, filesDir, Updater::httpGet, null);
        assertEquals(r.error, "ready", r.state);
        assertEquals("<h1>v3</h1>", read("www/index.html"));
        assertEquals("var b=3", read("www/icons/a.js"));
        assertEquals(3, Updater.bundleBuild(new File(filesDir, "www")));
        assertFalse(new File(filesDir, "www-new").exists());

        // ikinci güncelleme mevcut paketin yerine geçer
        publish(4, 2, "<h1>v4</h1>", false);
        assertEquals("ready", Updater.run(base, 3, 2, filesDir, Updater::httpGet, null).state);
        assertEquals("<h1>v4</h1>", read("www/index.html"));
        assertFalse(new File(filesDir, "www-old").exists());
    }

    @Test public void upToDateWhenSameBuild() {
        publish(2, 2, "x", false);
        assertEquals("uptodate", Updater.run(base, 2, 2, filesDir, Updater::httpGet, null).state);
        assertFalse(new File(filesDir, "www").exists());
    }

    @Test public void corruptFileIsRejectedAndOldBundleKept() throws Exception {
        publish(3, 2, "<h1>v3</h1>", false);
        Updater.run(base, 2, 2, filesDir, Updater::httpGet, null);
        publish(4, 2, "<h1>v4</h1>", true);
        Updater.Result r = Updater.run(base, 3, 2, filesDir, Updater::httpGet, null);
        assertEquals("error", r.state);
        assertTrue(r.error.contains("doğrulama"));
        assertEquals("<h1>v3</h1>", read("www/index.html"));
        assertFalse(new File(filesDir, "www-new").exists());
    }

    @Test public void needsNewerApk() {
        publish(3, 5, "x", false);
        Updater.Result r = Updater.run(base, 2, 2, filesDir, Updater::httpGet, null);
        assertEquals("apk", r.state);
        assertFalse(new File(filesDir, "www").exists());
    }

    @Test public void apkNewerButWebCurrent() {
        publish(2, 2, "x", false);
        assertEquals("apk", Updater.run(base, 2, 1, filesDir, Updater::httpGet, null).state);
    }

    @Test public void rejectsUnsafePaths() {
        served.put("update.json", ("{\"build\":9,\"files\":{\"index.html\":\"" + Updater.sha256(new byte[0]) + "\",\"../evil.js\":\"" + Updater.sha256(new byte[0]) + "\"}}").getBytes(StandardCharsets.UTF_8));
        assertEquals("error", Updater.run(base, 2, 2, filesDir, Updater::httpGet, null).state);
        assertFalse(Updater.safePath("../a.js"));
        assertFalse(Updater.safePath("/etc/passwd"));
        assertFalse(Updater.safePath("a/../b.js"));
        assertTrue(Updater.safePath("icons/icon.svg"));
    }

    @Test public void missingServerGivesFriendlyError() {
        Updater.Result r = Updater.run(base, 2, 2, filesDir, Updater::httpGet, null);
        assertEquals("error", r.state);
        assertTrue(r.error, r.error.contains("404"));
    }

    @Test public void incompleteBundleIsInvalid() throws Exception {
        publish(3, 2, "<h1>v3</h1>", false);
        Updater.run(base, 2, 2, filesDir, Updater::httpGet, null);
        assertTrue(new File(filesDir, "www/icons/a.js").delete());
        assertEquals(-1, Updater.bundleBuild(new File(filesDir, "www")));
    }
}
