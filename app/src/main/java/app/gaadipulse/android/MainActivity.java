package app.gaadipulse.android;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.Drawable;
import android.media.audiofx.AudioEffect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashSet;
import java.util.Set;

/** Hosts the bundled interface and gives it a narrow bridge to the car, storage and system dialogs. */
public class MainActivity extends Activity implements Hub.Ui {
    private static final int EXPORT = 1, IMPORT = 2, BT_ON = 3, PHOTO = 4, PERM = 10;
    private WebView web;
    private Hub hub;
    private boolean pageReady;
    private String exportText, photoId;
    private String permKind;
    private boolean scanning, immersive, dark = true;
    private volatile boolean wantGps;
    private final Set<String> seen = new HashSet<String>();

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        hub = Hub.get(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0C1C36"));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setTextZoom(Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100)));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; }   // stay on the bundled page
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        hub.attach(this);
    }

    @Override protected void onStart() { super.onStart(); hub.hideBubble(); hub.uiGps(wantGps && granted("loc")); }

    @Override protected void onStop() { hub.uiGps(false); super.onStop(); }

    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) bars(); }

    private void bars() {
        int f = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (immersive) f = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION;
        getWindow().getDecorView().setSystemUiVisibility(f);
    }

    @Override protected void onDestroy() {
        stopScan();
        hub.detach(this);
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        if (!pageReady) { super.onBackPressed(); return; }
        web.evaluateJavascript("App.back()", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override public void event(String type, JSONObject data) {
        if (pageReady) web.evaluateJavascript("App.on(" + JSONObject.quote(type) + "," + data + ")", null);
    }

    private void emit(final String type, final JSONObject d) {
        runOnUiThread(new Runnable() { @Override public void run() { event(type, d); } });
    }

    private void toast(String text) {
        try { emit("toast", new JSONObject().put("text", text)); } catch (JSONException ignored) { }
    }

    // ---- permissions ---------------------------------------------------------------------

    private String[] permissions(String kind) {
        if (kind.equals("bt")) {
            if (Build.VERSION.SDK_INT >= 31) return new String[]{"android.permission.BLUETOOTH_CONNECT", "android.permission.BLUETOOTH_SCAN"};
            return new String[]{Manifest.permission.ACCESS_FINE_LOCATION};      // scanning needs it before Android 12
        }
        if (kind.equals("notif")) return Build.VERSION.SDK_INT >= 33 ? new String[]{"android.permission.POST_NOTIFICATIONS"} : new String[0];
        return new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
    }

    private boolean granted(String kind) {
        String[] p = permissions(kind);
        return p.length == 0 || checkSelfPermission(p[0]) == PackageManager.PERMISSION_GRANTED;
    }

    private void permResult(String kind) {
        if (kind.equals("loc") && granted("loc") && hub.busy()) hub.ensureService();   // re-declares the service with location
        try { emit("perm", new JSONObject().put("kind", kind).put("granted", granted(kind))); } catch (JSONException ignored) { }
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == PERM && permKind != null) { String k = permKind; permKind = null; permResult(k); }
    }

    // ---- finding adapters ----------------------------------------------------------------

    private void found(BluetoothDevice d, String name, boolean ble) {
        try {
            if (name == null) name = d.getName();
            if (name == null || name.isEmpty() || !seen.add(d.getAddress() + ble)) return;
            emit("device", new JSONObject().put("name", name).put("addr", d.getAddress()).put("type", ble ? "ble" : "bt")
                    .put("paired", d.getBondState() == BluetoothDevice.BOND_BONDED));
        } catch (JSONException ignored) { } catch (SecurityException ignored) { }
    }

    private final BroadcastReceiver discovery = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            BluetoothDevice d = i.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
            if (d != null && d.getType() != BluetoothDevice.DEVICE_TYPE_LE) found(d, i.getStringExtra(BluetoothDevice.EXTRA_NAME), false);
        }
    };

    private final ScanCallback ble = new ScanCallback() {
        @Override public void onScanResult(int type, ScanResult r) {
            found(r.getDevice(), r.getScanRecord() == null ? null : r.getScanRecord().getDeviceName(), true);
        }
    };

    private void scan() {
        BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
        if (a == null) { toast("This phone has no Bluetooth"); return; }
        if (!granted("bt")) { toast("Allow Bluetooth access to find the adapter"); return; }
        try {
            if (!a.isEnabled()) { startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), BT_ON); return; }
            stopScan();
            seen.clear();
            for (BluetoothDevice d : a.getBondedDevices()) found(d, null, d.getType() == BluetoothDevice.DEVICE_TYPE_LE);
            registerReceiver(discovery, new IntentFilter(BluetoothDevice.ACTION_FOUND));
            scanning = true;
            a.startDiscovery();
            BluetoothLeScanner s = a.getBluetoothLeScanner();
            if (s != null) s.startScan(ble);
            web.postDelayed(new Runnable() { @Override public void run() { stopScan(); } }, 15000);
        } catch (SecurityException e) { toast("Allow Bluetooth access to find the adapter"); }
    }

    private void stopScan() {
        if (!scanning) return;
        scanning = false;
        try { unregisterReceiver(discovery); } catch (IllegalArgumentException ignored) { }
        try {
            BluetoothAdapter a = BluetoothAdapter.getDefaultAdapter();
            a.cancelDiscovery();
            if (a.isEnabled() && a.getBluetoothLeScanner() != null) a.getBluetoothLeScanner().stopScan(ble);
        } catch (RuntimeException ignored) { }
        emit("scanDone", new JSONObject());
    }

    // ---- files ---------------------------------------------------------------------------

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == BT_ON) { if (result == RESULT_OK) scan(); else emit("scanDone", new JSONObject()); return; }
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        final Uri u = data.getData();
        if (code == PHOTO) {
            final String id = photoId;
            if (id == null) return;
            photoId = null;
            new Thread("photo") {
                @Override public void run() {
                    try {
                        Photos.store(MainActivity.this, u, hub.store.image(id));
                        emit("image", new JSONObject().put("id", id));
                    } catch (IOException e) { toast("Could not use that photo"); }
                    catch (JSONException ignored) { } catch (SecurityException e) { toast("Could not open that photo"); }
                }
            }.start();
            return;
        }
        try {
            if (code == EXPORT && exportText != null) {
                OutputStream o = getContentResolver().openOutputStream(u);
                try { o.write(exportText.getBytes("UTF-8")); } finally { o.close(); }
                toast("File saved");
            } else if (code == IMPORT) {
                emit("file", new JSONObject().put("text", Store.read(getContentResolver().openInputStream(u))));
            }
        } catch (IOException e) { toast("Could not use that file"); }
        catch (JSONException e) { toast("Could not read that file"); }
        exportText = null;
    }

    private void launch(Intent i, int code) {
        try { startActivityForResult(i, code); } catch (RuntimeException e) { toast("No app on this phone can do that"); }
    }

    private void launchSafe(Intent i) {
        try { startActivity(i); } catch (RuntimeException e) { toast("Could not open that"); }
    }

    // ---- bridge --------------------------------------------------------------------------

    /** Every method here runs on WebView's own thread. Only the bundled page can call it. */
    private final class Bridge {
        @JavascriptInterface public void ready() {
            runOnUiThread(new Runnable() {
                @Override public void run() { pageReady = true; event("status", hub.status()); }
            });
        }
        @JavascriptInterface public String load(String key) { return hub.store.load(key); }
        @JavascriptInterface public boolean save(String key, String text) { return hub.store.save(key, text); }
        @JavascriptInterface public String trips() { return hub.trips().toString(); }
        @JavascriptInterface public void saveTrips(String json) { hub.store.save("trips", json); }
        @JavascriptInterface public void deleteTrip(String id) {
            JSONArray all = hub.trips(), keep = new JSONArray();
            for (int i = 0; i < all.length(); i++) if (!all.optJSONObject(i).optString("id").equals(id)) keep.put(all.optJSONObject(i));
            hub.store.save("trips", keep.toString());
            hub.store.delete("trip_" + id);
        }

        @JavascriptInterface public void connect(String cfg) {
            try { hub.connect(new JSONObject(cfg)); } catch (JSONException e) { toast("Bad adapter settings"); }
        }
        @JavascriptInterface public void disconnect() { hub.disconnect(); }
        @JavascriptInterface public void watch(String keys) { hub.wanted(array(keys)); }
        @JavascriptInterface public void customs(String list) { hub.customs(array(list)); }
        @JavascriptInterface public void configure(String json) {
            try { hub.configure(new JSONObject(json)); } catch (JSONException ignored) { }
        }
        @JavascriptInterface public void speedOnly(boolean on) { hub.speedOnly(on); }
        @JavascriptInterface public void request(String id, String kind, String arg) { hub.request(id, kind, arg); }
        @JavascriptInterface public void tripStart() { hub.startTrip(); }
        @JavascriptInterface public void tripStop() { hub.stopTrip(); }

        @JavascriptInterface public boolean hasPerm(String kind) { return granted(kind); }
        @JavascriptInterface public void askPerm(final String kind) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (granted(kind)) { permResult(kind); return; }
                    permKind = kind;
                    requestPermissions(permissions(kind), PERM);
                }
            });
        }
        @JavascriptInterface public void scan() {
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.scan(); } });
        }
        @JavascriptInterface public void stopScan() {
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.stopScan(); } });
        }

        @JavascriptInterface public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
        @JavascriptInterface public void theme(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int c = Color.parseColor(dark ? "#0C1C36" : "#E8EEF6");
                    getWindow().setStatusBarColor(c);
                    getWindow().setNavigationBarColor(dark ? Color.parseColor("#152B4F") : Color.BLACK);
                    MainActivity.this.dark = dark;
                    bars();
                }
            });
        }
        @JavascriptInterface public void exportFile(final String name, final String mime, final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    exportText = text;
                    launch(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime)
                            .putExtra(Intent.EXTRA_TITLE, name), EXPORT);
                }
            });
        }
        @JavascriptInterface public void importFile() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    launch(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), IMPORT);
                }
            });
        }
        /** The page lays out its print view first; Android's dialog can save it as a PDF. */
        @JavascriptInterface public void print(final String title) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    ((PrintManager) getSystemService(PRINT_SERVICE)).print(title, web.createPrintDocumentAdapter(title),
                            new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                }
            });
        }
        @JavascriptInterface public void openMap(final String lat, final String lon, final String label) {
            final double a = Double.parseDouble(lat), o = Double.parseDouble(lon);
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Uri u = Uri.parse("geo:" + a + "," + o + "?q=" + a + "," + o + "(" + Uri.encode(label) + ")");
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { toast("No maps app found"); }
                }
            });
        }
        @JavascriptInterface public void openMaps(final String query) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(query)))); }
                    catch (RuntimeException e) { toast("No maps app found"); }
                }
            });
        }
        @JavascriptInterface public void pickImage(final String id) {
            hub.store.image(id);                          // rejects a bad id before anything opens
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    photoId = id;
                    launch(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PHOTO);
                }
            });
        }
        @JavascriptInterface public String image(String id) {
            try {
                java.io.File f = hub.store.image(id);
                byte[] b = new byte[(int) f.length()];
                java.io.DataInputStream in = new java.io.DataInputStream(new java.io.FileInputStream(f));
                try { in.readFully(b); } finally { in.close(); }
                return "data:image/jpeg;base64," + Base64.encodeToString(b, Base64.NO_WRAP);
            } catch (IOException e) { return ""; }
        }
        @JavascriptInterface public void deleteImage(String id) { hub.store.image(id).delete(); }

        // ---- drive mode ----
        @JavascriptInterface public void media(String what) { hub.aids.media(what); }
        @JavascriptInterface public void volume(int dir) { hub.aids.volume(dir); }
        /** Whatever assistant the phone is set to use: Gemini, Google Assistant or another. */
        @JavascriptInterface public void assistant() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_VOICE_COMMAND)); }
                    catch (RuntimeException e) {
                        try { startActivity(new Intent(Intent.ACTION_ASSIST)); } catch (RuntimeException e2) { toast("No assistant is set up on this phone"); }
                    }
                }
            });
        }
        /** The phone's own equaliser, which is Dolby Atmos on phones that have it. */
        @JavascriptInterface public void soundPanel() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(AudioEffect.ACTION_DISPLAY_AUDIO_EFFECT_CONTROL_PANEL).putExtra(AudioEffect.EXTRA_AUDIO_SESSION, 0)
                            .putExtra(AudioEffect.EXTRA_PACKAGE_NAME, getPackageName()).putExtra(AudioEffect.EXTRA_CONTENT_TYPE, AudioEffect.CONTENT_TYPE_MUSIC);
                    try { startActivityForResult(i, 9); } catch (RuntimeException e) { launchSafe(new Intent(Settings.ACTION_SOUND_SETTINGS)); }
                }
            });
        }
        @JavascriptInterface public void shareText(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    launchSafe(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Ask an AI app"));
                }
            });
        }
        @JavascriptInterface public boolean canOverlay() { return Bubble.allowed(MainActivity.this); }
        @JavascriptInterface public void askOverlay() {
            runOnUiThread(new Runnable() {
                @Override public void run() { launchSafe(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); }
            });
        }
        @JavascriptInterface public String nowPlaying() { return MusicAccess.song(MainActivity.this); }
        @JavascriptInterface public String albumArt() {
            byte[] b = MusicAccess.art(MainActivity.this);
            return b == null ? "" : "data:image/jpeg;base64," + Base64.encodeToString(b, Base64.NO_WRAP);
        }
        @JavascriptInterface public boolean canSeeMusic() { return MusicAccess.allowed(MainActivity.this); }
        @JavascriptInterface public void askMusic() {
            runOnUiThread(new Runnable() {
                @Override public void run() { launchSafe(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")); }
            });
        }
        /** Google Maps with its live traffic layer, centred here when the position is known. */
        @JavascriptInterface public void traffic() {
            JSONObject f = hub.fix();
            String at = f.has("lat") ? "&center=" + f.optDouble("lat") + "%2C" + f.optDouble("lon") + "&zoom=14" : "";
            open(Intent.ACTION_VIEW, "https://www.google.com/maps/@?api=1&map_action=map&layer=traffic" + at, "geo:0,0");
        }
        @JavascriptInterface public String fix() { return hub.fix().toString(); }
        @JavascriptInterface public void gpsLive(boolean on) { wantGps = on; hub.uiGps(on && granted("loc")); }
        @JavascriptInterface public void immersive(final boolean on) {
            runOnUiThread(new Runnable() { @Override public void run() { immersive = on; bars(); } });
        }
        private void open(final String action, final String uri, final String fallback) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (action.equals(Intent.ACTION_VIEW)) hub.showBubble();
                    try { startActivity(new Intent(action, Uri.parse(uri))); }
                    catch (RuntimeException e) {
                        try { if (fallback == null) throw e; startActivity(new Intent(action, Uri.parse(fallback))); }
                        catch (RuntimeException e2) { toast("No app on this phone can do that"); }
                    }
                }
            });
        }
        @JavascriptInterface public void navigate(String place) {
            open(Intent.ACTION_VIEW, "google.navigation:q=" + Uri.encode(place), "geo:0,0?q=" + Uri.encode(place));
        }
        /** Opens the dialler with the number filled in. The driver presses call, so no phone permission is needed. */
        @JavascriptInterface public void dial(String number) { open(Intent.ACTION_DIAL, "tel:" + Uri.encode(number), null); }
        @JavascriptInterface public void sms(final String number, final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(number))).putExtra("sms_body", text)); }
                    catch (RuntimeException e) { toast("No messaging app found"); }
                }
            });
        }
        @JavascriptInterface public String apps() {
            JSONArray out = new JSONArray();
            PackageManager pm = getPackageManager();
            try {
                for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0))
                    if (!r.activityInfo.packageName.equals(getPackageName()))
                        out.put(new JSONObject().put("pkg", r.activityInfo.packageName).put("name", String.valueOf(r.loadLabel(pm))));
            } catch (JSONException ignored) { }
            return out.toString();
        }
        @JavascriptInterface public String appIcon(String pkg) {
            try {
                Drawable d = getPackageManager().getApplicationIcon(pkg);
                Bitmap b = Bitmap.createBitmap(112, 112, Bitmap.Config.ARGB_8888);
                d.setBounds(0, 0, 112, 112);
                d.draw(new Canvas(b));
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.PNG, 100, o);
                return "data:image/png;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
            } catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public void launchApp(final String pkg) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
                    if (i == null) { toast("That app is not installed"); return; }
                    hub.showBubble();
                    launchSafe(i);
                }
            });
        }
        @JavascriptInterface public boolean isHome() {
            return getPackageManager().getComponentEnabledSetting(home()) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
        }
        @JavascriptInterface public void setHome(final boolean on) {
            getPackageManager().setComponentEnabledSetting(home(), on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                    : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
            if (on) runOnUiThread(new Runnable() { @Override public void run() { launchSafe(new Intent(Settings.ACTION_HOME_SETTINGS)); } });
        }
        private ComponentName home() { return new ComponentName(MainActivity.this, "app.gaadipulse.android.Home"); }

        @JavascriptInterface public void remind(String json) { Reminders.schedule(MainActivity.this, json); }

        private JSONArray array(String s) { try { return new JSONArray(s); } catch (JSONException e) { return new JSONArray(); } }
    }
}
