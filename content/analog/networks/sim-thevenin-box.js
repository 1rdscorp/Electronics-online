/* Network analysis — sim: thevenin-box (interactive)
 * A "black box" linear network with two terminals A and B. Connect a voltmeter (open-circuit
 * voltage), an ammeter (short-circuit current) or a load, build your own Thevenin (or Norton)
 * equivalent with two sliders, and compare the readings of the two circuits for any load.
 * A V–I plot collects every measurement: a linear two-terminal network always gives a straight line.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.netKit;

  /* The networks inside the boxes. Node 0 is terminal B (ground); `a` is terminal A. */
  const BOXES = {
    1: { kind: 'divider', Vs: 15, R1: 2000, R2: 2000, R3: 2200 },
    2: { kind: 'current', Vs: 12, R1: 1500, R2: 3300, Is: 0.002, R3: 1000 },
    3: { kind: 'two', Vs: 10, V2: 4, R1: 1000, R2: 1500, R3: 1000 },
  };
  function netOf(b) {
    if (b.kind === 'divider') return { n: 4, a: 3, els: [{ t: 'V', a: 1, b: 0, V: b.Vs }, { t: 'R', a: 1, b: 2, R: b.R1 }, { t: 'R', a: 2, b: 0, R: b.R2 }, { t: 'R', a: 2, b: 3, R: b.R3 }] };
    if (b.kind === 'current') return { n: 4, a: 3, els: [{ t: 'V', a: 1, b: 0, V: b.Vs }, { t: 'R', a: 1, b: 2, R: b.R1 }, { t: 'R', a: 2, b: 0, R: b.R2 }, { t: 'I', a: 0, b: 2, I: b.Is }, { t: 'R', a: 2, b: 3, R: b.R3 }] };
    return { n: 5, a: 4, els: [{ t: 'V', a: 1, b: 0, V: b.Vs }, { t: 'R', a: 1, b: 2, R: b.R1 }, { t: 'R', a: 2, b: 3, R: b.R2 }, { t: 'V', a: 3, b: 0, V: b.V2 }, { t: 'R', a: 2, b: 4, R: b.R3 }] };
  }
  /** Terminal behaviour of a box: open-circuit voltage, short-circuit current, and a load solver. */
  function terminal(b) {
    const net = netOf(b);
    const withLoad = (RL) => {
      const els = net.els.concat([{ t: 'R', a: net.a, b: 0, R: RL }]);
      const s = K.solve(net.n, els);
      return { V: s.v[net.a], I: s.cur[els.length - 1] };
    };
    const Voc = K.solve(net.n, net.els).v[net.a];
    const Isc = withLoad(0).I;
    return { Voc, Isc, Rth: Voc / Isc, withLoad };
  }

  EL.sim('thevenin-box', {
    title: 'The Thevenin black box',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'Measure a hidden network at its terminals — open-circuit voltage and short-circuit current — then build a Thevenin or Norton equivalent and check that it behaves the same with any load.',
    howto:
      '* **Across A–B** chooses what is connected to the terminals: nothing, an ideal voltmeter, an ideal ammeter (a short circuit) or a load resistor $R_L$.\n' +
      '* Every reading is added to the **V–I plot** on the right. Measure a few loads and the points fall on one straight line — the signature of a linear network.\n' +
      '* Set **Your $V_{TH}$** and **Your $R_{TH}$** so that the lower circuit gives the same readings as the box. When both match, the two circuits are indistinguishable for every load.\n' +
      '* **Draw as Norton** redraws your equivalent as a current source $I_N = V_{TH}/R_{TH}$ in parallel with $R_N = R_{TH}$.\n' +
      '* **Show inside** opens the box. The mystery box gets new values each time you ask for one.',
    defaults: { box: 1, hidden: false, meter: 'volt', RL: 4700, VTH: 5, RTH: 1000 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 640 ? 690 : Math.round(Math.min(500, Math.max(440, w * 0.58)))) });
      const g = c.g;
      let boxId = String(params.box || 1);
      let mystery = null;
      let hidden = !!params.hidden;
      let meter = ['open', 'volt', 'amp', 'load'].indexOf(params.meter) >= 0 ? params.meter : 'volt';
      let RL = Number(params.RL) || 4700;
      let VTH = Number(params.VTH);
      let RTH = Number(params.RTH) || 1000;
      let form = params.form === 'norton' ? 'norton' : 'thevenin';
      let term = null;
      let pts = []; // measured operating points of the box [I, V]
      let flowPh = 0;
      let lastNote = '';

      const box = () => (boxId === 'M' ? mystery : BOXES[boxId] || BOXES[1]);
      function newMystery(seed) {
        const rng = U.rng(seed);
        for (let tries = 0; tries < 50; tries++) {
          const kind = rng.pick(['divider', 'current', 'two']);
          const b = { kind, Vs: rng.pick([6, 9, 10, 12, 15, 18]), R1: rng.resistor(470, 6800, 'E12'), R2: rng.resistor(680, 10000, 'E12'), R3: rng.resistor(220, 4700, 'E12') };
          if (kind === 'current') b.Is = rng.pick([1, 1.5, 2, 3, 5]) / 1000;
          if (kind === 'two') b.V2 = rng.pick([1.5, 3, 4.5, 5, 6, 9]);
          const t = terminal(b);
          mystery = b;
          if (t.Voc > 0.5 && t.Voc < 19.5 && t.Rth < 9800) break;
        }
      }
      newMystery(params.seed);

      /* ------------------------------------------------------------ readings */
      function reading(source) {
        // source: 'box' or 'eq'; returns {V, I}
        if (meter === 'open' || meter === 'volt') return source === 'box' ? { V: term.Voc, I: 0 } : { V: VTH, I: 0 };
        const R = meter === 'amp' ? 0 : RL;
        // an ideal ammeter is a perfect short: exactly 0 V (the solver's 1 µΩ link would leave nanovolts)
        if (source === 'box') return meter === 'amp' ? { V: 0, I: term.Isc } : term.withLoad(R);
        const I = VTH / (RTH + R);
        return { V: I * R, I };
      }
      const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-9);
      function state() {
        const r = reading('box');
        const e = reading('eq');
        const match = rel(VTH, term.Voc) < 0.01 && rel(RTH, term.Rth) < 0.01;
        return {
          box: boxId === 'M' ? 'M' : Number(boxId), hidden, meter, RL, form,
          VAB: r.V, IL: r.I, PL: r.V * r.I,
          Voc: term.Voc, Isc: term.Isc, Rth: term.Rth,
          VTH, RTH, IN: VTH / RTH, eqV: e.V, eqI: e.I,
          same: rel(e.V, r.V) < 0.01 && (meter === 'open' || meter === 'volt' || rel(e.I, r.I) < 0.01),
          match, points: pts.length,
        };
      }
      function addPoint() {
        if (meter === 'open') return;
        const r = reading('box');
        const k = pts.findIndex((p) => Math.abs(p[0] - r.I) <= 1e-9 + 1e-6 * Math.abs(r.I) && Math.abs(p[1] - r.V) < 1e-6 * Math.max(1, Math.abs(r.V)));
        if (k < 0) pts.push([r.I, r.V]);
        if (pts.length > 14) pts.shift();
      }

      /* ------------------------------------------------------------ controls */
      const selBox = ctx.select({
        label: 'Network', value: boxId,
        options: [['1', 'Box 1'], ['2', 'Box 2'], ['3', 'Box 3'], ['M', 'Mystery box']],
        onChange: (v) => { boxId = v; pts = []; update(); },
      });
      const tgHide = ctx.toggle({ label: 'Show inside', value: !hidden, onChange: (v) => { hidden = !v; update(); } });
      const btnNew = ctx.button('New mystery box', () => { newMystery(); boxId = 'M'; selBox.input.value = 'M'; pts = []; update(); }, 'small ghost', 'shuffle');
      const segM = ctx.segmented({
        label: 'Across A–B', value: meter,
        options: [['open', 'Open'], ['volt', 'Voltmeter'], ['amp', 'Ammeter'], ['load', 'Load']],
        onChange: (v) => { meter = v; update(); },
      });
      const slRL = K.listSlider(ctx, { label: '$R_L$', min: 100, max: 100000, value: RL, onInput: (v) => { RL = v; update(); } });
      RL = slRL.snap(RL);
      const slV = ctx.slider({ label: 'Your $V_{TH}$', min: 0, max: 20, step: 0.01, value: isFinite(VTH) ? VTH : 5, unit: 'V', fmt: (v) => v.toFixed(2) + ' V', onInput: (v) => { VTH = v; update(); } });
      if (!isFinite(VTH)) VTH = 5;
      const slR = ctx.slider({ label: 'Your $R_{TH}$', min: 10, max: 10000, step: 5, value: RTH, fmt: (v) => K.ohm4(v), onInput: (v) => { RTH = v; update(); } });
      const segF = ctx.segmented({ label: 'Draw equivalent as', value: form, options: [['thevenin', 'Thevenin'], ['norton', 'Norton']], onChange: (v) => { form = v; update(); } });
      ctx.button('Clear points', () => { pts = []; update(); }, 'small ghost');
      const roV = ctx.readout('$V_{AB}$ (box)');
      const roI = ctx.readout('$I_L$ (box)');
      const roP = ctx.readout('$P_L$ (box)');

      function update() {
        term = terminal(box());
        addPoint();
        btnNew.style.display = boxId === 'M' ? '' : 'none';
        slRL.style.opacity = meter === 'load' ? '' : '0.55';
        const s = state();
        // a sealed box with nothing connected: no meter, so no reading yet (the lab asks you to measure it)
        roV.set(meter === 'open' && hidden ? '—' : U.fmt(s.VAB, 'V'));
        roI.set(meter === 'volt' || meter === 'open' ? '0 A' : U.fmt(s.IL, 'A'));
        roP.set(U.fmt(s.PL, 'W'));
        narrate(s);
        ctx.emit(s);
        if (!loop.running) loop.redraw();
      }
      function narrate(s) {
        let md;
        if (s.match) md = '**Your equivalent matches the box.** Try any load: both circuits give the same voltage and current, so from the outside they cannot be told apart. $V_{TH}$ = ' + U.fmt(s.Voc, 'V') + ', $R_{TH}$ = ' + K.ohm4(s.Rth) + ', $I_N$ = ' + U.fmt(s.Isc, 'A') + '.';
        else if (meter === 'volt') md = 'An ideal voltmeter draws no current, so it reads the **open-circuit voltage** $V_{oc}$. That is $V_{TH}$.';
        else if (meter === 'amp') md = 'An ideal ammeter is a **short circuit** across A–B. It reads the short-circuit current $I_{sc}$ — the Norton current. Then $R_{TH} = V_{oc}/I_{sc}$.';
        else if (meter === 'load') md = 'With a load connected the terminal voltage sags below $V_{oc}$, because current now flows through the network’s internal resistance. Each load adds a point to the V–I plot.';
        else md = 'Nothing is connected. Choose a voltmeter, an ammeter or a load to measure the box.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      /* ------------------------------------------------------------ drawing */
      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 640) {
          const cw = Math.round(W * 0.6);
          const h = (H - 24) / 2;
          return { narrow: false, fs: 12.5, a: { x: 8, y: 8, w: cw - 12, h }, b: { x: 8, y: 16 + h, w: cw - 12, h }, p: { x: cw + 2, y: 8, w: W - cw - 10, h: H - 16 } };
        }
        const h1 = 222;
        const h2 = 212;
        return { narrow: true, fs: 11.5, a: { x: 6, y: 6, w: W - 12, h: h1 }, b: { x: 6, y: 12 + h1, w: W - 12, h: h2 }, p: { x: 6, y: 18 + h1 + h2, w: W - 12, h: H - 24 - h1 - h2 } };
      }
      function boxRect(r, L) {
        const bw = Math.min(260, Math.max(170, r.w * (L.narrow ? 0.6 : 0.58)));
        return { x: r.x + 12, y: r.y + 30, w: bw, h: r.h - 30 - 34 };
      }
      function terminalsOf(br) {
        return { xa: br.x + br.w, ya: br.y + 30, yb: br.y + br.h - 20 };
      }

      /** Node voltages and element currents inside the box with what is connected now (for the multimeter;
       * element currents as K.solve gives them, in the order of netOf). */
      function insideNow(b) {
        const net = netOf(b);
        const load = meter === 'amp' ? 0 : meter === 'load' ? RL : null;
        return K.solve(net.n, load == null ? net.els : net.els.concat([{ t: 'R', a: net.a, b: 0, R: load }]));
      }
      function drawInside(b, br, T, fs) {
        const sv = insideNow(b);
        const nv = sv.v;
        const cur = sv.cur;
        // a resistor from node a to node b carrying element current k (a → b)
        const rv = (R, a, bb, k) => ({ ohms: R, v: nv[a] - nv[bb], i: cur[k] });
        const x0 = br.x + 36;
        const yT = br.y + 30;
        const yB = br.y + br.h - 20;
        const xA = br.x + br.w;
        const ym = (yT + yB) / 2;
        const lab = (t, x, y, al) => D.label(g, t, x, y, { align: al || 'center', size: fs - 1, bold: true, color: T.ink });
        const res = (x1, y1, x2, y2, o) => D.resistor(g, x1, y1, x2, y2, Object.assign({ len: 34 }, o));
        const batt = (x, y1, y2, o) => {
          D.wire(g, [[x, y1], [x, (y1 + y2) / 2 - 7]]);
          D.wire(g, [[x, (y1 + y2) / 2 + 7], [x, y2]]);
          D.battery(g, x, (y1 + y2) / 2 - 7, x, (y1 + y2) / 2 + 7, o);
        };
        // element 0 is V_S (node 1 to ground): its current is the one it delivers out of its + terminal
        batt(x0, yT, yB, { volts: b.Vs, i: -cur[0] });
        // a real power source is a wide box that would cover a label on its left
        if (D.realParts(g)) lab('V_S', x0 + 24, ym - 4, 'left');
        else lab('V_S', x0 - 14, ym, 'right');
        if (b.kind === 'divider') {
          const xX = br.x + br.w * 0.5;
          res(x0, yT, xX, yT, rv(b.R1, 1, 2, 1));
          lab('R_1', (x0 + xX) / 2, yT - 16);
          res(xX, yT, xX, yB, rv(b.R2, 2, 0, 2));
          lab('R_2', xX + 10, ym, 'left');
          res(xX, yT, xA, yT, rv(b.R3, 2, 3, 3));
          lab('R_3', (xX + xA) / 2, yT - 16);
          D.dot(g, xX, yT, 3.5);
          D.dot(g, xX, yB, 3.5);
        } else if (b.kind === 'current') {
          const xX = br.x + br.w * 0.42;
          const xI = br.x + br.w * 0.66;
          res(x0, yT, xX, yT, rv(b.R1, 1, 2, 1));
          lab('R_1', (x0 + xX) / 2, yT - 16);
          res(xX, yT, xX, yB, rv(b.R2, 2, 0, 2));
          lab('R_2', xX - 10, ym + 16, 'right');
          D.wire(g, [[xX, yT], [xI, yT]]);
          K.currentSource(g, xI, yB, xI, yT, { r: 12, amps: b.Is, v: -nv[2] });
          lab('I', xI + 16, ym, 'left');
          res(xI, yT, xA, yT, rv(b.R3, 2, 3, 4));
          lab('R_3', (xI + xA) / 2, yT - 16);
          [xX, xI].forEach((x) => { D.dot(g, x, yT, 3.5); D.dot(g, x, yB, 3.5); });
        } else {
          const xX = br.x + br.w * 0.52;
          res(x0, yT, xX, yT, rv(b.R1, 1, 2, 1));
          lab('R_1', (x0 + xX) / 2, yT - 16);
          const yS = ym + 12;
          res(xX, yT, xX, yS - 9, rv(b.R2, 2, 3, 2));
          lab('R_2', xX + 10, (yT + yS) / 2 - 4, 'left');
          D.wire(g, [[xX, yS - 9], [xX, yS - 7]]);
          D.battery(g, xX, yS - 7, xX, yS + 7, { volts: b.V2, i: -cur[3] });
          D.wire(g, [[xX, yS + 7], [xX, yB]]);
          lab('V_2', xX + 12, yS + 12, 'left');
          res(xX, yT, xA, yT, rv(b.R3, 2, 4, 4));
          lab('R_3', (xX + xA) / 2, yT - 16);
          D.dot(g, xX, yT, 3.5);
          D.dot(g, xX, yB, 3.5);
        }
        D.wire(g, [[x0, yB], [xA, yB]]);
      }
      function legendOf(b) {
        const o = (v) => K.ohm(v);
        if (b.kind === 'divider') return 'V_S ' + K.short(b.Vs, 'V') + ' · R_1 ' + o(b.R1) + ' · R_2 ' + o(b.R2) + ' · R_3 ' + o(b.R3);
        if (b.kind === 'current') return 'V_S ' + K.short(b.Vs, 'V') + ' · I ' + K.short(b.Is, 'A') + ' · R_1 ' + o(b.R1) + ' · R_2 ' + o(b.R2) + ' · R_3 ' + o(b.R3);
        return 'V_S ' + K.short(b.Vs, 'V') + ' · V_2 ' + K.short(b.V2, 'V') + ' · R_1 ' + o(b.R1) + ' · R_2 ' + o(b.R2) + ' · R_3 ' + o(b.R3);
      }
      function drawHidden(br, T, fs) {
        g.save();
        D.roundRect(g, br.x, br.y, br.w, br.h, 10);
        g.clip();
        g.strokeStyle = K.alpha(T.muted, 0.18);
        g.lineWidth = 1;
        for (let k = -br.h; k < br.w; k += 12) {
          g.beginPath();
          g.moveTo(br.x + k, br.y + br.h);
          g.lineTo(br.x + k + br.h, br.y);
          g.stroke();
        }
        g.restore();
        D.label(g, '?', br.x + br.w / 2, br.y + br.h / 2 - 8, { align: 'center', size: 34, bold: true, color: K.alpha(T.ink, 0.55) });
        K.tag(g, 'linear network', br.x + br.w / 2, br.y + br.h / 2 + 22, { align: 'center', size: fs - 1, color: T.muted }, T);
      }
      function drawEquivalent(br, T, fs) {
        const rd = reading('eq');
        const yT = br.y + 30;
        const yB = br.y + br.h - 20;
        const xA = br.x + br.w;
        const ym = (yT + yB) / 2;
        if (form === 'thevenin') {
          const x0 = br.x + 34;
          D.wire(g, [[x0, yT], [x0, ym - 7]]);
          D.wire(g, [[x0, ym + 7], [x0, yB]]);
          D.battery(g, x0, ym - 7, x0, ym + 7, { color: T.accent, volts: VTH, i: -rd.I });
          D.label(g, 'V_{TH}', x0 + 22, ym - 9, { size: fs, bold: true, color: T.accent });
          D.label(g, VTH.toFixed(2) + ' V', x0 + 22, ym + 9, { size: fs - 1, mono: true, color: T.muted });
          D.resistor(g, x0, yT, xA, yT, { len: 40, color: T.accent, ohms: RTH, v: rd.I * RTH, i: rd.I });
          D.label(g, 'R_{TH} ' + K.ohm4(RTH), (x0 + xA) / 2 + 10, yT + 20, { align: 'center', size: fs - 0.5, bold: true, color: T.accent });
          D.wire(g, [[x0, yB], [xA, yB]]);
        } else {
          const xI = br.x + 34;
          const xR = br.x + br.w * 0.62;
          K.currentSource(g, xI, yB, xI, yT, { r: 13, color: T.accent, amps: VTH / RTH, v: -rd.V });
          D.label(g, 'I_N', xI + 19, ym - 9, { size: fs, bold: true, color: T.accent });
          D.label(g, K.eng(VTH / RTH, 'A'), xI + 19, ym + 9, { size: fs - 1, mono: true, color: T.muted });
          D.resistor(g, xR, yT, xR, yB, { len: 36, color: T.accent, ohms: RTH, v: rd.V, i: rd.V / RTH });
          D.label(g, 'R_N', xR + 11, ym - 9, { size: fs, bold: true, color: T.accent });
          D.label(g, K.ohm4(RTH), xR + 11, ym + 9, { size: fs - 1, mono: true, color: T.muted });
          D.wire(g, [[xI, yT], [xA, yT]]);
          D.wire(g, [[xI, yB], [xA, yB]]);
          D.dot(g, xR, yT, 3.5);
          D.dot(g, xR, yB, 3.5);
        }
      }

      /** Wires from the terminals to whatever is connected, with its reading. */
      function drawExternal(r, br, rd, T, fs, which) {
        const { xa, ya, yb } = terminalsOf(br);
        const xi = Math.min(r.x + r.w - 56, xa + Math.max(70, (r.x + r.w - xa) * 0.5));
        const pathOut = [[xa, ya], [xi, ya]];
        const pathBack = [[xi, yb], [xa, yb]];
        const yMid = (ya + yb) / 2;
        // terminals
        const post = (y, name) => {
          D.dot(g, xa, y, 5, T.metal);
          g.save();
          g.strokeStyle = T.wire;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(xa, y, 5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          D.label(g, name, xa + 8, y - 12, { size: fs, bold: true, color: T.ink });
        };
        if (meter === 'open') {
          post(ya, 'A');
          post(yb, 'B');
          const sealed = which === 'box' && hidden;
          if (!sealed) {
            // terminals with nothing on them, for the multimeter: no current leaves either one
            D.meterPin(g, xa, ya, { i: 0 });
            D.meterPin(g, xa, yb, { i: 0 });
          }
          K.tag(g, sealed ? 'open — no meter connected' : 'open: ' + K.eng(rd.V, 'V') + ' across A–B', xa + 14, yMid, { align: 'left', size: fs - 1, color: T.muted }, T);
          return;
        }
        D.wire(g, pathOut);
        D.wire(g, pathBack);
        if (which === 'box' && hidden) {
          // the sealed box is one device to the multimeter: current leaves at A and returns at B
          D.meterPin(g, xa, ya, { i: rd.I, v: rd.V });
          D.meterPin(g, xa, yb, { i: -rd.I, v: 0 });
        }
        const flowNow = () => {
          if (meter !== 'volt' && Math.abs(rd.I) > 1e-9) D.flow(g, [[xa, ya], [xi, ya], [xi, yb], [xa, yb]], flowPh * K.speedFor(rd.I) / 60, { spacing: 24, r: 3.2 });
        };
        if (meter === 'load') {
          D.resistor(g, xi, ya, xi, yb, { len: 40, ohms: RL, v: rd.V, i: rd.I });
          D.label(g, 'R_L', xi + 12, yMid - 9, { size: fs, bold: true });
          D.label(g, K.ohm(RL), xi + 12, yMid + 9, { size: fs - 1, mono: true, color: T.muted });
          D.label(g, K.eng(rd.V, 'V'), xi - 12, yMid - 9, { align: 'right', size: fs - 0.5, bold: true, mono: true, color: T.field });
          D.label(g, K.eng(rd.I, 'A'), xi - 12, yMid + 9, { align: 'right', size: fs - 0.5, bold: true, mono: true, color: T.analog });
          flowNow();
        } else {
          const mw = Math.min(96, r.x + r.w - xi + 40);
          const mh = Math.min(50, yb - ya - 18);
          const mx = Math.min(xi - mw / 2, r.x + r.w - mw - 4);
          const my = yMid - mh / 2;
          D.wire(g, [[xi, ya], [xi, my]]);
          D.wire(g, [[xi, my + mh], [xi, yb]]);
          const txt = meter === 'volt' ? K.eng(rd.V, 'V') : K.eng(rd.I, 'A');
          flowNow(); // before the meter body, so the markers pass behind it instead of over its display
          K.dmm(g, mx, my, mw, mh, txt, { caption: meter === 'volt' ? 'VOLTMETER' : 'AMMETER (short)', size: Math.min(15, mh * 0.36) });
          // the painted meter, for the multimeter: a voltmeter draws nothing, an ammeter is a short
          D.meterFace(g, xi, yMid, meter === 'volt' ? 'V' : 'A', meter === 'volt' ? { r: mh / 2, v: rd.V, i: 0 } : { r: mh / 2, v: 0, i: rd.I });
        }
        post(ya, 'A');
        post(yb, 'B');
        if (which === 'eq' && form === 'thevenin' && meter !== 'volt' && Math.abs(rd.I) > 1e-9) {
          // current also flows through R_TH and the source inside the equivalent
          const x0 = br.x + 34;
          D.flow(g, [[x0, br.y + br.h - 20], [x0, br.y + 30], [xa, br.y + 30]], flowPh * K.speedFor(rd.I) / 60, { spacing: 24, r: 3.2 });
        }
      }

      function drawPanel(r, which, T, L) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.55) });
        const fs = L.fs;
        const b = box();
        const br = boxRect(r, L);
        const title = which === 'box' ? (boxId === 'M' ? 'Mystery box' : 'Box ' + boxId) + (hidden ? ' — sealed' : '') : 'Your ' + (form === 'thevenin' ? 'Thevenin' : 'Norton') + ' equivalent';
        D.label(g, title, r.x + 12, r.y + 15, { size: fs, bold: true, color: which === 'box' ? T.ink : T.accent });
        // box outline
        g.save();
        D.roundRect(g, br.x, br.y, br.w, br.h, 10);
        g.fillStyle = T.simBg;
        g.fill();
        g.strokeStyle = which === 'box' ? T.muted : T.accent;
        g.lineWidth = 1.5;
        g.setLineDash(which === 'box' ? [] : [6, 4]);
        g.stroke();
        g.restore();
        const rd = reading(which);
        if (which === 'box') {
          if (hidden) drawHidden(br, T, fs);
          else drawInside(b, br, T, fs);
          const leg = hidden ? 'Terminals A and B are all you can reach.' : legendOf(b);
          let sz = fs - 1.5;
          while (sz > 8.5 && K.textW(g, leg, sz) > r.w - 20) sz -= 0.5;
          D.label(g, leg, r.x + 12, r.y + r.h - 14, { size: sz, color: T.muted });
        } else {
          drawEquivalent(br, T, fs);
          const leg = form === 'thevenin' ? 'Your values: V_{TH} and R_{TH} from the sliders' : 'I_N = V_{TH} / R_{TH},  R_N = R_{TH}';
          D.label(g, leg, r.x + 12, r.y + r.h - 14, { size: fs - 1.5, color: T.muted });
        }
        drawExternal(r, br, rd, T, fs, which);
      }

      function niceCeil(x) {
        if (!(x > 0)) return 1;
        const e = Math.pow(10, Math.floor(Math.log10(x)));
        for (const m of [1, 1.2, 1.6, 2, 2.4, 3, 4, 6, 8, 10]) if (m * e >= x * 0.999) return m * e;
        return 10 * e;
      }
      function drawPlot(r, T, L) {
        K.panel(g, r, T, { fill: K.alpha(T.panel, 0.55) });
        const fs = L.fs;
        D.label(g, 'Terminal V–I plot', r.x + 12, r.y + 15, { size: fs, bold: true });
        const Imax = niceCeil(Math.max(term.Isc, VTH / RTH, ...pts.map((p) => p[0])) * 1.08);
        const Vmax = niceCeil(Math.max(term.Voc, VTH, ...pts.map((p) => p[1])) * 1.08);
        const pr = { x: r.x + 50, y: r.y + 40, w: r.w - 66, h: r.h - (L.narrow ? 112 : 128) };
        const map = D.axes(g, pr, {
          x: [0, Imax * 1000], y: [0, Vmax], ticksX: 4, ticksY: 4,
          fmtX: (v) => U.sig(v, 3), fmtY: (v) => U.sig(v, 3) + ' ', // the space keeps the labels clear of points on the V axis (I = 0)
          xLabel: 'I (mA)', yLabel: 'V_{AB} (V)',
        });
        // the learner's equivalent: V = V_TH − I·R_TH
        const Iend = Math.min(VTH / RTH, Imax);
        D.plot(g, map, [[0, VTH], [Iend * 1000, VTH - Iend * RTH]], { color: T.accent, dash: [6, 4], width: 2 });
        // best line through the box's points
        if (pts.length >= 2) {
          const n = pts.length;
          const mx = pts.reduce((a, p) => a + p[0], 0) / n;
          const my = pts.reduce((a, p) => a + p[1], 0) / n;
          const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
          if (sxx > 1e-18) {
            const k = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx;
            const v0 = my - k * mx;
            const i0 = k < 0 ? Math.min(-v0 / k, Imax) : Imax;
            D.plot(g, map, [[0, v0], [i0 * 1000, v0 + k * i0]], { color: K.alpha(T.analog, 0.55), width: 1.5 });
          }
        }
        pts.forEach((p) => D.dot(g, map.X(p[0] * 1000), map.Y(p[1]), 4.5, T.analog));
        const cur = reading('box');
        if (meter !== 'open') {
          g.save();
          g.strokeStyle = T.ink;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(map.X(cur.I * 1000), map.Y(cur.V), 7, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        // legend and verdict
        const s = state();
        let y = pr.y + pr.h + 34;
        D.dot(g, r.x + 18, y, 4.5, T.analog);
        D.label(g, 'box readings', r.x + 28, y, { size: fs - 1.5, color: T.muted });
        g.save();
        g.strokeStyle = T.accent;
        g.lineWidth = 2;
        g.setLineDash([6, 4]);
        g.beginPath();
        g.moveTo(r.x + (L.narrow ? 140 : 12), y + (L.narrow ? 0 : 17));
        g.lineTo(r.x + (L.narrow ? 160 : 32), y + (L.narrow ? 0 : 17));
        g.stroke();
        g.restore();
        D.label(g, 'your equivalent', r.x + (L.narrow ? 166 : 38), y + (L.narrow ? 0 : 17), { size: fs - 1.5, color: T.muted });
        y += L.narrow ? 22 : 40;
        let verdict;
        let col;
        if (s.match) { verdict = '✓ Equivalent for every load'; col = T.good; }
        else if (meter === 'open') { verdict = 'Connect something to compare'; col = T.muted; }
        else if (s.same) { verdict = '✓ Same reading for this load only'; col = T.warn; }
        else { verdict = '✗ Readings differ'; col = T.bad; }
        D.label(g, verdict, r.x + 12, y, { size: fs, bold: true, color: col });
      }

      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawPanel(L.a, 'box', T, L);
        drawPanel(L.b, 'eq', T, L);
        drawPlot(L.p, T, L);
        flowPh += dt * 60;
      });
      ctx.playbar(loop, { reset: () => { flowPh = 0; } });
      ctx.onSettings(() => { lastNote = ''; update(); });
      update();

      return {
        state,
        set(p) {
          if (p.box != null) { boxId = String(p.box); selBox.input.value = boxId; pts = []; }
          if (p.seed != null) { newMystery(p.seed); boxId = 'M'; selBox.input.value = 'M'; pts = []; }
          if (p.hidden != null) { hidden = !!p.hidden; tgHide.input.checked = !hidden; }
          if (p.meter) { meter = p.meter; segM.set(meter); }
          if (p.RL != null) RL = slRL.setValue(p.RL);
          if (p.VTH != null) { VTH = K.clamp(Number(p.VTH), 0, 20); slV.set(VTH); }
          if (p.RTH != null) { RTH = K.clamp(Number(p.RTH), 10, 10000); slR.set(RTH); }
          if (p.form) { form = p.form === 'norton' ? 'norton' : 'thevenin'; segF.set(form); }
          update();
        },
        destroy() {},
      };
    },
  });
})();
