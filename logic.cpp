// AC circuits in C++, with the same rules and the same digits as lib.js.
// Reactance, impedance and resonance written the same way in every language.
#include <cmath>
#include <cstddef>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

const double PI = std::acos(-1.0);
const double T = 2.0 * PI;
const char* FAIL = "INVALID_INPUT";

std::string number6(double x) {
    long long n = static_cast<long long>(std::floor(std::fabs(x) * 1000000.0 + 0.5));
    std::string s = std::to_string(n);
    if (s.size() < 7) s.insert(0, 7 - s.size(), '0');
    s = s.substr(0, s.size() - 6) + "." + s.substr(s.size() - 6);
    return ((x < 0 && n != 0) ? "-" : "") + s;
}

double rms(double peakValue) { return peakValue / std::sqrt(2.0); }
double peak(double rmsValue) { return rmsValue * std::sqrt(2.0); }

bool meanOf(const std::vector<double>& v, double& out) {
    if (v.empty()) return false;
    double s = 0.0;
    for (double x : v) s += x;
    out = s / static_cast<double>(v.size());
    return true;
}

bool rmsOfValues(const std::vector<double>& v, double& out) {
    if (v.empty()) return false;
    double s = 0.0;
    for (double x : v) s += x * x;
    out = std::sqrt(s / static_cast<double>(v.size()));
    return true;
}

double inductiveReactance(double L, double f) { return T * f * L; }

bool capacitiveReactance(double C, double f, double& out) {
    if (f == 0.0) return false;
    out = 1.0 / (T * f * C);
    return true;
}

void impedance(double R, double XL, double XC, double& Z, double& X) {
    X = XL - XC;
    Z = std::sqrt(R * R + X * X);
}

double phaseAngleDeg(double R, double XL, double XC) {
    return std::atan2(XL - XC, R) * 180.0 / PI;
}

double resonanceFrequency(double L, double C) { return 1.0 / (T * std::sqrt(L * C)); }
double resonanceAngular(double L, double C) { return 1.0 / std::sqrt(L * C); }

struct Rlc {
    double XL = 0, XC = 0, X = 0, Z = 0, current = 0, phaseDeg = 0, powerFactor = 0;
    double VR = 0, VL = 0, VC = 0, power = 0, apparent = 0, reactive = 0;
    bool atResonance = false;
};

bool seriesRLC(double f, double R, double L, double C, double V, Rlc& out) {
    if (f == 0.0) return false;
    double XC = 0.0;
    if (!capacitiveReactance(C, f, XC)) return false;
    const double XL = inductiveReactance(L, f);
    double Z = 0.0, X = 0.0;
    impedance(R, XL, XC, Z, X);
    if (!std::isfinite(Z) || Z < 1e-9) return false;
    const double I = V / Z;
    const double phi = phaseAngleDeg(R, XL, XC);
    out.XL = XL; out.XC = XC; out.X = X; out.Z = Z;
    out.current = I; out.phaseDeg = phi; out.powerFactor = std::cos(phi * PI / 180.0);
    out.VR = I * R; out.VL = I * XL; out.VC = I * XC;
    out.power = I * I * R; out.apparent = V * I;
    out.reactive = V * I * std::sin(phi * PI / 180.0);
    out.atResonance = std::fabs(X) < 1e-9;
    return true;
}

struct Tx {
    double ratio = 0, Vs = 0;
    std::string step;
};

bool transformer(double Vp, double Np, double Ns, Tx& out) {
    if (Np == 0.0) return false;
    out.ratio = Ns / Np;
    out.Vs = Vp * out.ratio;
    out.step = out.ratio > 1.0 ? "step-up" : (out.ratio < 1.0 ? "step-down" : "isolating (same voltage)");
    return true;
}

double rcTimeConstant(double R, double C) { return R * C; }
double capacitiveCharge(double C, double V) { return C * V; }

std::vector<std::string> split(const std::string& line) {
    std::istringstream in(line);
    std::vector<std::string> parts;
    std::string token;
    while (in >> token) parts.push_back(token);
    return parts;
}

double number(const std::string& token) {
    try {
        std::size_t used = 0;
        const double v = std::stod(token, &used);
        if (used != token.size() || !std::isfinite(v)) throw std::invalid_argument(FAIL);
        return v;
    } catch (const std::exception&) {
        throw std::invalid_argument(FAIL);
    }
}

std::string run(const std::string& line) {
    const std::vector<std::string> parts = split(line);
    if (parts.empty()) return "";
    const std::string& cmd = parts[0];
    if (cmd == "rms") return "OK " + number6(rms(number(parts.at(1))));
    if (cmd == "peak") return "OK " + number6(peak(number(parts.at(1))));
    if (cmd == "mean" || cmd == "rmsSamples") {
        std::vector<double> values;
        for (std::size_t i = 1; i < parts.size(); ++i) values.push_back(number(parts[i]));
        double out = 0.0;
        const bool ok = cmd == "mean" ? meanOf(values, out) : rmsOfValues(values, out);
        if (!ok) throw std::invalid_argument(FAIL);
        return "OK " + number6(out);
    }
    if (cmd == "xl") return "OK " + number6(inductiveReactance(number(parts.at(1)), number(parts.at(2))));
    if (cmd == "xc") {
        double out = 0.0;
        if (!capacitiveReactance(number(parts.at(1)), number(parts.at(2)), out)) throw std::invalid_argument(FAIL);
        return "OK " + number6(out);
    }
    if (cmd == "z") {
        double Z = 0.0, X = 0.0;
        impedance(number(parts.at(1)), number(parts.at(2)), number(parts.at(3)), Z, X);
        return "OK " + number6(Z) + " " + number6(X);
    }
    if (cmd == "phase") return "OK " + number6(phaseAngleDeg(number(parts.at(1)), number(parts.at(2)), number(parts.at(3))));
    if (cmd == "f0") return "OK " + number6(resonanceFrequency(number(parts.at(1)), number(parts.at(2))));
    if (cmd == "w0") return "OK " + number6(resonanceAngular(number(parts.at(1)), number(parts.at(2))));
    if (cmd == "rlc") {
        Rlc r;
        if (!seriesRLC(number(parts.at(1)), number(parts.at(2)), number(parts.at(3)), number(parts.at(4)), number(parts.at(5)), r)) {
            throw std::invalid_argument(FAIL);
        }
        std::string out = "OK ";
        out += number6(r.XL) + " " + number6(r.XC) + " " + number6(r.X) + " " + number6(r.Z) + " "
             + number6(r.current) + " " + number6(r.phaseDeg) + " " + number6(r.powerFactor) + " "
             + number6(r.VR) + " " + number6(r.VL) + " " + number6(r.VC) + " "
             + number6(r.power) + " " + number6(r.apparent) + " " + number6(r.reactive);
        return out + (r.atResonance ? " resonant" : " not-resonant");
    }
    if (cmd == "transformer") {
        Tx t;
        if (!transformer(number(parts.at(1)), number(parts.at(2)), number(parts.at(3)), t)) throw std::invalid_argument(FAIL);
        return "OK " + number6(t.ratio) + " " + number6(t.Vs) + " " + t.step;
    }
    if (cmd == "rc") return "OK " + number6(rcTimeConstant(number(parts.at(1)), number(parts.at(2))));
    if (cmd == "q") return "OK " + number6(capacitiveCharge(number(parts.at(1)), number(parts.at(2))));
    throw std::invalid_argument("UNKNOWN_COMMAND " + cmd);
}

}  // namespace

int main(int argc, char** argv) {
    if (argc > 1) {
        std::string joined;
        for (int i = 1; i < argc; ++i) {
            if (i > 1) joined += " ";
            joined += argv[i];
        }
        try {
            const std::string out = run(joined);
            if (!out.empty()) std::cout << out << "\n";
        } catch (const std::exception& error) {
            std::cout << "ERROR " << error.what() << "\n";
        }
        return 0;
    }
    std::string line;
    while (std::getline(std::cin, line)) {
        if (line.find_first_not_of(" \t\r\n") == std::string::npos) continue;
        try {
            const std::string out = run(line);
            if (!out.empty()) std::cout << out << "\n";
        } catch (const std::exception& error) {
            std::cout << "ERROR " << error.what() << "\n";
        }
    }
    return 0;
}
