package com.fevzi.egzersiz;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends Activity {
    /** Web içeriği bu sanal adresten sunulur (Android'in bu iş için ayırdığı alan adı; internete gitmez).
     *  Adres sabit olduğu için içerik güncellense de kayıtlı veriler (localStorage) korunur. */
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";
    /** Güncellemelerin alındığı yer: deponun varsayılan dalı. */
    static final String UPDATE_BASE = "https://raw.githubusercontent.com/FevziEL/egzersiz-uygulamasi/HEAD/";
    static final long AUTO_CHECK_MS = 6L * 60 * 60 * 1000;
    static final int PICK = 1, SAVE = 2, NOTIF = 3;

    private WebView web;
    private SharedPreferences prefs;
    private volatile File activeDir;            // null → APK içindeki dosyalar
    private int bundledBuild, currentBuild, versionCode;
    private String versionName = "";
    private ValueCallback<Uri[]> chooser;
    private String pendingSave;
    private final AtomicBoolean checking = new AtomicBoolean();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            versionCode = (int) pi.getLongVersionCode();
            versionName = pi.versionName;
        } catch (Exception ignored) {}
        bundledBuild = readBundledBuild();
        selectContent();

        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);                 // yalnızca bir kerelik veri taşıma sayfası için
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return HOST.equals(r.getUrl().getHost()) ? serve(r.getUrl()) : null;
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost()) || "file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(Intent.createChooser(i, "Yedek dosyasını seç"), PICK); }
                catch (Exception e) { chooser = null; return false; }
                return true;
            }
        });
        // 1.0 sürümünün verisi eski (file://) adreste; ilk açılışta bir kez taşınır.
        web.loadUrl(prefs.getBoolean("migrated", false) ? START : "file:///android_asset/www/migrate.html");
        Reminders.schedule(this);
    }

    /* ---------- İçerik seçimi ve sunumu ---------- */
    private int readBundledBuild() {
        try (InputStream in = getAssets().open("www/update.json")) {
            return Updater.parse(new String(Updater.readAll(in), StandardCharsets.UTF_8)).build;
        } catch (Exception e) {
            return 0;
        }
    }

    private void selectContent() {
        File ota = new File(getFilesDir(), "www");
        int ob = Updater.bundleBuild(ota);
        if (ob > bundledBuild) { activeDir = ota; currentBuild = ob; }
        else { activeDir = null; currentBuild = bundledBuild; if (ota.exists()) Updater.deleteTree(ota); }  // APK daha yeni
    }

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html"); MIME.put("js", "application/javascript"); MIME.put("css", "text/css");
        MIME.put("json", "application/json"); MIME.put("svg", "image/svg+xml"); MIME.put("png", "image/png");
    }

    private WebResourceResponse serve(Uri u) {
        String p = u.getPath();
        p = (p == null || p.equals("/")) ? "index.html" : p.substring(1);
        try {
            if (!Updater.safePath(p)) throw new Exception();
            InputStream in = null;
            File dir = activeDir;
            if (dir != null) { File f = new File(dir, p); if (f.isFile()) in = new FileInputStream(f); }
            if (in == null) in = getAssets().open("www/" + p);
            String ext = p.substring(p.lastIndexOf('.') + 1);
            String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
            WebResourceResponse r = new WebResourceResponse(mime, "UTF-8", in);
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-store");
            r.setResponseHeaders(h);
            return r;
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    private void postUpdate(String state, Updater.Manifest m, String err) {
        try {
            JSONObject o = new JSONObject().put("state", state);
            if (m != null) {
                o.put("version", "apk".equals(state) && m.apkName.length() > 0 ? m.apkName : m.version);
                if (m.apkUrl != null) o.put("url", m.apkUrl);
            }
            if (err != null) o.put("msg", err);
            js("window.onNativeUpdate&&window.onNativeUpdate(" + o + ")");
        } catch (Exception ignored) {}
    }

    /* ---------- JavaScript köprüsü ---------- */
    class Bridge {
        @JavascriptInterface
        public String getInfo() {
            try {
                return new JSONObject().put("versionName", versionName).put("versionCode", versionCode)
                        .put("build", currentBuild).put("bundled", bundledBuild)
                        .put("source", activeDir != null ? "ota" : "apk").toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface
        public void checkUpdate(boolean manual) {
            File ota = new File(getFilesDir(), "www");
            int onDisk = Math.max(currentBuild, Updater.bundleBuild(ota));
            if (!manual && onDisk > currentBuild) {            // indirilmiş ama uygulanmamış sürüm var
                try { postUpdate("ready", Updater.parse(new String(Updater.readAll(new FileInputStream(new File(ota, "update.json"))), StandardCharsets.UTF_8)), null); }
                catch (Exception ignored) {}
                return;
            }
            if (!manual && System.currentTimeMillis() - prefs.getLong("lastCheck", 0) < AUTO_CHECK_MS) return;
            if (!checking.compareAndSet(false, true)) return;
            if (manual) postUpdate("checking", null, null);
            new Thread(() -> {
                try {
                    Updater.Result r = Updater.run(UPDATE_BASE, onDisk, versionCode, getFilesDir(), Updater::httpGet,
                            m -> { if (manual) postUpdate("downloading", m, null); });
                    prefs.edit().putLong("lastCheck", System.currentTimeMillis()).apply();
                    if (manual || "ready".equals(r.state) || "apk".equals(r.state)) postUpdate(r.state, r.manifest, r.error);
                } finally {
                    checking.set(false);
                }
            }, "updater").start();
        }

        @JavascriptInterface
        public void applyUpdate() {
            runOnUiThread(() -> { selectContent(); web.clearCache(true); web.loadUrl(START); });
        }

        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null || !url.startsWith("https://")) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) {} });
        }

        @JavascriptInterface
        public void saveFile(String name, String text) {
            pendingSave = text;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); } catch (Exception e) { js("window.onNativeSaved&&onNativeSaved(false)"); }
            });
        }

        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = getSystemService(Vibrator.class);
            if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(10, Math.min(ms, 2000)), VibrationEffect.DEFAULT_AMPLITUDE));
        }

        @JavascriptInterface
        public void syncReminder(String json) {
            try {
                JSONObject o = new JSONObject(json);
                Reminders.sync(MainActivity.this, o.optBoolean("on"), o.optString("time", "19:00"), o.optString("lastDay", ""));
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public String requestNotifications() {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return "granted";
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIF));
                return "asked";
            }
            return getSystemService(NotificationManager.class).areNotificationsEnabled() ? "granted" : "denied";
        }

        @JavascriptInterface
        public String takePendingImport() {
            String s = prefs.getString("pendingImport", null);
            if (s != null) prefs.edit().remove("pendingImport").apply();
            return s;
        }

        @JavascriptInterface
        public void migrated(String data) {
            SharedPreferences.Editor e = prefs.edit().putBoolean("migrated", true);
            if (data != null && data.length() > 0) e.putString("pendingImport", data);
            e.commit();
            runOnUiThread(() -> web.loadUrl(START));
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == NOTIF && res.length > 0 && res[0] != PackageManager.PERMISSION_GRANTED)
            js("window.onNativeNotifDenied&&window.onNativeNotifDenied()");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            chooser = null;
        } else if (req == SAVE) {
            String text = pendingSave;
            pendingSave = null;
            if (res != RESULT_OK || data == null || data.getData() == null || text == null) return;
            boolean ok = false;
            try (OutputStream o = getContentResolver().openOutputStream(data.getData(), "wt")) {
                o.write(text.getBytes(StandardCharsets.UTF_8));
                ok = true;
            } catch (Exception ignored) {}
            js("window.onNativeSaved&&onNativeSaved(" + ok + ")");
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.onAndroidBack&&window.onAndroidBack())?1:0", v -> {
            if (!"1".equals(v)) MainActivity.super.onBackPressed();
        });
    }
}
