/* Sim: logic-fault-bench (interactive) — a 2-to-1 multiplexer built from a 74LS00 and a 74LS04, with a
 * hidden fault. The learner sets the inputs, compares F with the truth table F = S ? B : A, and probes
 * the pins with a logic probe (HIGH / LOW / PULSE LEDs plus a voltmeter reading), a logic pulser and a
 * current tracer, then names the fault.
 * Electrical model (LS TTL, 5 V): a driven HIGH reads 3.4 V, a driven LOW 0.2 V; a node shorted to
 * ground 0.0 V, to +5 V 5.0 V; a floating net of TTL inputs about 1.6 V ("bad level", but the inputs act
 * HIGH); two outputs fighting through a solder bridge about 0.9 V (bad level, the inputs read LOW).
 * The probe lights HIGH above 2.0 V and LOW below 0.8 V. A pulser overrides any normally driven or
 * floating node but cannot move a node shorted to a supply rail. The tracer senses pulsing current in
 * the lead of the pin it is held over: strong into a short or into an overridden output, weak into an
 * ordinary input, none into a pin that is open inside the chip.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = EL.famKit;

  const FAULTS = [
    { id: 'u1-3-gnd', label: 'U1 pin 3 (output of gate a) shorted to ground inside the chip' },
    { id: 'u1-9-gnd', label: 'U1 pin 9 (input of gate c) shorted to ground inside the chip' },
    { id: 'u1-3-open', label: 'U1 pin 3 (output of gate a) open inside the chip' },
    { id: 'u1-10-open', label: 'U1 pin 10 (input of gate c) open inside the chip' },
    { id: 'trace-s-u1-5', label: 'Open trace between switch S and U1 pin 5' },
    { id: 'bridge-4-5', label: 'Solder bridge between U1 pins 4 and 5' },
    { id: 'u2-1-vcc', label: 'U2 pin 1 (inverter input) shorted to +5 V inside the chip' },
    { id: 'q-trace-gnd', label: 'Trace from U1 pin 6 to pin 10 shorted to ground' },
  ];
  // extra answers that are never the hidden fault
  const DISTRACT = [
    { id: 'u2-power', label: 'U2 has no supply (pin 14 not connected)' },
    { id: 'u1-8-open', label: 'U1 pin 8 (output of gate c) open inside the chip' },
  ];
  const ANSWERS = FAULTS.concat(DISTRACT);
  const FIDS = FAULTS.map((f) => f.id);
  const VH = 3.4, VL = 0.2, VZ = 1.6, VX = 0.9;

  /* Pads (probe points), in a 700 × 380 design frame. seg: the net segment the pad is on (before faults). */
  const PADS = {
    'U1-1': { x: 318, y: 74.7, seg: 'A', role: 'in' },
    'U1-2': { x: 318, y: 101.3, seg: 'Sb', role: 'in' },
    'U1-3': { x: 424, y: 88, seg: 'P', role: 'out' },
    'U1-4': { x: 318, y: 244.7, seg: 'B', role: 'in' },
    'U1-5': { x: 318, y: 271.3, seg: 'S', role: 'in' },
    'U1-6': { x: 424, y: 258, seg: 'Q', role: 'out' },
    'U1-9': { x: 528, y: 158.7, seg: 'P', role: 'in' },
    'U1-10': { x: 528, y: 185.3, seg: 'Q', role: 'in' },
    'U1-8': { x: 634, y: 172, seg: 'F', role: 'out' },
    'U2-1': { x: 150, y: 330, seg: 'S', role: 'in' },
    'U2-2': { x: 246, y: 330, seg: 'Sb', role: 'out' },
    'U1-14': { x: 512, y: 312, seg: 'VCC', role: 'pwr' },
    'U1-7': { x: 600, y: 312, seg: 'GND', role: 'pwr' },
    'U2-14': { x: 512, y: 352, seg: 'VCC', role: 'pwr' },
    'U2-7': { x: 600, y: 352, seg: 'GND', role: 'pwr' },
  };
  const PAD_IDS = Object.keys(PADS);

  /** Which segment a pad belongs to under a fault (an open trace splits S; a bridge merges B and S). */
  function segOf(pad, fault) {
    let s = PADS[pad].seg;
    if (fault === 'trace-s-u1-5' && pad === 'U1-5') s = 'S5';
    if (fault === 'bridge-4-5' && (s === 'B' || s === 'S')) s = 'BS';
    return s;
  }

  const val = (cls, V, stuck) => ({ cls, V, stuck: !!stuck, seen: cls === 'H' || cls === 'Z' ? 1 : 0 });

  /**
   * Solve the board. inp {A, B, S}; force: {seg, v} from the pulser (or null).
   * Returns segment values, the gate outputs and F.
   */
  function solve(inp, fault, force) {
    const seg = {};
    const forced = (name) => force && force.seg === name;
    const pick = (name, normal, stuckVal) => {
      if (stuckVal) return stuckVal;
      if (forced(name)) return force.v ? val('H', 4.6) : val('L', 0.05);
      return normal;
    };
    const drive = (b) => (b ? val('H', VH) : val('L', VL));
    // inputs from the switches
    seg.A = pick('A', drive(inp.A));
    if (fault === 'bridge-4-5') {
      const both = inp.B === inp.S ? drive(inp.B) : val('X', VX);
      seg.BS = pick('BS', both);
      seg.B = seg.BS;
      seg.S = seg.BS;
    } else {
      seg.B = pick('B', drive(inp.B));
      seg.S = pick('S', drive(inp.S), fault === 'u2-1-vcc' ? val('H', 5.0, true) : null);
      if (fault === 'trace-s-u1-5') seg.S5 = pick('S5', val('Z', VZ));
    }
    const sAtU1 = fault === 'trace-s-u1-5' ? seg.S5 : seg.S;
    // U2a: S' = NOT S
    const sb = 1 - seg.S.seen;
    seg.Sb = pick('Sb', drive(sb));
    // U1a: P = NAND(A, S')
    const p = 1 - (seg.A.seen & seg.Sb.seen);
    let pNormal = drive(p);
    if (fault === 'u1-3-open') pNormal = val('Z', VZ);
    seg.P = pick('P', pNormal, fault === 'u1-3-gnd' || fault === 'u1-9-gnd' ? val('L', 0.0, true) : null);
    // U1b: Q = NAND(B, S)
    const q = 1 - (seg.B.seen & sAtU1.seen);
    seg.Q = pick('Q', drive(q), fault === 'q-trace-gnd' ? val('L', 0.0, true) : null);
    // U1c: F = NAND(P, Q); an input open inside the chip acts HIGH
    const q10 = fault === 'u1-10-open' ? 1 : seg.Q.seen;
    const f = 1 - (seg.P.seen & q10);
    seg.F = pick('F', drive(f));
    seg.VCC = val('H', 5.0, true);
    seg.GND = val('L', 0.0, true);
    return { seg, F: seg.F.seen };
  }

  /** The pin whose lead carries the current into a short (null if the short is on a trace). */
  const SHORT_PIN = { 'u1-3-gnd': 'U1-3', 'u1-9-gnd': 'U1-9', 'u2-1-vcc': 'U2-1', 'q-trace-gnd': null };
  /** The pad that drives each segment (switch-driven segments have none on the board). */
  const DRIVER = { Sb: 'U2-2', P: 'U1-3', Q: 'U1-6', F: 'U1-8' };

  EL.sim('logic-fault-bench', {
    title: 'Troubleshooting bench: logic probe, pulser and current tracer',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'A 2-to-1 multiplexer on a 74LS00 and a 74LS04 has one hidden fault. Check its truth table, probe the pins with a logic probe, inject pulses, follow the current with a tracer — and name the fault.',
    howto:
      '* The board should give **F = A when S = 0** and **F = B when S = 1**. Flip the switches A, B and S (click them) and compare F with the table on the right.\n' +
      '* Choose a tool, then click a pin: the **logic probe** shows HIGH, LOW, PULSE — or no light at all for a bad level — and reads the voltage; the **pulser** injects short pulses into a pin; the **current tracer** senses pulsing current in a pin’s lead. Click the same pin again to take the tool away.\n' +
      '* Start with power (pins 14 and 7), then split the circuit in half and work toward the fault.\n' +
      '* A node that will not move when pulsed is shorted to a rail; the tracer then shows where the current goes.\n' +
      '* When you are sure, pick the fault from the list and press **Check**. **New fault** hides another one.',
    defaults: { fault: 'random', A: 0, B: 0, S: 0 },
    create(root, params, ctx) {
      const rnd = (not) => {
        const pool = FIDS.filter((f) => f !== not);
        return pool[Math.floor(Math.random() * pool.length)];
      };
      let fault = FIDS.includes(params.fault) ? params.fault : rnd();
      let inp = { A: Number(params.A) ? 1 : 0, B: Number(params.B) ? 1 : 0, S: Number(params.S) ? 1 : 0 };
      let probe = null, pulser = null, tracer = null;
      let tool = 'probe';
      let answer = '';
      let checked = false, correct = false, revealed = false, attempts = 0;
      let tried = {}; // 'SBA' → observed F
      let hits = [];
      let blink = 0;
      let res;
      const c = ctx.canvas({ height: (w) => (w >= 700 ? Math.max(420, Math.min(540, w * 0.44)) : Math.round(w * 1.4)) });
      const g = c.g;

      const key = () => '' + inp.S + inp.B + inp.A;
      const expected = (i) => (i.S ? i.B : i.A);

      function compute() {
        const base = solve(inp, fault, null);
        const r = { base, F: base.F, Fexp: expected(inp) };
        tried[key()] = r.F;
        // probe reading
        r.probe = null;
        if (probe) {
          const sname = segOf(probe, fault);
          let cls, V, pulse = false;
          if (pulser) {
            const ps = segOf(pulser, fault);
            const s0 = solve(inp, fault, { seg: ps, v: 0 }).seg[sname];
            const s1 = solve(inp, fault, { seg: ps, v: 1 }).seg[sname];
            pulse = s0.cls !== s1.cls && (s0.cls === 'H' || s0.cls === 'L') && (s1.cls === 'H' || s1.cls === 'L');
            cls = s0.cls;
            V = s0.V;
          } else {
            cls = base.seg[sname].cls;
            V = base.seg[sname].V;
          }
          const led = V >= 2.0 ? 'HIGH' : V <= 0.8 ? 'LOW' : 'BAD';
          r.probe = { pad: probe, led: pulse ? 'PULSE' : led, V: pulse ? null : V, pulse, cls };
        }
        // tracer reading
        r.tracerN = 0;
        if (tracer && pulser) {
          const ts = segOf(tracer, fault), ps = segOf(pulser, fault);
          if (ts === ps && ts !== 'VCC' && ts !== 'GND') {
            const st = base.seg[ts].stuck;
            if (st) r.tracerN = SHORT_PIN[fault] === tracer ? 2 : 0;
            else {
              const pad = PADS[tracer];
              const openOut = fault === 'u1-3-open' && tracer === 'U1-3';
              const openIn = fault === 'u1-10-open' && tracer === 'U1-10';
              if (openOut || openIn) r.tracerN = 0;
              else if (pad.role === 'out' && DRIVER[ts] === tracer) r.tracerN = 2;
              else if (pad.role === 'in') r.tracerN = 1;
            }
          }
        }
        res = r;
      }

      function state() {
        const r = res;
        const vals = Object.values(tried);
        let mism = 0;
        Object.keys(tried).forEach((k) => {
          const i = { S: +k[0], B: +k[1], A: +k[2] };
          if (tried[k] !== expected(i)) mism++;
        });
        return {
          fault, A: inp.A, B: inp.B, S: inp.S, F: r.F, Fexp: r.Fexp, ok: r.F === r.Fexp,
          probe, probeLevel: r.probe ? r.probe.led : null, probeV: r.probe && r.probe.V != null ? r.probe.V : null,
          pulser, tracer, tracerN: r.tracerN, tool,
          answer, checked, correct, attempts, tried: vals.length, mismatches: mism,
        };
      }
      const api = {
        state,
        set(p) {
          if (p.newFault) newFault(p.newFault === true ? null : p.newFault);
          if (p.fault != null) {
            if (p.fault === 'random') newFault(null);
            else if (FIDS.includes(p.fault)) newFault(p.fault);
          }
          ['A', 'B', 'S'].forEach((k) => {
            if (p[k] != null) inp[k] = Number(p[k]) ? 1 : 0;
          });
          if (p.tool != null && ['probe', 'pulser', 'tracer'].includes(p.tool)) tool = p.tool;
          const padOrNull = (v) => (v && PADS[v] ? v : null);
          if ('probe' in p) probe = padOrNull(p.probe);
          if ('pulser' in p) pulser = padOrNull(p.pulser);
          if ('tracer' in p) tracer = padOrNull(p.tracer);
          if (p.answer != null && ANSWERS.some((a) => a.id === p.answer)) {
            answer = p.answer;
            checked = false;
          }
          if (p.solve) answer = fault;
          if (p.check || p.solve) doCheck();
          sync();
        },
        destroy() {},
      };

      function newFault(id) {
        fault = id && FIDS.includes(id) ? id : rnd(fault);
        tried = {};
        answer = '';
        checked = false;
        correct = false;
        revealed = false;
        attempts = 0;
        if (selA) selA.input.value = '';
      }
      function doCheck() {
        if (!answer) return;
        checked = true;
        attempts++;
        correct = answer === fault;
      }

      /* ------------------------------------------------------------------ drawing */
      function draw(dt) {
        const T = ctx.theme();
        blink += dt || 0;
        c.clear();
        const W = c.W, H = c.H;
        const wide = W >= 700;
        hits = [];
        if (wide) {
          const sw = W * 0.66;
          board(T, 0, 0, sw, H);
          panel(T, sw + 4, 8, W - sw - 12, H - 16);
        } else {
          board(T, 0, 0, W, H * 0.5);
          panel(T, 8, H * 0.5 + 4, W - 16, H * 0.5 - 12);
        }
      }

      function board(T, x0, y0, w, h) {
        const r = res, sg = r.base.seg;
        const k = Math.min(w / 700, h / 390);
        const ox = x0 + (w - 700 * k) / 2, oy = y0 + (h - 390 * k) / 2 + 4 * k;
        const P = (x, y) => [ox + x * k, oy + y * k];
        const fs = Math.max(10, Math.min(12.5, 11 * k + 1.5));
        const pin = (id) => P(PADS[id].x, PADS[id].y);
        const vOf = (id) => sg[segOf(id, fault)].V;
        const W2 = (pts, v) => D.wire(g, pts.map((q) => P(q[0], q[1])), { v });
        // board outline
        g.save();
        g.fillStyle = F.alpha(T.good, 0.05);
        g.strokeStyle = F.alpha(T.muted, 0.5);
        g.lineWidth = 1.2;
        D.roundRect(g, P(8, 8)[0], P(8, 8)[1], 684 * k, 372 * k, 10);
        g.fill();
        g.stroke();
        g.restore();
        // gates
        const gate = (type, x, y, w2, h2, label) => {
          const o = P(x, y);
          D.gate(g, type, o[0], o[1], w2 * k, h2 * k, {});
          D.label(g, label, o[0] + (w2 * k) / 2 - 6, o[1] - 10, { size: fs - 1, bold: true, align: 'center', color: T.muted });
        };
        gate('NAND', 330, 48, 80, 80, 'U1a');
        gate('NAND', 330, 218, 80, 80, 'U1b');
        gate('NAND', 540, 132, 80, 80, 'U1c');
        gate('NOT', 170, 308, 56, 44, 'U2a');
        // pin stubs into the gates
        const stub = (id, gx) => {
          const p = PADS[id];
          W2([[p.x, p.y], [gx, p.y]], vOf(id));
        };
        stub('U1-1', 330); stub('U1-2', 330); stub('U1-4', 330); stub('U1-5', 330);
        stub('U1-9', 540); stub('U1-10', 540); stub('U2-1', 170);
        W2([[410, 88], [424, 88]], vOf('U1-3'));
        W2([[410, 258], [424, 258]], vOf('U1-6'));
        W2([[620, 172], [634, 172]], vOf('U1-8'));
        W2([[226, 330], [246, 330]], vOf('U2-2'));
        // switches
        const sw = (name, y) => {
          const on = inp[name];
          const c0 = P(50, y);
          const bw = 34 * k, bh = 20 * k;
          g.save();
          g.fillStyle = on ? F.alpha(T.high, 0.3) : T.panel;
          g.strokeStyle = T.ink;
          g.lineWidth = 1.5;
          D.roundRect(g, c0[0] - bw / 2, c0[1] - bh / 2, bw, bh, bh / 2);
          g.fill();
          g.stroke();
          g.fillStyle = T.ink;
          g.beginPath();
          g.arc(c0[0] + (on ? 1 : -1) * (bw / 2 - bh / 2), c0[1], bh / 2 - 3, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, name, c0[0] - bw / 2 - 8, c0[1], { size: fs + 1, bold: true, align: 'right' });
          D.label(g, String(on), c0[0], c0[1] + bh / 2 + 9, { size: fs - 1, mono: true, align: 'center', color: T.muted });
          hits.push({ x: c0[0], y: c0[1], r: Math.max(16, bw / 2 + 2), kind: 'switch', name });
        };
        sw('A', 74.7);
        sw('B', 244.7);
        sw('S', 330);
        // traces
        W2([[68, 74.7], [318, 74.7]], vOf('U1-1'));
        W2([[68, 244.7], [318, 244.7]], vOf('U1-4'));
        W2([[68, 330], [115, 330], [150, 330]], vOf('U2-1'));
        if (fault === 'trace-s-u1-5') {
          // the break is real but drawn whole (you have to find it); the meter sees the two pieces
          D.wire(g, [P(115, 330), P(115, 271.3), P(318, 271.3)], { overlay: true });
          D.meterWire(g, [P(115, 330), P(115, 271.3), P(196, 271.3)], { v: vOf('U2-1') });
          D.meterWire(g, [P(204, 271.3), P(318, 271.3)], { v: vOf('U1-5') });
        } else W2([[115, 330], [115, 271.3], [318, 271.3]], vOf('U1-5'));
        D.dot(g, P(115, 330)[0], P(115, 330)[1], 3);
        // S' climbs over the B and S traces
        const hop = (x, y) => {
          const c0 = P(x, y);
          g.save();
          g.strokeStyle = T.wire;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(c0[0], c0[1], 6 * k, Math.PI / 2, -Math.PI / 2, false);
          g.stroke();
          g.restore();
        };
        const vSb = vOf('U2-2');
        W2([[246, 330], [280, 330], [280, 277.3]], vSb);
        hop(280, 271.3);
        W2([[280, 265.3], [280, 250.7]], vSb);
        hop(280, 244.7);
        W2([[280, 238.7], [280, 101.3], [318, 101.3]], vSb);
        // P and Q to gate c
        W2([[424, 88], [470, 88], [470, 158.7], [528, 158.7]], vOf('U1-3'));
        W2([[424, 258], [486, 258], [486, 185.3], [528, 185.3]], vOf('U1-6'));
        // output LED
        W2([[634, 172], [664, 172]], vOf('U1-8'));
        const led = P(676, 172);
        D.led(g, led[0], led[1], 8 * k + 2, r.F === 1, T.bad);
        D.label(g, 'F', led[0], led[1] - 18 * k - 4, { size: fs + 1, bold: true, align: 'center' });
        // power pins
        D.label(g, 'Supply pins', P(470, 268)[0], P(0, 268)[1], { size: fs - 1, bold: true, color: T.muted });
        D.label(g, '+5 V', P(512, 0)[0], P(0, 290)[1], { size: fs - 2, align: 'center', color: T.muted, bold: true });
        D.label(g, 'GND', P(600, 0)[0], P(0, 290)[1], { size: fs - 2, align: 'center', color: T.muted, bold: true });
        // pads with pin numbers
        PAD_IDS.forEach((id) => {
          const p = pin(id);
          const d = PADS[id];
          g.save();
          g.fillStyle = T.copper || T.warn;
          g.strokeStyle = T.ink;
          g.lineWidth = 1.2;
          g.beginPath();
          g.arc(p[0], p[1], 4.5 * k + 1.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          hits.push({ x: p[0], y: p[1], r: 13, kind: 'pad', id });
        });
        // instruments on the pads: a ring just outside the pad, a short leader and the tool's name
        const ringR = 4.5 * k + 5;
        const mark = (id, col, txt, dx, dy) => {
          if (!id) return;
          const p = pin(id);
          const len = Math.hypot(dx, dy);
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(p[0], p[1], ringR, 0, Math.PI * 2);
          g.stroke();
          g.beginPath();
          g.moveTo(p[0] + (dx / len) * ringR, p[1] + (dy / len) * ringR);
          g.lineTo(p[0] + dx, p[1] + dy);
          g.stroke();
          g.restore();
          D.label(g, txt, p[0] + dx * 1.08, p[1] + dy * 1.08, { size: fs - 1.5, bold: true, color: col, align: dx < 0 ? 'right' : 'left', bg: F.alpha(T.simBg, 0.85), pad: 2 });
        };
        // the lower pin of a gate's input pair has its neighbor's label up-left, so its probe leader goes down-left
        const lowerOfPair = (id) => !!id && PAD_IDS.some((o) => o !== id && PADS[o].x === PADS[id].x && PADS[o].y < PADS[id].y && PADS[id].y - PADS[o].y < 30);
        mark(probe, T.accent, 'probe', -24, lowerOfPair(probe) ? 22 : -22);
        // an output pin has its number up-right, where the pulser's name would go: there the leader goes straight up
        if (pulser && PADS[pulser].role === 'out') mark(pulser, T.analog, 'pulser', 4, -26);
        else mark(pulser, T.analog, 'pulser', 24, -16);
        mark(tracer, T.good, 'tracer', 24, 16);
        // pin numbers go on last: beside a marked pad they get a backing, so a ring or a leader never hides them
        const marked = [probe, pulser, tracer].filter(Boolean).map(pin);
        PAD_IDS.forEach((id) => {
          const p = pin(id);
          const d = PADS[id];
          const nm = id.replace('-', '·');
          const right = d.role === 'out' || id === 'U1-14' || id === 'U2-14' || id === 'U1-7' || id === 'U2-7';
          const ps = Math.max(9, fs - 2.5); // pin labels stay legible when the board is drawn small (lab column, 1024 px)
          const near = marked.some((m) => Math.hypot(m[0] - p[0], m[1] - p[1]) < 48);
          const lo = { size: ps, mono: true, color: T.muted };
          if (near) Object.assign(lo, { bg: F.alpha(T.simBg, 0.85), pad: 1 });
          if (d.role === 'pwr') D.label(g, nm, p[0] + (near ? ringR + 4 : 10), p[1], lo);
          else D.label(g, nm, p[0] + (right ? 4 : -4), p[1] - 10, Object.assign(lo, { align: right ? 'left' : 'right' }));
        });
      }

      function panel(T, x, y, w, h) {
        const r = res;
        F.panel(g, x, y, w, h, T, { title: 'LOGIC PROBE' });
        let yy = y + 36;
        const fs = 12, lh = 18;
        // three LEDs
        const on = r.probe ? r.probe.led : null;
        const pulseOn = on === 'PULSE' && Math.floor(blink * 6) % 2 === 0;
        const leds = [['HI', on === 'HIGH', T.bad], ['LO', on === 'LOW', T.good], ['PULSE', pulseOn, T.warn]];
        leds.forEach(([nm, lit, col], i) => {
          const lx = x + 26 + i * 52;
          D.led(g, lx, yy, 8, lit, col);
          D.label(g, nm, lx, yy + 17, { size: 10, align: 'center', color: T.muted, bold: true });
        });
        const vtxt = !r.probe ? 'click a pin to probe it' : r.probe.pulse ? 'pulsing' : r.probe.V.toFixed(2) + ' V';
        D.label(g, r.probe ? r.probe.pad.replace('-', ' pin ') : 'no probe', x + w - 12, yy - 6, { size: fs, bold: true, align: 'right' });
        D.label(g, vtxt, x + w - 12, yy + 10, { size: fs - 0.5, mono: true, align: 'right', color: r.probe && on === 'BAD' ? T.warn : T.ink });
        yy += 40;
        if (r.probe && on === 'BAD') {
          D.label(g, 'no LED: bad level (open or fighting)', x + 12, yy - 6, { size: 10.5, color: T.warn, bold: true });
        }
        yy += 10;
        // pulser and tracer
        D.label(g, 'PULSER', x + 12, yy, { size: 10.5, bold: true, color: T.muted, raw: true });
        D.label(g, pulser ? 'on ' + pulser.replace('-', ' pin ') : 'not placed', x + w - 12, yy, { size: fs - 0.5, align: 'right', color: pulser ? T.analog : T.muted, bold: !!pulser });
        yy += lh + 4;
        D.label(g, 'CURRENT TRACER', x + 12, yy, { size: 10.5, bold: true, color: T.muted, raw: true });
        const tOn = r.tracerN > 0 && Math.floor(blink * 6) % 2 === 0;
        const tCol = r.tracerN === 2 ? T.good : F.alpha(T.good, 0.45);
        D.led(g, x + w - 20, yy, 7, tOn, tCol);
        const ttxt = !tracer ? 'not placed' : !pulser ? 'needs the pulser' : ['no pulses', 'weak pulses', 'strong pulses'][r.tracerN];
        D.label(g, (tracer ? tracer.replace('-', ' pin ') + ': ' : '') + ttxt, x + w - 34, yy, { size: fs - 1, align: 'right', color: T.ink });
        yy += lh + 8;
        // truth table
        D.label(g, 'TRUTH TABLE  F = S ? B : A', x + 12, yy, { size: 10.5, bold: true, color: T.muted, raw: true });
        yy += lh;
        const cols = [x + 22, x + 48, x + 74, x + 116, x + 162];
        ['S', 'B', 'A', 'F want', 'F got'].forEach((t2, i) => D.label(g, t2, cols[i], yy, { size: 10.5, bold: true, align: 'center', color: T.muted }));
        yy += lh - 2;
        const rowH = Math.max(14, Math.min(17, (y + h - yy - 50) / 8));
        for (let n = 0; n < 8; n++) {
          const s = (n >> 2) & 1, b = (n >> 1) & 1, a = n & 1;
          const kk = '' + s + b + a;
          const cur = kk === key();
          if (cur) {
            g.save();
            g.fillStyle = F.alpha(T.accent, 0.16);
            D.roundRect(g, x + 8, yy - rowH / 2, 186, rowH, 4);
            g.fill();
            g.restore();
          }
          const want = s ? b : a;
          const got = tried[kk];
          [s, b, a, want].forEach((v, i) => D.label(g, String(v), cols[i], yy, { size: 11, mono: true, align: 'center', bold: cur }));
          if (got != null) D.label(g, String(got) + (got === want ? ' ✓' : ' ✗'), cols[4], yy, { size: 11, mono: true, align: 'center', bold: true, color: got === want ? T.good : T.bad });
          else D.label(g, '·', cols[4], yy, { size: 11, align: 'center', color: T.muted });
          yy += rowH;
        }
        yy += 8;
        // diagnosis status
        let msg = 'Diagnosis: pick a fault and press Check';
        let col = T.muted;
        if (checked) {
          msg = correct ? 'Correct — that is the fault.' : 'Not that one: keep probing.';
          col = correct ? T.good : T.bad;
        }
        if (revealed) {
          msg = 'Fault: ' + FAULTS.find((f) => f.id === fault).label;
          col = T.accent;
        }
        if (yy < y + h - 4) {
          const words = msg.split(' ');
          let line = '';
          const maxW = w - 24;
          g.save();
          g.font = 'bold 11.5px ' + T.font;
          words.forEach((wd) => {
            const t2 = line ? line + ' ' + wd : wd;
            if (g.measureText(t2).width > maxW && line) {
              D.label(g, line, x + 12, yy, { size: 11.5, bold: true, color: col });
              yy += 15;
              line = wd;
            } else line = t2;
          });
          g.restore();
          if (line) D.label(g, line, x + 12, yy, { size: 11.5, bold: true, color: col });
        }
      }

      function narrate() {
        const r = res;
        let t = 'Inputs S = ' + inp.S + ', B = ' + inp.B + ', A = ' + inp.A + ': F should be **' + r.Fexp + '** and the LED shows **' + r.F + '**' + (r.F === r.Fexp ? ' — correct for this row.' : ' — **wrong**.');
        if (r.probe) {
          const pd = r.probe.pad.replace('-', ' pin ');
          if (r.probe.pulse) t += ' The probe on ' + pd + ' blinks PULSE: the pulses reach this pin.';
          else if (r.probe.led === 'BAD') t += ' The probe on ' + pd + ' lights neither LED (' + r.probe.V.toFixed(1) + ' V): a **bad level** — an open, floating node, or two outputs fighting.';
          else t += ' The probe on ' + pd + ' shows **' + r.probe.led + '** (' + r.probe.V.toFixed(1) + ' V)' + (pulser ? ' steadily, although the pulser is working' : '') + '.';
        }
        if (checked && !correct) t += ' Your diagnosis does not match what is wrong — use the readings to rule it out.';
        if (checked && correct) t += ' **Well found.**';
        ctx.note(t);
      }

      const roP = ctx.readout('Probe');
      const roF = ctx.readout('F (want / got)');
      const loop = ctx.loop((dt) => draw(dt || 0));
      const gIn = ctx.group('Inputs and tools');
      const tA = ctx.toggle({ label: 'A', value: !!inp.A, group: gIn, onChange: (v) => { inp.A = v ? 1 : 0; sync(); } });
      const tB = ctx.toggle({ label: 'B', value: !!inp.B, group: gIn, onChange: (v) => { inp.B = v ? 1 : 0; sync(); } });
      const tS = ctx.toggle({ label: 'S', value: !!inp.S, group: gIn, onChange: (v) => { inp.S = v ? 1 : 0; sync(); } });
      const segTool = ctx.segmented({ label: 'Click a pin with', options: [['probe', 'Logic probe'], ['pulser', 'Pulser'], ['tracer', 'Current tracer']], value: tool, group: gIn, onChange: (v) => { tool = v; sync(); } });
      ctx.button('Remove tools', () => { probe = pulser = tracer = null; sync(); }, 'small', null, gIn);
      const gD = ctx.group('Diagnosis');
      const selA = ctx.select({ label: 'The fault is', options: [['', '— choose —']].concat(ANSWERS.map((a) => [a.id, a.label])), value: '', group: gD, onChange: (v) => { answer = v; checked = false; sync(); } });
      ctx.button('Check', () => { doCheck(); sync(); }, 'small', null, gD);
      ctx.button('Show the fault', () => { revealed = true; sync(); }, 'small ghost', null, gD);
      ctx.button('New fault', () => { newFault(null); sync(); }, 'small', null, gD);
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = hits.find((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r);
        if (!hh) return;
        if (hh.kind === 'switch') inp[hh.name] = 1 - inp[hh.name];
        else if (tool === 'probe') probe = probe === hh.id ? null : hh.id;
        else if (tool === 'pulser') pulser = pulser === hh.id ? null : hh.id;
        else tracer = tracer === hh.id ? null : hh.id;
        sync();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        c.cv.style.cursor = hits.some((q) => Math.hypot(q.x - p.x, q.y - p.y) <= q.r) ? 'pointer' : '';
      });
      ctx.onSettings(() => loop.redraw());

      function sync() {
        compute();
        tA.input.checked = !!inp.A;
        tB.input.checked = !!inp.B;
        tS.input.checked = !!inp.S;
        segTool.set(tool);
        if (selA.input.value !== answer) selA.input.value = answer;
        const r = res;
        roP.set(!r.probe ? '—' : r.probe.pad + ': ' + (r.probe.pulse ? 'PULSE' : r.probe.led === 'BAD' ? 'bad level, ' + r.probe.V.toFixed(2) + ' V' : r.probe.led + ', ' + r.probe.V.toFixed(2) + ' V'));
        roF.set(r.Fexp + ' / ' + r.F);
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      sync();
      return api;
    },
  });
})();
