package app.gaadipulse.obd;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** An ELM327 with a petrol car attached, for trying the app without hardware. */
public class DemoTransport extends QueueTransport {
    private boolean headers;
    private boolean cleared;
    private final long t0 = System.nanoTime();
    /** Tests can run the simulated car faster than real time. */
    public double timeScale = 1;
    private static final int[] IDS = {1, 4, 5, 6, 7, 0x0B, 0x0C, 0x0D, 0x0E, 0x0F, 0x10, 0x11, 0x1F, 0x21, 0x2F, 0x31, 0x33, 0x42, 0x46, 0x5C};

    @Override public void open() { }
    @Override public void close() { closed = true; }

    private double t() { return (System.nanoTime() - t0) / 1e9 * timeScale; }

    /** km/h over a repeating 100 s city loop. */
    static double speedAt(double t) {
        double x = t % 100;
        if (x < 6) return 0;
        if (x < 18) return ease((x - 6) / 12) * 52;
        if (x < 34) return 52 + 4 * Math.sin((x - 18) / 3);
        if (x < 46) return 52 + ease((x - 34) / 12) * 34;
        if (x < 70) return 86 + 3 * Math.sin((x - 46) / 4);
        if (x < 84) return 86 * (1 - ease((x - 70) / 14));
        return 0;
    }

    private static double ease(double x) { return x * x * (3 - 2 * x); }

    static double rpmAt(double t) {
        double v = speedAt(t);
        if (v < 4) return 790 + 15 * Math.sin(t * 2);
        double[] ratio = {120, 68, 45, 34, 27};
        int g = v < 18 ? 0 : v < 34 ? 1 : v < 50 ? 2 : v < 70 ? 3 : 4;
        return Math.max(850, v * ratio[g]);
    }

    private double load(double t) {
        double acc = speedAt(t + 0.5) - speedAt(t - 0.5);
        return Math.max(12, Math.min(95, 22 + speedAt(t) * 0.2 + acc * 9));
    }

    private int[] value(int id) {
        double t = t(), rpm = rpmAt(t), load = load(t);
        switch (id) {
            case 1: return new int[]{cleared ? 0 : 0x81, 0x07, 0x65, cleared ? 0x65 : 0x04};
            case 4: return b(load * 2.55);
            case 5: return b(40 + Math.min(91, 48 + t * 0.6) + Math.sin(t / 9) * 1.5);
            case 6: return b(128 + 4 * Math.sin(t));
            case 7: return b(128 + 14);
            case 0x0B: return b(25 + load * 0.75);
            case 0x0C: return w(rpm * 4);
            case 0x0D: return b(speedAt(t));
            case 0x0E: return b(128 + 24 - load * 0.1);
            case 0x0F: return b(40 + 36);
            case 0x10: return w(rpm * (25 + load * 0.75) / 309 / 120 * 0.8 * 1.2 * 3.484 * 100);
            case 0x11: return b((8 + load * 0.5) * 2.55);
            case 0x1F: return w(t);
            case 0x21: return w(cleared ? 0 : 47);
            case 0x2F: return b(62 * 2.55);
            case 0x31: return w(cleared ? 0 : 1280);
            case 0x33: return b(100);
            case 0x42: return w(14050 + 60 * Math.sin(t));
            case 0x46: return b(40 + 31);
            case 0x5C: return b(40 + Math.min(97, 45 + t * 0.4));
            default: return null;
        }
    }

    private static int[] b(double v) { return new int[]{(int) Math.max(0, Math.min(255, Math.round(v)))}; }
    private static int[] w(double v) { int x = (int) Math.max(0, Math.min(65535, Math.round(v))); return new int[]{x >> 8, x & 255}; }

    private static int[] mask(int base) {
        int[] m = new int[4];
        for (int id : IDS) if (id > base && id <= base + 32) set(m, id - base - 1);
        for (int id : IDS) if (id > base + 32) { set(m, 31); break; }
        return m;
    }

    private static void set(int[] m, int bit) { m[bit / 8] |= 0x80 >> (bit % 8); }

    @Override public void write(byte[] data) throws IOException {
        if (closed) throw new IOException("Closed");
        final String c = new String(data, "US-ASCII").trim().toUpperCase().replace(" ", "");
        if (c.isEmpty()) return;
        try { Thread.sleep((long) (28 / Math.max(1, timeScale))); } catch (InterruptedException e) { throw new IOException("Stopped"); }
        feed((reply(c) + "\r\r>").getBytes("US-ASCII"));
    }

    private String reply(String c) {
        if (c.startsWith("AT")) {
            if (c.equals("ATZ") || c.equals("ATI")) { headers = false; return "ELM327 v1.5"; }
            if (c.equals("ATRV")) return speedAt(t()) >= 0 ? "14.1V" : "12.4V";
            if (c.equals("ATDPN")) return "A6";
            if (c.equals("ATDP")) return "AUTO, ISO 15765-4 (CAN 11/500)";
            if (c.startsWith("ATH")) headers = c.equals("ATH1");
            return "OK";
        }
        int[] q;
        try { q = Elm327.bytes(c.length() % 2 == 1 ? c.substring(0, c.length() - 1) : c); } catch (NumberFormatException e) { return "?"; }
        List<Integer> r = new ArrayList<Integer>();
        if (q[0] == 1) {
            r.add(0x41);
            for (int i = 1; i < q.length; i++) {
                int[] v = q[i] % 32 == 0 ? mask(q[i]) : value(q[i]);
                if (v == null) continue;
                r.add(q[i]);
                for (int x : v) r.add(x);
            }
            if (r.size() == 1) return "NO DATA";
        } else if (q[0] == 2 && q.length > 1 && !cleared) {
            int[][] ff = {{2, 0x01, 0x71}, {4, 0x59}, {5, 0x82}, {6, 0x8F}, {7, 0x95}, {0x0B, 0x3A}, {0x0C, 0x1F, 0x40}, {0x0D, 0x2E}, {0x0F, 0x4B}, {0x11, 0x30}};
            for (int[] f : ff) if (f[0] == q[1]) { r.add(0x42); r.add(q[1]); r.add(0); for (int i = 1; i < f.length; i++) r.add(f[i]); }
            if (r.isEmpty()) return "NO DATA";
        } else if (q[0] == 3) {
            r.add(0x43);
            if (cleared) r.add(0); else { r.add(1); r.add(0x01); r.add(0x71); }
        } else if (q[0] == 7) {
            r.add(0x47);
            if (cleared) r.add(0); else { r.add(1); r.add(0x04); r.add(0x20); }
        } else if (q[0] == 4) { cleared = true; r.add(0x44); }
        else if (q[0] == 9 && q.length > 1 && (q[1] == 2 || q[1] == 0x0A)) {
            r.add(0x49); r.add(q[1]); r.add(1);
            for (char ch : (q[1] == 2 ? "DEMO0GAADIPULSE00" : "ECM-DemoEngine").toCharArray()) r.add((int) ch);
        } else return "NO DATA";
        return format(r);
    }

    private String format(List<Integer> r) {
        StringBuilder s = new StringBuilder();
        if (r.size() <= 7) {
            if (headers) s.append("7E8").append(h(r.size()));
            for (int x : r) s.append(h(x));
            return s.toString();
        }
        int i = 0, seq = 1;
        s.append(headers ? "7E8" + h(0x10 | r.size() >> 8) + h(r.size()) : String.format("%03X\r0:", r.size()));
        for (; i < 6; i++) s.append(h(r.get(i)));
        while (i < r.size()) {
            s.append('\r').append(headers ? "7E8" + h(0x20 | seq & 15) : Integer.toHexString(seq & 15).toUpperCase() + ":");
            for (int k = 0; k < 7; k++, i++) s.append(i < r.size() ? h(r.get(i)) : "00");
            seq++;
        }
        return s.toString();
    }

    private static String h(int x) { return String.format("%02X", x & 255); }
}
