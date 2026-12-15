(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AcLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var PI = Math.PI, T = 2 * PI;

  function rms(peak) { return peak / Math.SQRT2; }
  function peak(rmsVal) { return rmsVal * Math.SQRT2; }
  function meanOf(values) {
    if (!values.length) return null;
    var s = 0;
    for (var i = 0; i < values.length; i++) s += values[i];
    return s / values.length;
  }
  function rmsOfValues(values) {
    if (!values.length) return null;
    var s = 0;
    for (var i = 0; i < values.length; i++) s += values[i] * values[i];
    return Math.sqrt(s / values.length);
  }
  function inductiveReactance(L, f) { return T * f * L; }
  function capacitiveReactance(C, f) {
    if (!f) return { ok: false, reason: 'frequency must not be zero' };
    return { ok: true, XC: 1 / (T * f * C) };
  }
  // sqrt(R*R + X*X) rather than Math.hypot: every language runs the same three operations.
  function impedance(R, XL, XC) {
    var X = XL - XC;
    return { Z: Math.sqrt(R * R + X * X), X: X };
  }
  function phaseAngleDeg(R, XL, XC) { return Math.atan2(XL - XC, R) * 180 / PI; }
  function resonanceFrequency(L, C) { return 1 / (T * Math.sqrt(L * C)); }
  function resonanceAngular(L, C) { return 1 / Math.sqrt(L * C); }
  // Full series RLC at one frequency
  function seriesRLC(o) {
    var f = o.f, R = o.R, L = o.L || 0, C = o.C || 0;
    if (!f) return { ok: false, reason: 'frequency must not be zero' };
    var XL = inductiveReactance(L, f);
    var xc = capacitiveReactance(C, f);
    if (!xc.ok) return xc;
    var XC = xc.XC;
    var imp = impedance(R, XL, XC);
    // Z is never exactly zero in floating point at resonance (XL and XC cancel to ~1e-15),
    // so a strict === 0 test let an R = 0 circuit report a current of 1e16 A. Refuse anything
    // that is effectively a short instead of printing a meaningless number.
    if (!isFinite(imp.Z) || imp.Z < 1e-9) return { ok: false, reason: 'impedance is zero: this circuit is not a real series load' };
    var V = o.Vrms;
    var I = V / imp.Z;
    var phi = phaseAngleDeg(R, XL, XC);
    var pf = Math.cos(phi * PI / 180);
    return {
      ok: true,
      XL: XL, XC: XC, X: imp.X, Z: imp.Z,
      current: I, phaseDeg: phi, powerFactor: pf,
      V_R: I * R, V_L: I * XL, V_C: I * XC,
      power: I * I * R,
      apparentPower: V * I,
      reactivePower: V * I * Math.sin(phi * PI / 180),
      atResonance: Math.abs(imp.X) < 1e-9
    };
  }
  function transformer(o) {
    var Vp = o.Vp, Np = o.Np, Ns = o.Ns;
    if (!Np) return { ok: false, reason: 'primary turns must not be zero' };
    var ratio = Ns / Np;
    var Vs = Vp * ratio;
    var out = { ok: true, ratio: ratio, Vs: Vs, step: ratio > 1 ? 'step-up' : (ratio < 1 ? 'step-down' : 'isolating (same voltage)') };
    if (o.Ip !== undefined && o.Ip !== null && isFinite(o.Ip)) out.Is = o.Ip / ratio;
    if (o.Is !== undefined && o.Is !== null && isFinite(o.Is)) out.Ip = o.Is * ratio;
    if (o.Pin && o.Pout) {
      out.efficiencyPercent = 100 * o.Pout / o.Pin;
      out.loss = o.Pin - o.Pout;
    }
    return out;
  }
  function rcTimeConstant(R, C) { return R * C; }
  function capacitiveCharge(C, V) { return C * V; }

  return {
    rms: rms, peak: peak, meanOf: meanOf, rmsOfValues: rmsOfValues,
    inductiveReactance: inductiveReactance, capacitiveReactance: capacitiveReactance,
    impedance: impedance, phaseAngleDeg: phaseAngleDeg,
    resonanceFrequency: resonanceFrequency, resonanceAngular: resonanceAngular,
    seriesRLC: seriesRLC, transformer: transformer,
    rcTimeConstant: rcTimeConstant, capacitiveCharge: capacitiveCharge
  };
});
