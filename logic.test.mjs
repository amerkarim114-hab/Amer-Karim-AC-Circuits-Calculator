// The worked examples, asserted on the numbers the page and the four languages share.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const A = require('./lib.js');
const close = (got, want, tol, label) =>
  assert.ok(Math.abs(got - want) <= tol, `${label}: got ${got}, expected ${want}`);

test('rms and peak are inverses of each other', () => {
  close(A.peak(220), 311.1269837, 1e-6, 'peak of 220 V rms');
  close(A.rms(311.1269837), 220, 1e-6, 'rms of that peak');
  close(A.rms(A.peak(220)), 220, 1e-9, 'round trip');
});

test('reactance follows the two formulas', () => {
  close(A.inductiveReactance(0.1, 50), 31.4159265, 1e-6, 'XL');
  const xc = A.capacitiveReactance(100e-6, 50);
  assert.equal(xc.ok, true);
  close(xc.XC, 31.8309886, 1e-6, 'XC');
  assert.equal(A.capacitiveReactance(100e-6, 0).ok, false, 'zero frequency is refused');
});

test('impedance and phase for a leading circuit', () => {
  const z = A.impedance(30, 31.4159265, 31.8309886);
  close(z.Z, 30.002871, 1e-6, 'Z is just above R');
  close(z.X, -0.415062, 1e-6, 'capacitive, so X is negative');
  close(A.phaseAngleDeg(30, 31.4159265, 31.8309886), -0.792660, 1e-6, 'phase in degrees');
});

test('resonance at the frequency where the reactances cancel', () => {
  const f0 = A.resonanceFrequency(0.1, 100e-6);
  close(f0, 50.329212, 1e-6, 'f0');
  close(A.resonanceAngular(0.1, 100e-6), 316.227766, 1e-6, 'angular frequency');
});

test('the series RLC circuit reports the whole picture', () => {
  const r = A.seriesRLC({ f: 50, R: 30, L: 0.1, C: 100e-6, Vrms: 220 });
  assert.equal(r.ok, true);
  close(r.Z, 30.002871, 1e-6, 'Z');
  close(r.current, 7.332632, 1e-6, 'current');
  close(r.power, 1613.024571, 1e-5, 'power in R');
  assert.equal(r.atResonance, false);
  const res = A.seriesRLC({ f: A.resonanceFrequency(0.1, 100e-6), R: 30, L: 0.1, C: 100e-6, Vrms: 220 });
  assert.equal(res.atResonance, true, 'at f0 the reactance cancels');
  const shorted = A.seriesRLC({ f: A.resonanceFrequency(0.1, 100e-6), R: 0, L: 0.1, C: 100e-6, Vrms: 220 });
  assert.equal(shorted.ok, false, 'a circuit with no resistance at resonance has no real load');
});

test('transformers step voltage up and down by the turns ratio', () => {
  const down = A.transformer({ Vp: 220, Np: 500, Ns: 50 });
  close(down.ratio, 0.1, 1e-12, 'ratio');
  close(down.Vs, 22, 1e-12, 'secondary voltage');
  assert.equal(down.step, 'step-down');
  assert.equal(A.transformer({ Vp: 12, Np: 10, Ns: 100 }).step, 'step-up');
  assert.equal(A.transformer({ Vp: 12, Np: 10, Ns: 10 }).step, 'isolating (same voltage)');
  assert.equal(A.transformer({ Vp: 12, Np: 0, Ns: 10 }).ok, false, 'no primary turns is refused');
});

test('time constant and capacitor charge', () => {
  close(A.rcTimeConstant(1000, 100e-6), 0.1, 1e-12, 'RC');
  close(A.capacitiveCharge(100e-6, 220), 0.022, 1e-12, 'Q = CV');
});
