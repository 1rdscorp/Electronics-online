/* Practical electronics — bench instrument sims.
 *   bench-supply  (bench) a CV/CC bench supply driving a variable load: the operating point slides along the
 *                 supply's boundary on the V–I plane and changes mode at the crossover R_c = V_set/I_lim
 *   fgen-load     (bench) a function generator with a 50 Ω output into different loads: the display assumes
 *                 a 50 Ω load, so a high-impedance load sees twice the displayed amplitude
 *   counter-gate  (animation) a frequency counter's gate: counting input edges while the gate is open, the
 *                 ±1 count, resolution against gate time, the reciprocal method and the timebase error
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.practicalKit;

  const E12 = EL.util.E.E12;
  const rlist = (lo, hi) => {
    const out = [];
    for (let e = -1; e <= 6; e++) E12.forEach((m) => {
      const v = Number((m * Math.pow(10, e)).toPrecision(3));
      if (v >= lo - 1e-9 && v <= hi + 1e-9) out.push(v);
    });
    return out;
  };
  const nearestIdx = (list, v) => {
    let b = 0;
    list.forEach((x, i) => {
      if (Math.abs(Math.log(x / v)) < Math.abs(Math.log(list[b] / v))) b = i;
    });
    return b;
  };
  /** 1-2-5 step at or above x. */
  function ceil125(x) {
    if (!(x > 0)) return 1;
    const e = Math.floor(Math.log10(x));
    for (const m of [1, 2, 5, 10]) if (m * Math.pow(10, e) >= x * 0.9999) return m * Math.pow(10, e);
    return 10 * Math.pow(10, e);
  }
  /** Whole-number digits in groups of three with commas (US style): 1,234,567.8 */
  function group(s) {
    const [a, b] = String(s).split('.');
    const neg = a[0] === '-';
    const digits = neg ? a.slice(1) : a;
    const out = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '−' : '') + out + (b != null ? '.' + b : '');
  }

  /* ====================================================================== bench-supply */
  const RLOAD = rlist(1, 10000);
  EL.sim('bench-supply', {
    title: 'Bench supply: constant voltage, constant current',
    kind: 'bench',
    category: 'analog',
    subcategory: 'practical',
    description: 'Set the voltage and the current limit of a bench supply and load it with a variable resistor. While the load draws less than the limit the supply holds the voltage (CV); ask for more and it holds the current instead (CC). On the V–I plane the operating point slides along the supply’s boundary.',
    howto:
      '* **Voltage** and **current limit** are the two knobs of the supply. The displays show what it actually delivers.\n' +
      '* Turn the **load** resistance down. The operating point is where the load line $V = IR_L$ meets the supply’s boundary.\n' +
      '* Above the **crossover resistance** $R_c = V_{set}/I_{lim}$ the supply is in **CV** mode; below it, in **CC** mode and the voltage falls.\n' +
      '* **Short the output** to see why you set the current limit first: the supply simply delivers $I_{lim}$ at almost 0 V.\n' +
      '* **Log point** marks the present operating point on the graph.\n' +
      '* The + and − outputs **float**: the green ground terminal is not linked to them here. The ground symbol on the − lead only marks the circuit’s 0 V reference.',
    defaults: { Vset: 12, Ilim: 0.5, RL: 47, on: true, connected: true, short: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 420, maxHeight: 470 });
      const g = c.g;
      let Vset = K.clamp(Number(params.Vset == null ? 12 : params.Vset), 0, 30);
      let Ilim = K.clamp(Number(params.Ilim == null ? 0.5 : params.Ilim), 0.01, 3);
      let ri = nearestIdx(RLOAD, Number(params.RL) || 47);
      let on = params.on !== false;
      let connected = params.connected !== false;
      let short = !!params.short;
      let log = [];
      let phase = 0;
      let lastNote = '';

      function model() {
        const RL = RLOAD[ri];
        const Reff = short ? 0.001 : connected ? RL : Infinity;
        const m = K.supply(Vset, Ilim, Reff, on);
        return Object.assign(m, { RL, Reff });
      }

      function drawSupply(T, m) {
        K.panel(g, 10, 14, 320, 392, 'BENCH SUPPLY  0–30 V  0–3 A');
        D.lcd(g, 28, 46, 136, 56, m.V.toFixed(2), { size: 26, caption: 'V' });
        D.lcd(g, 176, 46, 136, 56, m.I.toFixed(3), { size: 26, caption: 'A' });
        // mode lamps
        const lamp = (x, label, lit, col) => {
          g.save();
          g.fillStyle = lit ? col : K.alpha(T.muted, 0.25);
          g.beginPath();
          g.arc(x, 128, 7, 0, Math.PI * 2);
          g.fill();
          if (lit) {
            g.shadowColor = col;
            g.shadowBlur = 10;
            g.fill();
          }
          g.restore();
          D.label(g, label, x + 13, 128, { size: 12, bold: true, color: lit ? T.ink : T.muted });
        };
        lamp(44, 'CV', on && m.mode === 'CV', T.good);
        lamp(108, 'CC', on && m.mode === 'CC', T.bad);
        lamp(176, 'OUTPUT ' + (on ? 'ON' : 'OFF'), on, T.accent);
        // knobs
        const knob = (x, y, frac, label, val) => {
          g.save();
          g.fillStyle = T.dark ? '#3a4356' : '#d9dee6';
          g.strokeStyle = T.line;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(x, y, 30, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          const a = (-225 + 270 * frac) * (Math.PI / 180);
          g.strokeStyle = T.ink;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
          g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26);
          g.stroke();
          g.restore();
          D.label(g, label, x, y + 46, { size: 11, bold: true, color: T.muted, align: 'center' });
          D.label(g, val, x, y + 62, { size: 11.5, mono: true, color: T.ink, align: 'center' });
        };
        knob(88, 204, Vset / 30, 'VOLTAGE', 'set ' + U.fmt(Vset, 'V'));
        knob(238, 204, Ilim / 3, 'CURRENT LIMIT', 'set ' + U.fmt(Ilim, 'A'));
        // terminals
        const term = (x, y, col, s) => {
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = T.simBg;
          g.beginPath();
          g.arc(x, y, 3, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, s, x, y + 22, { size: 12, bold: true, color: T.muted, align: 'center' });
        };
        term(200, 330, '#22a356', '⏚');
        term(250, 330, '#d23b3b', '+');
        term(300, 330, T.dark ? '#9aa3b5' : '#2a2e36', '−');
        D.label(g, 'ground', 200, 368, { size: 10, color: T.muted, align: 'center' });
      }

      function drawLoad(T, m) {
        const xR = 450, yT = 150, yB = 300;
        // the output, for the meter: a source between the + and − terminals
        D.meterPart(g, 'source', 250, 330, 300, 330, { type: 'dc', v: m.V, i: -m.I });
        D.wire(g, [[250, 330], [250, 296], [380, 296], [380, yT], [xR, yT], [xR, yT + 18]]);
        D.wire(g, [[300, 330], [354, 330], [354, 384], [xR, 384], [xR, yB + 8]]);
        D.ground(g, 400, 384);
        if (!short) {
          D.switch(g, xR, yB + 8, xR, yB - 34, { closed: connected, v: connected ? 0 : -m.V, i: connected ? -m.I : 0, toggle: () => tgC.flip() });
          D.resistor(g, xR, yT + 18, xR, yB - 34, { ohms: m.RL, v: connected && on ? m.V : 0, i: connected ? m.I : 0, label: 'R_L', value: U.fmt(m.RL, 'Ω'), len: 52 });
        } else {
          D.wire(g, [[xR, yT + 18], [xR, yB + 8]], { color: T.bad });
          D.label(g, 'short', xR + 12, (yT + yB) / 2, { size: 12, bold: true, color: T.bad });
        }
        if (on && m.I > 0) {
          const pts = [[380, 296], [380, yT], [xR, yT], [xR, short ? yB : yB - 34]];
          D.flow(g, pts, phase, { spacing: 24 });
        }
        D.label(g, 'load', xR, yT - 22, { size: 11, bold: true, color: T.muted, align: 'center' });
      }

      function drawPlane(T, B, m) {
        K.panel(g, B.x, B.y, B.w, B.h, 'V–I PLANE');
        const x0 = B.x + 54, x1 = B.x + B.w - 20, y0 = B.y + B.h - 40, y1 = B.y + 50;
        // the axes also fit the logged points, so earlier readings stay on the plot when the settings change
        const Imax = ceil125(Math.max(0.05, Ilim * 1.3, m.I * 1.1, ...log.map((p) => p.I * 1.05)));
        const Vmax = ceil125(Math.max(1, Vset * 1.3, ...log.map((p) => p.V * 1.05)));
        const X = (i) => x0 + (i / Imax) * (x1 - x0);
        const Y = (v) => y0 - (v / Vmax) * (y0 - y1);
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        for (let k = 0; k <= 5; k++) {
          g.beginPath();
          g.moveTo(X((k * Imax) / 5), y0);
          g.lineTo(X((k * Imax) / 5), y1);
          g.moveTo(x0, Y((k * Vmax) / 5));
          g.lineTo(x1, Y((k * Vmax) / 5));
          g.stroke();
        }
        g.strokeStyle = T.muted;
        g.lineWidth = 1.3;
        g.strokeRect(x0, y1, x1 - x0, y0 - y1);
        g.restore();
        for (let k = 0; k <= 5; k++) {
          D.label(g, U.sig((k * Imax) / 5, 3), X((k * Imax) / 5), y0 + 12, { size: 10, mono: true, color: T.muted, align: 'center' });
          D.label(g, U.sig((k * Vmax) / 5, 3), x0 - 6, Y((k * Vmax) / 5), { size: 10, mono: true, color: T.muted, align: 'right' });
        }
        D.label(g, 'current I (A)', (x0 + x1) / 2, y0 + 28, { size: 11, color: T.muted, align: 'center' });
        D.label(g, 'voltage V (V)', x0, y1 - 14, { size: 11, color: T.muted });
        // the supply's boundary: CV along the top, CC down the side
        g.save();
        g.lineWidth = 3;
        g.strokeStyle = T.good;
        g.beginPath();
        g.moveTo(X(0), Y(Vset));
        g.lineTo(X(Math.min(Ilim, Imax)), Y(Vset));
        g.stroke();
        g.strokeStyle = T.bad;
        g.beginPath();
        g.moveTo(X(Math.min(Ilim, Imax)), Y(Vset));
        g.lineTo(X(Math.min(Ilim, Imax)), Y(0));
        g.stroke();
        g.restore();
        const narrowCV = X(Math.min(Ilim, Imax)) - X(0) < 60; // a low limit leaves no room on the CV line for labels
        if (!narrowCV) D.label(g, 'CV', X(Math.min(Ilim, Imax)) * 0.5 + X(0) * 0.5, Y(Vset) - 11, { size: 11, bold: true, color: T.good, align: 'center' });
        D.label(g, 'CC', X(Math.min(Ilim, Imax)) + 8, Y(Vset * 0.35), { size: 11, bold: true, color: T.bad });
        // crossover load line and the present load line
        const Rc = Vset / Ilim;
        const lineTo = (R, col, dash, w) => {
          // V = I·R from the origin to the edge of the plot
          const iEnd = Math.min(Imax, Vmax / Math.max(R, 1e-9));
          g.save();
          g.strokeStyle = col;
          g.lineWidth = w || 1.6;
          if (dash) g.setLineDash(dash);
          g.beginPath();
          g.moveTo(X(0), Y(0));
          g.lineTo(X(iEnd), Y(iEnd * R));
          g.stroke();
          g.restore();
          return iEnd;
        };
        lineTo(Rc, T.muted, [4, 4], 1.2);
        if (Ilim < Imax && !narrowCV) D.label(g, 'R_c = ' + U.fmt(Rc, 'Ω'), X(Ilim) + 6, Y(Vset) - 10, { size: 10.5, color: T.muted });
        else if (Ilim < Imax) D.label(g, 'dashed: R_c = ' + U.fmt(Rc, 'Ω'), x1 - 6, y1 + 12, { size: 10.5, color: T.muted, align: 'right' });
        if (connected && !short) {
          const ie = lineTo(m.RL, T.accent, null, 2);
          D.label(g, 'load line', X(ie * 0.55) + 6, Y(ie * 0.55 * m.RL) + 12, { size: 10.5, color: T.accent });
        }
        // logged points and the operating point
        log.forEach((p) => {
          g.save();
          g.fillStyle = K.alpha(T.ink, 0.55);
          g.beginPath();
          g.arc(X(Math.min(p.I, Imax)), Y(p.V), 3.5, 0, Math.PI * 2);
          g.fill();
          g.restore();
        });
        if (on) {
          g.save();
          g.fillStyle = m.mode === 'CC' ? T.bad : T.good;
          g.strokeStyle = T.ink;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(X(Math.min(m.I, Imax)), Y(m.V), 7, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
        }
      }

      function narrate(m) {
        let md;
        if (!on) md = 'The output is **off**: 0 V and 0 A whatever the knobs say. Set the voltage and the current limit before you switch on.';
        else if (short) md = 'With the output shorted the supply can only hold the current: it delivers its limit, **' + U.fmt(Ilim, 'A') + '**, at almost 0 V and the **CC** lamp lights. This is a safe way to set the limit before connecting a circuit.';
        else if (!connected) md = 'No load: no current flows and the output sits at the set voltage, **' + U.fmt(Vset, 'V') + '** (CV).';
        else if (m.mode === 'CV') md = '$R_L$ = ' + U.fmt(m.RL, 'Ω') + ' is above the crossover $R_c = V_{set}/I_{lim}$ = ' + U.fmt(m.Rc, 'Ω') + ', so the supply holds **' + U.fmt(m.V, 'V') + '** (CV) and the load takes $V/R_L$ = ' + U.fmt(m.I, 'A') + '.';
        else md = '$R_L$ = ' + U.fmt(m.RL, 'Ω') + ' would draw ' + U.fmt(Vset / m.RL, 'A') + ' at ' + U.fmt(Vset, 'V') + ', more than the limit. The supply holds the current at **' + U.fmt(Ilim, 'A') + '** (CC) and the voltage falls to $I_{lim}R_L$ = ' + U.fmt(m.V, 'V') + '.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame(dt) {
        const T = ctx.theme();
        const m = model();
        if (dt > 0 && on) phase += dt * (20 + 60 * Math.min(1, m.I / 3));
        const f = K.fit(c, 900, 420);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawSupply(T, m);
        drawLoad(T, m);
        drawPlane(T, { x: 530, y: 14, w: 362, h: 392 }, m);
        g.restore();
        roV.set(U.fmt(m.V, 'V'));
        roI.set(U.fmt(m.I, 'A'));
        roM.set(on ? m.mode : 'OFF');
        roP.set(U.fmt(m.P, 'W'));
        narrate(m);
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => frame(dt), { autoplay: true });
      const slV = ctx.slider({ label: 'Voltage setting $V_{set}$', min: 0, max: 30, step: 0.1, value: Vset, fmt: (v) => U.fmt(v, 'V'), onInput: (v) => { Vset = v; loop.redraw(); } });
      const slI = ctx.slider({ label: 'Current limit $I_{lim}$', min: 0.01, max: 3, step: 0.01, value: Ilim, fmt: (v) => U.fmt(v, 'A'), onInput: (v) => { Ilim = v; loop.redraw(); } });
      const slR = ctx.slider({ label: 'Load $R_L$', min: 0, max: RLOAD.length - 1, step: 1, value: ri, fmt: (i) => U.fmt(RLOAD[Math.round(i)], 'Ω'), onInput: (v) => { ri = Math.round(v); loop.redraw(); } });
      const tgOn = ctx.toggle({ label: 'Output on', value: on, onChange: (v) => { on = v; loop.redraw(); } });
      const tgC = ctx.toggle({ label: 'Load connected', value: connected, onChange: (v) => { connected = v; loop.redraw(); } });
      const tgS = ctx.toggle({ label: 'Short the output', value: short, onChange: (v) => { short = v; loop.redraw(); } });
      ctx.button('Log point', () => { addLog(); loop.redraw(); }, 'small', 'plus');
      ctx.button('Clear', () => { log = []; loop.redraw(); }, 'small ghost', 'trash');
      const roV = ctx.readout('Output voltage', { color: 'var(--c-trace1)' });
      const roI = ctx.readout('Output current', { color: 'var(--c-trace2)' });
      const roM = ctx.readout('Mode', { big: true });
      const roP = ctx.readout('Load power');
      function addLog() {
        const m = model();
        if (!on) return;
        log.push({ V: m.V, I: m.I });
        if (log.length > 40) log.shift();
      }

      function state() {
        const m = model();
        return { Vset, Ilim, RL: m.RL, on, connected, short, V: m.V, I: m.I, mode: on ? m.mode : 'OFF', P: m.P, Rc: Vset / Ilim, logged: log.length };
      }
      return {
        state,
        set(p) {
          if (p.Vset != null) { Vset = K.clamp(Number(p.Vset), 0, 30); slV.set(Vset); }
          if (p.Ilim != null) { Ilim = K.clamp(Number(p.Ilim), 0.01, 3); slI.set(Ilim); }
          if (p.RL != null) { ri = nearestIdx(RLOAD, Number(p.RL)); slR.set(ri); }
          if (p.on != null) { on = !!p.on; tgOn.input.checked = on; }
          if (p.connected != null) { connected = !!p.connected; tgC.input.checked = connected; }
          if (p.short != null) { short = !!p.short; tgS.input.checked = short; }
          if (p.clear) log = [];
          if (p.log) addLog();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });

  /* ====================================================================== fgen-load */
  const LOADS = [10, 25, 50, 75, 100, 150, 300, 600, 1000, 10000, 1e6];
  const loadName = (R) => (R >= 1e6 ? '1 MΩ (scope input)' : U.fmt(R, 'Ω'));
  const WAVES = {
    sine: { name: 'Sine', rms: 1 / Math.SQRT2, fn: (x) => Math.sin(2 * Math.PI * x) },
    square: { name: 'Square', rms: 1, fn: (x) => (x % 1 < 0.5 ? 1 : -1) },
    triangle: { name: 'Triangle', rms: 1 / Math.sqrt(3), fn: (x) => { const p = x % 1; return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4; } },
  };
  EL.sim('fgen-load', {
    title: 'Function generator into a load: the 50 Ω output',
    kind: 'bench',
    category: 'analog',
    subcategory: 'practical',
    description: 'A function generator is an ideal source behind a 50 Ω output resistance. Its display normally assumes a matched 50 Ω load, so a high-impedance load such as a scope input sees twice the amplitude you set. Change the load and watch the waveform on the scope.',
    howto:
      '* Set the **waveform**, the **amplitude** and the **offset** as you would on the generator’s front panel.\n' +
      '* **Display assumes** is the generator’s load setting: with *50 Ω* (the usual default) its internal source is twice what the display says.\n' +
      '* Change the **load** and compare the scope trace (solid) with the amplitude the display promises (dashed).\n' +
      '* The load gets $V_{load} = V_{emf}\\,R_L/(R_L + 50\\ \\Omega)$: half the EMF into 50 Ω, nearly all of it into a scope’s 1 MΩ.',
    defaults: { wave: 'sine', Vpp: 2, offset: 0, assume: '50', RL: 1e6 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 400, maxHeight: 450 });
      const g = c.g;
      let wave = WAVES[params.wave] ? params.wave : 'sine';
      let Vpp = K.clamp(Number(params.Vpp) || 2, 0.1, 10);
      let offset = K.clamp(Number(params.offset) || 0, -5, 5);
      let assume = params.assume === 'hiz' ? 'hiz' : '50';
      let li = nearestIdx(LOADS, Number(params.RL) || 1e6);
      let lastNote = '';

      function model() {
        const RL = LOADS[li];
        const hiz = assume === 'hiz';
        const r = K.fgen(Vpp, RL, hiz);
        const k = RL / (RL + 50);
        const offEmf = hiz ? offset : 2 * offset;
        return { RL, emfPP: r.emf, loadPP: r.Vl, k, offEmf, offLoad: offEmf * k, ratio: r.Vl / Vpp };
      }

      function drawGen(T, m) {
        K.panel(g, 8, 10, 300, 380, 'FUNCTION GENERATOR');
        const line1 = WAVES[wave].name.toUpperCase() + '   1.000 kHz';
        D.lcd(g, 24, 38, 268, 34, line1, { size: 15 });
        D.lcd(g, 24, 78, 268, 34, 'AMPL ' + Vpp.toFixed(3) + ' Vpp', { size: 15 });
        D.lcd(g, 24, 118, 268, 34, 'OFFS ' + offset.toFixed(3) + ' V', { size: 15 });
        D.lcd(g, 24, 158, 268, 30, 'LOAD ' + (assume === 'hiz' ? 'High Z' : '50 Ω'), { size: 13 });
        // inside: ideal EMF and 50 Ω
        K.dashBox(g, 24, 200, 240, 176, K.alpha(T.muted, 0.9), 10);
        D.label(g, 'inside the generator', 34, 214, { size: 10.5, color: T.muted });
        const ys = 248, yb = 352, xs = 70, xo = 290;
        const rmsK = WAVES[wave].rms;
        const I = m.RL < Infinity ? (m.emfPP / 2) / (m.RL + 50) : 0;
        D.acSource(g, xs, ys + 10, xs, yb, { r: 18, v: m.offEmf, i: -m.offEmf / (m.RL + 50), vac: (m.emfPP / 2) * rmsK, iac: I * rmsK, label: 'EMF', value: m.emfPP.toFixed(2) + ' Vpp', labelSide: -1 });
        D.wire(g, [[xs, ys + 10], [xs, ys], [128, ys]]);
        D.resistor(g, 128, ys, 220, ys, { ohms: 50, v: (m.offEmf * 50) / (m.RL + 50), i: m.offEmf / (m.RL + 50), vac: I * 50 * rmsK, iac: I * rmsK, label: 'R_{out}', value: '50 Ω', len: 48, labelSide: 1 });
        D.wire(g, [[220, ys], [xo, ys]]);
        D.wire(g, [[xs, yb], [xo, yb]], { v: 0 });
        // BNC output
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(xo, (ys + yb) / 2, 14, 0, Math.PI * 2);
        g.stroke();
        g.restore();
        D.label(g, 'BNC', xo, (ys + yb) / 2 + 28, { size: 10, color: T.muted, align: 'center' });
      }
      function drawLoad(T, m) {
        const xo = 290, ys = 248, yb = 352, xL = 410;
        const rmsK = WAVES[wave].rms;
        const I = (m.emfPP / 2) / (m.RL + 50);
        // coax: thick center conductor and shield
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.35);
        g.lineWidth = 16;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(xo + 18, (ys + yb) / 2 - 2);
        g.lineTo(xL - 36, (ys + yb) / 2 - 2);
        g.stroke();
        g.restore();
        D.wire(g, [[xo, ys], [xL, ys], [xL, ys + 20]]);
        D.wire(g, [[xL, yb - 20], [xL, yb], [xo, yb]]);
        D.resistor(g, xL, ys + 20, xL, yb - 20, { ohms: m.RL, v: m.offLoad, i: m.offEmf / (m.RL + 50), vac: (m.loadPP / 2) * rmsK, iac: I * rmsK, label: 'R_L', value: m.RL >= 1e6 ? '1 MΩ' : U.fmt(m.RL, 'Ω'), len: 50 });
        D.label(g, 'coax', (xo + xL) / 2, (ys + yb) / 2 - 18, { size: 10.5, color: T.muted, align: 'center' });
      }
      function drawScope(T, m) {
        const B = { x: 520, y: 30, w: 368, h: 292 };
        const top = Math.max(Math.abs(m.offLoad) + m.loadPP / 2, Math.abs(offset) + Vpp / 2, 0.05);
        const vpd = ceil125(top / 3.6);
        const fn = WAVES[wave].fn;
        D.scope(g, B, {
          tSpan: 2,
          vPerDiv: vpd,
          traces: [
            { fn: (t) => m.offLoad + (m.loadPP / 2) * fn(t), color: T.trace1, width: 2.4 },
          ],
        });
        // what the display promises, dashed
        g.save();
        g.beginPath();
        D.roundRect(g, B.x, B.y, B.w, B.h, 8);
        g.clip();
        g.strokeStyle = T.trace3 || T.warn;
        g.setLineDash([6, 5]);
        g.lineWidth = 1.6;
        g.beginPath();
        for (let i = 0; i <= 300; i++) {
          const t = (i / 300) * 2;
          const y = B.y + B.h / 2 - ((offset + (Vpp / 2) * fn(t)) / vpd) * (B.h / 8);
          i ? g.lineTo(B.x + (i / 300) * B.w, y) : g.moveTo(B.x + (i / 300) * B.w, y);
        }
        g.stroke();
        g.restore();
        D.label(g, 'at the load: ' + m.loadPP.toFixed(3) + ' Vpp', B.x + 10, B.y + 14, { size: 11.5, bold: true, mono: true, color: T.trace1 });
        D.label(g, 'display says: ' + Vpp.toFixed(3) + ' Vpp', B.x + 10, B.y + 32, { size: 11.5, bold: true, mono: true, color: T.trace3 || T.warn });
        D.label(g, U.fmt(vpd, 'V') + '/div   0.2 ms/div', B.x + B.w - 8, B.y + B.h + 14, { size: 11, mono: true, color: T.muted, align: 'right' });
        D.label(g, 'scope across the load', B.x, B.y + B.h + 14, { size: 11, color: T.muted });
      }

      function narrate(m) {
        const fac = m.ratio;
        let md = 'The source inside makes ' + m.emfPP.toFixed(3) + ' Vpp; the load gets $V_{emf}R_L/(R_L + 50\\ \\Omega)$ = **' + m.loadPP.toFixed(3) + ' Vpp**, ' + (Math.abs(fac - 1) < 0.01 ? 'just what the display says.' : U.sig(fac, 3) + ' times what the display says.');
        if (assume === '50' && m.RL >= 1e4) md += ' A scope input is not 50 Ω: tell the generator its load is *High Z*, or put a 50 Ω terminator at the scope.';
        if (m.RL < 50) md += ' A load below 50 Ω takes most of the EMF across the generator’s own 50 Ω.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame() {
        const T = ctx.theme();
        const m = model();
        const f = K.fit(c, 900, 400);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawGen(T, m);
        drawLoad(T, m);
        drawScope(T, m);
        g.restore();
        roD.set(Vpp.toFixed(3) + ' Vpp');
        roE.set(m.emfPP.toFixed(3) + ' Vpp');
        roL.set(m.loadPP.toFixed(3) + ' Vpp');
        narrate(m);
        ctx.emit(state());
      }
      const loop = ctx.loop(() => frame(), { autoplay: false });
      const segW = ctx.segmented({ label: 'Waveform', options: Object.keys(WAVES).map((k) => [k, WAVES[k].name]), value: wave, onChange: (v) => { wave = v; loop.redraw(); } });
      const slA = ctx.slider({ label: 'Amplitude (display)', min: 0.1, max: 10, step: 0.1, value: Vpp, fmt: (v) => v.toFixed(1) + ' Vpp', onInput: (v) => { Vpp = v; loop.redraw(); } });
      const slO = ctx.slider({ label: 'Offset (display)', min: -5, max: 5, step: 0.1, value: offset, fmt: (v) => v.toFixed(1) + ' V', onInput: (v) => { offset = v; loop.redraw(); } });
      const segA = ctx.segmented({ label: 'Display assumes', options: [['50', '50 Ω load'], ['hiz', 'High Z']], value: assume, onChange: (v) => { assume = v; loop.redraw(); } });
      const slL = ctx.slider({ label: 'Load $R_L$', min: 0, max: LOADS.length - 1, step: 1, value: li, fmt: (i) => loadName(LOADS[Math.round(i)]), onInput: (v) => { li = Math.round(v); loop.redraw(); } });
      const roD = ctx.readout('Display says');
      const roE = ctx.readout('Internal EMF');
      const roL = ctx.readout('At the load', { big: true, color: 'var(--c-trace1)' });

      function state() {
        const m = model();
        return { wave, Vpp, offset, assume, RL: m.RL, emfPP: m.emfPP, loadPP: m.loadPP, offLoad: m.offLoad, ratio: m.ratio };
      }
      return {
        state,
        set(p) {
          if (p.wave && WAVES[p.wave]) { wave = p.wave; segW.set(wave); }
          if (p.Vpp != null) { Vpp = K.clamp(Number(p.Vpp), 0.1, 10); slA.set(Vpp); }
          if (p.offset != null) { offset = K.clamp(Number(p.offset), -5, 5); slO.set(offset); }
          if (p.assume) { assume = p.assume === 'hiz' ? 'hiz' : '50'; segA.set(assume); }
          if (p.RL != null) { li = nearestIdx(LOADS, Number(p.RL)); slL.set(li); }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });

  /* ====================================================================== counter-gate */
  const SIGNALS = {
    s7: { name: '7.3 Hz', f: 7.3 },
    s1k: { name: '1234.5678 Hz', f: 1234.5678 },
    s98k: { name: '98.76543 kHz', f: 98765.43 },
    s10M: { name: '10.0000042 MHz', f: 10000004.2 },
  };
  const GATES = [0.01, 0.1, 1, 10];
  const FCLK = 10e6;
  EL.sim('counter-gate', {
    title: 'Frequency counter: the gate and the ±1 count',
    kind: 'animation',
    category: 'analog',
    subcategory: 'practical',
    description: 'A counter opens a gate for a precise time and counts the input edges that arrive while it is open. Where the gate falls among the edges decides whether it catches one edge more or less, so the last digit jumps by one count. Longer gates and the reciprocal method give more digits; the timebase sets the accuracy.',
    howto:
      '* Each run opens the gate at a random moment, counts, and shows the result. The history lists the last readings: watch the last digit jump by **one count**.\n' +
      '* Choose the **gate time**: a conventional counter resolves $1/T_{gate}$ hertz, so a 1 s gate gives 1 Hz steps.\n' +
      '* Switch to **reciprocal**: the counter times whole input cycles with its 10 MHz clock, so it gives about seven digits in 1 s at any frequency.\n' +
      '* A **timebase error** in ppm stretches the gate: the reading is then wrong by that many parts per million, however long you count.',
    defaults: { signal: 's1k', gate: 1, type: 'conv', ppm: 0 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 440, maxHeight: 490 });
      const g = c.g;
      let sig = SIGNALS[params.signal] ? params.signal : 's1k';
      let gate = GATES.includes(Number(params.gate)) ? Number(params.gate) : 1;
      let type = params.type === 'recip' ? 'recip' : 'conv';
      let ppm = K.clamp(Number(params.ppm) || 0, -50, 50);
      const CYCLE = 2.6; // animation seconds per gate
      let cycT = 0;
      let phase = 0.37;
      let rnd = 12345;
      const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
      let hist = [];
      let lastNote = '';

      const f = () => SIGNALS[sig].f;
      function reading(ph) {
        if (type === 'recip') {
          const r = K.reciprocal(f(), gate, FCLK, ph, ppm);
          const digits = Math.max(3, Math.floor(Math.log10(FCLK * gate * Math.max(1, (r.n / (f() * gate)))) + 1e-9));
          return { value: r.shown, text: group(Number(r.shown.toPrecision(digits)).toString()), count: r.M, n: r.n, res: r.shown / r.M };
        }
        const r = K.counter(f(), gate, ph, ppm);
        const dec = Math.max(0, Math.round(Math.log10(gate)));
        return { value: r.shown, text: group(r.shown.toFixed(dec)), count: r.N, res: 1 / gate };
      }
      function newGate() {
        phase = 0.02 + rand() * 0.96;
        cycT = 0;
      }

      function drawDisplay(T, rd, open) {
        g.save();
        D.roundRect(g, 14, 12, 872, 74, 10);
        g.fillStyle = T.dark ? '#0d1510' : '#1b2a1f';
        g.fill();
        g.restore();
        const showing = cycT / CYCLE > 0.78 || hist.length;
        const txt = cycT / CYCLE > 0.78 ? rd.text : hist.length ? hist[hist.length - 1].text : '— — —';
        D.label(g, txt + ' Hz', 860, 50, { size: 34, bold: true, mono: true, color: '#6ef59c', align: 'right' });
        D.label(g, type === 'recip' ? 'RECIPROCAL' : 'GATED', 30, 32, { size: 11, bold: true, color: '#6ef59c' });
        D.label(g, 'GATE ' + (gate >= 1 ? gate + ' s' : gate * 1000 + ' ms'), 30, 52, { size: 11, bold: true, color: '#6ef59c' });
        g.save();
        g.fillStyle = open ? '#ff6a4a' : 'rgba(255,106,74,0.2)';
        g.beginPath();
        g.arc(36, 70, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
        D.label(g, 'gate open', 46, 70, { size: 10.5, color: open ? '#ff9a80' : 'rgba(255,154,128,0.45)' });
        void showing;
      }

      /** Draw a strip of edges for the window [ta, tb] (seconds) into box b. */
      function drawWindow(T, b, ta, tb, title, prog) {
        K.panel(g, b.x, b.y, b.w, b.h, title);
        const F = f();
        const Tg = gate * (1 + ppm * 1e-6);
        const L0 = b.x + 84, R0 = b.x + b.w - 10;
        const X = (t) => L0 + ((t - ta) / (tb - ta)) * (R0 - L0);
        const yIn = b.y + 60, yGate = b.y + 106, yCnt = b.y + 152, hh = 20;
        const now = prog * Tg; // the gate's progress in signal time
        D.label(g, 'input', b.x + 12, yIn - hh / 2, { size: 10.5, color: T.muted });
        D.label(g, type === 'recip' ? 'sync gate' : 'gate', b.x + 12, yGate - hh / 2, { size: 10.5, color: T.muted });
        D.label(g, type === 'recip' ? 'clock ticks' : 'counted', b.x + 12, yCnt - hh / 2, { size: 10.5, color: T.muted });
        // edges of the input in this window
        const k0 = Math.ceil(ta * F + phase), k1 = Math.floor(tb * F + phase);
        const edge = (k) => (k - phase) / F;
        // input square wave
        g.save();
        g.strokeStyle = T.trace1 || T.accent;
        g.lineWidth = 2;
        g.beginPath();
        const half = 0.5 / F;
        let started = false;
        for (let k = k0 - 1; k <= k1 + 1; k++) {
          const tr = edge(k), tf = tr + half;
          const xr = K.clamp(X(tr), L0, R0), xf = K.clamp(X(tf), L0, R0);
          if (!started) { g.moveTo(L0, yIn); started = true; }
          g.lineTo(xr, yIn);
          g.lineTo(xr, yIn - hh);
          g.lineTo(xf, yIn - hh);
          g.lineTo(xf, yIn);
        }
        g.lineTo(R0, yIn);
        g.stroke();
        g.restore();
        // the gate
        let gA = 0, gB = Tg;
        if (type === 'recip') {
          gA = edge(Math.ceil(phase + 1e-9));
          const r = K.reciprocal(F, gate, FCLK, 0, ppm);
          gB = gA + r.n / F;
        }
        g.save();
        g.strokeStyle = T.bad;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(L0, yGate);
        const xa = K.clamp(X(gA), L0, R0), xb = K.clamp(X(gB), L0, R0);
        g.lineTo(xa, yGate);
        if (X(gA) >= L0) g.lineTo(xa, yGate - hh);
        else g.moveTo(xa, yGate - hh);
        g.lineTo(xb, yGate - hh);
        if (X(gB) <= R0) { g.lineTo(xb, yGate); g.lineTo(R0, yGate); }
        g.stroke();
        g.fillStyle = K.alpha(T.bad, 0.08);
        g.fillRect(xa, b.y + 26, xb - xa, b.h - 34);
        g.restore();
        // counted edges (or clock ticks)
        if (type === 'conv') {
          for (let k = k0; k <= k1; k++) {
            const t = edge(k);
            const inGate = t >= 0 && t < Tg;
            const done = t <= now;
            const x = X(t);
            g.save();
            g.strokeStyle = inGate ? (done ? T.good : K.alpha(T.good, 0.35)) : K.alpha(T.muted, 0.4);
            g.lineWidth = inGate ? 3 : 1.5;
            g.beginPath();
            g.moveTo(x, yCnt);
            g.lineTo(x, yCnt - hh);
            g.stroke();
            g.restore();
            if (!inGate) {
              K.dashed(g, x, yIn, x, yCnt - hh, K.alpha(T.muted, 0.5), [2, 3], 1);
            }
          }
        } else {
          // a comb of clock ticks between the synchronized gate edges
          const n = Math.min(160, Math.max(10, Math.round((xb - xa) / 5)));
          for (let i = 0; i <= n; i++) {
            const x = xa + ((xb - xa) * i) / n;
            const t = gA + ((gB - gA) * i) / n;
            g.save();
            g.strokeStyle = t <= gA + now ? T.good : K.alpha(T.good, 0.3);
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(x, yCnt);
            g.lineTo(x, yCnt - hh * 0.7);
            g.stroke();
            g.restore();
          }
        }
        // the sweep cursor
        if (prog > 0 && prog < 1) {
          const xc = X(type === 'recip' ? gA + now * ((gB - gA) / Tg) : now);
          if (xc > L0 && xc < R0) K.dashed(g, xc, b.y + 26, xc, b.y + b.h - 8, T.ink, [3, 3], 1);
        }
      }

      function frame(dt) {
        const T = ctx.theme();
        if (dt > 0) {
          cycT += dt;
          if (cycT >= CYCLE) {
            hist.push(reading(phase));
            if (hist.length > 8) hist.shift();
            newGate();
          }
        }
        const rd = reading(phase);
        const p = cycT / CYCLE;
        const prog = K.clamp((p - 0.1) / 0.62, 0, 1);
        const open = prog > 0 && prog < 1;
        const fit = K.fit(c, 900, 440);
        c.clear();
        g.save();
        g.translate(fit.ox, fit.oy);
        g.scale(fit.s, fit.s);
        drawDisplay(T, rd, open);
        const F = f();
        const Tg = gate * (1 + ppm * 1e-6);
        const cycles = F * gate;
        if (cycles <= 40 && type === 'conv') {
          drawWindow(T, { x: 14, y: 96, w: 872, h: 172 }, -0.12 * gate, 1.12 * gate, 'THE WHOLE GATE (' + (gate >= 1 ? gate + ' s' : gate * 1000 + ' ms') + ')', prog);
        } else {
          const span = (type === 'recip' ? 5 : 4) / F;
          drawWindow(T, { x: 14, y: 96, w: 430, h: 172 }, -span * 0.45, span * 0.55, 'GATE OPENS (zoomed in)', prog);
          drawWindow(T, { x: 456, y: 96, w: 430, h: 172 }, Tg - span * 0.45, Tg + span * 0.55, 'GATE CLOSES (zoomed in)', prog);
        }
        // the count so far and the results
        const B = { x: 14, y: 278, w: 872, h: 154 };
        K.panel(g, B.x, B.y, B.w, B.h, 'RESULT');
        const live = Math.floor(rd.count * prog);
        const lines = type === 'conv'
          ? ['count N = ' + group(String(prog >= 1 ? rd.count : live)) + ' edges in ' + gate + ' s', 'reading = N / T_{gate},  resolution = 1 / T_{gate} = ' + U.fmt(1 / gate, 'Hz'), 'timebase ' + (ppm >= 0 ? '+' : '−') + Math.abs(ppm) + ' ppm → error ' + U.fmt(Math.abs(ppm) * 1e-6 * F, 'Hz')]
          : ['n = ' + rd.n + ' whole input cycles timed by ' + group(String(prog >= 1 ? rd.count : live)) + ' clock ticks (10 MHz)', 'reading = n × f_{clock} / M,  resolution ≈ 1 part in M ≈ ' + U.fmt(rd.res, 'Hz'), 'timebase ' + (ppm >= 0 ? '+' : '−') + Math.abs(ppm) + ' ppm → error ' + U.fmt(Math.abs(ppm) * 1e-6 * F, 'Hz')];
        lines.forEach((s, i) => D.label(g, s, B.x + 14, B.y + 36 + i * 22, { size: 12.5, mono: true, color: T.ink }));
        D.label(g, 'true input: ' + group(String(F)) + ' Hz', B.x + 14, B.y + B.h - 18, { size: 12, color: T.muted });
        D.label(g, 'last readings', B.x + B.w - 190, B.y + 16, { size: 10.5, bold: true, color: T.muted });
        hist.slice(-6).forEach((h, i) => D.label(g, h.text + ' Hz', B.x + B.w - 14, B.y + 36 + i * 18, { size: 12, mono: true, color: T.ink, align: 'right' }));
        g.restore();
        roR.set(rd.text + ' Hz');
        roRes.set(U.fmt(type === 'conv' ? 1 / gate : rd.res, 'Hz'));
        roErr.set(U.fmt(Math.abs(ppm) * 1e-6 * F, 'Hz'));
        const md = type === 'conv'
          ? 'A ' + (gate >= 1 ? gate + ' s' : gate * 1000 + ' ms') + ' gate counts about $f\\,T_{gate}$ = ' + group(U.sig(F * gate, 6)) + ' edges, so it can only report whole multiples of $1/T_{gate}$ = **' + U.fmt(1 / gate, 'Hz') + '**. Depending on where the gate falls, it catches one edge more or one fewer: the **±1 count**.'
          : 'The reciprocal counter starts and stops on input edges and counts its 10 MHz clock in between, about $f_{clock}T_{gate}$ = ' + U.sig(FCLK * gate, 3) + ' ticks. Its ±1 count is on the clock, so it gives about **' + Math.round(Math.log10(FCLK * gate)) + ' digits** whatever the input frequency.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
        ctx.emit(state());
      }

      const loop = ctx.loop((dt) => frame(dt), { autoplay: true });
      ctx.playbar(loop, { reset: () => { hist = []; newGate(); } });
      const selS = ctx.select({ label: 'Input signal', options: Object.keys(SIGNALS).map((k) => [k, SIGNALS[k].name]), value: sig, onChange: (v) => { sig = v; hist = []; newGate(); loop.redraw(); } });
      const segG = ctx.segmented({ label: 'Gate time', options: GATES.map((t) => [String(t), t >= 1 ? t + ' s' : t * 1000 + ' ms']), value: String(gate), onChange: (v) => { gate = Number(v); hist = []; newGate(); loop.redraw(); } });
      const segT = ctx.segmented({ label: 'Counter', options: [['conv', 'Conventional'], ['recip', 'Reciprocal']], value: type, onChange: (v) => { type = v; hist = []; newGate(); loop.redraw(); } });
      const slP = ctx.slider({ label: 'Timebase error', min: -50, max: 50, step: 1, value: ppm, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' ppm', onInput: (v) => { ppm = v; hist = []; loop.redraw(); } });
      const roR = ctx.readout('Reading', { big: true });
      const roRes = ctx.readout('Resolution');
      const roErr = ctx.readout('Timebase error');

      function state() {
        const rd = reading(phase);
        const F = f();
        return {
          signal: sig, f: F, gate, type, ppm, reading: rd.value, count: rd.count,
          resolution: type === 'conv' ? 1 / gate : rd.res,
          relResolution: (type === 'conv' ? 1 / gate : rd.res) / F,
          timebaseError: Math.abs(ppm) * 1e-6 * F,
          readings: hist.map((h) => h.value), runs: hist.length,
        };
      }
      return {
        state,
        set(p) {
          if (p.signal && SIGNALS[p.signal]) { sig = p.signal; selS.input.value = sig; hist = []; newGate(); }
          if (p.gate != null && GATES.includes(Number(p.gate))) { gate = Number(p.gate); segG.set(String(gate)); hist = []; newGate(); }
          if (p.type) { type = p.type === 'recip' ? 'recip' : 'conv'; segT.set(type); hist = []; newGate(); }
          if (p.ppm != null) { ppm = K.clamp(Number(p.ppm), -50, 50); slP.set(ppm); hist = []; }
          if (p.phase != null) phase = K.clamp(Number(p.phase), 0.001, 0.999);
          if (p.runs) {
            // complete this many gates at once (for scripts and labs)
            for (let i = 0; i < Number(p.runs); i++) { hist.push(reading(phase)); if (hist.length > 8) hist.shift(); newGate(); }
          }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
