"""AC circuits in Python, with the same rules and the same digits as lib.js.

Reactance, impedance and resonance written the same way in every language, and every
number printed by number6 so the four ports agree to six decimals.
"""
import math
import sys

FAIL = 'INVALID_INPUT'
PI = math.pi
T = 2 * PI


def number6(x):
    n = math.floor(abs(x) * 1000000 + 0.5)
    s = str(int(n)).rjust(7, '0')
    return ('-' if (x < 0 and n != 0) else '') + s[:-6] + '.' + s[-6:]


def rms(peak_value):
    return peak_value / math.sqrt(2.0)


def peak(rms_value):
    return rms_value * math.sqrt(2.0)


def mean_of(values):
    if not values:
        return None
    return sum(values) / len(values)


def rms_of_values(values):
    if not values:
        return None
    total = 0.0
    for v in values:
        total += v * v
    return math.sqrt(total / len(values))


def inductive_reactance(inductance, frequency):
    return T * frequency * inductance


def capacitive_reactance(capacitance, frequency):
    if not frequency:
        return None
    return 1 / (T * frequency * capacitance)


def impedance(resistance, xl, xc):
    x = xl - xc
    return {'Z': math.sqrt(resistance * resistance + x * x), 'X': x}


def phase_angle_deg(resistance, xl, xc):
    return math.atan2(xl - xc, resistance) * 180 / PI


def resonance_frequency(inductance, capacitance):
    return 1 / (T * math.sqrt(inductance * capacitance))


def resonance_angular(inductance, capacitance):
    return 1 / math.sqrt(inductance * capacitance)


def series_rlc(f, resistance, inductance, capacitance, vrms):
    if not f:
        return None
    xl = inductive_reactance(inductance, f)
    xc = capacitive_reactance(capacitance, f)
    if xc is None:
        return None
    imp = impedance(resistance, xl, xc)
    if not math.isfinite(imp['Z']) or imp['Z'] < 1e-9:
        return None
    current = vrms / imp['Z']
    phi = phase_angle_deg(resistance, xl, xc)
    pf = math.cos(phi * PI / 180)
    return {
        'XL': xl, 'XC': xc, 'X': imp['X'], 'Z': imp['Z'],
        'current': current, 'phaseDeg': phi, 'powerFactor': pf,
        'V_R': current * resistance, 'V_L': current * xl, 'V_C': current * xc,
        'power': current * current * resistance,
        'apparentPower': vrms * current,
        'reactivePower': vrms * current * math.sin(phi * PI / 180),
        'atResonance': abs(imp['X']) < 1e-9,
    }


def transformer(vp, np, ns):
    if not np:
        return None
    ratio = ns / np
    vs = vp * ratio
    step = 'step-up' if ratio > 1 else ('step-down' if ratio < 1 else 'isolating (same voltage)')
    return {'ratio': ratio, 'Vs': vs, 'step': step}


def rc_time_constant(resistance, capacitance):
    return resistance * capacitance


def capacitive_charge(capacitance, voltage):
    return capacitance * voltage


def number(token):
    try:
        v = float(token)
    except ValueError:
        raise ValueError(FAIL)
    if not math.isfinite(v):
        raise ValueError(FAIL)
    return v


def run(line):
    parts = line.split()
    cmd = parts[0]
    if cmd == 'rms':
        return 'OK ' + number6(rms(number(parts[1])))
    if cmd == 'peak':
        return 'OK ' + number6(peak(number(parts[1])))
    if cmd == 'mean':
        values = [number(p) for p in parts[1:]]
        m = mean_of(values)
        if m is None:
            raise ValueError(FAIL)
        return 'OK ' + number6(m)
    if cmd == 'rmsSamples':
        values = [number(p) for p in parts[1:]]
        m = rms_of_values(values)
        if m is None:
            raise ValueError(FAIL)
        return 'OK ' + number6(m)
    if cmd == 'xl':
        return 'OK ' + number6(inductive_reactance(number(parts[1]), number(parts[2])))
    if cmd == 'xc':
        v = capacitive_reactance(number(parts[1]), number(parts[2]))
        if v is None:
            raise ValueError(FAIL)
        return 'OK ' + number6(v)
    if cmd == 'z':
        r = impedance(number(parts[1]), number(parts[2]), number(parts[3]))
        return 'OK ' + number6(r['Z']) + ' ' + number6(r['X'])
    if cmd == 'phase':
        return 'OK ' + number6(phase_angle_deg(number(parts[1]), number(parts[2]), number(parts[3])))
    if cmd == 'f0':
        return 'OK ' + number6(resonance_frequency(number(parts[1]), number(parts[2])))
    if cmd == 'w0':
        return 'OK ' + number6(resonance_angular(number(parts[1]), number(parts[2])))
    if cmd == 'rlc':
        r = series_rlc(number(parts[1]), number(parts[2]), number(parts[3]), number(parts[4]), number(parts[5]))
        if r is None:
            raise ValueError(FAIL)
        fields = ['XL', 'XC', 'X', 'Z', 'current', 'phaseDeg', 'powerFactor', 'V_R', 'V_L', 'V_C', 'power', 'apparentPower', 'reactivePower']
        out = ' '.join(number6(r[f]) for f in fields)
        return 'OK ' + out + (' resonant' if r['atResonance'] else ' not-resonant')
    if cmd == 'transformer':
        r = transformer(number(parts[1]), number(parts[2]), number(parts[3]))
        if r is None:
            raise ValueError(FAIL)
        return 'OK ' + number6(r['ratio']) + ' ' + number6(r['Vs']) + ' ' + r['step']
    if cmd == 'rc':
        return 'OK ' + number6(rc_time_constant(number(parts[1]), number(parts[2])))
    if cmd == 'q':
        return 'OK ' + number6(capacitive_charge(number(parts[1]), number(parts[2])))
    raise ValueError('UNKNOWN_COMMAND ' + cmd)


def main(argv):
    lines = [' '.join(argv)] if argv else sys.stdin.read().splitlines()
    for line in lines:
        if not line.strip():
            continue
        try:
            print(run(line.strip()))
        except ValueError as error:
            print('ERROR ' + str(error))


if __name__ == '__main__':
    main(sys.argv[1:])
