/* Extra Materials — Tool: the multimeter bench (multimeter-bench).
 *
 * Two original instruments, a digital handheld (W-60, 6000 counts) and an analog meter (A-20), on a bench in
 * the site's own colors. The bench starts clear. Picking one of twelve parts under "On the bench" in the panel
 * lays that part beside the meter as a schematic tile with the probes on it, and the panel then shows the
 * reading with a note on what it means. The learner turns the dial, moves the red lead between jacks and
 * reads the display or the needle; "Explain the parts" turns the drawing into a labeled diagram of the
 * meter. The meter can be dragged about the bench by its case; the scroll wheel zooms the drawing.
 *
 * Everything is drawn on one canvas inside a shadow root, so the tool's styles and ids stay out of the
 * site's (and the site's out of the tool's). The bench and the control panel beside it use the site's theme
 * colors and fonts; a part's tile stays dark in every theme. Readings are simulated.
 *
 * Opened from Tools (#multimeter) or as #sim-multimeter-bench. Params / set(): {meter: 'w60' | 'a20',
 * guide: true, part: 'nine' | 'aa' | 'outlet' | 'loop' | 'res' | 'sw' | 'led' | 'cap' | 'tc' | 'zener' | 'npn' |
 * 'fet' | null, pair: 0…2 (which two leads of a transistor or MOSFET the probes are on), dial: n}.
 */
(function () {
  'use strict';
  const EL = window.EL;

if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
/* ---- sim.js ---- */
/* ============================================================
   Measurement model. Pure logic, no DOM: given a meter, its
   state and what the probes touch, work out what it shows.
   Two meters share it: one digital, one moving-coil analog.
   ============================================================ */
const rg = (counts, dec, scale, prefix) => ({ counts, dec, scale, prefix });
const UNIT = { vdc: 'V', vac: 'V', mv: 'V', mvac: 'V', ohm: 'Ω', cont: 'Ω', diode: 'V', cap: 'F', temp: '°C', tempf: '°F', ma: 'A', maac: 'A', a: 'A', aac: 'A', hz: 'Hz' };
const COUPLING = { vdc: 'DC', mv: 'DC', ma: 'DC', a: 'DC', vac: 'AC', mvac: 'AC', maac: 'AC', aac: 'AC' };
const JACK_FOR = { ma: 'ma', maac: 'ma', a: 'a', aac: 'a' };
const AMBIENT = 22.4;

/* ---------- dial positions ---------- */
const P_OFF = { id: 'off', name: 'Off' }, P_VAC = { id: 'vac', name: 'AC volts', alt: 'hz', altName: 'Frequency' }, P_VDC = { id: 'vdc', name: 'DC volts' },
  P_MV = { id: 'mv', name: 'DC millivolts', alt: 'mvac', altName: 'AC millivolts' }, P_OHM = { id: 'ohm', name: 'Resistance' }, P_CONT = { id: 'cont', name: 'Continuity' },
  P_DIODE = { id: 'diode', name: 'Diode test' }, P_CAP = { id: 'cap', name: 'Capacitance' }, P_TEMP = { id: 'temp', name: 'Temperature, °C', alt: 'tempf', altName: 'Temperature, °F' },
  P_MA = { id: 'ma', name: 'DC milliamps', alt: 'maac', altName: 'AC milliamps' }, P_A = { id: 'a', name: 'DC amps', alt: 'aac', altName: 'AC amps' };
const DIAL_W60 = [P_OFF, P_VAC, P_VDC, P_MV, P_OHM, P_CONT, P_DIODE, P_CAP, P_TEMP, P_MA, P_A];
/* analog: every position is one function at one range. fs is full scale in base units; arc names the scale to read. */
const an = (id, fn, group, short, name, fs, arc, mult) => ({ id, fn, group, short, name, fs, arc, mult });
const DIAL_A20 = [
  an('off', 'off', '', 'OFF', 'Off'),
  an('dcv2', 'dcv', 'DCV', '2.5', 'DC volts, 2.5 V range', 2.5, '250'), an('dcv10', 'dcv', 'DCV', '10', 'DC volts, 10 V range', 10, '10'), an('dcv50', 'dcv', 'DCV', '50', 'DC volts, 50 V range', 50, '50'),
  an('dcv250', 'dcv', 'DCV', '250', 'DC volts, 250 V range', 250, '250'), an('dcv1k', 'dcv', 'DCV', '1k', 'DC volts, 1000 V range', 1000, '10'),
  an('acv1k', 'acv', 'ACV', '1k', 'AC volts, 1000 V range', 1000, '10'), an('acv250', 'acv', 'ACV', '250', 'AC volts, 250 V range', 250, '250'), an('acv50', 'acv', 'ACV', '50', 'AC volts, 50 V range', 50, '50'), an('acv10', 'acv', 'ACV', '10', 'AC volts, 10 V range', 10, '10'),
  an('ohm1k', 'ohm', 'Ω', '×1k', 'Resistance, ×1 k range', 0, 'Ω', 1000), an('ohm10', 'ohm', 'Ω', '×10', 'Resistance, ×10 range', 0, 'Ω', 10), an('ohm1', 'ohm', 'Ω', '×1', 'Resistance, ×1 range', 0, 'Ω', 1),
  an('ma500', 'dcma', 'DC mA', '500', 'DC current, 500 mA range', 0.5, '50'), an('ma25', 'dcma', 'DC mA', '25', 'DC current, 25 mA range', 0.025, '250'), an('ma2', 'dcma', 'DC mA', '2.5', 'DC current, 2.5 mA range', 0.0025, '250'),
];

/* ---------- ranges ---------- */
const V6 = [rg(6000, 3, 1, ''), rg(6000, 2, 1, ''), rg(6000, 1, 1, ''), rg(1000, 0, 1, '')], MA6 = [rg(6000, 2, 1e3, 'm'), rg(4000, 1, 1e3, 'm')], A6 = [rg(6000, 3, 1, ''), rg(1000, 2, 1, '')];
const RANGES_W60 = {
  vdc: V6, vac: V6, mv: [rg(6000, 1, 1e3, 'm')], mvac: [rg(6000, 1, 1e3, 'm')],
  ohm: [rg(6000, 1, 1, ''), rg(6000, 3, 1e-3, 'k'), rg(6000, 2, 1e-3, 'k'), rg(6000, 1, 1e-3, 'k'), rg(6000, 3, 1e-6, 'M'), rg(5000, 2, 1e-6, 'M')],
  cont: [rg(6000, 1, 1, '')], diode: [rg(2400, 3, 1, '')],
  cap: [rg(1000, 0, 1e9, 'n'), rg(1000, 2, 1e6, 'µ'), rg(1000, 1, 1e6, 'µ'), rg(9999, 0, 1e6, 'µ')],
  temp: [rg(4000, 1, 1, '')], tempf: [rg(7520, 1, 1, '')],
  ma: MA6, maac: MA6, a: A6, aac: A6,
  hz: [rg(9999, 2, 1, ''), rg(9999, 1, 1, ''), rg(9999, 3, 1e-3, 'k'), rg(9999, 2, 1e-3, 'k')],
};
/* what the simulation needs to know about each meter; meters.js adds the artwork */
const SPEC = {
  w60: { id: 'w60', kind: 'digital', dial: DIAL_W60, ranges: RANGES_W60, digits: 4, noise: 1, diodeMax: 2.4, jackName: { v: 'VΩ', ma: 'mA', a: '10 A' }, start: 2 },
  a20: { id: 'a20', kind: 'analog', dial: DIAL_A20, jackName: { v: '+' }, start: 2, wrap: true },
};

/* Bench parts. Positive terminal is where the red probe lands unless the probes are swapped. */
const PARTS = {
  nine: { name: '9 V battery', the: 'the 9 V battery', spec: '9 V DC', vdc: t => 9.4318 + 0.002 * Math.sin(t / 7) },
  aa: { name: 'AA cell', the: 'the AA cell', spec: '1.5 V DC', vdc: () => 1.58247 },
  outlet: { name: 'Outlet', the: 'the outlet', spec: '120 V AC', vac: t => 121.3 + 0.5 * Math.sin(t / 5.3) + 0.25 * Math.sin(t / 1.7), hz: t => 60 + 0.012 * Math.sin(t / 3.1) },
  loop: { name: 'Lamp circuit', the: 'the lamp circuit', spec: '12 V, 0.29 A', loop: { v: 12.314, i: 0.28743 } },
  res: { name: 'Resistor', the: 'the resistor', spec: '4.7 kΩ', r: () => 4652.3 },
  sw: { name: 'Switch', the: 'the switch', spec: 'on / off', r: S => (S.sw ? 0.18 : Infinity) },
  led: { name: 'LED', the: 'the LED', spec: 'red, 1.8 V', vf: 1.7624 },
  cap: { name: 'Capacitor', the: 'the capacitor', spec: '470 µF', c: 463.4e-6 },
  tc: { name: 'Thermocouple', the: 'the thermocouple', spec: 'type K, in coffee', r: () => 6.4, tc: t => AMBIENT + 41.6 * Math.exp(-t / 1400) },
  /* Semiconductors. A two-lead one has vf: its drop with the anode positive (the red probe unless swapped).
     A three-lead one has leads (as its pads lie on the tile, left to right), pairs (the two leads the probes
     can be put on; the red probe on the first unless swapped) and j: each junction that conducts, named
     by its positive lead then its negative lead, with its drop. si marks silicon junctions. */
  zener: { name: 'Zener diode', the: 'the Zener diode', spec: '5.1 V, 1N4733A', vf: 0.7184, vz: 5.1, si: true },
  npn: { name: 'Transistor', the: 'the transistor', spec: 'NPN, 2N3904', si: true, leads: ['B', 'E', 'C'], pairs: [['B', 'E'], ['B', 'C'], ['C', 'E']], j: { BE: 0.6893, BC: 0.6842 } },
  fet: { name: 'MOSFET', the: 'the MOSFET', spec: 'N-channel, 2N7000', si: true, leads: ['G', 'S', 'D'], pairs: [['G', 'S'], ['G', 'D'], ['D', 'S']], j: { SD: 0.5571 }, cgs: 22e-12 },
};
const PART_ORDER = ['nine', 'aa', 'outlet', 'loop', 'res', 'sw', 'led', 'cap', 'tc', 'zener', 'npn', 'fet'];
const LEAD_NAME = { B: 'base', E: 'emitter', C: 'collector', G: 'gate', S: 'source', D: 'drain', A: 'anode', K: 'cathode' };

/* ---------- semiconductors ---------- */
const isJunction = part => !!(part && (part.vf || part.pairs));
/* the leads under the red and the black probe: [red, black] */
function probed(S, part) {
  if (part.pairs) { const p = part.pairs[S.pair] || part.pairs[0]; return S.swap ? [p[1], p[0]] : [p[0], p[1]]; }
  return S.swap ? ['K', 'A'] : ['A', 'K'];
}
/* What a junction test finds across the probes. plus says which probe is the positive one: 'red' on a
   digital meter's diode test, 'black' on the analog meter's Ω ranges. Returns { drop, note }: the drop
   of the junction that conducts this way around (Infinity if none does), and what to make of it. */
function junctionTest(S, part, plus, id) {
  const [red, blk] = probed(S, part), pos = plus === 'red' ? red : blk, neg = plus === 'red' ? blk : red;
  const drop = part.pairs ? (part.j[pos + neg] != null ? part.j[pos + neg] : Infinity) : pos === 'A' ? part.vf : Infinity;
  const P = plus === 'red' ? 'the red probe' : 'the black probe';
  let note = '';
  if (id === 'zener') {
    note = isFinite(drop)
      ? 'Forward biased: about 0.7 V, like any silicon diode. The meter cannot show the 5.1 V at which this Zener breaks down in reverse. To see that, feed it from a higher supply through a resistor and measure the voltage across it.'
      : 'Reverse biased, and the meter’s test voltage is below the 5.1 V Zener voltage, so nothing flows. To a meter, a Zener is an ordinary diode. Swap the probes to see it conduct.';
  } else if (id === 'npn') {
    if (pos === 'B') note = neg === 'E'
      ? 'Base to emitter, forward biased. An NPN transistor tests as two diodes that share the base as their anode.'
      : 'Base to collector, forward biased.' + (plus === 'red' ? ' It reads a few millivolts lower than base to emitter: that is how to tell the collector from the emitter.' : ' The base conducts to both of the other leads, which marks it as the base.');
    else if (neg === 'B') note = `The ${LEAD_NAME[pos]} to base junction is reverse biased, so nothing flows. With ${P} on the base, both junctions of an NPN conduct; this way around neither does. A PNP is the opposite.`;
    else note = 'Collector to emitter, with the base left open: the transistor is off, so there is no path either way. A low reading here means a shorted transistor.';
  } else if (id === 'fet') {
    if (pos === 'G' || neg === 'G') note = 'The gate is insulated from the rest of the MOSFET by a thin layer of oxide, so nothing flows either way. A reading here means a damaged gate.';
    else if (pos === 'S') note = 'Source to drain: the body diode built into the MOSFET conducts this way, about 0.56 V on an N-channel part.';
    else note = 'Drain to source with nothing on the gate: the MOSFET is off. If a real one reads low both ways, its gate may be holding a charge: touch gate and source together and test again.';
  }
  return { drop, note };
}

function modeOf(S, M) { const d = M.dial[S.dial]; return S.alt && d.alt ? d.alt : d.id; }

/* ---------- digital meters. ctx = { t, contact, plugged, rand } ---------- */
function measure(S, ctx, M) {
  const mode = modeOf(S, M), rnd = ctx.rand || Math.random, jit = a => (rnd() - 0.5) * 2 * a * M.noise;
  const out = { mode, kind: 'num', value: 0, hint: '', tone: false, hazard: false, lamp: 0, led: 0, warn: false };
  const part = ctx.contact && S.part ? PARTS[S.part] : null;
  const pol = S.swap ? -1 : 1, t = ctx.t;
  const live = !!(part && (part.vdc || part.vac || part.loop));
  const the = part ? part.the : '', JN = M.jackName;

  /* A red lead in a current jack is close to a dead short, whatever the dial says. */
  if (part && part.loop && S.jack !== 'v' && ctx.plugged) out.lamp = 1;

  if (mode === 'off') { out.kind = 'off'; out.hint = 'The meter is off. Turn the dial to pick a function.'; return out; }

  const need = JACK_FOR[mode] || 'v';
  if (need === 'v' && S.jack !== 'v') {
    out.kind = 'txt'; out.txt = 'LEAd'; out.warn = true;
    out.hint = `The red lead is in the ${JN[S.jack]} jack. Move it to VΩ for this function. Left there, it would short whatever you probe through the meter.`;
    return out;
  }
  const open = !ctx.plugged;

  switch (mode) {
    case 'vdc': case 'mv': {
      let v = 0;
      if (part && !open) {
        if (part.loop) v = pol * part.loop.v;
        else if (part.vdc) v = pol * part.vdc(t);
        else if (part.tc) v = pol * 41e-6 * (part.tc(t) - AMBIENT);
        else if (part.vac) v = jit(0.004);
      }
      v += mode === 'mv' ? 0.00012 * M.noise * Math.sin(t / 2.3) + jit(0.00006) : jit(0.0004);
      out.value = v; out.hazard = Math.abs(v) > 30;
      if (!part) out.hint = 'The probes are parked, so the input floats near zero. Pick a part on the bench.';
      else if (part.vac) out.hint = 'This is the DC range. Wall power is AC and averages to zero here. Turn the dial to V~.';
      else if (part.loop) out.hint = 'The meter sits across the break in the loop, so it reads the full supply and the lamp stays dark. To measure current, move the red lead to a current jack and turn the dial to match.';
      else if (part.tc) out.hint = mode === 'mv' ? 'A type K junction makes about 41 µV for each °C above the meter’s own temperature. The °C position does the conversion.' : 'A thermocouple makes only a millivolt or two. Use the mV or °C position.';
      else if (part.vdc) {
        const big = mode === 'mv' && Math.abs(v) > 0.6;
        out.hint = big ? 'More than 600 mV, so this range overloads. Turn the dial to V⎓.'
          : `DC volts across ${the}.` + (S.swap ? ' The probes are reversed, so the sign is negative.' : S.part === 'nine' ? ' Fresh is about 9.5 V. Replace it under 7 V.' : ' Fresh is about 1.6 V. It is flat under 1.1 V.');
      } else out.hint = `No voltage: ${the} has no source of its own.`;
      break;
    }
    case 'vac': case 'mvac': {
      const v = part && part.vac && !open ? part.vac(t) + jit(0.05) : Math.abs(jit(mode === 'mvac' ? 0.00008 : 0.0006));
      out.value = v; out.hazard = v > 30;
      if (!part) out.hint = 'The probes are parked. Pick a part on the bench.';
      else if (part.vac) out.hint = mode === 'mvac' ? 'Line voltage is far beyond 600 mV. Press FUNC to go back to the DC millivolt range, or turn the dial to V~.' : 'AC line voltage, true RMS. Nominal is 120 V and 114 to 126 V is normal. Press FUNC to read frequency.';
      else if (part.vdc || part.loop) out.hint = 'This source is pure DC, so the AC range reads zero. Turn the dial to V⎓.';
      else out.hint = `No AC voltage on ${the}.`;
      break;
    }
    case 'hz': {
      const has = part && part.vac && !open;
      out.value = has ? part.hz(t) + jit(0.003) : 0;
      out.hazard = !!has;
      out.hint = has ? 'Line frequency. The North American power line runs at 60 Hz and rarely strays more than 0.05 Hz.' : 'No AC signal to count. Try the outlet.';
      break;
    }
    case 'ohm': case 'cont': {
      if (live && !open) { out.kind = 'ol'; out.warn = true; out.hint = 'Never measure resistance on a live source. The reading means nothing and the meter’s input protection takes the hit.'; break; }
      let r = Infinity;
      if (part && part.r && !open) r = part.r(S) + 0.14 + jit(part.r(S) > 100 ? 0.4 : 0.03);
      const lim = mode === 'cont' ? 600 : 60e6;
      if (!(r <= lim)) out.kind = 'ol'; else out.value = r;
      out.tone = mode === 'cont' && r < 25;
      if (!part) out.hint = mode === 'cont' ? 'Open probes: no beep. Touch them across a path to test it.' : 'Open probes read OL, short for overload: more resistance than the meter can measure.';
      else if (part.c) out.hint = 'The test current charges a capacitor, so its resistance climbs until the display reads OL. Use the capacitance position.';
      else if (S.part === 'led') out.hint = 'The test voltage is too low to turn an LED on, so it reads OL. Use the diode position.';
      else if (isJunction(part)) out.hint = 'The ohms test voltage is too low to turn a silicon junction on, so it reads OL whichever way the probes go. Use the diode position.';
      else if (S.part === 'sw') out.hint = S.sw ? (mode === 'cont' ? 'Contacts closed, so the beeper sounds. Click the switch again to open them.' : 'Closed contacts read a fraction of an ohm, most of it the test leads.') : 'Contacts open: no path, so OL. Click the switch again to close them.';
      else if (S.part === 'res') out.hint = mode === 'cont' ? 'There is a path, but 4.7 kΩ is far above the 25 Ω beeper threshold, so it stays quiet.' : 'Yellow, violet, red, gold: 4.7 kΩ ±5%. This one measures inside tolerance.';
      else if (part.tc) out.hint = 'Thermocouple wire is one closed loop, a few ohms end to end. An open reading here means a broken junction.';
      break;
    }
    case 'diode': {
      if (live && !open) { out.kind = 'ol'; out.warn = true; out.hint = 'Diode test drives its own current. Never use it on a live source.'; break; }
      let v = Infinity;
      const jt = isJunction(part) ? junctionTest(S, part, 'red', S.part) : null;
      if (part && !open) {
        if (jt) v = jt.drop + (isFinite(jt.drop) ? jit(0.0006) : 0);
        else if (part.r) v = (part.r(S) + 0.14) * 0.001;
      }
      if (!(v <= M.diodeMax)) out.kind = 'ol'; else out.value = v;
      out.tone = v < 0.1;
      if (S.part === 'led' && part && pol > 0) out.led = 1;
      if (!part) out.hint = 'Open probes read OL. Touch red to the anode and black to the cathode.';
      else if (jt && jt.note) out.hint = jt.note;
      else if (part.vf) out.hint = pol > 0 ? 'Forward biased. The meter pushes about 1 mA through the LED, enough for a faint glow, and shows its forward drop.' : 'Reverse biased: no current flows, so OL. That is what a healthy diode does. Swap the probes to see it conduct.';
      else if (part.c) out.hint = 'Not a junction. The capacitor just charges up to the test voltage.';
      else if (S.part === 'res') out.hint = 'Not a junction. Pushing 1 mA through 4.7 kΩ would take 4.7 V, more than this test supplies.';
      else out.hint = out.kind === 'ol' ? 'No path in either direction.' : 'A plain conductor: almost no drop, and the same both ways round.';
      break;
    }
    case 'cap': {
      if (live && !open) { out.kind = 'ol'; out.warn = true; out.hint = 'Capacitance is measured with the part out of circuit and discharged, never on a live source.'; break; }
      if (part && part.c && !open) { out.value = part.c * (1 + jit(0.0015)); out.hint = 'Rated 470 µF ±20%. The meter charges it with a known current and times the rise, so big values take a second.'; }
      else if (part && part.r && part.r(S) < 1e7 && !open) { out.kind = 'ol'; out.hint = `Not a capacitor: ${the} conducts, so it never charges.`; }
      else if (part && part.cgs && !open && probed(S, part).includes('G')) { out.value = part.cgs * (1 + jit(0.02)); out.hint = 'The insulated gate is a small capacitor, about 20 pF on this part: too little for this meter to show, so it reads zero.'; }
      else { out.value = Math.abs(0.02e-9 + jit(0.3e-9)); out.hint = part ? `Only stray capacitance on ${the}.` : 'Open probes show only stray capacitance, about zero.'; }
      break;
    }
    case 'temp': case 'tempf': {
      if (live && !open) { out.kind = 'ol'; out.warn = true; out.hint = 'The thermocouple input is for microvolts. Keep it away from live sources.'; break; }
      let c = null;
      if (part && !open) {
        if (part.tc) c = AMBIENT + pol * (part.tc(t) - AMBIENT) + jit(0.04);
        else if (part.r && part.r(S) < 1e4) c = AMBIENT + jit(0.04);
      }
      if (c == null) { out.kind = 'txt'; out.txt = 'OPEn'; out.hint = 'No thermocouple connected. Probe the type K thermocouple on the bench.'; }
      else {
        out.value = mode === 'tempf' ? c * 9 / 5 + 32 : c;
        out.hint = part.tc ? (pol > 0 ? 'Type K thermocouple in the coffee. Watch it fall toward room temperature as the cup cools.' : 'The thermocouple is connected backward, so heat reads as cold. Swap the probes.') : 'With no thermocouple voltage on the input, the meter shows its own temperature.';
      }
      break;
    }
    default: { /* current: ma, a and their AC twins */
      const ac = mode.endsWith('ac');
      const noise = jit(mode.startsWith('ma') ? 0.000004 : 0.0004), dialName = need === 'a' ? 'A' : 'mA';
      if (S.jack !== need) {
        out.value = ac ? Math.abs(noise) : noise;
        out.hint = S.jack === 'v' ? `The red lead is still in VΩ, so no current can pass through the meter. Move it to the ${JN[need]} jack.` : `The red lead is in the ${JN[S.jack]} jack but the dial is on ${dialName}. Match the jack to the dial.`;
        break;
      }
      if (part && part.loop && !open) {
        const i = part.loop.i + jit(0.00015);
        out.value = ac ? Math.abs(noise) : pol * i;
        out.hint = ac ? 'This loop is DC, so the AC range reads zero. Press FUNC to switch back.' : 'The meter is now part of the loop. Current flows through it and the lamp lights.' + (S.swap ? ' It enters by the black lead, so the sign is negative.' : ' 12.3 V into a 3.5 W lamp draws about 0.29 A.');
      } else if (live && !open) {
        out.kind = 'ol'; out.warn = true;
        out.hint = 'Stop. In a current jack the meter is nearly a dead short, and across a battery or outlet that blows the fuse or worse. Current is always measured in series.';
      } else {
        out.value = ac ? Math.abs(noise) : noise;
        out.hint = 'Current is measured in series: break the circuit and put the meter in the gap. Try the lamp circuit.';
      }
    }
  }
  return out;
}

function autoRange(mode, value, M) {
  const rs = M.ranges[mode];
  for (let i = 0; i < rs.length; i++) if (Math.round(Math.abs(value) * rs[i].scale * Math.pow(10, rs[i].dec)) <= rs[i].counts) return i;
  return -1;
}

/* Turn a value into display digits on a range. manual < 0 means autorange. */
function format(mode, value, manual, M) {
  const rs = M.ranges[mode], n = M.digits;
  let idx = manual >= 0 ? Math.min(manual, rs.length - 1) : autoRange(mode, value, M);
  const over = idx < 0; if (over) idx = rs.length - 1;
  const r = rs[idx], counts = Math.round(Math.abs(value) * r.scale * Math.pow(10, r.dec));
  const base = { prefix: r.prefix, unit: UNIT[mode], rangeIdx: idx, dp: r.dec ? n - 1 - r.dec : -1 };
  if (over || counts > r.counts || !isFinite(value)) return Object.assign(base, { over: true, digits: n === 5 ? '  OL ' : ' OL ', dp: -1, neg: false, frac: 1 });
  return Object.assign(base, { over: false, digits: String(counts).padStart(r.dec + 1, '0').padStart(n, ' '), neg: value < 0 && counts > 0, frac: counts / r.counts });
}

/* full scale of a range in base units, for labeling */
function rangeLabel(mode, idx, M) {
  const r = M.ranges[mode][idx], fs = r.counts / Math.pow(10, r.dec);
  return `${fs >= 1000 ? Math.round(fs) : fs} ${r.prefix}${UNIT[mode]}`;
}

/* ---------- the analog meter ----------
   Returns the needle deflection as a fraction of full scale (0 = left rest, 1 = full scale).
   ctx adds `since`: seconds since the probes last made contact or the range last changed. */
const OHM_MID = 20, OHM_BATT = 3.0;
function ohmText(r) {
  if (!isFinite(r)) return ['∞', 'Ω'];
  const f = (v, u) => [v >= 100 ? String(Math.round(v / 10) * 10) : v >= 10 ? String(Math.round(v)) : v.toFixed(1), u];
  return r >= 1e6 ? f(r / 1e6, 'MΩ') : r >= 1000 ? f(r / 1000, 'kΩ') : f(r, 'Ω');
}
function measureAnalog(S, ctx, M) {
  const pos = M.dial[S.dial], out = { mode: pos.id, fn: pos.fn, kind: 'analog', defl: 0, vib: 0, read: ['0', ''], hint: '', tone: false, hazard: false, lamp: 0, led: 0, warn: false };
  const part = ctx.contact && S.part ? PARTS[S.part] : null, pol = S.swap ? -1 : 1, t = ctx.t, the = part ? part.the : '';
  const live = !!(part && (part.vdc || part.vac || part.loop));
  if (pos.fn === 'off') { out.kind = 'off'; out.read = ['', '']; out.hint = 'The meter is off and the needle rests at the left. Turn the switch to a range: on an analog meter each position is one function at one range.'; return out; }
  const linear = (val, unit, scaleUnit) => {            /* volts and amps: needle position is proportional */
    out.defl = val / pos.fs;
    const shown = val * (scaleUnit || 1), fsShown = pos.fs * (scaleUnit || 1);
    out.read = [shown.toFixed(fsShown <= 2.5 ? 2 : fsShown <= 50 ? 1 : 0), unit];
  };
  if (pos.fn === 'dcv') {
    let v = 0;
    if (part) { if (part.loop) v = pol * part.loop.v; else if (part.vdc) v = pol * part.vdc(t); else if (part.tc) v = pol * 41e-6 * (part.tc(t) - AMBIENT); else if (part.vac) out.vib = 1; }
    linear(v, 'V'); out.hazard = Math.abs(v) > 30 || !!(part && part.vac);
    if (!part) out.hint = 'The probes are parked, so the needle rests at zero. Pick a part on the bench.';
    else if (part.vac) out.hint = 'A DC range on AC line voltage: the needle only shivers at zero, because the movement cannot follow 60 Hz. Use an ACV range of 250 or more.';
    else if (part.loop) out.hint = 'Across the break in the loop the meter reads the full 12 V supply and the lamp stays dark. Turn to DC mA 500 to put the meter in series instead.';
    else if (part.tc) out.hint = 'A thermocouple makes a millivolt or two, far too little to move the needle on a volts range.';
    else if (part.vdc) out.hint = `DC volts across ${the}. Read the black arc numbered 0 to ${pos.arc}` + (pos.fs !== +pos.arc ? `, scaled to the ${pos.fs} V range.` : '.');
    else out.hint = `No voltage: ${the} has no source of its own.`;
  } else if (pos.fn === 'acv') {
    let v = 0, dc = 0;
    if (part) { if (part.vac) v = part.vac(t); else { dc = part.loop ? part.loop.v : part.vdc ? part.vdc(t) : 0; v = pol > 0 ? dc * 2.22 : 0; } }
    linear(v, 'V'); out.hazard = v > 30 && !!(part && part.vac);
    if (!part) out.hint = 'The probes are parked. Pick a part on the bench.';
    else if (part.vac) out.hint = 'AC line voltage on the red arc. Nominal is 120 V. Always start on the highest range and work down.';
    else if (dc) out.hint = pol > 0 ? 'This is a DC source on an AC range. The meter’s rectifier passes it and the scale, drawn for sine waves, shows about 2.2 times too much. Use a DCV range.' : 'A DC source on an AC range, this way around: the rectifier blocks it and the needle stays at zero. Use a DCV range.';
    else out.hint = `No AC voltage on ${the}.`;
  } else if (pos.fn === 'dcma') {
    if (part && part.loop) {
      out.lamp = 1; linear(pol * part.loop.i, 'mA', 1000);
      out.hint = 'The meter is in series with the lamp, so the loop current runs through its movement and the lamp lights: about 0.29 A.';
    } else if (live) {
      out.warn = true; out.defl = 1.4; out.read = ['OVER', ''];
      out.hint = 'Stop. On a current range the meter is nearly a dead short. Across a battery or outlet that slams the needle and blows the fuse. Current is always measured in series.';
    } else { linear(0, 'mA', 1000); out.hint = 'Current is measured in series: break the circuit and put the meter in the gap. Try the lamp circuit on the 500 mA range.'; }
  } else {   /* ohms: the meter's own 3 V battery drives the part; zero ohms is full deflection */
    const mid = OHM_MID * pos.mult;
    if (live) { out.warn = true; out.defl = pol > 0 ? -0.2 : 1.4; out.read = ['—', '']; out.hint = 'Never use the Ω ranges on a live source. The outside voltage drives the movement directly and can burn out the range resistors.'; return out; }
    let r = Infinity, jn = null;
    if (part && part.r) r = part.r(S) + 0.14;
    else if (part && S.part === 'led') {
      /* on this meter's Ω ranges the black lead is the positive one */
      if (pol < 0) { const vf = pos.mult === 1 ? 2.0 : pos.mult === 10 ? 1.86 : 1.72, d = (OHM_BATT - vf) / OHM_BATT; r = mid * (1 - d) / d; out.led = pos.mult === 1 ? 1.6 : pos.mult === 10 ? 0.9 : 0.2; }
    } else if (isJunction(part)) {
      /* a silicon junction: its drop grows a little with the test current, which is largest on ×1 */
      jn = junctionTest(S, part, 'black', S.part);
      if (isFinite(jn.drop)) { const vf = jn.drop + (pos.mult === 1 ? 0.09 : pos.mult === 10 ? 0.03 : -0.05), d = (OHM_BATT - vf) / OHM_BATT; r = mid * (1 - d) / d; }
    } else if (part && part.c) { const d = Math.exp(-(ctx.since || 0) / (mid * part.c)); r = d > 0.004 ? mid * (1 - d) / d : Infinity; }
    out.defl = isFinite(r) ? mid / (r + mid) : 0;
    out.read = ohmText(r);
    if (!part) out.hint = 'Open probes: the needle rests at ∞ on the left. The Ω arc runs backward, with zero at the right.';
    else if (jn) out.hint = (isFinite(jn.drop) ? 'The needle swings up: this junction conducts. The number on the Ω arc means little for a junction. ' : 'No deflection. ') + jn.note + ' On this meter’s Ω ranges the black lead is the positive one.';
    else if (part.vf) out.hint = pol < 0 ? 'The LED conducts. On this meter’s Ω ranges the black lead is the positive one, and the ×1 range supplies enough current to light an LED properly.' : 'No deflection. On this meter’s Ω ranges the black lead is positive, so the LED is reverse biased this way around. Swap the probes.';
    else if (part.c) out.hint = 'The needle kicks toward zero while the capacitor charges from the meter’s battery, then sinks back to ∞. Slow on ×1k, instant on ×1: the classic quick capacitor check.';
    else if (S.part === 'sw') out.hint = S.sw ? 'Closed contacts: full deflection, zero ohms. Click the switch again to open them.' : 'Open contacts: the needle stays at ∞. Click the switch again to close them.';
    else if (S.part === 'res') out.hint = pos.mult === 1000 ? '4.7 on the Ω arc times the ×1k range is 4.7 kΩ. Readings near mid scale are the most accurate.' : 'The needle is crowded up at the ∞ end, where the scale is too cramped to read. Switch to ×1k.';
    else if (part.tc) out.hint = pos.mult === 1 ? 'A few ohms of thermocouple wire: an unbroken junction.' : 'Nearly full deflection. Drop to the ×1 range to read a few ohms.';
  }
  if (out.defl > 1.03 && !out.warn) { out.read = ['OVER', '']; out.hint = 'Over range: the needle is pinned against the right stop. Switch up to a higher range before it bends.'; }
  else if (out.defl < -0.004 && !out.warn) { out.read = ['< 0', '']; out.hint = 'The needle is pushing against the left stop: the probes are reversed. Swap them.'; }
  return out;
}

if (typeof module !== 'undefined') module.exports = { SPEC, PARTS, PART_ORDER, measure, measureAnalog, format, autoRange, modeOf, rangeLabel, junctionTest, probed };

/* ---- meters.js ---- */
/* ============================================================
   The two meters: shared canvas art (LCD, function symbols),
   then each meter's layout and printed faceplate.
   All dimensions are centimeters, origin at the meter's center.
   ============================================================ */
const DEG = Math.PI / 180;
const BONE = '#e7e3d8', LEGEND = '#e9e5da', INK = '#1f2428', SIGNAL = '#f0602f';
let FONT = '"Barlow Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- LCD ---------- */
const SEG = {
  '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
  '-': 'g', ' ': '', 'O': 'abcdef', 'L': 'def', 'E': 'adefg', 'A': 'abcefg', 'd': 'bcdeg', 'P': 'abefg', 'n': 'ceg',
};
const LCD_THEME = {
  grey: { bg: ['#b5beac', '#a2ac99'], lit: ['#e2f7f0', '#c2ebe0'], on: '#19201c', onLit: '#0e1917', ghost: 'rgba(25,32,28,.06)', ghostLit: 'rgba(14,25,23,.045)', hold: '#aab4a2', holdLit: '#cfeee5' },
};
function drawLCD(cv, M, opt) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, TH = LCD_THEME[(opt && opt.theme) || 'grey'], ND = (opt && opt.digits) || 4;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H);
  { const b = M.light && M.on ? TH.lit : TH.bg; g.addColorStop(0, b[0]); g.addColorStop(1, b[1]); }
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  /* soft shadow the bezel casts on the glass */
  const sh = c.createLinearGradient(0, 0, 0, 26); sh.addColorStop(0, 'rgba(0,0,0,.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sh; c.fillRect(0, 0, W, 26);
  const sl = c.createLinearGradient(0, 0, 18, 0); sl.addColorStop(0, 'rgba(0,0,0,.14)'); sl.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sl; c.fillRect(0, 0, 18, H);
  if (!M.on) return;

  const ON = M.light ? TH.onLit : TH.on, GHOST = M.light ? TH.ghostLit : TH.ghost;
  const pick = on => (on ? ON : GHOST);
  const text = (s, x, y, size, on, align = 'left', maxW) => { c.font = `600 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = pick(on); c.fillText(s, x, y, maxW); };

  /* top row of annunciators, laid out from measured widths so any fallback font still fits */
  {
    const words = [['AUTO', M.auto], ['MANUAL', M.manual], ['HOLD', M.hold], ['MAX', M.mm === 'MAX'], ['MIN', M.mm === 'MIN'], ['AVG', M.mm === 'AVG']], gaps = [14, 20, 20, 13, 13, 0];
    let size = 30; c.font = `600 ${size}px ${FONT}`;
    const total = words.reduce((a, w, i) => a + c.measureText(w[0]).width + gaps[i] + (i === 2 ? 20 : 0), 0);
    if (total > 468) size *= 468 / total;
    c.font = `600 ${size}px ${FONT}`; c.textBaseline = 'alphabetic';
    let x = 28;
    words.forEach((w, i) => {
      const tw = c.measureText(w[0]).width;
      if (i === 2) {
        c.fillStyle = pick(w[1]); c.beginPath(); c.roundRect(x, 22, tw + 20, 34, 5); c.fill();
        if (w[1]) { c.fillStyle = M.light ? TH.holdLit : TH.hold; c.textAlign = 'left'; c.fillText(w[0], x + 10, 39 + size * 0.34); }
        x += tw + 20 + gaps[i];
      } else { c.fillStyle = pick(w[1]); c.textAlign = 'left'; c.fillText(w[0], x, 39 + size * 0.36); x += tw + gaps[i]; }
    });
  }
  /* hazardous-voltage bolt */
  c.fillStyle = pick(M.hazard); c.beginPath(); c.moveTo(548, 18); c.lineTo(530, 42); c.lineTo(542, 42); c.lineTo(534, 62); c.lineTo(558, 34); c.lineTo(545, 34); c.closePath(); c.fill();
  /* battery */
  c.strokeStyle = pick(true); c.lineWidth = 3; c.strokeRect(578, 26, 36, 22); c.fillStyle = pick(true); c.fillRect(614, 32, 5, 10); c.fillRect(583, 31, 7, 12); c.fillRect(593, 31, 7, 12); c.fillRect(603, 31, 7, 12);

  /* left column: coupling, beeper, diode */
  text('DC', 28, 116, 38, M.coupling === 'DC'); text('AC', 28, 158, 38, M.coupling === 'AC');
  c.strokeStyle = pick(M.cont); c.fillStyle = pick(M.cont); c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.arc(36, 204, 5, 0, 7); c.fill();
  for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(36, 204, 6 + k * 9, -0.75, 0.75); c.stroke(); }
  c.strokeStyle = pick(M.diode); c.fillStyle = pick(M.diode); c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(26, 258); c.lineTo(84, 258); c.stroke();
  c.beginPath(); c.moveTo(42, 242); c.lineTo(42, 274); c.lineTo(66, 258); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(67, 242); c.lineTo(67, 274); c.stroke();

  /* seven-segment digits, slightly italic */
  const five = ND === 5, DX = five ? 128 : 140, DY = 86, DW = five ? 66 : 82, DH = 170, GAP = five ? 15 : 22, T = five ? 14 : 17, SK = -0.075;
  c.save(); c.transform(1, 0, SK, 1, -SK * (DY + DH), 0);
  const hex = (x1, y1, x2, y2, on) => {
    const h = T / 2; c.fillStyle = pick(on); c.beginPath();
    if (y1 === y2) { c.moveTo(x1, y1); c.lineTo(x1 + h, y1 - h); c.lineTo(x2 - h, y1 - h); c.lineTo(x2, y1); c.lineTo(x2 - h, y1 + h); c.lineTo(x1 + h, y1 + h); }
    else { c.moveTo(x1, y1); c.lineTo(x1 + h, y1 + h); c.lineTo(x1 + h, y2 - h); c.lineTo(x1, y2); c.lineTo(x1 - h, y2 - h); c.lineTo(x1 - h, y1 + h); }
    c.closePath(); c.fill();
  };
  const digit = (ch, x) => {
    const s = SEG[ch] || '', l = x + T / 2, r = x + DW - T / 2, t = DY + T / 2, m = DY + DH / 2, b = DY + DH - T / 2, e = 2.5;
    hex(l + e, t, r - e, t, s.includes('a')); hex(l + e, m, r - e, m, s.includes('g')); hex(l + e, b, r - e, b, s.includes('d'));
    hex(l, t + e, l, m - e, s.includes('f')); hex(r, t + e, r, m - e, s.includes('b'));
    hex(l, m + e, l, b - e, s.includes('e')); hex(r, m + e, r, b - e, s.includes('c'));
  };
  const D = (M.digits || '').padStart(ND, ' ');
  for (let i = 0; i < ND; i++) {
    const x = DX + i * (DW + GAP); digit(D[i], x);
    if (i < ND - 1) { c.fillStyle = pick(M.dp === i); c.beginPath(); c.roundRect(x + DW + GAP / 2 - 8, DY + DH - 17, 16, 17, 4); c.fill(); }
  }
  c.fillStyle = pick(M.neg); c.beginPath(); c.roundRect(DX - 44, DY + DH / 2 - 7, five ? 30 : 34, 14, 4); c.fill();
  c.restore();

  /* unit, right aligned */
  text((M.prefix || '') + (M.unit || ''), 622, 256, 62, true, 'right', 88);

  /* bar graph */
  const BX = 44, BW = 552, BY = 312, N = 60, step = BW / N, lit = M.barOver ? N + 1 : Math.round((M.bar || 0) * N);
  for (let i = 0; i <= N; i++) {
    const x = BX + i * step;
    c.fillStyle = pick(true); c.fillRect(x - 1, BY + 26, 2, i % 10 === 0 ? 14 : i % 5 === 0 ? 10 : 6);
    if (i < N) { c.fillStyle = pick(i < lit); c.fillRect(x + 1.5, BY, step - 3.5, 22); }
  }
  c.font = `600 21px ${FONT}`; c.textAlign = 'center'; c.fillStyle = pick(true);
  for (let i = 0; i <= 6; i++) c.fillText(String(i * 10), BX + i * 10 * step, BY + 64);
  c.fillStyle = pick(M.barOver); c.beginPath(); c.moveTo(604, BY); c.lineTo(622, BY + 11); c.lineTo(604, BY + 22); c.closePath(); c.fill();
}

/* ---------- function symbols, shared by the faceplate ---------- */
function drawSymbol(c, id, x, y, s, col) {
  /* s = cap height in px; drawn centered on (x, y) */
  c.save(); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  c.font = `700 ${s * 1.42}px ${FONT}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  const by = y + s / 2, lw = Math.max(2, s * 0.13);
  const dcW = s * 0.72, acW = s * 0.72, gap = s * 0.16;
  const withMark = (txt, mark) => {
    const tw = c.measureText(txt).width, mw = mark === 'dc' ? dcW : acW, x0 = x - (tw + gap + mw) / 2;
    c.fillText(txt, x0, by);
    const mx = x0 + tw + gap; c.lineWidth = lw;
    if (mark === 'dc') {
      c.beginPath(); c.moveTo(mx, y - s * 0.12); c.lineTo(mx + dcW, y - s * 0.12); c.stroke();
      c.setLineDash([dcW * 0.2, dcW * 0.2]); c.beginPath(); c.moveTo(mx, y + s * 0.2); c.lineTo(mx + dcW, y + s * 0.2); c.stroke(); c.setLineDash([]);
    } else {
      c.beginPath(); c.moveTo(mx, y + s * 0.04);
      c.bezierCurveTo(mx + acW * 0.25, y - s * 0.42, mx + acW * 0.25, y - s * 0.42, mx + acW * 0.5, y + s * 0.04);
      c.bezierCurveTo(mx + acW * 0.75, y + s * 0.5, mx + acW * 0.75, y + s * 0.5, mx + acW, y + s * 0.04); c.stroke();
    }
  };
  const centred = txt => { c.textAlign = 'center'; c.fillText(txt, x, by); };
  switch (id) {
    case 'off': centred('OFF'); break;
    case 'vac': withMark('V', 'ac'); break;
    case 'vdc': withMark('V', 'dc'); break;
    case 'mv': withMark('mV', 'dc'); break;
    case 'ma': withMark('mA', 'dc'); break;
    case 'a': withMark('A', 'dc'); break;
    case 'ohm': centred('Ω'); break;
    case 'temp': centred('°C'); break;
    case 'ac': { c.lineWidth = lw; const w = s * 1.0, mx = x - w / 2; c.beginPath(); c.moveTo(mx, y); c.bezierCurveTo(mx + w * 0.25, y - s * 0.6, mx + w * 0.25, y - s * 0.6, mx + w * 0.5, y); c.bezierCurveTo(mx + w * 0.75, y + s * 0.6, mx + w * 0.75, y + s * 0.6, mx + w, y); c.stroke(); break; }
    case 'cont': {
      c.lineWidth = lw; const x0 = x - s * 0.55;
      c.beginPath(); c.arc(x0, y, s * 0.13, 0, 7); c.fill();
      for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(x0, y, s * (0.1 + k * 0.3), -0.8, 0.8); c.stroke(); }
      break;
    }
    case 'diode': {
      c.lineWidth = lw; const w = s * 1.5, h = s * 0.42;
      c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke();
      c.beginPath(); c.moveTo(x - h * 0.9, y - h); c.lineTo(x - h * 0.9, y + h); c.lineTo(x + h * 0.75, y); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x + h * 0.82, y - h); c.lineTo(x + h * 0.82, y + h); c.stroke();
      break;
    }
    case 'cap': {
      c.lineWidth = lw; const w = s * 1.4, h = s * 0.48, g2 = s * 0.14;
      c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - g2, y); c.moveTo(x + g2, y); c.lineTo(x + w / 2, y);
      c.moveTo(x - g2, y - h); c.lineTo(x - g2, y + h); c.moveTo(x + g2, y - h); c.lineTo(x + g2, y + h); c.stroke();
      break;
    }
  }
  c.restore();
}


/* ---------- printing helpers ---------- */
function faceTools(cv, f) {
  const c = cv.getContext('2d'), k = cv.width / f.w, X = x => (x + f.w / 2) * k, Y = y => (f.h / 2 - y) * k;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const label = (s, x, y, cm, col, weight = 600, align = 'center', ls = 0) => {
    c.font = `${weight} ${cm * k * 1.42}px ${FONT}`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic';
    try { c.letterSpacing = (ls * cm * k) + 'px'; } catch (e) { /* older browsers */ }
    c.fillText(s, X(x), Y(y) + cm * k / 2);
    try { c.letterSpacing = '0px'; } catch (e) { /* ignore */ }
  };
  const width = (s, cm, weight = 600) => { c.font = `${weight} ${cm * k * 1.42}px ${FONT}`; return c.measureText(s).width / k; };
  return { c, k, X, Y, label, width };
}
const polar = (d, r, a) => [d.x + r * Math.sin(a * DEG), d.y + r * Math.cos(a * DEG)];
const jackX = (M, id) => M.jacks.find(j => j.id === id).x;
/* which dial position a point on the face is nearest to, by angle */
function nearestPos(M, fx, fy) {
  const d = M.dialGeo, a = Math.atan2(fx - d.x, fy - d.y) / DEG; let best = 0, bd = 1e9;
  M.dial.forEach((p, i) => { const df = Math.abs((((a - M.angle(i)) % 360) + 540) % 360 - 180); if (df < bd) { bd = df; best = i; } });
  return best;
}
/* dial scale of a digital meter: ring, ticks, function symbols, orange alternates */
function printDial(T, M, col) {
  const { c, k, X, Y, label } = T, d = M.dialGeo;
  c.strokeStyle = col; c.lineWidth = 0.028 * k; c.beginPath(); c.arc(X(d.x), Y(d.y), d.scaleR * k, 0, 7); c.stroke();
  M.dial.forEach((p, i) => {
    const a = M.angle(i), p0 = polar(d, d.scaleR, a), p1 = polar(d, d.scaleR + 0.26, a), l = polar(d, d.labelR, a);
    c.strokeStyle = i === 0 ? SIGNAL : col; c.lineWidth = (i === 0 ? 0.1 : 0.06) * k; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(X(p0[0]), Y(p0[1])); c.lineTo(X(p1[0]), Y(p1[1])); c.stroke();
    drawSymbol(c, p.id, X(l[0]), Y(l[1]), d.sym * k, col);
    if (p.alt) {
      const ay = l[1] - 0.5;
      if (p.alt === 'hz') label('Hz', l[0], ay, 0.24, SIGNAL, 700); else if (p.alt === 'tempf') label('°F', l[0], ay, 0.24, SIGNAL, 700);
      else drawSymbol(c, 'ac', X(l[0]), Y(ay), 0.26 * k, SIGNAL);
    }
  });
}
function printJackBand(T, M, top, h, fill, names, notes) {
  const { c, k, X, Y, label } = T, w = M.face.w - 0.64;
  c.fillStyle = fill; c.beginPath(); c.roundRect(X(-w / 2), Y(top), w * k, h * k, 0.42 * k); c.fill();
  M.jacks.forEach((j, i) => label(names[i], j.x, top + 0.32, 0.24, LEGEND, 700));
  notes.forEach(n => label(n[0], n[1], top - h + 0.26, 0.125, BONE, 600, 'center', 0.06));
}
const KEY_KINDS = ['func', 'range', 'minmax', 'hold', 'light'], KEY_NAMES = ['FUNC', 'RANGE', 'MIN MAX', 'HOLD', 'LIGHT'];

/* ============ W-60: the handheld, 6000 counts ============ */
const W60 = Object.assign({}, SPEC.w60, {
  brand: 'WAXWING', model: 'W-60', blurb: 'Handheld', detail: '6000 count',
  boot: { w: 9.4, h: 19.0, r: 1.7, col: ['#1e9a93', '#17857f', '#11706b'], rib: '#116d68', lip: 'rgba(255,255,255,.2)' },
  face: { w: 8.2, h: 17.8, r: 1.09 },
  screen: { x: 0, y: 5.95, w: 5.9, h: 3.69, bw: 6.9, bh: 4.5, br: 0.5 },
  lcd: { digits: 4, theme: 'grey' },
  keys: [-3.0, -1.5, 0, 1.5, 3.0].map((x, i) => ({ kind: KEY_KINDS[i], x, y: 2.6, w: 1.22, h: 0.74, r: 0.37, col: i === 0 ? ['#ff8155', '#e9532a'] : i === 4 ? ['#e6e2d7', '#c2beb3'] : ['#8f98a2', '#6f7882'] })),
  dialGeo: { x: 0, y: -1.9, knobR: 2.0, wellR: 2.3, scaleR: 2.36, labelR: 3.16, sym: 0.36, hit: [2.3, 4.25], knob: 'bar' },
  angle: i => -150 + 30 * i,
  jackY: -7.45,
  jacks: [{ id: 'a', x: -2.85, col: '#e08a2c' }, { id: 'ma', x: -0.95, col: '#e08a2c' }, { id: 'com', x: 0.95, col: '#0f1113' }, { id: 'v', x: 2.85, col: '#cc2f2a' }],
  drawFace(cv) {
    const T = faceTools(cv, this.face), { c, k, X, Y, label, width } = T;
    c.fillStyle = '#262b31'; c.fillRect(0, 0, cv.width, cv.height);
    const g = c.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, 'rgba(255,255,255,.045)'); g.addColorStop(1, 'rgba(0,0,0,.10)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    label('WAXWING', -3.42, 8.5, 0.3, LEGEND, 700, 'left', 0.42);
    label('W-60', 3.42, 8.5, 0.3, LEGEND, 700, 'right', 0.1);
    label('TRUE RMS', 3.42 - width('W-60', 0.3, 700) - 0.42, 8.5, 0.19, SIGNAL, 600, 'right', 0.18);
    this.keys.forEach((key, i) => label(KEY_NAMES[i], key.x, 3.31, 0.2, i === 0 ? SIGNAL : LEGEND, 600, 'center', 0.12));
    printDial(T, this, LEGEND);
    printJackBand(T, this, -6.62, 1.98, '#3a424b', ['10 A', 'mA', 'COM', 'V Ω'], [['10 A MAX FUSED', -2.85], ['400 mA FUSED', -0.95], ['CAT III 600 V', 1.9]]);
  },
  /* the labeled diagram: every key, dial function and jack, where it is and what it does */
  guide() {
    const d = this.dialGeo, K = this.keys, jy = this.jackY + 0.5;
    const fn = (i, name, short, text) => ({ id: this.dial[i].id, name, short, at: polar(d, d.scaleR + 0.13, this.angle(i)), side: this.angle(i) < 0 ? 'L' : 'R', text });
    const key = (i, side, text) => ({ id: K[i].kind, name: KEY_NAMES[i] + ' key', short: KEY_NAMES[i], at: [K[i].x, K[i].y], side, text });
    return [
      { id: 'display', name: 'Display', short: 'Display', at: [-2.5, 6.9], side: 'L', text: 'Shows the reading as up to 6000 counts with its unit, AC or DC, and flags such as AUTO, HOLD and MAX. The bar graph underneath reacts faster than the digits.' },
      key(0, 'L', 'Switches the dial position to its orange alternate function: Hz on V~, AC on mV, mA and A, and °F on °C.'),
      key(1, 'L', 'Takes the meter out of auto-ranging and steps through the fixed ranges, one press at a time. Keep pressing to come back around to AUTO.'),
      key(2, 'R', 'Starts recording. Each press then shows the highest, lowest or average reading since recording began.'),
      key(3, 'R', 'Freezes the reading on the display, so you can take the probes away and still read it.'),
      key(4, 'R', 'Turns the display backlight on and off.'),
      { id: 'dial', name: 'Function dial', short: 'Dial', at: [d.x + 1.05, d.y - 0.75], side: 'R', text: 'Selects what the meter measures. Set it before you connect the probes, and never turn it while they are on a live circuit.' },
      fn(0, 'OFF', 'OFF', 'Switches the meter off to save its battery.'),
      fn(1, 'AC volts', 'AC volts', 'Alternating voltage up to 1000 V, such as line voltage. The reading is true RMS. FUNC shows the frequency in Hz instead.'),
      fn(2, 'DC volts', 'DC volts', 'Steady voltage up to 1000 V, such as batteries and power supplies. A minus sign means the probes are reversed.'),
      fn(3, 'Millivolts', 'Millivolts', 'Small DC voltages up to 600 mV, in steps of 0.1 mV. FUNC switches to AC millivolts.'),
      fn(4, 'Resistance', 'Resistance', 'Ohms, from 0.1 Ω to 50 MΩ. The circuit must be unpowered. OL means more resistance than the meter can measure.'),
      Object.assign(fn(5, 'Continuity', 'Continuity', 'A quick test for an unbroken path: the beeper sounds when the resistance between the probes is under about 25 Ω.'), { side: 'R' }),
      fn(6, 'Diode test', 'Diode test', 'Passes about 1 mA through a diode or LED and shows its forward voltage. Reversed, a healthy diode reads OL.'),
      fn(7, 'Capacitance', 'Capacitance', 'Charges a capacitor with a known current and times the rise, from 1 nF to 9999 µF. Discharge the capacitor first.'),
      fn(8, 'Temperature', 'Temperature', 'Reads a type K thermocouple in °C. FUNC switches to °F.'),
      fn(9, 'Milliamps', 'Milliamps', 'DC current up to 400 mA, with the meter in series and the red lead in the mA jack. FUNC switches to AC.'),
      fn(10, 'Amps', 'Amps', 'DC current up to 10 A, with the meter in series and the red lead in the 10 A jack. FUNC switches to AC.'),
      { id: 'ja', name: '10 A jack', short: '10 A jack', at: [jackX(this, 'a'), jy], side: 'L', text: 'Fused input for the A position. The red lead goes here only to measure current up to 10 A.' },
      { id: 'jma', name: 'mA jack', short: 'mA jack', at: [jackX(this, 'ma'), jy], side: 'L', text: 'Fused input for the mA position, good for up to 400 mA.' },
      { id: 'jcom', name: 'COM jack', short: 'COM jack', at: [jackX(this, 'com'), jy], side: 'R', text: 'Common. The black lead stays here for every measurement.' },
      { id: 'jv', name: 'VΩ jack', short: 'VΩ jack', at: [jackX(this, 'v'), jy], side: 'R', text: 'Where the red lead goes for everything except current: volts, ohms, continuity, diode test, capacitance and temperature.' },
      { id: 'boot', name: 'Rubber boot', short: 'Boot', at: [-this.boot.w / 2 + 0.22, -8.2], side: 'L', text: 'Wraps the case to take knocks and drops.' },
    ];
  },
});

/* ============ A-20: the analog meter, 20 kΩ/V ============ */
const GROUP_COL = { DCV: INK, ACV: '#c5302a', 'Ω': '#12706b', 'DC mA': '#31568f' };
const A20 = Object.assign({}, SPEC.a20, {
  brand: 'WAXWING', model: 'A-20', blurb: 'Analog', detail: '20 kΩ/V',
  boot: { w: 11.8, h: 17.8, r: 1.35, col: ['#3c4249', '#2c3138', '#1e2227'], lip: 'rgba(255,255,255,.13)' },
  face: { w: 10.6, h: 16.6, r: 0.85 },
  screen: { x: 0, y: 5.05, w: 9.4, h: 5.6, bw: 9.9, bh: 6.1, br: 0.45 },
  keys: [],
  dialGeo: { x: 0, y: -2.5, knobR: 1.55, wellR: 1.8, scaleR: 1.88, labelR: 2.74, hit: [1.8, 4.5], knob: 'pointer' },
  angle: i => i * 22.5,
  jackY: -7.3,
  jacks: [{ id: 'com', x: -3.0, col: '#0f1113' }, { id: 'v', x: 3.0, col: '#cc2f2a' }],
  needle: { x: 0, y: 2.85, sweep: 48, len: 4.3, cap: 0.78 },
  drawFace(cv) {
    const T = faceTools(cv, this.face), { c, k, X, Y, label } = T, d = this.dialGeo;
    c.fillStyle = BONE; c.fillRect(0, 0, cv.width, cv.height);
    const g = c.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(70,60,40,.10)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    /* range switch: a tick and a label per position, a colored arc and caption per function */
    c.strokeStyle = INK; c.lineWidth = 0.028 * k; c.beginPath(); c.arc(X(d.x), Y(d.y), d.scaleR * k, 0, 7); c.stroke();
    const groups = {};
    this.dial.forEach((p, i) => {
      const a = this.angle(i), col = GROUP_COL[p.group] || INK, p0 = polar(d, d.scaleR, a), p1 = polar(d, d.scaleR + 0.22, a), l = polar(d, d.labelR, a);
      c.strokeStyle = i === 0 ? SIGNAL : col; c.lineWidth = (i === 0 ? 0.1 : 0.06) * k; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(X(p0[0]), Y(p0[1])); c.lineTo(X(p1[0]), Y(p1[1])); c.stroke();
      label(p.short, l[0], l[1], i === 0 ? 0.3 : 0.27, i === 0 ? INK : col, 700);
      if (p.group) (groups[p.group] = groups[p.group] || []).push(a);
    });
    for (const name of Object.keys(groups)) {
      const a0 = groups[name][0] - 7, a1 = groups[name][groups[name].length - 1] + 7, mid = (a0 + a1) / 2, col = GROUP_COL[name], cp = polar(d, 4.08, mid);
      c.strokeStyle = col; c.lineWidth = 0.07 * k; c.lineCap = 'round'; c.beginPath(); c.arc(X(d.x), Y(d.y), 3.44 * k, (a0 - 90) * DEG, (a1 - 90) * DEG); c.stroke();
      label(name, cp[0], cp[1], 0.26, col, 700, 'center', 0.06);
    }
    /* terminals */
    label('– COM', -3.0, -6.32, 0.24, INK, 700); label('+ V·Ω·mA', 3.0, -6.32, 0.24, INK, 700);
    label('20 kΩ/V DC   ·   9 kΩ/V AC   ·   FUSED 0.5 A', 0, -8.0, 0.13, 'rgba(31,36,40,.7)', 600, 'center', 0.08);
  },
  /* the printed scale plate behind the needle; plate center is the screen center */
  drawScale(cv) {
    const sc = this.screen, nd = this.needle, c = cv.getContext('2d'), k = cv.width / sc.w, px = nd.x - sc.x, py = nd.y - sc.y;
    const X = x => (x + sc.w / 2) * k, Y = y => (sc.h / 2 - y) * k, P = (r, a) => [X(px + r * Math.sin(a * DEG)), Y(py + r * Math.cos(a * DEG))];
    const at = dd => -nd.sweep + 2 * nd.sweep * dd;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#f0ede3'; c.fillRect(0, 0, cv.width, cv.height);
    const vg = c.createRadialGradient(X(0), Y(0.4), k, X(0), Y(0.4), 6 * k); vg.addColorStop(0, 'rgba(255,255,255,.5)'); vg.addColorStop(1, 'rgba(120,105,70,.16)'); c.fillStyle = vg; c.fillRect(0, 0, cv.width, cv.height);
    const arc = (r, col, lw) => { c.strokeStyle = col; c.lineWidth = lw * k; c.lineCap = 'butt'; c.beginPath(); c.arc(X(px), Y(py), r * k, (at(0) - 90) * DEG, (at(1) - 90) * DEG); c.stroke(); };
    const tick = (r0, r1, a, col, lw) => { const p0 = P(r0, a), p1 = P(r1, a); c.strokeStyle = col; c.lineWidth = lw * k; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); };
    const num = (s, r, a, cm, col, weight = 700) => { const p = P(r, a); c.font = `${weight} ${cm * k * 1.42}px ${FONT}`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, p[0], p[1]); };
    /* anti-parallax mirror */
    const mg = c.createLinearGradient(X(-4), 0, X(4), 0); mg.addColorStop(0, '#aeb6bd'); mg.addColorStop(0.45, '#eef2f5'); mg.addColorStop(0.6, '#cfd6dc'); mg.addColorStop(1, '#a3abb3');
    c.strokeStyle = mg; c.lineWidth = 0.15 * k; c.beginPath(); c.arc(X(px), Y(py), 3.89 * k, (at(0) - 90) * DEG, (at(1) - 90) * DEG); c.stroke();
    /* ohms: backward and crowded toward infinity */
    const OHM = '#12706b', dOf = r => OHM_MID / (r + OHM_MID);
    arc(4.15, OHM, 0.03);
    for (const r of [3, 4, 6, 7, 8, 9, 15, 30, 40, 70, 150, 300, 2000]) tick(4.15, 4.02, at(dOf(r)), OHM, 0.025);
    for (const [r, s] of [[0, '0'], [1, '1'], [2, '2'], [5, '5'], [10, '10'], [20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, ''], [Infinity, '']]) {
      const a = at(r === Infinity ? 0 : dOf(r)); tick(4.15, 3.98, a, OHM, 0.04); if (s) num(s, 4.42, a, 0.185, OHM);
    }
    /* volts and milliamps DC: one arc, three sets of numerals */
    arc(3.6, INK, 0.03);
    for (let i = 0; i <= 50; i++) tick(3.6, 3.6 + (i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.15 : 0.09), at(i / 50), INK, i % 10 === 0 ? 0.04 : 0.025);
    for (let i = 0; i <= 5; i++) { const a = at(i / 5); num(String(i * 50), 3.36, a, 0.165, INK); num(String(i * 10), 3.11, a, 0.165, INK); num(String(i * 2), 2.86, a, 0.165, INK); }
    /* AC volts in red */
    arc(2.6, '#c5302a', 0.03);
    for (let i = 0; i <= 50; i++) tick(2.6, 2.6 - (i % 10 === 0 ? 0.17 : i % 5 === 0 ? 0.12 : 0.07), at(i / 50), '#c5302a', i % 10 === 0 ? 0.04 : 0.025);
    const end = (s, r, col, left) => { const p = P(r, left ? -nd.sweep - 4.5 : nd.sweep + 4.5); c.font = `700 ${0.2 * k * 1.42}px ${FONT}`; c.fillStyle = col; c.textAlign = left ? 'right' : 'left'; c.textBaseline = 'middle'; c.fillText(s, p[0], p[1]); };
    end('Ω', 4.15, OHM); end('∞', 4.2, OHM, true); end('DCV·mA', 3.6, INK); end('DC', 3.6, INK, true); end('ACV', 2.6, '#c5302a'); end('AC', 2.6, '#c5302a', true);
    c.textBaseline = 'alphabetic';
    c.font = `700 ${0.2 * k * 1.42}px ${FONT}`; c.fillStyle = INK; c.textAlign = 'center';
    try { c.letterSpacing = (0.09 * k) + 'px'; } catch (e) { /* ignore */ }
    c.fillText('WAXWING', X(-3.1), Y(-2.2)); c.fillText('A-20', X(3.1), Y(-2.2));
    try { c.letterSpacing = '0px'; } catch (e) { /* ignore */ }
    c.font = `600 ${0.13 * k * 1.42}px ${FONT}`; c.fillStyle = 'rgba(31,36,40,.7)'; c.fillText('MOVING COIL   50 µA', X(0), Y(-0.55));
  },
  guide() {
    const d = this.dialGeo, nd = this.needle, onArc = (r, a) => [nd.x + r * Math.sin(a * DEG), nd.y + r * Math.cos(a * DEG)];
    const grp = (id, group, side, name, short, text) => { const as = this.dial.map((p, i) => (p.group === group ? this.angle(i) : null)).filter(a => a !== null); return { id, name, short, at: polar(d, 3.44, (as[0] + as[as.length - 1]) / 2), side, text }; };
    return [
      { id: 'scale', name: 'Scale plate', short: 'Scales', at: onArc(3.6, -34), side: 'L', text: 'Three arcs share one needle: green Ω on top, read from right to left; black for DC volts and milliamps; red for AC volts.' },
      { id: 'mirror', name: 'Mirror band', short: 'Mirror', at: onArc(3.89, 36), side: 'R', text: 'Look straight down so the needle hides its own reflection. That removes the error you get from reading at an angle.' },
      { id: 'needle', name: 'Needle', short: 'Needle', at: A => onArc(nd.len * 0.56, -nd.sweep + 2 * nd.sweep * A.needle()), side: 'R', text: 'Swings in proportion to the current through the moving coil. Let it settle before you read it.' },
      { id: 'zero', name: 'Zero adjuster', short: 'Zero adj.', at: [nd.x, nd.y], side: 'L', text: 'A screw on the pivot. With nothing connected, turn it until the needle rests exactly on zero.' },
      { id: 'off', name: 'OFF', short: 'OFF', at: polar(d, d.scaleR + 0.11, 0), side: 'R', text: 'Disconnects the movement. Leave the switch here when the meter is not in use.' },
      grp('dcma', 'DC mA', 'L', 'DC mA ranges', 'DC mA', 'DC current with a full scale of 2.5, 25 or 500 mA. The meter goes in series with the circuit.'),
      grp('dcv', 'DCV', 'R', 'DC volts ranges', 'DCV', 'DC volts with a full scale of 2.5, 10, 50, 250 or 1000 V. Red lead to positive: reversed, the needle pushes against the left stop.'),
      { id: 'switch', name: 'Range switch', short: 'Switch', at: [d.x + 0.85, d.y - 0.7], side: 'R', text: 'Sets the function and the range together. Start on the highest range and work down until the needle sits in the upper part of the scale.' },
      grp('ohm', 'Ω', 'L', 'Ohms ranges', 'Ohms', '×1, ×10 and ×1k, powered by the meter’s own battery. Multiply the green arc reading by the range. Never use them on a live circuit.'),
      grp('acv', 'ACV', 'R', 'AC volts ranges', 'ACV', 'AC volts with a full scale of 10, 50, 250 or 1000 V, read against the red arc.'),
      { id: 'jcom', name: 'COM terminal', short: 'COM', at: [jackX(this, 'com'), this.jackY + 0.5], side: 'L', text: 'The negative terminal. The black lead goes here.' },
      { id: 'jv', name: '+ terminal', short: '+ terminal', at: [jackX(this, 'v'), this.jackY + 0.5], side: 'R', text: 'The positive terminal for volts, ohms and milliamps. The red lead goes here.' },
      { id: 'case', name: 'Case', short: 'Case', at: [-this.boot.w / 2 + 0.25, -7.9], side: 'L', text: 'Holds the delicate movement. Lay the meter flat to read it, which is how the movement is balanced.' },
    ];
  },
});

const METERS = { w60: W60, a20: A20 }, METER_ORDER = ['w60', 'a20'];

/* ---- flat.js ---- */
/* ============================================================
   The drawing: the meter flat and face-on, the bench parts as
   schematic tiles, and the leads as routed wires. Canvas 2D.
   ============================================================ */
const REF = { nine: 'BT1', aa: 'BT2', outlet: 'J3', loop: 'LP1', res: 'R1', sw: 'SW1', led: 'D1', cap: 'C1', tc: 'TC1', zener: 'D2', npn: 'Q1', fet: 'Q2' };
const POLAR = { nine: 1, aa: 1, loop: 1, led: 1, cap: 1, tc: 1 };

function makeFlat(cv, A) {
  const c = cv.getContext('2d');
  const lcdCv = mkCanvas(640, 400);
  let faces = {}, scales = {};
  const faceOf = M => faces[M.id] || (faces[M.id] = (() => { const f = mkCanvas(1024, Math.round(1024 * M.face.h / M.face.w)); M.drawFace(f); return f; })());
  const scaleOf = M => scales[M.id] || (scales[M.id] = (() => { const f = mkCanvas(1410, Math.round(1410 * M.screen.h / M.screen.w)); M.drawScale(f); return f; })());
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const SILK = 'rgba(236,236,228,.92)', SILK_DIM = 'rgba(236,236,228,.5)', TILE = '#151b23';
  /* The bench takes the site's colors (A.theme(): bg, ink, muted). A part's card stays a dark tile in every
     theme, like the scope screens, so that the lamp and the LED can glow on it. */
  const TH = () => A.theme();
  const tint = (col, a) => { c.globalAlpha = a; c.fillStyle = col; c.strokeStyle = col; };
  let lcdKey = null, L = null, CW = 0, CH = 0, dpr = 1, hover = null, hits = [], pads = {};
  let plugX = jackX(A.M(), A.S.jack), leadKey = null, leadT0 = -1e9, lastNow = 0, meterId = A.M().id;
  let guideOn = false, guideHot = null, guideHits = [];
  /* wheel zoom: the whole drawing is scaled by view.z and shifted by view.x, view.y (CSS pixels) */
  const view = { z: 1, x: 0, y: 0 };
  const clampView = () => {
    const fit = (size, off) => (view.z <= 1 ? (size - size * view.z) / 2 : cl(off, size - size * view.z - size * 0.25, size * 0.25));
    view.x = fit(CW, view.x); view.y = fit(CH, view.y);
  };
  const toWorld = (px, py) => [(px - view.x) / view.z, (py - view.y) / view.z];
  const btnT = {};

  function layout(w, h) {
    const M = A.M(), narrow = w < 640, top = 12, bottom = narrow ? 46 : 54;
    const hw = M.boot.w / 2 + 0.25, low = -(M.jackY - 3.55);                /* half width with grips; how far the plugs reach below center */
    const s = Math.max(6, Math.min((h - top - bottom - 26) / (M.boot.h / 2 + low + 0.1), (narrow ? w * 0.47 : w * 0.41) / (hw * 2)));
    const left = narrow ? 8 : cl(w * 0.04, 18, 64);
    const mx = left + hw * s, my = top + M.boot.h / 2 * s + 4, chan = mx + hw * s + (narrow ? 13 : 28);
    const bx = chan + (narrow ? 15 : 26), bw = Math.max(60, w - bx - (narrow ? 8 : 22));
    const o = { narrow, s, mx, my, chan, wireY: my + low * s, u: cl(s / 38, 0.62, 1.1) };
    /* what moves with the meter when it is dragged, and where the bench mat's grid stays */
    o.base = { mx, my }; o.hw = hw * s; o.hh = M.boot.h / 2 * s; o.low = low * s; o.pad = narrow ? 13 : 28;
    /* one card, for the part being probed (drawn only while there is one), and the probe rest under it */
    if (narrow) {
      const th = cl(h * 0.36, 92, 170);
      o.card = { x: bx, y: top + 6, w: bw, h: th }; o.gap = 44;
      o.dock = { x: bx, y: top + 6 + th + 44, w: bw, h: 34 };
    } else {
      const cw = Math.min(bw - 12, 380), th = cl(h * 0.34, 130, 230), x0 = bx + Math.max(0, (bw - cw) / 2) * 0.35;
      o.card = { x: x0, y: top + 28, w: cw, h: th }; o.gap = 44;
      o.dock = { x: x0, y: top + 28 + th + 44, w: Math.min(cw, 270), h: 38 };
    }
    return o;
  }
  /* the labeled diagram: meter in the middle, a column of labels either side, room for the note below */
  function layoutGuide(w, h) {
    const M = A.M(), narrow = w < 640, top = 14, bottom = narrow ? 138 : 150, col = narrow ? 98 : 215;
    const s = Math.max(6, Math.min((h - top - bottom) / M.boot.h, (w - 2 * col) / (M.boot.w + 0.5)));
    return { guide: true, narrow, s, mx: w / 2, my: top + M.boot.h / 2 * s, top, u: cl(s / 38, 0.62, 1.1) };
  }
  function resize() {
    const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!!A.S.guide !== guideOn) { guideOn = !!A.S.guide; CW = 0; leadKey = null; }
    if (A.M().id !== meterId) { meterId = A.M().id; plugX = jackX(A.M(), A.S.jack); lcdKey = null; CW = 0; }
    if (!w || !h || (w === CW && h === CH && d === dpr)) return false;
    CW = w; CH = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); L = guideOn ? layoutGuide(w, h) : layout(w, h); view.z = 1; view.x = view.y = 0; placeMeter(); return true;
  }
  /* The meter can be dragged about the bench by its case. off is how far it sits from its place in the
     layout, as fractions of the drawing's width and height, so it keeps its place when the window changes.
     At least part of it always stays in view. The labeled diagram keeps the meter in the middle. */
  const off = { x: 0, y: 0 };
  function placeMeter() {
    if (!L || L.guide) return;
    const mx = cl(L.base.mx + off.x * CW, L.hw * 0.35, CW - L.hw * 0.35), my = cl(L.base.my + off.y * CH, L.hh * 0.35, CH - L.hh * 0.35);
    off.x = (mx - L.base.mx) / CW; off.y = (my - L.base.my) / CH;
    L.mx = mx; L.my = my; L.wireY = my + L.low;
  }

  /* ---------- small drawing helpers ---------- */
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  const line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const text = (s, x, y, px, col, align = 'left', weight = 600, maxW) => { c.font = `${weight} ${px}px ${FONT}`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y, maxW); };
  function glowAt(x, y, r, rgb, k) {
    if (k < 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${0.85 * k})`); g.addColorStop(0.35, `rgba(${rgb},${0.32 * k})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }
  function pad(x, y, u) {
    c.fillStyle = '#b9944a'; c.beginPath(); c.arc(x, y, 6.2 * u, 0, 7); c.fill();
    c.fillStyle = '#e4cf8f'; c.beginPath(); c.arc(x, y, 3.2 * u, 0, 7); c.fill();
  }
  const battery = (x, y, u, cells) => {          /* + on the right */
    const n = cells * 2, step = 7 * u, x0 = x - (n - 1) * step / 2;
    for (let i = 0; i < n; i++) { const long = i % 2 === 1, px = x0 + i * step, hh = (long ? 13 : 7) * u; c.lineWidth = (long ? 1.8 : 3.4) * u; line(px, y - hh, px, y + hh); }
    c.lineWidth = 1.8 * u; return (n - 1) * step / 2 + 1;
  };

  /* ---------- one bench tile; returns where its two terminals are ---------- */
  function drawTile(id, r, sel, hov) {
    const S = A.S, u = cl(Math.min(r.w / 150, r.h / 120), 0.5, 1.5), cx = r.x + r.w / 2;
    rr(r.x, r.y, r.w, r.h, 9); c.fillStyle = TILE; c.fill();
    c.lineWidth = sel ? 2.2 : 1; c.strokeStyle = sel ? '#f0602f' : hov ? 'rgba(236,236,228,.75)' : 'rgba(236,236,228,.26)'; c.stroke();
    if (!id) {
      text('NOTHING PROBED', cx, r.y + r.h / 2 - 4, 13 * Math.max(u, 0.8), SILK, 'center', 600, r.w - 16);
      text('Pick a part in the list below', cx, r.y + r.h / 2 + 15, 12, SILK_DIM, 'center', 500, r.w - 16);
      return null;
    }
    const P = PARTS[id], fs = cl(12.5 * u, 10, 13.5);
    c.save(); try { c.letterSpacing = '0.8px'; } catch (e) { /* ignore */ }
    text(REF[id], r.x + 11, r.y + 9 + fs, fs, '#f0602f', 'left', 700);
    const rw = c.measureText(REF[id]).width;
    text(P.name.toUpperCase(), r.x + 11 + rw + 7, r.y + 9 + fs, fs, SILK, 'left', 600, r.w - rw - 30);
    c.restore();
    if (r.h > 96) text(P.spec, r.x + 11, r.y + 12 + fs * 2.1, fs * 0.92, SILK_DIM, 'left', 500, r.w - 22);

    if (P.pairs) return drawThree(id, P, r, u, fs);
    const d = cl(r.w * 0.2, 24, 46) * (id === 'nine' || id === 'outlet' ? 0.8 : 1), py = r.y + r.h - 13 * Math.max(u, 0.8);
    const xa = cx + d, xb = cx - d, topPad = (r.h > 96 ? 12 + fs * 2.1 : 9 + fs) + 10, yS = r.y + topPad + (py - 12 - r.y - topPad) * 0.5;
    const Lh = Math.min(20 * u, d - 7);
    c.strokeStyle = SILK; c.fillStyle = SILK; c.lineWidth = 1.8 * u; c.lineCap = 'round'; c.lineJoin = 'round';
    const legs = half => { line(xb, py, xb, yS, cx - half, yS); line(xa, py, xa, yS, cx + half, yS); };

    if (id === 'res') {
      legs(Lh); c.beginPath(); c.moveTo(cx - Lh, yS);
      for (let i = 0; i < 7; i++) c.lineTo(cx - Lh + (i + 0.5) * 2 * Lh / 7, yS + (i % 2 ? 7 : -7) * u);   /* four peaks, three valleys */
      c.lineTo(cx + Lh, yS); c.stroke();
    } else if (id === 'aa' || id === 'nine') { legs(battery(cx, yS, u, id === 'aa' ? 1 : 2)); }
    else if (id === 'outlet') {
      const rad = 13 * u; legs(rad); c.beginPath(); c.arc(cx, yS, rad, 0, 7); c.stroke();
      c.beginPath(); c.moveTo(cx - rad * 0.6, yS); c.bezierCurveTo(cx - rad * 0.3, yS - rad * 0.75, cx - rad * 0.3, yS - rad * 0.75, cx, yS); c.bezierCurveTo(cx + rad * 0.3, yS + rad * 0.75, cx + rad * 0.3, yS + rad * 0.75, cx + rad * 0.6, yS); c.stroke();
    } else if (id === 'sw') {
      const k = 13 * u, t = cl((A.lever() + 24) / 48, 0, 1), a = -0.5 * t;
      legs(k); c.beginPath(); c.arc(cx - k, yS, 2.6 * u, 0, 7); c.fill(); c.beginPath(); c.arc(cx + k, yS, 2.6 * u, 0, 7); c.fill();
      c.lineWidth = 2.2 * u; line(cx - k, yS, cx - k + Math.cos(a) * 2 * k * (1 - 0.06 * t), yS + Math.sin(a) * 2 * k);
      if (sel && r.h > 96) text('CLICK TO FLIP', cx, yS - 15 * u - 2, 10.5, SILK_DIM, 'center', 600);
    } else if (id === 'led') {
      const k = 8 * u, lit = A.glow.led;
      legs(k); glowAt(cx, yS, 34 * u, '255,60,45', lit);
      c.fillStyle = lit > 0.05 ? `rgb(255,${Math.round(120 - 50 * lit)},${Math.round(105 - 55 * lit)})` : SILK;
      c.beginPath(); c.moveTo(cx + k, yS - 9 * u); c.lineTo(cx + k, yS + 9 * u); c.lineTo(cx - k, yS); c.closePath(); c.fill();
      c.lineWidth = 2 * u; line(cx - k, yS - 9 * u, cx - k, yS + 9 * u);
      c.lineWidth = 1.3 * u; for (const o of [0, 7 * u]) { const ax = cx - 3 * u + o, ay = yS - 13 * u; line(ax, ay, ax - 6 * u, ay - 6 * u); line(ax - 6 * u, ay - 6 * u, ax - 2.6 * u, ay - 5.4 * u); line(ax - 6 * u, ay - 6 * u, ax - 5.4 * u, ay - 2.6 * u); }
    } else if (id === 'zener') {
      /* anode on the right (the red probe's pad), the Z-shaped bar is the cathode */
      const k = 8 * u; legs(k);
      c.beginPath(); c.moveTo(cx + k, yS - 9 * u); c.lineTo(cx + k, yS + 9 * u); c.lineTo(cx - k, yS); c.closePath(); c.fill();
      c.lineWidth = 2 * u; line(cx - k + 4 * u, yS - 12.5 * u, cx - k, yS - 9 * u, cx - k, yS + 9 * u, cx - k - 4 * u, yS + 12.5 * u);
    } else if (id === 'cap') {
      const k = 4 * u, hh = 11 * u; legs(k);
      c.lineWidth = 2.2 * u; line(cx + k, yS - hh, cx + k, yS + hh);
      c.beginPath(); c.arc(cx - k - hh * 1.35, yS, hh * 1.55, -0.72, 0.72); c.stroke();
    } else if (id === 'tc') {
      const jy = yS - 13 * u, lw = c.lineWidth;
      line(xa, py, xa, yS + 6 * u, cx, jy);
      c.setLineDash([4 * u, 3 * u]); line(xb, py, xb, yS + 6 * u, cx, jy); c.setLineDash([]);
      c.beginPath(); c.arc(cx, jy, 3.4 * u, 0, 7); c.fill();
      c.lineWidth = 1.2 * u; c.strokeStyle = SILK_DIM;
      for (const o of [-7, 0, 7]) { c.beginPath(); c.moveTo(cx + o * u, jy - 7 * u); c.quadraticCurveTo(cx + (o + 3) * u, jy - 11 * u, cx + o * u, jy - 14 * u); c.quadraticCurveTo(cx + (o - 3) * u, jy - 17 * u, cx + o * u, jy - 20 * u); c.stroke(); }
      c.lineWidth = lw; c.strokeStyle = SILK;
    } else if (id === 'loop') {
      const xl = r.x + 14, xr = r.x + r.w - 14, yT = yS - 7 * u, yM = py - 15 * Math.max(u, 0.8), bxx = cx - r.w * 0.19, lx = cx + r.w * 0.19, rad = 10 * u, lit = A.glow.lamp;
      const half = battery(bxx, yT, u, 2);
      line(xb, py, xb, yM, xl, yM, xl, yT, bxx - half, yT); line(bxx + half, yT, lx - rad, yT); line(lx + rad, yT, xr, yT, xr, yM, xa, yM, xa, py);
      glowAt(lx, yT, 40 * u, '255,205,120', lit);
      c.beginPath(); c.arc(lx, yT, rad, 0, 7); if (lit > 0.05) { c.fillStyle = `rgba(255,224,150,${0.9 * lit})`; c.fill(); } c.stroke();
      const q = rad * 0.7; line(lx - q, yT - q, lx + q, yT + q); line(lx - q, yT + q, lx + q, yT - q);
    }
    if (POLAR[id]) { text('+', xa + 9 * u + 3, py + 4, 13 * Math.max(u, 0.8), SILK, 'left', 700); text('–', xb - 9 * u - 3, py + 3, 13 * Math.max(u, 0.8), SILK, 'right', 700); }
    if (id === 'zener') { text('A', xa + 9 * u + 3, py + 4, 12 * Math.max(u, 0.8), SILK, 'left', 700); text('K', xb - 9 * u - 3, py + 4, 12 * Math.max(u, 0.8), SILK, 'right', 700); }
    pad(xa, py, Math.max(u, 0.8)); pad(xb, py, Math.max(u, 0.8));
    return { A: [xa, py], B: [xb, py], gy: r.y + r.h };
  }

  /* A three-lead part: its symbol, with one pad for each lead along the bottom (control lead, common lead,
     output lead: B E C or G S D). The probes sit on the two leads of the pair chosen in the panel. */
  function drawThree(id, P, r, u, fs) {
    const S = A.S, cx = r.x + r.w / 2, u2 = Math.max(u, 0.8), py = r.y + r.h - 13 * u2, pu = u;
    u = pu * 1.35;      /* the symbol is drawn a little larger than the two-lead ones: it has more in it */
    const d = cl(r.w * 0.22, 32, 78), xs = [cx - d, cx, cx + d];
    const topPad = (r.h > 96 ? 12 + fs * 2.1 : 9 + fs) + 12, yS = r.y + topPad + (py - 14 - r.y - topPad) * 0.48;
    const yT = yS - 23 * u, yB = Math.min(py - 10 * u2, yS + 25 * u), ox = cx + 9 * u;
    c.strokeStyle = SILK; c.fillStyle = SILK; c.lineWidth = 1.8 * u; c.lineCap = 'round'; c.lineJoin = 'round';
    if (r.w > 250 && r.h > 96) text('CLICK FOR THE NEXT PAIR OF LEADS', r.x + r.w - 11, r.y + 9 + fs, 10.5, SILK_DIM, 'right', 600);
    /* the output lead goes over the top to the right pad, the common lead down to the middle one */
    const outLead = y => line(ox, y, ox, yT, xs[2], yT, xs[2], py), comLead = y => line(ox, y, ox, yB, xs[1], yB, xs[1], py);
    if (id === 'npn') {
      const bx = cx - 5 * u;
      c.lineWidth = 1.3 * u; c.beginPath(); c.arc(cx + 1 * u, yS, 18 * u, 0, 7); c.stroke(); c.lineWidth = 1.8 * u;
      line(xs[0], py, xs[0], yS, bx, yS);
      c.lineWidth = 3 * u; line(bx, yS - 9.5 * u, bx, yS + 9.5 * u); c.lineWidth = 1.8 * u;
      line(bx, yS - 4 * u, ox, yS - 12 * u); outLead(yS - 12 * u);
      line(bx, yS + 4 * u, ox, yS + 12 * u); comLead(yS + 12 * u);
      /* the arrow on the emitter points out of an NPN */
      const ang = Math.atan2(8 * u, 14 * u), ax = ox - 1.5 * u * Math.cos(ang), ay = yS + 12 * u - 1.5 * u * Math.sin(ang), hl = 6.5 * u;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - hl * Math.cos(ang - 0.45), ay - hl * Math.sin(ang - 0.45)); c.lineTo(ax - hl * Math.cos(ang + 0.45), ay - hl * Math.sin(ang + 0.45)); c.closePath(); c.fill();
    } else {
      /* N-channel enhancement MOSFET: gate plate, broken channel, arrow toward the channel, body diode */
      const gx = cx - 9 * u, chx = cx - 5 * u, dy = 8 * u, dx = cx + 17 * u;
      line(xs[0], py, xs[0], yS + dy, gx, yS + dy); line(gx, yS - dy - 1.5 * u, gx, yS + dy + 1.5 * u);
      c.lineWidth = 2.6 * u; for (const o of [-dy, 0, dy]) line(chx, yS + o - 3 * u, chx, yS + o + 3 * u); c.lineWidth = 1.8 * u;
      line(chx, yS - dy, dx, yS - dy); outLead(yS - dy);
      line(chx, yS + dy, dx, yS + dy); comLead(yS + dy);
      line(chx, yS, ox, yS, ox, yS + dy);
      c.beginPath(); c.moveTo(chx + 1.2 * u, yS); c.lineTo(chx + 7 * u, yS - 3.4 * u); c.lineTo(chx + 7 * u, yS + 3.4 * u); c.closePath(); c.fill();
      /* the body diode: anode at the source, cathode at the drain */
      line(dx, yS - dy, dx, yS + dy);
      c.beginPath(); c.moveTo(dx - 4 * u, yS + 3 * u); c.lineTo(dx + 4 * u, yS + 3 * u); c.lineTo(dx, yS - 3 * u); c.closePath(); c.fill();
      line(dx - 4 * u, yS - 3 * u, dx + 4 * u, yS - 3 * u);
    }
    P.leads.forEach((n, i) => { text(n, xs[i] - 9 * u2 - 3, py + 4, 12 * u2, SILK, 'right', 700); pad(xs[i], py, u2); });
    const pr = P.pairs[S.pair] || P.pairs[0], at = n => [xs[P.leads.indexOf(n)], py];
    return { A: at(pr[0]), B: at(pr[1]), gy: r.y + r.h };
  }

  function drawDock(r, hov) {
    const S = A.S, u = Math.max(L.u, 0.8), cx = r.x + Math.min(r.w / 2, 110), py = r.y + r.h - 12;
    const T = TH();
    c.save(); rr(r.x, r.y, r.w, r.h, 8); tint(T.ink, 0.05); c.fill();
    c.setLineDash([5, 4]); c.lineWidth = 1; tint(T.ink, hov && S.part ? 0.75 : 0.35); c.stroke(); c.restore();
    text(S.part ? 'PROBE REST  ·  CLICK TO LIFT PROBES' : 'PROBE REST', r.x + 11, r.y + 15, 10.5, T.muted, 'left', 600, r.w - 20);
    pad(cx + 22, py, u * 0.8); pad(cx - 22, py, u * 0.8);
    return { A: [cx + 22, py], B: [cx - 22, py], gy: r.y + r.h };
  }

  /* ---------- the meter, face-on ---------- */
  function drawKnob(M, dx, dy, s, hot) {
    const d = M.dialGeo, R = d.knobR * s, ang = A.knob() * DEG;
    c.beginPath(); c.arc(dx, dy, d.wellR * s, 0, 7); c.fillStyle = '#11151a'; c.fill();
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 0.5 * s; c.shadowOffsetY = 0.18 * s;
    if (d.knob === 'bar') {
      const kg = c.createRadialGradient(dx - 0.6 * s, dy - 0.8 * s, 0.2 * s, dx, dy, R); kg.addColorStop(0, hot ? '#e3dfd4' : '#d4d0c5'); kg.addColorStop(1, hot ? '#bdb9ae' : '#aeaa9f');
      c.beginPath(); c.arc(dx, dy, R, 0, 7); c.fillStyle = kg; c.fill(); c.restore();
      c.save(); c.translate(dx, dy); c.rotate(ang);
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 0.35 * s; c.shadowOffsetY = 0.14 * s;
      const bg = c.createLinearGradient(-0.53 * s, 0, 0.53 * s, 0); bg.addColorStop(0, '#e8e4d9'); bg.addColorStop(1, '#c4c0b5');
      rr(-0.53 * s, -1.87 * s, 1.06 * s, 3.74 * s, 0.53 * s); c.fillStyle = bg; c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = '#f0602f'; rr(-0.1 * s, -1.71 * s, 0.2 * s, 1.3 * s, 0.1 * s); c.fill();
    } else {
      /* classic pointer knob: round skirt, tapered wing, white index */
      const kg = c.createRadialGradient(dx - 0.4 * s, dy - 0.6 * s, 0.1 * s, dx, dy, R); kg.addColorStop(0, hot ? '#4b525a' : '#3b4148'); kg.addColorStop(1, '#17191d');
      c.beginPath(); c.arc(dx, dy, R, 0, 7); c.fillStyle = kg; c.fill(); c.restore();
      c.save(); c.translate(dx, dy); c.rotate(ang);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 0.3 * s; c.shadowOffsetY = 0.12 * s;
      const wg = c.createLinearGradient(-0.6 * s, 0, 0.6 * s, 0); wg.addColorStop(0, '#3a4047'); wg.addColorStop(0.5, '#262a30'); wg.addColorStop(1, '#14161a');
      c.beginPath(); c.moveTo(-0.62 * s, R * 0.82); c.quadraticCurveTo(0, R * 1.06, 0.62 * s, R * 0.82); c.lineTo(0.2 * s, -R * 1.2); c.quadraticCurveTo(0, -R * 1.3, -0.2 * s, -R * 1.2); c.closePath(); c.fillStyle = wg; c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = '#f3f0e6'; rr(-0.055 * s, -R * 1.16, 0.11 * s, R * 0.95, 0.05 * s); c.fill();
    }
    c.restore();
  }
  /* the analog movement: printed plate, needle with its shadow, pivot cover, glass */
  function drawMovement(M, X, Y, s) {
    const sc = M.screen, nd = M.needle, x0 = X(sc.x - sc.w / 2), y0 = Y(sc.y + sc.h / 2);
    c.save(); rr(x0, y0, sc.w * s, sc.h * s, 0.18 * s); c.clip();
    c.imageSmoothingQuality = 'high'; c.drawImage(scaleOf(M), x0, y0, sc.w * s, sc.h * s);
    const a = (-nd.sweep + 2 * nd.sweep * A.needle()) * DEG, px = X(nd.x), py = Y(nd.y), tx = px + Math.sin(a) * nd.len * s, ty = py - Math.cos(a) * nd.len * s;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = Math.max(1.4, 0.06 * s); c.beginPath(); c.moveTo(px + 0.1 * s, py + 0.12 * s); c.lineTo(tx + 0.1 * s, ty + 0.12 * s); c.stroke();
    c.strokeStyle = '#14171a'; c.lineWidth = Math.max(1.2, 0.045 * s); c.beginPath(); c.moveTo(px - Math.sin(a) * 0.9 * s, py + Math.cos(a) * 0.9 * s); c.lineTo(tx, ty); c.stroke();
    c.strokeStyle = '#e9532a'; c.lineWidth = Math.max(1.2, 0.045 * s); c.beginPath(); c.moveTo(px + Math.sin(a) * (nd.len - 0.75) * s, py - Math.cos(a) * (nd.len - 0.75) * s); c.lineTo(tx, ty); c.stroke();
    const cg = c.createLinearGradient(0, py - nd.cap * s, 0, py + nd.cap * s); cg.addColorStop(0, '#3a4047'); cg.addColorStop(1, '#111316');
    c.beginPath(); c.arc(px, py, nd.cap * s, 0, 7); c.fillStyle = cg; c.fill();
    c.beginPath(); c.arc(px, py, 0.2 * s, 0, 7); c.fillStyle = '#9aa1a8'; c.fill();
    c.strokeStyle = '#3a4047'; c.lineWidth = Math.max(1, 0.05 * s); c.beginPath(); c.moveTo(px - 0.14 * s, py); c.lineTo(px + 0.14 * s, py); c.stroke();
    const gl = c.createLinearGradient(x0, y0, x0 + sc.w * s * 0.7, y0 + sc.h * s); gl.addColorStop(0, 'rgba(255,255,255,.2)'); gl.addColorStop(0.35, 'rgba(255,255,255,.03)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(x0, y0, sc.w * s, sc.h * s);
    c.restore();
    rr(x0, y0, sc.w * s, sc.h * s, 0.18 * s); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = Math.max(1, 0.05 * s); c.stroke();
  }
  function drawMeter(now, bare) {
    const S = A.S, M = A.M(), s = L.s, X = x => L.mx + x * s, Y = y => L.my - y * s, B = M.boot, F = M.face, sc = M.screen, d = M.dialGeo;
    let anim = false;
    /* side grips, then the boot */
    if (B.rib) { c.fillStyle = B.rib; for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { rr(X(sx * (B.w / 2 - 0.06)) - 0.2 * s, Y(-4.4 + i * 1.3 + 0.43), 0.4 * s, 0.86 * s, 0.19 * s); c.fill(); } }
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 1.1 * s; c.shadowOffsetY = 0.35 * s;
    const g = c.createLinearGradient(X(-B.w / 2), 0, X(B.w / 2), 0); g.addColorStop(0, B.col[0]); g.addColorStop(0.5, B.col[1]); g.addColorStop(1, B.col[2]);
    rr(X(-B.w / 2), Y(B.h / 2), B.w * s, B.h * s, B.r * s); c.fillStyle = g; c.fill(); c.restore();
    rr(X(-B.w / 2 + 0.19), Y(B.h / 2 - 0.19), (B.w - 0.38) * s, (B.h - 0.38) * s, Math.max(0.2, B.r - 0.18) * s); c.strokeStyle = B.lip; c.lineWidth = Math.max(1, 0.05 * s); c.stroke();
    /* printed face */
    c.save(); rr(X(-F.w / 2), Y(F.h / 2), F.w * s, F.h * s, F.r * s); c.clip();
    c.imageSmoothingQuality = 'high'; c.drawImage(faceOf(M), X(-F.w / 2), Y(F.h / 2), F.w * s, F.h * s); c.restore();
    rr(X(-F.w / 2), Y(F.h / 2), F.w * s, F.h * s, F.r * s); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(1, 0.06 * s); c.stroke();
    /* display */
    rr(X(sc.x - sc.bw / 2), Y(sc.y + sc.bh / 2), sc.bw * s, sc.bh * s, sc.br * s); c.fillStyle = '#0b0d0f'; c.fill();
    if (M.kind === 'analog') drawMovement(M, X, Y, s);
    else {
      const lcd = A.lcd(), k = A.lcdKey();
      if (k !== lcdKey) { drawLCD(lcdCv, lcd, M.lcd); lcdKey = k; }
      c.save(); if (lcd.on && lcd.light) { c.shadowColor = 'rgba(190,245,232,.65)'; c.shadowBlur = 0.6 * s; }
      c.drawImage(lcdCv, X(sc.x - sc.w / 2), Y(sc.y + sc.h / 2), sc.w * s, sc.h * s); c.restore();
    }
    /* keys */
    M.keys.forEach((key, i) => {
      const down = now - (btnT[i] || 0) < 150, hot = hover && hover.kind === 'btn' && hover.i === i; if (down) anim = true;
      const y = Y(key.y + key.h / 2) + (down ? 0.05 * s : 0), gg = c.createLinearGradient(0, y, 0, y + key.h * s);
      gg.addColorStop(0, down ? key.col[1] : key.col[0]); gg.addColorStop(1, key.col[1]);
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = down ? 0.08 * s : 0.22 * s; c.shadowOffsetY = down ? 0.03 * s : 0.1 * s;
      rr(X(key.x - key.w / 2), y, key.w * s, key.h * s, key.r * s); c.fillStyle = gg; c.fill(); c.restore();
      if (hot) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke(); }
    });
    drawKnob(M, X(d.x), Y(d.y), s, hover && hover.kind === 'knob');
    /* jacks */
    for (const j of M.jacks) {
      const jx = X(j.x), jy = Y(M.jackY), hot = hover && hover.kind === 'jack' && hover.j === j.id;
      c.beginPath(); c.arc(jx, jy, 0.66 * s, 0, 7); c.fillStyle = j.col; c.fill();
      if (j.id === 'com') { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.stroke(); }
      if (hot) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.stroke(); }
      c.beginPath(); c.arc(jx, jy, 0.34 * s, 0, 7); c.fillStyle = '#050607'; c.fill();
    }
    /* plugs: right-angle, pointing off the bottom of the meter */
    const tx = jackX(M, S.jack), dt = Math.min(0.1, (now - lastNow) / 1000);
    if (Math.abs(tx - plugX) > 0.01) { plugX += (tx - plugX) * (A.calm ? 1 : 1 - Math.exp(-dt * 11)); anim = true; } else plugX = tx;
    const plug = (x, c1, c2, lifted) => {
      const px = X(x), y0 = Y(M.jackY + 0.45), w = 0.9 * s;
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = (lifted ? 0.7 : 0.3) * s; c.shadowOffsetY = (lifted ? 0.3 : 0.12) * s;
      const pg = c.createLinearGradient(px - w / 2, 0, px + w / 2, 0); pg.addColorStop(0, c1); pg.addColorStop(1, c2);
      c.fillStyle = pg; rr(px - w / 2, y0, w, 2.7 * s, 0.4 * s); c.fill();
      c.beginPath(); c.moveTo(px - 0.36 * s, y0 + 2.6 * s); c.lineTo(px + 0.36 * s, y0 + 2.6 * s); c.lineTo(px + 0.2 * s, y0 + 4.0 * s); c.lineTo(px - 0.2 * s, y0 + 4.0 * s); c.closePath(); c.fill();
      c.restore();
      c.beginPath(); c.arc(px, Y(M.jackY), 0.3 * s, 0, 7); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill();
    };
    if (!bare) { plug(jackX(M, 'com'), '#33383e', '#1b1f23', false); plug(plugX, '#e2433c', '#b52823', plugX !== tx); }
    return anim;
  }

  /* ---------- leads: routed like schematic wires, round the tiles ---------- */
  function drawLeads(now) {
    const S = A.S, u = Math.max(L.u, 0.8), tgt = (S.part && pads[S.part]) || pads.dock, s = L.s;
    const key = S.part + '|' + S.swap + '|' + (S.pair || 0);
    if (key !== leadKey) { if (leadKey !== null) leadT0 = now; leadKey = key; }
    const k = A.calm ? 1 : ease(cl((now - leadT0) / 520, 0, 1)), pl = 32 * u;
    const ends = { red: S.swap ? tgt.B : tgt.A, blk: S.swap ? tgt.A : tgt.B }, sx = { red: L.mx + plugX * s, blk: L.mx + jackX(A.M(), 'com') * s };
    /* down from the plugs, along a channel beside the meter (on the side the target is on, wherever the
       meter has been moved to), then under the target and up to its pads */
    const side = (tgt.A[0] + tgt.B[0]) / 2 >= L.mx ? 1 : -1, chan = L.mx + side * (L.hw + L.pad);
    const outer = (sx.red < sx.blk) === (side > 0) ? 'red' : 'blk', lw = cl(s * 0.115, 2.6, 4.6);
    for (const n of ['blk', 'red']) {
      const lane = n === outer ? 1 : 0, e = ends[n], y0 = L.wireY + 8 + lane * 8, cxn = chan + side * (lane * 8 - 4), gy = tgt.gy + 28 * u - 4 + lane * 8;
      const pts = [[sx[n], L.wireY - 2], [sx[n], y0], [cxn, y0], [cxn, gy], [e[0], gy], [e[0], e[1] + pl - 2]];
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const path = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) c.arcTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 9); c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([Math.max(0.01, len * k), len * 3]);
      c.translate(0, 2.5); path(); c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = lw + 2.5; c.stroke(); c.translate(0, -2.5);
      path(); c.strokeStyle = n === 'red' ? '#7d1b17' : 'rgba(236,236,228,.3)'; c.lineWidth = lw + 1.6; c.stroke();
      path(); c.strokeStyle = n === 'red' ? '#d6392f' : '#15181b'; c.lineWidth = lw; c.stroke(); c.restore();
      /* the probe: steel tip on the pad, sleeve below it */
      const a = cl((k - 0.8) / 0.2, 0, 1);
      if (a > 0) {
        c.save(); c.globalAlpha = a; c.lineCap = 'round';
        c.strokeStyle = '#c6cad0'; c.lineWidth = 2 * u; line(e[0], e[1] - 1, e[0], e[1] + 11 * u);
        c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
        c.fillStyle = n === 'red' ? '#d6392f' : '#23272c'; rr(e[0] - 6.5 * u, e[1] + 9 * u, 13 * u, 3.4 * u, 1.5 * u); c.fill();
        rr(e[0] - 4.5 * u, e[1] + 10 * u, 9 * u, pl - 9 * u, 4 * u); c.fill();
        if (n !== 'red') { c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(236,236,228,.3)'; c.lineWidth = 1; c.stroke(); }
        c.restore();
      }
    }
    return k < 1;
  }

  /* ---------- labeled diagram: leader lines from each label to its part ---------- */
  function drawGuide() {
    const M = A.M(), s = L.s, X = x => L.mx + x * s, Y = y => L.my - y * s, items = A.guideItems(), sel = A.guideSel(), narrow = L.narrow;
    const fs = narrow ? 10.5 : 14, gap = narrow ? 12 : 48, stub = narrow ? 6 : 14;
    const y0 = L.top + 10, y1 = Y(-M.boot.h / 2) - 10, cols = { L: [], R: [] };
    for (const it of items) { const p = typeof it.at === 'function' ? it.at(A) : it.at; cols[it.side].push({ it, ax: X(p[0]), ay: Y(p[1]) }); }
    const crosses = (p, q) => {       /* do two leader lines intersect? */
      const o = (a, b, c2) => Math.sign((b[0] - a[0]) * (c2[1] - a[1]) - (b[1] - a[1]) * (c2[0] - a[0]));
      const a = [p.sx, p.ly], b = [p.ax, p.ay], c2 = [q.sx, q.ly], d = [q.ax, q.ay];
      return o(a, b, c2) !== o(a, b, d) && o(c2, d, a) !== o(c2, d, b);
    };
    c.font = `600 ${fs}px ${FONT}`; c.textBaseline = 'middle';
    guideHits = [];
    for (const side of ['L', 'R']) {
      const arr = cols[side], n = arr.length, dir = side === 'L' ? -1 : 1, lx = (side === 'L' ? X(-M.boot.w / 2) : X(M.boot.w / 2)) + dir * gap;
      arr.sort((a, b) => a.ay - b.ay || dir * (b.ax - a.ax));
      /* labels are spread evenly down the whole side, in the order of their parts, so the lines fan out */
      arr.forEach((o, i) => { o.ly = n > 1 ? y0 + i * (y1 - y0) / (n - 1) : (y0 + y1) / 2; o.sx = lx - dir * stub; });
      /* swap label slots until no two lines cross; each swap shortens the lines, so this settles */
      for (let pass = 0; pass < 60; pass++) {
        let swapped = false;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (crosses(arr[i], arr[j])) { const t = arr[i].ly; arr[i].ly = arr[j].ly; arr[j].ly = t; swapped = true; }
        if (!swapped) break;
      }
      for (const o of arr) {
        const on = o.it.id === sel, hot = o.it.id === guideHot, label = narrow ? o.it.short : o.it.name, tw = c.measureText(label).width;
        const path = () => { c.beginPath(); c.moveTo(lx - dir * 3, o.ly); c.lineTo(o.sx, o.ly); c.lineTo(o.ax, o.ay); };
        c.lineJoin = 'round'; c.lineCap = 'round';
        path(); c.strokeStyle = 'rgba(8,11,14,.6)'; c.lineWidth = on ? 4.4 : 3.2; c.stroke();
        path(); c.strokeStyle = on ? '#f0602f' : hot ? '#ffffff' : 'rgba(236,236,228,.82)'; c.lineWidth = on ? 2 : 1.25; c.stroke();
        c.beginPath(); c.arc(o.ax, o.ay, on ? 4.2 : 3, 0, 7); c.fillStyle = on ? '#f0602f' : '#f3f0e6'; c.fill(); c.strokeStyle = 'rgba(8,11,14,.75)'; c.lineWidth = 1.2; c.stroke();
        if (on) { c.beginPath(); c.arc(o.ax, o.ay, 9, 0, 7); c.strokeStyle = '#f0602f'; c.lineWidth = 1.6; c.stroke(); }
        c.textAlign = side === 'L' ? 'right' : 'left'; c.fillStyle = on ? '#e0521f' : TH().ink; c.globalAlpha = on || hot ? 1 : 0.86;
        c.fillText(label, lx, o.ly + 0.5);
        if (on || hot) { c.fillRect(side === 'L' ? lx - tw : lx, o.ly + fs * 0.62, tw, 1.3); }
        c.globalAlpha = 1;
        guideHits.push({ id: o.it.id, x: side === 'L' ? lx - tw - 6 : lx - 6, y: o.ly - fs * 0.95, w: tw + 12, h: fs * 1.9, ax: o.ax, ay: o.ay });
      }
    }
  }

  function draw(now) {
    if (!L) return false;
    const S = A.S, s = L.s;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const T = TH();
    c.fillStyle = T.bg; c.fillRect(0, 0, CW, CH);
    c.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * view.x, dpr * view.y);
    const vx0 = -view.x / view.z, vy0 = -view.y / view.z, vx1 = vx0 + CW / view.z, vy1 = vy0 + CH / view.z, hair = 1 / view.z;
    /* bench-mat grid, 1 cm at the meter's scale */
    for (let pass = 0; pass < 2; pass++) {
      const step = pass ? s * 5 : s; if (!pass && s < 13) continue;
      const gx = L.base ? L.base.mx : L.mx, gy = L.base ? L.base.my : L.my;   /* the mat stays put when the meter is moved */
      tint(T.ink, pass ? 0.1 : 0.045);
      for (let x = gx - Math.ceil((gx - vx0) / step) * step; x < vx1; x += step) c.fillRect(x, vy0, hair, vy1 - vy0);
      for (let y = gy - Math.ceil((gy - vy0) / step) * step; y < vy1; y += step) c.fillRect(vx0, y, vx1 - vx0, hair);
    }
    c.globalAlpha = 1;
    hits = []; pads = {};
    if (L.guide) { const a0 = drawMeter(now, true); drawGuide(); lastNow = now; return a0; }
    const hovPart = hover && hover.kind === 'part' ? hover.id : null;
    /* the bench holds no parts until one is picked in the panel; then that one lies beside the meter */
    if (S.part) { pads[S.part] = drawTile(S.part, L.card, true, hovPart === S.part); hits.push({ kind: 'part', id: S.part, r: L.card }); }
    pads.dock = drawDock(L.dock, hover && hover.kind === 'dock'); hits.push({ kind: 'dock', r: L.dock });
    const a1 = drawMeter(now), a2 = drawLeads(now);
    lastNow = now;
    return a1 || a2;
  }

  /* what is under a CSS-pixel point */
  function hit(px, py) {
    if (!L) return null;
    [px, py] = toWorld(px, py);
    const M = A.M(), fx = (px - L.mx) / L.s, fy = (L.my - py) / L.s, S = A.S, d = M.dialGeo;
    for (let i = 0; i < M.keys.length; i++) { const k = M.keys[i]; if (Math.abs(fx - k.x) < k.w / 2 + 0.1 && Math.abs(fy - k.y) < k.h / 2 + 0.13) return { kind: 'btn', i }; }
    if (L.guide) {
      for (const g of guideHits) if (px >= g.x && px <= g.x + g.w && py >= g.y && py <= g.y + g.h) return { kind: 'guide', id: g.id };
      let best = null, bd = 13 * 13;
      for (const g of guideHits) { const dd = (px - g.ax) * (px - g.ax) + (py - g.ay) * (py - g.ay); if (dd < bd) { bd = dd; best = g; } }
      if (best) return { kind: 'guide', id: best.id };
    }
    const r = Math.hypot(fx - d.x, fy - d.y);
    if (r < d.knobR + 0.05 || (d.knob === 'pointer' && r < d.knobR * 1.3 && nearestPos(M, fx, fy) === S.dial)) return { kind: 'knob' };
    if (!L.guide && Math.abs(fx - plugX) < 0.5 && fy < M.jackY + 0.5 && fy > M.jackY - 3.6) return { kind: 'plugRed' };
    if (Math.abs(fx) < M.face.w / 2 && Math.abs(fy) < M.face.h / 2) {
      for (const j of M.jacks) if (Math.hypot(fx - j.x, fy - M.jackY) < 0.95) return j.id === S.jack && !L.guide ? { kind: 'plugRed' } : { kind: 'jack', j: j.id };
      if (Math.abs(fx - M.screen.x) < M.screen.bw / 2 && Math.abs(fy - M.screen.y) < M.screen.bh / 2) return { kind: 'screen' };
      if (r > d.hit[0] && r < d.hit[1]) return { kind: 'legend', i: nearestPos(M, fx, fy) };
      return { kind: 'face' };
    }
    if (Math.abs(fx) < M.boot.w / 2 && Math.abs(fy) < M.boot.h / 2) return { kind: 'boot' };
    for (const h of hits) if (px >= h.r.x && px <= h.r.x + h.r.w && py >= h.r.y && py <= h.r.y + h.r.h) return h;
    return null;
  }

  return {
    resize, draw, hit,
    facePoint: (px, py) => { const w = toWorld(px, py); return [(w[0] - L.mx) / L.s, (L.my - w[1]) / L.s]; },
    /* zoom about a point so whatever is under the pointer stays under it */
    zoomAt(px, py, factor) {
      const z = cl(view.z * factor, 0.5, 6); if (z === view.z) return false;
      const w = toWorld(px, py); view.z = Math.abs(z - 1) < 0.03 ? 1 : z; view.x = px - w[0] * view.z; view.y = py - w[1] * view.z; clampView(); return true;
    },
    panBy(dx, dy) { view.x += dx; view.y += dy; clampView(); },
    /* drag the meter by (dx, dy) CSS pixels on the screen */
    moveMeter(dx, dy) { if (!L || L.guide || !CW) return; off.x += dx / view.z / CW; off.y += dy / view.z / CH; placeMeter(); leadKey = A.S.part + '|' + A.S.swap + '|' + (A.S.pair || 0); },
    moved: () => Math.abs(off.x) > 0.002 || Math.abs(off.y) > 0.002,
    resetView() { view.z = 1; view.x = view.y = 0; off.x = off.y = 0; placeMeter(); },
    zoom: () => view.z,
    toScreen: q => ({ x: q.x * view.z + view.x, y: q.y * view.z + view.y }),
    setHover(h) { const a = h ? h.kind + (h.i ?? '') + (h.j ?? '') + (h.id ?? '') : '', b = hover ? hover.kind + (hover.i ?? '') + (hover.j ?? '') + (hover.id ?? '') : ''; hover = h; return a !== b; },
    flashBtn(i) { btnT[i] = performance.now(); },
    setGuideHot(id) { const ch = id !== guideHot; guideHot = id; return ch; },
    labelAt(id) { const g = guideHits.find(x => x.id === id); return g ? { x: g.x + g.w / 2, y: g.y + g.h / 2 } : null; },
    redrawFace() { faces = {}; scales = {}; lcdKey = null; },
    /* center of a named control in CSS pixels, for automated checks */
    where(what) {
      const [k, v] = what.split(':'), M = A.M(), s = L.s, X = x => L.mx + x * s, Y = y => L.my - y * s, d = M.dialGeo;
      if (k === 'knob') return { x: X(d.x), y: Y(d.y) };
      if (k === 'dial') { const p = polar(d, d.labelR, M.angle(+v)); return { x: X(p[0]), y: Y(p[1]) }; }
      if (k === 'btn') return { x: X(M.keys[+v].x), y: Y(M.keys[+v].y) };
      if (k === 'jack') return { x: X(jackX(M, v)), y: Y(M.jackY) };
      if (k === 'dock') return { x: L.dock.x + 30, y: L.dock.y + 10 };
      const r = L.card; return { x: r.x + r.w / 2, y: r.y + r.h * 0.5 };
    },
  };
}

/* ---- app.js ---- */

  const CSS = `:host {
  /* Palette lifted from the instrument: slate bench, graphite faceplate with bone legends, teal boot, vermilion pointer.
     Layout: full-height drawing stage with a docked control plate, which drops below the stage on phones. */
  --bench: var(--c-sim-bg, var(--bg, #1a2027));   /* the bench is the site's own drawing background, in every theme */
  --plate: #212930;
  --plate-hi: #2b343d;
  --bone: #e7e3d8;
  --bone-dim: #a3a59f;
  --teal: #35b0a7;
  --signal: #f0602f;
  --lcd: #b3bcaa;
  --lcd-ink: #19201c;
  --rule: rgba(231, 227, 216, .15);
  --display: "Barlow Condensed", "Arial Narrow", "Helvetica Neue", Arial, sans-serif;
  --body: "Barlow", "Helvetica Neue", Arial, sans-serif;
  display: block; container-type: inline-size; color: var(--bone); font: 400 15px/1.45 var(--body); -webkit-font-smoothing: antialiased; text-align: left;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
button:disabled { cursor: default; opacity: .38; }

#app { height: clamp(540px, 80vh, 820px); display: grid; grid-template-columns: minmax(0, 1fr) 348px; border: 1px solid var(--line, rgba(127, 127, 127, .3)); border-radius: 10px; overflow: hidden; background: var(--bench); }
:host-context(.sim-maxed) #app { height: calc(100vh - 110px); }

/* ---------- stage ---------- */
#stage {
  position: relative; min-width: 0; min-height: 0; overflow: hidden; background: var(--bench);
  /* what lies on the bench (buttons, notes, tips) is lettered in the site's ink */
  --bone: var(--ink, #e7e3d8); --bone-dim: var(--muted, #a3a59f); --rule: var(--line, rgba(231, 227, 216, .15));
  --chip: var(--bg, #1a2027);
}
#flat { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: manipulation; outline: none; }
#tip {
  position: absolute; z-index: 3; pointer-events: none; max-width: 260px;
  font: 500 13px/1.3 var(--body); padding: 5px 9px; border-radius: 4px;
  background: var(--chip); color: var(--bone); border: 1px solid var(--rule); box-shadow: 0 2px 8px rgba(0, 0, 0, .18);
}
.viewbar { position: absolute; left: 16px; right: 16px; bottom: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; pointer-events: none; }
.viewbar button {
  pointer-events: auto; font: 600 12.5px/1 var(--display); letter-spacing: .09em; text-transform: uppercase;
  padding: 7px 10px 6px; border-radius: 3px; border: 1px solid var(--rule); background: var(--chip); color: var(--bone);
}
.viewbar button:hover:not(:disabled) { border-color: var(--bone-dim); }
.viewbar button[aria-pressed="false"] { color: var(--bone-dim); }
.viewbar button.primary { background: var(--signal); border-color: var(--signal); color: #1c0d05; }
.viewbar button.primary:hover { background: #ff7a4a; border-color: #ff7a4a; }
.viewbar button.primary[aria-pressed="true"] { background: var(--chip); border-color: var(--signal); color: var(--bone); }
/* the note under the labeled diagram */
.gcard { position: absolute; left: 50%; bottom: 52px; transform: translateX(-50%); width: min(560px, calc(100% - 32px)); padding: 10px 14px 11px; border-radius: 5px; background: var(--chip); border: 1px solid var(--rule); box-shadow: 0 2px 10px rgba(0, 0, 0, .14); border-left: 3px solid var(--signal); }
.gcard b { display: block; font: 600 16px/1.1 var(--display); letter-spacing: .04em; text-transform: uppercase; color: var(--bone); }
.gcard p { margin: 4px 0 0; font-size: 13.5px; line-height: 1.38; color: var(--bone); min-height: 2.76em; }
.sec.guide-only { display: none; }
.is-guide .sec.guide-only { display: flex; }
.is-guide .sec.use { display: none; }
#h-guide em { color: var(--bone-dim); }
.glist { display: flex; flex-direction: column; gap: 5px; }
.gitem { display: flex; flex-direction: column; gap: 3px; text-align: left; padding: 8px 10px 8px; border-radius: 4px; border: 1px solid var(--rule); background: none; }
.gitem b { font: 600 14.5px/1.05 var(--display); letter-spacing: .05em; text-transform: uppercase; }
.gitem span { font-size: 13px; line-height: 1.36; color: var(--bone-dim); }
.gitem:hover { border-color: var(--bone-dim); }
.gitem[aria-pressed="true"] { background: var(--plate-hi); border-color: var(--signal); box-shadow: inset 3px 0 0 var(--signal); }
.gitem[aria-pressed="true"] span { color: var(--bone); }
.viewbar .how { font: 500 12.5px/1.3 var(--body); color: var(--bone-dim); margin-left: 6px; }

/* ---------- control plate ---------- */
#panel { background: var(--plate); border-left: 1px solid var(--rule); overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; }
.plate { padding: 16px 20px 14px; border-bottom: 1px solid var(--rule); }
.mark { margin: 0 0 10px; display: flex; justify-content: space-between; align-items: baseline; font: 700 15px/1 var(--display); letter-spacing: .34em; }
.mark b { letter-spacing: .1em; color: var(--signal); font-weight: 700; }

.sec { padding: 13px 20px 14px; border-bottom: 1px solid var(--rule); display: flex; flex-direction: column; gap: 9px; }
.sec h2 { margin: 0; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font: 600 12.5px/1 var(--display); letter-spacing: .2em; text-transform: uppercase; color: var(--bone-dim); }
.sec h2 em { font: 500 13px/1 var(--body); font-style: normal; letter-spacing: 0; text-transform: none; color: var(--bone); text-align: right; }
#h-leads em, #h-bench em, #h-meter em { color: var(--bone-dim); }

.readout {
  display: flex; flex-direction: column; gap: 4px; padding: 9px 12px 8px; border-radius: 4px; min-height: 84px;
  background: linear-gradient(#b7c0ae, #a4ae9b); color: var(--lcd-ink);
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, .35), inset 0 0 0 1px rgba(0, 0, 0, .25);
}
.readout.is-lit { background: linear-gradient(#e2f7f0, #c4ece1); }
.readout.is-analog { background: linear-gradient(#f2efe5, #e0dcd0); color: #1f2428; }
.readout .flags { font: 600 12px/1 var(--display); letter-spacing: .14em; min-height: 12px; }
.readout .value { display: flex; align-items: baseline; justify-content: flex-end; gap: 8px; font: 600 50px/1 var(--display); font-variant-numeric: tabular-nums; letter-spacing: .02em; min-height: 50px; }
.readout .unit { font-size: 26px; min-width: 1.6em; text-align: left; }
.readout.is-off .flags { opacity: .45; }
.hint { margin: 0; font-size: 13.5px; line-height: 1.4; color: var(--bone); min-height: 4.2em; max-width: 46ch; }
.hint.is-warn { color: #ffb59a; }
.pnote { margin: 0; font-size: 13px; line-height: 1.35; color: var(--bone-dim); }

.strip { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); border-bottom: 1px solid var(--bone-dim); }
.detent { position: relative; height: 40px; padding: 0 0 9px; border: 0; background: none; color: var(--bone-dim); font: 600 13.5px/1 var(--display); letter-spacing: .01em; display: grid; place-items: center; }
.detent::after { content: ""; position: absolute; left: 50%; bottom: 0; width: 1px; height: 6px; background: var(--bone-dim); }
.detent:hover { color: var(--bone); }
.detent[aria-pressed="true"] { color: var(--bone); }
.detent[aria-pressed="true"]::after { width: 3px; height: 11px; margin-left: -1.5px; background: var(--signal); }
.detent span { display: inline-flex; align-items: center; gap: 1px; white-space: nowrap; }
.strip.is-groups { display: flex; flex-wrap: wrap; gap: 8px 12px; border-bottom: 0; }
.grp { display: flex; flex-direction: column; gap: 2px; }
.grp .cap { font: 600 10.5px/1 var(--display); letter-spacing: .12em; text-transform: uppercase; color: var(--bone-dim); min-height: 10.5px; }
.grp-row { display: flex; border-bottom: 1px solid var(--bone-dim); }
.grp-row .detent { min-width: 27px; height: 34px; padding: 0 3px 9px; font-size: 13px; }
.meter small { line-height: 1.25; }
.detent svg { width: 20px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
i.ac { font-style: normal; font-weight: 600; margin-left: 1px; }
i.dc { display: inline-block; width: 7px; height: 5px; margin-left: 2px; border-top: 1.5px solid currentColor; border-bottom: 1.5px dashed currentColor; }

.keys { display: grid; grid-template-columns: 1fr 1fr 1.3fr 1fr 1fr; gap: 6px; }
.key { height: 30px; padding: 1px 0 0; border-radius: 15px; border: 1px solid transparent; background: #3a4148; color: var(--bone); font: 600 12px/1 var(--display); letter-spacing: .04em; overflow: hidden; text-transform: uppercase; white-space: nowrap; }
.key:hover:not(:disabled) { background: #48515a; }
.key[aria-pressed="true"] { border-color: var(--bone); }
.key-func { background: var(--signal); color: #1c0d05; }
.key-func:hover:not(:disabled) { background: #ff7a4a; }
.key-func[aria-pressed="true"] { border-color: #1c0d05; box-shadow: 0 0 0 2px var(--signal); }

.row { display: flex; align-items: center; gap: 8px; }
.lbl { font-size: 14px; color: var(--bone-dim); margin-right: auto; }
.seg { display: inline-flex; border: 1px solid var(--rule); border-radius: 4px; overflow: hidden; }
.seg button { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 1px 11px 0; border: 0; border-left: 1px solid var(--rule); background: none; color: var(--bone-dim); font: 600 13.5px/1 var(--display); letter-spacing: .06em; }
.seg button:first-child { border-left: 0; }
.seg button:hover { color: var(--bone); }
.seg button[aria-pressed="true"] { background: var(--plate-hi); color: var(--bone); box-shadow: inset 0 -2px 0 var(--signal); }
.dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.ghost { flex: 1; height: 30px; padding: 1px 8px 0; border-radius: 4px; border: 1px solid var(--rule); background: none; color: var(--bone); font: 600 12.5px/1 var(--display); letter-spacing: .09em; text-transform: uppercase; }
.ghost:hover:not(:disabled) { border-color: var(--bone-dim); }
.ghost[aria-pressed="true"] { background: var(--plate-hi); box-shadow: inset 0 -2px 0 var(--signal); }

.parts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.parts.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.part { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; text-align: left; padding: 7px 8px 6px; border-radius: 4px; border: 1px solid var(--rule); background: none; min-width: 0; }
.part b { font: 600 14.5px/1.05 var(--display); letter-spacing: .01em; hyphens: auto; overflow-wrap: break-word; max-width: 100%; }
.part small { font-size: 12px; line-height: 1.15; color: var(--bone-dim); }
.part:hover { border-color: var(--bone-dim); }
.part[aria-pressed="true"] { background: var(--plate-hi); border-color: var(--signal); box-shadow: inset 3px 0 0 var(--signal); }

.foot { padding: 14px 20px 20px; margin-top: auto; color: var(--bone-dim); font-size: 12.5px; display: flex; flex-direction: column; gap: 6px; }
.foot p { margin: 0; max-width: 46ch; }

@container (max-width: 860px) {
  #app { grid-template-columns: minmax(0, 1fr); grid-template-rows: max(300px, 58vh) auto; height: auto; }
  #panel { border-left: 0; border-top: 1px solid var(--rule); overflow: visible; }
  .plate { padding: 14px 16px 12px; } .sec { padding: 12px 16px 14px; } .foot { padding: 12px 16px 18px; }
  .viewbar { left: 10px; right: 10px; bottom: 8px; gap: 6px; } .viewbar .how { display: none; }
  .gcard { bottom: 42px; width: calc(100% - 20px); padding: 8px 11px 9px; } .gcard b { font-size: 14px; } .gcard p { font-size: 12.5px; }
  .hint { min-height: 0; }
  .viewbar button { padding: 6px 8px 5px; font-size: 11.5px; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }

/* ---------- on the Electronics Online site: the control panel follows the site's theme and fonts ---------- */
#panel {
  --bone: var(--ink, #e7e3d8); --bone-dim: var(--muted, #a3a59f); --plate: var(--panel, #212930); --plate-hi: var(--bg, #2b343d);
  --rule: var(--line, rgba(231, 227, 216, .15));
  --display: var(--font-head, "Barlow Condensed", Arial, sans-serif); --body: var(--font-body, "Barlow", Arial, sans-serif);
  color: var(--bone); font-family: var(--body);
}
#panel .plate { padding: 12px 20px 10px; }
#panel .mark { margin: 0; font-size: 13px; color: var(--bone-dim); }
#panel .mark b { color: var(--analog, var(--signal)); }
#panel .sec h2 { letter-spacing: .14em; font-size: 12px; }
#panel .key { color: #e7e3d8; font-size: 11px; letter-spacing: .02em; }
#panel .key-func { color: #1c0d05; }
#panel .key[aria-pressed="true"] { border-color: var(--bone); box-shadow: 0 0 0 1px var(--bone); }
#panel .hint.is-warn { color: var(--bad, #ffb59a); }
#panel .detent { font-size: 12.5px; }
#panel .grp-row .detent { font-size: 12px; }
#panel .readout .value { letter-spacing: 0; }
#panel button:focus-visible { outline-color: var(--accent, var(--teal)); }
#panel .part b, #panel .gitem b { letter-spacing: 0; }
#panel .gitem b { text-transform: none; font-size: 14px; }
`;
  const HTML = `<div id="app">
  <div id="stage">
    <canvas id="flat" aria-label="Front view of the selected multimeter with its test leads. A part picked under On the bench in the panel is drawn beside it as a schematic tile, with the probes on it. Every control here is also in the panel."></canvas>
    <div id="tip" role="tooltip" hidden></div>
    <div id="guideCard" class="gcard" aria-live="polite" hidden>
      <b id="gcName"></b>
      <p id="gcText"></p>
    </div>
    <div class="viewbar">
      <button type="button" id="vGuide" class="primary" aria-pressed="false">Explain the parts</button>
      <button type="button" id="vSound" aria-pressed="true">Sound on</button>
      <button type="button" id="vZoom" hidden>Reset zoom</button>
      <span class="how" id="how">Click the dial, keys and jacks · drag the meter by its case to move it · scroll to zoom</span>
    </div>
  </div>

  <aside id="panel" aria-label="Meter controls">
    <header class="plate">
      <p class="mark"><span>WAXWING</span><b id="markModel">W-60</b></p>
    </header>

    <section class="sec" aria-labelledby="h-meter">
      <h2 id="h-meter"><span>Meter</span><em>digital or analog</em></h2>
      <div id="meterList" class="parts two" role="group" aria-label="Choose a multimeter"></div>
    </section>

    <section class="sec use" aria-labelledby="h-bench">
      <h2 id="h-bench"><span>On the bench</span><em>click one to probe it</em></h2>
      <div id="partList" class="parts"></div>
    </section>

    <section class="sec guide-only" aria-labelledby="h-guide">
      <h2 id="h-guide"><span>Parts explained</span><em id="guideTitle"></em></h2>
      <div id="guideList" class="glist"></div>
    </section>

    <section class="sec use" id="secRead" aria-labelledby="h-read" hidden>
      <h2 id="h-read"><span>Display</span></h2>
      <div id="readout" class="readout" aria-live="polite">
        <span id="roFlags" class="flags"></span>
        <span class="value"><span id="roMain"></span><span id="roUnit" class="unit"></span></span>
      </div>
      <p id="hint" class="hint"></p>
    </section>

    <section class="sec use" aria-labelledby="h-dial">
      <h2 id="h-dial"><span>Dial</span><em id="dialName"></em></h2>
      <div id="dialStrip" class="strip" role="group" aria-label="Dial position"></div>
      <div id="keys" class="keys" role="group" aria-label="Meter buttons">
        <button type="button" id="bFunc" class="key key-func">Func</button>
        <button type="button" id="bRange" class="key">Range</button>
        <button type="button" id="bMinMax" class="key">Min Max</button>
        <button type="button" id="bHold" class="key">Hold</button>
        <button type="button" id="bLight" class="key">Light</button>
      </div>
    </section>

    <section class="sec use" aria-labelledby="h-leads">
      <h2 id="h-leads"><span>Leads</span><em id="leadNote">black stays in COM</em></h2>
      <div class="row" id="jackRow">
        <span class="lbl">Red lead in</span>
        <div class="seg" id="jackSeg" role="group" aria-label="Red lead jack"></div>
      </div>
      <div class="row" id="pairRow" hidden>
        <span class="lbl">Probes on</span>
        <div class="seg" id="pairSeg" role="group" aria-label="Which two leads the probes touch"></div>
      </div>
      <p id="pairNote" class="pnote" hidden></p>
      <div class="row">
        <button type="button" id="bSwap" class="ghost">Swap probes</button>
        <button type="button" id="bLift" class="ghost">Lift probes off</button>
      </div>
    </section>

    <footer class="foot">
      <p>Keys: ← → dial · F R M H L buttons · S swap · P next pair of leads · 1–9 parts · 0 lift · G explain the parts.</p>
      <p>Original instruments drawn for this page, with simulated readings. Check real work with a real meter.</p>
    </footer>
  </aside>
</div>`;

  let fontsAsked = false;
  /** The instrument faces are lettered in Barlow Condensed; ask for it once, the first time a bench opens. */
  function askFonts() {
    if (fontsAsked) return; fontsAsked = true;
    try {
      const l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Condensed:wght@500;600;700&display=swap';
      document.head.appendChild(l);
    } catch (e) { /* the fallback fonts are fine */ }
  }

  function mount(root, params) {
    askFonts();
    const host = document.createElement('div');
    host.className = 'mmb-host'; host.tabIndex = -1; host.style.outline = 'none';
    const sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = '<style>' + CSS + '</style>' + HTML;
    root.appendChild(host);
    let alive = true, raf = 0;

  const $ = id => sh.getElementById(id);
  const cv = $('flat'), stage = $('stage');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- state ---------- */
  const S = { meter: 'w60', guide: false, dial: 2, alt: false, range: -1, hold: false, mm: 0, light: false, jack: 'v', swap: false, part: null, pair: 0, sw: true, sound: true };
  let M = METERS[S.meter];                       /* the meter on the bench right now */
  let contact = true, plugged = true, contactAt = 0, pluggedAt = 0, settling = false, needs = true;
  const t0 = performance.now();
  let eventT = t0;                               /* when the probes last made contact or the range last changed */
  const dialRadius = p => Math.hypot(p[0] - M.dialGeo.x, p[1] - M.dialGeo.y);
  const keyIndex = kind => M.keys.findIndex(k => k.kind === kind);
  let guideItems = [], guideSel = null;          /* the labeled diagram: its callouts, and the one being read */

  /* ---------- sound ---------- */
  let AC = null, toneOsc = null;
  function audio() {
    if (!S.sound) return null;
    try {
      if (!AC) { const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return null; AC = new Ctor(); }
      if (AC.state === 'suspended') AC.resume().catch(() => {});
    } catch (e) { return null; }
    return AC;
  }
  function blip(f, dur, vol, type) {
    if (!S.sound || !AC) return;
    try {
      const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
      o.type = type || 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio refused */ }
  }
  function setTone(on) {
    on = !!(on && S.sound && AC && AC.state === 'running');
    try {
      if (on && !toneOsc) { const g = AC.createGain(); toneOsc = AC.createOscillator(); toneOsc.type = 'square'; toneOsc.frequency.value = 2100; g.gain.value = 0.022; toneOsc.connect(g); g.connect(AC.destination); toneOsc.start(); }
      else if (!on && toneOsc) { toneOsc.stop(); toneOsc.disconnect(); toneOsc = null; }
    } catch (e) { toneOsc = null; }
  }

  /* ---------- actions ---------- */
  let stats = null, held = null, curRange = 0, disp = { v: 0, n: 0, key: '' };
  function setDial(i) {
    const n = M.dial.length; i = M.wrap ? ((i % n) + n) % n : clamp(i, 0, n - 1); if (i === S.dial) return;
    S.dial = i; S.alt = false; S.range = -1; S.hold = false; S.mm = 0; stats = null; held = null; eventT = performance.now();
    blip(1500, 0.03, 0.03, 'triangle'); if (i === 0) S.light = false;
    refresh();
  }
  function pressBtn(i) {
    const key = M.keys[i]; if (!key) return;
    F.flashBtn(i); needs = true;
    if (M.dial[S.dial].id === 'off') return;
    const mode = modeOf(S, M), d = M.dial[S.dial];
    let ok = true;
    if (key.kind === 'func') { if (d.alt) { S.alt = !S.alt; S.range = -1; stats = null; S.mm = 0; S.hold = false; held = null; } else ok = false; }
    else if (key.kind === 'range') { const n = M.ranges[mode].length; if (n > 1) { S.range = S.range < 0 ? curRange : S.range + 1; if (S.range >= n) S.range = -1; } else ok = false; }
    else if (key.kind === 'minmax') { S.mm = (S.mm + 1) % 4; if (S.mm === 1) stats = null; }
    else if (key.kind === 'hold') { S.hold = !S.hold; held = null; }
    else if (key.kind === 'light') S.light = !S.light;
    blip(ok ? 2100 : 700, ok ? 0.05 : 0.09, 0.03);
    refresh();
  }
  function setJack(j) {
    if (j === 'com') { flash('The black lead stays in COM for every measurement.'); return; }
    if (S.jack === j || !M.jacks.some(x => x.id === j)) return;
    S.jack = j; plugged = false; pluggedAt = performance.now() + (calm ? 0 : 380);
    refresh();
  }
  function setMeter(id) {
    if (id === S.meter || !METERS[id]) return;
    S.meter = id; M = METERS[id];
    S.dial = M.start; S.alt = false; S.range = -1; S.hold = false; S.mm = 0; S.light = false; S.jack = 'v';
    stats = null; held = null; plugged = true; lcdKey = ''; disp = { v: 0, n: 0, key: '' }; knobA = M.angle(S.dial); needle.x = 0; needle.v = 0; eventT = performance.now();
    blip(520, 0.05, 0.04, 'triangle');
    buildPanel(); buildGuide(); refresh();
  }
  /* the leads take a moment to reach a part; the reading waits for them */
  function moveProbes() { contact = false; settling = true; contactAt = performance.now() + (calm ? 0 : 520); }
  function selectPart(id) { if (id === S.part) return; S.part = id; S.pair = 0; moveProbes(); refresh(); }
  /* a three-lead part: which two of its leads the probes are on */
  function setPair(i) { const pp = S.part && PARTS[S.part].pairs; if (!pp) return; i = ((i % pp.length) + pp.length) % pp.length; if (i === S.pair) return; S.pair = i; blip(700, 0.02, 0.04, 'triangle'); moveProbes(); refresh(); }
  function toggleSwap() { S.swap = !S.swap; moveProbes(); refresh(); }
  function toggleSwitch() { S.sw = !S.sw; blip(S.sw ? 900 : 600, 0.025, 0.05, 'triangle'); refresh(); }

  /* ---------- measurement loop ---------- */
  let lcd = { on: false }, lcdKey = '', lastM = null, flashMsg = '', flashUntil = 0, wasWarn = false;
  const ctxNow = () => ({ t: (performance.now() - t0) / 1000, contact, plugged });
  function flash(msg) { flashMsg = msg; flashUntil = performance.now() + 3200; renderHint(); }
  function sampleAnalog(full) {
    const ctx = ctxNow(); ctx.since = (performance.now() - eventT) / 1000;
    const m = measureAnalog(S, ctx, M); lastM = m;
    setTone(false); if (m.warn && !wasWarn) blip(300, 0.12, 0.05, 'sawtooth'); wasWarn = m.warn;
    glowGoal.lamp = m.lamp; glowGoal.led = m.led;
    needle.goal = m.kind === 'off' ? 0 : m.defl; needle.vib = m.vib;
    if (full) {
      const pos = M.dial[S.dial];
      lcd = { on: m.kind !== 'off', analog: true, main: m.read[0], unit: m.read[1], range: pos.group ? `${pos.group} ${pos.short}` : '', arc: pos.arc || '' };
      const k = JSON.stringify(lcd); if (k !== lcdKey) { lcdKey = k; renderReadout(); }
      renderHint();
    }
  }
  function sample(full) {
    if (M.kind === 'analog') return sampleAnalog(full);
    const m = measure(S, ctxNow(), M); lastM = m;
    setTone(m.tone);
    if (m.warn && !wasWarn) { blip(2100, 0.07, 0.03); setTimeout(() => blip(2100, 0.07, 0.03), 130); }
    wasWarn = m.warn;
    glowGoal.lamp = m.lamp; glowGoal.led = m.led;
    if (m.kind === 'off') { lcd = { on: false }; stats = null; }
    else if (full || !lcd.on) {
      const mode = m.mode, multi = M.ranges[mode].length > 1;
      const D = { on: true, light: S.light, hold: S.hold, mm: ['', 'MAX', 'MIN', 'AVG'][S.mm], coupling: COUPLING[mode] || '', cont: mode === 'cont', diode: mode === 'diode', hazard: m.hazard, auto: multi && S.range < 0, manual: multi && S.range >= 0, bar: 0, barOver: false, neg: false, dp: -1, prefix: '', unit: '' };
      const key = [S.dial, S.alt, S.part, S.jack, S.swap, S.sw, contact, plugged].join('|');
      if (key !== disp.key) { disp = { v: 0, n: 0, key }; }
      if (m.kind === 'txt') { D.digits = m.txt; D.auto = D.manual = false; }
      else {
        let shown = Infinity;
        if (m.kind === 'num') {
          const settle = mode === 'cap' ? [0, 0, 0, 1] : [0.62, 0.93, 1], a = settle[Math.min(disp.n, settle.length - 1)];
          disp.v += (m.value - disp.v) * a; disp.n++; shown = disp.v;
          if (S.mm) {
            if (!stats) stats = { max: -Infinity, min: Infinity, sum: 0, n: 0 };
            if (disp.n >= settle.length) { stats.max = Math.max(stats.max, shown); stats.min = Math.min(stats.min, shown); stats.sum += shown; stats.n++; }
            if (stats.n) shown = S.mm === 1 ? stats.max : S.mm === 2 ? stats.min : stats.sum / stats.n;
          }
        } else { disp.n = 0; disp.v = 0; if (S.mm && stats && stats.n) shown = S.mm === 1 ? stats.max : S.mm === 2 ? stats.min : stats.sum / stats.n; }
        const f = format(mode, shown, S.range, M);
        curRange = f.rangeIdx;
        Object.assign(D, { digits: f.digits, dp: f.dp, neg: f.neg, prefix: f.prefix, unit: f.unit, bar: f.over ? 0 : Math.round(f.frac * 60) / 60, barOver: f.over });
      }
      if (S.hold) { if (!held) held = D; lcd = Object.assign({}, held, { light: S.light, hold: true }); } else { held = null; lcd = D; }
    } else if (m.kind === 'num' && !S.hold && !S.mm && lcd.on && !lcd.barOver && lcd.digits && lcd.digits !== 'LEAd') {
      const f = format(m.mode, m.value, curRange, M); lcd.bar = f.over ? 1 : Math.round(f.frac * 60) / 60;
    } else if (S.light !== lcd.light) lcd.light = S.light;
    const k = JSON.stringify(lcd);
    if (k !== lcdKey) { lcdKey = k; needs = true; renderReadout(); }
    renderHint();
  }

  /* ---------- panel ---------- */
  const DC = '<i class="dc" aria-hidden="true"></i>', ACm = '<i class="ac" aria-hidden="true">~</i>';
  const ICON = {
    cont: '<svg viewBox="0 0 22 14" aria-hidden="true"><circle cx="3.5" cy="7" r="1.7" fill="currentColor" stroke="none"/><path d="M7 3.6a5 5 0 0 1 0 6.8M10.6 1.8a8.4 8.4 0 0 1 0 10.4M14.2 .6a11 11 0 0 1 0 12.8"/></svg>',
    diode: '<svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7h20M15 2v10"/><path d="M7 2v10l7.5-5z" fill="currentColor" stroke="none"/></svg>',
    cap: '<svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7h8.2M12.8 7H21M9.2 1.5v11M12.8 1.5v11"/></svg>',
  };
  const symHTML = { off: 'OFF', vac: 'V' + ACm, vdc: 'V' + DC, mv: 'mV' + DC, ohm: 'Ω', cont: ICON.cont, diode: ICON.diode, cap: ICON.cap, temp: '°C', ma: 'mA' + DC, a: 'A' + DC };
  const KEY_ID = { func: 'bFunc', range: 'bRange', minmax: 'bMinMax', hold: 'bHold', light: 'bLight' };
  const strip = $('dialStrip'), jackSeg = $('jackSeg'), meterList = $('meterList');

  METER_ORDER.forEach(id => {
    const m = METERS[id], b = document.createElement('button'); b.type = 'button'; b.className = 'part meter'; b.id = 'meter-' + id;
    b.innerHTML = `<b>${m.model}</b><small>${m.blurb}<br>${m.detail}</small>`;
    b.addEventListener('click', () => { audio(); setMeter(id); }); meterList.appendChild(b);
  });
  /* the dial strip, key row and jack choices all follow the meter */
  function buildPanel() {
    $('markModel').textContent = M.model;
    const n = M.dial.length, grouped = M.kind === 'analog';
    strip.innerHTML = ''; strip.classList.toggle('is-groups', grouped);
    strip.style.gridTemplateColumns = grouped ? '' : `repeat(${n}, minmax(0, 1fr))`;
    let row = strip;
    M.dial.forEach((d, i) => {
      if (grouped && (i === 0 || d.group !== M.dial[i - 1].group)) {
        /* one block per function, captioned, so sixteen positions stay readable */
        const g = document.createElement('div'); g.className = 'grp';
        const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = d.group || ' '; g.appendChild(cap);
        row = document.createElement('div'); row.className = 'grp-row'; g.appendChild(row); strip.appendChild(g);
      }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'detent'; b.id = 'dial-' + d.id; b.innerHTML = `<span>${symHTML[d.id] || d.short}</span>`;
      b.setAttribute('aria-label', d.name + (d.alt ? ', FUNC for ' + d.altName.toLowerCase() : '')); b.title = d.name;
      b.addEventListener('click', () => { audio(); setDial(i); }); row.appendChild(b);
    });
    $('keys').hidden = !M.keys.length;
    jackSeg.innerHTML = '';
    const ins = M.jacks.filter(j => j.id !== 'com');
    ins.forEach(j => {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'jack-' + j.id; b.innerHTML = `<i class="dot" style="background:${j.col}"></i>${M.jackName[j.id]}`;
      b.addEventListener('click', () => { audio(); setJack(j.id); }); jackSeg.appendChild(b);
    });
    $('jackRow').hidden = ins.length < 2;
    $('leadNote').textContent = M.kind === 'analog' ? 'black in COM, red in +' : 'black stays in COM';
  }
  for (const kind of Object.keys(KEY_ID)) $(KEY_ID[kind]).addEventListener('click', () => { audio(); pressBtn(keyIndex(kind)); });
  $('bSwap').addEventListener('click', () => { audio(); toggleSwap(); });
  $('bLift').addEventListener('click', () => { audio(); selectPart(null); });
  $('vSound').addEventListener('click', () => { S.sound = !S.sound; if (!S.sound) setTone(false); else audio(); refresh(); });

  const partList = $('partList');
  PART_ORDER.forEach(id => {
    const p = PARTS[id], b = document.createElement('button'); b.type = 'button'; b.className = 'part'; b.id = 'part-' + id;
    b.innerHTML = `<b>${p.name}</b><small>${p.spec}</small>`;
    b.addEventListener('click', () => { audio(); selectPart(id); }); partList.appendChild(b);
  });

  function readoutText(L) {
    if (!L.on) return { main: '', unit: '', off: true };
    if (L.analog) return { main: (/^[0-9]/.test(L.main) ? '≈ ' : '') + L.main, unit: L.unit, off: false };
    let s = (L.digits || '').split('');
    if (L.dp >= 0) s.splice(L.dp + 1, 0, '.');
    return { main: (L.neg ? '−' : '') + s.join('').trim(), unit: (L.prefix || '') + (L.unit || ''), off: false };
  }
  function renderReadout() {
    const r = readoutText(lcd), el = $('readout');
    el.classList.toggle('is-off', r.off); el.classList.toggle('is-lit', !!(lcd.on && lcd.light)); el.classList.toggle('is-analog', M.kind === 'analog');
    $('roMain').textContent = r.off ? '' : r.main; $('roUnit').textContent = r.unit;
    const flags = [];
    if (lcd.on && lcd.analog) { flags.push(lcd.range); flags.push(lcd.arc === 'Ω' ? 'Ω ARC, RIGHT TO LEFT' : `0–${lcd.arc} SCALE`); }
    else if (lcd.on) { if (lcd.coupling) flags.push(lcd.coupling); if (lcd.auto) flags.push('AUTO'); if (lcd.manual) flags.push('MANUAL'); if (lcd.hold) flags.push('HOLD'); if (lcd.mm) flags.push(lcd.mm); if (lcd.hazard) flags.push('OVER 30 V'); }
    $('roFlags').textContent = r.off ? 'OFF' : flags.join('  ·  ');
    $('h-read').firstElementChild.textContent = M.kind === 'analog' ? 'Needle reads' : 'Display';
  }
  function renderHint() {
    const now = performance.now(), el = $('hint');
    let msg = flashMsg && now < flashUntil ? flashMsg : lastM ? lastM.hint : '';
    if (lastM && lastM.kind !== 'off' && !(flashMsg && now < flashUntil)) {
      if (!plugged) msg = 'Moving the red lead…';
      else if (S.part && !contact) msg = 'Moving the probes…';
      else if (M.kind === 'analog') { /* nothing latched on a needle */ }
      else if (S.hold) msg = 'HOLD is on: the display is frozen. Press HOLD again to release it.';
      else if (S.mm) msg = `Showing the ${['', 'highest', 'lowest', 'average'][S.mm]} reading since MIN MAX was pressed. Press it again to step through MAX, MIN, AVG and back to live.`;
      else if (S.range >= 0 && lastM.kind === 'num' && lcd.barOver) msg = `Over range on the ${rangeLabel(lastM.mode, S.range, M)} range. Press RANGE to step up, or keep pressing to return to AUTO.`;
    }
    if (el.textContent !== msg) el.textContent = msg;
    el.classList.toggle('is-warn', !!(lastM && lastM.warn));
  }
  function refresh() {
    const d = M.dial[S.dial], on = d.id !== 'off', digital = M.kind === 'digital';
    M.dial.forEach((x, i) => { $('dial-' + x.id).setAttribute('aria-pressed', i === S.dial ? 'true' : 'false'); });
    $('dialName').textContent = S.alt && d.alt ? d.altName : d.name;
    if (digital) {
      $('bFunc').disabled = !on || !d.alt; $('bRange').disabled = !on || M.ranges[modeOf(S, M)].length < 2;
      $('bMinMax').disabled = !on; $('bHold').disabled = !on; $('bLight').disabled = !on;
      $('bFunc').setAttribute('aria-pressed', S.alt ? 'true' : 'false'); $('bRange').setAttribute('aria-pressed', S.range >= 0 ? 'true' : 'false');
      $('bMinMax').setAttribute('aria-pressed', S.mm ? 'true' : 'false'); $('bHold').setAttribute('aria-pressed', S.hold ? 'true' : 'false'); $('bLight').setAttribute('aria-pressed', S.light ? 'true' : 'false');
    }
    for (const j of M.jacks) if (j.id !== 'com') $('jack-' + j.id).setAttribute('aria-pressed', S.jack === j.id ? 'true' : 'false');
    $('bSwap').setAttribute('aria-pressed', S.swap ? 'true' : 'false'); $('bLift').disabled = !S.part;
    /* a three-lead part: the pairs of leads to choose from */
    const pp = S.part ? PARTS[S.part] : null, pairs = pp && pp.pairs, seg = $('pairSeg');
    $('pairRow').hidden = !pairs; $('pairNote').hidden = !pairs;
    if (pairs) {
      if (seg.dataset.part !== S.part) {
        seg.dataset.part = S.part; seg.innerHTML = '';
        pairs.forEach((pr, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = pr[0] + '–' + pr[1];
          b.title = LEAD_NAME[pr[0]] + ' and ' + LEAD_NAME[pr[1]]; b.setAttribute('aria-label', b.title);
          b.addEventListener('click', () => { audio(); setPair(i); }); seg.appendChild(b);
        });
      }
      Array.from(seg.children).forEach((b, i) => b.setAttribute('aria-pressed', i === S.pair ? 'true' : 'false'));
      const lr = probed(S, pp);
      $('pairNote').textContent = `Red probe on the ${LEAD_NAME[lr[0]]}, black on the ${LEAD_NAME[lr[1]]}.`;
    }
    $('secRead').hidden = !S.part;      /* the reading and its explanation show once a part is being probed */
    PART_ORDER.forEach(id => { $('part-' + id).setAttribute('aria-pressed', S.part === id ? 'true' : 'false'); });
    METER_ORDER.forEach(id => { $('meter-' + id).setAttribute('aria-pressed', S.meter === id ? 'true' : 'false'); });
    $('vSound').setAttribute('aria-pressed', S.sound ? 'true' : 'false'); $('vSound').textContent = S.sound ? 'Sound on' : 'Sound off';
    $('vGuide').setAttribute('aria-pressed', S.guide ? 'true' : 'false'); $('vGuide').textContent = S.guide ? 'Back to the bench' : 'Explain the parts';
    $('app').classList.toggle('is-guide', S.guide); $('how').hidden = S.guide; card.hidden = !S.guide;
    sample(true); needs = true;
  }

  /* ---------- the labeled diagram ---------- */
  const guideList = $('guideList'), card = $('guideCard');
  function buildGuide() {
    guideItems = S.guide ? M.guide() : []; guideSel = null;
    guideList.innerHTML = '';
    guideItems.forEach(it => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gitem'; b.id = 'guide-' + it.id;
      b.innerHTML = `<b></b><span></span>`; b.firstChild.textContent = it.name; b.lastChild.textContent = it.text;
      b.addEventListener('click', () => selectGuide(guideSel === it.id ? null : it.id, true)); guideList.appendChild(b);
    });
    $('guideTitle').textContent = `${M.model}: ${guideItems.length} parts`;
    renderGuide();
  }
  function renderGuide() {
    const it = guideItems.find(x => x.id === guideSel);
    card.hidden = !S.guide;
    $('gcName').textContent = it ? it.name : 'What each part does';
    $('gcText').textContent = it ? it.text : 'Click a label, or the part itself, to read what it does. The full list is in the panel.';
    guideItems.forEach(x => { const b = $('guide-' + x.id); if (b) b.setAttribute('aria-pressed', x.id === guideSel ? 'true' : 'false'); });
  }
  function selectGuide(id, fromList) {
    guideSel = id; renderGuide(); needs = true;
    const b = id && $('guide-' + id);
    if (b && !fromList && $('panel').scrollHeight > $('panel').clientHeight + 4) b.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  function setGuide(on) {
    if (!!on === S.guide) return;
    S.guide = !!on; tipEl.hidden = true; F.setHover(null); F.setGuideHot(null);
    buildGuide(); refresh();
  }
  /* which callout a point on the meter belongs to */
  function guideIdFor(h) {
    if (!h) return null;
    const an = M.kind === 'analog';
    if (h.kind === 'guide') return h.id;
    if (h.kind === 'btn') return M.keys[h.i].kind;
    if (h.kind === 'knob') return an ? 'switch' : 'dial';
    if (h.kind === 'legend') { const p = M.dial[h.i]; return an ? p.fn : p.id; }
    if (h.kind === 'jack') return 'j' + h.j;
    if (h.kind === 'screen') return an ? 'scale' : 'display';
    if (h.kind === 'boot') return an ? 'case' : 'boot';
    return null;
  }
  $('vGuide').addEventListener('click', () => { audio(); setGuide(!S.guide); });

  /* ---------- pointer input on the drawing ---------- */
  const BTN_TIP = { func: 'FUNC: the orange alternate function', range: 'RANGE: step through manual ranges', minmax: 'MIN MAX: highest, lowest, average', hold: 'HOLD: freeze the display', light: 'LIGHT: display backlight' };
  const JACK_TIP = { a: '10 A input: click to move the red lead here', ma: 'mA input, 400 mA max: click to move the red lead here', com: 'COM: the black lead lives here', v: 'VΩ input: click to move the red lead here' };
  function tipFor(h) {
    if (!h) return '';
    if (h.kind === 'knob') return 'Dial: drag to turn, click to step';
    if (h.kind === 'btn') return BTN_TIP[M.keys[h.i].kind];
    if (h.kind === 'jack') return JACK_TIP[h.j];
    if (h.kind === 'plugRed') return M.kind === 'analog' ? 'Red lead, in the + terminal' : 'Red lead: click a jack to move it';
    if (h.kind === 'legend') { const d = M.dial[h.i]; return d.name + (d.alt ? ' (FUNC: ' + d.altName.toLowerCase() + ')' : ''); }
    if (h.kind === 'part') return S.part === h.id ? (h.id === 'sw' ? 'Click to flip the switch' : PARTS[h.id].pairs ? 'Click to move the probes to the next pair of leads' : '') : `${PARTS[h.id].name}: click to probe it`;
    if (h.kind === 'dock') return S.part ? 'Click to lift the probes off' : '';
    return '';
  }
  function click(h, e) {
    if (!h) return;
    if (h.kind === 'knob') setDial((S.dial + (e.shiftKey || e.altKey ? M.dial.length - 1 : 1)) % M.dial.length);
    else if (h.kind === 'legend') setDial(h.i);
    else if (h.kind === 'btn') pressBtn(h.i);
    else if (h.kind === 'jack') setJack(h.j);
    else if (h.kind === 'plugRed') { if (M.kind !== 'analog') flash('Click another jack to move the red lead.'); }
    else if (h.kind === 'part') { if (S.part === h.id) { if (h.id === 'sw') toggleSwitch(); else if (PARTS[h.id].pairs) setPair(S.pair + 1); } else selectPart(h.id); }
    else if (h.kind === 'dock') selectPart(null);
  }
  const tipEl = $('tip');
  let press = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    audio(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    const p = pos(e); press = { h: F.hit(p.x, p.y), x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false, id: e.pointerId }; tipEl.hidden = true;
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e);
    if (press && press.id === e.pointerId) {
      if (!press.moved && Math.hypot(p.x - press.x, p.y - press.y) > 5) press.moved = true;
      /* the meter is moved by its case (anywhere on it that is not a control); the empty bench pans a zoomed view */
      const onCase = !!press.h && ['face', 'boot', 'screen'].includes(press.h.kind);
      if (press.moved && onCase && !S.guide && e.pointerType !== 'touch') { F.moveMeter(p.x - press.lx, p.y - press.ly); press.lx = p.x; press.ly = p.y; cv.style.cursor = 'grabbing'; needs = true; showZoom(); return; }
      const bg = !press.h || onCase;
      if (press.moved && bg && e.pointerType !== 'touch' && F.zoom() !== 1) { F.panBy(p.x - press.lx, p.y - press.ly); press.lx = p.x; press.ly = p.y; cv.style.cursor = 'grabbing'; needs = true; return; }
      if (!S.guide && press.moved && press.h && press.h.kind === 'knob') { const fp = F.facePoint(p.x, p.y); if (dialRadius(fp) > 0.45) setDial(nearestPos(M, fp[0], fp[1])); }
      return;
    }
    if (e.pointerType === 'touch') return;
    if (S.guide) { const id = guideIdFor(F.hit(p.x, p.y)); if (F.setGuideHot(id)) needs = true; cv.style.cursor = id ? 'pointer' : 'default'; return; }
    const h = F.hit(p.x, p.y), t = tipFor(h);
    if (F.setHover(h)) needs = true;
    cv.style.cursor = t ? 'pointer' : h && ['face', 'boot', 'screen'].includes(h.kind) ? 'grab' : 'default';
    if (t) { tipEl.textContent = t; tipEl.hidden = false; tipEl.style.left = clamp(p.x + 16, 8, stage.clientWidth - tipEl.offsetWidth - 8) + 'px'; tipEl.style.top = (p.y + 20) + 'px'; } else tipEl.hidden = true;
  });
  const up = e => { if (press && press.id === e.pointerId) { if (!press.moved && e.type === 'pointerup') { if (S.guide) { const id = guideIdFor(press.h); selectGuide(id === guideSel ? null : id); } else click(press.h, e); } press = null; } };
  /* scroll wheel zooms about the pointer; drag the background to move around once zoomed */
  const showZoom = () => { const z = F.zoom(); $('vZoom').hidden = z === 1 && !F.moved(); $('vZoom').textContent = z === 1 ? 'Reset view' : `Reset view (${Math.round(z * 100)}%)`; };
  cv.addEventListener('wheel', e => {
    e.preventDefault(); const p = pos(e);
    if (F.zoomAt(p.x, p.y, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)))) { tipEl.hidden = true; needs = true; showZoom(); }
  }, { passive: false });
  $('vZoom').addEventListener('click', () => { F.resetView(); needs = true; showZoom(); });
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { if (F.setHover(null)) needs = true; if (F.setGuideHot(null)) needs = true; tipEl.hidden = true; });

  /* keyboard */
  const onKey = e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !alive || !host.isConnected) return;
    const ae = document.activeElement, free = !ae || ae === document.body || ae.id === 'view';
    if (!(ae === host || free)) return;
    if (document.querySelector('.modal, .egc-float') || document.body.classList.contains('drawer-open')) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const k = e.key.toLowerCase(); let used = true;
    if (k === 'arrowright') setDial(S.dial + 1); else if (k === 'arrowleft') setDial(S.dial - 1);
    else if (k === 'f') pressBtn(keyIndex('func')); else if (k === 'r') pressBtn(keyIndex('range')); else if (k === 'm') pressBtn(keyIndex('minmax')); else if (k === 'h') pressBtn(keyIndex('hold')); else if (k === 'l') pressBtn(keyIndex('light'));
    else if (k === 'g') setGuide(!S.guide); else if (k === 'escape' && S.guide) setGuide(false);
    else if (k === 's') toggleSwap(); else if (k === 'p') setPair(S.pair + 1); else if (k === '0') selectPart(null);
    else if (k >= '1' && k <= '9') selectPart(PART_ORDER[+k - 1]);
    else used = false;
    if (used) { audio(); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);

  /* ---------- frame loop ---------- */
  const glowGoal = { lamp: 0, led: 0 }, glow = { lamp: 0, led: 0 };
  const needle = { x: 0, v: 0, goal: 0, vib: 0, shown: 0 };
  let knobA = M.angle(S.dial), leverA = -24, last = performance.now(), lastDigits = 0, lastBar = 0;
  /* the site's colors for the bench, read from the page and looked at again now and then (a theme change) */
  let theme = { bg: '#1a2027', ink: '#e7e3d8', muted: '#a3a59f' };
  function readTheme() {
    const cs = getComputedStyle(host), v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
    const t = { bg: v('--c-sim-bg', v('--bg', '#1a2027')), ink: v('--ink', '#e7e3d8'), muted: v('--muted', '#a3a59f') };
    if (t.bg !== theme.bg || t.ink !== theme.ink || t.muted !== theme.muted) { theme = t; needs = true; }
  }
  readTheme();
  const themer = setInterval(readTheme, 500);
  const F = makeFlat(cv, { theme: () => theme, S, M: () => M, calm, glow, guideItems: () => guideItems, guideSel: () => guideSel, lcd: () => lcd, lcdKey: () => lcdKey, knob: () => knobA, lever: () => leverA, needle: () => needle.shown });
  function frame(now) {
    if (!alive) return;
    if (!host.isConnected) return destroy();
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    let kd = M.angle(S.dial) - knobA; if (M.wrap) kd = (((kd % 360) + 540) % 360) - 180;
    const la = S.sw ? -24 : 24;
    if (Math.abs(kd) > 0.05) { knobA += kd * (calm ? 1 : 1 - Math.exp(-dt * 26)); needs = true; } else knobA += kd;
    if (Math.abs(la - leverA) > 0.05) { leverA += (la - leverA) * (calm ? 1 : 1 - Math.exp(-dt * 30)); needs = true; } else leverA = la;
    for (const g of ['lamp', 'led']) { const d = glowGoal[g] - glow[g]; if (Math.abs(d) > 0.003) { glow[g] += d * (1 - Math.exp(-dt * (d > 0 ? 9 : 5))); needs = true; } else glow[g] = glowGoal[g]; }
    const t = performance.now();
    if (!plugged && t >= pluggedAt) { plugged = true; blip(260, 0.04, 0.05, 'triangle'); sample(true); }
    if (settling && t >= contactAt) { settling = false; contact = !!S.part; eventT = t; if (contact) blip(190, 0.03, 0.04, 'triangle'); sample(true); }
    if (M.kind === 'analog') {
      /* a damped moving-coil movement: it overshoots a little, and bounces off the end stops */
      if (now - lastDigits >= 250) { lastDigits = now; lastBar = now; sample(true); } else if (now - lastBar >= 50) { lastBar = now; sample(false); }
      const goal = clamp(needle.goal, -0.4, 1.6), w = 2 * Math.PI * 2.5, z = 0.6;
      if (calm) { needle.x = clamp(goal, -0.055, 1.085); needle.v = 0; }
      else for (let i = 0, h = dt / 6; i < 6; i++) {
        needle.v += (w * w * (goal - needle.x) - 2 * z * w * needle.v) * h; needle.x += needle.v * h;
        if (needle.x > 1.085) { needle.x = 1.085; needle.v = -0.25 * Math.abs(needle.v); } else if (needle.x < -0.055) { needle.x = -0.055; needle.v = 0.25 * Math.abs(needle.v); }
      }
      const shown = needle.x + (needle.vib && !calm ? 0.0045 * Math.sin(now * 0.21) : 0);
      if (Math.abs(shown - needle.shown) > 0.0004) { needle.shown = shown; needs = true; }
    } else if (now - lastDigits >= 250) { lastDigits = now; lastBar = now; sample(true); } else if (now - lastBar >= 100) { lastBar = now; sample(false); }
    if (F.resize()) { needs = true; showZoom(); }
    if (needs) needs = F.draw(now);
    raf = requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  function start(saved) {
    if (saved && saved.S) for (const k of Object.keys(S)) if (k in saved.S) S[k] = saved.S[k];
    /* the bench starts clear: a part comes out only when it is picked (or asked for in the params) */
    if (!(params && typeof params === 'object' && params.part && PARTS[params.part])) S.part = null;
    if (!(S.part && PARTS[S.part].pairs && PARTS[S.part].pairs[S.pair])) S.pair = 0;
    if (!METERS[S.meter]) S.meter = 'w60';
    M = METERS[S.meter]; if (!M.dial[S.dial]) S.dial = M.start; if (!M.jacks.some(j => j.id === S.jack)) S.jack = 'v';
    contact = !!S.part; knobA = M.angle(S.dial); leverA = S.sw ? -24 : 24;
    buildPanel(); buildGuide();
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('600 20px "Barlow Condensed"'), document.fonts.load('700 20px "Barlow Condensed"')]).then(() => { F.redrawFace(); needs = true; }).catch(() => {});
    }
    refresh();
    raf = requestAnimationFrame(frame);
  }
  /* the last set-up is kept for the next visit (this browser only) */
  const KEY = 'eo-multimeter-bench';
  let savedAt = '';
  function save() {
    const s = JSON.stringify({ S });
    if (s === savedAt) return; savedAt = s;
    try { localStorage.setItem(KEY, s); } catch (e) { /* storage refused */ }
  }
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  if (params && typeof params === 'object') saved = { S: Object.assign({}, saved.S || {}, params) };
  if (saved.S) saved.S.guide = !!(params && params.guide);
  const saver = setInterval(save, 1500);
  function destroy() {
    if (!alive) return; alive = false;
    cancelAnimationFrame(raf); clearInterval(saver); clearInterval(themer); save();
    window.removeEventListener('keydown', onKey);
    setTone(false);
    try { if (AC) AC.close(); } catch (e) { /* ignore */ }
    AC = null;
    host.remove();
  }
  start(saved);
  host.__bench = { S, setDial, pressBtn, setJack, setMeter, setGuide, selectGuide, selectPart, toggleSwap, toggleSwitch, flat: F, needle, get guideSel() { return guideSel; }, get lcd() { return lcd; }, get reading() { return lastM; } };
  return {
    state: () => Object.assign({}, S),
    set(patch) { if (!patch) return; if (patch.meter && patch.meter !== S.meter && METERS[patch.meter]) setMeter(patch.meter); if ('guide' in patch) setGuide(patch.guide); if ('part' in patch) selectPart(patch.part); if (typeof patch.pair === 'number') setPair(patch.pair); if (typeof patch.dial === 'number') setDial(patch.dial); },
    destroy,
  };

  }

  window.MultimeterBench = { mount: mount };
  if (!EL || !EL.sim) return;
  if (EL.icons && !EL.icons.meter) EL.icons.meter = '<rect x="6" y="2" width="12" height="20" rx="2.5"/><rect x="8.5" y="4.5" width="7" height="4" rx=".8"/><circle cx="12" cy="14" r="3"/><path d="M12 14l1.6-2.2M9.5 19.5h.01M14.5 19.5h.01"/>';

  EL.sim('multimeter-bench', {
    title: 'Multimeter bench',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'A digital and an analog multimeter to practice on. Turn the dial, put the red lead in the right jack, touch the probes to a battery, an outlet, a resistor, an LED, a Zener diode, a transistor, a MOSFET, a capacitor or a thermocouple, and read the display or the needle.',
    howto:
      '**Pick a meter:** the W-60 is a digital handheld with auto-ranging; the A-20 is an analog meter with a needle and one range for each dial position.\n\n' +
      '**Measure:** pick a part under *On the bench* in the panel: it is laid beside the meter with the probes on it, and the panel then shows the reading with a note on what it means. Then turn the dial (click a legend, drag the knob, or use the dial strip in the panel). On the digital meter, move the red lead to the **mA** or **10 A** jack for current, and back to **VΩ** for everything else. The note under the display says what the reading means, or what is set up wrong.\n\n' +
      '**Buttons on the digital meter:** FUNC picks the orange alternate function of a dial position, RANGE steps through manual ranges, MIN MAX keeps the highest, lowest and average, HOLD freezes the display, LIGHT is the backlight.\n\n' +
      '**Explain the parts:** turns the drawing into a labeled diagram. Click a label, or the part itself, to read what it does.\n\n' +
      '**Move and zoom:** drag the meter by its case to put it anywhere on the bench. Scroll the mouse wheel over the drawing to zoom in and out, and drag the empty bench to move around. **Reset view** puts everything back.\n\n' +
      '**Keys:** ← → turn the dial · F R M H L press the buttons · S swaps the probes · P moves the probes to the next pair of leads · 1–9 pick a part · 0 lifts the probes · G explains the parts.\n\n' +
      '**Transistor and MOSFET:** these have three leads, so choose which two the probes touch with **Probes on** in the panel (or click the part), and use **Swap probes** to turn them around. The diode position shows which junctions conduct.\n\n' +
      'The readings are simulated. Check real work with a real meter.',
    defaults: {},
    create(root, params) {
      return mount(root, params);
    },
  });
})();
