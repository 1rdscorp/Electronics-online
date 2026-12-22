/* The analog circuit builder's circuit format (version 1), its part library and the netlist extraction.
 * No DOM: runs unchanged in a browser <script> and in node (after engine.js). Everything hangs off
 * EL.analogBuilder. tools/analog-sim-check.js checks it together with the presets.
 *
 * ---------------------------------------------------------------------------------------------- FORMAT
 *   { "v": 1, "name": "Voltage divider", "speed": 0.001, "tdiv": 0.0005,
 *     "parts": [ {"id": "V1", "type": "VDC", "x": 4, "y": 4, "rot": 1, "value": 9},
 *                {"id": "R1", "type": "R", "x": 10, "y": 4, "rot": 1, "value": 10000},
 *                {"id": "G1", "type": "GND", "x": 4, "y": 8} ],
 *     "wires": [ [[4, 4], [10, 4]], [[4, 8], [10, 8]] ] }
 *
 *   Grid: one unit is 20 px (EL.analogBuilder.G). Every pin and every wire corner sits on a grid point.
 *   parts   id    the part's name, shown on the drawing and used by every message (R1, C2, Q1 …): a letter, then
 *                 letters, digits or _ (at most 12 characters), unique
 *           type  one of the types below
 *           x, y  the grid point of the part's FIRST pin (for NE555, XFMR and NOTE: its top-left corner)
 *           rot   quarter turns clockwise, 0 … 3 (0 = the part runs to the right from its first pin)
 *           flip  true = mirrored before it is turned (left ↔ right; for OPAMP and COMP: the two inputs swap)
 *           scope 'v' or 'i' = show the voltage across the part, or the current through it, on the oscilloscope
 *           labelFlip  true = its name and value are written on the other side of the part
 *           …     the part's own values (below); anything left out or unreadable takes its default
 *   wires   each a path [[x, y], [x, y], …] of horizontal and vertical pieces through grid points
 *   speed   optional: seconds of circuit time shown per second (left out = chosen from the circuit)
 *   tdiv    optional: the oscilloscope's time per division, seconds (left out = automatic)
 *
 *   Connection rule: things that share a point are joined (pin on pin, wire end on pin, wire corner on wire
 *   corner); a pin or a wire corner or end that lies on the middle of a wire joins it (the editor draws a dot
 *   there); two wires that merely cross are NOT joined. Every GND is the same node, 0 V.
 *
 * type      pins (local grid points)                   values = default
 * VDC       p (0,0)  n (4,0)                           value = 9 V                       battery / DC supply, + at p
 * VAC       p (0,0)  n (4,0)                           value = 10 V peak, freq = 60 Hz, phase = 0°, offset = 0 V   sine
 * VSIG      p (0,0)  n (4,0)                           wave = 'sine' | 'square' | 'triangle' | 'saw', value = 1 V peak,
 *                                                      freq = 1000 Hz, offset = 0 V, duty = 0.5, phase = 0°
 * IDC       a (0,0)  b (4,0)                           value = 0.001 A                   the current leaves by pin b
 * RAIL      p (0,0)                                    value = 9 V                       a supply flag: a source from here to ground
 * GND       p (0,0)                                                                      0 V
 * R         a (0,0)  b (4,0)                           value = 1000 Ω, rating = 0.25 W
 * POT       a (0,0)  w (2,-1)  b (4,0)                 value = 10000 Ω, pos = 0.5        pos: the wiper's place from a (0) to b (1)
 * C         a (0,0)  b (4,0)                           value = 1e-6 F
 * L         a (0,0)  b (4,0)                           value = 0.01 H, rs = 0 Ω
 * SW        a (0,0)  b (4,0)                           closed = false
 * SW2       com (0,0)  a (4,-1)  b (4,1)               pos = 0                           changeover: 0 joins com–a, 1 joins com–b
 * PB        a (0,0)  b (4,0)                                                             push button: closed only while held
 * LAMP      a (0,0)  b (4,0)                           volts = 6 V, watts = 0.6 W        its rating; a fixed resistance volts²/watts
 * XFMR      p1 (0,0)  p2 (0,4)  s1 (4,0)  s2 (4,4)     ratio = 10, lp = 1 H              primary turns / secondary turns
 * D         a (0,0)  k (4,0)                           model = 'silicon' | 'rectifier' | 'germanium'
 * SCHOTTKY  a (0,0)  k (4,0)
 * ZENER     a (0,0)  k (4,0)                           value = 5.1 V                     its breakdown voltage
 * LED       a (0,0)  k (4,0)                           color = 'red' | 'yellow' | 'green' | 'blue' | 'white'
 * NPN PNP   c (2,-2)  b (0,0)  e (2,2)                 bf = 100                          current gain β
 * NMOS PMOS d (2,-2)  g (0,0)  s (2,2)                 vt = 2 V, k = 0.1 A/V²
 * NJF PJF   d (2,-2)  g (0,0)  s (2,2)                 idss = 0.008 A, vp = 4 V
 * OPAMP     inp (0,1)  inn (0,-1)  out (4,0)           vpos = 15 V, vneg = -15 V, model = 'general' | 'rail' | 'ideal'
 * COMP      inp (0,1)  inn (0,-1)  out (4,0)           vpos = 5 V, vneg = 0 V            comparator, push-pull output
 * NE555     reset (2,0) vcc (4,0) dis (0,2) thr (0,4) trig (0,6) out (6,4) gnd (2,8) ctrl (4,8)
 * VM        p (0,0)  n (4,0)                                                             voltmeter (10 MΩ)
 * AM        p (0,0)  n (4,0)                                                             ammeter (reads the current p → n)
 * PROBE     p (0,0)                                    label = 'A'                       oscilloscope probe: this node against ground
 * NOTE      —                                          text                              a text note
 *
 * ---------------------------------------------------------------------------------------------- API
 * EL.analogBuilder.validate(input) → { ok, circuit, errors: [text], warnings: [text] }
 *     input: an object or a JSON string. Tolerant: unknown types, bad ids, bad numbers and broken wires are dropped
 *     or repaired with a warning; only input that cannot be read as a circuit at all fails. Never throws.
 * EL.analogBuilder.netlist(circuit) → { elements, ground, hasGround, pinNode, wireNode, nodes, probes, open,
 *     dangling, junctions }
 *     elements   the netlist for EL.analogSim.create({ elements }, { ground })
 *     ground     the node to take as 0 V: '0' when there is a GND (or a RAIL), otherwise the negative end of the
 *                first source, so that a circuit with no ground symbol still shows something
 *     pinNode    { 'R1.a': node, … } for every pin;  wireNode[i] = the node of circuit.wires[i]
 *     probes     { label: node } for every PROBE;  open: ['R1.b', …] pins joined to no other pin
 *     dangling   [[x, y], …] loose wire ends;  junctions: [[x, y], …] where the editor draws a dot
 * EL.analogBuilder.element(part) → the engine's element for a part (without nodes), or null (GND, PROBE, NOTE)
 * EL.analogBuilder.TYPES[type] = { title, short, prefix, group, pins: [[name, x, y], …], box, params: [{ k, label,
 *     unit, kind, def, list }] }
 * EL.analogBuilder.pins(part) → [{ name, x, y }] in grid points;  bbox(part) → { x0, y0, x1, y1 }
 * EL.analogBuilder.addPreset(id, { title, description, group, circuit }), presets, getPreset(id);
 *     a pack that loads earlier queues them: (EL.analogBuilderQueue = EL.analogBuilderQueue || []).push([id, def])
 */
(function () {
  'use strict';
  const root = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
  const EL = (root.EL = root.EL || {});
  const AB = (EL.analogBuilder = EL.analogBuilder || {});

  AB.G = 20;
  AB.MAX_PARTS = 300;
  AB.MAX_WIRES = 800;
  const MAX_COORD = 4000;

  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const two = [['a', 0, 0], ['b', 4, 0]];
  const pn = [['p', 0, 0], ['n', 4, 0]];
  const ak = [['a', 0, 0], ['k', 4, 0]];
  const P = (k, label, unit, kind, def, extra) => Object.assign({ k, label, unit, kind, def }, extra || {});
  const WAVES = ['sine', 'square', 'triangle', 'saw'];
  const LED_COLORS = ['red', 'yellow', 'green', 'blue', 'white'];
  const OPAMP_MODELS = {
    general: {},
    rail: { headroom: 0.05 },
    ideal: { gain: 1e6, gbw: 1e8, rin: 1e12, rout: 1, vos: 0, headroom: 0 },
  };
  AB.OPAMP_MODELS = OPAMP_MODELS;

  /* ================================================================ part library */
  // The largest source value a learner can type in the inspector (`max` on a param): a bench stays a bench.
  // A circuit file may hold more; cleanParam only refuses values that are far out of range.
  const VMAX = { max: 1000 }, IMAX = { max: 10 };
  const T = (AB.TYPES = {
    VDC: { title: 'Battery / DC supply', short: 'Battery', prefix: 'V', group: 'sources', pins: pn, box: [0, -1, 4, 1],
      params: [P('value', 'Voltage', 'V', 'num', 9, VMAX)] },
    VAC: { title: 'AC source (sine)', short: 'AC source', prefix: 'V', group: 'sources', pins: pn, box: [0, -1, 4, 1],
      params: [P('value', 'Amplitude (peak)', 'V', 'nonneg', 10, VMAX), P('freq', 'Frequency', 'Hz', 'pos', 60), P('offset', 'DC offset', 'V', 'num', 0, VMAX), P('phase', 'Phase', '°', 'num', 0)] },
    VSIG: { title: 'Signal generator', short: 'Signal gen.', prefix: 'V', group: 'sources', pins: pn, box: [0, -1, 4, 1],
      params: [P('wave', 'Waveform', '', 'enum', 'sine', { list: WAVES }), P('value', 'Amplitude (peak)', 'V', 'nonneg', 1, VMAX), P('freq', 'Frequency', 'Hz', 'pos', 1000),
        P('offset', 'DC offset', 'V', 'num', 0, VMAX), P('duty', 'Duty cycle', '', 'frac', 0.5), P('phase', 'Phase', '°', 'num', 0)] },
    IDC: { title: 'Current source', short: 'Current src.', prefix: 'I', group: 'sources', pins: two, box: [0, -1, 4, 1],
      params: [P('value', 'Current', 'A', 'num', 1e-3, IMAX)] },
    RAIL: { title: 'Supply rail', short: 'Supply rail', prefix: 'V', group: 'sources', pins: [['p', 0, 0]], box: [-1, -1.5, 1, 0.2],
      params: [P('value', 'Voltage', 'V', 'num', 9, VMAX)] },
    GND: { title: 'Ground', short: 'Ground', prefix: 'G', group: 'sources', pins: [['p', 0, 0]], box: [-0.8, -0.2, 0.8, 1.1], params: [] },

    R: { title: 'Resistor', short: 'Resistor', prefix: 'R', group: 'passive', pins: two, box: [0, -0.7, 4, 0.7],
      params: [P('value', 'Resistance', 'Ω', 'pos', 1000), P('rating', 'Power rating', 'W', 'pos', 0.25)] },
    POT: { title: 'Potentiometer', short: 'Pot', prefix: 'P', group: 'passive', pins: [['a', 0, 0], ['w', 2, -1], ['b', 4, 0]], box: [0, -1.1, 4, 0.7],
      params: [P('value', 'Resistance (end to end)', 'Ω', 'pos', 10000), P('pos', 'Wiper position', '', 'frac', 0.5)] },
    C: { title: 'Capacitor', short: 'Capacitor', prefix: 'C', group: 'passive', pins: two, box: [0, -0.9, 4, 0.9],
      params: [P('value', 'Capacitance', 'F', 'pos', 1e-6)] },
    L: { title: 'Inductor', short: 'Inductor', prefix: 'L', group: 'passive', pins: two, box: [0, -0.7, 4, 0.5],
      params: [P('value', 'Inductance', 'H', 'pos', 0.01), P('rs', 'Winding resistance', 'Ω', 'nonneg', 0)] },
    SW: { title: 'Switch', short: 'Switch', prefix: 'S', group: 'passive', pins: two, box: [0, -0.9, 4, 0.5],
      params: [P('closed', 'Position', '', 'bool', false)] },
    SW2: { title: 'Changeover switch', short: 'Changeover', prefix: 'S', group: 'passive', pins: [['com', 0, 0], ['a', 4, -1], ['b', 4, 1]], box: [0, -1.3, 4, 1.3],
      params: [P('pos', 'Position', '', 'bit', 0)] },
    PB: { title: 'Push button', short: 'Push button', prefix: 'S', group: 'passive', pins: two, box: [0, -1, 4, 0.5], params: [] },
    LAMP: { title: 'Lamp', short: 'Lamp', prefix: 'LA', group: 'passive', pins: two, box: [0, -0.9, 4, 0.9],
      params: [P('volts', 'Rated voltage', 'V', 'pos', 6), P('watts', 'Rated power', 'W', 'pos', 0.6)] },
    XFMR: { title: 'Transformer', short: 'Transformer', prefix: 'T', group: 'passive', pins: [['p1', 0, 0], ['p2', 0, 4], ['s1', 4, 0], ['s2', 4, 4]], box: [0, 0, 4, 4],
      params: [P('ratio', 'Turns ratio (primary : secondary)', '', 'pos', 10), P('lp', 'Primary inductance', 'H', 'pos', 1)] },

    D: { title: 'Diode', short: 'Diode', prefix: 'D', group: 'semis', pins: ak, box: [0, -0.7, 4, 0.7],
      params: [P('model', 'Type', '', 'enum', 'silicon', { list: ['silicon', 'rectifier', 'germanium'] })] },
    SCHOTTKY: { title: 'Schottky diode', short: 'Schottky', prefix: 'D', group: 'semis', pins: ak, box: [0, -0.7, 4, 0.7], params: [] },
    ZENER: { title: 'Zener diode', short: 'Zener', prefix: 'D', group: 'semis', pins: ak, box: [0, -0.8, 4, 0.8],
      params: [P('value', 'Zener voltage', 'V', 'pos', 5.1)] },
    LED: { title: 'LED', short: 'LED', prefix: 'LED', group: 'semis', pins: ak, box: [0, -1.3, 4, 0.7],
      params: [P('color', 'Color', '', 'enum', 'red', { list: LED_COLORS })] },
    NPN: { title: 'NPN transistor', short: 'NPN', prefix: 'Q', group: 'semis', pins: [['c', 2, -2], ['b', 0, 0], ['e', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('bf', 'Current gain β', '', 'pos', 100)] },
    PNP: { title: 'PNP transistor', short: 'PNP', prefix: 'Q', group: 'semis', pins: [['c', 2, -2], ['b', 0, 0], ['e', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('bf', 'Current gain β', '', 'pos', 100)] },
    NMOS: { title: 'N-channel MOSFET', short: 'N-MOSFET', prefix: 'M', group: 'semis', pins: [['d', 2, -2], ['g', 0, 0], ['s', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('vt', 'Threshold voltage', 'V', 'pos', 2), P('k', 'Transconductance k', 'A/V²', 'pos', 0.1)] },
    PMOS: { title: 'P-channel MOSFET', short: 'P-MOSFET', prefix: 'M', group: 'semis', pins: [['d', 2, -2], ['g', 0, 0], ['s', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('vt', 'Threshold voltage (size)', 'V', 'pos', 2), P('k', 'Transconductance k', 'A/V²', 'pos', 0.1)] },
    NJF: { title: 'N-channel JFET', short: 'N-JFET', prefix: 'J', group: 'semis', pins: [['d', 2, -2], ['g', 0, 0], ['s', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('idss', 'I_DSS', 'A', 'pos', 8e-3), P('vp', 'Pinch-off voltage (size)', 'V', 'pos', 4)] },
    PJF: { title: 'P-channel JFET', short: 'P-JFET', prefix: 'J', group: 'semis', pins: [['d', 2, -2], ['g', 0, 0], ['s', 2, 2]], box: [0, -2, 2.6, 2],
      params: [P('idss', 'I_DSS', 'A', 'pos', 8e-3), P('vp', 'Pinch-off voltage (size)', 'V', 'pos', 4)] },

    OPAMP: { title: 'Op-amp', short: 'Op-amp', prefix: 'U', group: 'ics', pins: [['inp', 0, 1], ['inn', 0, -1], ['out', 4, 0]], box: [0, -2, 4, 2], flipY: true,
      params: [P('vpos', 'Positive supply', 'V', 'num', 15), P('vneg', 'Negative supply', 'V', 'num', -15), P('model', 'Type', '', 'enum', 'general', { list: Object.keys(OPAMP_MODELS) })] },
    COMP: { title: 'Comparator', short: 'Comparator', prefix: 'U', group: 'ics', pins: [['inp', 0, 1], ['inn', 0, -1], ['out', 4, 0]], box: [0, -2, 4, 2], flipY: true,
      params: [P('vpos', 'Positive supply', 'V', 'num', 5), P('vneg', 'Negative supply', 'V', 'num', 0)] },
    NE555: { title: '555 timer', short: '555 timer', prefix: 'U', group: 'ics',
      pins: [['gnd', 2, 8], ['trig', 0, 6], ['out', 6, 4], ['reset', 2, 0], ['ctrl', 4, 8], ['thr', 0, 4], ['dis', 0, 2], ['vcc', 4, 0]], box: [0, 0, 6, 8], params: [] },

    VM: { title: 'Voltmeter', short: 'Voltmeter', prefix: 'VM', group: 'instruments', pins: pn, box: [0, -0.9, 4, 0.9], params: [] },
    AM: { title: 'Ammeter', short: 'Ammeter', prefix: 'AM', group: 'instruments', pins: pn, box: [0, -0.9, 4, 0.9], params: [] },
    PROBE: { title: 'Scope probe', short: 'Scope probe', prefix: 'PR', group: 'instruments', pins: [['p', 0, 0]], box: [-0.3, -1.7, 1.9, 0.3],
      params: [P('label', 'Channel name', '', 'name', 'A')] },
    NOTE: { title: 'Text note', short: 'Text note', prefix: 'N', group: 'instruments', pins: [], box: [0, 0, 6, 1.4],
      params: [P('text', 'Text', '', 'text', 'A note')] },
  });
  Object.keys(T).forEach((k) => (T[k].type = k));

  AB.PALETTE = [
    ['Sources', ['VDC', 'VAC', 'VSIG', 'IDC', 'RAIL', 'GND']],
    ['Passive', ['R', 'POT', 'C', 'L', 'SW', 'SW2', 'PB', 'LAMP', 'XFMR']],
    ['Semiconductors', ['D', 'ZENER', 'SCHOTTKY', 'LED', 'NPN', 'PNP', 'NMOS', 'PMOS', 'NJF', 'PJF']],
    ['ICs', ['OPAMP', 'COMP', 'NE555']],
    ['Instruments', ['VM', 'AM', 'PROBE', 'NOTE']],
  ];

  const ALIAS = {
    BATTERY: 'VDC', DC: 'VDC', V: 'VDC', AC: 'VAC', SINE: 'VAC', GEN: 'VSIG', SIGNAL: 'VSIG', FG: 'VSIG', I: 'IDC', ISRC: 'IDC',
    VCC: 'RAIL', SUPPLY: 'RAIL', GROUND: 'GND', RES: 'R', RESISTOR: 'R', POTENTIOMETER: 'POT', CAP: 'C', CAPACITOR: 'C',
    IND: 'L', INDUCTOR: 'L', SWITCH: 'SW', SPST: 'SW', SPDT: 'SW2', CHANGEOVER: 'SW2', BUTTON: 'PB', PUSHBUTTON: 'PB', BULB: 'LAMP',
    TRANSFORMER: 'XFMR', DIODE: 'D', BJT: 'NPN', MOSFET: 'NMOS', NFET: 'NMOS', PFET: 'PMOS', NJFET: 'NJF', PJFET: 'PJF', JFET: 'NJF',
    COMPARATOR: 'COMP', 555: 'NE555', TIMER: 'NE555', TIMER555: 'NE555', VOLTMETER: 'VM', AMMETER: 'AM', SCOPE: 'PROBE', TEXT: 'NOTE',
  };
  /** A type name as the library knows it ('resistor' → 'R'), or '' when there is no such part. */
  AB.normType = (t) => {
    const s = String(t == null ? '' : t).trim().toUpperCase().replace(/[\s_-]+/g, '');
    return Object.prototype.hasOwnProperty.call(T, s) ? s : Object.prototype.hasOwnProperty.call(ALIAS, s) ? ALIAS[s] : '';
  };

  /* ================================================================ geometry */
  /** Local point (lx, ly) of a part → grid point [x, y]: mirrored, then turned, then moved to the part's place. */
  AB.xform = function (p, lx, ly) {
    if (p.flip) {
      if (T[p.type] && T[p.type].flipY) ly = -ly;
      else lx = -lx;
    }
    const r = (((p.rot | 0) % 4) + 4) % 4;
    const x = r === 0 ? lx : r === 1 ? -ly : r === 2 ? -lx : ly;
    const y = r === 0 ? ly : r === 1 ? lx : r === 2 ? -ly : -lx;
    return [p.x + x + 0, p.y + y + 0];
  };
  AB.pins = function (p) {
    const ty = T[p.type];
    return ty ? ty.pins.map(([name, lx, ly]) => {
      const [x, y] = AB.xform(p, lx, ly);
      return { name, x, y };
    }) : [];
  };
  AB.pinOf = (p, name) => AB.pins(p).find((q) => q.name === name) || null;
  /** Size of a note in grid units. */
  AB.noteSize = function (p) {
    const lines = String(p.text || '').split('\n');
    const w = Math.max(3, Math.min(44, Math.max(...lines.map((s) => s.length)) * 0.37 + 0.8));
    return [Math.ceil(w * 2) / 2, Math.max(1.2, lines.length * 0.9 + 0.5)];
  };
  /** The part's box in grid units (for selecting it and for fitting the view). */
  AB.bbox = function (p) {
    const ty = T[p.type];
    if (!ty) return { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
    let b = ty.box;
    if (p.type === 'NOTE') {
      const [w, hh] = AB.noteSize(p);
      return { x0: p.x, y0: p.y, x1: p.x + w, y1: p.y + hh };
    }
    const a = AB.xform(p, b[0], b[1]), c = AB.xform(p, b[2], b[3]);
    return { x0: Math.min(a[0], c[0]), y0: Math.min(a[1], c[1]), x1: Math.max(a[0], c[0]), y1: Math.max(a[1], c[1]) };
  };

  /* ================================================================ numbers as text */
  const PREFIXES = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  /** 4700, 'Ω' → '4.7 kΩ' (three significant figures unless `digits` says otherwise). */
  AB.fmt = function (v, unit, digits) {
    unit = unit || '';
    if (!isNum(v)) return '—';
    const sp = unit && unit !== '°' && unit !== '%' ? ' ' : '';
    const a = Math.abs(v);
    const d = digits || 3;
    const neat = (x) => String(Number(x.toPrecision(d))).replace('-', '−');
    if (a === 0) return '0' + sp + unit;
    if (!unit || unit === '°' || unit === '%' || unit === 'dB') return neat(v) + sp + unit;
    if (a < 0.9995e-12) return a < 1e-15 ? '0' + sp + unit : neat(v / 1e-12) + sp + 'p' + unit;
    for (const [f, pre] of PREFIXES) if (a >= f * 0.9995) return neat(v / f) + sp + pre + unit;
    return neat(v) + sp + unit;
  };
  /** The value printed beside a part ('10 kΩ', '9 V', '1 V pk, 1 kHz'), or ''. */
  AB.valueText = function (p) {
    const f = AB.fmt;
    switch (p.type) {
      case 'R': case 'POT': return f(p.value, 'Ω');
      case 'C': return f(p.value, 'F');
      case 'L': return f(p.value, 'H');
      case 'VDC': case 'RAIL': return f(p.value, 'V');
      case 'VAC': return f(p.value, 'V') + ' pk, ' + f(p.freq, 'Hz');
      case 'VSIG':        // with an offset the two levels say more than the amplitude: '0 V to 5 V, 50 Hz'
        return (p.offset ? f(p.offset - p.value, 'V') + ' to ' + f(p.offset + p.value, 'V') : f(p.value, 'V') + ' pk') + ', ' + f(p.freq, 'Hz');
      case 'IDC': return f(p.value, 'A');
      case 'ZENER': return f(p.value, 'V');
      case 'LAMP': return f(p.volts, 'V') + ', ' + f(p.watts, 'W');
      case 'XFMR': return Number(Number(p.ratio).toPrecision(3)) + ' : 1';
      default: return '';
    }
  };
  const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
  /** The next (dir = +1) or previous (−1) value of the E12 series from v. */
  AB.e12Step = function (v, dir) {
    if (!(v > 0) || !isFinite(v)) return v;
    let e = Math.floor(Math.log10(v));
    const m = v / Math.pow(10, e);
    let i;
    if (dir > 0) {
      i = E12.findIndex((x) => x > m * 1.0005);
      if (i < 0) { i = 0; e++; }
    } else {
      i = -1;
      for (let k = E12.length - 1; k >= 0; k--) if (E12[k] < m * 0.9995) { i = k; break; }
      if (i < 0) { i = E12.length - 1; e--; }
    }
    return Number((E12[i] * Math.pow(10, e)).toPrecision(3));
  };

  /* ================================================================ engine elements */
  /** The engine's element for one part (no nodes yet); null for parts that are not circuit elements. */
  AB.element = function (p) {
    switch (p.type) {
      case 'VDC': case 'RAIL': return { type: 'V', wave: 'dc', dc: p.value };
      case 'VAC': return { type: 'V', wave: 'sine', amp: p.value, freq: p.freq, phase: p.phase, offset: p.offset };
      case 'VSIG': return { type: 'V', wave: p.wave, amp: p.value, freq: p.freq, phase: p.phase, offset: p.offset, duty: Math.min(0.99, Math.max(0.01, p.duty)) };
      case 'IDC': return { type: 'I', wave: 'dc', dc: p.value };
      case 'R': return { type: 'R', value: p.value };
      case 'POT': return { type: 'POT', value: p.value, pos: p.pos };
      case 'C': return { type: 'C', value: p.value };
      case 'L': return p.rs > 0 ? { type: 'L', value: p.value, rs: p.rs } : { type: 'L', value: p.value };
      case 'SW': return { type: 'SW', closed: !!p.closed };
      case 'PB': return { type: 'SW', closed: !!p.closed };
      case 'SW2': return { type: 'SW2', pos: p.pos ? 1 : 0 };
      case 'LAMP': return { type: 'R', value: (p.volts * p.volts) / p.watts };
      case 'XFMR': return { type: 'XFMR', ratio: p.ratio, lp: p.lp };
      case 'D': return { type: 'D', model: p.model };
      case 'SCHOTTKY': return { type: 'D', model: 'schottky' };
      case 'ZENER': return { type: 'D', model: 'zener', bv: p.value };
      case 'LED': return { type: 'D', model: 'led-' + p.color };
      case 'NPN': case 'PNP': return { type: p.type, bf: p.bf };
      case 'NMOS': case 'PMOS': return { type: p.type, vt: p.vt, k: p.k };
      case 'NJF': case 'PJF': return { type: p.type, idss: p.idss, vp: -Math.abs(p.vp) };
      case 'OPAMP': return Object.assign({ type: 'OPAMP', vpos: Math.max(p.vpos, p.vneg), vneg: Math.min(p.vpos, p.vneg) }, OPAMP_MODELS[p.model] || {});
      case 'COMP': return { type: 'COMP', vpos: Math.max(p.vpos, p.vneg), vneg: Math.min(p.vpos, p.vneg) };
      case 'NE555': return { type: 'NE555' };
      case 'VM': return { type: 'VM' };
      case 'AM': return { type: 'AM' };
      default: return null;
    }
  };

  /* ================================================================ validation */
  AB.clone = (c) => JSON.parse(JSON.stringify(c));
  AB.empty = () => ({ v: 1, parts: [], wires: [] });
  const ID_RE = /^[A-Za-z][A-Za-z0-9_]{0,11}$/;
  AB.validId = (s) => typeof s === 'string' && ID_RE.test(s);
  /** A free name for a new part of this type: R1, R2 … */
  AB.newId = function (used, type) {
    const pre = (T[type] && T[type].prefix) || 'X';
    let i = 1;
    while (used.has(pre + i)) i++;
    return pre + i;
  };
  /** A free channel name for a probe: A, B, C … */
  AB.freeLabel = function (used) {
    for (const ch of 'ABCDEFGHJKLMNPQRSTUVWXYZ') if (!used.has(ch)) return ch;
    let i = 1;
    while (used.has('P' + i)) i++;
    return 'P' + i;
  };
  const cleanName = (s) => String(s == null ? '' : s).replace(/[^A-Za-z0-9_+\-]/g, '').slice(0, 12);
  AB.cleanName = cleanName;

  /** One value of a part, made valid: returns [value, problem or '']. */
  function cleanParam(spec, v) {
    const d = spec.def;
    switch (spec.kind) {
      case 'pos': return !isNum(v) ? [d, 'must be a number'] : !(v > 0) ? [d, 'must be greater than zero'] : v < 1e-15 || v > 1e12 ? [d, 'is out of range (far too ' + (v > 1 ? 'large' : 'small') + ')'] : [v, ''];
      case 'nonneg': return !isNum(v) ? [d, 'must be a number'] : v < 0 ? [d, 'must be zero or more'] : v > 1e12 ? [d, 'is out of range (far too large)'] : [v, ''];
      case 'num': return !isNum(v) ? [d, 'must be a number'] : Math.abs(v) > 1e12 ? [d, 'is out of range (far too large)'] : [v, ''];
      case 'frac': return isNum(v) ? [Math.min(1, Math.max(0, v)), v < 0 || v > 1 ? 'must lie between 0 and 1' : ''] : [d, 'must be a number between 0 and 1'];
      case 'bool': return [v === true || v === 1, typeof v === 'boolean' || v === 0 || v === 1 ? '' : 'must be true or false'];
      case 'bit': return [v === 1 || v === true ? 1 : 0, v === 0 || v === 1 || typeof v === 'boolean' ? '' : 'must be 0 or 1'];
      case 'enum': {
        const s = String(v).toLowerCase();
        return spec.list.includes(s) ? [s, ''] : [d, 'must be one of ' + spec.list.join(', ')];
      }
      case 'name': {
        const s = cleanName(v);
        return s ? [s, s === v ? '' : 'may hold only letters, digits, _, + and -'] : [d, 'must be a short name'];
      }
      case 'text': return typeof v === 'string' ? [v.slice(0, 600), ''] : [d, 'must be text'];
      default: return [d, ''];
    }
  }
  AB.cleanParam = cleanParam;

  /** A wire's points made tidy: on the grid, no repeats, straight runs merged; [] when nothing is left. */
  AB.tidyWire = function (pts) {
    const out = [];
    pts.forEach((q) => {
      const x = Math.round(q[0]), y = Math.round(q[1]);
      const n = out.length;
      if (n && out[n - 1][0] === x && out[n - 1][1] === y) return;
      if (n && out[n - 1][0] !== x && out[n - 1][1] !== y) out.push([x, out[n - 1][1]]);      // a slanted piece becomes an L
      out.push([x, y]);
    });
    // merge straight runs, and take out pieces that double back on themselves
    let changed = true;
    while (changed && out.length > 2) {
      changed = false;
      for (let i = 1; i < out.length - 1; i++) {
        const a = out[i - 1], b = out[i], c = out[i + 1];
        if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) {
          out.splice(i, 1);
          if (out[i - 1][0] === out[i][0] && out[i - 1][1] === out[i][1]) out.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    return out.length >= 2 ? out : [];
  };

  AB.validate = function (input) {
    const errors = [], warnings = [];
    const fail = (m) => ({ ok: false, circuit: null, errors: [m], warnings });
    let c = input;
    try {
      if (typeof c === 'string') {
        if (c.length > 2e6) return fail('The text is too long to be a circuit.');
        if (!c.trim()) return fail('There is nothing to read.');
        try {
          c = JSON.parse(c);
        } catch (e) {
          return fail('This is not valid JSON (' + String(e && e.message).slice(0, 80) + ').');
        }
      }
      if (!c || typeof c !== 'object' || Array.isArray(c)) return fail('A circuit is an object with "parts" and "wires".');
      if (!Array.isArray(c.parts)) return fail('The circuit has no "parts" list.');
      if (c.v != null && c.v !== 1) warnings.push('Made with circuit format version ' + String(c.v).slice(0, 8) + '; read as version 1.');
      const out = { v: 1, parts: [], wires: [] };
      if (typeof c.name === 'string' && c.name.trim()) out.name = c.name.trim().slice(0, 60);
      if (isNum(c.speed) && c.speed > 0) out.speed = Math.min(100, Math.max(1e-9, c.speed));
      if (isNum(c.tdiv) && c.tdiv > 0) out.tdiv = Math.min(100, Math.max(1e-9, c.tdiv));
      const used = new Set();
      const labels = new Set();
      let dropped = 0;
      c.parts.forEach((raw, i) => {
        if (out.parts.length >= AB.MAX_PARTS) {
          dropped++;
          return;
        }
        const where = 'Part ' + (i + 1);
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return void warnings.push(where + ' is not an object: left out.');
        const type = AB.normType(raw.type);
        if (!type) return void warnings.push(where + ': there is no part of type "' + String(raw.type).slice(0, 20) + '": left out.');
        const ty = T[type];
        if (!isNum(raw.x) || !isNum(raw.y)) return void warnings.push(where + ' (' + type + ') has no position: left out.');
        const p = { id: '', type, x: Math.max(-MAX_COORD, Math.min(MAX_COORD, Math.round(raw.x))), y: Math.max(-MAX_COORD, Math.min(MAX_COORD, Math.round(raw.y))) };
        let id = typeof raw.id === 'number' ? String(raw.id) : raw.id;
        if (!AB.validId(id) || used.has(id)) {
          const nid = AB.newId(used, type);
          if (id != null && id !== '') warnings.push(where + ': the name "' + String(id).slice(0, 20) + '" is ' + (used.has(id) ? 'already used' : 'not a valid name') + '; it is now ' + nid + '.');
          id = nid;
        }
        p.id = id;
        used.add(id);
        const rot = isNum(raw.rot) ? ((Math.round(raw.rot) % 4) + 4) % 4 : 0;
        if (rot) p.rot = rot;
        if (raw.flip === true || raw.flip === 1) p.flip = true;
        if (raw.scope === 'v' || raw.scope === 'i') p.scope = raw.scope;
        if (raw.labelFlip === true || raw.labelFlip === 1) p.labelFlip = true;
        ty.params.forEach((spec) => {
          const v = raw[spec.k];
          if (v === undefined) p[spec.k] = spec.def;
          else {
            const [val, problem] = cleanParam(spec, v);
            if (problem) warnings.push(id + ': ' + spec.label.toLowerCase() + ' ' + problem + '; set to ' + (typeof val === 'number' ? AB.fmt(val, spec.unit) : String(val).slice(0, 20)) + '.');
            p[spec.k] = val;
          }
        });
        if (type === 'PROBE') {
          if (labels.has(p.label)) {
            const l = AB.freeLabel(labels);
            warnings.push(id + ': the channel name "' + p.label + '" is already used; it is now ' + l + '.');
            p.label = l;
          }
          labels.add(p.label);
        }
        out.parts.push(p);
      });
      if (dropped) warnings.push('The circuit has more than ' + AB.MAX_PARTS + ' parts; the last ' + dropped + ' were left out.');
      let badWires = 0;
      (Array.isArray(c.wires) ? c.wires : []).forEach((w) => {
        if (out.wires.length >= AB.MAX_WIRES) return void badWires++;
        if (!Array.isArray(w) || w.length < 2 || w.length > 200 || !w.every((q) => Array.isArray(q) && isNum(q[0]) && isNum(q[1]) && Math.abs(q[0]) <= MAX_COORD && Math.abs(q[1]) <= MAX_COORD)) return void badWires++;
        const t = AB.tidyWire(w);
        if (t.length) out.wires.push(t);
        else badWires++;
      });
      if (c.wires != null && !Array.isArray(c.wires)) warnings.push('"wires" is not a list: the circuit was read without wires.');
      if (badWires) warnings.push(badWires + ' wire' + (badWires > 1 ? 's' : '') + ' could not be read and ' + (badWires > 1 ? 'were' : 'was') + ' left out.');
      return { ok: true, circuit: out, errors, warnings };
    } catch (e) {
      return fail('The circuit could not be read.');
    }
  };

  /* ================================================================ netlist extraction */
  function UF() {
    const parent = [];
    const find = (x) => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    return {
      add() {
        parent.push(parent.length);
        return parent.length - 1;
      },
      find,
      union(a, b) {
        a = find(a);
        b = find(b);
        if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
      },
    };
  }
  const key = (x, y) => x + ',' + y;
  AB.key = key;

  /** Which things are joined: every grid point that matters ('x,y' → { id, x, y, pins, ends, mids, through, wires }),
   *  grouped into nets by the union-find `uf`. Used by netlist() and by the editor. */
  AB.connect = function (c) {
    const uf = UF();
    const pts = new Map();
    const rows = new Map(), cols = new Map();
    const point = (x, y) => {
      const k = key(x, y);
      let q = pts.get(k);
      if (!q) {
        q = { id: uf.add(), x, y, pins: [], ends: 0, mids: 0, through: 0, wires: [] };
        pts.set(k, q);
        (rows.get(y) || rows.set(y, []).get(y)).push(q);
        (cols.get(x) || cols.set(x, []).get(x)).push(q);
      }
      return q;
    };
    c.parts.forEach((p) => AB.pins(p).forEach((pin) => point(pin.x, pin.y).pins.push(p.id + '.' + pin.name)));
    const segs = [];
    c.wires.forEach((w, wi) => {
      let first = null;
      w.forEach((q, i) => {
        const pt = point(q[0], q[1]);
        if (i === 0 || i === w.length - 1) pt.ends++;
        else pt.mids++;
        if (!pt.wires.includes(wi)) pt.wires.push(wi);
        if (first == null) first = pt.id;
        else uf.union(first, pt.id);
        if (i) segs.push([w[i - 1][0], w[i - 1][1], q[0], q[1], wi, pt.id]);
      });
    });
    // a pin, a wire end or a wire corner that lies on the middle of a wire joins it
    segs.forEach(([x0, y0, x1, y1, wi, id]) => {
      const horiz = y0 === y1;
      const lo = horiz ? Math.min(x0, x1) : Math.min(y0, y1), hi = horiz ? Math.max(x0, x1) : Math.max(y0, y1);
      ((horiz ? rows.get(y0) : cols.get(x0)) || []).forEach((q) => {
        const u = horiz ? q.x : q.y;
        if (u > lo && u < hi) {
          uf.union(q.id, id);
          q.through++;
          if (!q.wires.includes(wi)) q.wires.push(wi);
        }
      });
    });
    return { uf, pts, segs };
  };

  AB.netlist = function (c) {
    const { uf, pts } = AB.connect(c);
    const partById = new Map(c.parts.map((p) => [p.id, p]));
    const typeOf = (pk) => partById.get(pk.slice(0, pk.indexOf('.'))).type;
    const groups = new Map();       // root → { pins: [], gnd, name }
    pts.forEach((q) => {
      const r = uf.find(q.id);
      const g = groups.get(r) || groups.set(r, { pins: [], gnd: false, name: '' }).get(r);
      q.pins.forEach((pk) => g.pins.push(pk));
    });
    const order = new Map(c.parts.map((p, i) => [p.id, i]));
    groups.forEach((g) => {
      g.pins.sort((a, b) => {
        const ia = a.slice(0, a.indexOf('.')), ib = b.slice(0, b.indexOf('.'));
        return order.get(ia) - order.get(ib) || (a < b ? -1 : a > b ? 1 : 0);
      });
      g.gnd = g.pins.some((pk) => typeOf(pk) === 'GND');
      if (g.gnd) g.name = '0';
    });
    // names: ground is '0'; a probed node takes its probe's name; the rest the name of their first pin
    const usedNames = new Set(['0']);
    groups.forEach((g) => {
      if (g.name) return;
      const pk = g.pins.find((k) => typeOf(k) === 'PROBE');
      const label = pk ? partById.get(pk.slice(0, pk.indexOf('.'))).label : '';
      if (label && !usedNames.has(label)) {
        g.name = label;
        usedNames.add(label);
      }
    });
    let anon = 0;
    groups.forEach((g) => {
      if (g.name) return;
      let n = g.pins.length ? g.pins[0] : 'w' + ++anon;
      while (usedNames.has(n)) n += '_';
      g.name = n;
      usedNames.add(n);
    });
    const pinNode = {};
    const open = [];
    groups.forEach((g) => {
      g.pins.forEach((pk) => (pinNode[pk] = g.name));
      const real = g.pins.filter((pk) => typeOf(pk) !== 'PROBE');
      if (real.length === 1 && typeOf(real[0]) !== 'GND') open.push(real[0]);
      if (!real.length) g.pins.forEach((pk) => open.push(pk));          // a probe touching nothing
    });
    const probes = {};
    c.parts.forEach((p) => {
      if (p.type === 'PROBE') probes[p.label] = pinNode[p.id + '.p'];
    });
    const wireNode = c.wires.map((w) => groups.get(uf.find(pts.get(key(w[0][0], w[0][1])).id)).name);
    const elements = [];
    let hasGround = false;
    groups.forEach((g) => {
      if (g.gnd && g.pins.length > 1) hasGround = true;
    });
    c.parts.forEach((p) => {
      const el = AB.element(p);
      if (!el) return;
      el.id = p.id;
      el.nodes = T[p.type].pins.map(([name]) => pinNode[p.id + '.' + name]);
      if (p.type === 'RAIL') {
        el.nodes.push('0');
        hasGround = true;
      }
      elements.push(el);
    });
    // no ground symbol: the negative end of the first source (else the last pin of the first part) is the reference
    let ground = '0';
    if (!hasGround) {
      const src = c.parts.find((p) => p.type === 'VDC') || c.parts.find((p) => p.type === 'VAC' || p.type === 'VSIG') ||
        c.parts.find((p) => T[p.type].pins.length > 1 && AB.element(p));
      if (src) {
        const pinsOf = T[src.type].pins;
        ground = pinNode[src.id + '.' + (src.type === 'NE555' ? 'gnd' : pinsOf[pinsOf.length === 2 ? 1 : pinsOf.length - 1][0])];
      }
    }
    const dangling = [], junctions = [];
    pts.forEach((q) => {
      const arms = q.pins.length + q.ends + 2 * q.mids + 2 * q.through;
      if (arms >= 3 && q.ends + q.mids + q.through > 0) junctions.push([q.x, q.y]);
      if (q.ends === 1 && !q.pins.length && !q.mids && !q.through) dangling.push([q.x, q.y]);
    });
    return { elements, ground, hasGround, pinNode, wireNode, nodes: Array.from(usedNames), probes, open, dangling, junctions };
  };

  /* ================================================================ presets */
  const presetMap = new Map();
  AB.presets = [];
  AB._onPresets = [];
  /** Add (or replace) an example circuit: { title, description, group, circuit }. */
  AB.addPreset = function (id, def) {
    id = String(id || '');
    if (!id || !def || !def.circuit) return false;
    const v = AB.validate(def.circuit);
    if (!v.ok) {
      if (EL.warn) EL.warn('analog builder preset "' + id + '": ' + v.errors[0]);
      return false;
    }
    if (v.warnings.length && EL.warn) EL.warn('analog builder preset "' + id + '": ' + v.warnings[0]);
    const entry = { id, title: String(def.title || id), description: String(def.description || ''), group: String(def.group || 'More'), circuit: v.circuit };
    if (!v.circuit.name) v.circuit.name = entry.title;
    const row = { id, title: entry.title, description: entry.description, group: entry.group };
    const at = AB.presets.findIndex((p) => p.id === id);
    presetMap.set(id, entry);
    if (at >= 0) AB.presets.splice(at, 1, row);
    else AB.presets.push(row);
    AB._onPresets.forEach((f) => {
      try { f(); } catch (e) { /* a listener's problem */ }
    });
    return true;
  };
  AB.getPreset = function (id) {
    const p = presetMap.get(String(id));
    return p ? { id: p.id, title: p.title, description: p.description, group: p.group, circuit: AB.clone(p.circuit) } : null;
  };
  // presets queued by packs that loaded before this one; later pushes are added at once
  (function () {
    const q = EL.analogBuilderQueue;
    if (Array.isArray(q)) q.forEach((e) => Array.isArray(e) && AB.addPreset(e[0], e[1]));
    EL.analogBuilderQueue = { push: (e) => (Array.isArray(e) ? AB.addPreset(e[0], e[1]) : false) };
  })();
})();
