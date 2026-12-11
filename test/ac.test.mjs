import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const A = require("../lib.js");

const close = (got, want, tol, label) =>
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, expected ${want} within ${tol}`);

test("rms and peak: mains 220 V rms has a peak near 311 V", () => {
  close(A.peak(220), 311.12698, 1e-4, "peak of 220 V rms");
  close(A.rms(311.12698), 220, 1e-4, "rms of a 311 V peak");
  close(A.rms(A.peak(220)), 220, 1e-9, "round trip");
});

test("rms of sampled values: a sine sampled evenly gives A over root two", () => {
  const samples = [];
  for (let i = 0; i < 2000; i += 1) samples.push(10 * Math.sin((2 * Math.PI * i) / 2000));
  close(A.rmsOfValues(samples), 10 / Math.SQRT2, 1e-2, "sampled sine rms");
  assert.equal(A.rmsOfValues([]), null);
  assert.equal(A.meanOf([]), null);
  close(A.meanOf([1, 2, 3, 4]), 2.5, 1e-12, "mean");
});

test("reactance: XL = 2 pi f L and XC = 1 / (2 pi f C)", () => {
  close(A.inductiveReactance(0.1, 50), 31.415926, 1e-5, "XL at 50 Hz, 0.1 H");
  const xc = A.capacitiveReactance(100e-6, 50);
  assert.equal(xc.ok, true);
  close(xc.XC, 31.830988, 1e-5, "XC at 50 Hz, 100 uF");
  assert.equal(A.capacitiveReactance(100e-6, 0).ok, false, "zero frequency is refused");
});

test("impedance and phase: a 30-40-50 triangle", () => {
  const z = A.impedance(30, 40, 0);
  close(z.Z, 50, 1e-9, "Z");
  close(z.X, 40, 1e-9, "X");
  close(A.phaseAngleDeg(30, 40, 0), 53.130102, 1e-5, "phase");
  close(A.phaseAngleDeg(30, 0, 40), -53.130102, 1e-5, "capacitive phase is negative");
});

test("resonance: 0.1 H and 100 uF resonate near 50 Hz", () => {
  close(A.resonanceFrequency(0.1, 100e-6), 50.329, 5e-3, "f0");
  close(A.resonanceAngular(0.1, 100e-6), 2 * Math.PI * A.resonanceFrequency(0.1, 100e-6), 1e-6, "omega0");
});

test("series RLC: current, voltages and the power triangle agree", () => {
  const r = A.seriesRLC({ f: 50, R: 30, L: 0.1, C: 100e-6, Vrms: 220 });
  assert.equal(r.ok, true);
  close(r.Z, Math.hypot(30, r.X), 1e-9, "Z from R and X");
  close(r.current, 220 / r.Z, 1e-9, "I = V / Z");
  close(r.V_R, r.current * 30, 1e-9, "V across R");
  close(r.V_L, r.current * r.XL, 1e-9, "V across L");
  close(r.V_C, r.current * r.XC, 1e-9, "V across C");
  close(r.power, r.current * r.current * 30, 1e-9, "P = I squared R");
  close(r.apparentPower, 220 * r.current, 1e-9, "S = V I");
  close(Math.hypot(r.power, r.reactivePower), r.apparentPower, 1e-6, "S squared = P squared plus Q squared");
  close(r.powerFactor, Math.cos(r.phaseDeg * Math.PI / 180), 1e-12, "power factor matches the phase");
});

test("series RLC: at resonance the impedance is just R", () => {
  const L = 0.1;
  const f = 50;
  const C = 1 / (Math.pow(2 * Math.PI * f, 2) * L);
  const r = A.seriesRLC({ f, R: 30, L, C, Vrms: 220 });
  assert.equal(r.ok, true);
  assert.equal(r.atResonance, true, "marked as resonance");
  close(r.Z, 30, 1e-6, "Z equals R at resonance");
  close(r.powerFactor, 1, 1e-9, "unity power factor at resonance");
  close(r.current, 220 / 30, 1e-6, "largest current at resonance");
});

test("series RLC: refusals", () => {
  assert.equal(A.seriesRLC({ f: 0, R: 30, L: 0.1, C: 100e-6, Vrms: 220 }).ok, false);
  const L = 0.1;
  const f = 50;
  const C = 1 / (Math.pow(2 * Math.PI * f, 2) * L);
  const shorted = A.seriesRLC({ f, R: 0, L, C, Vrms: 220 });
  assert.equal(shorted.ok, false, "zero impedance at resonance with R = 0 is refused, not divided by");
});

test("transformer: turns ratio, step up and step down, currents and efficiency", () => {
  const down = A.transformer({ Vp: 220, Np: 100, Ns: 50, Ip: 2 });
  assert.equal(down.ok, true);
  close(down.ratio, 0.5, 1e-12, "ratio");
  close(down.Vs, 110, 1e-12, "secondary voltage");
  close(down.Is, 4, 1e-12, "secondary current");
  assert.equal(down.step, "step-down");

  const up = A.transformer({ Vp: 12, Np: 100, Ns: 500 });
  close(up.Vs, 60, 1e-12, "step-up secondary voltage");
  assert.equal(up.step, "step-up");

  const same = A.transformer({ Vp: 220, Np: 100, Ns: 100 });
  assert.equal(same.step, "isolating (same voltage)");

  const lossy = A.transformer({ Vp: 220, Np: 100, Ns: 50, Pin: 100, Pout: 95 });
  close(lossy.efficiencyPercent, 95, 1e-12, "efficiency");
  close(lossy.loss, 5, 1e-12, "loss");
  assert.equal(A.transformer({ Vp: 220, Np: 0, Ns: 50 }).ok, false, "zero primary turns refused");
});

test("time constant and charge: R C and C V", () => {
  close(A.rcTimeConstant(1000, 1e-6), 1e-3, 1e-15, "RC");
  close(A.capacitiveCharge(1e-6, 220), 2.2e-4, 1e-15, "Q = C V");
});

test("regression: floating point resonance with R = 0 is refused, not reported as 1e16 A", () => {
  const L = 0.1;
  const f = 50;
  const C = 1 / (Math.pow(2 * Math.PI * f, 2) * L);
  const X = A.inductiveReactance(L, f) - A.capacitiveReactance(C, f).XC;
  assert.ok(Math.abs(X) < 1e-12, "the two reactances cancel to within rounding, not exactly to zero");
  const r = A.seriesRLC({ f, R: 0, L, C, Vrms: 220 });
  assert.equal(r.ok, false);
  assert.match(r.reason, /impedance is zero/);
  assert.equal(r.current, undefined, "no impossible current is handed to the page");
});

test("a real circuit just above the threshold still computes", () => {
  const r = A.seriesRLC({ f: 50, R: 0.01, L: 0.1, C: 100e-6, Vrms: 220 });
  assert.equal(r.ok, true);
  assert.ok(Number.isFinite(r.current) && r.current > 0);
});
