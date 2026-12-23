import app.gaadipulse.obd.*;
import app.gaadipulse.trip.*;
import com.sun.net.httpserver.*;
import org.json.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;

/** Desktop stand-in for Hub: the real engine and trip recorder behind HTTP, for interface tests. */
public class DevServer {
    static final Map<String, String> files = new ConcurrentHashMap<>();
    static final BlockingQueue<String> events = new LinkedBlockingQueue<>();
    static ObdSession s; static JSONObject cfg = new JSONObject(); static JSONArray watch = new JSONArray();
    static final double SCALE = Double.parseDouble(System.getProperty("scale", "1"));
    static final long T0 = System.currentTimeMillis();
    static long now() { return T0 + (long) ((System.currentTimeMillis() - T0) * SCALE); }
    static void ev(String t, Object d) { events.add("[" + JSONObject.quote(t) + "," + d + "]"); }
    static boolean ended; static String state = "off", msg = ""; static long lastUi; static double lat = 18.95, lon = 72.81; static long lastG;
    static JSONObject status() throws Exception { JSONArray a = new JSONArray(); if (s != null) for (String k : s.supported()) a.put(k); return new JSONObject().put("state", state).put("message", msg).put("demo", true).put("supported", a); }
    static final TripRecorder trip = new TripRecorder((sum, pts) -> { try { files.put("trip_" + sum.getString("id"), pts.toString()); files.put("trips", new JSONArray(files.getOrDefault("trips", "[]")).put(sum).toString()); ev("tripSaved", sum); } catch (Exception e) { e.printStackTrace(); } });

    static String call(String m, JSONArray a) throws Exception {
        switch (m) {
            case "load": return files.getOrDefault(a.getString(0), "");
            case "save": files.put(a.getString(0), a.getString(1)); return "true";
            case "trips": return files.getOrDefault("trips", "[]");
            case "saveTrips": files.put("trips", a.getString(0)); return "";
            case "deleteTrip": { JSONArray k = new JSONArray(), l = new JSONArray(files.get("trips")); for (int i = 0; i < l.length(); i++) if (!l.getJSONObject(i).getString("id").equals(a.getString(0))) k.put(l.get(i)); files.put("trips", k.toString()); return ""; }
            case "connect": {
                if (s != null) s.shutdown();
                s = new ObdSession(() -> { DemoTransport d = new DemoTransport(); d.timeScale = SCALE; return d; }, new ObdSession.Listener() {
                    public void onStatus(String st, String mm) { state = st; msg = mm; try { ev("status", status()); } catch (Exception e) { } }
                    public void onLive(long t, Map<String, Double> v) {
                        long n = now(); trip.demo = System.getProperty("real") == null; if (trip.active || !ended) trip.onObd(n, v.get("0D"), v.get("0C"), v.get("FUEL"), v.get("05"));
                        if (v.get("0D") != null && n - lastG > 1000) { double m = v.get("0D") / 3.6 * Math.min(5, (n - lastG) / 1000.0), h = n / 90000.0 + .7 * Math.sin(n / 20000.0); lastG = n; lat += m * Math.cos(h) / 111320; lon += m * Math.sin(h) / 105300; trip.onGps(n, lat, lon, v.get("0D"), 5); }
                        if (System.currentTimeMillis() - lastUi < 110) return; lastUi = System.currentTimeMillis();
                        try { ev("live", new JSONObject().put("t", n).put("v", new JSONObject(v))); if (trip.active) ev("trip", trip.summary(n)); } catch (Exception e) { }
                    }
                    public void onReply(String id, JSONObject d, String e) { try { ev("reply", e != null ? new JSONObject().put("id", id).put("error", e) : new JSONObject().put("id", id).put("data", d)); } catch (Exception x) { } }
                });
                call("configure", new JSONArray().put(cfg.toString())); s.setWanted(watch); s.start(); return ""; }
            case "disconnect": if (s != null) s.shutdown(); s = null; trip.finish(now()); return "";
            case "watch": watch = new JSONArray(a.getString(0)); if (s != null) s.setWanted(watch); return "";
            case "customs": if (s != null) s.setCustom(new JSONArray(a.getString(0))); return "";
            case "configure": cfg = new JSONObject(a.getString(0)); trip.vehicleId = cfg.optString("vid"); trip.pricePerUnit = cfg.optDouble("price"); if (s != null) { s.fuel.fuel = cfg.optString("fuel"); s.fuel.cc = cfg.optDouble("cc"); } return "";
            case "speedOnly": if (s != null) s.speedOnly = a.getBoolean(0); return "";
            case "request": s.request(a.getString(0), a.getString(1), a.getString(2)); return "";
            case "tripStart": trip.begin(now(), true); return "";
            case "tripStop": ended = true; trip.finish(now()); ev("trip", new JSONObject()); return "";
            case "ready": ev("status", status()); return "";
            default: files.put("last_" + m, a.toString()); return "";
        }
    }

    public static void main(String[] x) throws Exception {
        HttpServer h = HttpServer.create(new InetSocketAddress("127.0.0.1", 8099), 0);
        h.setExecutor(Executors.newCachedThreadPool());
        h.createContext("/", e -> {
            String out;
            try {
                String b = new String(e.getRequestBody().readAllBytes(), "UTF-8");
                if (e.getRequestURI().getPath().equals("/events")) { List<String> l = new ArrayList<>(); String f = events.poll(300, TimeUnit.MILLISECONDS); if (f != null) l.add(f); events.drainTo(l); out = "[" + String.join(",", l) + "]"; }
                else { JSONArray r = new JSONArray(b); out = call(r.getString(0), r.getJSONArray(1)); }
            } catch (Exception ex) { ex.printStackTrace(); out = ""; }
            byte[] d = out.getBytes("UTF-8");
            e.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
            e.sendResponseHeaders(200, d.length == 0 ? -1 : d.length); e.getResponseBody().write(d); e.close();
        });
        h.start(); System.out.println("up");
    }
}
