/* Digital → Logic circuit builder — engine (namespace EL.builder).
 *
 * Everything here is plain logic with no DOM, so other packs (and tests) can use it:
 *   EL.builder.validate(jsonOrObject) → {ok, circuit, errors:[], warnings:[]}
 *   EL.builder.createSim(circuit)      → an event-driven gate-level simulator (unit gate delay)
 *   EL.builder.analyze(circuit)        → inputs, outputs, sequential?, truth table, minimal SOPs
 *                                        (the older British spelling of this name still works)
 *   EL.builder.trace(circuit, n)       → outputs after each of n rising clock edges from reset
 *   EL.builder.route(circuit)          → orthogonal wire routes (grid units)
 *   EL.builder.addPreset(id, {title, description, circuit}), EL.builder.presets (read-only list),
 *   EL.builder.getPreset(id)
 *
 * ------------------------------------------------------------------ circuit JSON (version 1)
 *   {
 *     "v": 1,
 *     "name": "Half adder",                                      (optional)
 *     "parts": [
 *       {"id": "A",  "type": "SWITCH", "x": 4,  "y": 4, "label": "A", "value": 0},
 *       {"id": "g1", "type": "XOR",    "x": 16, "y": 4, "inputs": 2},
 *       {"id": "S",  "type": "LED",    "x": 30, "y": 5, "label": "S"}
 *     ],
 *     "wires": [
 *       {"from": "A",      "to": "g1.in0"},
 *       {"from": "g1.out", "to": "S.in"}
 *     ]
 *   }
 * Coordinates are grid units of 10 px (the top-left corner of the part's box); "rot" (0–3) turns a
 * part by 90° steps clockwise. Part types and their pins (inputs → outputs):
 *   SWITCH, BUTTON (momentary), CONST (value 0/1)            → out
 *   CLOCK ("period" in gate delays τ, even, default 24)       → out
 *   AND OR NAND NOR XOR XNOR ("inputs" 2–4)  in0…in3        → out      (XOR of 3–4 inputs = odd parity)
 *   NOT, BUF                                  in0             → out
 *   DFF  D, CLK, R*                                           → Q, nQ
 *   JKFF J, CLK, K, R*                                        → Q, nQ
 *   TFF  T, CLK, R*                                           → Q, nQ      (* R only with "reset": true;
 *                                                                          asynchronous, active high)
 *   LED  in;   HEX  b3 b2 b1 b0 (b3 = MSB);   SEG7  a b c d e f g;   NOTE ("text", no pins)
 * A wire runs from an output pin to an input pin ("partId.pin"; a bare "partId" means the part's
 * first output). An output may feed many inputs; an input takes one wire. Labels (SWITCH, BUTTON,
 * CLOCK, LED and optional on flip-flops and displays) name the signals: a leading "~" draws an
 * overbar ("~Q"), "_{…}" a subscript ("C_{in}").
 *
 * ------------------------------------------------------------------ simulation model
 * Time advances in whole gate delays τ. Every gate and flip-flop output changes 1 τ after the
 * input change that caused it (transport delay), so glitches, races and oscillations appear as
 * they would on a logic analyzer. Values are 0, 1 or null (unknown: an input with no wire, and
 * whatever it feeds). Flip-flops act on the rising clock edge, sampling their inputs as they were
 * just before the edge; R clears them at once. Power-up: every flip-flop holds 0, the gates are
 * evaluated once in signal-flow order, and a loop of unknowns is resolved as a real circuit would
 * (it settles to some definite state, or oscillates).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const B = (EL.builder = EL.builder || {});

  /* ================================================================ part types */
  const GATES = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
  const LEFT = [-1, 0], RIGHT = [1, 0], DOWN = [0, 1];
  const nIn = (p) => Math.max(2, Math.min(4, p.inputs | 0 || 2));
  const pin = (name, io, x, y, dir, label) => ({ name, io, x, y, dir, label: label == null ? name : label });

  /** Local geometry: size [w, h] in grid units, the body rectangle and the pins (before rotation). */
  const TYPES = {};
  GATES.forEach((g) => {
    TYPES[g] = {
      kind: 'gate', group: 'gates', title: g + ' gate', short: g,
      size: (p) => [8, 2 * (nIn(p) + 1)],
      body: (p) => [1, 0, 7, 2 * (nIn(p) + 1)],
      pins: (p) => {
        const n = nIn(p);
        const out = [];
        for (let i = 0; i < n; i++) out.push(pin('in' + i, 'in', 0, 2 * (i + 1), LEFT, ''));
        out.push(pin('out', 'out', 8, n + 1, RIGHT, ''));
        return out;
      },
    };
  });
  ['NOT', 'BUF'].forEach((g) => {
    TYPES[g] = {
      kind: 'gate', group: 'gates', title: g === 'NOT' ? 'NOT gate (inverter)' : 'Buffer', short: g === 'NOT' ? 'NOT' : 'Buffer',
      size: () => [6, 4], body: () => [1, 0, 5, 4],
      pins: () => [pin('in0', 'in', 0, 2, LEFT, ''), pin('out', 'out', 6, 2, RIGHT, '')],
    };
  });
  const src = (title, short, kind) => ({
    kind, group: 'inputs', title, short, labelled: true,
    size: () => [5, 4], body: () => [0, 0, 4, 4],
    pins: () => [pin('out', 'out', 5, 2, RIGHT, '')],
  });
  TYPES.SWITCH = src('Toggle switch', 'Switch', 'input');
  TYPES.BUTTON = src('Push button', 'Button', 'input');
  TYPES.CLOCK = src('Clock', 'Clock', 'clock');
  TYPES.CONST = { kind: 'const', group: 'inputs', title: 'Constant 0 / 1', short: 'Const', size: () => [4, 4], body: () => [0, 0, 3, 4], pins: () => [pin('out', 'out', 4, 2, RIGHT, '')] };
  TYPES.LED = { kind: 'output', group: 'outputs', title: 'LED (output)', short: 'LED', labelled: true, size: () => [5, 4], body: () => [1, 0, 4, 4], pins: () => [pin('in', 'in', 0, 2, LEFT, '')] };
  const ff = (title, short, ins) => ({
    kind: 'ff', group: 'memory', title, short, labelled: true, optLabel: true,
    size: (p) => [8, p.reset ? 9 : 8],
    body: () => [1, 0, 7, 8],
    pins: (p) => {
      const out = ins.map(([n, y]) => pin(n, 'in', 0, y, LEFT, n === 'CLK' ? '' : n));
      out.push(pin('Q', 'out', 8, 2, RIGHT, 'Q'), pin('nQ', 'out', 8, 6, RIGHT, '~Q'));
      if (p.reset) out.push(pin('R', 'in', 4, 9, DOWN, 'R'));
      return out;
    },
  });
  TYPES.DFF = ff('D flip-flop', 'D FF', [['D', 2], ['CLK', 6]]);
  TYPES.JKFF = ff('JK flip-flop', 'JK FF', [['J', 2], ['CLK', 4], ['K', 6]]);
  TYPES.TFF = ff('T flip-flop', 'T FF', [['T', 2], ['CLK', 6]]);
  TYPES.HEX = {
    kind: 'display', group: 'outputs', title: '4-bit hex display', short: 'Hex', labelled: true, optLabel: true,
    size: () => [8, 10], body: () => [1, 0, 8, 10],
    pins: () => [pin('b3', 'in', 0, 2, LEFT, '8'), pin('b2', 'in', 0, 4, LEFT, '4'), pin('b1', 'in', 0, 6, LEFT, '2'), pin('b0', 'in', 0, 8, LEFT, '1')],
  };
  TYPES.SEG7 = {
    kind: 'display', group: 'outputs', title: '7-segment display', short: '7-seg', labelled: true, optLabel: true,
    size: () => [10, 16], body: () => [1, 0, 10, 16],
    pins: () => 'abcdefg'.split('').map((s, i) => pin(s, 'in', 0, 2 + 2 * i, LEFT, s)),
  };
  /** Notes: size from the text (about 0.7 units per character at the 12 px note font). */
  /** Note text wrapped at word boundaries to at most 56 characters a line, 12 lines. */
  const noteLines = (p) => {
    const out = [];
    String(p.text || 'Note').split('\n').forEach((para) => {
      let line = '';
      para.split(/ +/).forEach((word) => {
        while (word.length > 56) {
          if (line) out.push(line);
          out.push(word.slice(0, 56));
          word = word.slice(56);
          line = '';
        }
        if (!line) line = word;
        else if (line.length + 1 + word.length <= 56) line += ' ' + word;
        else {
          out.push(line);
          line = word;
        }
      });
      out.push(line);
    });
    return out.slice(0, 12);
  };
  TYPES.NOTE = {
    kind: 'note', group: 'other', title: 'Text note', short: 'Note',
    size: (p) => {
      const L = noteLines(p);
      return [Math.max(6, Math.min(44, Math.ceil(Math.max(...L.map((s) => s.length)) * 0.68) + 2)), L.length * 2 + 1];
    },
    body: (p) => [0, 0].concat(TYPES.NOTE.size(p)),
    pins: () => [],
  };
  B.TYPES = TYPES;
  B.GATES = GATES;
  B.typeNames = () => Object.keys(TYPES);
  B.noteLines = noteLines;
  const ALIAS = { INPUT: 'SWITCH', TOGGLE: 'SWITCH', PUSH: 'BUTTON', CLK: 'CLOCK', OUTPUT: 'LED', LAMP: 'LED', D: 'DFF', JK: 'JKFF', T: 'TFF', '7SEG': 'SEG7', SEG: 'SEG7', TEXT: 'NOTE', BUFFER: 'BUF', INV: 'NOT', INVERTER: 'NOT', ZERO: 'CONST', ONE: 'CONST' };
  B.normType = (t) => {
    const u = String(t == null ? '' : t).trim().toUpperCase();
    if (TYPES[u]) return u;
    return ALIAS[u] || null;
  };

  /* ================================================================ geometry (grid units) */
  /** Map a local point of part p (before rotation) to grid coordinates. */
  function xform(p, lx, ly) {
    const [w, h] = TYPES[p.type].size(p);
    const r = p.rot | 0;
    let X = lx, Y = ly;
    if (r === 1) { X = h - ly; Y = lx; }
    else if (r === 2) { X = w - lx; Y = h - ly; }
    else if (r === 3) { X = ly; Y = w - lx; }
    return [p.x + X, p.y + Y];
  }
  const rotDir = (d, r) => (r === 1 ? [-d[1], d[0]] : r === 2 ? [-d[0], -d[1]] : r === 3 ? [d[1], -d[0]] : d);
  B.xform = xform;
  B.rotDir = rotDir;
  /** Pins of a part in grid coordinates: [{name, io, x, y, dir, label}]. */
  B.pins = function (p) {
    const r = p.rot | 0;
    return TYPES[p.type].pins(p).map((q) => {
      const [x, y] = xform(p, q.x, q.y);
      return { name: q.name, io: q.io, x, y, dir: rotDir(q.dir, r), label: q.label, lx: q.x, ly: q.y };
    });
  };
  B.pinOf = (p, name) => B.pins(p).find((q) => q.name === name) || null;
  /** Bounding box of a part (rotated), grid units. */
  B.bbox = function (p) {
    const [w, h] = TYPES[p.type].size(p);
    const r = p.rot | 0;
    return r === 1 || r === 3 ? { x: p.x, y: p.y, w: h, h: w } : { x: p.x, y: p.y, w, h };
  };
  /** Body rectangle (rotated) as {x0, y0, x1, y1}. */
  B.body = function (p) {
    const b = TYPES[p.type].body(p);
    const a = xform(p, b[0], b[1]), c = xform(p, b[2], b[3]);
    return { x0: Math.min(a[0], c[0]), y0: Math.min(a[1], c[1]), x1: Math.max(a[0], c[0]), y1: Math.max(a[1], c[1]) };
  };

  /* ================================================================ validation */
  const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
  const MAX_PARTS = 400, MAX_WIRES = 1200;
  const ROUTE_BUDGET = 120000; // see B.route
  B.MAX_PARTS = MAX_PARTS;
  const clampInt = (v, a, b, d) => {
    const n = Math.round(Number(v));
    return isFinite(n) ? Math.max(a, Math.min(b, n)) : d;
  };
  const cleanLabel = (s) => {
    const l = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, '').slice(0, 12);
    return l === '__proto__' ? '' : l; // cannot be a key of the label maps in state()
  };
  B.cleanLabel = cleanLabel;
  const IN_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const OUT_POOL = ['Y', 'Z', 'X', 'W', 'V', 'U'];
  /** A label not in `used` (a Set): from the pool, else prefix + number. */
  B.freeLabel = function (type, used) {
    const k = TYPES[type] && TYPES[type].kind;
    const pool = k === 'input' ? IN_POOL : k === 'output' ? OUT_POOL : k === 'clock' ? ['CLK'] : [];
    for (const s of pool) if (!used.has(s)) return s;
    const pre = k === 'input' ? 'IN' : k === 'output' ? 'Y' : k === 'clock' ? 'CLK' : k === 'ff' ? 'FF' : type === 'HEX' ? 'HEX' : type === 'SEG7' ? 'SEG' : 'P';
    for (let i = k === 'clock' || k === 'output' ? 2 : 1; ; i++) if (!used.has(pre + i)) return pre + i;
  };
  /** Pin reference: 'id.pin', 'id' or [id, pin] → [id, pin|null]. */
  function parseRef(r) {
    if (Array.isArray(r)) return [String(r[0]), r[1] == null ? null : String(r[1])];
    const s = String(r == null ? '' : r).trim();
    const i = s.lastIndexOf('.');
    return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : [s, null];
  }

  /**
   * Check and normalize a circuit (object or JSON text). Never throws.
   * Returns {ok, circuit, errors, warnings}; ok is false only when nothing usable is left.
   */
  B.validate = function (input) {
    try {
      return validate(input);
    } catch (e) {
      // only reachable from code (an object with a throwing getter or toString), never from JSON text
      return { ok: false, circuit: null, errors: ['The circuit could not be read.'], warnings: [] };
    }
  };
  function validate(input) {
    const errors = [], warnings = [];
    const fail = (m) => ({ ok: false, circuit: null, errors: [m], warnings });
    let obj = input;
    if (typeof input === 'string') {
      const txt = input.trim();
      if (!txt) return fail('The text is empty.');
      try {
        obj = JSON.parse(txt);
      } catch (e) {
        return fail('This is not valid JSON (' + String(e.message || e).replace(/^JSON\.parse: /, '') + ').');
      }
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return fail('A circuit must be a JSON object such as {"v": 1, "parts": [ … ], "wires": [ … ]}.');
    if (obj.v != null && Number(obj.v) !== 1) return fail('This file uses circuit format version ' + String(obj.v).slice(0, 10) + '; only version 1 is supported.');
    if (!Array.isArray(obj.parts)) return fail('The circuit has no "parts" list.');
    if (obj.parts.length > MAX_PARTS) return fail('Too many parts (' + obj.parts.length + '; the limit is ' + MAX_PARTS + ').');
    const parts = [];
    const ids = new Set();
    let auto = 1;
    const freshId = () => {
      while (ids.has('p' + auto)) auto++;
      return 'p' + auto;
    };
    obj.parts.forEach((raw, k) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return warnings.push('Part #' + (k + 1) + ' is not an object and was skipped.');
      const type = B.normType(raw.type);
      if (!type) return warnings.push('Part #' + (k + 1) + ' has an unknown type "' + String(raw.type).slice(0, 20) + '" and was skipped.');
      let id = raw.id == null ? '' : String(raw.id);
      if (!ID_RE.test(id) || id === '__proto__' || ids.has(id)) {
        if (id) warnings.push('Part id "' + id.slice(0, 32) + '" is ' + (ids.has(id) ? 'used twice' : 'not valid') + '; renamed.');
        id = freshId();
      }
      ids.add(id);
      const p = { id, type, x: clampInt(raw.x, -2000, 2000, 0), y: clampInt(raw.y, -2000, 2000, 0) };
      const rot = clampInt(raw.rot, -100, 100, 0);
      if (((rot % 4) + 4) % 4) p.rot = ((rot % 4) + 4) % 4;
      if (GATES.includes(type)) p.inputs = clampInt(raw.inputs, 2, 4, 2);
      if (type === 'SWITCH' || type === 'CONST') p.value = raw.value === true || Number(raw.value) === 1 ? 1 : 0;
      if (type === 'CONST' && raw.type && String(raw.type).toUpperCase() === 'ONE' && raw.value == null) p.value = 1;
      if (type === 'CLOCK') {
        let per = clampInt(raw.period, 2, 400, 24);
        if (per % 2) per++;
        p.period = per;
      }
      if (TYPES[type].kind === 'ff' && raw.reset) p.reset = true;
      if (type === 'NOTE') p.text = String(raw.text == null ? '' : raw.text).replace(/\r/g, '').slice(0, 600);
      if (TYPES[type].labelled) {
        const l = cleanLabel(raw.label);
        if (l) p.label = l;
      }
      parts.push(p);
    });
    // labels: unique among all labeled parts; required for inputs, outputs and clocks
    const used = new Set();
    parts.forEach((p) => {
      if (!p.label) return;
      if (used.has(p.label)) {
        const old = p.label;
        let i = 2;
        while (used.has(old + i)) i++;
        p.label = old + i;
        warnings.push('Label "' + old + '" was used twice; one is now "' + p.label + '".');
      }
      used.add(p.label);
    });
    parts.forEach((p) => {
      const T = TYPES[p.type];
      if (T.labelled && !T.optLabel && !p.label) {
        p.label = B.freeLabel(p.type, used);
        used.add(p.label);
      }
    });
    // wires (the lookup has no prototype: a wire may name "constructor" or "toString" as a part)
    const byId = Object.create(null);
    parts.forEach((p) => (byId[p.id] = p));
    const wires = [];
    const driven = new Set();
    let rawW = obj.wires;
    if (rawW != null && !Array.isArray(rawW)) {
      warnings.push('"wires" is not a list and was ignored.');
      rawW = [];
    }
    (rawW || []).slice(0, MAX_WIRES).forEach((w, k) => {
      if (!w || typeof w !== 'object') return warnings.push('Wire #' + (k + 1) + ' is not an object and was skipped.');
      let [fa, fp] = parseRef(w.from);
      let [ta, tp] = parseRef(w.to);
      let A = byId[fa], Z = byId[ta];
      if (!A || !Z) return warnings.push('Wire #' + (k + 1) + ' refers to a part that does not exist and was skipped.');
      const pinsA = TYPES[A.type].pins(A), pinsZ = TYPES[Z.type].pins(Z);
      const find = (ps, name, io) => (name == null ? ps.find((q) => q.io === io) : ps.find((q) => q.name === name));
      let a = find(pinsA, fp, 'out'), z = find(pinsZ, tp, 'in');
      // written the other way around (input → output)?
      if (a && z && a.io === 'in' && z.io === 'out') {
        [A, Z, a, z] = [Z, A, z, a];
      } else if ((!a || a.io !== 'out') && (!z || z.io !== 'in')) {
        const a2 = find(pinsA, fp, 'in'), z2 = find(pinsZ, tp, 'out');
        if (a2 && z2 && a2.io === 'in' && z2.io === 'out') [A, Z, a, z] = [Z, A, z2, a2];
      }
      if (!a || a.io !== 'out' || !z || z.io !== 'in') return warnings.push('Wire #' + (k + 1) + ' does not run from an output pin to an input pin and was skipped.');
      const to = Z.id + '.' + z.name;
      if (driven.has(to)) return warnings.push('Input ' + to + ' had two wires; the second was skipped.');
      driven.add(to);
      wires.push({ from: A.id + '.' + a.name, to });
    });
    if (Array.isArray(rawW) && rawW.length > MAX_WIRES) warnings.push('Only the first ' + MAX_WIRES + ' wires were kept.');
    const circuit = { v: 1 };
    if (typeof obj.name === 'string' || typeof obj.name === 'number') {
      const nm = String(obj.name).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60);
      if (nm) circuit.name = nm;
    }
    circuit.parts = parts;
    circuit.wires = wires;
    return { ok: true, circuit, errors, warnings };
  }
  B.clone = (c) => JSON.parse(JSON.stringify(c));
  B.empty = () => ({ v: 1, parts: [], wires: [] });

  /** Natural order of signal labels: by name, then a trailing number from high to low (D3 D2 D1 D0). */
  B.labelSort = function (a, b) {
    const sa = String(a), sb = String(b);
    const ma = sa.match(/^(.*?)(\d*)$/), mb = sb.match(/^(.*?)(\d*)$/);
    const c = ma[1].localeCompare(mb[1], 'en', { sensitivity: 'base' }) || (ma[1] < mb[1] ? -1 : ma[1] > mb[1] ? 1 : 0);
    if (c) return c;
    const na = ma[2] === '' ? -1 : Number(ma[2]), nb = mb[2] === '' ? -1 : Number(mb[2]);
    return nb - na || (sa < sb ? -1 : sa > sb ? 1 : 0);
  };

  /* ================================================================ structure helpers */
  /** Part index lookups and the driver of every input pin. */
  function structure(c) {
    const idx = Object.create(null); // no prototype: ids such as "constructor" are legal
    c.parts.forEach((p, i) => (idx[p.id] = i));
    const drv = Object.create(null); // 'id.pin' (input) → 'id.pin' (output)
    c.wires.forEach((w) => (drv[w.to] = w.from));
    return { idx, drv };
  }
  /** Gates in signal-flow order (gates inside a feedback loop follow part order). Also: has a loop? */
  function gateOrder(c, st) {
    const gates = [];
    c.parts.forEach((p, i) => TYPES[p.type].kind === 'gate' && gates.push(i));
    const isGate = new Set(gates);
    const indeg = {}, succ = {};
    gates.forEach((i) => {
      indeg[i] = 0;
      succ[i] = [];
    });
    gates.forEach((i) => {
      const p = c.parts[i];
      TYPES[p.type].pins(p).forEach((q) => {
        if (q.io !== 'in') return;
        const d = st.drv[p.id + '.' + q.name];
        if (!d) return;
        const j = st.idx[d.slice(0, d.lastIndexOf('.'))];
        if (isGate.has(j)) {
          indeg[i]++;
          succ[j].push(i);
        }
      });
    });
    const order = [];
    const done = new Set();
    const ready = gates.filter((i) => indeg[i] === 0);
    let loop = false;
    while (order.length < gates.length) {
      if (!ready.length) {
        loop = true;
        const k = gates.find((i) => !done.has(i));
        ready.push(k);
        indeg[k] = 0;
      }
      ready.sort((a, b) => a - b);
      const i = ready.shift();
      if (done.has(i)) continue;
      done.add(i);
      order.push(i);
      succ[i].forEach((j) => {
        if (done.has(j)) return;
        indeg[j]--;
        if (indeg[j] === 0) ready.push(j);
      });
    }
    return { order, loop };
  }

  /**
   * Longest chain of gate delays a change can travel through: the longest path through the
   * gates and flip-flops (a flip-flop passes on only changes of CLK and R), where a feedback
   * loop (strongly connected group) of k parts counts as 2k delays.
   */
  function chainLength(c, st) {
    const nodes = [];
    c.parts.forEach((p, i) => {
      const k = TYPES[p.type].kind;
      if (k === 'gate' || k === 'ff') nodes.push(i);
    });
    if (!nodes.length) return { L: 0, at: {} };
    const isNode = new Set(nodes);
    const succ = {};
    nodes.forEach((i) => (succ[i] = []));
    nodes.forEach((i) => {
      const p = c.parts[i];
      const ff = TYPES[p.type].kind === 'ff';
      TYPES[p.type].pins(p).forEach((q) => {
        if (q.io !== 'in' || (ff && q.name !== 'CLK' && q.name !== 'R')) return;
        const d = st.drv[p.id + '.' + q.name];
        if (!d) return;
        const j = st.idx[d.slice(0, d.lastIndexOf('.'))];
        if (isNode.has(j)) succ[j].push(i);
      });
    });
    // Tarjan's strongly connected components, without recursion
    let next = 0;
    const index = {}, low = {}, onStack = new Set(), stack = [], comp = {}, comps = [];
    nodes.forEach((root) => {
      if (index[root] != null) return;
      const work = [[root, 0]];
      index[root] = low[root] = next++;
      stack.push(root);
      onStack.add(root);
      while (work.length) {
        const top = work[work.length - 1];
        const v = top[0];
        if (top[1] < succ[v].length) {
          const w = succ[v][top[1]++];
          if (index[w] == null) {
            index[w] = low[w] = next++;
            stack.push(w);
            onStack.add(w);
            work.push([w, 0]);
          } else if (onStack.has(w)) low[v] = Math.min(low[v], index[w]);
        } else {
          work.pop();
          if (work.length) {
            const u = work[work.length - 1][0];
            low[u] = Math.min(low[u], low[v]);
          }
          if (low[v] === index[v]) {
            const members = [];
            let w;
            do {
              w = stack.pop();
              onStack.delete(w);
              comp[w] = comps.length;
              members.push(w);
            } while (w !== v);
            comps.push(members);
          }
        }
      }
    });
    // components come out in reverse topological order; walk them backward (sources first) and
    // find the longest weighted path that ends in each one
    const weight = comps.map((m) => (m.length > 1 || succ[m[0]].includes(m[0]) ? 2 * m.length : 1));
    const into = comps.map((m, k) => weight[k]);
    for (let k = comps.length - 1; k >= 0; k--) {
      comps[k].forEach((v) => succ[v].forEach((w) => {
        const j = comp[w];
        if (j !== k) into[j] = Math.max(into[j], into[k] + weight[j]);
      }));
    }
    const at = {};
    let L = 0;
    nodes.forEach((i) => {
      at[i] = into[comp[i]];
      L = Math.max(L, at[i]);
    });
    return { L, at };
  }

  /* ================================================================ logic */
  /** Gate function with unknowns (null): a controlling input decides even if others are unknown. */
  function gateEval(type, v) {
    let r;
    switch (type) {
      case 'AND': case 'NAND':
        r = v.includes(0) ? 0 : v.includes(null) ? null : 1;
        break;
      case 'OR': case 'NOR':
        r = v.includes(1) ? 1 : v.includes(null) ? null : 0;
        break;
      case 'XOR': case 'XNOR':
        r = v.includes(null) ? null : v.reduce((a, b) => a ^ b, 0);
        break;
      case 'NOT': case 'BUF':
        r = v[0] == null ? null : v[0];
        break;
      default:
        r = null;
    }
    if (r != null && (type === 'NAND' || type === 'NOR' || type === 'XNOR' || type === 'NOT')) r = 1 - r;
    return r;
  }
  B.gateEval = gateEval;
  const inv = (q) => (q == null ? null : 1 - q);

  /* ================================================================ the simulator */
  /**
   * S = createSim(circuit, {keep}) — circuit must be validated. Methods:
   *   S.tick()                     one gate delay
   *   S.advance(n, cap)            up to n ticks, stopping after `cap` signal changes → {ticks, events, capped}
   *   S.settle(max)                run (clocks frozen) until nothing is pending → true if it settled
   *   S.setSource(id, v)           drive a SWITCH / BUTTON / CONST (applied on the next tick)
   *   S.schedule(t, id, v)         drive a source at a later tick (used for single steps)
   *   S.setRunning(bool), S.running, S.reset(), S.rebuild(circuit), S.pulse(n)
   *   S.value(id, pin), S.inValue(id, pin), S.ffState(id), S.netOsc(key), S.oscillating(), S.idle()
   * S.t is the time in τ; S.edges counts rising edges of the first clock since reset.
   */
  B.createSim = function (circuit, opt = {}) {
    const keep = opt.keep || 600;
    const S = { t: 0, events: 0, edges: 0, running: opt.running !== false, c: null };
    let parts = [], nets = {}, netList = [], inNet = [], pending = new Map(), old = new Map(), dirty = new Set();
    let order = [], clocks = [], ffq = Object.create(null), L = 10, affects = {}, sched = [], firstClock = null, pidx = {};
    let lastRise = -1e9, lastFall = -1e9; // when the first clock last rose and fell (for single steps)
    const hist = (v) => ({ v, h: [[-Infinity, v]] });
    const push = (n, v) => {
      const H = n.H;
      H.v = v;
      H.h.push([S.t, v]);
      if (H.h.length > 4) {
        let i = 0;
        while (i < H.h.length - 2 && H.h[i + 1][0] < S.t - keep) i++;
        if (i) H.h.splice(0, i);
      }
    };

    function compile(c, prev) {
      S.c = c;
      parts = c.parts;
      const st = structure(c);
      pidx = st.idx;
      nets = {};
      netList = [];
      inNet = parts.map(() => ({}));
      clocks = [];
      firstClock = null;
      parts.forEach((p, i) => {
        const T = TYPES[p.type];
        T.pins(p).forEach((q) => {
          if (q.io !== 'out') return;
          const key = p.id + '.' + q.name;
          const kind = T.kind === 'gate' ? 'gate' : T.kind === 'ff' ? 'ff' : 'src';
          let v = 0;
          if (p.type === 'SWITCH' || p.type === 'CONST') v = p.value ? 1 : 0;
          const n = { key, part: i, pin: q.name, kind, v, H: null, fan: [], lastStim: S.t, oscAt: -1e9 };
          const o = prev && prev.nets[key];
          if (o && o.part != null && prev.parts[o.part] && prev.parts[o.part].type === p.type) {
            n.v = kind === 'src' && (p.type === 'SWITCH' || p.type === 'CONST') ? v : o.v;
            n.H = o.H;
            n.oscAt = o.oscAt;
          }
          if (!n.H) n.H = hist(n.v);
          else if (n.H.v !== n.v) push(n, n.v);
          nets[key] = n;
          netList.push(n);
        });
        if (p.type === 'CLOCK') {
          const o = prev && prev.clocks.find((k) => k.id === p.id);
          const half = (p.period || 24) / 2;
          clocks.push({ id: p.id, i, key: p.id + '.out', half, next: o ? Math.min(o.next, S.t + half) : S.t + half });
        }
      });
      c.wires.forEach((w) => {
        const n = nets[w.from];
        const [pid, pn] = [w.to.slice(0, w.to.lastIndexOf('.')), w.to.slice(w.to.lastIndexOf('.') + 1)];
        const i = st.idx[pid];
        if (!n || i == null) return;
        inNet[i][pn] = n;
        n.fan.push(i);
      });
      // clock order: by label, the first one drives traces and steps
      clocks.sort((a, b) => B.labelSort(parts[a.i].label || '', parts[b.i].label || ''));
      firstClock = clocks[0] || null;
      const go = gateOrder(c, st);
      order = go.order;
      S.loop = go.loop;
      // flip-flop states
      const oldq = ffq;
      ffq = Object.create(null);
      parts.forEach((p) => {
        if (TYPES[p.type].kind !== 'ff') return;
        ffq[p.id] = prev && p.id in oldq ? oldq[p.id] : 0;
      });
      // settle limit: the longest chain of delays plus a margin (each feedback loop counted twice)
      const ch = chainLength(c, st);
      L = ch.L + 6;
      S.L = L;
      // each gate output has its own window: the longest chain that can end there
      netList.forEach((n) => (n.L = (ch.at[n.part] || 0) + 6));
      // which nets can a source (switch, clock …) influence?
      affects = {};
      netList.forEach((n) => {
        if (n.kind !== 'src') return;
        const seen = new Set([n.key]);
        const stack = [n];
        while (stack.length) {
          const m = stack.pop();
          m.fan.forEach((i) => {
            const p = parts[i];
            TYPES[p.type].pins(p).forEach((q) => {
              if (q.io !== 'out') return;
              const k = p.id + '.' + q.name;
              if (!seen.has(k)) {
                seen.add(k);
                stack.push(nets[k]);
              }
            });
          });
        }
        affects[n.key] = Array.from(seen);
      });
      pending = new Map();
      old = new Map();
      dirty = new Set();
      sched = prev ? prev.sched.filter((e) => nets[e.key]) : [];
    }

    const inVal = (i, name) => {
      const n = inNet[i][name];
      return n ? n.v : null;
    };
    const inOld = (i, name) => {
      const n = inNet[i][name];
      if (!n) return null;
      return old.has(n.key) ? old.get(n.key) : n.v;
    };
    function evalGate(i) {
      const p = parts[i];
      const k = p.type === 'NOT' || p.type === 'BUF' ? 1 : nIn(p);
      const v = [];
      for (let j = 0; j < k; j++) v.push(inVal(i, 'in' + j));
      return gateEval(p.type, v);
    }
    function evalFF(i) {
      const p = parts[i];
      let q = ffq[p.id];
      const R = p.reset && inNet[i].R ? inVal(i, 'R') : 0;
      if (R === 1) q = 0;
      else if (R == null) q = q === 0 ? 0 : null;
      else {
        const c1 = inVal(i, 'CLK'), c0 = inOld(i, 'CLK');
        if (c0 === 0 && c1 === 1) {
          if (p.type === 'DFF') q = inOld(i, 'D');
          else if (p.type === 'TFF') {
            const t = inOld(i, 'T');
            q = t === 0 ? q : t === 1 ? inv(q) : null;
          } else {
            const j = inOld(i, 'J'), k = inOld(i, 'K');
            if (j === 0 && k === 0) q = q;
            else if (j === 0 && k === 1) q = 0;
            else if (j === 1 && k === 0) q = 1;
            else if (j === 1 && k === 1) q = inv(q);
            else q = null;
          }
        }
      }
      ffq[p.id] = q;
      return q;
    }
    function evaluate(i) {
      const p = parts[i];
      const kind = TYPES[p.type].kind;
      if (kind === 'gate') {
        const n = nets[p.id + '.out'];
        const v = evalGate(i);
        if (v !== n.v) pending.set(n.key, v);
        else pending.delete(n.key);
      } else if (kind === 'ff') {
        const q = evalFF(i);
        const nq = nets[p.id + '.Q'], nn = nets[p.id + '.nQ'];
        if (q !== nq.v) pending.set(nq.key, q);
        if (inv(q) !== nn.v) pending.set(nn.key, inv(q));
      }
    }
    function stimulus(key) {
      (affects[key] || [key]).forEach((k) => nets[k] && (nets[k].lastStim = S.t));
    }
    function globalStimulus() {
      netList.forEach((n) => (n.lastStim = S.t));
    }
    /** Evaluate every gate once, in signal-flow order, setting outputs at once (no delay). */
    function sweep(resolve) {
      if (resolve) {
        // a loop of unknowns with every input wired settles to some definite state at power-up
        order.forEach((i) => {
          const p = parts[i];
          const n = nets[p.id + '.out'];
          if (n.v != null) return;
          const pins = TYPES[p.type].pins(p).filter((q) => q.io === 'in');
          if (pins.every((q) => inNet[i][q.name])) n.v = 0;
        });
        // the same for a flip-flop that stored "unknown" while one of its inputs had no wire: once
        // every input is wired it restarts at 0, or a toggle stage (D = ~Q) would stay unknown until Reset
        parts.forEach((p, i) => {
          if (TYPES[p.type].kind !== 'ff' || ffq[p.id] != null) return;
          if (TYPES[p.type].pins(p).every((q) => q.io !== 'in' || inNet[i][q.name])) ffq[p.id] = 0;
        });
      }
      // flip-flop outputs first: the gates they feed must see the new state (after a reset, Q = 0),
      // not the one from before, or the next clock edge would store a stale value
      parts.forEach((p, i) => {
        if (TYPES[p.type].kind !== 'ff') return;
        const q = ffq[p.id];
        nets[p.id + '.Q'].v = q;
        nets[p.id + '.nQ'].v = inv(q);
      });
      order.forEach((i) => {
        const n = nets[parts[i].id + '.out'];
        n.v = evalGate(i);
      });
      netList.forEach((n) => n.H.v !== n.v && push(n, n.v));
      parts.forEach((p, i) => dirty.add(i));
    }

    S.tick = function (frozen) {
      S.t++;
      const t = S.t;
      // 1. clocks and scheduled source changes due now
      if (!frozen && S.running) {
        clocks.forEach((k) => {
          if (k.next <= t) {
            const n = nets[k.key];
            pending.set(k.key, n.v === 1 ? 0 : 1);
            k.next = t + k.half;
          }
        });
      }
      if (sched.length) {
        sched = sched.filter((e) => {
          if (e.t > t) return true;
          if (nets[e.key]) pending.set(e.key, e.v);
          return false;
        });
      }
      // 2. apply the changes that are due
      let changed = 0;
      if (pending.size) {
        const cur = pending;
        pending = new Map();
        cur.forEach((v, key) => {
          const n = nets[key];
          if (!n || n.v === v) return;
          old.set(key, n.v);
          n.v = v;
          push(n, v);
          changed++;
          if (n.kind === 'src') {
            stimulus(key);
            if (firstClock && key === firstClock.key) {
              if (v === 1) {
                S.edges++;
                lastRise = t;
              } else lastFall = t;
            }
          } else if (n.kind === 'gate' && t > n.lastStim + n.L) n.oscAt = t;
          n.fan.forEach((i) => dirty.add(i));
        });
      }
      // 3. evaluate the parts whose inputs changed
      if (dirty.size) {
        const d = dirty;
        dirty = new Set();
        d.forEach((i) => evaluate(i));
      }
      old.clear();
      S.events += changed;
      return changed;
    };
    S.advance = function (n, cap = 1e9) {
      let ev = 0, k = 0;
      for (; k < n; k++) {
        ev += S.tick();
        if (ev > cap) return { ticks: k + 1, events: ev, capped: true };
      }
      return { ticks: k, events: ev, capped: false };
    };
    S.idle = () => pending.size === 0 && dirty.size === 0 && sched.length === 0;
    /** Run with the clocks frozen until nothing is pending (or max ticks). Keeps the clock phase. */
    S.settle = function (max) {
      max = max || 4 * L + 40;
      const t0 = S.t;
      let k = 0;
      while (!S.idle() && k < max) {
        S.tick(true);
        k++;
      }
      clocks.forEach((c) => (c.next += S.t - t0));
      return S.idle();
    };
    S.setSource = function (id, v) {
      const n = nets[id + '.out'];
      if (!n || n.kind !== 'src') return false;
      v = v == null ? null : v ? 1 : 0;
      const p = parts[n.part];
      if (p.type === 'SWITCH' || p.type === 'CONST') p.value = v ? 1 : 0;
      if (n.v !== v || pending.has(n.key)) pending.set(n.key, v);
      return true;
    };
    S.schedule = function (t, id, v) {
      sched.push({ t, key: id + '.out', v: v ? 1 : 0 });
    };
    S.setRunning = function (on) {
      on = !!on;
      if (on && !S.running) clocks.forEach((k) => (k.next = S.t + 1));
      S.running = on;
    };
    S.clockLevel = (id) => (nets[id + '.out'] ? nets[id + '.out'].v : null);
    S.firstClock = () => (firstClock ? firstClock.id : null);
    S.hasClock = () => clocks.length > 0;
    /** One rising edge (or n) of the first clock, settled — clocks are paused first. */
    S.pulse = function (n = 1) {
      if (!firstClock) return false;
      S.running = false;
      sched = sched.filter((e) => e.key !== firstClock.key);
      const id = firstClock.id;
      for (let k = 0; k < n; k++) {
        if (nets[firstClock.key].v !== 0) {
          pending.set(firstClock.key, 0);
          S.settle();
        }
        pending.set(firstClock.key, 1);
        S.settle();
        pending.set(firstClock.key, 0);
        S.settle();
      }
      return id;
    };
    /** A single rising edge that plays out in time (for the Step button): rise now, fall half a period later. */
    S.stepAnimated = function () {
      if (!firstClock) return false;
      S.running = false;
      const key = firstClock.key;
      // rising edges asked for earlier that have not happened yet (several quick presses of Step):
      // each press must still give its own edge, so they are replayed as short pulses before this one
      const owed = sched.filter((e) => e.key === key && e.v === 1).length;
      sched = sched.filter((e) => e.key !== key);
      const n = nets[key];
      // Rising edges come at least 2 × quick apart (8 τ, or the clock's own period if that is
      // shorter), so the logic between the flip-flops has settled before the next edge.
      const width = Math.max(2, firstClock.half), quick = Math.min(width, 4);
      let t = S.t + 1;
      if (n.v !== 0) {
        sched.push({ t, key, v: 0 });
        t += 2;
      } else t = Math.max(t, lastFall + 2);
      t = Math.max(t, lastRise + 2 * quick);
      for (let k = 0; k < owed; k++) {
        sched.push({ t, key, v: 1 });
        sched.push({ t: t + quick, key, v: 0 });
        t += 2 * quick;
      }
      sched.push({ t, key, v: 1 });
      sched.push({ t: t + width, key, v: 0 });
      return true;
    };
    /** Power-up reset: flip-flops to 0, gates re-evaluated, clocks low. */
    S.reset = function () {
      Object.keys(ffq).forEach((k) => (ffq[k] = 0));
      pending.clear();
      sched = [];
      netList.forEach((n) => {
        if (n.kind === 'gate') n.v = 0;
        else if (n.kind === 'src') {
          const p = parts[n.part];
          if (p.type === 'CLOCK' || p.type === 'BUTTON') n.v = 0;
          else n.v = p.value ? 1 : 0;
        }
        n.oscAt = -1e9;
      });
      clocks.forEach((k) => (k.next = S.t + k.half));
      sweep(false);
      globalStimulus();
      S.edges = 0;
    };
    /** Structural change: keep what still exists, resolve unknown loops, re-evaluate. */
    S.rebuild = function (c) {
      const prev = { nets, parts, clocks, sched };
      compile(c, prev);
      sweep(true);
      globalStimulus();
    };
    S.value = (id, pinName) => {
      const n = nets[id + '.' + (pinName || 'out')];
      return n ? n.v : null;
    };
    S.net = (key) => nets[key] || null;
    S.inValue = (id, pinName) => {
      const i = pidx[id];
      return i == null ? null : inVal(i, pinName);
    };
    S.inNet = (id, pinName) => {
      const i = pidx[id];
      return i == null ? null : inNet[i][pinName] || null;
    };
    S.ffState = (id) => (id in ffq ? ffq[id] : null);
    S.netOsc = (key) => {
      const n = nets[key];
      return !!n && S.t - n.oscAt < 2 * n.L + 8;
    };
    S.oscillating = () => netList.some((n) => S.t - n.oscAt < 2 * n.L + 8);
    S.nets = () => netList;

    compile(circuit, null);
    S.reset();
    return S;
  };

  /* ================================================================ analysis */
  const lab = (p) => p.label || p.id;
  B.ioLists = function (c) {
    const inputs = c.parts.filter((p) => p.type === 'SWITCH' || p.type === 'BUTTON').map(lab).sort(B.labelSort);
    const outputs = c.parts.filter((p) => p.type === 'LED').map(lab).sort(B.labelSort);
    const clocks = c.parts.filter((p) => p.type === 'CLOCK').map(lab).sort(B.labelSort);
    return { inputs, outputs, clocks };
  };
  B.isSequential = function (c) {
    if (c.parts.some((p) => TYPES[p.type].kind === 'ff' || p.type === 'CLOCK')) return true;
    return gateOrder(c, structure(c)).loop;
  };
  const bitChar = (v) => (v == null ? 'X' : String(v));

  /**
   * Truth table of a combinational circuit (≤ 6 inputs): {inputs, outputs, sequential, rows:[{in:[..], out:{}}],
   * truth: {label: '0110…'} (rows 0…2^n−1, first input = MSB), sop: {label: {text, html, terms}} (≤ 4 inputs)}.
   * Unknown outputs show as X, outputs that never settle as ~.
   */
  B.analyze = function (c, o = {}) {
    const io = B.ioLists(c);
    const res = { inputs: io.inputs, outputs: io.outputs, clocks: io.clocks, sequential: B.isSequential(c), truth: null, rows: null, sop: null, tooMany: false, unsettled: false };
    if (res.sequential) return res;
    const n = io.inputs.length;
    if (n > (o.maxInputs || 6)) {
      res.tooMany = true;
      return res;
    }
    const cc = B.clone(c);
    const S = B.createSim(cc, { keep: 4, running: false });
    const byLabel = Object.create(null);
    cc.parts.forEach((p) => (byLabel[lab(p)] = p));
    const rows = [];
    const truth = {};
    io.outputs.forEach((l) => (truth[l] = ''));
    for (let r = 0; r < 1 << n; r++) {
      const bits = io.inputs.map((_, k) => (r >> (n - 1 - k)) & 1);
      io.inputs.forEach((l, k) => S.setSource(byLabel[l].id, bits[k]));
      const ok = S.settle();
      if (!ok) res.unsettled = true;
      const out = {};
      io.outputs.forEach((l) => {
        const v = ok ? S.inValue(byLabel[l].id, 'in') : '~';
        out[l] = v;
        truth[l] += v === '~' ? '~' : bitChar(v);
      });
      rows.push({ in: bits, out });
    }
    res.rows = rows;
    res.truth = truth;
    if (n <= 4 && EL.dlogic && EL.dlogic.minimize) {
      res.sop = {};
      io.outputs.forEach((l) => {
        const col = truth[l];
        if (/[X~]/.test(col)) {
          res.sop[l] = null;
          return;
        }
        const ones = [];
        for (let r = 0; r < col.length; r++) if (col[r] === '1') ones.push(r);
        const m = EL.dlogic.minimize(n, ones);
        res.sop[l] = sopOf(m, n, io.inputs);
      });
    }
    return res;
  };
  B.analyse = B.analyze; // the name used in docs/ADDING-CONTENT.md; kept so existing callers keep working
  /** Minimal SOP as plain text (A'B + AB') and as term lists [[{name, neg}]]. */
  function sopOf(m, n, names) {
    if (m.constant === 0 || !m.terms.length) return { text: '0', terms: [], constant: 0 };
    if (m.constant === 1) return { text: '1', terms: [[]], constant: 1 };
    const terms = m.terms.map((p) => {
      const lits = [];
      for (let i = 0; i < n; i++) {
        const bit = 1 << (n - 1 - i);
        if (p.m & bit) continue;
        lits.push({ name: names[i], neg: !(p.v & bit) });
      }
      return lits;
    });
    const text = terms.map((t) => (t.length ? t.map((l) => l.name + (l.neg ? "'" : '')).join(names.some((s) => s.length > 1) ? '·' : '') : '1')).join(' + ');
    return { text, terms, constant: null };
  }

  /**
   * Outputs after each of n rising edges of the first clock, starting from reset, with the switches as
   * they are now: {CLK: 'CLK', states: [{label: v}...], trace: {label: '0110…'}} or null without a clock.
   */
  B.trace = function (c, n = 8) {
    const io = B.ioLists(c);
    if (!io.clocks.length) return null;
    const cc = B.clone(c);
    const S = B.createSim(cc, { keep: 4, running: false });
    S.settle();
    const byLabel = Object.create(null);
    cc.parts.forEach((p) => (byLabel[lab(p)] = p));
    const trace = {};
    io.outputs.forEach((l) => (trace[l] = ''));
    // hex displays add one hex digit per edge (X when an input is unknown)
    const hexes = cc.parts.filter((p) => p.type === 'HEX' && !Object.prototype.hasOwnProperty.call(trace, lab(p)));
    hexes.forEach((p) => (trace[lab(p)] = ''));
    const hexChar = (p) => {
      const b = ['b3', 'b2', 'b1', 'b0'].map((nm) => S.inValue(p.id, nm));
      return b.includes(null) ? 'X' : b.reduce((a, x) => a * 2 + x, 0).toString(16).toUpperCase();
    };
    const fc = cc.parts.find((p) => p.id === S.firstClock());
    for (let k = 0; k < n; k++) {
      // rising edge, settle, read; then the falling edge
      S.setSource(fc.id, 0);
      S.settle();
      S.setSource(fc.id, 1);
      const ok = S.settle();
      io.outputs.forEach((l) => (trace[l] += ok ? bitChar(S.inValue(byLabel[l].id, 'in')) : '~'));
      hexes.forEach((p) => (trace[lab(p)] += ok ? hexChar(p) : '~'));
      S.setSource(fc.id, 0);
      S.settle();
    }
    return { clock: lab(fc), trace };
  };

  /* ================================================================ wire routing */
  /**
   * Orthogonal routes for every wire: returns [{w, net, pts:[[x,y]...]}] in grid units.
   * Each route leaves its output pin and enters its input pin straight, prefers short routes with
   * few bends, and avoids running along another net's wire, through parts or through other pins.
   */
  B.route = function (c, only) {
    const byId = Object.create(null);
    c.parts.forEach((p) => (byId[p.id] = p));
    const bodies = c.parts.map((p) => ({ id: p.id, r: B.body(p), stamp: 0 }));
    // the caption above a labeled flip-flop or display: wires should not run through it
    c.parts.forEach((p) => {
      if (!p.label || (p.rot | 0) || !(TYPES[p.type].kind === 'ff' || p.type === 'HEX' || p.type === 'SEG7')) return;
      const r = B.body(p);
      bodies.push({ id: p.id + '#label', r: { x0: r.x0, y0: r.y0 - 2, x1: r.x1, y1: r.y0 }, stamp: 0, soft: 25 });
    });
    const PK = (x, y) => (x + 4096) * 16384 + (y + 4096); // numeric key of a grid point
    const pinPts = new Map(); // point → key of the pin
    c.parts.forEach((p) => B.pins(p).forEach((q) => pinPts.set(PK(q.x, q.y), p.id + '.' + q.name)));
    // bodies in 8×8 buckets, so a segment only looks at parts near it
    const CELL = 8, cells = new Map();
    bodies.forEach((bd) => {
      for (let cx = Math.floor(bd.r.x0 / CELL); cx <= Math.floor(bd.r.x1 / CELL); cx++) {
        for (let cy = Math.floor(bd.r.y0 / CELL); cy <= Math.floor(bd.r.y1 / CELL); cy++) {
          const k = cx * 100003 + cy;
          if (cells.has(k)) cells.get(k).push(bd);
          else cells.set(k, [bd]);
        }
      }
    });
    let stamp = 0;
    // Work done so far (candidate routes scored, long ones count more). A circuit of ordinary size
    // stays far below ROUTE_BUDGET; past it the search is cut down so that a huge fan-out or parts
    // thousands of grid units apart can never freeze the page: first no T-junction and long-stub
    // search, then (3 × the budget) only the four simplest shapes per wire.
    let work = 0;
    const H = new Map(), V = new Map(); // y → [{a, b, net}], x → [...]
    const pts = new Map(); // point → Set(net) of bends / ends
    const add = (m, k, s) => (m.has(k) ? m.get(k).push(s) : m.set(k, [s]));
    const out = [];
    const prevRoutes = only && only.prev;
    c.wires.forEach((w) => {
      const [fa, fp] = [w.from.slice(0, w.from.lastIndexOf('.')), w.from.slice(w.from.lastIndexOf('.') + 1)];
      const [ta, tp] = [w.to.slice(0, w.to.lastIndexOf('.')), w.to.slice(w.to.lastIndexOf('.') + 1)];
      const A = byId[fa], Z = byId[ta];
      if (!A || !Z) return;
      const pa = B.pinOf(A, fp), pz = B.pinOf(Z, tp);
      if (!pa || !pz) return;
      const net = w.from;
      let best = null;
      const reuse = prevRoutes && prevRoutes.get(w.from + '>' + w.to);
      if (reuse && reuse.key === pa.x + ',' + pa.y + ',' + pz.x + ',' + pz.y + ',' + pa.dir + pz.dir && !(only.moved && (only.moved.has(fa) || only.moved.has(ta))) &&
          ((reuse.pts[0][0] === pa.x && reuse.pts[0][1] === pa.y) || onNet(reuse.pts[0], net))) {
        best = { pts: reuse.pts };
      } else best = bestRoute(pa, pz, net, A.id, Z.id);
      const r = { w, net, pts: best.pts, key: pa.x + ',' + pa.y + ',' + pz.x + ',' + pz.y + ',' + pa.dir + pz.dir };
      out.push(r);
      // register segments
      const P = r.pts;
      for (let i = 1; i < P.length; i++) {
        const [x0, y0] = P[i - 1], [x1, y1] = P[i];
        if (y0 === y1) add(H, y0, { a: Math.min(x0, x1), b: Math.max(x0, x1), net });
        else add(V, x0, { a: Math.min(y0, y1), b: Math.max(y0, y1), net });
      }
      P.forEach(([x, y]) => {
        const k = PK(x, y);
        if (!pts.has(k)) pts.set(k, new Set());
        pts.get(k).add(net);
      });
    });
    return out;

    /** Is grid point q on an already routed segment of this net? */
    function onNet(q, net) {
      const [x, y] = q;
      return ((H.get(y) || []).some((sg) => sg.net === net && x >= sg.a && x <= sg.b)) ||
        ((V.get(x) || []).some((sg) => sg.net === net && y >= sg.a && y <= sg.b));
    }
    /** Points on this net's routed segments where a new branch could start (bends, ends and lined-up points). */
    function branchPoints(net, pa, b) {
      const set = new Map();
      const addP = (x, y) => {
        if (x === pa.x && y === pa.y) return;
        set.set(x + ',' + y, [x, y]);
      };
      H.forEach((list, y) => list.forEach((sg) => {
        if (sg.net !== net) return;
        addP(sg.a, y);
        addP(sg.b, y);
        if (b[0] > sg.a && b[0] < sg.b) addP(b[0], y);
        for (let x = sg.a + 1; x < sg.b; x++) if (Math.abs(x - b[0]) <= 8) addP(x, y);
      }));
      V.forEach((list, x) => list.forEach((sg) => {
        if (sg.net !== net) return;
        addP(x, sg.a);
        addP(x, sg.b);
        if (b[1] > sg.a && b[1] < sg.b) addP(x, b[1]);
        for (let y = sg.a + 1; y < sg.b; y++) if (Math.abs(y - b[1]) <= 8) addP(x, y);
      }));
      return Array.from(set.values()).slice(0, 80);
    }

    /** Channel positions to try between lo and hi: every one near the middle and the ends, every 4th elsewhere. */
    function scan(lo, hi, mid, e1, e2) {
      if (hi - lo <= 40) {
        const r = [];
        for (let m = lo; m <= hi; m++) r.push(m);
        return r;
      }
      const r = [];
      for (let m = lo; m <= hi; m++) {
        if (Math.abs(m - mid) <= 10 || Math.abs(m - e1) <= 5 || Math.abs(m - e2) <= 5 || m === lo || m === hi || (m - lo) % 4 === 0) r.push(m);
      }
      return r;
    }
    function bestRoute(pa, pz, net, aid, zid) {
      const a = [pa.x + pa.dir[0], pa.y + pa.dir[1]];
      const b = [pz.x + pz.dir[0], pz.y + pz.dir[1]];
      const P0 = [pa.x, pa.y], P1 = [pz.x, pz.y];
      const cands = [];
      cands.push([P0, a, [b[0], a[1]], b, P1]);
      cands.push([P0, a, [a[0], b[1]], b, P1]);
      const ba = bodies.find((q) => q.id === aid).r, bz = bodies.find((q) => q.id === zid).r;
      const xs0 = Math.min(a[0], b[0]) - 6, xs1 = Math.max(a[0], b[0]) + 6;
      const xm = Math.round((a[0] + b[0]) / 2);
      const ys0 = Math.min(a[1], b[1], ba.y0, bz.y0) - 3, ys1 = Math.max(a[1], b[1], ba.y1, bz.y1) + 3;
      const ym = Math.round((a[1] + b[1]) / 2);
      const full = work < ROUTE_BUDGET, minimal = work >= 3 * ROUTE_BUDGET;
      const XS = minimal ? [xm] : scan(xs0, xs1, xm, a[0], b[0]);
      XS.forEach((m) => cands.push([P0, a, [m, a[1]], [m, b[1]], b, P1, m - xm]));
      const YS = minimal ? [ym] : scan(ys0, ys1, ym, a[1], b[1]);
      YS.forEach((m) => cands.push([P0, a, [a[0], m], [b[0], m], b, P1, m - ym]));
      let best = null;
      const tryAll = (list) => list.forEach((cd) => {
        const branch = cd[cd.length - 1] === 'br' && cd.pop();
        const off = typeof cd[cd.length - 1] === 'number' ? cd.pop() : 0;
        const P = simplify(cd);
        if (!P) return;
        const extra = Math.abs(off) * 0.05;
        const cost = score(P, pa, pz, net, aid, zid, branch, best ? best.cost - extra : Infinity) + extra;
        if (!best || cost < best.cost) best = { pts: P, cost };
      });
      tryAll(cands);
      // A net that already has wires: a branch may start anywhere on them (a T junction)
      if (full && c.wires.length <= 400) {
        const bp = branchPoints(net, pa, b);
        if (bp.length) {
          const more = [];
          bp.forEach((S) => {
            more.push([S, [b[0], S[1]], b, P1, 'br']);
            more.push([S, [S[0], b[1]], b, P1, 'br']);
            scan(Math.min(S[0], b[0]) - 3, Math.max(S[0], b[0]) + 3, Math.round((S[0] + b[0]) / 2), S[0], b[0]).forEach((m) => more.push([S, [m, S[1]], [m, b[1]], b, P1, 'br']));
            scan(Math.min(S[1], b[1]) - 3, Math.max(S[1], b[1]) + 3, Math.round((S[1] + b[1]) / 2), S[1], b[1]).forEach((m) => more.push([S, [S[0], m], [b[0], m], b, P1, 'br']));
          });
          tryAll(more);
        }
      }
      // Something in the way (another net, a body or a pin)? Also try longer exit and entry stubs,
      // so feedback wires of a latch do not share a column with the other output.
      if (full && best && best.cost > plain(best.pts) + 20 && c.wires.length <= 400) {
        const more = [];
        const ext = c.wires.length > 120 ? [0, 1, 2] : [0, 1, 2, 3, 4];
        ext.forEach((e1) => ext.forEach((e2) => {
          if (!e1 && !e2) return;
          const A2 = [a[0] + pa.dir[0] * e1, a[1] + pa.dir[1] * e1];
          const B2 = [b[0] + pz.dir[0] * e2, b[1] + pz.dir[1] * e2];
          YS.forEach((m) => more.push([P0, A2, [A2[0], m], [B2[0], m], B2, P1, m - ym + e1 + e2]));
          XS.forEach((m) => more.push([P0, A2, [m, A2[1]], [m, B2[1]], B2, P1, m - xm + e1 + e2]));
        }));
        tryAll(more);
      }
      return best || { pts: [P0, P1] };
    }
    function plain(P) {
      let L = (P.length - 2) * 3;
      for (let i = 1; i < P.length; i++) L += Math.abs(P[i][0] - P[i - 1][0]) + Math.abs(P[i][1] - P[i - 1][1]);
      return L;
    }
    function simplify(P) {
      const q = [];
      P.forEach((p) => {
        const l = q[q.length - 1];
        if (l && l[0] === p[0] && l[1] === p[1]) return;
        q.push([p[0], p[1]]);
      });
      // drop collinear middle points
      for (let i = q.length - 2; i >= 1; i--) {
        const [x0, y0] = q[i - 1], [x1, y1] = q[i], [x2, y2] = q[i + 1];
        if ((x0 === x1 && x1 === x2) || (y0 === y1 && y1 === y2)) q.splice(i, 1);
      }
      for (let i = 1; i < q.length; i++) if (q[i][0] !== q[i - 1][0] && q[i][1] !== q[i - 1][1]) return null;
      return q;
    }
    function remainingAfter(P, i) {
      let L = 0;
      for (let j = i + 1; j < P.length; j++) L += Math.abs(P[j][0] - P[j - 1][0]) + Math.abs(P[j][1] - P[j - 1][1]);
      return L;
    }
    function score(P, pa, pz, net, aid, zid, branch, bound = Infinity) {
      let cost = branch ? 2 : 0;
      const n = P.length;
      if (n < 2) return 1e9;
      // leave and arrive straight
      const d0 = [Math.sign(P[1][0] - P[0][0]), Math.sign(P[1][1] - P[0][1])];
      if (branch) {
        // a branch must leave its trunk sideways, not run back along it
        const along = d0[1] === 0 ? (H.get(P[0][1]) || []) : (V.get(P[0][0]) || []);
        const c0 = d0[1] === 0 ? P[0][0] : P[0][1];
        const c1 = c0 + (d0[1] === 0 ? d0[0] : d0[1]);
        if (along.some((sg) => sg.net === net && Math.min(c0, c1) >= sg.a && Math.max(c0, c1) <= sg.b)) cost += 1000;
        if (pinPts.has(PK(P[0][0], P[0][1]))) cost += 1000;
      } else if (d0[0] !== pa.dir[0] || d0[1] !== pa.dir[1]) cost += 1000;
      const d1 = [Math.sign(P[n - 2][0] - P[n - 1][0]), Math.sign(P[n - 2][1] - P[n - 1][1])];
      if (d1[0] !== pz.dir[0] || d1[1] !== pz.dir[1]) cost += 1000;
      cost += (n - 2) * 3;
      // cheap part first: length and U-turns; a same-net overlap can give back at most 0.6 of a length
      let L = 0;
      for (let i = 1; i < n; i++) {
        const [x0, y0] = P[i - 1], [x1, y1] = P[i];
        L += Math.abs(x1 - x0) + Math.abs(y1 - y0);
        if (i > 1) {
          const [xa, ya] = P[i - 2];
          if ((Math.sign(x1 - x0) && Math.sign(x1 - x0) === -Math.sign(x0 - xa)) || (Math.sign(y1 - y0) && Math.sign(y1 - y0) === -Math.sign(y0 - ya))) cost += 1000;
        }
      }
      work += 1 + (L >> 6);
      let lower = cost + 0.4 * L;
      if (lower >= bound) return lower;
      cost += L;
      const kFirst = PK(P[0][0], P[0][1]), kLast = PK(P[n - 1][0], P[n - 1][1]);
      for (let i = 1; i < n; i++) {
        const [x0, y0] = P[i - 1], [x1, y1] = P[i];
        const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
        const horiz = y0 === y1;
        const lo = horiz ? Math.min(x0, x1) : Math.min(y0, y1), hi = horiz ? Math.max(x0, x1) : Math.max(y0, y1);
        const list = (horiz ? H.get(y0) : V.get(x0)) || [];
        work += (list.length + hi - lo) >> 5;
        let same = 0;
        for (const sg of list) {
          const ov = Math.min(hi, sg.b) - Math.max(lo, sg.a);
          if (sg.net === net) {
            if (ov > same) same = ov;
          } else if (ov > 0) cost += 200 + ov * 4;
          else if (ov === 0) cost += 30; // touching end to end looks like one wire
          else if (ov >= -2) cost += 15; // in line with a small gap: also reads as one wire
        }
        cost -= Math.min(len, same) * 0.6;
        // crossing a part body, or running along its outline
        stamp++;
        const ca = Math.floor(lo / CELL), cb = Math.floor(hi / CELL), cf = Math.floor((horiz ? y0 : x0) / CELL);
        for (let cc = ca; cc <= cb; cc++) {
          const list2 = cells.get(horiz ? cc * 100003 + cf : cf * 100003 + cc);
          if (!list2) continue;
          for (const bd of list2) {
            if (bd.stamp === stamp) continue;
            bd.stamp = stamp;
            const r = bd.r;
            const hit = horiz ? y0 > r.y0 && y0 < r.y1 && hi > r.x0 && lo < r.x1 : x0 > r.x0 && x0 < r.x1 && hi > r.y0 && lo < r.y1;
            if (bd.soft) {
              if (hit) cost += bd.soft;
            } else if (hit) cost += bd.id === aid || bd.id === zid ? 400 : 60;
            else if (horiz ? (y0 === r.y0 || y0 === r.y1) && hi > r.x0 && lo < r.x1 : (x0 === r.x0 || x0 === r.x1) && hi > r.y0 && lo < r.y1) cost += 30;
          }
        }
        // points of this segment that are pins or bends of other nets (would look connected)
        for (let k = lo; k <= hi; k++) {
          const key = horiz ? PK(k, y0) : PK(x0, k);
          if (key !== kFirst && key !== kLast && pinPts.has(key)) cost += 80;
          const ns = pts.get(key);
          if (ns && !(ns.size === 1 && ns.has(net))) cost += 40;
        }
        // the ends of this segment on another net's segment
        for (const [x, y] of [[x0, y0], [x1, y1]]) {
          for (const sg of H.get(y) || []) if (sg.net !== net && x > sg.a && x < sg.b) cost += 40;
          for (const sg of V.get(x) || []) if (sg.net !== net && y > sg.a && y < sg.b) cost += 40;
        }
        if (cost - 0.6 * remainingAfter(P, i) >= bound) return cost;
      }
      return cost;
    }
  };
  /** Junction dots: points where three or more wire branches of one net meet. */
  B.junctions = function (routes) {
    const byNet = new Map();
    routes.forEach((r) => {
      if (!byNet.has(r.net)) byNet.set(r.net, []);
      byNet.get(r.net).push(r.pts);
    });
    const dots = [];
    byNet.forEach((list, net) => {
      if (list.length < 2) return;
      const deg = new Map();
      const edges = new Set();
      list.forEach((P) => {
        for (let i = 1; i < P.length; i++) {
          let [x, y] = P[i - 1];
          const [x1, y1] = P[i];
          const dx = Math.sign(x1 - x), dy = Math.sign(y1 - y);
          while (x !== x1 || y !== y1) {
            const nx = x + dx, ny = y + dy;
            const k = x < nx || y < ny ? x + ',' + y + '|' + nx + ',' + ny : nx + ',' + ny + '|' + x + ',' + y;
            if (!edges.has(k)) {
              edges.add(k);
              deg.set(x + ',' + y, (deg.get(x + ',' + y) || 0) + 1);
              deg.set(nx + ',' + ny, (deg.get(nx + ',' + ny) || 0) + 1);
            }
            x = nx;
            y = ny;
          }
        }
      });
      deg.forEach((d, k) => {
        if (d >= 3) {
          const [x, y] = k.split(',').map(Number);
          dots.push({ x, y, net });
        }
      });
    });
    return dots;
  };

  /* ================================================================ presets */
  const presetList = [];
  /**
   * Register a preset circuit. def: {title, description, circuit, group}. The circuit is validated;
   * an invalid one is reported (EL.warn) and not added. Returns true when added.
   */
  B.addPreset = function (id, def) {
    id = String(id || '');
    if (!ID_RE.test(id)) {
      EL.warn('Builder preset id "' + id + '" is not valid (letters, digits, - and _).');
      return false;
    }
    if (!def || !def.circuit) {
      EL.warn('Builder preset ' + id + ' has no circuit.');
      return false;
    }
    const v = B.validate(def.circuit);
    if (!v.ok) {
      EL.warn('Builder preset ' + id + ': ' + v.errors.join(' '));
      return false;
    }
    if (v.warnings.length) EL.warn('Builder preset ' + id + ': ' + v.warnings.join(' '));
    const k = presetList.findIndex((p) => p.id === id);
    const entry = { id, title: String(def.title || id), description: String(def.description || ''), group: def.group || 'More', circuit: v.circuit };
    if (k >= 0) {
      EL.warn('Builder preset ' + id + ' was defined twice; the later definition wins.');
      presetList[k] = entry;
    } else presetList.push(entry);
    if (B._onPresets) B._onPresets.forEach((f) => f());
    return true;
  };
  B._onPresets = [];
  Object.defineProperty(B, 'presets', {
    get: () => Object.freeze(presetList.map((p) => Object.freeze({ id: p.id, title: p.title, description: p.description, group: p.group }))),
    enumerable: true,
  });
  B.getPreset = function (id) {
    const p = presetList.find((x) => x.id === id);
    return p ? { id: p.id, title: p.title, description: p.description, group: p.group, circuit: B.clone(p.circuit) } : null;
  };
  // presets queued by packs that loaded before this one: (EL.builderQueue = EL.builderQueue || []).push([id, def])
  B._drainQueue = function () {
    const q = EL.builderQueue;
    if (Array.isArray(q)) while (q.length) {
      const [id, def] = q.shift();
      B.addPreset(id, def);
    }
  };
})();
