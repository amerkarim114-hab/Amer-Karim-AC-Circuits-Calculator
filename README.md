<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or One Day</a>
</p>

---

# Amer Karim - AC Circuits and Transformers

rms and peak values, reactance, impedance, phase angle, resonance, the full series RLC circuit and
transformers, for the Thanawiya AC unit.

Built by **Amer Karim**.

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-AC-Circuits-Calculator/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-AC-Circuits-Calculator

## The files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | the page: the same panels, the same words, the same ids |
| `lib.js` | the rules in JavaScript; the page and the tests both use this file |
| `app.mjs` | reads the fields, calls `lib.js`, writes the table |
| `cli.mjs` | the same rules as a command line, one command per line |
| `logic.py`, `logic.cpp`, `Logic.java` | the same rules in Python, C++ and Java |
| `cases.json` | 21 fixtures, each storing the whole expected output line |
| `verify.py` | runs the fixtures through all four languages and compares the text |
| `logic.test.mjs`, `test/ac.test.mjs` | the worked examples, asserted with node |

## Running it

```
node --test          # the worked examples
python3 verify.py    # the same fixtures in JavaScript, Python, C++ and Java
node cli.mjs "rlc 50 30 0.1 100e-6 220"
```

The command line takes one command per line on stdin:

```
rms peak      mean v1 v2 ...      rmsSamples v1 v2 ...
xl L f        xc C f              z R XL XC        phase R XL XC
f0 L C        w0 L C              rlc f R L C Vrms
transformer Vp Np Ns              rc R C           q C V
```

## Two decisions that keep the four languages identical

- **Impedance is `sqrt(R*R + X*X)`**, not `hypot`, which is allowed to differ in the last digit
  between libraries, and every language runs the same three operations.
- **One number writer, `number6`**, prints every value to six decimals, rounding half away from
  zero, because language formatters disagree on halves and on exponents.

The series RLC refuses a circuit whose impedance is effectively zero rather than printing a
meaningless current; that rule lives in all four languages and has its own fixture.

## Worked examples the tests assert

- **311 V peak** is **219.910209 V rms**, and **220 V rms** is **311.126984 V peak**.
- **XL at 50 Hz with 0.1 H** is **31.415927 ohm**; **XC with 100 uF at 50 Hz** is **31.830989 ohm**.
- **50 Hz, R 30 ohm, L 0.1 H, C 100 uF, 220 V** gives Z **30.002871 ohm**, current **7.332632 A**,
  phase **-0.792660 degrees**, and it is not resonant. At **50.329212 Hz** it is resonant.
