# Amer Karim - AC Circuits and Transformers Calculator

The Thanawiya alternating-current chapter as a working page: rms and peak values, inductive and
capacitive reactance, series RLC impedance, current, phase and power, resonance, and transformer
turns. Every number on the page comes from `lib.js`, the file the tests run.

Built by **Amer Karim**.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-AC-Circuits-Calculator/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-AC-Circuits-Calculator

## The maths it uses

```
V rms = V peak / √2                  XL = 2πfL
XC = 1 / (2πfC)                      Z  = √(R² + (XL − XC)²)
φ  = atan((XL − XC) / R)             f0 = 1 / (2π√(LC))
P  = I²R,  S = VI,  Q = VI sin φ     Vs / Vp = Ns / Np
```

## Worked example the tests assert

A series circuit with R = 30 Ω, L = 0.1 H, C = 100 µF on 220 V rms at 50 Hz:

- XL = 2π x 50 x 0.1 = **31.4159 Ω**
- XC = 1 / (2π x 50 x 100e-6) = **31.8310 Ω**
- X = XL − XC = −0.4151 Ω, so Z = √(30² + 0.4151²) = **30.0029 Ω**
- I = 220 / 30.0029 = **7.3326 A**, phase **−0.79°**, power factor **0.9999**
- P = I²R = **1613 W**, S = VI = **1613 VA**, and the tests check S² = P² + Q²

And the 30-40-50 triangle: R = 30 Ω, XL = 40 Ω gives Z = **50 Ω** with a phase of **53.13°**.

Resonance: L = 0.1 H with C = 100 µF gives f0 = **50.329 Hz**; drive the same circuit at exactly
its resonant frequency and Z falls to R with a power factor of 1, which the tests assert.

Transformer: 220 V across 100 turns with 50 secondary turns gives **110 V** (step-down) and, for a
2 A primary current, **4 A** on the secondary. 100 W in with 95 W out is **95 %** efficient with a
5 W loss.

## A real bug this pass found and fixed

At exact resonance, XL and XC cancel to about 1e-15 rather than to zero in floating point, so the
old guard `if (imp.Z === 0)` never fired: a circuit with R = 0 reported a current of 6.2e16 A. The
guard now refuses any impedance below 1e-9 Ω as "not a real series load", and a regression test
pins both the refusal and the fact that a genuine small resistance (0.01 Ω) still computes.

## Tests

```bash
npm test          # node --test, 12 groups
```

Covered: rms/peak round trips, rms of sampled values against A/√2, both reactance formulas, the
30-40-50 impedance and phase, resonance frequency and angular frequency, the full series RLC block
(current, each voltage, P, S, Q, power factor consistency), resonance behaviour, refusals (zero
frequency, zero impedance, zero primary turns), the transformer in all three modes, RC time constant
and charge.

CI runs `node --check lib.js`, the suite on Node 18, 20 and 22, and checks the page still loads
`lib.js` and still carries its calculators.

## Layout

```
index.html   the page: five calculators, all maths delegated to lib.js
lib.js       the library (UMD: browser global AcLib, or require in Node)
test/        node:test suite against lib.js
```

## Limits

- Ideal components only: no winding resistance, no core loss, no temperature effects.
- Capacitance is entered in microfarads on the page.
- The transformer model assumes an ideal transformer apart from the efficiency you type in.

## License

MIT, Copyright (c) 2026 Amer Karim. See [LICENSE](LICENSE).
