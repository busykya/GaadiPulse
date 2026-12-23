package app.gaadipulse.obd;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.LinkedBlockingQueue;

/** Owns the adapter for as long as the user wants to be connected: connect, poll, recover. */
public class ObdSession extends Thread {
    public interface Factory { Transport create(); }

    public interface Listener {
        /** connecting | waiting (adapter ok, ignition off) | ready | retry | error | off */
        void onStatus(String state, String message);
        void onLive(long ms, Map<String, Double> values);
        void onReply(String id, JSONObject data, String error);
    }

    private static final class Request {
        final String id, kind, arg;
        Request(String id, String kind, String arg) { this.id = id; this.kind = kind; this.arg = arg; }
    }

    private static final class Custom { String key, cmd, formula, header; long last; int fails; }

    private final Factory factory;
    private final Listener listener;
    private final LinkedBlockingQueue<Request> requests = new LinkedBlockingQueue<Request>();
    private volatile boolean running = true;
    private volatile Set<String> wanted = new HashSet<String>();
    private volatile List<Custom> customs = new ArrayList<Custom>();
    private volatile Transport current;
    /** Poll road speed only, for the acceleration timer. */
    public volatile boolean speedOnly;
    public final FuelModel fuel = new FuelModel();

    private Elm327 elm;
    private final Map<String, Double> values = new HashMap<String, Double>();
    private final Map<String, Long> last = new HashMap<String, Long>();
    private volatile Set<String> supported = new TreeSet<String>();
    private boolean batching;
    private boolean everReady;
    private Double voltage;
    private long voltageAt;
    public volatile String info = "";

    public ObdSession(Factory f, Listener l) {
        super("obd-session");
        factory = f;
        listener = l;
        setDaemon(true);
    }

    public Set<String> supported() { return supported; }

    public void setWanted(JSONArray keys) {
        Set<String> s = new HashSet<String>();
        for (int i = 0; i < keys.length(); i++) s.add(keys.optString(i));
        wanted = s;
    }

    public void setCustom(JSONArray a) {
        List<Custom> l = new ArrayList<Custom>();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o == null) continue;
            Custom c = new Custom();
            c.key = "X:" + o.optString("id");
            c.cmd = o.optString("cmd").replace(" ", "").toUpperCase();
            c.formula = o.optString("formula", "A");
            c.header = o.optString("header", "").trim().toUpperCase();
            if (c.cmd.matches("01[0-9A-F]{2}|21[0-9A-F]{2}|22[0-9A-F]{4}") && c.header.matches("|[0-9A-F]{3}|[0-9A-F]{6}")) l.add(c);
        }
        customs = l;
    }

    public void request(String id, String kind, String arg) { requests.offer(new Request(id, kind, arg)); }

    public void shutdown() {
        running = false;
        Transport t = current;
        if (t != null) t.close();
        interrupt();
    }

    @Override public void run() {
        int attempts = 0;
        while (running) {
            Transport io = factory.create();
            current = io;
            try {
                listener.onStatus("connecting", attempts == 0 ? "Connecting to the adapter" : "Reconnecting");
                io.open();
                elm = new Elm327(io);
                elm.init();
                info = elm.version;
                attempts = 0;
                drive();
            } catch (IOException e) {
                if (running) {
                    attempts++;
                    failPending(e.getMessage());
                    if (attempts >= (everReady ? 30 : 3)) {
                        listener.onStatus("error", e.getMessage());
                        running = false;
                    } else {
                        listener.onStatus("retry", e.getMessage());
                        sleepQuiet(everReady ? 10000 : 2500);
                    }
                }
            } catch (RuntimeException e) {
                listener.onStatus("error", "Unexpected reply from the adapter: " + e.getMessage());
                running = false;
            } finally {
                io.close();
            }
        }
        failPending("Not connected");
        listener.onStatus("off", "");
    }

    private void drive() throws IOException {
        long quietSince = System.currentTimeMillis();
        while (running) {
            try {
                elm.connectVehicle();
            } catch (Elm327.NoData e) {
                if (System.currentTimeMillis() - quietSince > 20 * 60000L) {      // spare the car and phone batteries
                    running = false;
                    listener.onStatus("error", "Disconnected after 20 minutes with the ignition off");
                    return;
                }
                values.clear();
                readVoltage(0);
                emit();
                listener.onStatus("waiting", "Adapter connected. Switch the ignition on to read the car.");
                failPending("Switch the ignition on first");
                for (int i = 0; i < 20 && running && requests.isEmpty(); i++) sleepQuiet(250);
                continue;
            }
            readSupported();
            detectBatching();
            info = elm.version + " · " + Diagnostics.protocolName(elm.protocol);
            everReady = true;
            listener.onStatus("ready", info);
            poll();
            quietSince = System.currentTimeMillis();
        }
    }

    private void readSupported() throws IOException {
        Set<String> s = new TreeSet<String>();
        for (int base = 0; base <= 0xC0; base += 32) {
            boolean more = false;
            try {
                for (int[] m : elm.query("01" + Pids.key(base), 5000)) {
                    if (m.length < 6 || m[0] != 0x41 || m[1] != base) continue;
                    for (int bit = 0; bit < 32; bit++)
                        if ((m[2 + bit / 8] & (0x80 >> (bit % 8))) != 0) {
                            if (bit == 31) more = true;
                            else s.add(Pids.key(base + bit + 1));
                        }
                }
            } catch (Elm327.NoData e) { break; }
            if (!more) break;
        }
        supported = s;
    }

    /** CAN cars can return several parameters per request, but not every clone adapter copes. */
    private void detectBatching() throws IOException {
        batching = false;
        if (!elm.isCan() || !supported.contains("0C") || !supported.contains("0D") || !supported.contains("05")) return;
        try {
            Map<String, Double> got = new HashMap<String, Double>();
            decode(elm.query("010C0D05", 3000), new String[]{"0C", "0D", "05"}, got);
            batching = got.size() == 3;
        } catch (Elm327.NoData e) { batching = false; }
    }

    private static void decode(List<int[]> msgs, String[] keys, Map<String, Double> out) {
        Set<String> asked = new HashSet<String>(java.util.Arrays.asList(keys));
        for (int[] m : msgs) {
            if (m.length < 3 || m[0] != 0x41) continue;
            int i = 1;
            while (i < m.length) {
                String k = Pids.key(m[i]);
                Pids.Pid p = Pids.get(k);
                if (p == null || !asked.contains(k) || i + p.len > m.length - 1) {
                    break;                                    // padding or an unknown item: stop here
                }
                int[] d = new int[p.len];
                System.arraycopy(m, i + 1, d, 0, p.len);
                if (!out.containsKey(k)) out.put(k, Expr.eval(p.formula, d));   // first ECU wins
                i += 1 + p.len;
            }
        }
    }

    private void poll() throws IOException {
        int silent = 0;
        while (running) {
            Request r = requests.poll();
            if (r != null) { serve(r); continue; }
            long now = System.currentTimeMillis();
            List<String> plan = plan(now);
            if (plan.isEmpty()) { sleepQuiet(300); plan.add("0C"); }
            boolean any = false;
            int step = batching ? 6 : 1;
            for (int i = 0; i < plan.size() && running; i += step) {
                List<String> part = plan.subList(i, Math.min(plan.size(), i + step));
                StringBuilder cmd = new StringBuilder("01");
                for (String k : part) { cmd.append(k); last.put(k, now); }
                Map<String, Double> got = new HashMap<String, Double>();
                try {
                    decode(elm.query(cmd.toString(), 2500), part.toArray(new String[0]), got);
                } catch (Elm327.NoData e) {
                    if (e.getMessage().equals("Mixed reply")) batching = false;
                }
                if (!got.isEmpty()) any = true;
                for (String k : part) if (!got.containsKey(k)) values.remove(k);
                values.putAll(got);
            }
            if (any && !speedOnly) pollCustom(now);
            silent = any ? 0 : silent + 1;
            if (silent >= 4) {
                values.clear();
                emit();
                return;                      // ignition switched off: drive() waits for it
            }
            if (!speedOnly) readVoltage(5000);
            if (any) emit();
        }
    }

    /** Speed and rpm every cycle, the rest in rotation, slow-moving values every few seconds. */
    private List<String> plan(long now) {
        List<String> out = new ArrayList<String>();
        if (speedOnly && supported.contains("0D")) { out.add("0D"); return out; }
        Set<String> want = new TreeSet<String>(wanted);
        String[] base = {"0C", "0D", "05", "5E"};
        for (String b : base) want.add(b);
        if (!supported.contains("5E")) {
            if (supported.contains("10")) want.add("10"); else { want.add("0B"); want.add("0F"); }
            want.add("44"); want.add("04");
        }
        if (want.contains("BOOST")) { want.add("0B"); want.add("33"); }
        final List<String> rest = new ArrayList<String>();
        for (String k : want) {
            Pids.Pid p = Pids.get(k);
            if (p == null || !supported.contains(k)) continue;
            if (k.equals("0C") || k.equals("0D")) { out.add(k); continue; }
            long age = now - (last.containsKey(k) ? last.get(k) : 0L);
            if (!p.slow || age > 4000) rest.add(k);
        }
        java.util.Collections.sort(rest, new java.util.Comparator<String>() {
            @Override public int compare(String a, String b) {
                long x = last.containsKey(a) ? last.get(a) : 0L, y = last.containsKey(b) ? last.get(b) : 0L;
                return x < y ? -1 : x > y ? 1 : a.compareTo(b);
            }
        });
        int room = batching ? 4 : 2;
        for (int i = 0; i < rest.size() && i < room; i++) out.add(rest.get(i));
        return out;
    }

    private void pollCustom(long now) throws IOException {
        Custom pick = null;
        for (Custom c : customs)
            if (wanted.contains(c.key) && c.fails < 5 && now - c.last > 1000 && (pick == null || c.last < pick.last)) pick = c;
        if (pick == null) return;
        pick.last = now;
        try {
            elm.setHeader(pick.header);
            int skip = pick.cmd.length() / 2;
            Double v = null;
            for (int[] m : elm.query(pick.cmd, 2500)) {
                if (m.length <= skip || m[0] != Integer.parseInt(pick.cmd.substring(0, 2), 16) + 0x40) continue;
                int[] d = new int[m.length - skip];
                System.arraycopy(m, skip, d, 0, d.length);
                v = Expr.eval(pick.formula, d);
                break;
            }
            if (v == null) pick.fails++; else { values.put(pick.key, v); pick.fails = 0; }
        } catch (Elm327.NoData e) {
            pick.fails++; values.remove(pick.key);
        } catch (IllegalArgumentException e) {
            pick.fails = 99; values.remove(pick.key);
        } finally {
            elm.setHeader("");
        }
    }

    private void readVoltage(long every) throws IOException {
        long now = System.currentTimeMillis();
        if (now - voltageAt < every) return;
        voltageAt = now;
        voltage = elm.voltage();
    }

    private void emit() {
        Map<String, Double> v = new LinkedHashMap<String, Double>(values);
        if (voltage != null) v.put("VBAT", voltage);
        else if (values.containsKey("42")) v.put("VBAT", values.get("42"));
        if (v.containsKey("0B")) v.put("BOOST", (v.get("0B") - (v.containsKey("33") ? v.get("33") : 101.3)) / 100);
        if (!speedOnly) {
            Double f = fuel.rate(v);
            if (f != null) {
                v.put("FUEL", f);
                Double s = v.get("0D");
                if (s != null && s >= 5 && f > 0.05) v.put("ECON", Math.min(99, s / f));
            }
        }
        listener.onLive(System.currentTimeMillis(), v);
    }

    private void serve(Request r) throws IOException {
        Diagnostics d = new Diagnostics(elm);
        try {
            JSONObject o;
            if (r.kind.equals("codes")) o = d.readCodes();
            else if (r.kind.equals("freeze")) o = d.freezeFrame();
            else if (r.kind.equals("info")) o = d.vehicleInfo();
            else if (r.kind.equals("raw")) o = d.raw(r.arg);
            else if (r.kind.equals("clear")) {
                Double rpm = values.get("0C");
                if (rpm != null && rpm > 50 && !(current instanceof DemoTransport)) throw new Elm327.NoData("Turn the engine off first, and leave the ignition on.");
                o = d.clear();
            } else throw new Elm327.NoData("Unknown request");
            listener.onReply(r.id, o, null);
        } catch (Elm327.NoData e) {
            listener.onReply(r.id, null, e.getMessage());
        } catch (JSONException e) {
            listener.onReply(r.id, null, "Could not read the reply");
        } catch (IOException e) {
            listener.onReply(r.id, null, e.getMessage());
            throw e;
        }
    }

    private void failPending(String why) {
        Request r;
        while ((r = requests.poll()) != null) listener.onReply(r.id, null, why);
    }

    private void sleepQuiet(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException e) { /* shutdown() clears running */ }
    }
}
