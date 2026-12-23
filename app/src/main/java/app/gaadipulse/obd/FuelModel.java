package app.gaadipulse.obd;

import java.util.Map;

/** Litres per hour (kg/h for CNG) from whatever the engine reports. */
public final class FuelModel {
    public String fuel = "petrol";
    public double cc = 1200;
    /** User correction, 1.0 = none. Set it by comparing with a full-tank fill. */
    public double calibration = 1;

    /** Returns null when the car does not report enough to estimate. */
    public Double rate(Map<String, Double> v) {
        if (fuel.equals("ev")) return null;
        Double rpm = v.get("0C");
        if (rpm != null && rpm < 50) return 0.0;
        Double direct = v.get("5E");
        if (direct != null) return direct * calibration;
        Double air = v.get("10");
        if (air == null) {
            Double map = v.get("0B");
            if (map == null || rpm == null || cc <= 0) return null;
            Double iat = v.get("0F");
            double kelvin = 273.15 + (iat == null ? 35 : iat);
            // speed-density: air mass g/s at 80% volumetric efficiency
            air = rpm * map / kelvin / 120 * 0.80 * (cc / 1000) * 28.97 / 8.314;
        }
        double afr = 14.7, gramsPerUnit = 745;
        if (fuel.equals("diesel")) { afr = 14.5; gramsPerUnit = 832; }
        else if (fuel.equals("cng")) { afr = 17.2; gramsPerUnit = 1000; }
        else if (fuel.equals("lpg")) { afr = 15.5; gramsPerUnit = 540; }
        double lambda = 1;
        Double l = v.get("44");
        if (l != null && l > 0.6 && l < 1.99) lambda = l;
        else if (fuel.equals("diesel")) {
            Double load = v.get("04");            // diesels run lean; scale by engine load
            if (load != null) lambda = Math.max(1.2, Math.min(6, 120 / Math.max(15, load)));
            else lambda = 2;
        }
        return air / (afr * lambda) / gramsPerUnit * 3600 * calibration;
    }
}
