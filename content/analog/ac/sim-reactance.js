/* AC & Reactive Circuits — sim: reactance-explorer
 * X_C and X_L against frequency, the operating point, the current, charges sloshing in the circuit
 * and a small scope showing i leading (C) or lagging (L) v by 90°.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.acKit;
  const TAU = Math.PI * 2;

  EL.sim('reactance-explorer', {
    title: 'Reactance explorer: how XC and XL change with frequency',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'ac-circuits',
    description: 'Sweep the frequency and watch a capacitor’s reactance fall while an inductor’s rises; see the current change and the 90° lead or lag on a scope.',
    howto:
      '* Drag **Frequency**: the dot moves along the reactance curve and the ammeter shows the new current $I = V/X$.\n' +
      '* Switch **Graph** to *Current* to see $I$ grow in proportion to $f$ for a capacitor and shrink for an inductor.\n' +
      '* With **Compare** on, the other component’s curve is drawn dashed; where the two cross, $X_L = X_C$ — the resonant frequency you will meet later.\n' +
      '* The scope shows one voltage (yellow) and the current (cyan): for C the current peaks a quarter-cycle *before* the voltage, for L a quarter-cycle *after*.',
    defaults: { comp: 'C', f: 1000, C: 1e-6, L: 0.01, V: 5, range: 5000, graph: 'X' },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 1.9, minHeight: 470, maxHeight: 520 });
      const g = c.g;
      const CS = K.eseries(10e-9, 10e-6, 'E6');
      const LS = K.eseries(1e-3, 1, 'E6');
      const RANGES = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
      let comp = params.comp === 'L' ? 'L' : 'C';
      let f = Number(params.f);
      let C = Number(params.C);
      let L = Number(params.L);
      let V = Number(params.V);
      let range = Number(params.range) || 5000;
      let gmode = params.graph === 'I' ? 'I' : 'X';
      let compare = true;
      let th = 0; // visual phase, radians
      let lastNote = '';

      const Xc = (ff) => 1 / (TAU * ff * C);
      const XL = (ff) => TAU * ff * L;
      const X = () => (comp === 'C' ? Xc(f) : XL(f));
      const I = () => V / X();
      const colOf = (k) => (k === 'C' ? ctx.theme().accent : ctx.theme().field);

      function yMax() {
        if (gmode === 'X') return K.niceCeil(comp === 'C' ? Xc(range / 8) : XL(range) * 1.04);
        return K.niceCeil(comp === 'C' ? (V / Xc(range)) * 1.04 : V / XL(range / 8));
      }

      function layout() {
        const W = c.W;
        const H = c.H;
        if (W >= 680) {
          const gw = W * 0.56;
          return {
            gr: { x: 6, y: 6, w: gw - 10, h: H - 12 },
            sch: { x: gw + 2, y: 6, w: W - gw - 8, h: H * 0.46 - 6 },
            sc: { x: gw + 2, y: H * 0.46 + 4, w: W - gw - 8, h: H * 0.54 - 10 },
          };
        }
        const gh = H * 0.5;
        const sw = W * 0.46;
        return {
          gr: { x: 6, y: 4, w: W - 12, h: gh - 6 },
          sch: { x: 6, y: gh + 2, w: sw - 8, h: H - gh - 6 },
          sc: { x: sw + 2, y: gh + 2, w: W - sw - 8, h: H - gh - 6 },
        };
      }

      function drawGraph(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: gmode === 'X' ? 'REACTANCE  vs  FREQUENCY' : 'CURRENT  vs  FREQUENCY' });
        const pa = { x: r.x + 52, y: r.y + 40, w: r.w - 52 - 18, h: r.h - 40 - 40 };
        const ym = yMax();
        const yU = gmode === 'X' ? 'Ω' : 'A';
        const map = D.axes(g, pa, {
          x: [0, range], y: [0, ym], ticksX: 5, ticksY: 5,
          fmtX: (v) => (v === 0 ? '0' : ctx.fmt(v, 'Hz')),
          fmtY: (v) => (v === 0 ? '0' : ctx.fmt(v, yU)),
          xLabel: 'frequency f', yLabel: gmode === 'X' ? 'reactance X' : 'current I (rms)',
        });
        const val = (k, ff) => {
          const x = k === 'C' ? Xc(ff) : XL(ff);
          return gmode === 'X' ? x : V / x;
        };
        g.save();
        g.beginPath();
        g.rect(pa.x, pa.y - 2, pa.w + 2, pa.h + 3);
        g.clip();
        const curve = (k, bold) => {
          const pts = [];
          const n = 240;
          for (let i = 1; i <= n; i++) {
            const ff = (range * i) / n;
            pts.push([ff, Math.min(ym * 1.6, val(k, ff))]);
          }
          if ((k === 'C' && gmode === 'I') || (k === 'L' && gmode === 'X')) pts.unshift([0, 0]);
          D.plot(g, map, pts, { color: bold ? colOf(k) : K.alpha(colOf(k), 0.6), width: bold ? 3 : 1.8, dash: bold ? null : [6, 5] });
        };
        const other = comp === 'C' ? 'L' : 'C';
        if (compare) curve(other, false);
        curve(comp, true);
        g.restore();
        // boxes of the labels placed so far (estimated from the text length), so a later one can keep clear
        const boxes = [];
        const boxOf = (text, x, y, size, align) => {
          const w = text.replace(/_/g, '').length * size * 0.56 + 6;
          const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
          return { x0, x1: x0 + w, y0: y - size * 0.8, y1: y + size * 0.8 };
        };
        const hits = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
        // operating point: where it is and where its label will go (drawn last, on top)
        const yv = val(comp, f);
        const px = map.X(f);
        const clipped = yv > ym;
        const py = map.Y(Math.min(ym, yv));
        const txt = (gmode === 'X' ? (comp === 'C' ? 'X_C' : 'X_L') + ' = ' + ctx.fmt(X(), 'Ω') : 'I = ' + ctx.fmt(I(), 'A')) + '  at ' + ctx.fmt(f, 'Hz');
        const right = px > pa.x + pa.w * 0.6;
        const txtX = right ? px - 12 : px + 12;
        const txtY = Math.max(pa.y + 8, py - 16);
        boxes.push(boxOf(txt, txtX, txtY, 12, right ? 'right' : 'left'));
        boxes.push({ x0: px - 13, x1: px + 13, y0: py - 13, y1: py + 13 }); // the marker itself
        // crossover X_L = X_C
        const f0 = 1 / (TAU * Math.sqrt(L * C));
        if (compare && f0 < range * 0.98 && f0 > range * 0.02) {
          const y0 = val('C', f0);
          if (y0 < ym) {
            const qx = map.X(f0);
            const qy = map.Y(y0);
            g.save();
            g.fillStyle = T.warn;
            g.beginPath();
            g.moveTo(qx, qy - 6);
            g.lineTo(qx + 6, qy);
            g.lineTo(qx, qy + 6);
            g.lineTo(qx - 6, qy);
            g.closePath();
            g.fill();
            g.restore();
            // below right of the mark unless another label is there: then try the other corners
            const ct = 'X_L = X_C at ' + ctx.fmt(f0, 'Hz');
            const spots = [[9, 13, 'left'], [9, -13, 'left'], [-9, 13, 'right'], [-9, -13, 'right'], [9, 28, 'left'], [-9, 28, 'right'], [9, -28, 'left'], [-9, -28, 'right']];
            const fits = ([dx, dy, al]) => {
              const b = boxOf(ct, qx + dx, qy + dy, 10.5, al);
              return !hits(b) && b.x0 >= pa.x && b.x1 <= pa.x + pa.w + 14 && b.y0 >= pa.y && b.y1 <= pa.y + pa.h;
            };
            const [dx, dy, al] = spots.find(fits) || spots[0];
            K.tag(g, ct, qx + dx, qy + dy, { align: al, size: 10.5, color: T.warn, bold: true });
            boxes.push(boxOf(ct, qx + dx, qy + dy, 10.5, al));
          }
        }
        // curve names: each at a set place along its curve, moved along the curve when a label is in the way
        const nameAt = (k, bold) => {
          const falling = (k === 'C') === (gmode === 'X'); // X_C and the current through L fall with frequency
          const name = gmode === 'X' ? (k === 'C' ? 'X_C = 1/(2πfC)' : 'X_L = 2πfL') : k === 'C' ? 'I through C' : 'I through L';
          const spot = (fr) => [map.X(range * fr), map.Y(Math.min(ym * 0.93, val(k, range * fr))) - 12];
          const places = falling ? [0.16, 0.27, 0.4, 0.09, 0.55, 0.7] : [0.82, 0.64, 0.46, 0.93, 0.3, 0.18];
          const fr = places.find((p) => !hits(boxOf(name, spot(p)[0], spot(p)[1], 11, 'center'))) || places[0];
          const [nx, ny] = spot(fr);
          K.tag(g, name, nx, ny, { align: 'center', size: 11, bold, color: bold ? colOf(k) : K.alpha(colOf(k), 0.85) });
          boxes.push(boxOf(name, nx, ny, 11, 'center'));
        };
        // the marker's two guide lines also count as taken, so that a name is not struck through
        boxes.push({ x0: pa.x, x1: px, y0: py - 2, y1: py + 2 }, { x0: px - 2, x1: px + 2, y0: py, y1: pa.y + pa.h });
        if (compare) nameAt(other, false);
        nameAt(comp, true);
        // the operating point itself
        K.dashed(g, px, py, px, pa.y + pa.h, K.alpha(colOf(comp), 0.7), [3, 3]);
        K.dashed(g, pa.x, py, px, py, K.alpha(colOf(comp), 0.7), [3, 3]);
        const pulse = 6 + 1.5 * Math.sin(th * 2);
        g.save();
        g.fillStyle = K.alpha(colOf(comp), 0.25);
        g.beginPath();
        g.arc(px, py, pulse + 5, 0, TAU);
        g.fill();
        g.restore();
        D.dot(g, px, py, 6, colOf(comp));
        if (clipped) D.arrow(g, px, py + 4, px, py - 14, { color: colOf(comp), width: 2, head: 7 });
        K.tag(g, txt, txtX, txtY, { align: right ? 'right' : 'left', size: 12, bold: true, color: T.ink });
      }

      function drawCircuit(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'CIRCUIT' });
        const xs = s.x + Math.max(30, s.w * 0.17);
        const xc = s.x + s.w * (s.w < 240 ? 0.68 : 0.74);
        const yT = s.y + Math.max(46, s.h * 0.3);
        const yB = s.y + s.h - Math.max(22, s.h * 0.14);
        const mid = (yT + yB) / 2;
        const xm = (xs + xc) / 2;
        const wcol = T.wire;
        // rms potentials for the multimeter (0 V: the bottom wire)
        D.wire(g, [[xs, mid - 17], [xs, yT], [xm - 15, yT]], { color: wcol, vac: V });
        D.wire(g, [[xm + 15, yT], [xc, yT]], { color: wcol, vac: V });
        D.wire(g, [[xc, yB], [xs, yB], [xs, mid + 17]], { color: wcol, v: 0, vac: 0 });
        const lenL = Math.min(56, (yB - yT) * 0.62);
        // charges slosh back and forth: displacement follows the integral of the current, so their speed is ∝ i
        const Iref = V / Math.max(1e-9, comp === 'C' ? Xc(range / 2) : XL(range / 20));
        const amp = 10 * Math.max(0.12, Math.min(2.2, I() / Iref));
        const phiI = comp === 'C' ? Math.PI / 2 : -Math.PI / 2;
        const disp = -amp * Math.cos(th + phiI);
        const endT = comp === 'C' ? mid - 5 : mid - lenL / 2;
        const endB = comp === 'C' ? mid + 5 : mid + lenL / 2;
        const pTop = [[xs, mid - 17], [xs, yT], [xc, yT], [xc, endT]];
        const pBot = [[xc, endB], [xc, yB], [xs, yB], [xs, mid + 17]];
        // dir = direction of the current right now, so conventional chevrons point the right way
        const sgn = Math.sin(th + phiI) >= 0 ? 1 : -1;
        D.flow(g, pTop, (disp + 1000) * sgn, { spacing: 18, r: 3, dir: sgn });
        D.flow(g, pBot, (disp + 1000) * sgn, { spacing: 18, r: 3, dir: sgn });
        const Irms = I();
        D.acSource(g, xs, mid - 17, xs, mid + 17, { vac: V, iac: Irms });
        D.meterSymbol(g, xm, yT, 'A', { r: 14, iac: Irms });
        const q = Math.sin(th); // capacitor charge follows the voltage
        if (comp === 'C') D.capacitor(g, xc, yT, xc, yB, { charge: q, plate: 13, vac: V, iac: Irms });
        else D.inductor(g, xc, yT, xc, yB, { len: lenL, turns: 4, vac: V, iac: Irms });
        D.label(g, comp, xc + 18, mid - 8, { size: 13, bold: true, color: colOf(comp) });
        D.label(g, comp === 'C' ? ctx.fmt(C, 'F') : ctx.fmt(L, 'H'), xc + 18, mid + 8, { size: 11, mono: true, color: T.muted });
        D.label(g, V + ' V rms', xs + 22, mid - 7, { size: 10.5, mono: true, color: T.muted });
        D.label(g, ctx.fmt(f, 'Hz'), xs + 22, mid + 8, { size: 10.5, mono: true, color: T.ink, bold: true });
        K.tag(g, ctx.fmt(I(), 'A'), xm, yT + 26, { align: 'center', size: 12, mono: true, bold: true, color: T.accent });
      }

      function drawScope(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'SCOPE' });
        const r = { x: s.x + 8, y: s.y + 24, w: s.w - 16, h: s.h - 24 - 26 };
        const Vpk = V * Math.SQRT2;
        const Ipk = I() * Math.SQRT2;
        const v1 = K.niceCeil(Vpk / 2.6);
        const v2 = K.niceCeil(Ipk / 2.6);
        const phiI = comp === 'C' ? Math.PI / 2 : -Math.PI / 2;
        D.scope(g, r, {
          divX: 8, divY: 6, tSpan: 2, t0: 0,
          traces: [
            { fn: (t) => Vpk * Math.sin(TAU * t), color: T.trace1, vPerDiv: v1, label: 'v' },
            { fn: (t) => Ipk * Math.sin(TAU * t + phiI), color: T.trace2, vPerDiv: v2, label: 'i' },
          ],
        });
        const Xs = (t) => r.x + (t / 2) * r.w;
        const divH = r.h / 6;
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 8);
        g.clip();
        // peaks: v at t = 1.25; i at 1.0 (C, leads) or 1.5 (L, lags)
        const tv = 1.25;
        const ti = comp === 'C' ? 1.0 : 1.5;
        K.dashed(g, Xs(tv), r.y + 4, Xs(tv), r.y + r.h, K.alpha(T.trace1, 0.6), [3, 3], 1);
        K.dashed(g, Xs(ti), r.y + 4, Xs(ti), r.y + r.h, K.alpha(T.trace2, 0.6), [3, 3], 1);
        const ay = r.y + r.h - 12;
        K.dim(g, Xs(Math.min(tv, ti)) + 1, ay, Xs(Math.max(tv, ti)) - 1, ay, T.scopeText, 5);
        D.label(g, '90°', (Xs(tv) + Xs(ti)) / 2, ay - 9, { align: 'center', size: 10, bold: true, mono: true, color: T.scopeText });
        // moving "now" dots
        const tn = ((th / TAU) % 2 + 2) % 2;
        const yv = r.y + r.h / 2 - ((Vpk * Math.sin(TAU * tn)) / v1) * divH;
        const yi = r.y + r.h / 2 - ((Ipk * Math.sin(TAU * tn + phiI)) / v2) * divH;
        D.dot(g, Xs(tn), yv, 4, T.trace1);
        D.dot(g, Xs(tn), yi, 4, T.trace2);
        g.restore();
        const lead = comp === 'C' ? 'i leads v by 90°' : 'i lags v by 90°';
        D.label(g, lead, s.x + s.w - 10, s.y + 13, { align: 'right', size: 11.5, bold: true, color: comp === 'C' ? T.accent : T.field });
        D.label(g, 'v: ' + ctx.fmt(v1, 'V') + '/div   i: ' + ctx.fmt(v2, 'A') + '/div', r.x, r.y + r.h + 14, { size: 10, mono: true, color: T.muted });
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawGraph(T, Lo.gr);
        drawCircuit(T, Lo.sch);
        drawScope(T, Lo.sc);
        const x = X();
        let note;
        if (comp === 'C') {
          note = 'A capacitor’s reactance $X_C = 1/(2\\pi {f}{C})$ = **' + ctx.fmt(x, 'Ω') + '** at ' + ctx.fmt(f, 'Hz') + '. ' +
            (f < range * 0.15 ? 'At low frequency the capacitor has plenty of time to charge, so it pushes back hard and only a small current flows. ' : 'At higher frequency the charge is reversed more often, so more charge moves each second — a bigger current. ') +
            'Double $f$ and $X_C$ halves; the current doubles. The current peaks a quarter-cycle **before** the voltage.';
        } else {
          note = 'An inductor’s reactance $X_L = 2\\pi {f}{L}$ = **' + ctx.fmt(x, 'Ω') + '** at ' + ctx.fmt(f, 'Hz') + '. ' +
            (f < range * 0.15 ? 'At low frequency the current changes slowly, so the back-emf is small and plenty of current flows. ' : 'At higher frequency the current must change faster, so the self-induced back-emf grows and chokes the current. ') +
            'Double $f$ and $X_L$ doubles; the current halves. The current peaks a quarter-cycle **after** the voltage.';
        }
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
        roF.set(ctx.fmt(f, 'Hz'));
        roX.set(ctx.fmt(x, 'Ω'));
        roI.set(ctx.fmt(I(), 'A'));
        roP.set(comp === 'C' ? '+90° (leads)' : '−90° (lags)');
        roXL.set(ctx.fmt(Xc(f), 'Ω') + ' / ' + ctx.fmt(XL(f), 'Ω'));
      }

      const loop = ctx.loop((dt) => {
        th += dt * (TAU / 2.5);
        if (th > TAU * 1000) th -= TAU * 1000;
        draw();
        ctx.emit(state());
      });
      ctx.playbar(loop, { reset: () => { th = 0; } });

      const segC = ctx.segmented({ label: 'Component', options: [['C', 'Capacitor'], ['L', 'Inductor']], value: comp, onChange: (x) => { comp = x; loop.redraw(); } });
      const sF = ctx.slider({ label: 'Frequency f', min: range / 100, max: range, step: range / 500, value: f, unit: 'Hz', onInput: (x) => { f = x; loop.redraw(); } });
      const selR = ctx.select({ label: 'f axis up to', options: RANGES.map((x) => [String(x), ctx.fmt(x, 'Hz')]), value: String(range), onChange: (x) => setRange(Number(x)) });
      const sC = ctx.slider({ label: 'Capacitance C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => ctx.fmt(CS[k], 'F'), onInput: (k) => { C = CS[k]; loop.redraw(); } });
      const sL = ctx.slider({ label: 'Inductance L', min: 0, max: LS.length - 1, step: 1, value: K.nearestIndex(LS, L), fmt: (k) => ctx.fmt(LS[k], 'H'), onInput: (k) => { L = LS[k]; loop.redraw(); } });
      const sV = ctx.slider({ label: 'Source voltage (rms)', min: 1, max: 10, step: 0.5, value: V, unit: 'V', onInput: (x) => { V = x; loop.redraw(); } });
      const segG = ctx.segmented({ label: 'Graph', options: [['X', 'Reactance'], ['I', 'Current']], value: gmode, onChange: (x) => { gmode = x; loop.redraw(); } });
      ctx.toggle({ label: 'Compare C and L', value: compare, onChange: (x) => { compare = x; loop.redraw(); } });

      const roF = ctx.readout('Frequency');
      const roX = ctx.readout('Reactance X', { color: 'var(--c-accent)' });
      const roI = ctx.readout('Current I (rms)', { color: 'var(--c-accent)' });
      const roP = ctx.readout('Phase of i vs v');
      const roXL = ctx.readout('$X_C$ / $X_L$ at this $f$');

      function setRange(x) {
        range = x;
        sF.input.min = range / 100;
        sF.input.max = range;
        sF.input.step = range / 500;
        f = Math.max(range / 100, Math.min(range, f));
        sF.set(f);
        selR.input.value = String(range);
        loop.redraw();
      }
      setRange(range);

      function state() {
        return { comp, f, C, L, V, X: X(), Xc: Xc(f), XL: XL(f), I: I(), Ipk: I() * Math.SQRT2, phase: comp === 'C' ? 90 : -90, range, graph: gmode };
      }
      return {
        state,
        set(p) {
          if (p.comp) { comp = p.comp === 'L' ? 'L' : 'C'; segC.set(comp); }
          if (p.range != null) setRange(Number(p.range));
          if (p.C != null) { C = Number(p.C); sC.set(K.nearestIndex(CS, C)); }
          if (p.L != null) { L = Number(p.L); sL.set(K.nearestIndex(LS, L)); }
          if (p.V != null) { V = Number(p.V); sV.set(V); }
          if (p.graph) { gmode = p.graph === 'I' ? 'I' : 'X'; segG.set(gmode); }
          if (p.f != null) {
            f = Number(p.f);
            if (f > range) setRange(RANGES.find((x) => x >= f) || 100000);
            sF.set(f);
          }
          loop.redraw();
        },
      };
    },
  });
})();
