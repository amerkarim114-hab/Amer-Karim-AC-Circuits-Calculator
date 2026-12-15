// AC circuits in Java, with the same rules and the same digits as lib.js.
// Reactance, impedance and resonance written the same way in every language.
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

public final class Logic {

    private static final double PI = Math.PI;
    private static final double T = 2.0 * PI;
    private static final String FAIL = "INVALID_INPUT";

    private static String number6(double x) {
        long n = (long) Math.floor(Math.abs(x) * 1000000.0 + 0.5);
        String s = Long.toString(n);
        while (s.length() < 7) {
            s = "0" + s;
        }
        s = s.substring(0, s.length() - 6) + "." + s.substring(s.length() - 6);
        return ((x < 0 && n != 0) ? "-" : "") + s;
    }

    private static double rms(double peakValue) { return peakValue / Math.sqrt(2.0); }
    private static double peak(double rmsValue) { return rmsValue * Math.sqrt(2.0); }

    private static Double meanOf(List<Double> v) {
        if (v.isEmpty()) return null;
        double s = 0.0;
        for (double x : v) s += x;
        return s / v.size();
    }

    private static Double rmsOfValues(List<Double> v) {
        if (v.isEmpty()) return null;
        double s = 0.0;
        for (double x : v) s += x * x;
        return Math.sqrt(s / v.size());
    }

    private static double inductiveReactance(double L, double f) { return T * f * L; }

    private static Double capacitiveReactance(double C, double f) {
        if (f == 0.0) return null;
        return 1.0 / (T * f * C);
    }

    private static double[] impedance(double R, double XL, double XC) {
        double X = XL - XC;
        return new double[] {Math.sqrt(R * R + X * X), X};
    }

    private static double phaseAngleDeg(double R, double XL, double XC) {
        return Math.atan2(XL - XC, R) * 180.0 / PI;
    }

    private static double resonanceFrequency(double L, double C) { return 1.0 / (T * Math.sqrt(L * C)); }
    private static double resonanceAngular(double L, double C) { return 1.0 / Math.sqrt(L * C); }

    private static final class Rlc {
        double XL, XC, X, Z, current, phaseDeg, powerFactor, VR, VL, VC, power, apparent, reactive;
        boolean atResonance;
    }

    private static Rlc seriesRLC(double f, double R, double L, double C, double V) {
        if (f == 0.0) return null;
        Double XCd = capacitiveReactance(C, f);
        if (XCd == null) return null;
        double XC = XCd;
        double XL = inductiveReactance(L, f);
        double[] imp = impedance(R, XL, XC);
        if (!Double.isFinite(imp[0]) || imp[0] < 1e-9) return null;
        double I = V / imp[0];
        double phi = phaseAngleDeg(R, XL, XC);
        Rlc r = new Rlc();
        r.XL = XL; r.XC = XC; r.X = imp[1]; r.Z = imp[0];
        r.current = I; r.phaseDeg = phi; r.powerFactor = Math.cos(phi * PI / 180.0);
        r.VR = I * R; r.VL = I * XL; r.VC = I * XC;
        r.power = I * I * R; r.apparent = V * I;
        r.reactive = V * I * Math.sin(phi * PI / 180.0);
        r.atResonance = Math.abs(imp[1]) < 1e-9;
        return r;
    }

    private static double[] transformer(double Vp, double Np, double Ns) {
        if (Np == 0.0) return null;
        double ratio = Ns / Np;
        return new double[] {ratio, Vp * ratio};
    }

    private static String stepOf(double ratio) {
        if (ratio > 1.0) return "step-up";
        if (ratio < 1.0) return "step-down";
        return "isolating (same voltage)";
    }

    private static double rcTimeConstant(double R, double C) { return R * C; }
    private static double capacitiveCharge(double C, double V) { return C * V; }

    private static double number(String token) {
        try {
            double v = Double.parseDouble(token);
            if (!Double.isFinite(v)) throw new NumberFormatException("range");
            return v;
        } catch (NumberFormatException error) {
            throw new IllegalArgumentException(FAIL);
        }
    }

    private static String run(String line) {
        String[] parts = line.trim().split("\\s+");
        String cmd = parts[0];
        if (cmd.equals("rms")) return "OK " + number6(rms(number(parts[1])));
        if (cmd.equals("peak")) return "OK " + number6(peak(number(parts[1])));
        if (cmd.equals("mean") || cmd.equals("rmsSamples")) {
            List<Double> values = new ArrayList<>();
            for (int i = 1; i < parts.length; i += 1) values.add(number(parts[i]));
            Double out = cmd.equals("mean") ? meanOf(values) : rmsOfValues(values);
            if (out == null) throw new IllegalArgumentException(FAIL);
            return "OK " + number6(out);
        }
        if (cmd.equals("xl")) return "OK " + number6(inductiveReactance(number(parts[1]), number(parts[2])));
        if (cmd.equals("xc")) {
            Double out = capacitiveReactance(number(parts[1]), number(parts[2]));
            if (out == null) throw new IllegalArgumentException(FAIL);
            return "OK " + number6(out);
        }
        if (cmd.equals("z")) {
            double[] imp = impedance(number(parts[1]), number(parts[2]), number(parts[3]));
            return "OK " + number6(imp[0]) + " " + number6(imp[1]);
        }
        if (cmd.equals("phase")) return "OK " + number6(phaseAngleDeg(number(parts[1]), number(parts[2]), number(parts[3])));
        if (cmd.equals("f0")) return "OK " + number6(resonanceFrequency(number(parts[1]), number(parts[2])));
        if (cmd.equals("w0")) return "OK " + number6(resonanceAngular(number(parts[1]), number(parts[2])));
        if (cmd.equals("rlc")) {
            Rlc r = seriesRLC(number(parts[1]), number(parts[2]), number(parts[3]), number(parts[4]), number(parts[5]));
            if (r == null) throw new IllegalArgumentException(FAIL);
            String out = "OK " + number6(r.XL) + " " + number6(r.XC) + " " + number6(r.X) + " " + number6(r.Z)
                    + " " + number6(r.current) + " " + number6(r.phaseDeg) + " " + number6(r.powerFactor)
                    + " " + number6(r.VR) + " " + number6(r.VL) + " " + number6(r.VC)
                    + " " + number6(r.power) + " " + number6(r.apparent) + " " + number6(r.reactive);
            return out + (r.atResonance ? " resonant" : " not-resonant");
        }
        if (cmd.equals("transformer")) {
            double[] t = transformer(number(parts[1]), number(parts[2]), number(parts[3]));
            if (t == null) throw new IllegalArgumentException(FAIL);
            return "OK " + number6(t[0]) + " " + number6(t[1]) + " " + stepOf(t[0]);
        }
        if (cmd.equals("rc")) return "OK " + number6(rcTimeConstant(number(parts[1]), number(parts[2])));
        if (cmd.equals("q")) return "OK " + number6(capacitiveCharge(number(parts[1]), number(parts[2])));
        throw new IllegalArgumentException("UNKNOWN_COMMAND " + cmd);
    }

    public static void main(String[] args) throws IOException {
        if (args.length > 0) {
            try {
                System.out.println(run(String.join(" ", args)));
            } catch (IllegalArgumentException error) {
                System.out.println("ERROR " + error.getMessage());
            }
            return;
        }
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        String line;
        while ((line = in.readLine()) != null) {
            if (line.trim().isEmpty()) continue;
            try {
                System.out.println(run(line));
            } catch (IllegalArgumentException error) {
                System.out.println("ERROR " + error.getMessage());
            }
        }
    }
}
