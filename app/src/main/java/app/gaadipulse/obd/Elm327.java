package app.gaadipulse.obd;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Speaks the ELM327 command set and turns replies into plain bytes. */
public class Elm327 {
    /** The vehicle answered with nothing, or the adapter could not reach it. */
    public static class NoData extends IOException {
        public NoData(String m) { super(m); }
    }

    private final Transport io;
    public String version = "ELM327";
    /** 1..5 are legacy buses; 6 and up are CAN. 0 = not known yet. */
    public int protocol;
    private int timeouts, silentTries;
    private String header = "";

    public Elm327(Transport io) { this.io = io; }

    public boolean isCan() { return protocol >= 6; }
    private boolean is29bit() { return protocol == 7 || protocol == 9 || protocol == 10; }

    /** Send one command and return its reply lines without echo, blanks or prompt. */
    public synchronized List<String> send(String cmd, int timeoutMs) throws IOException {
        while (io.read(1) != null) { /* drop anything stale */ }
        io.write((cmd + "\r").getBytes("US-ASCII"));
        StringBuilder sb = new StringBuilder();
        long end = System.nanoTime() + timeoutMs * 1000000L;
        boolean done = false;
        while (!done) {
            long left = (end - System.nanoTime()) / 1000000L;
            if (left <= 0) {
                if (++timeouts >= 4) throw new IOException("Adapter stopped responding");
                io.write(new byte[]{'\r'});       // any character aborts a running command
                io.read(200);
                throw new NoData("No reply in time");
            }
            byte[] b = io.read((int) left);
            if (b == null) continue;
            for (byte x : b) {
                if (x == '>') { done = true; break; }
                if (x != 0) sb.append((char) (x & 0xFF));
            }
        }
        timeouts = 0;
        List<String> out = new ArrayList<String>();
        for (String l : sb.toString().split("[\r\n]+")) {
            l = l.trim();
            if (l.isEmpty() || l.equalsIgnoreCase(cmd)) continue;
            out.add(l);
        }
        return out;
    }

    private String at(String cmd) throws IOException {
        try {
            List<String> r = send(cmd, 2000);
            return r.isEmpty() ? "" : r.get(r.size() - 1);
        } catch (NoData e) { return ""; }
    }

    /** Reset and configure the adapter. Does not touch the vehicle. */
    public void init() throws IOException {
        List<String> r = null;
        for (int i = 0; i < 3 && (r == null || r.isEmpty()); i++) {
            try { r = send("ATZ", 4000); } catch (NoData retry) { r = null; }
        }
        if (r == null || r.isEmpty())
            throw new IOException("Connected, but the device did not answer like an ELM327 adapter");
        for (String l : r) if (l.toUpperCase().contains("ELM") || l.toUpperCase().contains("OBD")) version = l;
        at("ATE0"); at("ATL0"); at("ATS0"); at("ATH0");
        if (!at("ATAT2").contains("OK")) at("ATAT1");
        header = "";
        protocol = 0;
    }

    /** Find the vehicle's protocol. Returns the reply to 0100, throws NoData if the ignition is off. */
    public void connectVehicle() throws IOException {
        header = "";
        at("ATSP0");
        if (tryBus(12000)) return;
        // Some clones cannot auto-detect, so walk the common protocols by hand. That is slow, and the usual
        // reason for silence is the ignition, so do it every other time and never once the car is known.
        if (protocol != 0 || ++silentTries % 2 != 0) throw new NoData("Vehicle not responding");
        int[] order = {6, 8, 7, 9, 5, 4, 3};
        for (int p : order) {
            if (!at("ATSP" + p).contains("OK")) continue;
            if (tryBus(p <= 5 ? 6000 : 2500)) return;
        }
        at("ATSP0");
        throw new NoData("Vehicle not responding");
    }

    private boolean tryBus(int timeout) throws IOException {
        List<String> r;
        try { r = send("0100", timeout); } catch (NoData e) { return false; }
        boolean ok = false;
        for (String l : r) if (clean(l).contains("4100")) ok = true;
        if (!ok) return false;
        String dpn = at("ATDPN").replace("A", "").trim();   // "A6" = auto, protocol 6
        try { protocol = Integer.parseInt(dpn, 16); } catch (NumberFormatException e) { protocol = 6; }
        if (protocol == 0) protocol = 6;
        return true;
    }

    static String clean(String l) { return l.replace(" ", "").toUpperCase(); }

    private static boolean hex(String s) {
        if (s.isEmpty()) return false;
        for (int i = 0; i < s.length(); i++) if (Character.digit(s.charAt(i), 16) < 0) return false;
        return true;
    }

    static int[] bytes(String h) {
        int[] o = new int[h.length() / 2];
        for (int i = 0; i < o.length; i++) o[i] = Integer.parseInt(h.substring(i * 2, i * 2 + 2), 16);
        return o;
    }

    private static void checkError(List<String> lines) throws NoData {
        for (String l : lines) {
            String u = l.toUpperCase();
            if (u.contains("NO DATA")) throw new NoData("No data");
            if (u.contains("UNABLE") || u.contains("ERROR") || u.contains("STOPPED") || u.contains("BUFFER FULL")
                    || u.contains("BUS BUSY") || u.equals("?")) throw new NoData(l);
        }
    }

    /**
     * Headers-off query. Every returned message starts at the service byte (0x41 ...).
     * Segmented CAN replies ("014", "0:4902..", "1:..") are joined.
     */
    public List<int[]> query(String cmd, int timeoutMs) throws IOException {
        List<String> lines = send(cmd, timeoutMs);
        checkError(lines);
        return parsePlain(lines);
    }

    public static List<int[]> parsePlain(List<String> lines) throws NoData {
        List<int[]> out = new ArrayList<int[]>();
        StringBuilder multi = null;
        int total = 0, next = 0;
        for (String raw : lines) {
            String l = clean(raw);
            int colon = l.indexOf(':');
            if (colon == 1) {
                String body = l.substring(2);
                if (multi == null || !hex(body) || Character.digit(l.charAt(0), 16) != (next & 15))
                    throw new NoData("Mixed reply");
                multi.append(body);
                next++;
                if (multi.length() >= total * 2) {
                    out.add(bytes(multi.substring(0, total * 2)));
                    multi = null;
                }
            } else if (l.length() == 3 && hex(l)) {
                if (multi != null) throw new NoData("Mixed reply");
                total = Integer.parseInt(l, 16);
                multi = new StringBuilder();
                next = 0;
            } else if (hex(l) && l.length() % 2 == 0) {
                out.add(bytes(l));
            }
        }
        return out;
    }

    /** Headers-on query: complete messages grouped by the ECU that sent them. */
    public Map<String, List<int[]>> queryByEcu(String cmd, int timeoutMs) throws IOException {
        at("ATH1");
        try {
            List<String> lines = send(cmd, timeoutMs);
            checkError(lines);
            return parseHeaders(lines, isCan(), is29bit());
        } finally {
            at("ATH0");
        }
    }

    public static Map<String, List<int[]>> parseHeaders(List<String> lines, boolean can, boolean ext) {
        Map<String, List<int[]>> out = new LinkedHashMap<String, List<int[]>>();
        Map<String, int[]> partial = new LinkedHashMap<String, int[]>();   // buffer
        Map<String, Integer> filled = new LinkedHashMap<String, Integer>();
        for (String raw : lines) {
            String l = clean(raw);
            if (!hex(l)) continue;
            if (!can) {
                if (l.length() < 10 || l.length() % 2 != 0) continue;
                int[] b = bytes(l);
                int[] m = new int[b.length - 4];                    // 3 header bytes, 1 checksum
                System.arraycopy(b, 3, m, 0, m.length);
                add(out, Pids.key(b[2]), m);
                continue;
            }
            int h = ext ? 8 : 3;
            if (l.length() < h + 4 || (l.length() - h) % 2 != 0) continue;
            String ecu = l.substring(0, h);
            int[] b = bytes(l.substring(h));
            int type = b[0] >> 4;
            if (type == 0) {
                int n = Math.min(b[0] & 15, b.length - 1);
                int[] m = new int[n];
                System.arraycopy(b, 1, m, 0, n);
                add(out, ecu, m);
            } else if (type == 1 && b.length > 2) {
                int[] m = new int[((b[0] & 15) << 8) | b[1]];
                int n = Math.min(m.length, b.length - 2);
                System.arraycopy(b, 2, m, 0, n);
                partial.put(ecu, m);
                filled.put(ecu, n);
            } else if (type == 2 && partial.containsKey(ecu)) {
                int[] m = partial.get(ecu);
                int at = filled.get(ecu);
                int n = Math.min(m.length - at, b.length - 1);
                System.arraycopy(b, 1, m, at, n);
                filled.put(ecu, at + n);
                if (at + n >= m.length) {
                    add(out, ecu, m);
                    partial.remove(ecu);
                }
            }
        }
        return out;
    }

    private static void add(Map<String, List<int[]>> m, String k, int[] v) {
        List<int[]> l = m.get(k);
        if (l == null) { l = new ArrayList<int[]>(); m.put(k, l); }
        l.add(v);
    }

    /** Address one control unit; empty string returns to the normal broadcast address. */
    public void setHeader(String h) throws IOException {
        if (h.equals(header)) return;
        if (!isCan()) throw new NoData("Custom headers need a CAN vehicle");
        at("ATSH" + (h.isEmpty() ? (is29bit() ? "DB33F1" : "7DF") : h));
        header = h;
    }

    public Double voltage() throws IOException {
        String v = at("ATRV").replaceAll("[^0-9.]", "");
        try { return v.isEmpty() ? null : Double.valueOf(v); } catch (NumberFormatException e) { return null; }
    }
}
