package app.gaadipulse.obd;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** On-demand services: trouble codes, freeze frame, readiness monitors, vehicle info. */
public final class Diagnostics {
    private final Elm327 elm;

    public Diagnostics(Elm327 elm) { this.elm = elm; }

    public static String dtc(int a, int b) {
        return "" + "PCBU".charAt(a >> 6) + ((a >> 4) & 3)
                + Integer.toHexString(a & 15).toUpperCase() + String.format("%02X", b);
    }

    /** Codes in one reply. CAN replies carry a count byte after the service id; older buses do not. */
    public static List<String> codes(int[] m, int service, boolean can) {
        List<String> out = new ArrayList<String>();
        if (m.length < 1 || m[0] != service + 0x40) return out;
        int i = can ? 2 : 1;
        int max = can && m.length > 1 ? m[1] : 99;
        for (; i + 1 < m.length && out.size() < max; i += 2)
            if (m[i] != 0 || m[i + 1] != 0) out.add(dtc(m[i], m[i + 1]));
        return out;
    }

    public JSONObject readCodes() throws IOException, JSONException {
        JSONObject r = new JSONObject();
        JSONArray list = new JSONArray();
        int[] services = {3, 7, 10};
        String[] kind = {"stored", "pending", "permanent"};
        for (int s = 0; s < 3; s++) {
            Map<String, List<int[]>> rep;
            try {
                rep = elm.queryByEcu("0" + Integer.toHexString(services[s]).toUpperCase(), 6000);
            } catch (Elm327.NoData e) {
                if (s == 0 && !e.getMessage().equals("No data")) throw e;
                continue;     // pending and permanent codes are optional on older cars
            }
            for (Map.Entry<String, List<int[]>> en : rep.entrySet()) {
                Set<String> seen = new LinkedHashSet<String>();
                for (int[] m : en.getValue()) seen.addAll(codes(m, services[s], elm.isCan()));
                for (String c : seen)
                    list.put(new JSONObject().put("code", c).put("kind", kind[s]).put("ecu", en.getKey()));
            }
        }
        r.put("codes", list);
        r.put("monitors", monitors());
        return r;
    }

    public JSONObject monitors() throws IOException, JSONException {
        JSONObject r = new JSONObject();
        int[] m = null;
        for (int[] x : elm.query("0101", 4000)) if (x.length >= 6 && x[0] == 0x41 && x[1] == 1) { m = x; break; }
        if (m == null) throw new Elm327.NoData("The car did not report its monitor status");
        int a = m[2], b = m[3], c = m[4], d = m[5];
        r.put("mil", (a & 0x80) != 0).put("count", a & 0x7F);
        JSONArray l = new JSONArray();
        String[] cont = {"Misfire", "Fuel system", "Components"};
        for (int i = 0; i < 3; i++) if ((b >> i & 1) == 1) mon(l, cont[i], (b >> (i + 4) & 1) == 0);
        boolean diesel = (b & 8) != 0;
        String[] sp = {"Catalyst", "Heated catalyst", "EVAP system", "Secondary air", "Particulate filter",
                "Oxygen sensor", "Oxygen sensor heater", "EGR / VVT"};
        String[] di = {"NMHC catalyst", "NOx / SCR", null, "Boost pressure", null, "Exhaust gas sensor",
                "Particulate filter", "EGR / VVT"};
        for (int i = 0; i < 8; i++) {
            String n = (diesel ? di : sp)[i];
            if (n != null && (c >> i & 1) == 1) mon(l, n, (d >> i & 1) == 0);
        }
        return r.put("list", l);
    }

    private static void mon(JSONArray l, String name, boolean ready) throws JSONException {
        l.put(new JSONObject().put("name", name).put("ready", ready));
    }

    public JSONObject freezeFrame() throws IOException, JSONException {
        JSONObject r = new JSONObject();
        JSONObject vals = new JSONObject();
        r.put("values", vals);
        try {
            for (int[] m : elm.query("020200", 4000))
                if (m.length >= 5 && m[0] == 0x42 && m[1] == 2 && (m[3] != 0 || m[4] != 0)) r.put("code", dtc(m[3], m[4]));
        } catch (Elm327.NoData e) { return r; }
        if (!r.has("code")) return r;
        int[] want = {0x04, 0x05, 0x06, 0x07, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0x10, 0x11, 0x42, 0x46};
        for (int id : want) {
            Pids.Pid p = Pids.get(id);
            try {
                for (int[] m : elm.query("02" + Pids.key(id) + "00", 3000)) {
                    if (m.length < 3 + p.len || m[0] != 0x42 || m[1] != id) continue;
                    int[] d = new int[p.len];
                    System.arraycopy(m, 3, d, 0, p.len);
                    vals.put(Pids.key(id), Expr.eval(p.formula, d));
                    break;
                }
            } catch (Elm327.NoData skip) { /* parameter not stored */ }
        }
        return r;
    }

    public JSONObject vehicleInfo() throws IOException, JSONException {
        JSONObject r = new JSONObject();
        r.put("adapter", elm.version).put("protocol", protocolName(elm.protocol));
        String[][] q = {{"02", "vin"}, {"04", "calibration"}, {"0A", "ecu"}};
        for (String[] x : q) {
            try {
                for (List<int[]> msgs : elm.queryByEcu("09" + x[0], 6000).values()) {
                    StringBuilder sb = new StringBuilder();
                    for (int[] m : msgs) {
                        if (m.length < 4 || m[0] != 0x49) continue;
                        for (int i = 3; i < m.length; i++) if (m[i] >= 32 && m[i] < 127) sb.append((char) m[i]);
                    }
                    String v = sb.toString().trim();
                    if (!v.isEmpty() && !r.has(x[1])) r.put(x[1], v);
                }
            } catch (Elm327.NoData skip) { /* not supported */ }
        }
        Double v = elm.voltage();
        if (v != null) r.put("voltage", v);
        return r;
    }

    public JSONObject clear() throws IOException, JSONException {
        List<String> lines = elm.send("04", 8000);
        for (String l : lines) if (Elm327.clean(l).contains("44")  && !Elm327.clean(l).contains("7F04")) return new JSONObject().put("cleared", true);
        throw new Elm327.NoData("The car refused. Switch the ignition ON with the engine OFF, then try again.");
    }

    /** Terminal: only services that read. Nothing here can write to a control unit. */
    public JSONObject raw(String cmd) throws IOException, JSONException {
        String c = cmd.replace(" ", "").toUpperCase();
        boolean ok = c.matches("(01|02|03|05|06|07|09|0A)([0-9A-F]{2})*[0-9A-F]?") || c.matches("22[0-9A-F]{4}")
                || c.matches("AT(I|RV|DP|DPN|@1|@2)");
        if (!ok) throw new Elm327.NoData("Only read commands are allowed here: services 01-03, 05-07, 09, 0A, 22, and ATI, ATRV, ATDP, ATDPN");
        StringBuilder sb = new StringBuilder();
        for (String l : elm.send(c, 6000)) sb.append(l).append('\n');
        return new JSONObject().put("text", sb.toString().trim());
    }

    public static String protocolName(int p) {
        String[] n = {"Unknown", "SAE J1850 PWM", "SAE J1850 VPW", "ISO 9141-2", "ISO 14230-4 KWP (slow)",
                "ISO 14230-4 KWP (fast)", "CAN 11-bit 500k", "CAN 29-bit 500k", "CAN 11-bit 250k", "CAN 29-bit 250k", "SAE J1939"};
        return p >= 0 && p < n.length ? n[p] : "CAN (user)";
    }
}
