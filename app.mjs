// Page wiring for the AC circuits tool: read the fields, call lib.js, write the table.
// Every number comes from lib.js; this file only moves values in and out of the page.
const AcLib = window.AcLib;

function $(id){ return document.getElementById(id); }
function num(id){ var v = parseFloat($(id).value); return isFinite(v) ? v : NaN; }
function fmt(v, dp){
  if (v === null || v === undefined || !isFinite(v)) return '\u2014';
  var d = (dp === undefined) ? 4 : dp;
  var p = Math.pow(10, d);
  var r = Math.round(v * p) / p;
  if (Object.is(r, -0)) r = 0;
  return String(r);
}
function table(el, pairs){
  var h = '<table>';
  for (var i = 0; i < pairs.length; i++) h += '<tr><td>' + pairs[i][0] + '</td><td>' + pairs[i][1] + '</td></tr>';
  el.innerHTML = h + '</table>';
}
function fail(el, m){ el.innerHTML = '<span class="err">' + m + '</span>'; }

$('btnRms').onclick = function(){
  var p = num('pk');
  if (!isFinite(p)) { fail($('outRms'), 'Enter a peak value.'); return; }
  table($('outRms'), [
    ['Peak', fmt(p, 3) + ' V'],
    ['RMS', fmt(AcLib.rms(p), 3) + ' V'],
    ['Peak to peak', fmt(2 * p, 3) + ' V']
  ]);
};

$('btnPeak').onclick = function(){
  var r = num('rmsv');
  if (!isFinite(r)) { fail($('outPeak'), 'Enter an rms value.'); return; }
  table($('outPeak'), [
    ['RMS', fmt(r, 3) + ' V'],
    ['Peak', fmt(AcLib.peak(r), 3) + ' V'],
    ['Peak to peak', fmt(2 * AcLib.peak(r), 3) + ' V']
  ]);
};

$('btnRlc').onclick = function(){
  var f = num('f'), Lh = num('L'), Cuf = num('C'), R = num('R'), V = num('V');
  if (!isFinite(f) || !isFinite(Lh) || !isFinite(Cuf) || !isFinite(R) || !isFinite(V)) { fail($('outRlc'), 'Fill every box with a number.'); return; }
  var r = AcLib.seriesRLC({ f: f, R: R, L: Lh, C: Cuf * 1e-6, Vrms: V });
  if (!r.ok) { fail($('outRlc'), r.reason); return; }
  var rows = [
    ['Inductive reactance X_L', fmt(r.XL) + ' \u03a9'],
    ['Capacitive reactance X_C', fmt(r.XC) + ' \u03a9'],
    ['Net reactance X_L \u2212 X_C', fmt(r.X) + ' \u03a9'],
    ['Impedance Z', fmt(r.Z) + ' \u03a9'],
    ['Current I', fmt(r.current) + ' A'],
    ['Phase angle', fmt(r.phaseDeg, 2) + '\u00b0 (' + (r.phaseDeg > 0 ? 'current lags voltage' : (r.phaseDeg < 0 ? 'current leads voltage' : 'in phase')) + ')'],
    ['Power factor cos \u03c6', fmt(r.powerFactor)],
    ['Voltage across R', fmt(r.V_R) + ' V'],
    ['Voltage across L', fmt(r.V_L) + ' V'],
    ['Voltage across C', fmt(r.V_C) + ' V'],
    ['True power', fmt(r.power) + ' W'],
    ['Apparent power', fmt(r.apparentPower) + ' VA'],
    ['Reactive power', fmt(r.reactivePower) + ' var']
  ];
  if (r.atResonance) rows.push(['Note', 'this frequency is the resonant one']);
  table($('outRlc'), rows);
};

$('btnRes').onclick = function(){
  var Lh = num('rL'), Cuf = num('rC');
  if (!isFinite(Lh) || !isFinite(Cuf) || Lh <= 0 || Cuf <= 0) { fail($('outRes'), 'Inductance and capacitance must be positive numbers.'); return; }
  var C = Cuf * 1e-6;
  var f0 = AcLib.resonanceFrequency(Lh, C);
  table($('outRes'), [
    ['Resonant frequency', fmt(f0, 3) + ' Hz'],
    ['Angular frequency \u03c9\u2080', fmt(AcLib.resonanceAngular(Lh, C), 3) + ' rad/s'],
    ['X_L = X_C at resonance', fmt(AcLib.inductiveReactance(Lh, f0)) + ' \u03a9']
  ]);
};

$('btnTrafo').onclick = function(){
  var Vp = num('tVp'), Np = num('tNp'), Ns = num('tNs'), Ip = num('tIp');
  if (!isFinite(Vp) || !isFinite(Np) || !isFinite(Ns)) { fail($('outTrafo'), 'Fill in the voltage and both turn counts.'); return; }
  var r = AcLib.transformer({ Vp: Vp, Np: Np, Ns: Ns, Ip: isFinite(Ip) ? Ip : null });
  if (!r.ok) { fail($('outTrafo'), r.reason); return; }
  var rows = [
    ['Turns ratio N_s / N_p', fmt(r.ratio)],
    ['Secondary voltage', fmt(r.Vs, 3) + ' V'],
    ['Type', r.step]
  ];
  if (r.Is !== undefined) {
    rows.push(['Secondary current', fmt(r.Is, 3) + ' A']);
    rows.push(['Power check', 'V_p I_p = ' + fmt(Vp * Ip, 2) + ' W, V_s I_s = ' + fmt(r.Vs * r.Is, 2) + ' W']);
  }
  table($('outTrafo'), rows);
};

$('btnEff').onclick = function(){
  var Pin = num('tPin'), Pout = num('tPout');
  if (!isFinite(Pin) || !isFinite(Pout) || Pin === 0) { fail($('outEff'), 'Enter both powers, with a non-zero input.'); return; }
  var r = AcLib.transformer({ Vp: 1, Np: 1, Ns: 1, Pin: Pin, Pout: Pout });
  table($('outEff'), [
    ['Efficiency', fmt(r.efficiencyPercent, 2) + ' %'],
    ['Power lost as heat', fmt(r.loss, 2) + ' W']
  ]);
};
