package app.gaadipulse.obd;

/** Small arithmetic evaluator for PID formulas. A..Z are data bytes 0..25. */
public final class Expr {
    private final String s;
    private final int[] d;
    private int p;

    private Expr(String s, int[] d) { this.s = s; this.d = d; }

    public static double eval(String formula, int[] data) {
        Expr e = new Expr(formula.replace(" ", "").toUpperCase(java.util.Locale.ROOT), data);
        double v = e.sum();
        if (e.p != e.s.length()) throw new IllegalArgumentException("Unexpected '" + e.s.charAt(e.p) + "' in formula");
        return v;
    }

    private char c() { return p < s.length() ? s.charAt(p) : '\0'; }

    private double sum() {
        double v = product();
        while (true) {
            if (c() == '+') { p++; v += product(); }
            else if (c() == '-') { p++; v -= product(); }
            else return v;
        }
    }

    private double product() {
        double v = atom();
        while (true) {
            if (c() == '*') { p++; v *= atom(); }
            else if (c() == '/') { p++; v /= atom(); }
            else return v;
        }
    }

    private double atom() {
        char ch = c();
        if (ch == '-') { p++; return -atom(); }
        if (ch == '(') {
            p++;
            double v = sum();
            if (c() != ')') throw new IllegalArgumentException("Missing ) in formula");
            p++;
            return v;
        }
        if (s.startsWith("SIGNED(", p)) {
            p += 6;
            double v = atom();
            return (byte) (int) v;
        }
        if (ch >= 'A' && ch <= 'Z') {
            p++;
            int i = ch - 'A';
            if (i >= d.length) throw new IllegalArgumentException("Reply has no byte " + ch);
            return d[i];
        }
        int st = p;
        while (Character.isDigit(c()) || c() == '.') p++;
        if (st == p) throw new IllegalArgumentException("Formula is incomplete");
        return Double.parseDouble(s.substring(st, p));
    }
}
