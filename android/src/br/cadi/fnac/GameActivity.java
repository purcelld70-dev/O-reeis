package br.cadi.fnac;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;

public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://cadi.invalid/";
    private static final int EXPORT = 19;
    private WebView game;
    private String exportPath;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        game = new WebView(this);
        game.setBackgroundColor(0xff090d10);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                String path = localPath(url);
                if (path != null) {
                    try {
                        return new WebResourceResponse(mime(path), null, getAssets().open("game/" + path));
                    } catch (IOException missing) {
                        return blocked();
                    }
                }
                return blocked();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return localPath(url) == null;
            }
        });
        game.setDownloadListener((url, agent, disposition, type, length) -> {
            String path = localPath(url);
            if (path == null || !path.startsWith("capturas/") ||
                    !(path.endsWith(".jpg") || path.endsWith(".zip"))) return;
            exportPath = path;
            Intent save = new Intent("android.intent.action.CREATE_DOCUMENT");
            save.addCategory(Intent.CATEGORY_OPENABLE);
            save.setType(mime(path));
            save.putExtra(Intent.EXTRA_TITLE, path.substring(path.lastIndexOf('/') + 1));
            if (save.resolveActivity(getPackageManager()) != null) startActivityForResult(save, EXPORT);
            else {
                try { startActivityForResult(save, EXPORT); }
                catch (android.content.ActivityNotFoundException unavailable) {
                    Toast.makeText(this, "Não foi possível abrir o seletor de arquivos.", Toast.LENGTH_SHORT).show();
                }
            }
        });
        setContentView(game);
        if (saved != null) exportPath = saved.getString("export");
        game.loadUrl(ORIGIN + "index.html");
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", new ByteArrayInputStream(new byte[0]));
    }

    private static String localPath(String url) {
        Uri uri = Uri.parse(url);
        if (!"https".equals(uri.getScheme()) || !"cadi.invalid".equals(uri.getHost())) return null;
        String path = uri.getPath();
        if (path == null || path.equals("/")) return "index.html";
        if (path.contains("..") || path.contains("\\") || !path.startsWith("/")) return null;
        return path.substring(1);
    }

    private static String mime(String file) {
        String path = file.toLowerCase(Locale.ROOT);
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".jpg")) return "image/jpeg";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".glb")) return "model/gltf-binary";
        if (path.endsWith(".zip")) return "application/zip";
        return "application/octet-stream";
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    @Override protected void onPause() {
        game.onPause(); game.pauseTimers(); super.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); game.onResume(); game.resumeTimers();
    }
    @Override public void onBackPressed() {
        if (game.canGoBack()) game.goBack(); else super.onBackPressed();
    }
    @Override public void onSaveInstanceState(Bundle out) {
        out.putString("export", exportPath); super.onSaveInstanceState(out);
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != EXPORT || result != RESULT_OK || data == null || data.getData() == null || exportPath == null) return;
        try (InputStream input = getAssets().open("game/" + exportPath);
             OutputStream output = getContentResolver().openOutputStream(data.getData())) {
            if (output == null) throw new IOException("Destino indisponível");
            byte[] buffer = new byte[16384];
            int n;
            while ((n = input.read(buffer)) != -1) output.write(buffer, 0, n);
        } catch (IOException failure) {
            Toast.makeText(this, "Não foi possível salvar a captura.", Toast.LENGTH_SHORT).show();
        }
        exportPath = null;
    }
}
