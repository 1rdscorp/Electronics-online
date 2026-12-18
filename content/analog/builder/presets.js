/* Analog circuit builder: the built-in example circuits (plain data, circuit format v1; see circuit.js).
 * Other packs can add more with EL.analogBuilder.addPreset(id, {title, description, group, circuit}).
 * Coordinates are grid units of 20 px; a part's x, y is its first pin, rot is quarter turns clockwise
 * (rot 1 = the part runs down from its first pin). Runs in node too (tools/analog-sim-check.js).
 */
(function () {
  'use strict';
  const root = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
  const AB = root.EL.analogBuilder;

  /* ---------------------------------------------------------------- a short notation */
  const part = (type) => (id, x, y, rot, o) => Object.assign({ id, type, x, y }, rot ? { rot } : {}, o || {});
  const valued = (type) => (id, x, y, rot, value, o) => Object.assign({ id, type, x, y }, rot ? { rot } : {}, { value }, o || {});
  const R = valued('R'), C = valued('C'), L = valued('L'), VDC = valued('VDC'), RAIL = valued('RAIL'), ZENER = valued('ZENER'), IDC = valued('IDC');
  const POT = (id, x, y, rot, value, pos, o) => Object.assign({ id, type: 'POT', x, y }, rot ? { rot } : {}, { value, pos }, o || {});
  const VAC = (id, x, y, rot, value, freq, o) => Object.assign({ id, type: 'VAC', x, y }, rot ? { rot } : {}, { value, freq }, o || {});
  const VSIG = (id, x, y, rot, wave, value, freq, o) => Object.assign({ id, type: 'VSIG', x, y }, rot ? { rot } : {}, { wave, value, freq }, o || {});
  const GND = (id, x, y) => ({ id, type: 'GND', x, y });
  const D = part('D'), LED = part('LED'), SCHOTTKY = part('SCHOTTKY'), SW = part('SW'), SW2 = part('SW2'), PB = part('PB'), LAMP = part('LAMP');
  const NPN = part('NPN'), PNP = part('PNP'), NMOS = part('NMOS'), OPAMP = part('OPAMP'), COMP = part('COMP'), NE555 = part('NE555'), XFMR = part('XFMR');
  const VM = part('VM'), AM = part('AM');
  const PROBE = (id, x, y, label, o) => Object.assign({ id, type: 'PROBE', x, y, label }, o || {});
  const NOTE = (id, x, y, text) => ({ id, type: 'NOTE', x, y, text });
  /** A wire through the points given as a flat list: w(4, 4, 12, 4, 12, 8). */
  const w = (...a) => {
    const pts = [];
    for (let i = 0; i + 1 < a.length; i += 2) pts.push([a[i], a[i + 1]]);
    return pts;
  };
  const add = (id, group, title, description, parts, wires, extra) =>
    AB.addPreset(id, { title, description, group, circuit: Object.assign({ v: 1, name: title, parts, wires }, extra || {}) });

  /* ================================================================ Basics */
  add('ohms-law', 'Basics', 'Ohm’s law',
    'A battery, a resistor and two meters: I = V / R. With 9 V across 1 kΩ the ammeter reads 9 mA. Change the voltage or the resistance and predict the new current before you look.',
    [
      VDC('V1', 6, 6, 1, 9),
      AM('AM1', 8, 4, 0),
      R('R1', 16, 4, 1, 1000),
      VM('VM1', 22, 4, 1),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 22, 4), w(16, 8, 22, 8), w(16, 8, 16, 12, 6, 12, 6, 10)]);

  add('voltage-divider', 'Basics', 'Voltage divider',
    'Two resistors share the supply in proportion to their resistances: 12 V across 10 kΩ and 4.7 kΩ leaves 3.84 V on the lower one. Select a resistor and change its value to see the output move.',
    [
      VDC('V1', 6, 6, 1, 12),
      R('R1', 14, 4, 1, 10000), R('R2', 14, 8, 1, 4700),
      VM('VM1', 20, 8, 1),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 14, 4), w(6, 10, 6, 12, 14, 12), w(14, 8, 20, 8), w(14, 12, 20, 12)]);

  add('loaded-divider', 'Basics', 'Loaded divider with a pot',
    'A potentiometer is a divider you can adjust: select it and drag its slider. With the switch open the output follows the slider. Close the switch and the 10 kΩ load pulls the output down, because the load is in parallel with the lower part of the pot.',
    [
      VDC('V1', 6, 6, 1, 12),
      POT('P1', 12, 4, 1, 10000, 0.5),
      VM('VM1', 16, 6, 1),
      SW('S1', 18, 6, 0, { closed: false }),
      R('R1', 24, 6, 1, 10000),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 12, 4), w(13, 6, 18, 6), w(22, 6, 24, 6), w(6, 10, 6, 12, 24, 12, 24, 10), w(12, 8, 12, 12), w(16, 10, 16, 12)]);

  add('series-parallel', 'Basics', 'Series-parallel network',
    'R2 and R3 are in parallel (together 1.32 kΩ) and that pair is in series with R1, so the 12 V divides into 5.17 V across R1 and 6.83 V across the pair. Watch the current split at the junction: more of it takes the smaller resistor.',
    [
      VDC('V1', 6, 6, 1, 12),
      R('R1', 8, 4, 0, 1000),
      R('R2', 16, 4, 1, 2200), R('R3', 22, 4, 1, 3300),
      VM('VM1', 28, 4, 1),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 28, 4), w(6, 10, 6, 12, 28, 12, 28, 8), w(16, 8, 16, 12), w(22, 8, 22, 12)]);

  add('wheatstone', 'Basics', 'Wheatstone bridge',
    'Two dividers side by side, with a voltmeter between their middles. The bridge is balanced, and the meter reads zero, when R1 / R2 = R3 / R4. Here R4 is 2.7 kΩ and the meter shows −0.38 V: change R4 to 2.2 kΩ to balance it.',
    [
      VDC('V1', 6, 6, 1, 9),
      R('R1', 14, 4, 1, 1000), R('R2', 14, 8, 1, 2200),
      R('R3', 24, 4, 1, 1000), R('R4', 24, 8, 1, 2700),
      VM('VM1', 17, 8, 0),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 24, 4), w(6, 10, 6, 12, 24, 12), w(14, 8, 17, 8), w(21, 8, 24, 8)]);

  add('current-divider', 'Basics', 'Current divider',
    'A 10 mA current source feeds two resistors in parallel. The current divides in inverse proportion to the resistances: 7.67 mA through the 1 kΩ and 2.33 mA through the 3.3 kΩ. Both have the same 7.67 V across them.',
    [
      IDC('I1', 6, 10, 3, 0.01),
      AM('AM1', 14, 4, 1), R('R1', 14, 8, 1, 1000),
      AM('AM2', 22, 4, 1), R('R2', 22, 8, 1, 3300),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 22, 4), w(6, 10, 6, 12, 22, 12)]);

  /* ================================================================ Capacitors and inductors */
  add('rc-charge', 'Capacitors and inductors', 'RC charge and discharge',
    'Click the changeover switch to charge the capacitor through R1, then click it again to discharge it. With 4.7 kΩ and 220 µF the time constant is about 1 s: after one time constant the capacitor has reached 63 % of the supply.',
    [
      VDC('V1', 6, 6, 1, 9),
      SW2('S1', 14, 5, 0, { flip: true, pos: 1 }),
      R('R1', 14, 5, 0, 4700),
      C('C1', 20, 5, 1, 220e-6, { scope: 'v' }),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 10, 4), w(10, 6, 10, 12), w(18, 5, 20, 5), w(20, 9, 20, 12, 6, 12, 6, 10)],
    { speed: 1 });

  add('rc-low-pass', 'Capacitors and inductors', 'RC low-pass filter',
    'A 1 kΩ resistor and a 100 nF capacitor pass low frequencies and cut high ones. The cut-off is at 1.59 kHz, where the output is 3 dB down and 45° behind. Change the generator frequency and compare the two traces, or read the whole response on the Bode plot.',
    [
      VSIG('V1', 6, 6, 1, 'sine', 1, 1000),
      R('R1', 10, 4, 0, 1000),
      C('C1', 18, 4, 1, 100e-9),
      PROBE('PR1', 8, 4, 'in'), PROBE('PR2', 16, 4, 'out'),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 10, 4), w(14, 4, 18, 4), w(18, 8, 18, 10, 6, 10)]);

  add('rc-high-pass', 'Capacitors and inductors', 'RC high-pass filter',
    'Swap the two parts of the low-pass filter and it passes high frequencies instead: the capacitor blocks slow changes. The cut-off is again 1.59 kHz, but here the output leads the input. Lower the generator frequency and watch the output shrink.',
    [
      VSIG('V1', 6, 6, 1, 'sine', 1, 1000),
      C('C1', 10, 4, 0, 100e-9),
      R('R1', 18, 4, 1, 1000),
      PROBE('PR1', 8, 4, 'in'), PROBE('PR2', 16, 4, 'out'),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 10, 4), w(14, 4, 18, 4), w(18, 8, 18, 10, 6, 10)]);

  add('rl-rise', 'Capacitors and inductors', 'RL current rise',
    'An inductor resists a change of current. Click the switch: the current climbs toward 12 V / 47 Ω = 255 mA with a time constant L / R = 10 ms. Click it again and the current dies away at the same rate through R1.',
    [
      VDC('V1', 6, 6, 1, 12),
      SW2('S1', 14, 5, 0, { flip: true, pos: 1 }),
      R('R1', 14, 5, 0, 47, { rating: 5 }),
      L('L1', 20, 5, 1, 0.47, { scope: 'i' }),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 10, 4), w(10, 6, 10, 12), w(18, 5, 20, 5), w(20, 9, 20, 12, 6, 12, 6, 10)]);

  add('rlc-ringing', 'Capacitors and inductors', 'Series RLC ringing',
    'Each edge of the square wave kicks the inductor and capacitor, and energy swings between them at 5.03 kHz until the 47 Ω resistor has used it up. Make R1 larger (try 680 Ω) and the ringing disappears: the circuit is then critically damped.',
    [
      VSIG('V1', 6, 6, 1, 'square', 1, 250),
      R('R1', 8, 4, 0, 47),
      L('L1', 14, 4, 0, 0.01),
      C('C1', 20, 4, 1, 100e-9),
      PROBE('PR1', 7, 4, 'in', { flip: true }), PROBE('PR2', 19, 4, 'out', { flip: true }),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 14, 4), w(18, 4, 20, 4), w(20, 8, 20, 10, 6, 10)],
    { speed: 0.001, tdiv: 0.0002 });

  add('parallel-resonance', 'Capacitors and inductors', 'Parallel resonance',
    'An inductor and a capacitor in parallel look like a very high resistance at one frequency, 1 / (2π√(LC)) = 5.03 kHz, so the output peaks there. Open the Bode plot to see the peak, then move the generator frequency away from it and watch the output fall.',
    [
      VSIG('V1', 6, 6, 1, 'sine', 1, 5000),
      R('R1', 8, 4, 0, 1000),
      L('L1', 16, 4, 1, 0.01),
      C('C1', 22, 4, 1, 100e-9),
      PROBE('PR1', 7, 4, 'in', { flip: true }), PROBE('PR2', 19, 4, 'out'),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 22, 4), w(16, 8, 16, 10), w(22, 8, 22, 10, 6, 10)]);

  /* ================================================================ Diodes */
  add('led-resistor', 'Diodes', 'LED with a series resistor',
    'The resistor takes up the supply voltage the LED does not need and so sets the current: (9 V − 1.8 V) / 470 Ω is about 15 mA. Make the resistor smaller and watch the current rise; below about 240 Ω the LED is over its 30 mA limit.',
    [
      VDC('V1', 6, 6, 1, 9),
      R('R1', 8, 4, 0, 470),
      AM('AM1', 14, 4, 0),
      LED('LED1', 20, 5, 1, { color: 'red' }),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 14, 4), w(18, 4, 20, 4, 20, 5), w(20, 9, 20, 12, 6, 12, 6, 10)]);

  add('half-wave', 'Diodes', 'Half-wave rectifier',
    'The source is a 12 V RMS, 60 Hz transformer secondary (17 V peak). The diode lets current through only while its anode is positive, so the load sees one pulse per cycle, each about 0.7 V lower than the input peak. Turn the diode around to keep the negative halves instead.',
    [
      VAC('V1', 6, 6, 1, 17, 60),
      D('D1', 10, 4, 0, { model: 'rectifier' }),
      R('R1', 18, 4, 1, 1000),
      PROBE('PR1', 8, 4, 'in'), PROBE('PR2', 16, 4, 'out'),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 10, 4), w(14, 4, 18, 4), w(18, 8, 18, 10, 6, 10)]);

  add('bridge-rectifier', 'Diodes', 'Bridge rectifier with smoothing',
    'Four diodes steer both halves of the 12 V RMS, 60 Hz supply the same way through the load, and the capacitor fills in the gaps between the peaks. What is left is a ripple of about 1 V at 120 Hz on top of 15 V. Make C1 larger, or the load resistance larger, and the ripple shrinks.',
    [
      VAC('V1', 13, 9, 0, 17, 60),
      D('D1', 10, 5, 0, { model: 'rectifier' }), D('D2', 20, 5, 2, { model: 'rectifier' }),
      D('D3', 14, 13, 2, { model: 'rectifier', labelFlip: true }), D('D4', 16, 13, 0, { model: 'rectifier', labelFlip: true }),
      C('C1', 24, 7, 1, 100e-6),
      R('R1', 28, 7, 1, 1000),
      PROBE('PR1', 26, 3, 'out'),
      GND('G1', 15, 15),
    ],
    [w(10, 5, 10, 13), w(20, 5, 20, 13), w(10, 9, 13, 9), w(17, 9, 20, 9), w(14, 5, 16, 5), w(14, 13, 16, 13),
      w(15, 5, 15, 3, 28, 3, 28, 7), w(24, 3, 24, 7), w(15, 13, 15, 15, 28, 15, 28, 11), w(24, 11, 24, 15)]);

  add('zener-regulator', 'Diodes', 'Zener regulator',
    'A Zener diode connected backward holds close to its rated 5.1 V across itself (5.2 V here) once enough current flows, so the load sees a steady voltage while R1 drops the rest. Change V1 between 9 V and 15 V: the output hardly moves. Make the load much smaller (100 Ω) and regulation is lost.',
    [
      VDC('V1', 6, 6, 1, 12),
      R('R1', 8, 4, 0, 220, { rating: 0.5 }),
      ZENER('D1', 16, 8, 3, 5.1),
      R('R2', 22, 4, 1, 1000),
      VM('VM1', 28, 4, 1),
      GND('G1', 6, 12),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 28, 4), w(6, 10, 6, 12, 28, 12, 28, 8), w(16, 8, 16, 12), w(22, 8, 22, 12)]);

  add('clipper', 'Diodes', 'Diode clipper',
    'Two diodes back to back limit the output to about ±0.65 V: whichever way the input swings, one of them conducts and R1 drops the rest. Lower the generator amplitude below 0.5 V and the signal passes untouched.',
    [
      VSIG('V1', 6, 6, 1, 'sine', 5, 1000),
      R('R1', 8, 4, 0, 1000),
      D('D1', 16, 4, 1), D('D2', 20, 8, 3),
      PROBE('PR1', 7, 4, 'in', { flip: true }), PROBE('PR2', 18, 4, 'out'),
      GND('G1', 6, 10),
    ],
    [w(6, 6, 6, 4, 8, 4), w(12, 4, 20, 4), w(16, 8, 16, 10), w(20, 8, 20, 10, 6, 10)]);

  /* ================================================================ Transistors */
  add('bjt-switch', 'Transistors', 'Transistor switch',
    'A small base current switches a larger collector current. Click the switch: 0.43 mA through the 10 kΩ base resistor saturates the transistor and about 12 mA lights the LED. Hover over the transistor to see its region change from cut off to saturated.',
    [
      VDC('V1', 2, 6, 1, 5),
      SW('S1', 6, 8, 0, { closed: false }),
      R('R1', 12, 8, 0, 10000),
      R('R2', 12, 2, 0, 220),
      LED('LED1', 20, 2, 1, { color: 'green' }),
      NPN('Q1', 18, 8, 0),
      GND('G1', 2, 12),
    ],
    [w(2, 6, 2, 2, 12, 2), w(16, 2, 20, 2), w(6, 2, 6, 8), w(10, 8, 12, 8), w(16, 8, 18, 8), w(20, 10, 20, 12), w(2, 10, 2, 12, 20, 12)]);

  add('ce-amplifier', 'Transistors', 'Common-emitter amplifier',
    'R1 and R2 bias the base at about 2 V, which sets 1.3 mA through the transistor and leaves the collector near 7.6 V. The 100 mV input comes out about 2.4 times larger and upside down. Connect a 100 µF capacitor across R4 and the gain jumps to over 100.',
    [
      VSIG('V1', 4, 10, 1, 'sine', 0.1, 1000),
      C('C1', 6, 8, 0, 10e-6),
      R('R1', 12, 4, 1, 47000, { labelFlip: true }), R('R2', 12, 8, 1, 10000, { labelFlip: true }),
      R('R3', 20, 2, 1, 3300), R('R4', 20, 10, 1, 1000),
      NPN('Q1', 18, 8, 0),
      C('C2', 23, 6, 0, 10e-6),
      R('R5', 29, 6, 1, 10000),
      RAIL('V2', 16, 2, 0, 12),
      PROBE('PR1', 5, 8, 'in', { flip: true }), PROBE('PR2', 28, 6, 'out'),
      GND('G1', 16, 14),
    ],
    [w(4, 10, 4, 8, 6, 8), w(10, 8, 18, 8), w(12, 4, 12, 2, 20, 2), w(12, 12, 12, 14, 29, 14, 29, 10), w(4, 14, 12, 14), w(20, 6, 23, 6), w(27, 6, 29, 6)]);

  add('emitter-follower', 'Transistors', 'Emitter follower',
    'The emitter follows the base, about 0.65 V below it, so the voltage gain is just under 1. What the stage adds is current: it can drive the 1 kΩ load while taking very little from the source. Compare the two traces: same size, same way up. Then raise the input to 2 V peak: the bottom of the output flattens, because the stage runs out of emitter current to pull the load down.',
    [
      VSIG('V1', 4, 10, 1, 'sine', 0.5, 1000),
      C('C1', 6, 8, 0, 10e-6),
      R('R1', 12, 4, 1, 47000, { labelFlip: true }), R('R2', 12, 8, 1, 47000, { labelFlip: true }),
      R('R3', 20, 10, 1, 4700),
      NPN('Q1', 18, 8, 0),
      C('C2', 22, 10, 0, 10e-6),
      R('R4', 28, 10, 1, 1000),
      RAIL('V2', 16, 2, 0, 12),
      PROBE('PR1', 5, 8, 'in', { flip: true }), PROBE('PR2', 27, 10, 'out'),
      GND('G1', 16, 14),
    ],
    [w(4, 10, 4, 8, 6, 8), w(10, 8, 18, 8), w(12, 4, 12, 2, 20, 2, 20, 6), w(12, 12, 12, 14), w(4, 14, 28, 14), w(20, 10, 22, 10), w(26, 10, 28, 10)]);

  add('mosfet-switch', 'Transistors', 'MOSFET switch',
    'The gate of a MOSFET takes no current: only its voltage matters. Click the switch and the gate rises to 6 V, well above the 2 V threshold, so the MOSFET turns on and the lamp lights. R1 pulls the gate back to 0 V when the switch opens.',
    [
      VDC('V1', 2, 6, 1, 6),
      SW('S1', 6, 8, 0, { closed: false }),
      R('R1', 14, 8, 1, 100000),
      LAMP('LA1', 20, 2, 1, { volts: 6, watts: 0.6 }),
      NMOS('M1', 18, 8, 0),
      GND('G1', 2, 12),
    ],
    [w(2, 6, 2, 2, 20, 2), w(6, 2, 6, 8), w(10, 8, 18, 8), w(20, 10, 20, 12), w(2, 10, 2, 12, 20, 12)]);

  add('astable', 'Transistors', 'Astable multivibrator',
    'Two transistors take turns: while one conducts, the capacitor on its collector holds the other one off until it has charged through its 47 kΩ resistor. Then they swap, about every 0.3 s. Make C1 smaller than C2 and the two LEDs get unequal turns.',
    [
      VDC('V1', 4, 8, 1, 9),
      R('R1', 8, 2, 1, 470, { labelFlip: true }), LED('LED1', 8, 6, 1, { color: 'red' }),
      R('R2', 12, 2, 1, 47000), R('R3', 20, 2, 1, 47000, { labelFlip: true }),
      R('R4', 24, 2, 1, 470), LED('LED2', 24, 6, 1, { color: 'green', labelFlip: true }),
      C('C1', 8, 10, 0, 10e-6, { labelFlip: true }), C('C2', 24, 10, 2, 10e-6),
      NPN('Q1', 10, 15, 0, { flip: true }), NPN('Q2', 22, 15, 0),
      PROBE('PR1', 24, 12, 'Q2'),
      GND('G1', 16, 18),
    ],
    [w(4, 8, 4, 2, 24, 2), w(4, 12, 4, 18, 8, 18), w(8, 17, 8, 18, 24, 18, 24, 17), w(8, 10, 8, 13), w(24, 10, 24, 13),
      w(12, 6, 12, 12, 21, 12, 21, 15, 22, 15), w(20, 6, 20, 13, 11, 13, 11, 15, 10, 15)],
    { speed: 0.5 });

  /* ================================================================ Op-amps */
  add('inverting-amp', 'Op-amps', 'Inverting amplifier',
    'The gain is −R2 / R1 = −2.2: a 1 V peak sine comes out 2.2 V peak and upside down. Raise the input amplitude to 8 V and the output runs into the supply limits and clips.',
    [
      VSIG('V1', 4, 8, 1, 'sine', 1, 1000),
      R('R1', 8, 7, 0, 10000),
      R('R2', 16, 3, 0, 22000),
      OPAMP('U1', 16, 8, 0, { vpos: 15, vneg: -15 }),
      PROBE('PR1', 6, 7, 'in'), PROBE('PR2', 23, 8, 'out'),
      GND('G1', 4, 13), GND('G2', 14, 11),
    ],
    [w(4, 8, 4, 7, 8, 7), w(12, 7, 16, 7), w(14, 7, 14, 3, 16, 3), w(20, 3, 22, 3, 22, 8), w(20, 8, 23, 8), w(16, 9, 14, 9, 14, 11), w(4, 12, 4, 13)]);

  add('non-inverting-amp', 'Op-amps', 'Non-inverting amplifier',
    'The signal goes straight to the + input, so the output is the same way up, and the gain is 1 + R2 / R1 = 3.2. The feedback divider keeps the − input at the same voltage as the + input: hover over the op-amp to check.',
    [
      VSIG('V1', 4, 8, 1, 'sine', 1, 1000),
      OPAMP('U1', 16, 8, 0, { flip: true, vpos: 15, vneg: -15 }),
      R('R2', 22, 12, 2, 22000, { labelFlip: true }),
      R('R1', 14, 12, 1, 10000),
      PROBE('PR1', 10, 7, 'in'), PROBE('PR2', 23, 8, 'out'),
      GND('G1', 4, 13), GND('G2', 14, 16),
    ],
    [w(4, 8, 4, 7, 16, 7), w(20, 8, 23, 8), w(22, 8, 22, 12), w(18, 12, 14, 12), w(16, 9, 14, 9, 14, 12), w(4, 12, 4, 13)]);

  add('follower', 'Op-amps', 'Voltage follower',
    'The divider makes 4.5 V but could not hold it with a 1 kΩ load attached directly. The follower copies the voltage (gain 1) while taking almost no current from the divider, and supplies the load’s 4.5 mA itself. Compare with the loaded divider example.',
    [
      VDC('V1', 4, 6, 1, 9),
      R('R1', 10, 4, 1, 10000), R('R2', 10, 8, 1, 10000),
      OPAMP('U1', 16, 9, 0, { flip: true, vpos: 15, vneg: -15 }),
      R('R3', 24, 9, 1, 1000),
      VM('VM1', 28, 9, 1),
      GND('G1', 4, 14),
    ],
    [w(4, 6, 4, 4, 10, 4), w(10, 8, 16, 8), w(20, 9, 28, 9), w(16, 10, 15, 10, 15, 11, 21, 11, 21, 9),
      w(4, 10, 4, 14, 28, 14, 28, 13), w(10, 12, 10, 14), w(24, 13, 24, 14)]);

  add('summing-amp', 'Op-amps', 'Summing amplifier',
    'Each input sends its own current into the − input, which the feedback holds at 0 V, so the currents simply add in R3. The output is −(a + b): a 1 kHz sine with a smaller 3 kHz sine riding on it. Change R2 to 4.7 kΩ to give input b twice the weight.',
    [
      VSIG('V1', 4, 4, 1, 'sine', 1, 1000), VSIG('V2', 4, 10, 1, 'sine', 0.5, 3000),
      R('R1', 8, 4, 0, 10000), R('R2', 8, 10, 0, 10000),
      R('R3', 16, 2, 0, 10000),
      OPAMP('U1', 18, 8, 0, { vpos: 15, vneg: -15 }),
      PROBE('PR1', 6, 4, 'a'), PROBE('PR2', 6, 10, 'b'), PROBE('PR3', 24, 8, 'out'),
      GND('G1', 4, 8), GND('G2', 4, 14), GND('G3', 17, 11),
    ],
    [w(4, 4, 8, 4), w(4, 10, 8, 10), w(12, 4, 14, 4, 14, 7), w(12, 10, 14, 10, 14, 7), w(14, 7, 18, 7), w(16, 7, 16, 2),
      w(20, 2, 23, 2, 23, 8), w(22, 8, 24, 8), w(18, 9, 17, 9, 17, 11)]);

  add('integrator', 'Op-amps', 'Integrator',
    'The capacitor in the feedback path makes the output the running total of the input: a square wave in gives a triangle out, because a steady input current charges C1 at a steady rate. R2 keeps the output from drifting away. Try a sine input: the output is a cosine.',
    [
      VSIG('V1', 4, 8, 1, 'square', 1, 1000),
      R('R1', 8, 7, 0, 10000),
      C('C1', 16, 3, 0, 100e-9), R('R2', 16, 0, 0, 220000),
      OPAMP('U1', 16, 8, 0, { vpos: 15, vneg: -15 }),
      PROBE('PR1', 6, 7, 'in'), PROBE('PR2', 23, 8, 'out'),
      GND('G1', 4, 13), GND('G2', 14, 11),
    ],
    [w(4, 8, 4, 7, 8, 7), w(12, 7, 16, 7), w(14, 7, 14, 0, 16, 0), w(14, 3, 16, 3), w(20, 0, 22, 0, 22, 8), w(20, 3, 22, 3), w(20, 8, 23, 8),
      w(16, 9, 14, 9, 14, 11), w(4, 12, 4, 13)]);

  add('comparator', 'Op-amps', 'Comparator',
    'A comparator has no feedback: its output is high (near 5 V) while the + input is above the − input and low (0 V) otherwise. The pot sets the reference. Select it and move its slider: the output pulses get wider or narrower as the reference crosses the sine at a different height. The LED is lit while the output is high.',
    [
      VSIG('V1', 4, 8, 1, 'sine', 2, 1000, { offset: 2.5 }),
      POT('P1', 10, 10, 1, 10000, 0.5),
      RAIL('V2', 10, 10, 0, 5),
      COMP('U1', 16, 8, 0, { flip: true, vpos: 5, vneg: 0 }),
      R('R1', 24, 8, 0, 470),
      LED('LED1', 28, 8, 1, { color: 'red' }),
      PROBE('PR1', 8, 7, 'in'), PROBE('PR2', 22, 8, 'out'),
      GND('G1', 4, 13), GND('G2', 10, 14), GND('G3', 28, 12),
    ],
    [w(4, 8, 4, 7, 16, 7), w(11, 12, 14, 12, 14, 9, 16, 9), w(20, 8, 24, 8), w(4, 12, 4, 13)]);

  add('schmitt-trigger', 'Op-amps', 'Schmitt trigger',
    'Positive feedback through R2 gives the comparator two thresholds, about ±2.9 V here. The output flips only when the input has passed the far one, so noise near a threshold cannot make it chatter. Lower the input amplitude below 2.9 V and the output stops switching.',
    [
      VSIG('V1', 4, 8, 1, 'triangle', 5, 1000),
      R('R1', 8, 7, 0, 10000),
      R('R2', 16, 3, 0, 47000),
      OPAMP('U1', 16, 8, 0, { flip: true, vpos: 15, vneg: -15 }),
      PROBE('PR1', 6, 7, 'in'), PROBE('PR2', 23, 8, 'out'),
      GND('G1', 4, 13), GND('G2', 14, 11),
    ],
    [w(4, 8, 4, 7, 8, 7), w(12, 7, 16, 7), w(14, 7, 14, 3, 16, 3), w(20, 3, 22, 3, 22, 8), w(20, 8, 23, 8), w(16, 9, 14, 9, 14, 11), w(4, 12, 4, 13)]);

  add('relaxation-osc', 'Op-amps', 'Relaxation oscillator',
    'A Schmitt trigger that charges its own capacitor. C1 charges through R3 toward the output; when it reaches the threshold set by R1 and R2 the output flips and the capacitor heads the other way. The period is 2.2 × R3 × C1 = 2.2 ms. Change R3 or C1 to retune it.',
    [
      OPAMP('U1', 16, 8, 0, { vpos: 15, vneg: -15 }),
      R('R3', 16, 3, 0, 10000),
      C('C1', 12, 7, 1, 100e-9),
      R('R2', 22, 12, 2, 10000, { labelFlip: true }),
      R('R1', 15, 12, 1, 10000),
      PROBE('PR1', 13, 7, 'cap', { flip: true }), PROBE('PR2', 23, 8, 'out'),
      GND('G1', 12, 11), GND('G2', 15, 16),
    ],
    [w(16, 7, 12, 7), w(14, 7, 14, 3, 16, 3), w(20, 3, 22, 3, 22, 8), w(20, 8, 23, 8), w(22, 8, 22, 12), w(16, 9, 15, 9, 15, 12, 18, 12)],
    { speed: 0.002, tdiv: 0.0005 });

  add('wien-bridge', 'Op-amps', 'Wien-bridge oscillator',
    'No input at all: the two RC pairs feed back just one frequency, close to 1 / (2πRC) = 1.59 kHz, in step with the output, and the amplifier (gain 3.2, a little more than the 3 that is needed) makes up the loss. Press Reset and watch the sine grow until it clips at the supply limits.',
    [
      OPAMP('U1', 16, 9, 0, { flip: true, vpos: 15, vneg: -15 }),
      C('C1', 20, 4, 2, 10e-9), R('R1', 16, 4, 2, 10000),
      R('R2', 10, 8, 1, 10000), C('C2', 6, 8, 1, 10e-9, { labelFlip: true }),
      R('R3', 20, 14, 2, 22000, { labelFlip: true }), R('R4', 14, 14, 1, 10000),
      PROBE('PR1', 23, 9, 'out'),
      GND('G1', 10, 12), GND('G2', 14, 18),
    ],
    [w(20, 9, 23, 9), w(22, 9, 22, 4, 20, 4), w(12, 4, 10, 4, 10, 8), w(10, 8, 16, 8), w(6, 8, 10, 8), w(6, 12, 10, 12),
      w(22, 9, 22, 14, 20, 14), w(16, 10, 14, 10, 14, 14, 16, 14)],
    { speed: 0.005, tdiv: 0.0002 });

  add('sallen-key', 'Op-amps', 'Sallen–Key low-pass filter',
    'Two RC sections around one op-amp make a second-order filter: flat up to the cut-off at about 1.1 kHz, then falling twice as steeply as a single RC (40 dB per decade). Open the Bode plot to see the slope, and compare it with the RC low-pass example.',
    [
      VSIG('V1', 4, 9, 1, 'sine', 1, 1000),
      R('R1', 6, 8, 0, 10000), R('R2', 12, 8, 0, 10000),
      C('C1', 14, 4, 0, 22e-9),
      C('C2', 17, 8, 1, 10e-9, { labelFlip: true }),
      OPAMP('U1', 20, 9, 0, { flip: true, vpos: 15, vneg: -15 }),
      PROBE('PR1', 5, 8, 'in', { flip: true }), PROBE('PR2', 27, 9, 'out'),
      GND('G1', 4, 14), GND('G2', 17, 12),
    ],
    [w(4, 9, 4, 8, 6, 8), w(10, 8, 12, 8), w(16, 8, 20, 8), w(11, 8, 11, 4, 14, 4), w(18, 4, 26, 4, 26, 9), w(24, 9, 27, 9),
      w(20, 10, 19, 10, 19, 12, 25, 12, 25, 9), w(4, 13, 4, 14)]);

  /* ================================================================ Timers */
  add('555-astable', 'Timers', '555 astable (LED flasher)',
    'The 555 charges C1 through R1 and R2 to two-thirds of the supply, then discharges it through R2 alone to one-third, over and over. The period is 0.693 × (R1 + 2 × R2) × C1 = 2.08 ms, shown here slowed down. Change C1 to 100 µF and set the speed to real time for a flasher you can count.',
    [
      VDC('V1', 4, 6, 1, 9),
      R('R1', 10, 2, 1, 10000, { labelFlip: true }), R('R2', 10, 6, 1, 10000, { labelFlip: true }),
      C('C1', 10, 10, 1, 100e-9, { labelFlip: true, scope: 'v' }),
      NE555('U1', 14, 4, 0),
      C('C2', 18, 12, 1, 10e-9),
      R('R3', 22, 8, 0, 470),
      LED('LED1', 26, 8, 1, { color: 'red', labelFlip: true }),
      PROBE('PR1', 21, 8, 'out'),
      GND('G1', 4, 16),
    ],
    [w(4, 6, 4, 2, 18, 2, 18, 4), w(16, 2, 16, 4), w(10, 6, 14, 6), w(10, 10, 14, 10), w(14, 8, 12, 8, 12, 10),
      w(4, 10, 4, 16, 18, 16), w(10, 14, 10, 16), w(16, 12, 16, 16), w(20, 8, 22, 8), w(26, 12, 26, 16, 18, 16)],
    { speed: 0.001, tdiv: 0.0005 });

  add('555-monostable', 'Timers', '555 monostable (one-shot timer)',
    'Hold the push button for a moment: the output goes high and the LED lights for 1.1 × R1 × C1 = 1.1 s, however briefly you pressed. The pulse ends when C1 has charged to two-thirds of the supply. Double C1 for a pulse twice as long.',
    [
      VDC('V1', 4, 6, 1, 9),
      R('R2', 7, 2, 1, 10000, { labelFlip: true }),
      PB('S1', 7, 12, 1),
      R('R1', 10, 2, 1, 47000),
      C('C1', 10, 6, 1, 22e-6, { scope: 'v' }),
      NE555('U1', 14, 4, 0),
      C('C2', 18, 12, 1, 10e-9),
      R('R3', 22, 8, 0, 470),
      LED('LED1', 26, 8, 1, { color: 'green', labelFlip: true }),
      PROBE('PR1', 21, 8, 'out'),
      GND('G1', 4, 16),
    ],
    [w(4, 6, 4, 2, 18, 2, 18, 4), w(16, 2, 16, 4), w(10, 6, 14, 6), w(14, 8, 12, 8, 12, 6), w(7, 6, 7, 12), w(14, 10, 13, 10, 13, 12, 7, 12),
      w(4, 10, 4, 16, 18, 16), w(10, 10, 10, 16), w(16, 12, 16, 16), w(20, 8, 22, 8), w(26, 12, 26, 16, 18, 16)],
    { speed: 1, tdiv: 0.5 });

  /* ---------------------------------------------------------------- the circuit a first visit opens on */
  AB.STARTER = 'led-resistor';
  AB.presetHelpers = { part, valued, R, C, L, VDC, RAIL, ZENER, IDC, POT, VAC, VSIG, GND, D, LED, SCHOTTKY, SW, SW2, PB, LAMP, NPN, PNP, NMOS, OPAMP, COMP, NE555, XFMR, VM, AM, PROBE, NOTE, w };
})();
