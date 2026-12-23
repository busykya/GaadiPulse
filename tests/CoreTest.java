import app.gaadipulse.obd.*;
import app.gaadipulse.trip.*;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;

/** Runs the protocol engine on a desktop JVM. Args: demo | tcp host port */
public class CoreTest {
    static int bad;
    static void check(String n, boolean ok, Object got) { System.out.println((ok ? "PASS " : "FAIL ") + n + "  " + got); if (!ok) bad++; }

    public static void main(final String[] a) throws Exception {
        if (a[0].equals("demo")) unit();
        final Map<String, Double> live = new ConcurrentHashMap<>();
        final List<String> states = new CopyOnWriteArrayList<>();
        final BlockingQueue<Object[]> replies = new LinkedBlockingQueue<>();
        final int[] n = {0};
        final TripRecorder trip = new TripRecorder((s, p) -> {});
        ObdSession s = new ObdSession(() -> a[0].equals("demo") ? new DemoTransport() : new TcpTransport(a[1], Integer.parseInt(a[2])),
            new ObdSession.Listener() {
                public void onStatus(String st, String m) { states.add(st); System.out.println("  status " + st + " | " + m); }
                public void onLive(long t, Map<String, Double> v) { n[0]++; live.putAll(v); trip.onObd(t, v.get("0D"), v.get("0C"), v.get("FUEL"), v.get("05")); }
                public void onReply(String id, JSONObject d, String e) { replies.add(new Object[]{id, d, e}); }
            });
        s.setWanted(new JSONArray("[\"04\",\"05\",\"0F\",\"11\",\"42\",\"X:1\"]"));
        s.setCustom(new JSONArray("[{\"id\":\"1\",\"cmd\":\"010C\",\"formula\":\"(A*256+B)/4\",\"header\":\"7E0\"}]"));
        s.start();
        for (int i = 0; i < 300 && !states.contains("ready"); i++) Thread.sleep(100);
        check("reaches ready", states.contains("ready"), states);
        int n0 = n[0]; Thread.sleep(6000);
        check("live rate > 2/s", (n[0] - n0) / 6.0 > 2, (n[0] - n0) / 6.0 + "/s");
        check("supported pids", s.supported().contains("0C"), s.supported());
        check("rpm, speed, coolant", live.containsKey("0C") && live.containsKey("0D") && live.containsKey("05"), live);
        for (String k : new String[]{"codes", "freeze", "info", "raw"}) {
            s.request(k, k, "010C");
            Object[] r = replies.poll(20, TimeUnit.SECONDS);
            check(k, r != null && r[1] != null, r == null ? null : r[1] + " " + r[2]);
        }
        s.request("w", "raw", "2E F190 00");
        check("terminal blocks writes", replies.poll(5, TimeUnit.SECONDS)[1] == null, "");
        s.request("c", "clear", "");
        Object[] r = replies.poll(10, TimeUnit.SECONDS);
        check(a[0].equals("demo") ? "demo clear" : "clear refused with engine on", (r[1] == null) != a[0].equals("demo"), r[2]);
        s.shutdown(); s.join(3000);
        check("stops", !s.isAlive(), states.get(states.size() - 1));
        System.exit(bad == 0 ? 0 : 1);
    }

    static void unit() throws Exception {
        check("rpm formula", Expr.eval("(A*256+B)/4", new int[]{0x1A, 0xF8}) == 1726, "");
        check("signed", Expr.eval("signed(A)*2", new int[]{0xFE}) == -4, "");
        boolean threw = false; try { Expr.eval("A+", new int[]{1}); } catch (IllegalArgumentException e) { threw = true; }
        check("bad formula rejected", threw, "");
        for (String[] c : new String[][]{{"01", "71", "P0171"}, {"C1", "00", "U0100"}, {"44", "02", "C0402"}, {"9A", "BC", "B1ABC"}})
            check("dtc " + c[2], Diagnostics.dtc(Integer.parseInt(c[0], 16), Integer.parseInt(c[1], 16)).equals(c[2]), "");
        // two ECUs answering at once, one of them in several frames, interleaved
        Map<String, List<int[]>> h = Elm327.parseHeaders(Arrays.asList("7E8100843030171", "7E9064302C1000700", "7E821030004200000"), true, false);
        check("multi-ECU codes", Diagnostics.codes(h.get("7E8").get(0), 3, true).equals(Arrays.asList("P0171", "P0300", "P0420")) && Diagnostics.codes(h.get("7E9").get(0), 3, true).equals(Arrays.asList("U0100", "P0700")), h.keySet());
        h = Elm327.parseHeaders(Arrays.asList("18DAF110 04 43 01 03 01 AA AA AA"), true, true);
        check("29-bit CAN codes", Diagnostics.codes(h.get("18DAF110").get(0), 3, true).equals(Arrays.asList("P0301")), "");
        h = Elm327.parseHeaders(Arrays.asList("87F11043013300000000 9C".replace(" ", "")), false, false);
        check("KWP codes (no count byte)", Diagnostics.codes(h.get("10").get(0), 3, false).equals(Arrays.asList("P0133")), h.keySet());
        check("SEARCHING text ignored", Elm327.parsePlain(Arrays.asList("SEARCHING...", "41 00 BE 3E B8 13")).size() == 1, "");
        for (final boolean clone : new boolean[]{false, true}) {
            final long t0 = System.currentTimeMillis(); final int[] n = {0}; final boolean[] manual = {false};
            Transport io = new QueueTransport() {
                public void open() { } public void close() { }
                public void write(byte[] d) {
                    String c = new String(d).trim(); n[0]++;
                    if (c.startsWith("ATSP")) manual[0] = c.equals("ATSP6");
                    boolean on = clone ? manual[0] : System.currentTimeMillis() - t0 > 1500;
                    feed(((c.equals("0100") ? on ? "4100BE3EB813" : "UNABLE TO CONNECT" : c.equals("ATDPN") ? "A6" : c.equals("ATZ") ? "ELM327 v1.5" : "OK") + "\r\r>").getBytes());
                }
            };
            Elm327 e = new Elm327(io); e.init(); int tries = 0;
            while (e.protocol == 0 && tries < 20) { tries++; try { e.connectVehicle(); } catch (Elm327.NoData x) { Thread.sleep(200); } }
            check(clone ? "adapter without auto-detect connects" : "late ignition detected", e.protocol == 6 && (!clone || tries == 2), tries + " tries");
        }
        TripRecorder[] t = new TripRecorder[1]; final JSONObject[] out = new JSONObject[1]; final JSONArray[] pts = new JSONArray[1];
        t[0] = new TripRecorder((s, p) -> { out[0] = s; pts[0] = p; });
        long ms = 1700000000000L;
        for (int i = 0; i <= 600; i++, ms += 1000) { t[0].onObd(ms, 60.0, 2000.0, 4.0, 90.0); t[0].onGps(ms, 19 + i * 0.00015, 72.8, 60, 5); }
        for (int i = 0; i < 100; i++, ms += 1000) { t[0].onObd(ms, 0.0, 0.0, 0.0, 88.0); t[0].tick(ms); }
        check("10 min at 60 km/h = 10 km", out[0] != null && Math.abs(out[0].getDouble("km") - 10) < 0.05, out[0]);
        check("fuel 0.667 L", Math.abs(out[0].getDouble("fuel") - 0.667) < 0.01, "");
        check("gps points", pts[0].length() > 100 && pts[0].getJSONArray(5).length() == 4, pts[0].length());
        TripRecorder g = new TripRecorder((s, p) -> out[0] = s); g.begin(ms, true);
        for (int i = 0; i <= 300; i++, ms += 1000) g.onGps(ms, 19 + i * 0.00015, 72.8, 60, 5);
        g.finish(ms);
        check("GPS-only trip ~5 km", Math.abs(out[0].getDouble("km") - 5) < 0.1, out[0].getDouble("km"));
        FuelModel f = new FuelModel(); Map<String, Double> v = new HashMap<>(); v.put("0C", 800.0); v.put("0B", 32.0); v.put("0F", 40.0);
        check("idle fuel 1.2L petrol 0.4-1.0 L/h", f.rate(v) > 0.4 && f.rate(v) < 1.0, f.rate(v));
    }
}
