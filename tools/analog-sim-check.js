#!/usr/bin/env node
/* Checks the analog circuit solver (content/analog/builder/engine.js) against hand calculations.
 *
 *   node tools/analog-sim-check.js            every check, one line each, then a summary
 *   node tools/analog-sim-check.js --quiet    only the failures, the timings and the summary
 *
 * No dependencies. Exits 1 if any check fails. Every expected value below is worked out from circuit
 * theory in the comment or the code next to it, never copied from the solver's own output.
 * A tolerance is always "relative to the expected value" unless it says volts or amps. */
'use strict';
const path = require('path');
global.EL = global.EL || {};
require(path.join(__dirname, '..', 'content', 'analog', 'builder', 'engine.js'));
const S = global.EL.analogSim;
const QUIET = process.argv.indexOf('--quiet') >= 0;

/* ------------------------------------------------------------------ the little test harness */
let passed = 0, failed = 0, scanned = 0, badNumbers = 0;
const fmt = (v) => (typeof v === 'number' ? String(+v.toPrecision(6)) : String(v));
function line(pass, name, want, got) {
  if (pass) passed++; else failed++;
  if (pass && QUIET) return;
  console.log((pass ? 'ok    ' : 'FAIL  ') + name + (want === undefined ? '' : '   [want ' + want + '; got ' + got + ']'));
}
/** |got − want| ≤ rel·|want| + abs */
function near(name, got, want, rel, abs) {
  const tol = (rel || 0) * Math.abs(want) + (abs || 0);
  line(typeof got === 'number' && Math.abs(got - want) <= tol, name, fmt(want) + ' ± ' + fmt(tol), fmt(got));
}
function within(name, got, lo, hi) { line(typeof got === 'number' && got >= lo && got <= hi, name, fmt(lo) + ' … ' + fmt(hi), fmt(got)); }
function yes(name, cond, got) { line(!!cond, name, cond ? undefined : 'true', got === undefined ? 'false' : typeof got === 'string' ? got : JSON.stringify(got)); }
function group(title, fn) {
  if (!QUIET) console.log('\n== ' + title);
  try { fn(); } catch (e) { line(false, title + ': the checks stopped', 'no exception', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e)); }
}
/** Every result that passes through here is searched for NaN and ±Infinity (reported once, at the end). */
function seen(o) {
  scanned++;
  const walk = (v, depth) => {
    if (typeof v === 'number') { if (!isFinite(v)) badNumbers++; return; }
    if (!v || typeof v !== 'object' || depth > 6) return;
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (let i = 0; i < v.length; i++) walk(v[i], depth + 1); return; }
    for (const k in v) walk(v[k], depth + 1);
  };
  walk(o, 0);
  return o;
}

/* ------------------------------------------------------------------ building netlists */
/** N('R1 R a b', { value: 1000 }): id, type, then the nodes ("-" = a pin left unconnected). */
const N = (spec, extra) => {
  const w = spec.trim().split(/\s+/);
  return Object.assign({ id: w[0], type: w[1], nodes: w.slice(2).map((n) => (n === '-' ? null : n)) }, extra);
};
const make = (els, opt) => S.create({ elements: els }, opt);
/** Operating point of a circuit, with the power balance checked: the powers of all parts must add up to zero. */
function dcOf(name, els, opt) {
  const sim = Array.isArray(els) ? make(els, opt) : els;
  const r = seen(sim.dc());
  if (!r.ok) throw new Error(name + ': no operating point: ' + (r.error || sim.error));
  let sum = 0, mag = 0;
  for (const id of sim.ids) { const p = r.p(id); sum += p; mag += Math.abs(p); }
  line(Math.abs(sum) <= 1e-6 * mag + 1e-9, name + ': power balance, the p of all parts adds up to 0', '0 ± ' + fmt(1e-6 * mag + 1e-9) + ' W', fmt(sum) + ' W');
  return { sim, r };
}
function tran(sim, o) {
  const r = seen(sim.transient(o));
  if (!r.ok) throw new Error('transient failed: ' + r.error);
  return r;
}

/* ------------------------------------------------------------------ reading waveforms */
/** Times at which y crosses level (dir +1 rising, −1 falling), by straight-line interpolation, after time `from`. */
function crossings(t, y, level, dir, from) {
  const out = [];
  for (let k = 1; k < t.length; k++) {
    if (t[k] < (from || 0)) continue;
    const a = y[k - 1] - level, b = y[k] - level;
    if ((dir > 0 && a < 0 && b >= 0) || (dir < 0 && a > 0 && b <= 0)) out.push(t[k - 1] + (t[k] - t[k - 1]) * a / (a - b));
  }
  return out;
}
const freqOf = (zc) => (zc.length > 1 ? (zc.length - 1) / (zc[zc.length - 1] - zc[0]) : 0);
function range(y, k0, k1) {
  let lo = Infinity, hi = -Infinity;
  for (let k = k0; k <= (k1 == null ? y.length - 1 : k1); k++) { if (y[k] < lo) lo = y[k]; if (y[k] > hi) hi = y[k]; }
  return { lo, hi, pp: hi - lo };
}
/** Local maxima of y as [time, value], refined with a parabola through the three samples around each. */
function peaks(t, y) {
  const out = [];
  for (let k = 1; k < y.length - 1; k++) {
    if (!(y[k] > y[k - 1] && y[k] >= y[k + 1])) continue;
    const a = y[k - 1], b = y[k], c = y[k + 1], d = a - 2 * b + c, x = d ? 0.5 * (a - c) / d : 0;
    out.push([t[k] + x * (t[k + 1] - t[k]), b - 0.25 * (a - c) * x]);
  }
  return out;
}
/** Frequency at which an AC series (dB) first crosses `level` going down, from index k0, interpolated on log f. */
function fallsTo(f, db, level, k0, step) {
  for (let k = k0; k + step >= 0 && k + step < f.length; k += step) {
    if (db[k] >= level && db[k + step] < level) {
      const u = (db[k] - level) / (db[k] - db[k + step]);
      return Math.exp(Math.log(f[k]) + u * (Math.log(f[k + step]) - Math.log(f[k])));
    }
  }
  return NaN;
}
const acAt = (r, q, k) => ({ db: r.series[q].db[k], phase: r.series[q].phase[k], mag: r.series[q].mag[k] });

/* ================================================================== 1. DC, linear */
group('DC operating point, linear circuits', () => {
  let c = dcOf('voltage divider', [N('V1 V a 0', { dc: 10 }), N('R1 R a b', { value: 1000 }), N('R2 R b 0', { value: 3000 })]);
  near('voltage divider: 10 V over 1 k + 3 k gives 7.5 V', c.r.v('b'), 7.5, 1e-6);
  near('voltage divider: 2.5 mA through R1 (first node → second)', c.r.i('R1'), 2.5e-3, 1e-6);
  near('voltage divider: the source delivers 25 mW (p is negative)', c.r.p('V1'), -25e-3, 1e-6);
  near('voltage divider: R2 dissipates 18.75 mW', c.r.p('R2'), 18.75e-3, 1e-6);
  near('voltage divider: vd(a, b) = 2.5 V', c.r.vd('a', 'b'), 2.5, 1e-6);

  // 12 V, 1 k on top, 2 k ∥ 2 k below: 6 V, 3 mA in each lower resistor
  c = dcOf('loaded divider', [N('V1 V a 0', { dc: 12 }), N('R1 R a b', { value: 1000 }), N('R2 R b 0', { value: 2000 }), N('RL R b 0', { value: 2000 })]);
  near('loaded divider: 6 V', c.r.v('b'), 6, 1e-6);
  near('loaded divider: 3 mA in the load', c.r.i('RL'), 3e-3, 1e-6);

  // Three meshes, two sources. Node equations (kΩ, mA):  1.75·Vb − Vc = 5  and  2.5·Vc − Vb = 5
  //   → Vc = 110/27 V, Vb = 140/27 V; I(R1) = (10 − Vb)/2k = 65/27 mA; V2 delivers (5 − Vc)/1k = 25/27 mA
  c = dcOf('three-loop network', [
    N('V1 V a 0', { dc: 10 }), N('R1 R a b', { value: 2000 }), N('R2 R b 0', { value: 4000 }), N('R3 R b c', { value: 1000 }),
    N('R4 R c 0', { value: 2000 }), N('R5 R c d', { value: 1000 }), N('V2 V d 0', { dc: 5 })]);
  near('three-loop network: Vb = 140/27 V', c.r.v('b'), 140 / 27, 1e-6);
  near('three-loop network: Vc = 110/27 V', c.r.v('c'), 110 / 27, 1e-6);
  near('three-loop network: I(R1) = 65/27 mA', c.r.i('R1'), 65 / 27e3, 1e-6);
  near('three-loop network: V2 delivers 25/27 mA (i negative)', c.r.i('V2'), -25 / 27e3, 1e-6);

  // Wheatstone bridge: 1 k / 2 k against 3 k / 6 k is balanced. With R4 = 3 k: Thévenin from the detector,
  //   Voc = 10·(2/3 − 1/2) = 1.6667 V, Rth = 1k∥2k + 3k∥3k = 2166.7 Ω, so I(R5 = 500 Ω) = 0.625 mA, 0.3125 V
  c = dcOf('Wheatstone bridge, balanced', [
    N('V1 V t 0', { dc: 10 }), N('R1 R t a', { value: 1000 }), N('R2 R a 0', { value: 2000 }), N('R3 R t b', { value: 3000 }),
    N('R4 R b 0', { value: 6000 }), N('R5 R a b', { value: 500 })]);
  near('Wheatstone bridge, balanced: no detector current', c.r.i('R5'), 0, 0, 1e-10);
  near('Wheatstone bridge, balanced: both mid-points at 6.667 V', c.r.v('a'), 20 / 3, 1e-6);
  yes('Wheatstone bridge: set(R4, 3 k) accepted', c.sim.set('R4', { value: 3000 }).ok);
  c = dcOf('Wheatstone bridge, unbalanced', c.sim);
  near('Wheatstone bridge, unbalanced: detector current 0.625 mA', c.r.i('R5'), 0.625e-3, 1e-6);
  near('Wheatstone bridge, unbalanced: 0.3125 V across the detector', c.r.vd('a', 'b'), 0.3125, 1e-6);

  // 3 mA into 1 k ∥ 2 k ∥ 6 k (0.6 kΩ): 1.8 V; the current comes out of the source's second node
  c = dcOf('current source', [N('I1 I 0 x', { dc: 3e-3 }), N('R1 R x 0', { value: 1000 }), N('R2 R x 0', { value: 2000 }), N('R3 R x 0', { value: 6000 })]);
  near('current source into three parallel resistors: 1.8 V', c.r.v('x'), 1.8, 1e-6);
  near('current source: 1.8 mA in the 1 k', c.r.i('R1'), 1.8e-3, 1e-6);
  near('current source: 0.3 mA in the 6 k', c.r.i('R3'), 0.3e-3, 1e-6);
  near('current source: delivers 5.4 mW', c.r.p('I1'), -5.4e-3, 1e-6);

  // potentiometer 10 k at pos 0.3 (3 k from a to the wiper, 7 k below), wiper loaded with 10 k:
  //   Vw = 10 · (7k ∥ 10k) / (3k + 7k ∥ 10k) = 5.78512 V
  c = dcOf('potentiometer', [N('V1 V a 0', { dc: 10 }), N('P1 POT a w 0', { value: 10000, pos: 0.3 }), N('RL R w 0', { value: 10000 })]);
  const low = 7000 * 10000 / 17000;
  near('potentiometer at 0.3, loaded: 5.785 V on the wiper', c.r.v('w'), 10 * low / (3000 + low), 1e-6);
  c.sim.set('P1', { pos: 0 });
  within('potentiometer at 0: wiper at the top (10 V less a hair)', seen(c.sim.dc()).v('w'), 9.99, 10);
  c.sim.set('P1', { pos: 1 });
  const rp = seen(c.sim.dc());
  within('potentiometer at 1: wiper at the bottom, not exactly 0 Ω', rp.v('w'), 1e-6, 0.01);
  near('potentiometer at 1: the track still carries 1 mA', rp.pins('P1').a, 1e-3, 1e-3);

  // Thévenin equivalent of the first divider at b: 7.5 V behind 1 k ∥ 3 k = 750 Ω
  const th = seen(make([N('V1 V a 0', { dc: 10 }), N('R1 R a b', { value: 1000 }), N('R2 R b 0', { value: 3000 })]).thevenin('b', '0'));
  yes('thevenin: ok', th.ok, th.error);
  near('thevenin: vth = 7.5 V', th.vth, 7.5, 1e-6);
  near('thevenin: rth = 750 Ω', th.rth, 750, 1e-6);
  near('thevenin: isc = 10 mA', th.isc, 10e-3, 1e-6);
  const thd = seen(make([N('V1 V a 0', { dc: 10 }), N('R1 R a b', { value: 1000 }), N('D1 D b 0')]).thevenin('b', '0'));
  yes('thevenin: refuses a circuit with a diode, naming it', !thd.ok && thd.code === 'nonlinear' && /D1/.test(thd.error), thd);

  // meters: an ammeter in series reads the current, a 10 MΩ voltmeter across R2 loads it by 0.02 %
  c = dcOf('meters', [N('V1 V a 0', { dc: 10 }), N('AM1 AM a m'), N('R1 R m b', { value: 1000 }), N('R2 R b 0', { value: 3000 }), N('VM1 VM b 0')]);
  const par = 3000 * 10e6 / (3000 + 10e6);
  near('ammeter reads the loop current', c.r.i('AM1'), 10 / (1000 + par), 1e-6);
  near('voltmeter reads 7.5 V less its own loading', c.r.info('VM1').v, 10 * par / (1000 + par), 1e-6);
});

/* ================================================================== 2. DC, nonlinear */
/** Current in a source vs, resistor r and diode in series, by bisection on  vs = r·i + n·VT·ln(i/is + 1) + rs·i. */
function diodeLoop(model, vs, r) {
  const m = S.DIODES[model];
  let lo = 0, hi = vs / r;
  for (let k = 0; k < 200; k++) {
    const i = 0.5 * (lo + hi), f = vs - r * i - m.n * S.VT * Math.log(i / m.is + 1) - m.rs * i;
    if (f > 0) lo = i; else hi = i;
  }
  return 0.5 * (lo + hi);
}
const ceBias = (type, sign) => [     // voltage-divider bias: 12 V, 47 k / 10 k, RC 3.3 k, RE 1 k
  N('VCC V vcc 0', { dc: 12 * sign }), N('R1 R vcc b', { value: 47e3 }), N('R2 R b 0', { value: 10e3 }),
  N('RC R vcc c', { value: 3300 }), N('RE R e 0', { value: 1000 }), N('Q1 ' + type + ' c b e')];

group('DC operating point, diodes and transistors', () => {
  let c = dcOf('diode and resistor', [N('V1 V a 0', { dc: 5 }), N('R1 R a k', { value: 1000 }), N('D1 D k 0')]);
  near('diode + 1 k from 5 V: current agrees with the Shockley equation solved by bisection', c.r.i('D1'), diodeLoop('silicon', 5, 1000), 1e-6);
  within('diode: forward voltage of a small silicon diode at about 4 mA', c.r.v('k'), 0.6, 0.75);
  yes('diode: info says "on"', c.r.info('D1').state === 'on', c.r.info('D1'));
  c = dcOf('diode reversed', [N('V1 V a 0', { dc: -5 }), N('R1 R a k', { value: 1000 }), N('D1 D k 0')]);
  near('diode reversed: no current, all 5 V across it', c.r.v('k'), -5, 1e-6);
  yes('diode reversed: info says "off"', c.r.info('D1').state === 'off', c.r.info('D1'));
  c = dcOf('silicon diode at 1 mA', [N('I1 I 0 a', { dc: 1e-3 }), N('D1 D a 0')]);
  near('silicon diode: 0.65 V at 1 mA', c.r.v('a'), 0.65, 0, 0.002);

  c = dcOf('LED and resistor', [N('V1 V a 0', { dc: 5 }), N('R1 R a k', { value: 330 }), N('D1 D k 0', { model: 'led-red' })]);
  near('red LED + 330 Ω from 5 V: current agrees with bisection', c.r.i('D1'), diodeLoop('led-red', 5, 330), 1e-6);
  within('red LED + 330 Ω: about (5 − 1.8)/330 = 9.7 mA', c.r.i('D1'), 9.2e-3, 10.2e-3);
  [['led-red', 1.8], ['led-yellow', 2.0], ['led-green', 2.1], ['led-blue', 3.0], ['led-white', 3.0]].forEach(([model, vf]) => {
    const r = seen(make([N('I1 I 0 a', { dc: 10e-3 }), N('D1 D a 0', { model })]).dc());
    near(model + ': ' + vf + ' V at 10 mA', r.v('a'), vf, 0, 0.005);
  });

  // Zener regulator: 12 V, 470 Ω, 5.1 V Zener, 1 k load: (12 − 5.1)/470 = 14.7 mA, 5.1 mA to the load, 9.6 mA in the Zener
  const zener = (rl, vin) => [N('V1 V in 0', { dc: vin }), N('RS R in out', { value: 470 }), N('DZ D 0 out', { model: 'zener', bv: 5.1 }), N('RL R out 0', { value: rl })];
  c = dcOf('Zener regulator', zener(1000, 12));
  within('Zener regulator, regulating: output near 5.1 V', c.r.v('out'), 5.0, 5.25);
  yes('Zener regulator, regulating: info says "breakdown"', c.r.info('DZ').state === 'breakdown', c.r.info('DZ'));
  near('Zener regulator: Zener current = series current − load current', -c.r.i('DZ'), c.r.i('RS') - c.r.i('RL'), 1e-6);
  const v15 = seen(make(zener(1000, 15)).dc()).v('out');
  within('Zener regulator: input 12 → 15 V moves the output by less than 0.15 V', v15 - c.r.v('out'), 0.001, 0.15);
  c = dcOf('Zener regulator, overloaded', zener(220, 12));
  near('Zener regulator out of regulation (220 Ω load): just a divider, 12·220/690 = 3.826 V', c.r.v('out'), 12 * 220 / 690, 1e-3);
  yes('Zener regulator out of regulation: info says "off"', c.r.info('DZ').state === 'off', c.r.info('DZ'));

  // BJT, fixed bias: 12 V, RB 1 M, RC 4.7 k
  c = dcOf('BJT fixed bias', [N('VCC V vcc 0', { dc: 12 }), N('RB R vcc b', { value: 1e6 }), N('RC R vcc c', { value: 4700 }), N('Q1 NPN c b 0')]);
  let q = c.r.pins('Q1');
  near('BJT fixed bias: I_C = β·I_B with β = 100', q.c / q.b, 100, 1e-4);
  near('BJT fixed bias: KCL at the base, I_B = (12 − V_BE)/R_B', q.b, (12 - c.r.v('b')) / 1e6, 1e-6);
  near('BJT fixed bias: KCL at the collector, I_C = (12 − V_C)/R_C', q.c, (12 - c.r.v('c')) / 4700, 1e-6);
  near('BJT fixed bias: I_E = −(I_C + I_B)', q.e, -(q.c + q.b), 1e-9);
  within('BJT fixed bias: V_BE', c.r.v('b'), 0.6, 0.72);
  within('BJT fixed bias: I_C about β·(12 − 0.65)/1 M = 1.13 mA', q.c, 1.12e-3, 1.15e-3);
  yes('BJT fixed bias: info says "active"', c.r.info('Q1').region === 'active', c.r.info('Q1').region);

  // voltage-divider bias: V_th = 12·10/57 = 2.105 V, R_th = 8.246 k, I_B = (V_th − V_BE)/(R_th + 101·R_E)
  c = dcOf('BJT divider bias', ceBias('NPN', 1));
  q = c.r.pins('Q1');
  const vbe = c.r.vd('b', 'e'), rth = 47e3 * 10e3 / 57e3;
  near('BJT divider bias: I_B = (V_th − V_BE)/(R_th + (β+1)·R_E)', q.b, (12 * 10 / 57 - vbe) / (rth + 101 * 1000), 1e-5);
  near('BJT divider bias: I_C = β·I_B', q.c / q.b, 100, 1e-4);
  near('BJT divider bias: KCL at the emitter, V_E/R_E = I_C + I_B', c.r.v('e') / 1000, q.c + q.b, 1e-6);
  within('BJT divider bias: V_BE', vbe, 0.6, 0.72);
  within('BJT divider bias: I_C near the textbook 1.3 mA', q.c, 1.25e-3, 1.40e-3);
  const npnV = c.r.voltages;
  // the same circuit built with a PNP and a negative supply must be an exact mirror image
  c = dcOf('PNP mirror image', ceBias('PNP', -1));
  let worst = 0;
  for (const n in npnV) worst = Math.max(worst, Math.abs(npnV[n] + c.r.voltages[n]));
  near('PNP mirror image of the NPN circuit: every voltage negated exactly', worst, 0, 0, 1e-9);

  // saturated switch: 5 V, RC 1 k, RB 10 k from 5 V: I_B ≈ 0.43 mA wants 43 mA, the 1 k allows < 5 mA
  const sw = (vin) => [N('VCC V vcc 0', { dc: 5 }), N('VIN V in 0', { dc: vin }), N('RB R in b', { value: 10e3 }), N('RC R vcc c', { value: 1000 }), N('Q1 NPN c b 0')];
  c = dcOf('BJT switch on', sw(5));
  within('BJT switch on: V_CE(sat)', c.r.v('c'), 0.05, 0.25);
  yes('BJT switch on: info says "saturation"', c.r.info('Q1').region === 'saturation', c.r.info('Q1').region);
  near('BJT switch on: I_C = (5 − V_CE)/1 k', c.r.i('Q1'), (5 - c.r.v('c')) / 1000, 1e-6);
  within('BJT switch on: forced β well below 100', c.r.info('Q1').beta, 5, 20);
  c = dcOf('BJT switch off', sw(0));
  near('BJT switch off: collector at the supply', c.r.v('c'), 5, 1e-6);
  yes('BJT switch off: info says "cutoff"', c.r.info('Q1').region === 'cutoff', c.r.info('Q1').region);

  // current mirror, perfectly matched parts: I_out/I_ref = β/(β + 2)
  const mirror = [N('VCC V vcc 0', { dc: 10 }), N('RREF R vcc x', { value: 9300 }), N('Q1 NPN x x 0'), N('Q2 NPN y x 0'), N('RL R vcc y', { value: 1000 })];
  c = dcOf('current mirror', mirror, { mismatch: 0 });
  near('current mirror (matched): I_out/I_ref = 100/102', c.r.i('Q2') / c.r.i('RREF'), 100 / 102, 1e-5);
  within('current mirror: I_ref about (10 − 0.65)/9.3 k = 1 mA', c.r.i('RREF'), 0.99e-3, 1.02e-3);
  c = dcOf('current mirror, default spread', mirror);
  within('current mirror with the default ±0.25 % spread of parts: within 1 % of that', c.r.i('Q2') / c.r.i('RREF') / (100 / 102), 0.99, 1.01);

  // MOSFET (vt 2 V, k 0.1 A/V²) as a switch: gate 5 V, 1 k from 12 V. Triode: (12 − V)/1000 = k·(3·V − V²/2)
  //   → 50·V² − 301·V + 12 = 0 → V_DS = (301 − √88201)/100 = 40.1 mV
  const msw = (vg) => [N('VDD V vdd 0', { dc: 12 }), N('VG V g 0', { dc: vg }), N('RD R vdd d', { value: 1000 }), N('M1 NMOS d g 0')];
  c = dcOf('MOSFET switch on', msw(5), { mismatch: 0 });
  near('MOSFET switch on: V_DS from the square-law quadratic', c.r.v('d'), (301 - Math.sqrt(301 * 301 - 4 * 50 * 12)) / 100, 1e-6);
  yes('MOSFET switch on: info says "triode"', c.r.info('M1').region === 'triode', c.r.info('M1').region);
  near('MOSFET: the gate draws no current', c.r.pins('M1').g, 0, 0, 1e-12);
  c = dcOf('MOSFET switch off', msw(0), { mismatch: 0 });
  near('MOSFET switch off: drain at 12 V', c.r.v('d'), 12, 1e-6);
  yes('MOSFET switch off: info says "cutoff"', c.r.info('M1').region === 'cutoff', c.r.info('M1').region);

  // common-source stage: divider 380 k / 100 k gives V_GS = 2.5 V, I_D = ½·0.1·0.5² = 12.5 mA, V_D = 12 − 470·12.5 mA = 6.125 V
  const cs = (type, sign) => [N('VDD V vdd 0', { dc: 12 * sign }), N('R1 R vdd g', { value: 380e3 }), N('R2 R g 0', { value: 100e3 }), N('RD R vdd d', { value: 470 }), N('M1 ' + type + ' d g 0')];
  c = dcOf('common-source stage', cs('NMOS', 1), { mismatch: 0 });
  near('common-source stage: I_D = ½·k·(V_GS − V_t)² = 12.5 mA', c.r.i('M1'), 12.5e-3, 1e-5);
  near('common-source stage: V_D = 6.125 V', c.r.v('d'), 6.125, 1e-5);
  near('common-source stage: g_m = k·(V_GS − V_t) = 50 mS', c.r.info('M1').gm, 0.05, 1e-5);
  yes('common-source stage: info says "saturation"', c.r.info('M1').region === 'saturation', c.r.info('M1').region);
  const nV = c.r.voltages;
  c = dcOf('PMOS mirror image', cs('PMOS', -1), { mismatch: 0 });
  worst = 0;
  for (const n in nV) worst = Math.max(worst, Math.abs(nV[n] + c.r.voltages[n]));
  near('PMOS mirror image of the NMOS stage: every voltage negated exactly', worst, 0, 0, 1e-9);

  // JFET self-bias: I_DSS 8 mA, V_P −4 V, R_S 1 k: I_D = 8·(1 − I_D/4)² (mA) → I_D = 2 mA, V_GS = −2 V, V_D = 15 − 2.2 k·2 mA
  c = dcOf('JFET self-bias', [N('VDD V vdd 0', { dc: 15 }), N('RD R vdd d', { value: 2200 }), N('RS R s 0', { value: 1000 }), N('RG R g 0', { value: 1e6 }), N('J1 NJF d g s', { idss: 8e-3, vp: -4 })], { mismatch: 0 });
  near('JFET self-bias: I_D = 2 mA from Shockley\'s equation', c.r.i('J1'), 2e-3, 1e-4);
  near('JFET self-bias: V_GS = −2 V', c.r.vd('g', 's'), -2, 1e-4);
  near('JFET self-bias: V_D = 10.6 V', c.r.v('d'), 10.6, 1e-4);
  yes('JFET self-bias: info says "saturation"', c.r.info('J1').region === 'saturation', c.r.info('J1').region);
});

/* ================================================================== 3. op-amps */
group('Op-amp circuits (vos: 0)', () => {
  const U = (nodes, extra) => N('U1 OPAMP ' + nodes, Object.assign({ vos: 0 }, extra));
  const inv = (vin) => [N('VIN V in 0', { dc: vin }), N('R1 R in n', { value: 1000 }), N('RF R n out', { value: 10e3 }), U('0 n out')];
  let c = dcOf('inverting amplifier', inv(0.5));
  near('inverting amplifier: gain −R_F/R_1 = −10 (to 0.1 %)', c.r.v('out') / 0.5, -10, 1e-3);
  within('inverting amplifier: virtual ground within 0.1 mV', Math.abs(c.r.v('n')), 0, 1e-4);
  yes('inverting amplifier: info says "linear"', c.r.info('U1').state === 'linear', c.r.info('U1').state);

  c = dcOf('non-inverting amplifier', [N('VIN V in 0', { dc: 0.5 }), N('R1 R n 0', { value: 1000 }), N('RF R n out', { value: 10e3 }), U('in n out')]);
  near('non-inverting amplifier: gain 1 + R_F/R_1 = 11 (to 0.1 %)', c.r.v('out') / 0.5, 11, 1e-3);

  c = dcOf('voltage follower', [N('VIN V in 0', { dc: 3 }), U('in out out'), N('RL R out 0', { value: 2000 })]);
  near('voltage follower: gain 1 (to 0.1 %)', c.r.v('out') / 3, 1, 1e-3);

  // summing amplifier: −R_F·(1/10k − 0.5/20k + 2/40k) = −(1 − 0.25 + 0.5) = −1.25 V
  c = dcOf('summing amplifier', [
    N('VA V a 0', { dc: 1 }), N('VB V b 0', { dc: -0.5 }), N('VC V c 0', { dc: 2 }),
    N('RA R a n', { value: 10e3 }), N('RB R b n', { value: 20e3 }), N('RC R c n', { value: 40e3 }), N('RF R n out', { value: 10e3 }), U('0 n out')]);
  near('summing amplifier: −(1 − 0.25 + 0.5) = −1.25 V (to 0.1 %)', c.r.v('out'), -1.25, 1e-3);

  // difference amplifier: (R_2/R_1)·(V_b − V_a) = 4.7·0.8 = 3.76 V
  c = dcOf('difference amplifier', [
    N('VA V a 0', { dc: 1.2 }), N('VB V b 0', { dc: 2.0 }), N('R1 R a n', { value: 10e3 }), N('R2 R n out', { value: 47e3 }),
    N('R3 R b p', { value: 10e3 }), N('R4 R p 0', { value: 47e3 }), U('p n out')]);
  near('difference amplifier: 4.7·(2.0 − 1.2) = 3.76 V (to 0.1 %)', c.r.v('out'), 3.76, 1e-3);

  // clipping: ±15 V rails less 1.5 V headroom = ±13.5 V inside the op-amp, less the drop in its 75 Ω output resistance
  c = dcOf('clipping', inv(2));
  within('clipping: −20 V wanted, the output stops just inside −13.5 V', c.r.v('out'), -13.5, -13.3);
  yes('clipping: info says "sat-"', c.r.info('U1').state === 'sat-', c.r.info('U1').state);
  c = dcOf('clipping, other way', inv(-2));
  within('clipping the other way: just inside +13.5 V', c.r.v('out'), 13.3, 13.5);
  c = dcOf('rail-to-rail', [N('VIN V in 0', { dc: 2 }), N('R1 R in n', { value: 1000 }), N('RF R n out', { value: 10e3 }), U('0 n out', { headroom: 0, vpos: 5, vneg: -5 })]);
  within('headroom 0 on ±5 V rails: clips at −5 V', c.r.v('out'), -5, -4.9);

  // 1 mV default offset shows up multiplied by the noise gain
  c = dcOf('input offset', [N('R1 R n 0', { value: 1000 }), N('RF R n out', { value: 99e3 }), N('U1 OPAMP 0 n out')]);
  near('default 1 mV offset × noise gain 100 = 0.1 V at the output', c.r.v('out'), 0.1, 2e-3);

  // comparator on a single 5 V supply
  const comp = (vb) => [N('VA V a 0', { dc: 2.5 }), N('VB V b 0', { dc: vb }), N('U1 COMP a b out', { vpos: 5, vneg: 0 }), N('RL R out 0', { value: 10e3 })];
  c = dcOf('comparator high', comp(2.4));
  within('comparator: + above − by 0.1 V gives the positive rail', c.r.v('out'), 4.9, 5);
  c = dcOf('comparator low', comp(2.6));
  within('comparator: + below − gives the negative rail (0 V)', c.r.v('out'), -0.01, 0.05);

  // inverting Schmitt trigger: feedback 20 k / 10 k from the output to +: thresholds ±13.5·10/30 = ±4.5 V
  const schmitt = () => make([N('VIN V in 0', { wave: 'triangle', amp: 8, freq: 10 }), N('R1 R out p', { value: 20e3 }), N('R2 R p 0', { value: 10e3 }), N('U1 OPAMP p in out')]);
  let sim = schmitt();
  const r = tran(sim, { tstop: 0.2, points: 8000, probes: [{ v: 'in' }, { v: 'out' }] });
  const vin = r.series[0], vout = r.series[1], up = [], dn = [];
  for (let k = 1; k < vout.length; k++) {
    if (vout[k - 1] > 0 && vout[k] <= 0) dn.push(0.5 * (vin[k] + vin[k - 1]));      // output falls as the input rises through the upper threshold
    if (vout[k - 1] < 0 && vout[k] >= 0) up.push(0.5 * (vin[k] + vin[k - 1]));
  }
  yes('Schmitt trigger: switches twice per cycle of a slow triangle', dn.length === 2 && up.length === 2, { down: dn.length, up: up.length });
  near('Schmitt trigger: upper threshold +4.5 V', dn[dn.length - 1], 4.5, 0.01);
  near('Schmitt trigger: lower threshold −4.5 V', up[up.length - 1], -4.5, 0.01);
  near('Schmitt trigger: hysteresis 9 V as designed', dn[dn.length - 1] - up[up.length - 1], 9, 0.01);
  // its operating point: two stable states and a balance point between them; the same stable one every time
  sim = make([N('VIN V in 0', { dc: 0 }), N('R1 R out p', { value: 20e3 }), N('R2 R p 0', { value: 10e3 }), N('U1 OPAMP p in out')]);
  const a = seen(sim.dc()), b = seen(sim.dc());
  yes('Schmitt trigger DC: a saturated (stable) state, not the balance point', a.ok && Math.abs(a.v('out')) > 13 && !a.warnings.some((w) => w.code === 'unstable'), { out: a.v('out'), warnings: a.warnings });
  yes('Schmitt trigger DC: the same answer every time', a.v('out') === b.v('out'));
  const s1 = seen(sim.dcSweep({ source: 'VIN', from: -6, to: 6, steps: 240, probes: [{ v: 'out' }] }));
  const s2 = seen(sim.dcSweep({ source: 'VIN', from: 6, to: -6, steps: 240, probes: [{ v: 'out' }] }));
  const flip = (s) => { for (let k = 1; k < s.x.length; k++) if (s.series[0][k] * s.series[0][k - 1] < 0) return 0.5 * (s.x[k] + s.x[k - 1]); return NaN; };
  near('Schmitt trigger: dcSweep upward flips near +4.5 V', flip(s1), 4.5, 0.02);
  near('Schmitt trigger: dcSweep downward flips near −4.5 V (hysteresis)', flip(s2), -4.5, 0.02);
});

/* ================================================================== 4. transient */
const astable = () => [      // two-transistor multivibrator: 9 V, collector loads 1 k, base resistors 47 k, 10 nF
  N('VCC V vcc 0', { dc: 9 }), N('RC1 R vcc c1', { value: 1000 }), N('RC2 R vcc c2', { value: 1000 }), N('RB1 R vcc b1', { value: 47e3 }), N('RB2 R vcc b2', { value: 47e3 }),
  N('C1 C c1 b2', { value: 10e-9 }), N('C2 C c2 b1', { value: 10e-9 }), N('Q1 NPN c1 b1 0'), N('Q2 NPN c2 b2 0')];

group('Transient: R, C and L', () => {
  // 0 → 5 V → 0 square wave into 1 k and 1 µF (τ = 1 ms), half-period 5 ms: charge, then discharge
  let sim = make([N('V1 V in 0', { wave: 'square', offset: 2.5, amp: 2.5, freq: 100 }), N('R1 R in out', { value: 1000 }), N('C1 C out 0', { value: 1e-6 })]);
  let r = tran(sim, { tstop: 10e-3, points: 400, probes: [{ v: 'out' }, { i: 'C1' }] });
  let e1 = 0, e2 = 0;
  const vEnd = 5 * (1 - Math.exp(-5));
  r.t.forEach((t, k) => {
    if (t <= 5e-3) e1 = Math.max(e1, Math.abs(r.series[0][k] - 5 * (1 - Math.exp(-t / 1e-3))));
    else e2 = Math.max(e2, Math.abs(r.series[0][k] - vEnd * Math.exp(-(t - 5e-3) / 1e-3)));
  });
  near('RC charge: follows 5·(1 − e^(−t/τ)) within 1 % of 5 V', e1, 0, 0, 0.05);
  near('RC discharge: follows the exponential within 1 % of 5 V', e2, 0, 0, 0.05);
  near('RC charge: capacitor current at t = 1 ms is (5/1 k)·e^(−1)', r.series[1][40], 5e-3 * Math.exp(-1), 0.01);
  // the same, run "live": 60 frames of 1/60 ms, then one long frame
  sim.reset();
  let steps = 0;
  for (let f = 0; f < 60; f++) steps += seen(sim.advance(1e-3 / 60)).steps;
  near('RC live: after 60 advance() calls (1 ms in all) v = 5·(1 − e^(−1))', sim.v('out'), 5 * (1 - Math.exp(-1)), 0.005);
  near('RC live: sim.t = 1 ms', sim.t, 1e-3, 1e-9);
  sim.reset();
  seen(sim.advance(1e-3));
  near('RC live: one advance(1 ms) gives the same', sim.v('out'), 5 * (1 - Math.exp(-1)), 0.005);
  sim.reset({ from: 'dc' });
  near('reset({from: "dc"}) starts at the operating point (source at its offset, 2.5 V)', sim.v('out'), 2.5, 1e-6);

  // RL: 10 V, 100 Ω, 0.1 H (τ = 1 ms): i = 0.1·(1 − e^(−t/τ))
  sim = make([N('V1 V in 0', { dc: 10 }), N('R1 R in x', { value: 100 }), N('L1 L x 0', { value: 0.1 })]);
  r = tran(sim, { tstop: 5e-3, points: 250, probes: [{ i: 'L1' }, { v: 'x' }] });
  e1 = 0; e2 = 0;
  r.t.forEach((t, k) => {
    e1 = Math.max(e1, Math.abs(r.series[0][k] - 0.1 * (1 - Math.exp(-t / 1e-3))));
    if (k > 0) e2 = Math.max(e2, Math.abs(r.series[1][k] - 10 * Math.exp(-t / 1e-3)));
  });
  near('RL rise: current follows 0.1·(1 − e^(−t/τ)) within 1 % of 0.1 A', e1, 0, 0, 1e-3);
  near('RL rise: inductor voltage follows 10·e^(−t/τ) within 1 % of 10 V', e2, 0, 0, 0.1);

  // series RLC, 5 V step: R 20 Ω, L 10 mH, C 100 nF: α = R/2L = 1000 /s, ω0 = 31623 rad/s, ωd = √(ω0² − α²)
  const al = 1000, wd = Math.sqrt(1e9 - al * al);
  sim = make([N('V1 V in 0', { dc: 5 }), N('R1 R in a', { value: 20 }), N('L1 L a out', { value: 10e-3 }), N('C1 C out 0', { value: 100e-9 })]);
  r = tran(sim, { tstop: 4e-3, points: 4000, probes: [{ v: 'out' }] });
  e1 = 0;
  r.t.forEach((t, k) => { e1 = Math.max(e1, Math.abs(r.series[0][k] - 5 * (1 - Math.exp(-al * t) * (Math.cos(wd * t) + al / wd * Math.sin(wd * t))))); });
  near('RLC step: capacitor voltage follows the damped cosine within 1 % of 5 V', e1, 0, 0, 0.05);
  near('RLC step: ring frequency ωd/2π = 5030 Hz', freqOf(crossings(r.t, r.series[0], 5, 1)), wd / (2 * Math.PI), 0.003);
  const pk = peaks(r.t, r.series[0].map((v) => v - 5)), n = pk.length - 1;
  near('RLC step: decay envelope e^(−αt) with α = R/2L = 1000 /s', Math.log(pk[0][1] / pk[n][1]) / (pk[n][0] - pk[0][0]), al, 0.02);
  near('RLC step: first overshoot 5·e^(−απ/ωd)', pk[0][1], 5 * Math.exp(-al * Math.PI / wd), 0.01);

  // lossless LC tank: 10 mH and 100 nF, capacitor charged to 1 V: 5033 Hz for ever
  const f0 = 1 / (2 * Math.PI * Math.sqrt(10e-3 * 100e-9));
  sim = make([N('C1 C a 0', { value: 100e-9, ic: 1 }), N('L1 L a 0', { value: 10e-3 })]);
  r = tran(sim, { tstop: 50 / f0, points: 2000, probes: [{ v: 'a' }, { i: 'L1' }] });
  const last = r.t.length - 1;
  near('LC tank: amplitude after 50 cycles (from the stored energy) still 1 V within 1.5 %', Math.sqrt(r.series[0][last] ** 2 + 1e5 * r.series[1][last] ** 2), 1, 0.015);
  near('LC tank: frequency 1/(2π√LC) = 5033 Hz', freqOf(crossings(r.t, r.series[0], 0, 1)), f0, 0.005);
  near('LC tank: peak current V·√(C/L) = 3.16 mA', range(r.series[1], 0).hi, Math.sqrt(100e-9 / 10e-3), 0.01);

  // transformer 10 : 1 on 50 Hz, 10 V peak, 100 Ω load (coupling 0.999)
  sim = make([N('V1 V p 0', { wave: 'sine', amp: 10, freq: 50, rs: 1 }), N('T1 XFMR p 0 s 0', { lp: 10, ratio: 10, k: 0.999 }), N('RL R s 0', { value: 100 })]);
  r = tran(sim, { tstop: 0.1, points: 2000, probes: [{ v: 's' }, { v: 'p' }] });
  near('transformer 10 : 1: secondary peak = k·V_p/10', range(r.series[0], 1000).hi, 0.999 * range(r.series[1], 1000).hi / 10, 0.005);
  const ta = seen(sim.ac({ source: 'V1', fstart: 50, fstop: 50, probes: [{ v: 's' }, { i: 'V1' }] }));
  near('transformer 10 : 1: AC sweep gives the same ratio at 50 Hz', ta.series[0].mag[0], 0.0999, 0.005);
  yes('transformer: nothing at DC', Math.abs(seen(sim.dc()).v('s')) < 1e-6);
});

/** Independent reference for the rectifier checks: C·dv/dt = i_diode − v/R stepped explicitly (Heun's method,
 *  2 µs steps), the diode current found by bisection on its own equation. Returns the output's range after tFrom. */
function rectifierRef(model, vpk, f, C, R, nDiodes, fullWave, tstop, tFrom) {
  const m = S.DIODES[model], h = 2e-6;
  const idiode = (vd) => {
    if (vd <= 0) return 0;
    let lo = 0, hi = vd / m.rs;
    for (let k = 0; k < 44; k++) { const i = 0.5 * (lo + hi); if (m.n * S.VT * Math.log(i / m.is + 1) + m.rs * i < vd) lo = i; else hi = i; }
    return 0.5 * (lo + hi);
  };
  const dv = (t, v) => { let vs = vpk * Math.sin(2 * Math.PI * f * t); if (fullWave) vs = Math.abs(vs); return (idiode((vs - v) / nDiodes) - v / R) / C; };
  let v = 0, lo = Infinity, hi = -Infinity;
  for (let s = 0, n = Math.round(tstop / h); s < n; s++) {
    const t = s * h, k1 = dv(t, v), k2 = dv(t + h, v + h * k1);
    v += 0.5 * h * (k1 + k2);
    if (t >= tFrom) { if (v < lo) lo = v; if (v > hi) hi = v; }
  }
  return { lo, hi, pp: hi - lo };
}

group('Transient: rectifiers, integrator, oscillators, 555', () => {
  // Ripple. The textbook figure ΔV = I/(f·C) assumes the capacitor discharges for the whole period, so it is an
  // upper limit; the real ripple is 15–25 % smaller because the diode conducts for part of the cycle. For an exact
  // figure the one-node equation is integrated independently by rectifierRef() below.
  let sim = make([N('V1 V in 0', { wave: 'sine', amp: 10, freq: 50 }), N('D1 D in out', { model: 'rectifier' }), N('C1 C out 0', { value: 470e-6 }), N('RL R out 0', { value: 1000 })]);
  let r = tran(sim, { tstop: 0.1, points: 2000, probes: [{ v: 'out' }] });
  let w = range(r.series[0], 1200), iLoad = 0.5 * (w.hi + w.lo) / 1000;
  let ref = rectifierRef('rectifier', 10, 50, 470e-6, 1000, 1, false, 0.1, 0.06);
  within('half-wave rectifier: peak = 10 V less one diode drop', w.hi, 9.0, 9.5);
  within('half-wave rectifier: ripple near the textbook I/(f·C), up to 25 % below it', w.pp / (iLoad / (50 * 470e-6)), 0.75, 1.0);
  near('half-wave rectifier: ripple agrees with an independent integration of C·dv/dt = i_D − v/R', w.pp, ref.pp, 0.01);
  near('half-wave rectifier: peak agrees with it too', w.hi, ref.hi, 0.001);

  sim = make([N('V1 V a b', { wave: 'sine', amp: 12, freq: 50 }), N('D1 D a p', { model: 'rectifier' }), N('D2 D b p', { model: 'rectifier' }),
    N('D3 D 0 a', { model: 'rectifier' }), N('D4 D 0 b', { model: 'rectifier' }), N('C1 C p 0', { value: 1000e-6 }), N('RL R p 0', { value: 220 })]);
  r = tran(sim, { tstop: 0.1, points: 2000, probes: [{ v: 'p' }] });
  w = range(r.series[0], 1200); iLoad = 0.5 * (w.hi + w.lo) / 220;
  ref = rectifierRef('rectifier', 12, 50, 1000e-6, 220, 2, true, 0.1, 0.06);
  within('bridge rectifier: peak = 12 V less two diode drops', w.hi, 10.2, 10.8);
  within('bridge rectifier: ripple near the textbook I/(2·f·C), up to 25 % below it', w.pp / (iLoad / (100 * 1000e-6)), 0.75, 1.0);
  near('bridge rectifier: ripple agrees with the independent integration', w.pp, ref.pp, 0.01);
  near('bridge rectifier: peak agrees with it too', w.hi, ref.hi, 0.001);

  // integrator: ±1 V square, 500 Hz, into 10 k and 100 nF: slope ∓V/(RC) = ∓1000 V/s, a 1 V peak-to-peak triangle
  sim = make([N('V1 V in 0', { wave: 'square', amp: 1, freq: 500 }), N('R1 R in n', { value: 10e3 }), N('C1 C n out', { value: 100e-9 }), N('R2 R n out', { value: 10e6 }), N('U1 OPAMP 0 n out', { vos: 0 })]);
  r = tran(sim, { tstop: 6e-3, points: 600, probes: [{ v: 'out' }] });
  const y = r.series[0], slope = (k1, k2) => (y[k2] - y[k1]) / (r.t[k2] - r.t[k1]);
  near('integrator: slope −V/(RC) = −1000 V/s while the input is +1 V', slope(410, 490), -1000, 0.01);
  near('integrator: slope +1000 V/s while the input is −1 V', slope(510, 590), 1000, 0.01);
  near('integrator: a triangle of 1 V peak to peak', range(y, 400).pp, 1, 0.02);

  // astable multivibrator: T = 2·ln2·R_B·C → f = 1/(1.38·R_B·C) = 1542 Hz (the formula neglects V_BE and V_CE(sat))
  sim = make(astable());
  r = tran(sim, { tstop: 10e-3, points: 2000, probes: [{ v: 'c1' }, { v: 'c2' }] });
  near('astable multivibrator: starts by itself and runs near 1/(1.38·R·C)', freqOf(crossings(r.t, r.series[0], 4.5, 1, 3e-3)), 1 / (1.38 * 47e3 * 10e-9), 0.05);
  w = range(r.series[0], 600);
  yes('astable multivibrator: collectors swing from saturation to the supply', w.lo < 0.3 && w.hi > 8.5, w);
  const r2 = tran(make(astable()), { tstop: 10e-3, points: 2000, probes: [{ v: 'c1' }, { v: 'c2' }] });
  yes('astable multivibrator: exactly the same waveform on a second run', r.series[0].every((v, k) => v === r2.series[0][k]));

  // Wien bridge: R = 10 k, C = 16 nF → f = 1/(2πRC) = 994.7 Hz; gain 3.2 at small signals, two diodes pull it back to 3
  sim = make([N('R1 R out x', { value: 10e3 }), N('C1 C x p', { value: 16e-9 }), N('R2 R p 0', { value: 10e3 }), N('C2 C p 0', { value: 16e-9 }),
    N('RF R out n', { value: 22e3 }), N('RG R n 0', { value: 10e3 }), N('D1 D out m'), N('D2 D m out'), N('R3 R m n', { value: 47e3 }), N('U1 OPAMP p n out')]);
  r = tran(sim, { tstop: 0.1, points: 10000, probes: [{ v: 'out' }] });
  near('Wien-bridge oscillator: starts from the 1 mV offset and runs at 1/(2πRC)', freqOf(crossings(r.t, r.series[0], 0, 1, 0.06)), 1 / (2 * Math.PI * 10e3 * 16e-9), 0.02);
  const a1 = range(r.series[0], 7000, 8500).hi, a2 = range(r.series[0], 8500).hi;
  within('Wien-bridge oscillator: settles at a steady amplitude, not clipping', a2, 0.3, 5);
  near('Wien-bridge oscillator: amplitude steady over the last 30 ms', a1, a2, 0.02);

  // 555 astable: R_A 10 k, R_B 47 k, C 10 nF: f = 1.44/((R_A + 2·R_B)·C) = 1385 Hz, duty (R_A + R_B)/(R_A + 2·R_B) = 54.8 %
  sim = make([N('VCC V vcc 0', { dc: 9 }), N('RA R vcc dis', { value: 10e3 }), N('RB R dis tc', { value: 47e3 }), N('C1 C tc 0', { value: 10e-9 }),
    N('C2 C ctl 0', { value: 10e-9 }), N('U1 NE555 0 tc out vcc ctl tc dis vcc'), N('RL R out 0', { value: 10e3 })]);
  r = tran(sim, { tstop: 12e-3, points: 3000, probes: [{ v: 'out' }, { v: 'tc' }] });
  let upx = crossings(r.t, r.series[0], 4, 1, 3e-3), dnx = crossings(r.t, r.series[0], 4, -1, upx[0]);
  const T = (upx[upx.length - 1] - upx[0]) / (upx.length - 1);
  near('555 astable: frequency 1.44/((R_A + 2·R_B)·C)', 1 / T, 1.44 / ((10e3 + 94e3) * 10e-9), 0.03);
  near('555 astable: duty cycle (R_A + R_B)/(R_A + 2·R_B)', (dnx[0] - upx[0]) / T, 57 / 104, 0.03);
  w = range(r.series[1], 1000);
  near('555 astable: capacitor swings down to ⅓ Vcc', w.lo, 3, 0.02);
  near('555 astable: capacitor swings up to ⅔ Vcc', w.hi, 6, 0.02);
  w = range(r.series[0], 1000);
  near('555 astable: output high about Vcc − 1.3 V', w.hi, 7.7, 0.02);
  near('555 astable: output low about 0.1 V', w.lo, 0.1, 0.1);

  // 555 monostable: R 100 k, C 100 nF, triggered at 2 ms: pulse of 1.1·R·C = 11 ms; reset and ctrl pins left open
  sim = make([N('VCC V vcc 0', { dc: 5 }), N('R1 R vcc tc', { value: 100e3 }), N('C1 C tc 0', { value: 100e-9 }),
    N('VT V trig 0', { wave: 'pulse', v1: 5, v2: 0, delay: 2e-3, width: 1e-4, period: 0 }), N('U1 NE555 0 trig out - - tc tc vcc')]);
  r = tran(sim, { tstop: 20e-3, points: 2000, probes: [{ v: 'out' }] });
  upx = crossings(r.t, r.series[0], 2, 1); dnx = crossings(r.t, r.series[0], 2, -1);
  yes('555 monostable: one pulse', upx.length === 1 && dnx.length === 1, { rises: upx.length, falls: dnx.length });
  near('555 monostable: starts at the trigger (2 ms)', upx[0], 2e-3, 0.01);
  near('555 monostable: pulse width 1.1·R·C = 11 ms', dnx[0] - upx[0], 11e-3, 0.01);
  yes('555 monostable: info reports the latch', sim.info('U1').latch === 'reset' && sim.info('U1').out === 'low', sim.info('U1'));
});

/* ================================================================== 5. AC */
group('AC sweep', () => {
  // R = 1 k, C = 159.155 nF: f_c = 1 kHz. The same circuit is a high-pass when the output is taken across R.
  let sim = make([N('V1 V in 0', { wave: 'sine', amp: 1, freq: 1000 }), N('R1 R in out', { value: 1000 }), N('C1 C out 0', { value: 1 / (2 * Math.PI * 1e6) })]);
  let r = seen(sim.ac({ source: 'V1', fstart: 1, fstop: 1e6, pointsPerDecade: 10, probes: [{ v: 'out' }, { v: ['in', 'out'] }, { i: 'C1' }] }));
  yes('RC filter: sweep ok, 61 points', r.ok && r.f.length === 61, r.error || r.f.length);
  near('RC low-pass: −3.01 dB at f_c', acAt(r, 0, 30).db, -10 * Math.log10(2), 0, 1e-3);
  near('RC low-pass: −45° at f_c', acAt(r, 0, 30).phase, -45, 0, 0.01);
  near('RC low-pass: −20 dB per decade far above f_c', acAt(r, 0, 60).db - acAt(r, 0, 50).db, -20, 0, 0.01);
  near('RC low-pass: flat (0 dB) far below f_c', acAt(r, 0, 0).db, 0, 0, 1e-4);
  near('RC high-pass: −3.01 dB at f_c', acAt(r, 1, 30).db, -10 * Math.log10(2), 0, 1e-3);
  near('RC high-pass: +45° at f_c', acAt(r, 1, 30).phase, 45, 0, 0.01);
  near('RC high-pass: +20 dB per decade far below f_c', acAt(r, 1, 10).db - acAt(r, 1, 0).db, 20, 0, 0.01);
  near('RC filter: capacitor current at f_c is 1/(√2·R), leading by 45°', acAt(r, 2, 30).mag, 1 / (Math.SQRT2 * 1000), 1e-4);

  // series L 10 mH, C 100 nF, output across R = 100 Ω: f_0 = 5033 Hz, Q = √(L/C)/R = 3.162
  const f0 = 1 / (2 * Math.PI * Math.sqrt(10e-3 * 100e-9));
  sim = make([N('V1 V in 0', { dc: 0 }), N('L1 L in a', { value: 10e-3 }), N('C1 C a out', { value: 100e-9 }), N('R1 R out 0', { value: 100 })]);
  r = seen(sim.ac({ source: 'V1', fstart: 1000, fstop: 25000, pointsPerDecade: 400, probes: [{ v: 'out' }] }));
  let db = r.series[0].db, pk = 0;
  db.forEach((v, k) => { if (v > db[pk]) pk = k; });
  const fl = fallsTo(r.f, db, db[pk] - 10 * Math.log10(2), pk, -1), fh = fallsTo(r.f, db, db[pk] - 10 * Math.log10(2), pk, 1);
  near('RLC band-pass: peak at f_0 = 1/(2π√LC)', r.f[pk], f0, 0.004);
  near('RLC band-pass: 0 dB at the peak', db[pk], 0, 0, 0.01);
  near('RLC band-pass: Q = f_0/bandwidth = √(L/C)/R = 3.162', Math.sqrt(fl * fh) / (fh - fl), Math.sqrt(10e-3 / 100e-9) / 100, 0.005);
  near('RLC band-pass: phase passes through 0° at the peak', r.series[0].phase[pk], 0, 0, 1);

  // inverting amplifier, gain −10: noise gain 11, so the bandwidth is GBW/11 = 90.9 kHz
  sim = make([N('VIN V in 0', { dc: 0 }), N('R1 R in n', { value: 1000 }), N('RF R n out', { value: 10e3 }), N('U1 OPAMP 0 n out', { vos: 0 })]);
  r = seen(sim.ac({ source: 'VIN', fstart: 10, fstop: 1e7, pointsPerDecade: 50, probes: [{ v: 'out' }] }));
  db = r.series[0].db;
  near('inverting amplifier: 20 dB at low frequency', db[0], 20, 0, 0.01);
  near('inverting amplifier: phase 180° at low frequency', Math.abs(r.series[0].phase[0]), 180, 0, 0.1);
  near('inverting amplifier: −3 dB bandwidth = GBW / noise gain = 90.9 kHz', fallsTo(r.f, db, db[0] - 10 * Math.log10(2), 0, 1), 1e6 / 11, 0.01);

  // the op-amp by itself: 100 dB at DC, one pole, unity gain at GBW = 1 MHz
  sim = make([N('VIN V in 0', { dc: 0 }), N('U1 OPAMP in 0 out', { vos: 0 }), N('RL R out 0', { value: 1e6 })]);
  r = seen(sim.ac({ source: 'VIN', fstart: 0.1, fstop: 1e7, pointsPerDecade: 20, probes: [{ v: 'out' }] }));
  near('op-amp open loop: 100 dB at low frequency', r.series[0].db[0], 100, 0, 0.01);
  near('op-amp open loop: unity gain at 1 MHz', fallsTo(r.f, r.series[0].db, 0, 0, 1), 1e6, 0.01);
  near('op-amp open loop: −90° through the roll-off', r.series[0].phase[100], -90, 0, 1);

  // common-emitter stage (divider bias as above, emitter bypassed, 10 k load): mid-band gain −g_m·(R_C ∥ R_L), g_m = I_C/V_T
  sim = make(ceBias('NPN', 1).concat([N('VS V in 0', { wave: 'sine', amp: 1e-3, freq: 5000 }), N('CI C in b', { value: 10e-6 }), N('CE C e 0', { value: 470e-6 }), N('CO C c out', { value: 10e-6 }), N('RL R out 0', { value: 10e3 })]));
  const ic = seen(sim.dc()).i('Q1');
  r = seen(sim.ac({ source: 'VS', fstart: 100, fstop: 1e5, pointsPerDecade: 10, probes: [{ v: 'out' }] }));
  near('common-emitter stage: mid-band gain = (I_C/V_T)·(R_C ∥ R_L)', acAt(r, 0, 20).mag, ic / S.VT * (3300 * 10e3 / 13300), 0.005);
  near('common-emitter stage: inverting (phase 180°)', Math.abs(acAt(r, 0, 20).phase), 180, 0, 1);
  // …and the transient agrees with the small-signal figure for a 1 mV input (the exponential adds a little distortion)
  const tr = tran(sim, { tstop: 2e-3, points: 800, probes: [{ v: 'out' }], from: 'dc' });
  near('common-emitter stage: a 1 mV sine in the transient comes out amplified by the same gain', range(tr.series[0], 400).pp / 2e-3, acAt(r, 0, 17).mag, 0.03);
});

/* ================================================================== 6. mistakes and robustness */
group('Mistakes a learner makes', () => {
  const codes = (list) => list.map((w) => w.code);
  // no ground
  let net = [N('V1 V a b', { dc: 5 }), N('R1 R a b', { value: 100 })];
  let v = seen(S.validate({ elements: net }));
  yes('no ground: validate() says so', !v.ok && v.errors[0].code === 'no-ground' && /ground/.test(v.errors[0].message), v);
  let sim = make(net);
  let r = seen(sim.dc());
  yes('no ground: create() gives a sim whose analyses return ok: false with the message', !sim.ok && !r.ok && r.code === 'no-ground' && typeof r.error === 'string', r);
  yes('no ground: advance, transient, ac, dcSweep, thevenin, set, reset also refuse without throwing',
    [sim.advance(1e-3), sim.transient({ tstop: 1 }), sim.ac({}), sim.dcSweep({}), sim.thevenin('a', 'b'), sim.set('R1', { value: 1 }), sim.reset()].every((x) => seen(x).ok === false));
  yes('no ground: the read-outs give 0, {} and null', sim.v('a') === 0 && sim.i('R1') === 0 && sim.p('R1') === 0 && Object.keys(sim.pins('R1')).length === 0 && sim.info('R1') === null);
  r = seen(make(net, { ground: 'b' }).dc());
  near('no ground: the editor may pick a reference with the "ground" option', r.ok ? r.v('a') : NaN, 5, 1e-6);

  // an island with no connection to ground: solved anyway, with a warning that names the parts
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a 0', { value: 100 }), N('V2 V x y', { dc: 3 }), N('R2 R x y', { value: 100 })]);
  r = seen(sim.dc());
  const fw = sim.warnings.find((w) => w.code === 'floating');
  yes('floating island: warning names V2 and R2', fw && fw.ids.join() === 'V2,R2' && /V2 and R2/.test(fw.message), sim.warnings);
  near('floating island: still solved (3 V across R2, 30 mA)', r.ok ? r.i('R2') : NaN, 0.03, 1e-6);
  near('floating island: the rest of the circuit is unaffected', r.ok ? r.i('R1') : NaN, 0.05, 1e-6);

  // pins left unconnected
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a dangling', { value: 100 }), N('R2 R a -', { value: 100 }), N('C9 C - -'), N('R3 R a 0', { value: 100 })]);
  r = seen(sim.dc());
  yes('unconnected pins: one open-pin warning per part, naming the pin', codes(sim.warnings).filter((c) => c === 'open-pin').length === 3 && /R1: pin b is not connected/.test(sim.warnings[0].message), sim.warnings);
  near('unconnected pins: the circuit still solves', r.ok ? r.i('R3') : NaN, 0.05, 1e-6);
  near('unconnected pins: no current in the dangling resistor', r.ok ? r.i('R1') : NaN, 0, 0, 1e-9);

  // two different ideal sources in parallel
  sim = make([N('V1 V a 0', { dc: 5 }), N('V2 V a 0', { dc: 9 }), N('R1 R a 0', { value: 100 })]);
  r = seen(sim.dc());
  const lw = sim.warnings.find((w) => w.code === 'source-loop');
  yes('5 V and 9 V sources in parallel: warning names V1 and V2', lw && lw.ids.join() === 'V1,V2' && /parallel/.test(lw.message), sim.warnings);
  const hw = r.ok && r.warnings.find((w) => w.code === 'huge-current');
  yes('5 V and 9 V sources in parallel: solved, with the absurd current (2 MA) reported', hw && /MA/.test(hw.message) && hw.ids.indexOf('V1') >= 0, r.warnings || r);
  near('5 V and 9 V sources in parallel: the node sits half-way', r.ok ? r.v('a') : NaN, 7, 1e-3);
  sim = make([N('V1 V a 0', { dc: 5 }), N('V2 V a 0', { dc: 5 }), N('R1 R a 0', { value: 100 })]);
  yes('two equal sources in parallel: no warning', sim.warnings.length === 0 && seen(sim.dc()).warnings.length === 0, sim.warnings);

  // a loop of source, inductor and closed switch; an ammeter straight across a source
  sim = make([N('V1 V a 0', { dc: 5 }), N('L1 L a b'), N('S1 SW b 0', { closed: true })]);
  r = seen(sim.dc());
  const lh = r.ok && r.warnings.find((w) => w.code === 'huge-current');
  yes('source, inductor and closed switch in a loop: solved, warning names all three', lh && lh.ids.join() === 'V1,L1,S1' && /short-circuited/.test(lh.message), r.warnings || r);
  seen(sim.advance(1e-3));
  near('…and the transient is sane: the inductor current ramps at V/L', sim.i('L1'), 5 / 10e-3 * 1e-3, 0.01);
  sim = make([N('V1 V a 0', { dc: 5 }), N('AM1 AM a 0'), N('R1 R a 0', { value: 100 })]);
  const aw = sim.warnings.find((w) => w.code === 'source-loop');
  yes('ammeter across a source: warning explains that an ammeter goes in series', aw && /ammeter goes in series/.test(aw.message), sim.warnings);
  yes('ammeter across a source: dc() still answers', seen(sim.dc()).ok);

  // a short circuit across a source
  sim = make([N('V1 V a 0', { dc: 5 }), N('S1 SW a 0', { closed: true }), N('R1 R a 0', { value: 100 })]);
  r = seen(sim.dc());
  const sh = r.ok && r.warnings.find((w) => w.code === 'huge-current');
  yes('closed switch across a source: solved, warning names V1 and S1 and the current (about 5 kA)', sh && sh.ids.join() === 'V1,S1' && /kA/.test(sh.message), r.warnings || r);
  sim = make([N('V1 V a a', { dc: 5 }), N('R1 R a 0', { value: 100 })]);
  yes('source with both terminals on one node: shorted-source warning', codes(sim.warnings).indexOf('shorted-source') >= 0 && seen(sim.dc()).ok, sim.warnings);
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a a', { value: 100 }), N('R2 R a 0', { value: 100 })]);
  yes('resistor with both ends on one node: "shorted" warning', codes(sim.warnings).indexOf('shorted') >= 0 && seen(sim.dc()).ok, sim.warnings);

  // a capacitor fed by a current source: no DC answer; the transient climbs, then stops cleanly; set() repairs it
  sim = make([N('I1 I 0 a', { dc: 1 }), N('C1 C a 0', { value: 1e-9 })]);
  r = seen(sim.dc());
  yes('current source into a capacitor: dc() explains there is no steady state', !r.ok && r.code === 'no-dc-path' && /node a/.test(r.error), r);
  let a = seen(sim.advance(1e-3));
  near('current source into a capacitor: the voltage ramps at I/C (1 MV after 1 ms)', sim.v('a'), 1e6, 1e-3);
  a = seen(sim.advance(5));
  yes('current source into a capacitor: advance() stops with "runaway" instead of reaching Infinity', !a.ok && a.code === 'runaway' && /run away/.test(a.error) && isFinite(sim.v('a')) && Math.abs(sim.v('a')) <= 1.01e9, a);
  yes('…status() repeats the error', seen(sim.status()).ok === false && sim.status().code === 'runaway');
  const tStuck = sim.t;
  yes('…and stays stopped while nothing is changed', !seen(sim.advance(1)).ok && sim.t === tStuck);
  yes('…set(I1, {dc: 0}) is accepted', seen(sim.set('I1', { dc: 0 })).ok);
  a = seen(sim.advance(1e-3));
  yes('…and advance() works again after the fix', a.ok && sim.t > tStuck && isFinite(sim.v('a')), a);

  // an inductor's current interrupted by a switch: a huge but finite kick
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a b', { value: 5 }), N('L1 L b c', { value: 0.1 }), N('S1 SW c 0', { closed: true })]);
  sim.reset({ from: 'dc' });
  near('inductor: 1 A flowing at the operating point', sim.i('L1'), 1, 1e-3);
  sim.set('S1', { closed: false });
  a = seen(sim.advance(1e-3));
  yes('inductor: opening the switch gives a large finite spike and the current dies', a.ok && Math.abs(sim.i('L1')) < 1e-3 && isFinite(sim.v('c')), [a, sim.i('L1'), sim.v('c')]);

  // bad values, duplicate names, unknown parts
  v = seen(S.validate({ elements: [
    N('R1 R a 0', { value: 0 }), N('R2 R a 0', { value: -5 }), N('C1 C a 0', { value: '10u' }), N('L1 L a 0', { value: NaN }),
    N('V1 V a 0', { wave: 'sinus' }), N('P1 POT a 0 b', { pos: 2 }), N('D1 D a 0', { model: 'tunnel' }), N('Q1 NPN a 0'),
    N('U1 OPAMP a 0 b', { vpos: 1, vneg: 0 }), N('V2 V a 0', { freq: 0 }), N('R9 R a 0', { value: Infinity }), N('R1 R a 0'), N('X1 TRIODE a 0')] }));
  const has = (id, code, field, re) => v.errors.some((e) => e.id === id && e.code === code && (!field || e.field === field) && (!re || re.test(e.message)));
  yes('validate: zero resistance rejected, naming R1 and "value"', has('R1', 'bad-value', 'value', /R1: value must be a number greater than zero/), v.errors);
  yes('validate: negative resistance rejected', has('R2', 'bad-value', 'value'));
  yes('validate: a string for a number rejected', has('C1', 'bad-value', 'value', /got "10u"/));
  yes('validate: NaN and Infinity rejected', has('L1', 'bad-value', 'value') && has('R9', 'bad-value', 'value'));
  yes('validate: unknown waveform rejected, listing the choices', has('V1', 'bad-value', 'wave', /dc, sine, square/));
  yes('validate: potentiometer position outside 0…1 rejected', has('P1', 'bad-value', 'pos'));
  yes('validate: unknown diode model rejected', has('D1', 'bad-value', 'model'));
  yes('validate: wrong number of nodes rejected, listing the pins', has('Q1', 'bad-nodes', null, /needs 3 nodes \(c, b, e\)/));
  yes('validate: op-amp rails that leave no room rejected', has('U1', 'bad-value', 'vpos'));
  yes('validate: zero frequency rejected', has('V2', 'bad-value', 'freq'));
  yes('validate: duplicate id rejected', has('R1', 'duplicate-id'));
  yes('validate: unknown type rejected', has('X1', 'unknown-type', null, /TRIODE/));
  yes('validate: 13 problems found in one pass', v.errors.length === 13, v.errors.length);
  yes('validate: garbage in, errors out (never an exception)', [null, undefined, 42, 'x', {}, { elements: 'x' }, { elements: [] }, { elements: [null, 5, {}, { id: 'a' }] }].every((g) => { const q = seen(S.validate(g)); return q.ok === false && q.errors.length > 0; }));
  yes('create: garbage gives a sim that refuses politely', [null, 42, {}, { elements: [null] }].every((g) => { const s = S.create(g, 'nonsense'); return s.ok === false && seen(s.dc()).ok === false && s.v('a') === 0; }));
  r = seen(make([N('R1 R a 0', { value: 100 })]).dc());
  yes('a single resistor on ground: solves (0 V everywhere)', r.ok && r.v('a') === 0, r);

  // wrong calls on a good sim
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a b', { value: 100 }), N('C1 C b 0', { value: 1e-6 })]);
  const bad = [sim.advance(-1), sim.advance('x'), sim.advance(NaN), sim.transient({}), sim.transient({ tstop: 1, probes: [{ v: 'zz' }] }), sim.transient({ tstop: 1e-3, probes: [{ i: 'R7' }] }),
    sim.ac({}), sim.ac({ source: 'R1', fstart: 1, fstop: 10, probes: [{ v: 'b' }] }), sim.ac({ source: 'V1', fstart: 10, fstop: 1, probes: [{ v: 'b' }] }), sim.ac({ source: 'V1', fstart: 1, fstop: 10, probes: [{ i: 'Q9' }] }),
    sim.dcSweep({}), sim.dcSweep({ source: 'V1', from: 0, to: 'x', probes: [{ v: 'b' }] }), sim.dcSweep({ source: 'R1', from: -1, to: 1, probes: [{ v: 'b' }] }),
    sim.thevenin('a', 'zz'), sim.thevenin('a', 'a'), sim.reset({ from: 'x' }), sim.set('R7', { value: 1 }), sim.set('R1', { value: 0 }), sim.set('R1', { nodes: ['a', 'c'] }), sim.set('R1')];
  yes('20 wrong calls (bad arguments, unknown names): each returns ok: false with a code and a message, none throws', bad.every((x) => seen(x).ok === false && typeof x.code === 'string' && typeof x.error === 'string' && x.error.length > 10), bad.filter((x) => x.ok !== false || !x.code));
  yes('unknown names in the read-outs give 0, {} and null', sim.v('zz') === 0 && sim.i('zz') === 0 && sim.p('zz') === 0 && Object.keys(sim.pins('zz')).length === 0 && sim.info('zz') === null);
  yes('…and the sim still works afterward', seen(sim.advance(1e-3)).ok && sim.v('b') > 4.9);
});

group('Robustness', () => {
  // 1000 random networks of resistors and sources: Kirchhoff's current law at every node, from the pin currents
  let seed = 12345;
  const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) / 16777216; };
  const pick = (n) => Math.floor(rnd() * n);
  let solved = 0, kclBad = 0, balBad = 0, worst = 0, nodesChecked = 0;
  for (let c = 0; c < 1000; c++) {
    const n = 2 + pick(5), name = (k) => (k === 0 ? '0' : 'n' + k), els = [];
    let id = 0;
    const R = (a, b) => els.push({ id: 'R' + (++id), type: 'R', nodes: [a, b], value: Math.pow(10, 1 + 5 * rnd()) });
    for (let k = 1; k <= n; k++) R(name(k), name(pick(k)));                 // a tree, so everything reaches ground
    for (let k = pick(5); k > 0; k--) { const a = pick(n + 1); let b = pick(n + 1); if (b === a) b = (a + 1) % (n + 1); R(name(a), name(b)); }
    for (let k = 1 + pick(2); k > 0; k--) {                                    // sources, each with its own series resistor
      const a = pick(n + 1); let b = pick(n + 1); if (b === a) b = (a + 1) % (n + 1);
      els.push({ id: 'V' + k, type: 'V', nodes: ['s' + k, name(a)], dc: 40 * rnd() - 20 });
      R('s' + k, name(b));
    }
    for (let k = pick(3); k > 0; k--) { const a = pick(n + 1); let b = pick(n + 1); if (b === a) b = (a + 1) % (n + 1); els.push({ id: 'I' + k, type: 'I', nodes: [name(a), name(b)], dc: 0.02 * rnd() - 0.01 }); }
    const sim = make(els), r = seen(sim.dc());
    if (!r.ok) continue;
    solved++;
    const sum = {}, mag = {};
    let psum = 0, pmag = 0;
    for (const e of els) {
      const pins = r.pins(e.id);
      [pins.a !== undefined ? pins.a : pins.p, pins.b !== undefined ? pins.b : pins.n].forEach((i, k) => { const nd = e.nodes[k]; sum[nd] = (sum[nd] || 0) + i; mag[nd] = (mag[nd] || 0) + Math.abs(i); });
      const p = r.p(e.id); psum += p; pmag += Math.abs(p);
    }
    for (const nd in sum) {
      if (nd === '0') continue;
      nodesChecked++;
      const res = Math.abs(sum[nd] + 1e-12 * r.v(nd));      // the parts' currents, plus the solver's 1 pS from the node to ground
      if (mag[nd] > 1e-9) worst = Math.max(worst, res / mag[nd]);
      if (res > 1e-9 * mag[nd] + 1e-13) kclBad++;
    }
    // the solver puts 1 pS from every node to ground; at the kilovolts some of these networks reach, that
    // leak dissipates a visible fraction of a microwatt, so it is counted here
    let leak = 0;
    for (const nd in r.voltages) leak += 1e-12 * r.voltages[nd] * r.voltages[nd];
    if (Math.abs(psum + leak) > 1e-9 * pmag + 1e-12) balBad++;
  }
  yes('1000 random resistor/source networks: all solve', solved === 1000, solved);
  yes('1000 random networks: Kirchhoff\'s current law holds at every node (' + nodesChecked + ' nodes, worst residual ' + worst.toExponential(1) + ' of the current through the node)', kclBad === 0, kclBad + ' nodes fail');
  yes('1000 random networks: power balance in every one (to 1 part in 10⁹, counting the 1 pS node leaks)', balBad === 0, balBad + ' fail');

  // set() in the middle of a transient keeps what is stored in capacitors and inductors
  let net = [N('V1 V in 0', { dc: 10 }), N('R1 R in out', { value: 1000 }), N('C1 C out 0', { value: 1e-6 })];
  let sim = make(net);
  seen(sim.advance(1e-3));
  const v1 = sim.v('out');
  for (let k = 0; k < 20; k++) { sim.set('R1', { value: 1000 + 50 * k }); sim.set('V1', { dc: 10 - 0.1 * k }); sim.set('C1', { value: 1e-6 }); }
  near('set(): 60 changes in mid-transient leave the capacitor voltage alone', sim.v('out'), v1, 1e-12);
  near('set(): time is not reset', sim.t, 1e-3, 1e-12);
  sim.set('R1', { value: 2000 }); sim.set('V1', { dc: 10 });
  seen(sim.advance(2e-3));
  near('set(): the run carries on with the new value (τ now 2 ms)', sim.v('out'), 10 - (10 - v1) * Math.exp(-1), 2e-3);
  sim = make([N('V1 V in 0', { dc: 10 }), N('R1 R in x', { value: 100 }), N('L1 L x 0', { value: 0.1 })]);
  seen(sim.advance(1e-3));
  const i1 = sim.i('L1');
  sim.set('R1', { value: 50 }); sim.set('L1', { value: 0.1 });
  near('set(): inductor current kept', sim.i('L1'), i1, 1e-12);
  // a source's frequency changed while running must not make the waveform jump
  sim = make([N('V1 V a 0', { wave: 'sine', amp: 1, freq: 1000 }), N('R1 R a 0', { value: 1000 })]);
  seen(sim.advance(0.3e-3));
  const before = sim.v('a');
  sim.set('V1', { freq: 1700 });
  seen(sim.advance(1e-9));
  near('set(): changing a source\'s frequency keeps its phase (no jump)', sim.v('a'), before, 1e-4);
  sim.set('R1', { value: 2000 });
  near('set(): a pot or switch change shows in the next read-out after a tiny advance', (seen(sim.advance(1e-9)), sim.i('R1')), sim.v('a') / 2000, 1e-9);

  // a changed topology: a new sim that carries the state over
  sim = make(net);
  seen(sim.advance(1e-3));
  const sim2 = make(net.concat([N('R2 R out 0', { value: 10e3 })]), { carry: sim });
  near('create(…, {carry}): time carried over', sim2.t, sim.t, 1e-12);
  near('create(…, {carry}): capacitor voltage carried over', sim2.v('out'), sim.v('out'), 1e-12);
  seen(sim2.advance(50e-3));
  near('create(…, {carry}): then settles to the new circuit\'s answer (10·10/11 V)', sim2.v('out'), 100 / 11, 1e-4);

  // two-transistor flip-flop: two stable states; always the same one, and the transient agrees with dc()
  const latch = [N('VCC V vcc 0', { dc: 5 }), N('RC1 R vcc c1', { value: 1000 }), N('RC2 R vcc c2', { value: 1000 }), N('RB1 R c2 b1', { value: 10e3 }), N('RB2 R c1 b2', { value: 10e3 }), N('Q1 NPN c1 b1 0'), N('Q2 NPN c2 b2 0')];
  const d1 = seen(make(latch).dc()), d2 = seen(make(latch).dc());
  yes('flip-flop DC: one transistor saturated, the other off (a stable state)', d1.ok && Math.min(d1.v('c1'), d1.v('c2')) < 0.3 && Math.max(d1.v('c1'), d1.v('c2')) > 4 && !d1.warnings.some((w) => w.code === 'unstable'), d1.voltages);
  yes('flip-flop DC: the same state on every run', d1.v('c1') === d2.v('c1') && d1.v('c2') === d2.v('c2'));
  sim = make(latch);
  seen(sim.advance(1e-3));
  near('flip-flop: switched on from nothing, it falls into the same state', sim.v('c1'), d1.v('c1'), 0, 0.01);

  // switches
  sim = make([N('V1 V a 0', { dc: 10 }), N('V2 V b 0', { dc: -3 }), N('S1 SW2 c a b', { pos: 0 }), N('R1 R c 0', { value: 1000 }), N('S2 SW c d'), N('R2 R d 0', { value: 1000 })]);
  near('changeover switch at 0: common joined to a', seen(sim.dc()).v('c'), 10, 1e-5);
  sim.set('S1', { pos: 1 });
  near('changeover switch at 1: common joined to b', seen(sim.dc()).v('c'), -3, 1e-5);
  near('open switch: no current', seen(sim.dc()).i('R2'), 0, 0, 1e-9);
  sim.set('S2', { closed: true });
  near('closed switch: current flows', seen(sim.dc()).i('R2'), -3e-3, 1e-4);

  // op-amp extras: slew rate and output current limit
  const fol = (extra, rl) => make([N('V1 V in 0', { wave: 'square', amp: 5, freq: 1000 }), N('U1 OPAMP in out out', Object.assign({ vos: 0 }, extra)), N('RL R out 0', { value: rl })]);
  let r = tran(fol({ slew: 0.5e6 }, 100e3), { tstop: 1e-3, points: 1000, probes: [{ v: 'out' }] });
  near('op-amp slew rate 0.5 V/µs: the output ramps at that rate after an edge', (r.series[0][512] - r.series[0][505]) / (r.t[512] - r.t[505]), -0.5e6, 0.02);
  r = tran(fol({ ilimit: 0.02 }, 100), { tstop: 1e-3, points: 100, probes: [{ v: 'out' }, { i: 'U1' }] });
  near('op-amp current limit 20 mA into 100 Ω: output held at 2 V', r.series[0][40], 2, 0.01);

  // set() on a transistor. NMOS, vt 2 V, V_GS 3 V, in saturation: I_D = ½·k·(V_GS − V_t)² = 10 mA with k 0.02, 5 mA with k 0.01
  sim = make([N('VDD V vdd 0', { dc: 12 }), N('VG V g 0', { dc: 3 }), N('RD R vdd d', { value: 100 }), N('M1 NMOS d g 0', { k: 0.02 })], { mismatch: 0 });
  near('MOSFET in saturation: I_D = ½·k·(V_GS − V_t)² = 10 mA', seen(sim.dc()).i('RD'), 0.01, 1e-6);
  yes('set(M1, {k}) is accepted', seen(sim.set('M1', { k: 0.01 })).ok);
  near('set(M1, {k: 0.01}): I_D is now 5 mA', seen(sim.dc()).i('RD'), 0.005, 1e-6);
  let refused = seen(sim.set('M1', { k: -1 }));
  yes('set() with a bad value is refused, naming the part and the field, and changes nothing', !refused.ok && refused.code === 'bad-value' && /M1/.test(refused.error) && refused.field === 'k' && Math.abs(sim.dc().i('RD') - 0.005) < 1e-8, refused);
  refused = seen(sim.set('M9', { k: 1 }));
  yes('set() on a part that does not exist: "unknown-id"', !refused.ok && refused.code === 'unknown-id', refused);
  refused = seen(sim.set('M1', { nodes: ['a', 'b', 'c'] }));
  yes('set() cannot rewire: "topology"', !refused.ok && refused.code === 'topology', refused);

  // a step budget: advance() gives up for this frame, says so with lag: true, and carries on next time
  sim = make(astable());
  let fr = seen(sim.advance(10e-3, { maxSteps: 50 }));
  yes('advance(dt, {maxSteps: 50}) on the astable: ok, lag: true, 50 steps, time short of the target', fr.ok && fr.lag === true && fr.steps === 50 && fr.t < 10e-3 && fr.t > 0 && sim.t === fr.t, fr);
  fr = seen(sim.advance(1e-4));
  yes('…the next advance() carries on from there without lag', fr.ok && !fr.lag && fr.steps > 0, fr);
  yes('status() of a healthy run: ok, the time, no error', seen(sim.status()).ok === true && sim.status().t === sim.t && sim.status().error === undefined, sim.status());
  fr = seen(sim.advance(-1));
  yes('advance() with a bad time step is refused ("bad-value") and time does not move', !fr.ok && fr.code === 'bad-value' && fr.t === sim.t, fr);

  // the length of the frames handed to advance() must not change what the circuit does: the astable, switched
  // on from nothing, has to start and run at the same frequency in 20 µs frames and in 10 ms frames
  const inFrames = (dt) => {
    const sm = make(astable()), ups = [];
    let prev = null, pt = 0, allOk = true;
    const onStep = (q) => { const v = q.v('c1'); if (q.t > 8e-3 && prev !== null && prev < 4.5 && v >= 4.5) ups.push(pt + (4.5 - prev) / (v - prev) * (q.t - pt)); prev = v; pt = q.t; };
    while (sm.t < 30e-3 * (1 - 1e-9) && allOk) allOk = seen(sm.advance(Math.min(dt, 30e-3 - sm.t), { onStep, maxSteps: 20000 })).ok;
    return allOk && ups.length > 2 ? (ups.length - 1) / (ups[ups.length - 1] - ups[0]) : NaN;
  };
  const fFine = inFrames(20e-6), fCoarse = inFrames(10e-3);
  near('astable in 20 µs frames: starts, and runs near 1/(1.38·R·C)', fFine, 1 / (1.38 * 47e3 * 10e-9), 0.05);
  near('astable in 10 ms frames (15 periods a frame): starts just the same, same frequency to 0.2 %', fCoarse, fFine, 0.002);

  // a loop with a capacitor in it and no connection to ground at all: solved, held by the 1 pS leaks, and reported
  sim = make([N('V1 V a b', { dc: 1 }), N('R1 R a x', { value: 10e3 }), N('R2 R x y', { value: 10e3 }), N('C1 C y b', { value: 1e-9 }), N('RG R g 0', { value: 1000 })]);
  r = seen(sim.dc());
  yes('a floating island with a capacitor in it: dc() still answers, with a "floating" warning', r.ok && r.warnings.some((w) => w.code === 'floating'), r.warnings || r);
  near('…and the capacitor has the source\'s 1 V across it', r.ok ? r.v('y') - r.v('b') : NaN, 1, 1e-6);

  // a current source into a node that only transistors hang on: no steady state, said plainly, and the live run survives
  sim = make([N('V1 V a 0', { dc: 5 }), N('R1 R a 0', { value: 1000 }), N('I1 I 0 x', { dc: 2e-3 }), N('M1 NMOS x - y'), N('J1 PJF y y y')]);
  r = seen(sim.dc());
  yes('2 mA pushed into a node with no way out (an open-gate MOSFET): dc() says "no-dc-path"', !r.ok && r.code === 'no-dc-path' && typeof r.error === 'string', r);
  fr = seen(sim.advance(1e-3, { maxSteps: 2000 }));
  yes('…advance() still returns (ok or a clean error), with finite numbers', (fr.ok || typeof fr.error === 'string') && isFinite(sim.v('x')) && Math.abs(sim.v('x')) <= 1.01e9, fr);
  near('…and the rest of the circuit is unaffected (5 mA in R1)', sim.i('R1'), 5e-3, 1e-6);

  // 300 random circuits made of every kind of part, wired at random (most are nonsense): nothing may throw, hang or give NaN
  (function nonsense() {
    let seed2 = 2024;
    const rnd2 = () => { seed2 = (Math.imul(seed2, 1103515245) + 12345) >>> 0; return (seed2 >>> 8) / 16777216; };
    const pk = (n) => Math.floor(rnd2() * n);
    const types = Object.keys(S.TYPES), models = Object.keys(S.DIODES);
    const tally = { made: 0, dc: 0, noState: 0, stuck: 0, ran: 0, stopped: 0, lag: 0, ac: 0, shapeless: 0, thrown: 0 };
    const shaped = (o) => o && typeof o.ok === 'boolean' && (o.ok || (typeof o.error === 'string' && o.error.length > 10 && typeof o.code === 'string'));
    const t0 = Date.now();
    for (let c = 0; c < 300; c++) {
      const nNodes = 2 + pk(6), node = () => { const k = pk(nNodes + 1); return k === 0 ? '0' : 'n' + k; };
      const els = [{ id: 'VS', type: 'V', nodes: ['n1', '0'], wave: ['dc', 'sine', 'square', 'triangle', 'pulse'][pk(5)], dc: 5 + pk(10), amp: 1 + pk(10), offset: pk(5), freq: Math.pow(10, 1 + 4 * rnd2()), v2: 5 }];
      for (let k = 2 + pk(9); k > 0; k--) {
        const type = types[pk(types.length)], e = { id: type + k, type, nodes: S.TYPES[type].pins.map(() => (rnd2() < 0.03 ? null : node())) };
        if (type === 'R') e.value = Math.pow(10, 6 * rnd2());
        if (type === 'C') { e.value = Math.pow(10, -12 + 9 * rnd2()); if (rnd2() < 0.2) e.ic = 5 * rnd2(); }
        if (type === 'L') e.value = Math.pow(10, -6 + 6 * rnd2());
        if (type === 'V') { e.dc = 10 * rnd2() - 5; if (rnd2() < 0.5) e.rs = 10; }
        if (type === 'I') e.dc = 0.02 * rnd2() - 0.01;
        if (type === 'SW') e.closed = rnd2() < 0.5;
        if (type === 'D') e.model = models[pk(models.length)];
        if (type === 'POT') e.pos = rnd2();
        els.push(e);
      }
      try {
        const sm = make(els);
        if (!sm.ok) { if (typeof sm.error !== 'string') tally.shapeless++; continue; }
        tally.made++;
        const d = seen(sm.dc());
        if (!shaped(d)) tally.shapeless++;
        if (d.ok) { tally.dc++; for (const id of sm.ids) seen([d.i(id), d.p(id), d.pins(id), d.info(id)]); }
        else if (d.code === 'no-dc-path') tally.noState++; else tally.stuck++;
        let alive = true;
        for (let f = 0; f < 10 && alive; f++) {
          const a = seen(sm.advance(1e-3 / 3, { maxSteps: 1500, maxMs: 50 }));
          if (!shaped(a)) tally.shapeless++;
          seen(sm.nodes.map((nn) => sm.v(nn))); seen(sm.ids.map((id) => [sm.i(id), sm.p(id), sm.pins(id), sm.info(id)])); seen(sm.status());
          if (!a.ok) { alive = false; tally.stopped++; }
          if (a.lag) { tally.lag++; break; }
        }
        if (alive) tally.ran++;
        const ac = seen(sm.ac({ source: 'VS', fstart: 10, fstop: 1e5, pointsPerDecade: 3, probes: [{ v: 'n1' }, { v: 'n2' }] }));
        if (!shaped(ac)) tally.shapeless++;
        if (ac.ok) tally.ac++;
        const sw = seen(sm.dcSweep({ source: 'VS', from: -5, to: 5, steps: 4, probes: [{ v: 'n1' }, { i: 'VS' }] }));
        if (!shaped(sw)) tally.shapeless++;
        const th = seen(sm.thevenin('n1', '0'));
        if (!shaped(th)) tally.shapeless++;
      } catch (e) { tally.thrown++; }
    }
    const ms = Date.now() - t0;
    yes('300 random circuits of every kind of part: nothing throws', tally.thrown === 0, tally);
    yes('300 random circuits: every result has ok, and a code and a message when it is not', tally.shapeless === 0, tally);
    yes('300 random circuits: an operating point for all but those with no steady state (' + tally.dc + ' solved, ' + tally.noState + ' "no-dc-path", ' + tally.stuck + ' not found; at most 3 allowed)', tally.stuck <= 3 && tally.dc + tally.noState + tally.stuck === tally.made, tally);
    yes('300 random circuits: the live run never hangs (' + tally.ran + ' ran, ' + tally.stopped + ' stopped with an error, ' + tally.lag + ' fell behind their step budget; ' + ms + ' ms for all of it)', tally.ran + tally.stopped === tally.made && ms < 60000, tally);
  })();

  yes('no result contained NaN or ±Infinity (' + scanned + ' results examined)', badNumbers === 0, badNumbers + ' bad numbers');
});

/* ================================================================== 7. timings (for information) */
(function timings() {
  const ladder = (n) => {            // n-node RC ladder driven by a sine: linear
    const els = [N('V1 V n0 0', { wave: 'sine', amp: 5, freq: 1000 })];
    for (let k = 1; k < n; k++) els.push(N('R' + k + ' R n' + (k - 1) + ' n' + k, { value: 1000 }), N('C' + k + ' C n' + k + ' 0', { value: 10e-9 }));
    return els;
  };
  const amps = (stages) => {         // AC-coupled common-emitter stages, 4 nodes each
    const els = [N('VCC V vcc 0', { dc: 12 }), N('VS V in0 0', { wave: 'sine', amp: 1e-3, freq: 1000 })];
    for (let k = 0; k < stages; k++) {
      els.push(N('CI' + k + ' C in' + k + ' b' + k, { value: 1e-6 }), N('RA' + k + ' R vcc b' + k, { value: 47e3 }), N('RB' + k + ' R b' + k + ' 0', { value: 10e3 }),
        N('RC' + k + ' R vcc c' + k, { value: 3300 }), N('RE' + k + ' R e' + k + ' 0', { value: 1000 }), N('CE' + k + ' C e' + k + ' 0', { value: 100e-6 }), N('Q' + k + ' NPN c' + k + ' b' + k + ' e' + k));
      if (k < stages - 1) els.push(N('RO' + k + ' R c' + k + ' in' + (k + 1), { value: 100e3 }), N('RL' + k + ' R in' + (k + 1) + ' 0', { value: 1e3 }));
    }
    return els;
  };
  const mixed = () => {              // bridge supply, Zener + pass transistor, 555, four op-amp filters, four BJT stages, MOSFET, LEDs, RC ladder
    const els = [
      N('VAC V ac1 ac2', { wave: 'sine', amp: 17, freq: 50 }), N('D1 D ac1 raw', { model: 'rectifier' }), N('D2 D ac2 raw', { model: 'rectifier' }),
      N('D3 D 0 ac1', { model: 'rectifier' }), N('D4 D 0 ac2', { model: 'rectifier' }), N('CF C raw 0', { value: 1000e-6 }), N('RZ R raw vz', { value: 330 }),
      N('DZ D 0 vz', { model: 'zener', bv: 9.1 }), N('QP NPN raw vz vcc'), N('CO C vcc 0', { value: 10e-6 }),
      N('RA R vcc dis', { value: 4700 }), N('RB R dis tc', { value: 47e3 }), N('CT C tc 0', { value: 100e-9 }),
      N('U5 NE555 0 tc sq vcc ctl tc dis vcc'), N('CC C ctl 0', { value: 10e-9 }), N('RLED R sq led', { value: 680 }), N('LED1 D led 0', { model: 'led-red' }), N('VMID V mid 0', { dc: 4 })];
    let prev = 'sq';
    for (let k = 0; k < 4; k++) {
      const a = 'f' + k + 'a', b = 'f' + k + 'b', o = 'f' + k + 'o';
      els.push(N('RF' + k + 'a R ' + prev + ' ' + a, { value: 10e3 }), N('RF' + k + 'b R ' + a + ' ' + b, { value: 10e3 }), N('CF' + k + 'a C ' + a + ' ' + o, { value: 22e-9 }),
        N('CF' + k + 'b C ' + b + ' mid', { value: 10e-9 }), N('UF' + k + ' OPAMP ' + b + ' ' + o + ' ' + o, { vpos: 9, vneg: 0 }));
      prev = o;
    }
    for (let k = 0; k < 4; k++) {
      const b = 'qb' + k, c = 'qc' + k, e = 'qe' + k;
      els.push(N('CQ' + k + ' C ' + prev + ' ' + b, { value: 1e-6 }), N('RQa' + k + ' R vcc ' + b, { value: 68e3 }), N('RQb' + k + ' R ' + b + ' 0', { value: 15e3 }),
        N('RQc' + k + ' R vcc ' + c, { value: 2200 }), N('RQe' + k + ' R ' + e + ' 0', { value: 680 }), N('QQ' + k + ' NPN ' + c + ' ' + b + ' ' + e));
      prev = c;
    }
    for (let k = 0; k < 3; k++) els.push(N('RT' + k + ' R ' + (k ? 't' + (k - 1) : 'sq') + ' t' + k, { value: 4700 }), N('CT' + k + ' C t' + k + ' 0', { value: 47e-9 }));
    els.push(N('M1 NMOS md ' + prev + ' 0'), N('RM R vcc md', { value: 470 }), N('LED2 D md l2', { model: 'led-green' }), N('RL2 R l2 0', { value: 1000 }));
    return els;
  };
  const run = (name, els, dt, frames) => {
    const sim = make(els);
    let steps = 0, okAll = sim.ok, lag = 0, best = Infinity;
    for (let rep = 0; rep < 3 && okAll; rep++) {         // best of three: the first pass includes the JIT warming up
      sim.reset();
      steps = 0;
      const t0 = process.hrtime.bigint();
      for (let f = 0; f < frames; f++) { const a = sim.advance(dt); steps += a.steps; if (a.lag) lag++; if (!a.ok) { okAll = false; break; } }
      best = Math.min(best, Number(process.hrtime.bigint() - t0) / 1e6);
    }
    const perFrame = steps / frames, rate = steps / best * 1000;
    console.log('  ' + name.padEnd(46) + String(sim.nodes.length - 1).padStart(3) + ' nodes ' + String(sim.ids.length).padStart(3) + ' parts  ' +
      String(Math.round(rate)).padStart(7) + ' steps/s  ' + perFrame.toFixed(1).padStart(6) + ' steps/frame  ' + (best / frames * 1000).toFixed(0).padStart(5) + ' µs/frame' + (lag ? '  (lagging)' : ''));
    line(okAll && rate > 1200, 'timing run "' + name + '" completes at a usable speed', '> 1200 steps/s', okAll ? fmt(rate) : 'failed');
  };
  console.log('\n== Timings (live transient by advance(); frames of 1/60 of a source period or so; for information)');
  run('10-node RC ladder, linear', ladder(10), 1e-3 / 60, 3000);
  run('25-node amplifier chain, 6 transistors', amps(6), 1e-3 / 60, 1500);
  run('40-node RC ladder, linear', ladder(40), 1e-3 / 60, 1500);
  run('40-node mixed circuit (555, op-amps, BJTs…)', mixed(), 20e-3 / 60, 600);
})();

console.log('\n' + (failed ? failed + ' of ' + (passed + failed) + ' checks FAILED' : 'All ' + passed + ' checks passed.'));
process.exit(failed ? 1 : 0);
