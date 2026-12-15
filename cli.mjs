// Command line for the AC circuit rules: one command per line on stdin.
// The output is plain text so verify.py can compare it exactly in every language.
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const A = require('./lib.js');

const FAIL = 'INVALID_INPUT';
function num(x) {
  const p = 1000000, n = Math.floor(Math.abs(x) * p + 0.5), s = String(n).padStart(7, '0');
  return (x < 0 && n !== 0 ? '-' : '') + s.slice(0, s.length - 6) + '.' + s.slice(s.length - 6);
}
function arg(parts, i) {
  const v = Number(parts[i]);
  if (!isFinite(v)) throw new Error(FAIL);
  return v;
}
function run(line) {
  const parts = line.trim().split(/\s+/);
  const cmd = parts[0];
  if (cmd === 'rms') return 'OK ' + num(A.rms(arg(parts, 1)));
  if (cmd === 'peak') return 'OK ' + num(A.peak(arg(parts, 1)));
  if (cmd === 'mean') {
    const values = parts.slice(1).map(Number);
    if (!values.length || values.some(v => !isFinite(v))) throw new Error(FAIL);
    const m = A.meanOf(values);
    if (m === null) throw new Error(FAIL);
    return 'OK ' + num(m);
  }
  if (cmd === 'rmsSamples') {
    const values = parts.slice(1).map(Number);
    if (!values.length || values.some(v => !isFinite(v))) throw new Error(FAIL);
    const m = A.rmsOfValues(values);
    if (m === null) throw new Error(FAIL);
    return 'OK ' + num(m);
  }
  if (cmd === 'xl') return 'OK ' + num(A.inductiveReactance(arg(parts, 1), arg(parts, 2)));
  if (cmd === 'xc') {
    const r = A.capacitiveReactance(arg(parts, 1), arg(parts, 2));
    if (!r.ok) throw new Error(FAIL);
    return 'OK ' + num(r.XC);
  }
  if (cmd === 'z') {
    const r = A.impedance(arg(parts, 1), arg(parts, 2), arg(parts, 3));
    return 'OK ' + num(r.Z) + ' ' + num(r.X);
  }
  if (cmd === 'phase') return 'OK ' + num(A.phaseAngleDeg(arg(parts, 1), arg(parts, 2), arg(parts, 3)));
  if (cmd === 'f0') return 'OK ' + num(A.resonanceFrequency(arg(parts, 1), arg(parts, 2)));
  if (cmd === 'w0') return 'OK ' + num(A.resonanceAngular(arg(parts, 1), arg(parts, 2)));
  if (cmd === 'rlc') {
    const r = A.seriesRLC({ f: arg(parts, 1), R: arg(parts, 2), L: arg(parts, 3), C: arg(parts, 4), Vrms: arg(parts, 5) });
    if (!r.ok) throw new Error(FAIL);
    return 'OK ' + [r.XL, r.XC, r.X, r.Z, r.current, r.phaseDeg, r.powerFactor, r.V_R, r.V_L, r.V_C, r.power, r.apparentPower, r.reactivePower].map(num).join(' ') + ' ' + (r.atResonance ? 'resonant' : 'not-resonant');
  }
  if (cmd === 'transformer') {
    const r = A.transformer({ Vp: arg(parts, 1), Np: arg(parts, 2), Ns: arg(parts, 3) });
    if (!r.ok) throw new Error(FAIL);
    return 'OK ' + num(r.ratio) + ' ' + num(r.Vs) + ' ' + r.step;
  }
  if (cmd === 'rc') return 'OK ' + num(A.rcTimeConstant(arg(parts, 1), arg(parts, 2)));
  if (cmd === 'q') return 'OK ' + num(A.capacitiveCharge(arg(parts, 1), arg(parts, 2)));
  throw new Error('UNKNOWN_COMMAND ' + cmd);
}

const args = process.argv.slice(2);
const lines = args.length ? [args.join(' ')] : createInterface({ input: process.stdin });
for await (const line of lines) {
  if (!line.trim()) continue;
  try { console.log(run(line)); } catch (error) { console.log('ERROR ' + error.message); }
}
