package app.gaadipulse.obd;

import java.util.LinkedHashMap;
import java.util.Map;

/** Standard SAE J1979 mode 01 parameters. Labels and units live in the UI. */
public final class Pids {
    public static final class Pid {
        public final int id, len;
        public final String formula;
        public final boolean slow;
        Pid(int id, int len, String f, boolean slow) { this.id = id; this.len = len; this.formula = f; this.slow = slow; }
    }

    private static final Map<String, Pid> ALL = new LinkedHashMap<String, Pid>();

    private static void f(int id, int len, String formula) { ALL.put(key(id), new Pid(id, len, formula, false)); }
    private static void s(int id, int len, String formula) { ALL.put(key(id), new Pid(id, len, formula, true)); }

    static {
        String pct = "A*100/255", trim = "A*100/128-100", temp = "A-40", w = "A*256+B", cat = "(A*256+B)/10-40";
        f(0x04, 1, pct); s(0x05, 1, temp);
        f(0x06, 1, trim); f(0x07, 1, trim); f(0x08, 1, trim); f(0x09, 1, trim);
        f(0x0A, 1, "A*3"); f(0x0B, 1, "A"); f(0x0C, 2, "(A*256+B)/4"); f(0x0D, 1, "A");
        f(0x0E, 1, "A/2-64"); s(0x0F, 1, temp); f(0x10, 2, "(A*256+B)/100"); f(0x11, 1, pct);
        s(0x1F, 2, w); s(0x21, 2, w); f(0x22, 2, "(A*256+B)*0.079"); f(0x23, 2, "(A*256+B)*10");
        f(0x2C, 1, pct); s(0x2E, 1, pct); s(0x2F, 1, pct); s(0x30, 1, "A"); s(0x31, 2, w); s(0x33, 1, "A");
        s(0x3C, 2, cat); s(0x3D, 2, cat); s(0x3E, 2, cat); s(0x3F, 2, cat);
        s(0x42, 2, "(A*256+B)/1000"); f(0x43, 2, "(A*256+B)*100/255"); f(0x44, 2, "(A*256+B)/32768");
        f(0x45, 1, pct); s(0x46, 1, temp); f(0x47, 1, pct); f(0x49, 1, pct); f(0x4A, 1, pct); f(0x4C, 1, pct);
        s(0x4D, 2, w); s(0x4E, 2, w); s(0x52, 1, pct); f(0x59, 2, "(A*256+B)*10"); f(0x5A, 1, pct);
        s(0x5B, 1, pct); s(0x5C, 1, temp); f(0x5E, 2, "(A*256+B)/20");
        f(0x61, 1, "A-125"); f(0x62, 1, "A-125"); s(0x63, 2, w);
        s(0xA6, 4, "(A*16777216+B*65536+C*256+D)/10");
    }

    public static String key(int id) { return String.format("%02X", id); }
    public static Pid get(String key) { return ALL.get(key); }
    public static Pid get(int id) { return ALL.get(key(id)); }
}
