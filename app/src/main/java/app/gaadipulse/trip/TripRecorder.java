package app.gaadipulse.trip;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Accumulates one drive from OBD and GPS samples. No Android dependencies. */
public class TripRecorder {
    public interface Sink { void saved(JSONObject summary, JSONArray points); }

    public static final long END_AFTER_MS = 90000;
    private final Sink sink;
    public boolean active, manual, demo;
    public String vehicleId = "", unit = "L";
    public double pricePerUnit;

    private long start, lastObd, lastSpeedAt, lastGps, lastPoint, lastRunning, movingMs, idleMs;
    private double km, fuel, maxSpeed, maxRpm, maxCoolant, lastSpeed;
    private double lat = Double.NaN, lon, pLat = Double.NaN, pLon;
    private double accelRef; private long accelAt;
    private int hardAccel, hardBrake;
    private boolean hasFuel, hasObd;
    private JSONArray points = new JSONArray();

    public TripRecorder(Sink s) { sink = s; }

    public synchronized void begin(long t, boolean manualStart) {
        if (active) { manual |= manualStart; return; }
        active = true; manual = manualStart;
        start = lastRunning = lastPoint = t;
        lastObd = lastSpeedAt = lastGps = accelAt = 0;
        movingMs = idleMs = 0;
        km = fuel = maxSpeed = maxRpm = maxCoolant = lastSpeed = 0;
        hardAccel = hardBrake = 0;
        hasFuel = hasObd = false;
        lat = pLat = Double.NaN;
        points = new JSONArray();
    }

    /** Any argument may be null when the car does not report it. */
    public synchronized void onObd(long t, Double speed, Double rpm, Double fuelPerHour, Double coolant) {
        boolean engineOn = rpm != null && rpm > 300 || speed != null && speed > 3;      // hybrids and EVs move at 0 rpm
        if (!active) {
            if (!engineOn) return;
            begin(t, false);
        }
        if (engineOn) lastRunning = t;
        hasObd = true;
        long dt = lastObd == 0 ? 0 : t - lastObd;
        lastObd = t;
        if (dt > 0 && dt < 10000) {
            if (speed != null) km += (lastSpeed + speed) / 2 * dt / 3600000.0;
            if (fuelPerHour != null) { fuel += fuelPerHour * dt / 3600000.0; hasFuel = true; }
            if (speed != null && speed > 1) movingMs += dt; else if (engineOn) idleMs += dt;
        }
        if (speed != null) { motion(t, speed); lastSpeed = speed; maxSpeed = Math.max(maxSpeed, speed); }
        if (rpm != null) maxRpm = Math.max(maxRpm, rpm);
        if (coolant != null) maxCoolant = Math.max(maxCoolant, coolant);
        point(t);
    }

    public synchronized void onGps(long t, double la, double lo, double kmh, double accuracy) {
        if (!active || accuracy > 40) return;
        boolean obdFresh = hasObd && t - lastObd < 5000;
        if (!obdFresh) {
            long dt = lastGps == 0 ? 0 : t - lastGps;
            if (!Double.isNaN(lat) && dt > 0) {
                double d = distance(lat, lon, la, lo);
                if (kmh > 3 && d / (dt / 3600000.0) < 250) km += d;
            }
            if (dt > 0 && dt < 10000) { if (kmh > 3) movingMs += dt; else idleMs += dt; }
            motion(t, kmh);
            lastSpeed = kmh;
            maxSpeed = Math.max(maxSpeed, kmh);
            if (kmh > 3) lastRunning = t;
        }
        lat = la; lon = lo; lastGps = t;
        point(t);
    }

    private void motion(long t, double v) {
        if (accelAt == 0) { accelAt = t; accelRef = v; return; }
        long dt = t - accelAt;
        if (dt < 1000) return;
        double g = (v - accelRef) / 3.6 / (dt / 1000.0) / 9.81;
        if (dt < 3000) { if (g > 0.35) hardAccel++; if (g < -0.40) hardBrake++; }
        accelAt = t; accelRef = v;
    }

    private void point(long t) {
        if (points.length() > 0 && t - lastPoint < 5000) return;
        if (points.length() > 20000) return;
        lastPoint = t;
        try {
            JSONArray p = new JSONArray().put((t - start) / 1000).put(Math.round(lastSpeed));
            if (!Double.isNaN(lat) && t - lastGps < 15000) p.put(Math.round(lat * 1e6) / 1e6).put(Math.round(lon * 1e6) / 1e6);
            points.put(p);
        } catch (Exception ignored) { }
    }

    /** Call about once a second so a trip can end after the engine goes quiet. */
    public synchronized void tick(long now) {
        if (active && !manual && now - lastRunning > END_AFTER_MS) finish(lastRunning);
    }

    public synchronized JSONObject summary(long end) {
        try {
            JSONObject o = new JSONObject();
            o.put("id", String.valueOf(start)).put("vid", vehicleId).put("start", start).put("end", end);
            o.put("km", r(km, 2)).put("movingS", movingMs / 1000).put("idleS", idleMs / 1000);
            o.put("max", Math.round(maxSpeed)).put("maxRpm", Math.round(maxRpm)).put("hardAccel", hardAccel).put("hardBrake", hardBrake);
            if (maxCoolant > 0) o.put("maxCoolant", Math.round(maxCoolant));
            if (hasFuel) {
                o.put("fuel", r(fuel, 3)).put("unit", unit);
                if (pricePerUnit > 0) o.put("cost", r(fuel * pricePerUnit, 1));
            }
            if (!Double.isNaN(lat)) o.put("endLat", lat).put("endLon", lon);
            o.put("source", hasObd ? "obd" : "gps");
            if (demo) o.put("demo", true);
            return o;
        } catch (JSONException e) { throw new RuntimeException(e); }
    }

    public synchronized JSONArray points() { return points; }

    public synchronized void finish(long end) {
        if (!active) return;
        active = false;
        if (km < 0.1) return;                 // engine started and stopped, or parked with GPS drift
        sink.saved(summary(end), points);
    }

    private static double r(double v, int d) { double m = Math.pow(10, d); return Math.round(v * m) / m; }

    static double distance(double a, double b, double c, double d) {
        double p = Math.PI / 180, x = Math.sin((c - a) * p / 2), y = Math.sin((d - b) * p / 2);
        return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * p) * Math.cos(c * p) * y * y));
    }
}
