package app.gaadipulse.android;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import app.gaadipulse.obd.DemoTransport;
import app.gaadipulse.obd.ObdSession;
import app.gaadipulse.obd.Transport;
import app.gaadipulse.trip.TripRecorder;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Map;

/** One per process. Holds the adapter session and the trip so both outlive the screen. */
final class Hub implements TripRecorder.Sink, LocationListener {
    interface Ui { void event(String type, JSONObject data); }

    private static Hub instance;

    static synchronized Hub get(Context c) {
        if (instance == null) instance = new Hub(c.getApplicationContext());
        return instance;
    }

    final Context app;
    final Store store;
    final TripRecorder trip = new TripRecorder(this);
    final DriveAids aids;
    final Bubble bubble;
    private volatile long speedAt;
    private volatile Double shownSpeed;
    private volatile boolean uiGps;
    private volatile Location lastFix;
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile Ui ui;
    private volatile ObdSession session;
    private volatile JSONObject config = new JSONObject();
    private JSONArray wanted = new JSONArray(), customs = new JSONArray();
    private volatile String state = "off", message = "";
    private volatile Map<String, Double> live = new HashMap<String, Double>();
    private volatile boolean demo;
    private boolean gpsOn, ticking, speedOnly;
    /** Set when the user ends a trip with the engine on, so it does not restart at once. */
    private volatile boolean endedByUser;
    private long lastUi, lastCheckpoint, demoAt;
    private double demoLat, demoLon;
    private final Map<String, Long> alerted = new HashMap<String, Long>();

    private Hub(Context c) {
        app = c;
        store = new Store(c);
        aids = new DriveAids(c);
        bubble = new Bubble(c);
        recover();
    }

    void attach(Ui u) { ui = u; }
    void detach(Ui u) { if (ui == u) ui = null; }

    void post(final String type, final JSONObject data) {
        main.post(new Runnable() {
            @Override public void run() { Ui u = ui; if (u != null) u.event(type, data); }
        });
    }

    // ---- adapter -------------------------------------------------------------------------

    synchronized void connect(final JSONObject cfg) {
        disconnect();
        final String type = cfg.optString("type"), addr = cfg.optString("addr");
        demo = type.equals("demo");
        final Filter filter = new Filter();
        final ObdSession s = new ObdSession(new ObdSession.Factory() {
            @Override public Transport create() {
                if (type.equals("demo")) return new DemoTransport();
                if (type.equals("wifi")) return new WifiTransport(app, cfg.optString("host", "192.168.0.10"), cfg.optInt("port", 35000));
                if (type.equals("ble")) return new BleTransport(app, addr);
                return new ClassicTransport(addr);
            }
        }, filter);
        session = s;
        filter.owner = s;
        applyConfig();
        s.setWanted(wanted);
        s.setCustom(customs);
        s.speedOnly = speedOnly;
        s.start();
        ensureService();
    }

    /** Drops late callbacks from a session that has already been replaced. */
    private final class Filter implements ObdSession.Listener {
        volatile ObdSession owner;
        private boolean stale() { return owner != null && owner != session; }
        @Override public void onStatus(String s, String m) { if (!stale()) Hub.this.onStatus(s, m); }
        @Override public void onLive(long t, Map<String, Double> v) { if (!stale()) Hub.this.onLive(t, v); }
        @Override public void onReply(String id, JSONObject d, String e) { Hub.this.onReply(id, d, e); }
    }

    synchronized void disconnect() {
        ObdSession s = session;
        session = null;
        if (s != null) {
            s.shutdown();
            if (trip.active && (!trip.manual || trip.demo)) trip.finish(System.currentTimeMillis());
            onStatus("off", "");
        }
    }

    synchronized void wanted(JSONArray keys) { wanted = keys; if (session != null) session.setWanted(keys); }
    synchronized void customs(JSONArray list) { customs = list; if (session != null) session.setCustom(list); }
    synchronized void speedOnly(boolean on) { speedOnly = on; if (session != null) session.speedOnly = on; }

    synchronized void configure(final JSONObject c) {
        config = c;
        applyConfig();
        main.post(new Runnable() { @Override public void run() { aids.voice(c.optBoolean("voice"), c.optInt("boost")); } });
    }

    /** The screen wants GPS speed. Only while it is visible; trips ask for GPS on their own. */
    void uiGps(boolean on) {
        uiGps = on;
        main.post(new Runnable() { @Override public void run() {
            gps(needGps());
            if (!uiGps && !busy()) aids.speed(0, 0);     // nothing left to lower it later
        } });
    }

    private boolean needGps() { return trip.active && !trip.demo || (uiGps || bubble.shown()) && !demoRunning(); }

    /** Call on the main thread while the app is still in front, just before another app opens. */
    void showBubble() {
        if (config.optBoolean("bubble") && bubble.show()) { ensureService(); gps(needGps()); }
    }

    void hideBubble() { bubble.hide(); gps(needGps()); }
    private boolean demoRunning() { return demo && session != null; }

    JSONObject fix() {
        Location l = lastFix;
        JSONObject o = new JSONObject();
        if (l == null || System.currentTimeMillis() - l.getTime() > 600000) return o;
        try { o.put("lat", l.getLatitude()).put("lon", l.getLongitude()); } catch (JSONException ignored) { }
        return o;
    }

    private void applyConfig() {
        ObdSession s = session;
        String fuel = config.optString("fuel", "petrol");
        if (s != null) {
            s.fuel.fuel = fuel;
            s.fuel.cc = config.optDouble("cc", 1200);
            s.fuel.calibration = config.optDouble("cal", 1);
        }
        if (trip.active) return;            // a drive belongs to the vehicle it started with
        trip.vehicleId = config.optString("vid");
        trip.unit = fuel.equals("cng") ? "kg" : "L";
        trip.pricePerUnit = config.optDouble("price", 0);
    }

    void request(String id, String kind, String arg) {
        ObdSession s = session;
        if (s == null) onReply(id, null, "Connect the adapter first");
        else s.request(id, kind, arg);
    }

    void onStatus(String st, String m) {
        state = st;
        message = m;
        if (!st.equals("ready")) endedByUser = false;
        if (!st.equals("ready")) live = new HashMap<String, Double>();
        if (st.equals("error")) synchronized (this) { session = null; }
        post("status", status());
        refreshNotification();
    }

    JSONObject status() {
        try {
            ObdSession s = session;
            JSONObject o = new JSONObject().put("state", state).put("message", message).put("demo", demo);
            JSONArray sup = new JSONArray();
            if (s != null) for (String k : s.supported()) sup.put(k);
            return o.put("supported", sup);
        } catch (JSONException e) { return new JSONObject(); }
    }

    void onLive(long t, Map<String, Double> v) {
        live = v;
        Double revs = v.get("0C"), kmh = v.get("0D");
        if ((revs == null || revs < 300) && (kmh == null || kmh < 3)) endedByUser = false;
        if (trip.active || !endedByUser && config.optBoolean("autoTrip", true)) {
            if (!trip.active) { applyConfig(); trip.demo = demo; }
            trip.onObd(t, v.get("0D"), v.get("0C"), v.get("FUEL"), v.get("05"));
            if (demo && trip.active) demoGps(t, v.get("0D"));
        }
        alerts(v);
        if (t - lastUi < 110 && !speedOnly) return;
        lastUi = t;
        postLive(t, v);
    }

    private void postLive(long t, Map<String, Double> v) {
        try {
            JSONObject vals = new JSONObject();
            for (Map.Entry<String, Double> e : v.entrySet()) {
                double d = e.getValue();
                if (!Double.isNaN(d) && !Double.isInfinite(d)) vals.put(e.getKey(), Math.round(d * 1000) / 1000.0);
            }
            post("live", new JSONObject().put("t", t).put("v", vals));
        } catch (JSONException ignored) { }
    }

    void onReply(String id, JSONObject d, String err) {
        try {
            JSONObject o = new JSONObject().put("id", id);
            if (err != null) o.put("error", err); else o.put("data", d);
            post("reply", o);
        } catch (JSONException ignored) { }
    }

    private void alerts(Map<String, Double> v) {
        Double cool = v.get("05"), volt = v.get("VBAT"), rpm = v.get("0C"), speed = v.containsKey("0D") ? v.get("0D") : v.get("GPS");
        if (speed != null) { shownSpeed = speed; speedAt = System.currentTimeMillis(); }
        if (speed != null) aids.speed(speed, demo ? 0 : config.optInt("volume"));
        double cMax = config.optDouble("coolantMax", 110), sMax = config.optDouble("speedMax", 0), vMin = config.optDouble("voltMin", 12.4);
        if (cool != null && cool >= cMax) alert("coolant", "Engine is overheating: " + Math.round(cool) + " °C. Stop when it is safe.", 600000);
        if (volt != null && rpm != null && rpm > 1000 && volt < vMin) alert("volt", "Battery is not charging: " + volt + " V", 600000);
        if (sMax > 0 && speed != null && speed > sMax) alert("speed", "Over your " + Math.round(sMax) + " km/h limit", 30000);
    }

    private void alert(String key, String text, long quietMs) {
        long now = System.currentTimeMillis();
        Long l = alerted.get(key);
        if (l != null && now - l < quietMs) return;
        alerted.put(key, now);
        boolean spoken = config.optBoolean("voice") && aids.speak(text);
        if (!spoken && config.optBoolean("sound", true)) {
            try {
                final ToneGenerator g = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 90);
                g.startTone(ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD, 900);
                main.postDelayed(new Runnable() { @Override public void run() { g.release(); } }, 1500);
            } catch (RuntimeException ignored) { }
        }
        try { post("alert", new JSONObject().put("key", key).put("text", text)); } catch (JSONException ignored) { }
    }

    // ---- trips ---------------------------------------------------------------------------

    void startTrip() {
        if (!trip.active) { applyConfig(); trip.demo = demo && session != null; }
        trip.begin(System.currentTimeMillis(), true);
        ensureService();
    }

    void stopTrip() { endedByUser = true; trip.finish(System.currentTimeMillis()); post("trip", new JSONObject()); }

    @Override public void saved(JSONObject summary, JSONArray points) {
        String id = summary.optString("id");
        store.save("trip_" + id, points.toString());
        JSONArray all = trips();
        all.put(summary);
        store.save("trips", all.toString());
        store.delete("active");
        post("tripSaved", summary);
    }

    JSONArray trips() {
        try { return new JSONArray(store.load("trips")); } catch (JSONException e) { return new JSONArray(); }
    }

    /** A drive that was cut short because Android or the user killed the app. */
    private void recover() {
        try {
            String s = store.load("active");
            if (s.isEmpty()) return;
            JSONObject o = new JSONObject(s);
            if (o.getJSONObject("summary").optDouble("km") >= 0.1) saved(o.getJSONObject("summary"), o.getJSONArray("points"));
        } catch (JSONException ignored) { }
        store.delete("active");
    }

    private void demoGps(long t, Double kmh) {
        if (kmh == null || t - demoAt < 1000) return;
        double dt = demoAt == 0 || t - demoAt > 5000 ? 0 : (t - demoAt) / 1000.0;
        if (demoAt == 0) { demoLat = 18.95; demoLon = 72.81; }
        demoAt = t;
        double h = t / 1000 % 400 / 400.0 * 2 * Math.PI + 0.6 * Math.sin(t / 20000.0), m = kmh / 3.6 * dt;
        demoLat += m * Math.cos(h) / 111320;
        demoLon += m * Math.sin(h) / 105300;
        trip.onGps(t, demoLat, demoLon, kmh, 5);
    }

    boolean hasLocation() {
        return app.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void gps(boolean on) {
        if (on == gpsOn) return;
        LocationManager lm = (LocationManager) app.getSystemService(Context.LOCATION_SERVICE);
        try {
            if (on) {
                if (!hasLocation() || lm.getProvider(LocationManager.GPS_PROVIDER) == null) return;
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
            } else lm.removeUpdates(this);
            gpsOn = on;
        } catch (RuntimeException ignored) { }
    }

    @Override public void onLocationChanged(Location l) {
        long now = System.currentTimeMillis();
        if (l.hasAccuracy() && l.getAccuracy() > 60) return;             // too vague: a tunnel or a poor head-unit aerial
        double kmh = l.hasSpeed() ? l.getSpeed() * 3.6 : 0;
        if (kmh > 300) return;
        if (kmh < 2) kmh = 0;                                             // drift while standing still
        lastFix = l;
        trip.onGps(now, l.getLatitude(), l.getLongitude(), kmh, l.hasAccuracy() ? l.getAccuracy() : 20);
        if (!state.equals("ready")) {
            Map<String, Double> v = new HashMap<String, Double>(live);
            v.put("GPS", kmh);
            if (l.hasBearing() && kmh > 5) v.put("HEAD", (double) l.getBearing());
            alerts(v);
            postLive(now, v);
        }
    }

    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            long now = System.currentTimeMillis();
            boolean was = trip.active;
            trip.tick(now);
            gps(needGps());
            if (trip.active) {
                post("trip", trip.summary(now));
                if (now - lastCheckpoint > 30000 && !trip.demo) {
                    lastCheckpoint = now;
                    try {
                        store.save("active", new JSONObject().put("summary", trip.summary(now)).put("points", trip.points()).toString());
                    } catch (JSONException ignored) { }
                }
            } else {
                if (was) post("trip", new JSONObject());
                if (now - lastCheckpoint < 60000) { store.delete("active"); lastCheckpoint = 0; }
            }
            if (now / 1000 % 5 == 0) refreshNotification();
            if (bubble.shown()) {
                double max = config.optDouble("speedMax", 0);
                Double s = now - speedAt < 6000 ? shownSpeed : null;
                bubble.set(s, s != null && max > 0 && s > max);
            }
            if (!busy()) {
                ticking = false;
                aids.speed(0, 0);
                app.stopService(new Intent(app, CarService.class));
            } else main.postDelayed(this, 1000);
        }
    };

    boolean busy() { return session != null || trip.active || bubble.shown(); }

    void ensureService() {
        main.post(new Runnable() {
            @Override public void run() {
                Compat.startForegroundService(app, new Intent(app, CarService.class));
                if (!ticking) { ticking = true; main.postDelayed(tick, 1000); }
            }
        });
    }

    /** What the ongoing notification says. */
    String headline() {
        if (trip.active) {
            JSONObject s = trip.summary(System.currentTimeMillis());
            return "Recording trip: " + s.optDouble("km") + " km";
        }
        if (state.equals("ready")) return "Connected to the car";
        if (state.equals("waiting")) return "Adapter connected, ignition off";
        return "Connecting to the adapter";
    }

    private void refreshNotification() { CarService.refresh(this); }
}
