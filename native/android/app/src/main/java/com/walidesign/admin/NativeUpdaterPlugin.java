package com.walidesign.admin;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.webkit.URLUtil;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "NativeUpdater")
public class NativeUpdaterPlugin extends Plugin {
    private static final String MANIFEST_URL = "https://github.com/adamhajkhlil/WaliDesign/releases/download/latest/update.json";
    private static final String PREFS = "walidesign_updater";
    private static final String DOWNLOAD_ID = "download_id";
    private BroadcastReceiver receiver;

    @Override
    public void load() {
        super.load();
        receiver = new BroadcastReceiver() {
            @Override public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
                long saved = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(DOWNLOAD_ID, -2);
                if (id == saved) openInstallerOrPermission();
            }
        };
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) getContext().registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED);
        else getContext().registerReceiver(receiver, filter);
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {
        new Thread(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(MANIFEST_URL).openConnection();
                connection.setConnectTimeout(10000);
                connection.setReadTimeout(10000);
                connection.setRequestMethod("GET");
                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream()))) {
                    String line; while ((line = reader.readLine()) != null) body.append(line);
                }
                JSONObject manifest = new JSONObject(body.toString());
                int latest = manifest.getInt("versionCode");
                String apk = manifest.getString("apkUrl");
                PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
                long installed = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
                JSObject result = new JSObject();
                result.put("available", latest > installed);
                result.put("versionCode", latest);
                result.put("apkUrl", apk);
                call.resolve(result);
            } catch (Exception error) {
                call.reject("Vérification de mise à jour impossible : " + error.getMessage());
            } finally { if (connection != null) connection.disconnect(); }
        }).start();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !URLUtil.isHttpsUrl(url)) { call.reject("Adresse de téléchargement invalide."); return; }
        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setTitle("Mise à jour WaliDesign");
            request.setDescription("Téléchargement de la nouvelle version…");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_HIDDEN);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(true);
            request.setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_DOWNLOADS, "WaliDesign-update.apk");
            long id = manager.enqueue(request);
            getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(DOWNLOAD_ID, id).apply();
            JSObject result = new JSObject(); result.put("status", "queued"); result.put("downloadId", id);
            call.resolve(result);
        } catch (Exception error) { call.reject("Téléchargement impossible : " + error.getMessage()); }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        try {
            long id = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(DOWNLOAD_ID, -1);
            JSObject result = new JSObject();
            if (id < 0) { result.put("state", "none"); result.put("progress", 0); call.resolve(result); return; }
            DownloadManager manager = (DownloadManager)getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            try (android.database.Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {
                if (cursor == null || !cursor.moveToFirst()) { result.put("state", "none"); result.put("progress", 0); call.resolve(result); return; }
                int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                int progress = total > 0 ? (int)Math.min(100, downloaded * 100L / total) : 0;
                String state = status == DownloadManager.STATUS_SUCCESSFUL ? "successful" : status == DownloadManager.STATUS_FAILED ? "failed" : status == DownloadManager.STATUS_PAUSED ? "paused" : "running";
                result.put("state", state); result.put("progress", progress); result.put("downloaded", downloaded); result.put("total", total); call.resolve(result);
            }
        } catch (Exception error) { call.reject("Suivi du téléchargement impossible : " + error.getMessage()); }
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        try {
            long id = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(DOWNLOAD_ID, -1);
            if (id >= 0) { DownloadManager manager = (DownloadManager)getContext().getSystemService(Context.DOWNLOAD_SERVICE); manager.remove(id); getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(DOWNLOAD_ID).apply(); }
            JSObject result = new JSObject(); result.put("status", "cancelled"); call.resolve(result);
        } catch (Exception error) { call.reject("Annulation impossible : " + error.getMessage()); }
    }

    @PluginMethod
    public void installDownloadedUpdate(PluginCall call) {
        try { openInstallerOrPermission(); JSObject result = new JSObject(); result.put("status", "opened"); call.resolve(result); }
        catch (Exception error) { call.reject("Installation impossible : " + error.getMessage()); }
    }

    private void openInstallerOrPermission() {
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName()));
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settings);
            return;
        }
        long id = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(DOWNLOAD_ID, -1);
        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        Uri apk = manager.getUriForDownloadedFile(id);
        if (apk == null) return;
        Intent install = new Intent(Intent.ACTION_VIEW);
        install.setDataAndType(apk, "application/vnd.android.package-archive");
        install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        getContext().startActivity(install);
    }
}
