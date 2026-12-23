/* Analog circuit builder: the simulation driver. It turns a circuit (circuit.js) into a running simulation
 * (engine.js) and keeps everything the screen shows about it: live values, meter readings, oscilloscope
 * samples, the current in every piece of wire, teaching warnings and the frequency response.
 * No DOM: runs unchanged in a browser <script> and in node. tools/analog-sim-check.js checks it.
 *
 * const run = EL.analogBuilder.createRunner();
 * run.load(circuit, { carry })   build the netlist and the engine; carry: true keeps charge, flux and time
 *                                (an edit while it runs); otherwise it starts fresh
 * run.frame(seconds)             move circuit time on by seconds × run.speed (bounded work), then update readings
 * run.reset()  run.stepOnce()    start again from zero; one small step while paused
 * run.param(part)                a value, switch or pot of circ.parts changed: tell the engine
 * run.read(part) → { v, i, p }   volts across (first pin − second), amps through, watts; null where meaningless
 * run.problems() → [{ level: 'error' | 'warn' | 'note', code, ids, text }]   most serious first
 * run.channels, run.scopeView()  the oscilloscope's channels and what it shows now
 * run.chains                     pieces of wire: { pts (px), i (amps along pts), pos (px the charges have moved) }
 * EL.analogBuilder.bode(circuit, { source, probe, fstart, fstop }) → the frequency response
 */
(function () {
  'use strict';
  const root = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
  const EL = root.EL;
  const AB = EL.analogBuilder;
  const G = AB.G;
  const T = AB.TYPES;
  const fmt = AB.fmt;
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

  /** The nearest value of the 1-2-5 series (on a log scale). */
  AB.nice125 = function (x) {
    if (!(x > 0) || !isFinite(x)) return 1;
    const e = Math.floor(Math.log10(x));
    const m = x / Math.pow(10, e);
    const pick = m < 1.414 ? 1 : m < 3.162 ? 2 : m < 7.071 ? 5 : 10;
    return Number((pick * Math.pow(10, e)).toPrecision(1));
  };
  /** 1-2-5 steps from lo to hi. */
  AB.steps125 = function (lo, hi) {
    const out = [];
    for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) {
      [1, 2, 5].forEach((m) => {
        const v = Number((m * Math.pow(10, e)).toPrecision(1));
        if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
      });
    }
    return out;
  };
  AB.SPEEDS = AB.steps125(1e-6, 10);
  AB.TDIVS = AB.steps125(1e-6, 5);
  AB.VDIVS = AB.steps125(1e-3, 100);

  /** How fast things happen in a circuit: { periodic, period, tc, speed, tdiv } (seconds; speed = circuit
   *  seconds shown per second; tdiv = oscilloscope seconds per division). */
  AB.timing = function (c) {
    let fmin = Infinity;
    const Rs = [], Cs = [], Ls = [];
    c.parts.forEach((p) => {
      if ((p.type === 'VAC' || p.type === 'VSIG') && p.value > 0 && p.freq > 0) fmin = Math.min(fmin, p.freq);
      else if (p.type === 'R' || p.type === 'POT') Rs.push(p.value);
      else if (p.type === 'LAMP') Rs.push((p.volts * p.volts) / p.watts);
      else if (p.type === 'C') Cs.push(p.value);
      else if (p.type === 'L') Ls.push(p.value);
    });
    let periodic = false, period = 0, tc = 0;
    if (isFinite(fmin)) {
      periodic = true;
      period = tc = 1 / fmin;
    } else {
      const rs = Rs.filter((r) => r <= 1e7);
      const Cm = Cs.length ? Math.max(...Cs) : 0, Lm = Ls.length ? Math.max(...Ls) : 0;
      if (Cm && Lm) tc = 2 * Math.PI * Math.sqrt(Lm * Cm);
      else if (Cm && rs.length) tc = Cm * Math.max(...rs);
      else if (Lm && rs.length) tc = Lm / Math.max(1e-3, Math.min(...rs));
    }
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const speed = clamp(AB.nice125(periodic ? 1.5 * period : tc > 0 ? tc / 1.5 : 1), 1e-6, 10);
    const tdiv = clamp(AB.nice125(periodic ? 0.25 * period : tc > 0 ? 0.5 * tc : 0.1), 1e-6, 5);
    return { periodic, period, tc, speed, tdiv };
  };

  /* ------------------------------------------------------------ averaging over whole windows */
  function Acc(fn) {
    this.fn = fn;
    this.x = fn();
    this.s = this.s2 = this.T = 0;
    this.lo = this.hi = this.x;
    this.out = null;
  }
  Acc.prototype.step = function (dt, W) {
    const x1 = this.fn();
    let x0 = this.x;
    this.x = x1;
    if (!(W > 0) || !(dt > 0)) return;
    let rem = dt;
    let guard = 0;
    while (this.T + rem >= W && guard++ < 50) {
      const part = W - this.T;
      const xm = x0 + (x1 - x0) * (rem > 0 ? part / rem : 0);
      this.s += ((x0 + xm) / 2) * part;
      this.s2 += ((x0 * x0 + xm * xm) / 2) * part;
      this.lo = Math.min(this.lo, xm);
      this.hi = Math.max(this.hi, xm);
      this.out = { mean: this.s / W, rms: Math.sqrt(Math.max(0, this.s2 / W)), lo: this.lo, hi: this.hi };
      this.s = this.s2 = this.T = 0;
      this.lo = this.hi = xm;
      x0 = xm;
      rem -= part;
    }
    this.s += ((x0 + x1) / 2) * rem;
    this.s2 += ((x0 * x0 + x1 * x1) / 2) * rem;
    this.T += rem;
    this.lo = Math.min(this.lo, x1);
    this.hi = Math.max(this.hi, x1);
  };

  /* ------------------------------------------------------------ limits of real parts (teaching warnings) */
  const DIODE_MAX = { silicon: 0.2, rectifier: 1, germanium: 0.05 };
  const LED_MAX = 0.03;
  function limitsOf(p) {
    switch (p.type) {
      case 'R': return { pmax: p.rating, what: 'resistor' };
      case 'POT': return { pmax: 0.5, what: 'potentiometer' };
      case 'LAMP': return { pmax: 1.5 * p.watts, what: 'lamp' };
      case 'LED': return { imax: LED_MAX, what: 'LED' };
      case 'D': return { imax: DIODE_MAX[p.model] || 0.2, what: 'diode' };
      case 'SCHOTTKY': return { imax: 1, what: 'diode' };
      case 'ZENER': return { pmax: 0.5, what: 'Zener diode' };
      case 'NPN': case 'PNP': return { imax: 0.6, pmax: 0.6, what: 'transistor' };
      case 'NMOS': case 'PMOS': return { imax: 0.5, pmax: 0.5, what: 'MOSFET' };
      case 'NJF': case 'PJF': return { pmax: 0.35, what: 'JFET' };
      case 'OPAMP': case 'COMP': return { imax: 0.03, what: 'output' };
      case 'NE555': return { imax: 0.2, what: 'output' };
      case 'VDC': case 'VAC': case 'VSIG': case 'RAIL': return { imax: 5, what: 'source' };
      default: return null;
    }
  }
  function limitText(p, L, irms, pavg) {
    const id = p.id;
    const overP = L.pmax && pavg > L.pmax, overI = L.imax && irms > L.imax;
    switch (p.type) {
      case 'R': return id + ' is dissipating ' + fmt(pavg, 'W') + ', more than its ' + fmt(p.rating, 'W') + ' rating: a real one would overheat. Use a larger resistance or a resistor with a higher power rating.';
      case 'POT': return id + ' is dissipating ' + fmt(pavg, 'W') + ': more than a small potentiometer survives (about 0.5 W).';
      case 'LAMP': return id + ' is getting ' + fmt(pavg, 'W') + ', far over its ' + fmt(p.watts, 'W') + ' rating: the filament would burn out.';
      case 'LED': return id + ' carries ' + fmt(irms, 'A') + ', over the 30 mA an ordinary LED survives. Make its series resistor larger.';
      case 'D': case 'SCHOTTKY': return id + ' carries ' + fmt(irms, 'A') + ', more than this kind of diode is made for (' + fmt(L.imax, 'A') + ').';
      case 'ZENER': return id + ' is dissipating ' + fmt(pavg, 'W') + ': more than a small Zener diode survives (0.5 W). Make its series resistor larger.';
      case 'NPN': case 'PNP': case 'NMOS': case 'PMOS': case 'NJF': case 'PJF':
        return overP ? id + ' is dissipating ' + fmt(pavg, 'W') + ': more than a small ' + L.what + ' survives (about ' + fmt(L.pmax, 'W') + ').'
          : id + ' carries ' + fmt(irms, 'A') + ': more than a small ' + L.what + ' is made for (' + fmt(L.imax, 'A') + ').';
      case 'OPAMP': case 'COMP': return id + ' is asked for ' + fmt(irms, 'A') + ' at its output; a real one supplies only about 20 mA. Use larger resistors around it.';
      case 'NE555': return id + ' is asked for ' + fmt(irms, 'A') + ' at its output; a 555 supplies at most 200 mA.';
      default: return id + ' is delivering ' + fmt(irms, 'A') + ': that is close to a short circuit. Check for a wire across the source or a missing resistor.' + (overI ? '' : '');
    }
  }

  AB.createRunner = function () {
    const S = EL.analogSim;
    const run = {
      circ: AB.empty(), nl: null, sim: null, ok: false, failure: null, lag: false,
      running: true, speedSetting: 'auto', speed: 1, timing: AB.timing(AB.empty()),
      channels: [], chains: [], meters: {}, iRef: 1e-3, vRef: 1,
      tdivSetting: 'auto', vdivSetting: 'auto', modeSetting: 'auto',
    };
    let sim = null, circ = run.circ, nl = null;
    let partById = new Map();
    let buf = { t: [], ch: [] }, lastRec = -Infinity, chanKey = '';
    let sc = { cur: null, prev: null, arm: 0, tStart: 0, vdiv: 1, idiv: 1e-3 };
    let meterAcc = [];
    let lastStepT = 0;
    let teach = new Map();          // id → { p, i2, on, until }
    let topo = null;
    let lagScore = 0;
    let statusCache = { at: -1e9, list: [] };
    const shut = new Map();         // switch id → amps if it were closed (run.ifClosed)

    const nodeOf = (id, pin) => (nl ? nl.pinNode[id + '.' + pin] : null);
    const pinNames = (p) => T[p.type].pins.map((q) => q[0]);

    /* ---------------------------------------------- per-step sampling (the engine calls it after every step) */
    function onStep() {
      const t = sim.t;
      const dt = t - lastStepT;
      lastStepT = t;
      const W = run.window;
      for (let k = 0; k < meterAcc.length; k++) meterAcc[k].acc.step(dt, W);
      if (run.channels.length && t - lastRec >= run.dtRec) record(t);
    }
    function record(t) {
      lastRec = t;
      buf.t.push(t);
      for (let k = 0; k < run.channels.length; k++) buf.ch[k].push(run.channels[k].fn());
      if (buf.t.length > run.keep + 1400) {
        buf.t.splice(0, 1400);
        buf.ch.forEach((a) => a.splice(0, 1400));
      }
    }

    function setTiming() {
      const tm = (run.timing = AB.timing(circ));
      run.autoSpeed = circ.speed > 0 ? circ.speed : tm.speed;
      run.speed = run.speedSetting === 'auto' ? run.autoSpeed : run.speedSetting;
      run.autoTdiv = circ.tdiv > 0 ? circ.tdiv : tm.tdiv;
      run.tdiv = run.tdivSetting === 'auto' ? run.autoTdiv : run.tdivSetting;
      run.span = run.tdiv * 10;
      run.dtRec = run.span / 500;
      // samples kept: several screens, and (when the time base is short against the signal) two whole periods for the measurements
      // … measured over the last two periods or so of a repeating signal (so a start-up transient soon drops out),
      // otherwise over the last three screens
      run.statSpan = tm.periodic ? Math.min(Math.max(tm.period * 2.2, run.span / 5), run.dtRec * 18000) : run.span * 3.2;
      run.keep = Math.max(2800, Math.ceil((Math.max(run.statSpan, run.span * 3.2) * 1.1) / run.dtRec));
      // meters average over whole periods of the slowest source, about four times a second
      run.window = tm.periodic ? tm.period * Math.max(1, Math.round((run.speed * 0.25) / tm.period)) : 0;
      run.mode = run.modeSetting === 'auto' ? (tm.periodic ? 'trig' : 'roll') : run.modeSetting;
    }
    run.retime = function () {
      const span0 = run.span;
      setTiming();
      if (span0 !== run.span) clearScope();
    };

    function clearScope() {
      buf = { t: [], ch: run.channels.map(() => []) };
      lastRec = -Infinity;
      const t = sim ? sim.t : 0;
      sc.cur = sc.prev = null;
      sc.arm = sc.tStart = t;
    }

    function buildChannels() {
      const ch = [];
      circ.parts.forEach((p) => {
        if (ch.length >= 4) return;
        if (p.type === 'PROBE') {
          const n = nodeOf(p.id, 'p');
          ch.push({ key: p.id + ':p', id: p.id, label: p.label, kind: 'v', unit: 'V', fn: () => sim.v(n) });
        }
      });
      circ.parts.forEach((p) => {
        if (ch.length >= 4 || !p.scope || T[p.type].pins.length !== 2 || !AB.element(p)) return;
        const pn = pinNames(p);
        const a = nodeOf(p.id, pn[0]), b = nodeOf(p.id, pn[1]);
        if (p.scope === 'v') ch.push({ key: p.id + ':v', id: p.id, label: p.id + ' voltage', kind: 'v', unit: 'V', fn: () => sim.vd(a, b) });
        else ch.push({ key: p.id + ':i', id: p.id, label: p.id + ' current', kind: 'i', unit: 'A', fn: () => sim.i(p.id) });
      });
      run.channels = ch;
      const key = ch.map((c) => c.key).join('|');
      if (key !== chanKey || buf.ch.length !== ch.length) {
        chanKey = key;
        clearScope();
      }
    }

    function buildMeters() {
      const old = new Map(meterAcc.map((m) => [m.id, m]));
      meterAcc = [];
      circ.parts.forEach((p) => {
        if (p.type !== 'VM' && p.type !== 'AM') return;
        const a = nodeOf(p.id, 'p'), b = nodeOf(p.id, 'n');
        const fn = p.type === 'VM' ? () => sim.vd(a, b) : () => sim.i(p.id);
        const m = { id: p.id, unit: p.type === 'VM' ? 'V' : 'A', acc: new Acc(fn) };
        const o = old.get(p.id);
        if (o) m.acc.out = o.acc.out;
        meterAcc.push(m);
      });
      readMeters();
    }
    function readMeters() {
      const out = {};
      meterAcc.forEach((m) => {
        const a = m.acc;
        const x = run.ok ? a.fn() : 0;
        const r = { unit: m.unit, value: x, mean: x, rms: Math.abs(x), steady: true };
        if (run.window > 0 && a.out) {
          const o = a.out;
          const span = o.hi - o.lo;
          r.mean = o.mean;
          r.rms = o.rms;
          r.steady = span <= 2e-3 * Math.max(Math.abs(o.mean), Math.abs(o.hi), Math.abs(o.lo)) + 1e-9;
          r.value = r.steady ? x : o.mean;
        }
        const floor = m.unit === 'V' ? 5e-7 : 5e-10;
        const z = (v) => (Math.abs(v) < floor ? 0 : v);
        r.text = r.steady ? fmt(z(r.value), m.unit) : fmt(z(r.rms), m.unit) + ' RMS';
        r.text2 = r.steady ? '' : 'mean ' + fmt(Math.abs(r.mean) < Math.max(floor, r.rms * 2e-3) ? 0 : r.mean, m.unit);
        out[m.id] = r;
      });
      run.meters = out;
    }

    /* ---------------------------------------------- the wires as a graph: which piece carries which current */
    function buildTopo() {
      const { pts } = AB.connect(circ);
      const V = [];
      const rows = new Map(), cols = new Map();
      pts.forEach((q) => {
        const v = { i: V.length, x: q.x, y: q.y, inj: [], gnd: false, adj: [] };
        q.pins.forEach((pk) => {
          const dot = pk.indexOf('.');
          const p = partById.get(pk.slice(0, dot));
          if (!p) return;
          if (p.type === 'GND') v.gnd = true;
          else if (AB.element(p)) v.inj.push([p.id, pk.slice(dot + 1)]);
        });
        q.vi = v.i;
        V.push(v);
        (rows.get(q.y) || rows.set(q.y, []).get(q.y)).push(v);
        (cols.get(q.x) || cols.set(q.x, []).get(q.x)).push(v);
      });
      rows.forEach((a) => a.sort((p, q) => p.x - q.x));
      cols.forEach((a) => a.sort((p, q) => p.y - q.y));
      const seen = new Set();
      circ.wires.forEach((w) => {
        for (let k = 1; k < w.length; k++) {
          const [x0, y0] = w[k - 1], [x1, y1] = w[k];
          const horiz = y0 === y1;
          const lo = horiz ? Math.min(x0, x1) : Math.min(y0, y1), hi = horiz ? Math.max(x0, x1) : Math.max(y0, y1);
          const line = ((horiz ? rows.get(y0) : cols.get(x0)) || []).filter((v) => {
            const u = horiz ? v.x : v.y;
            return u >= lo && u <= hi;
          });
          for (let j = 1; j < line.length; j++) {
            const a = line[j - 1], b = line[j];
            const key = a.i < b.i ? a.i + '-' + b.i : b.i + '-' + a.i;
            if (seen.has(key)) continue;
            seen.add(key);
            a.adj.push(b.i);
            b.adj.push(a.i);
          }
        }
      });
      // a spanning tree of every connected piece, rooted at its ground symbol when it has one
      const n = V.length;
      const parent = new Int32Array(n).fill(-1);
      const done = new Uint8Array(n);
      const order = [];
      const kids = V.map(() => []);
      const grow = (r) => {
        if (done[r]) return;
        done[r] = 1;
        let head = order.length;
        order.push(r);
        while (head < order.length) {
          const v = order[head++];
          V[v].adj.forEach((w) => {
            if (done[w]) return;
            done[w] = 1;
            parent[w] = v;
            kids[v].push(w);
            order.push(w);
          });
        }
      };
      V.forEach((v) => v.gnd && grow(v.i));
      V.forEach((v) => grow(v.i));
      const simple = (v) => parent[v] >= 0 && kids[v].length === 1 && !V[v].inj.length && !V[v].gnd;
      const chains = [];
      for (let v = 0; v < n; v++) {
        const u = parent[v];
        if (u < 0 || simple(u)) continue;
        const path = [u, v];
        let w = v;
        while (simple(w)) {
          w = kids[w][0];
          path.push(w);
        }
        chains.push({ ref: v, pts: path.map((k) => [V[k].x * G, V[k].y * G]), i: 0, pos: 0, len: 0 });
      }
      chains.forEach((c) => {
        let L = 0;
        for (let k = 1; k < c.pts.length; k++) L += Math.abs(c.pts[k][0] - c.pts[k - 1][0]) + Math.abs(c.pts[k][1] - c.pts[k - 1][1]);
        c.len = L;
      });
      // keep the charges where they were on pieces of wire that have not changed
      const oldPos = new Map((run.chains || []).map((c) => [c.pts.join(';'), c.pos]));
      chains.forEach((c) => {
        const p = oldPos.get(c.pts.join(';'));
        if (p != null) c.pos = p;
      });
      topo = { V, parent, order, flow: new Float64Array(n) };
      run.chains = chains;
    }

    /** Currents in the wires now; moves the charges on by dtReal seconds of screen time. */
    run.currents = function (dtReal) {
      if (!topo) return;
      const { V, parent, order, flow } = topo;
      const live = run.ok && !!sim;
      const cache = new Map();
      for (let v = 0; v < V.length; v++) {
        let s = 0;
        if (live) {
          const inj = V[v].inj;
          for (let k = 0; k < inj.length; k++) {
            let pins = cache.get(inj[k][0]);
            if (!pins) cache.set(inj[k][0], (pins = sim.pins(inj[k][0]) || {}));
            s -= pins[inj[k][1]] || 0;
          }
        }
        flow[v] = s;
      }
      for (let k = order.length - 1; k >= 0; k--) {
        const v = order[k];
        if (parent[v] >= 0) flow[parent[v]] += flow[v];
      }
      let imax = 0;
      run.chains.forEach((c) => {
        c.i = -flow[c.ref];
        if (Math.abs(c.i) > imax) imax = Math.abs(c.i);
      });
      // the scale of the charges' speed follows the circuit slowly, so a change of current is seen as a change of speed
      run.iPeak = Math.max(imax, (run.iPeak || 0) * Math.exp(-(dtReal || 0) / 2.5));
      if (run.iPeak > run.iRef * 2.5 || run.iPeak < run.iRef / 40) run.iRef = Math.max(1e-9, run.iPeak * 1.25);
      if (dtReal > 0) {
        run.chains.forEach((c) => {
          const a = Math.abs(c.i) / run.iRef;
          if (a < 2e-4) return;
          c.pos += Math.sign(c.i) * Math.max(4, 80 * Math.min(1.6, a)) * dtReal;
          if (Math.abs(c.pos) > 1e7) c.pos = 0;
        });
      }
    };

    /* ---------------------------------------------- build, start, run */
    function prime() {
      lastStepT = sim.t;
      sim.advance(Math.min(run.speed / 500, 1e-3), { maxMs: 25, onStep });
      afterAdvance(0);
    }
    function startFresh() {
      run.failure = null;
      if (!run.ok) return;
      let r = null;
      if (run.timing.periodic) r = sim.reset({ from: 'dc' });
      if (!r || !r.ok) sim.reset({ from: 'zero' });
      meterAcc.forEach((m) => (m.acc = new Acc(m.acc.fn)));
      teach = new Map();
      clearScope();
      prime();
    }
    function afterAdvance(dtReal) {
      // voltage scale for tints and capacitor charge marks
      let vmax = 0;
      if (run.ok) (nl.nodes || []).forEach((n) => (vmax = Math.max(vmax, Math.abs(sim.v(n)))));
      run.vPeak = Math.max(vmax, (run.vPeak || 0) * Math.exp(-(dtReal || 0) / 3));
      run.vRef = Math.max(1e-3, run.vPeak);
      readMeters();
      teachUpdate(dtReal);
      updateSweep();
    }

    run.load = function (c, o) {
      o = o || {};
      const old = o.carry && run.ok && sim ? sim : null;
      circ = run.circ = c;
      shut.clear();
      partById = new Map(c.parts.map((p) => [p.id, p]));
      nl = run.nl = AB.netlist(c);
      const opts = { ground: nl.ground };
      if (old) opts.carry = old;
      sim = run.sim = S.create({ elements: nl.elements }, opts);
      run.ok = !!sim.ok;
      run.failure = null;
      setTiming();
      buildChannels();
      buildMeters();
      buildTopo();
      statusCache.at = -1e9;
      if (!run.ok) {
        run.meters = {};
        readMeters();
        return run;
      }
      if (old) {
        lastStepT = sim.t;
        // an edit can leave the engine without a solution at this instant: one small step settles it
        const r = sim.advance(Math.min(run.speed / 500, 1e-3), { maxMs: 25, onStep });
        if (!r.ok) startFresh();
        else afterAdvance(0);
      } else startFresh();
      return run;
    };

    run.advance = function (dt, dtReal, ms) {
      if (!run.ok || run.failure) return { ok: false };
      const r = sim.advance(dt, { maxMs: ms || 8, onStep });
      if (!r.ok) run.failure = { code: r.code || 'no-convergence', error: r.error || 'The simulation stopped.' };
      lagScore = r.lag ? Math.min(40, lagScore + 1) : Math.max(0, lagScore - 2);
      run.lag = lagScore > 12;
      afterAdvance(dtReal || 0);
      return r;
    };
    run.frame = function (dtReal) {
      if (!run.running || !run.ok || run.failure) return null;
      return run.advance(dtReal * run.speed, dtReal);
    };
    run.stepOnce = function () {
      return run.advance(run.speed / 20, 0.05, 30);
    };
    run.reset = function () {
      if (!run.ok) return;
      sim.reset({ from: 'zero' });
      run.failure = null;
      meterAcc.forEach((m) => (m.acc = new Acc(m.acc.fn)));
      teach = new Map();
      clearScope();
      prime();
    };
    /** A value of this part changed (not its wiring). Returns false when the engine had to be rebuilt. */
    run.param = function (p, rebuild) {
      shut.clear();
      if (!run.ok || !sim) return false;
      const el = AB.element(p);
      if (!el) return true;
      delete el.type;
      const r = rebuild ? { ok: false } : sim.set(p.id, el);
      run.failure = null;
      statusCache.at = -1e9;
      if (!r.ok) {
        run.load(circ, { carry: true });
        return false;
      }
      const sp = run.speed, sn = run.span;
      setTiming();
      if (sn !== run.span) clearScope();
      if (sp !== run.speed) meterAcc.forEach((m) => (m.acc = new Acc(m.acc.fn)));
      return true;
    };
    run.setSpeed = function (s) {
      run.speedSetting = s === 'auto' || !(s > 0) ? 'auto' : Math.min(100, Math.max(1e-9, s));
      setTiming();
    };
    run.setScope = function (o) {
      if (o.tdiv !== undefined) run.tdivSetting = o.tdiv === 'auto' || !(o.tdiv > 0) ? 'auto' : o.tdiv;
      if (o.vdiv !== undefined) run.vdivSetting = o.vdiv === 'auto' || !(o.vdiv > 0) ? 'auto' : o.vdiv;
      if (o.mode !== undefined) run.modeSetting = o.mode === 'trig' || o.mode === 'roll' ? o.mode : 'auto';
      const sn = run.span;
      setTiming();
      if (sn !== run.span || o.mode !== undefined) clearScope();
    };

    /* ---------------------------------------------- read-outs */
    run.nodeV = (name) => (run.ok && name != null ? sim.v(name) : 0);
    run.pinV = (id, pin) => run.nodeV(nodeOf(id, pin));
    run.read = function (p) {
      if (!run.ok || !p) return null;
      if (p.type === 'PROBE') return { v: run.pinV(p.id, 'p'), i: null, p: null };
      if (!AB.element(p)) return null;
      const pn = pinNames(p);
      const two = pn.length === 2;
      return {
        v: p.type === 'RAIL' ? run.pinV(p.id, 'p') : two ? sim.vd(nodeOf(p.id, pn[0]), nodeOf(p.id, pn[1])) : null,
        i: sim.i(p.id),
        p: sim.p(p.id),
      };
    };
    /* The steady current through an open switch if it were closed (what an ammeter laid across it reads):
     * the operating point of a copy of the circuit with that switch closed. Kept until the circuit changes. */
    run.ifClosed = function (id) {
      if (shut.has(id)) return shut.get(id);
      let amps;
      try {
        const c2 = Object.assign({}, circ, { parts: circ.parts.map((q) => (q.id === id ? Object.assign({}, q, { closed: true }) : q)) });
        const nl2 = AB.netlist(c2);
        const s2 = S.create({ elements: nl2.elements }, { ground: nl2.ground });
        const r = s2.ok ? s2.dc() : null;
        const a = r && r.ok ? r.i(id) : undefined;
        if (typeof a === 'number' && isFinite(a)) amps = a;
      } catch (e) { /* no reading */ }
      shut.set(id, amps);
      return amps;
    };
    run.pins = (id) => (run.ok ? sim.pins(id) || {} : {});
    run.info = (id) => (run.ok ? sim.info(id) || {} : {});

    /* ---------------------------------------------- teaching warnings */
    function teachUpdate(dtReal) {
      if (!run.ok) return;
      const a = dtReal > 0 ? 1 - Math.exp(-dtReal / 0.4) : 1;
      circ.parts.forEach((p) => {
        const L = limitsOf(p);
        if (!L) return;
        let s = teach.get(p.id);
        const pw = sim.p(p.id), i = sim.i(p.id);
        if (!s) teach.set(p.id, (s = { p: pw, i2: i * i, on: false }));
        else if (dtReal > 0) {
          s.p += (pw - s.p) * a;
          s.i2 += (i * i - s.i2) * a;
        }
        const pavg = Math.abs(s.p), irms = Math.sqrt(s.i2);
        const over = (L.pmax && pavg > L.pmax) || (L.imax && irms > L.imax);
        const under = (!L.pmax || pavg < 0.9 * L.pmax) && (!L.imax || irms < 0.9 * L.imax);
        if (over) {
          s.on = true;
          s.text = limitText(p, L, irms, pavg);
        } else if (under) s.on = false;
      });
    }

    const PLAIN = {
      empty: 'The drawing is empty. Drag parts from the palette onto the grid, or pick one of the examples.',
    };
    run.problems = function () {
      const out = [];
      if (!sim) return out;
      if (!run.ok) {
        (sim.errors || []).forEach((e) => out.push({ level: e.code === 'empty' ? 'note' : 'error', code: e.code, ids: e.id != null ? [String(e.id)] : [], text: PLAIN[e.code] || e.message }));
        if (!circ.parts.some((p) => AB.element(p)) && !out.length) out.push({ level: 'note', code: 'empty', ids: [], text: PLAIN.empty });
        return out;
      }
      if (run.failure) out.push({ level: 'error', code: run.failure.code, ids: [], text: run.failure.error + ' Press Reset to start again.' });
      const t = now();
      if (t - statusCache.at > 250) {
        statusCache.at = t;
        const st = sim.status();
        statusCache.list = (st && st.warnings) || sim.warnings || [];
      }
      const seen = new Set();
      statusCache.list.forEach((w) => {
        const ids = w.ids ? w.ids.map(String) : w.id != null ? [String(w.id)] : [];
        const key = w.code + ids.join(',');
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ level: 'warn', code: w.code, ids, text: w.message });
      });
      if (nl.dangling.length) out.push({ level: 'warn', code: 'loose-wire', ids: [], at: nl.dangling, text: (nl.dangling.length > 1 ? nl.dangling.length + ' wire ends are' : 'A wire end is') + ' not connected to anything (marked with a small circle).' });
      circ.parts.forEach((p) => {
        const s = teach.get(p.id);
        if (s && s.on) out.push({ level: 'warn', code: 'over-limit', ids: [p.id], text: s.text });
        if ((p.type === 'LED' || p.type === 'D' || p.type === 'SCHOTTKY') && sim.info(p.id).state === 'breakdown') {
          out.push({ level: 'warn', code: 'breakdown', ids: [p.id], text: p.id + ' is connected backward across more voltage than it can block, so it has broken down and conducts in reverse. A real one would be destroyed.' });
        }
      });
      if (!nl.hasGround) {
        const src = nl.ground && nl.ground !== '0' ? String(nl.ground).replace('.', ', pin ') : '';
        out.push({ level: 'note', code: 'no-ground-symbol', ids: [], text: 'There is no ground symbol, so voltages are measured from ' + (src || 'an arbitrary point') + '. Add a ground to choose your own 0 V.' });
      }
      if (run.lag) out.push({ level: 'note', code: 'lag', ids: [], text: 'This circuit needs more calculation than fits in each frame, so it is running slower than the chosen speed.' });
      return out;
    };

    /* ---------------------------------------------- oscilloscope */
    function chanStats(k, from) {
      const t = buf.t, v = buf.ch[k];
      const n = t.length;
      let i0 = 0;
      while (i0 < n && t[i0] < from) i0++;
      if (n - i0 < 2) return null;
      let lo = Infinity, hi = -Infinity;
      for (let i = i0; i < n; i++) {
        if (v[i] < lo) lo = v[i];
        if (v[i] > hi) hi = v[i];
      }
      const pp = hi - lo, mid = (hi + lo) / 2;
      const tiny = pp <= 1e-4 * Math.max(Math.abs(hi), Math.abs(lo)) + 1e-9;
      const cross = [];
      if (!tiny) {
        const h = pp * 0.1;
        let armed = false;
        for (let i = i0 + 1; i < n; i++) {
          if (v[i] < mid - h) armed = true;
          else if (armed && v[i - 1] < mid && v[i] >= mid) {
            const f = (mid - v[i - 1]) / (v[i] - v[i - 1] || 1);
            cross.push([t[i - 1] + (t[i] - t[i - 1]) * f, i]);
            armed = false;
          }
        }
      }
      let a = i0, b = n - 1, freq = null;
      if (cross.length >= 2) {
        a = cross[0][1];
        b = cross[cross.length - 1][1];
        freq = (cross.length - 1) / (cross[cross.length - 1][0] - cross[0][0]);
      }
      let s = 0, s2 = 0, T0 = 0;
      for (let i = a + 1; i <= b; i++) {
        const dt = t[i] - t[i - 1];
        s += ((v[i] + v[i - 1]) / 2) * dt;
        s2 += ((v[i] * v[i] + v[i - 1] * v[i - 1]) / 2) * dt;
        T0 += dt;
      }
      const mean = T0 > 0 ? s / T0 : v[n - 1], rms = T0 > 0 ? Math.sqrt(Math.max(0, s2 / T0)) : Math.abs(v[n - 1]);
      return { vpp: tiny ? 0 : pp, lo, hi, mean, rms, freq, last: v[n - 1], cross };
    }
    function findEdge(from) {
      const t = buf.t;
      for (let k = 0; k < run.channels.length; k++) {
        const st = chanStats(k, sim.t - run.statSpan);
        if (!st || !st.vpp) continue;
        const v = buf.ch[k];
        const mid = (st.hi + st.lo) / 2, h = st.vpp * 0.1;
        let armed = false;
        for (let i = 1; i < t.length; i++) {
          if (v[i] < mid - h) armed = true;
          else if (armed && v[i - 1] < mid && v[i] >= mid) {
            const tc = t[i - 1] + (t[i] - t[i - 1]) * ((mid - v[i - 1]) / (v[i] - v[i - 1] || 1));
            if (tc >= from) return tc;
            armed = false;
          }
        }
        return null;
      }
      return null;
    }
    function updateSweep() {
      if (!run.ok || !run.channels.length) return;
      const t = sim.t, span = run.span;
      if (run.mode !== 'trig') return;
      if (sc.cur != null && t >= sc.cur + span) {
        sc.prev = sc.cur;
        sc.arm = sc.cur + span;
        sc.cur = null;
      }
      if (sc.cur == null) {
        const tm = run.timing;
        if (tm && tm.periodic && run.modeSetting === 'auto') {
          // the generator is the trigger (as from its sync output): every sweep starts a whole number of periods in,
          // so the picture stands still and times read from the left edge are times from the start of a cycle
          const e = Math.ceil((sc.arm - tm.period * 1e-9) / tm.period) * tm.period;
          if (e <= t) sc.cur = e;
        } else {
          const e = findEdge(sc.arm);
          if (e != null) sc.cur = e;
          else if (t - sc.arm >= span * 0.7) sc.cur = sc.arm;
        }
      }
    }
    /** What the oscilloscope shows now: { span, tdiv, mode, sweeps: [{ t0, from, to, dim }], vdiv, idiv, stats, buf }. */
    run.scopeView = function () {
      const t = sim && run.ok ? sim.t : 0, span = run.span;
      const sweeps = [];
      if (run.mode === 'trig') {
        if (sc.prev != null) sweeps.push({ t0: sc.prev, from: sc.prev, to: sc.prev + span, dim: sc.cur != null });
        if (sc.cur != null) sweeps.push({ t0: sc.cur, from: sc.cur, to: Math.min(t, sc.cur + span), dim: false });
        if (!sweeps.length) sweeps.push({ t0: sc.arm, from: sc.arm, to: t, dim: false });
      } else {
        const t0 = t - sc.tStart < span ? sc.tStart : t - span;
        sweeps.push({ t0, from: t0, to: t, dim: false });
      }
      const stats = run.channels.map((c, k) => chanStats(k, t - run.statSpan));
      // volts (amps) per division: automatic with some hysteresis, the same for every voltage channel
      ['v', 'i'].forEach((kind) => {
        let peak = 0;
        run.channels.forEach((c, k) => {
          if (c.kind === kind && stats[k]) peak = Math.max(peak, Math.abs(stats[k].hi), Math.abs(stats[k].lo));
        });
        const key = kind === 'v' ? 'vdiv' : 'idiv';
        const floor = kind === 'v' ? 1e-3 : 1e-6;
        if (!(peak > 0)) return;
        const cur = sc[key];
        if (peak > cur * 3.9 || peak < cur * 1.4) sc[key] = Math.max(floor, AB.nice125((peak / 3.2) * 1.25));
      });
      const vdiv = run.vdivSetting === 'auto' ? sc.vdiv : run.vdivSetting;
      return { t, span, tdiv: run.tdiv, mode: run.mode, sweeps, vdiv, idiv: sc.idiv, stats, buf, auto: { tdiv: run.autoTdiv, vdiv: sc.vdiv } };
    };
    /** A channel's value at time t (linear between samples), or null. */
    run.sampleAt = function (k, t) {
      const tt = buf.t, v = buf.ch[k];
      if (!v || !tt.length || t < tt[0] || t > tt[tt.length - 1]) return null;
      let lo = 0, hi = tt.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (tt[m] <= t) lo = m;
        else hi = m;
      }
      const d = tt[hi] - tt[lo];
      return d > 0 ? v[lo] + ((v[hi] - v[lo]) * (t - tt[lo])) / d : v[lo];
    };

    run.load(AB.empty());
    return run;
  };

  /* ================================================================ frequency response */
  /** The Bode plot of a circuit: { ok, f, db, phase, source, probe, label, f3: [Hz], peakDb, peakF, error }. */
  AB.bodeChoices = function (c) {
    const sources = c.parts.filter((p) => p.type === 'VSIG' || p.type === 'VAC' || p.type === 'VDC' || p.type === 'IDC').map((p) => p.id);
    const sig = c.parts.filter((p) => p.type === 'VSIG' || p.type === 'VAC').map((p) => p.id);
    const outs = [];
    c.parts.forEach((p) => {
      if (p.type === 'PROBE') outs.push({ key: p.id, label: p.label });
    });
    c.parts.forEach((p) => {
      if (p.scope === 'v' && T[p.type].pins.length === 2) outs.push({ key: p.id, label: p.id + ' voltage' });
    });
    c.parts.forEach((p) => {
      if (p.type === 'VM') outs.push({ key: p.id, label: p.id });
    });
    return { sources: sig.length ? sig.concat(sources.filter((s) => !sig.includes(s))) : sources, outs };
  };
  AB.bode = function (c, o) {
    o = o || {};
    try {
      const S = EL.analogSim;
      const ch = AB.bodeChoices(c);
      const source = ch.sources.includes(o.source) ? o.source : ch.sources[0];
      if (!source) return { ok: false, error: 'Add a signal generator: the frequency response is measured from a source to a probe.' };
      let out = ch.outs.find((x) => x.key === o.probe);
      if (!out) out = ch.outs.find((x) => /^out/i.test(x.label)) || ch.outs.filter((x) => !/^in$/i.test(x.label)).pop() || ch.outs[ch.outs.length - 1];
      if (!out) return { ok: false, error: 'Add a scope probe where the output is: the frequency response is measured from the source to that point.' };
      const nl = AB.netlist(c);
      const sim = S.create({ elements: nl.elements }, { ground: nl.ground });
      if (!sim.ok) return { ok: false, error: (sim.errors[0] && sim.errors[0].message) || 'The circuit cannot be solved.' };
      const part = c.parts.find((p) => p.id === out.key);
      const pn = T[part.type].pins.map((q) => q[0]);
      const probe = part.type === 'PROBE' ? { v: nl.pinNode[part.id + '.p'] } : { v: [nl.pinNode[part.id + '.' + pn[0]], nl.pinNode[part.id + '.' + pn[1]]] };
      const sp = c.parts.find((p) => p.id === source);
      const f0 = sp && sp.freq > 0 ? sp.freq : 1000;
      const fstart = o.fstart > 0 ? o.fstart : Math.max(0.01, Number((f0 / 1000).toPrecision(1)));
      const fstop = o.fstop > fstart ? o.fstop : Math.min(1e9, Number((f0 * 1000).toPrecision(1)));
      const r = sim.ac({ source, fstart, fstop, pointsPerDecade: 24, probes: [probe] });
      if (!r.ok) return { ok: false, error: r.error || 'The frequency response could not be worked out.' };
      const f = r.f, db = r.series[0].db.map((d) => Math.max(-200, d)), phase = r.series[0].phase;
      let peak = 0;
      db.forEach((d, i) => {
        if (d > db[peak]) peak = i;
      });
      const target = db[peak] - 3.0103;
      const f3 = [];
      for (let i = 1; i < f.length; i++) {
        const a = db[i - 1] - target, b = db[i] - target;
        if ((a < 0) !== (b < 0)) {
          const fr = a / (a - b);
          f3.push(Math.pow(10, Math.log10(f[i - 1]) + (Math.log10(f[i]) - Math.log10(f[i - 1])) * fr));
        }
      }
      return { ok: true, f, db, phase, source, probe: out.key, label: out.label, f3: f3.slice(0, 2), peakDb: db[peak], peakF: f[peak], f0: sp && sp.freq > 0 ? sp.freq : null };
    } catch (e) {
      return { ok: false, error: 'The frequency response could not be worked out.' };
    }
  };
  /** The response at one frequency, read off a bode() result: { db, phase }. */
  AB.bodeAt = function (b, f) {
    if (!b || !b.ok || !(f > 0)) return null;
    const F = b.f;
    if (f <= F[0]) return { db: b.db[0], phase: b.phase[0] };
    for (let i = 1; i < F.length; i++) {
      if (f <= F[i]) {
        const u = (Math.log10(f) - Math.log10(F[i - 1])) / (Math.log10(F[i]) - Math.log10(F[i - 1]));
        return { db: b.db[i - 1] + (b.db[i] - b.db[i - 1]) * u, phase: b.phase[i - 1] + (b.phase[i] - b.phase[i - 1]) * u };
      }
    }
    return { db: b.db[F.length - 1], phase: b.phase[F.length - 1] };
  };
})();
