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
import java.io.IOException;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int REQ_FILE = 1, REQ_SAVE = 2;
    private WebView web;
    private LocalServer server;
    private ValueCallback<Uri[]> chooser;
    private String pendingName, pendingText, pendingMime = "application/json";
    private byte[] pendingBytes;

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
        web.loadUrl("http://127.0.0.1:" + LocalServer.PORT + "/web/");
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
    @Override protected void onDestroy() { if (server != null) server.stop(); super.onDestroy(); }
}
