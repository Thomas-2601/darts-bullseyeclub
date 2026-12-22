package de.bullseyeclub.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.*;
import android.widget.EditText;
import android.widget.Toast;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageInfo;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    private static final int REQ_FILE = 1, REQ_SAVE = 2;
    private WebView web;
    private LocalServer server;
    private ValueCallback<Uri[]> chooser;
    private String pendingName, pendingText, pendingMime = "application/json";
    private byte[] pendingBytes;
    // App-Update direkt in der App: nur Releases dieses Projekts, Prüfung der Datei, Installation über den Android-Installer.
    private static final Pattern APK_URL = Pattern.compile("^https://github\\.com/Thomas-2601/darts-bullseyeclub/releases/download/v\\d+\\.\\d+\\.\\d+/BullseyeClub-\\d+\\.\\d+\\.\\d+\\.apk$");
    private static final String ACTION_INSTALL = "de.bullseyeclub.app.INSTALL_RESULT";
    private static final long MAX_APK = 120L * 1024 * 1024;
    private volatile String apkStatus = "{\"state\":\"idle\"}";
    private volatile boolean apkBusy = false;
    private BroadcastReceiver installReceiver;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#101714"));
        w.setNavigationBarColor(Color.parseColor("#101714"));
        try { server = new LocalServer(getAssets()); server.start(); }
        catch (IOException e) { /* Port schon belegt: eine andere Instanz läuft, der Server dort wird genutzt */ }
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#101714"));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "BullseyeAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String host = r.getUrl().getHost();
                if ("127.0.0.1".equals(host) && r.getUrl().getPort() == LocalServer.PORT) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception ignored) {}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsAlert(WebView v, String url, String msg, final JsResult r) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg).setCancelable(false)
                    .setPositiveButton("OK", (d, i) -> r.confirm()).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView v, String url, String msg, final JsResult r) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg).setCancelable(false)
                    .setPositiveButton("OK", (d, i) -> r.confirm())
                    .setNegativeButton("Abbrechen", (d, i) -> r.cancel()).show();
                return true;
            }
            @Override public boolean onJsPrompt(WebView v, String url, String msg, String def, final JsPromptResult r) {
                final EditText e = new EditText(MainActivity.this); e.setText(def);
                new AlertDialog.Builder(MainActivity.this).setMessage(msg).setView(e).setCancelable(false)
                    .setPositiveButton("OK", (d, i) -> r.confirm(e.getText().toString()))
                    .setNegativeButton("Abbrechen", (d, i) -> r.cancel()).show();
                return true;
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                try { startActivityForResult(p.createIntent(), REQ_FILE); }
                catch (Exception e) { chooser = null; return false; }
                return true;
            }
        });
        installReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -1);
                if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    Intent confirm = (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
                    if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { startActivity(confirm); } catch (Exception e) { apkError("Installer nicht erreichbar"); return; } }
                    apkStatus = "{\"state\":\"confirm\"}";
                } else if (st == PackageInstaller.STATUS_SUCCESS) {
                    apkStatus = "{\"state\":\"done\"}";
                } else {
                    String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                    apkError(msg == null ? "Installation abgebrochen" : msg);
                }
            }
        };
        registerReceiver(installReceiver, new IntentFilter(ACTION_INSTALL));
        web.loadUrl("http://127.0.0.1:" + LocalServer.PORT + "/web/");
    }

    private void apkError(String msg) {
        apkBusy = false;
        apkStatus = "{\"state\":\"error\",\"msg\":" + org.json.JSONObject.quote(msg) + "}";
    }

    private void apkDownloadAndInstall(String url) {
        File dir = new File(getCacheDir(), "update"); dir.mkdirs();
        File f = new File(dir, "BullseyeClub.apk");
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
            if (c.getResponseCode() != 200) { apkError("Download fehlgeschlagen (" + c.getResponseCode() + ")"); return; }
            long total = c.getContentLengthLong();
            if (total > MAX_APK) { apkError("Datei zu groß"); return; }
            long got = 0, lastTick = 0;
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(f)) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) {
                    got += n; if (got > MAX_APK) { apkError("Datei zu groß"); return; }
                    out.write(buf, 0, n);
                    long now = System.currentTimeMillis();
                    if (now - lastTick > 150) { lastTick = now; apkStatus = "{\"state\":\"download\",\"received\":" + got + ",\"total\":" + Math.max(total, 0) + "}"; }
                }
            }
            apkStatus = "{\"state\":\"verify\"}";
            if (f.length() < 1024 * 1024) { apkError("Unerwartete Dateigröße"); return; }
            PackageInfo info = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), 0);
            if (info == null || !getPackageName().equals(info.packageName)) { apkError("Die Datei ist keine BullseyeClub-App"); return; }
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            int id = pi.createSession(new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL));
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("update.apk", 0, f.length())) {
                    byte[] buf = new byte[65536]; int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    s.fsync(out);
                }
                Intent intent = new Intent(ACTION_INSTALL).setPackage(getPackageName());
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                s.commit(PendingIntent.getBroadcast(this, id, intent, flags).getIntentSender());
            }
            apkStatus = "{\"state\":\"install\"}";
        } catch (Exception e) {
            apkError("Update nicht möglich: " + e.getClass().getSimpleName());
        } finally { apkBusy = false; }
    }

    /** Brücke für Dateien speichern (Sicherungen, Exporte), da Blob-Downloads im WebView nicht funktionieren. */
    private class Bridge {
        @JavascriptInterface public void save(final String name, final String text) {
            runOnUiThread(() -> {
                pendingName = name; pendingText = text; pendingBytes = null; pendingMime = "application/json";
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, REQ_SAVE);
            });
        }
        /** Update in der App: lädt den APK, prüft ihn und übergibt ihn dem Android-Installer. */
        @JavascriptInterface public void downloadApk(final String url) {
            if (url == null || !APK_URL.matcher(url).matches()) { apkError("Diese Adresse ist nicht erlaubt."); return; }
            if (apkBusy) return;
            apkBusy = true; apkStatus = "{\"state\":\"download\",\"received\":0,\"total\":0}";
            new Thread(() -> apkDownloadAndInstall(url)).start();
        }
        @JavascriptInterface public String apkProgress() { return apkStatus; }
        /** Bilder (PNG): Inhalt kommt Base64-kodiert aus dem Web-Teil. */
        @JavascriptInterface public void saveBinary(final String name, final String base64, final String mime) {
            runOnUiThread(() -> {
                try { pendingBytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT); } catch (Exception e) { return; }
                pendingName = name; pendingText = null; pendingMime = mime;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, REQ_SAVE);
            });
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && chooser != null) {
            chooser.onReceiveValue(res == RESULT_OK && data != null ? WebChromeClient.FileChooserParams.parseResult(res, data) : null);
            chooser = null;
        } else if (req == REQ_SAVE) {
            if (res == RESULT_OK && data != null && data.getData() != null && (pendingText != null || pendingBytes != null)) {
                try (OutputStream o = getContentResolver().openOutputStream(data.getData())) {
                    o.write(pendingBytes != null ? pendingBytes : pendingText.getBytes("UTF-8"));
                    Toast.makeText(this, "Gespeichert: " + pendingName, Toast.LENGTH_LONG).show();
                } catch (Exception e) { Toast.makeText(this, "Speichern fehlgeschlagen", Toast.LENGTH_LONG).show(); }
            }
            pendingText = null; pendingBytes = null;
        } else super.onActivityResult(req, res, data);
    }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    @Override protected void onDestroy() { if (installReceiver != null) { try { unregisterReceiver(installReceiver); } catch (Exception ignored) {} } if (server != null) server.stop(); super.onDestroy(); }
}
