/* Transistor amplifiers — sim: amp-classes (animation)
 * One idealized transistor, four bias points. The input sine is drawn under the transfer curve,
 * the collector current beside it; a dial shows the conduction angle and bars compare the
 * best-case efficiency of classes A, AB, B and C.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.ampKit;
  const AK = EL.acKit;

  const PRESETS = { A: 1.1, AB: 0.25, B: 0, C: -0.5 };
  const TAU = Math.PI * 2;

  /** Conduction angle (radians) for a bias b in units of the drive amplitude. */
  function angle(b) {
    if (b >= 1) return TAU;
    if (b <= -1) return 0;
    return Math.PI + 2 * Math.asin(b);
  }
  /** Best-case efficiency for conduction angle th (ideal tuned/inductive load, full voltage swing). */
  function effMax(th) {
    if (th < 1e-3) return 1;
    const den = 4 * (Math.sin(th / 2) - (th / 2) * Math.cos(th / 2));
    return den > 1e-9 ? (th - Math.sin(th)) / den : 1;
  }
  function classOf(b) {
    if (b >= 1) return 'A';
    if (Math.abs(b) < 0.015) return 'B';
    return b > 0 ? 'AB' : 'C';
  }

  EL.sim('amp-classes', {
    title: 'Amplifier classes: conduction angle and efficiency',
    kind: 'animation',
    category: 'analog',
    subcategory: 'amplifiers',
    description: 'The same transistor biased four ways. See for how much of each cycle it conducts — 360° in class A, a little over 180° in AB, 180° in B and less in C — and how the best possible efficiency rises as the conduction angle shrinks.',
    howto:
      '* The transistor is idealized: no collector current until the drive passes the threshold, then current in proportion. The **bias** sets where the input sine sits relative to that threshold (in units of the input peak).\n' +
      '* Shaded parts of the input show when the transistor conducts; the dial shows the **conduction angle**.\n' +
      '* The bars give the **best-case efficiency** of each class, reached only at full output. Class A with a resistor as collector load manages 25 %; with a transformer or choke, 50 %.\n' +
      '* In class C the current comes in short pulses; a tuned LC circuit in the collector turns them back into a sine (dashed).',
    defaults: { cls: 'A' },
    create(root, params, ctx) {
      let bias = PRESETS[params.cls] != null ? PRESETS[params.cls] : params.bias != null ? A.clamp(Number(params.bias), -0.9, 1.3) : PRESETS.A;
      let ph = 0;
      let lastNote = '';
      const wide = (w) => w >= 760;
      const c = ctx.canvas({ height: (w) => (wide(w) ? A.clamp(w * 0.34, 420, 470) : 640) });
      const g = c.g;

      function state() {
        const th = angle(bias);
        const sinNow = Math.sin(ph);
        return { cls: classOf(bias), bias, theta: (th * 180) / Math.PI, effMax: effMax(th) * 100, effResistiveA: 25, conducting: bias + sinNow > 0 };
      }
      function emit() {
        ctx.emit(state());
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        const W = c.W, H = c.H;
        if (wide(W)) {
          const lw = Math.round(W * 0.58);
          const L = { x: 6, y: 6, w: lw - 6, h: H - 12 };
          const R = { x: lw + 8, y: 6, w: W - lw - 14, h: H - 12 };
          const icw = Math.max(130, L.w * 0.3);
          const P = { x: L.x + 46, y: L.y + 40, w: L.w - 46 - icw - 24, h: (L.h - 40) * 0.5 };
          const V = { x: P.x, y: P.y + P.h + 30, w: P.w, h: L.y + L.h - (P.y + P.h + 30) - 8 };
          const I = { x: P.x + P.w + 16, y: P.y, w: icw, h: P.h };
          const dial = { x: R.x, y: R.y, w: R.w, h: Math.round(R.h * 0.42) };
          const bars = { x: R.x, y: dial.y + dial.h + 8, w: R.w, h: R.h - dial.h - 8 };
          return { L, P, V, I, dial, bars };
        }
        const L = { x: 4, y: 4, w: W - 8, h: 352 };
        const icw = Math.max(96, L.w * 0.3);
        const P = { x: L.x + 40, y: L.y + 40, w: L.w - 40 - icw - 18, h: 170 };
        const V = { x: P.x, y: P.y + P.h + 28, w: P.w, h: L.y + L.h - (P.y + P.h + 28) - 8 };
        const I = { x: P.x + P.w + 10, y: P.y, w: icw, h: P.h };
        const dw = Math.round((W - 8) * 0.4);
        const dial = { x: 4, y: L.y + L.h + 6, w: dw, h: c.H - (L.y + L.h + 6) - 4 };
        const bars = { x: dial.x + dw + 6, y: dial.y, w: W - 8 - dw - 6, h: dial.h };
        return { L, P, V, I, dial, bars };
      }

      function sub(T, r) {
        g.save();
        D.roundRect(g, r.x, r.y, r.w, r.h, 7);
        g.fillStyle = A.alpha(T.panel, T.dark ? 0.6 : 0.85);
        g.fill();
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.stroke();
        g.restore();
      }

      /* ------------------------------------------------------------ graph */
      function drawGraph(T, L) {
        const cls = classOf(bias);
        AK.panel(g, L.L.x, L.L.y, L.L.w, L.L.h, { title: 'TRANSFER CURVE · CLASS ' + cls });
        const P = L.P;
        const xr = [-2.2, 2.6], yr = [0, 2.6];
        const map = D.axes(g, P, { x: xr, y: yr, ticksX: 4, ticksY: 2, tickLabels: false });
        const X = map.X, Y = map.Y;
        const ic = (v) => Math.max(0, v);
        D.label(g, 'i_C', P.x - 8, P.y + 4, { size: 11, bold: true, color: T.muted, align: 'right' });
        D.label(g, P.w > 260 ? 'drive v_{BE} − V_{on}' : 'drive →', P.x + P.w, P.y + P.h + 14, { size: 10, align: 'right', color: T.muted });
        D.label(g, 'threshold', X(0) - 4, P.y + 10, { size: 9.5, align: 'right', color: T.muted });
        // the transfer line
        A.poly(g, [[X(xr[0]), Y(0)], [X(0), Y(0)], [X(xr[1]), Y(xr[1])]], T.analog, 2.6);
        // swept range and bias
        A.poly(g, [[X(Math.max(bias - 1, xr[0])), Y(ic(bias - 1))], ...(bias - 1 < 0 && bias + 1 > 0 ? [[X(0), Y(0)]] : []), [X(Math.min(bias + 1, xr[1])), Y(Math.min(ic(bias + 1), yr[1]))]], A.alpha(T.accent, 0.4), 8);
        AK.dashed(g, X(bias), P.y, X(bias), L.V.y + L.V.h, A.alpha(T.warn, 0.8), [4, 4], 1.2);
        D.label(g, 'bias', X(bias) + 4, P.y + P.h - 10, { size: 10, bold: true, color: T.warn, bg: A.alpha(T.simBg, 0.8), pad: 1 });
        const vNow = bias + Math.sin(ph);
        const on = vNow > 0;
        const col = on ? T.analog : T.muted;
        D.dot(g, X(vNow), Y(Math.min(ic(vNow), yr[1])), 6, col);
        AK.dashed(g, X(vNow), Y(ic(vNow)), X(vNow), L.V.y, A.alpha(T.analog, 0.5), [3, 3], 1.1);
        AK.dashed(g, X(vNow), Y(ic(vNow)), L.I.x, Y(ic(vNow)), A.alpha(T.accent, 0.5), [3, 3], 1.1);

        // input: time downward, conducting parts highlighted
        const V = L.V;
        sub(T, V);
        g.save();
        g.beginPath();
        g.rect(V.x, V.y, V.w, V.h);
        g.clip();
        g.fillStyle = A.alpha(T.bad, T.dark ? 0.12 : 0.07);
        g.fillRect(V.x, V.y, X(0) - V.x, V.h);
        const N = 140;
        let prev = null;
        for (let s = 0; s <= N; s++) {
          const f = s / N;
          const v = bias + Math.sin(ph - f * Math.PI * 4);
          const pt = [X(v), V.y + 6 + f * (V.h - 12)];
          if (prev) A.poly(g, [prev[0], pt], prev[1] > 0 ? T.analog : A.alpha(T.muted, 0.9), prev[1] > 0 ? 2.6 : 1.6, prev[1] > 0 ? null : [3, 3]);
          prev = [pt, v];
        }
        g.restore();
        AK.dashed(g, X(0), V.y + 2, X(0), V.y + V.h - 2, T.muted, [2, 3], 1);
        D.label(g, 'input', V.x + 7, V.y + 12, { size: 10.5, bold: true, color: T.analog, bg: A.alpha(T.panel, 0.85), pad: 1 });
        D.label(g, 'off', X(0) - 5, V.y + V.h - 10, { size: 9.5, align: 'right', color: T.bad });
        D.label(g, 'time ↓', V.x + V.w - 7, V.y + 12, { size: 9.5, align: 'right', color: T.muted, bg: A.alpha(T.panel, 0.85), pad: 1 });

        // collector current: time to the right
        const I = L.I;
        sub(T, I);
        const pts = [];
        const tank = [];
        const th = angle(bias);
        // fundamental of the current pulses, for the class C tank voltage
        let a1 = 0, dc = 0;
        for (let k = 0; k < 240; k++) {
          const p = (k / 240) * TAU;
          const iv = ic(bias + Math.sin(p));
          a1 += iv * Math.sin(p);
          dc += iv;
        }
        a1 = (2 * a1) / 240;
        dc /= 240;
        for (let s = 0; s <= 110; s++) {
          const f = s / 110;
          const p = ph - (1 - f) * Math.PI * 4;
          pts.push([I.x + 5 + f * (I.w - 10), Y(Math.min(ic(bias + Math.sin(p)), yr[1]))]);
          tank.push([I.x + 5 + f * (I.w - 10), Y(Math.min(dc + a1 * Math.sin(p), yr[1]))]);
        }
        if (cls === 'C') A.poly(g, tank, A.alpha(T.good, 0.9), 1.8, [5, 4]);
        A.poly(g, pts, T.accent, 2.4);
        D.label(g, 'i_{C}', I.x + 7, I.y + 12, { size: 11, bold: true, color: T.accent });
        D.label(g, 'time →', I.x + I.w - 7, I.y + 12, { size: 9.5, align: 'right', color: T.muted });
        if (cls === 'C') D.label(g, 'tank: sine again', I.x + I.w - 7, I.y + I.h - 10, { size: 9.5, align: 'right', color: T.good, bg: A.alpha(T.panel, 0.85), pad: 1 });
        D.label(g, (I.w > 140 ? 'conducts ' : 'on ') + Math.round((th / TAU) * 100) + ' % of the time', I.x + I.w / 2, I.y + I.h + 14, { size: 10, align: 'center', color: T.ink });
      }

      /* ------------------------------------------------------------ dial */
      function drawDial(T, r) {
        AK.panel(g, r.x, r.y, r.w, r.h, { title: 'CONDUCTION ANGLE' });
        const th = angle(bias);
        const R = Math.max(26, Math.min(r.w * 0.24, (r.h - 64) / 2));
        const cx = r.x + (r.w >= 300 ? R + 26 : r.w / 2), cy = r.y + 30 + R;
        // conducting arc is centered on the positive peak (top of the dial)
        const a0 = -Math.PI / 2 - th / 2, a1 = -Math.PI / 2 + th / 2;
        g.save();
        g.lineWidth = 12;
        g.lineCap = 'butt';
        g.strokeStyle = A.alpha(T.line, T.dark ? 0.8 : 0.6);
        g.beginPath();
        g.arc(cx, cy, R, 0, TAU);
        g.stroke();
        if (th > 1e-3) {
          g.strokeStyle = T.analog;
          g.beginPath();
          g.arc(cx, cy, R, a0, a1);
          g.stroke();
        }
        g.restore();
        // phase hand: sin(ph) peaks at the top
        const pa = -Math.PI / 2 + (ph - Math.PI / 2);
        const on = bias + Math.sin(ph) > 0;
        D.arrow(g, cx, cy, cx + Math.cos(pa) * (R - 10), cy + Math.sin(pa) * (R - 10), { color: on ? T.analog : T.muted, width: 2.2, head: 8 });
        D.dot(g, cx, cy, 3.5, T.ink);
        D.label(g, Math.round((th * 180) / Math.PI) + '°', cx, cy + R + 20, { size: 14, bold: true, mono: true, align: 'center', color: T.ink });
        if (r.w >= 300) {
          const tx = cx + R + 24;
          const lines = [
            ['Class ' + classOf(bias), T.accent, 15],
            [th >= TAU - 1e-6 ? 'conducts the whole cycle' : th < 1e-3 ? 'never conducts' : 'conducts for ' + Math.round((th * 180) / Math.PI) + '° of 360°', T.ink, 11],
            ['bias = ' + (bias >= 0 ? '+' : '−') + Math.abs(bias).toFixed(2) + ' × peak drive', T.muted, 10.5],
          ];
          lines.forEach(([t, col, size], k) => D.label(g, t, tx, cy - 22 + k * 22, { size, bold: k === 0, color: col }));
        } else {
          D.label(g, 'Class ' + classOf(bias), cx, r.y + r.h - 12, { size: 13, bold: true, align: 'center', color: T.accent });
        }
      }

      /* ------------------------------------------------------------ bars */
      function drawBars(T, r) {
        AK.panel(g, r.x, r.y, r.w, r.h, { title: 'BEST-CASE EFFICIENCY' });
        const cur = classOf(bias);
        const rows = [
          ['A', 'A (resistive load)', 0.25],
          ['A', 'A (transformer / choke)', 0.5],
          ['B', 'B (push-pull)', 0.785],
          ['AB', 'AB (now)', cur === 'AB' ? effMax(angle(bias)) : effMax(angle(0.25))],
          ['C', 'C (tuned)', cur === 'C' ? effMax(angle(bias)) : effMax(angle(-0.5))],
        ];
        const narrow = r.w < 260;
        const bx = r.x + 12, bw = r.w - 24;
        let y = r.y + 44;
        const step = Math.min(44, (r.h - 54) / rows.length);
        rows.forEach(([k, lab, f]) => {
          const hi = k === cur;
          const label = narrow ? lab.replace(' (transformer / choke)', ' (transf.)').replace(' (resistive load)', ' (R load)').replace(' (push-pull)', '').replace(' (tuned)', '') : lab;
          A.bar(g, bx, y, bw, 8, f, hi ? T.accent : A.alpha(T.muted, 0.55), T, label.replace(' (now)', cur === 'AB' ? ' (now)' : ''), EL.util.sig(f * 100, 3) + ' %');
          y += step;
        });
      }

      /* ------------------------------------------------------------ narration */
      function narrate() {
        const cls = classOf(bias);
        const th = Math.round((angle(bias) * 180) / Math.PI);
        let note;
        if (cls === 'A') note = '**Class A.** Biased well above the threshold, the transistor conducts all the time ($360°$), so the output is a faithful copy of the input. The price: a large quiescent current flows even with no signal, so at best 25 % (resistive load) or 50 % (transformer) of the supply power becomes signal.';
        else if (cls === 'B') note = '**Class B.** Biased exactly at the threshold, the transistor conducts for half of each cycle ($180°$). One transistor can only amplify half the wave, so class B stages use **two** transistors in push-pull. No idle current flows: best-case efficiency 78.5 %.';
        else if (cls === 'AB') note = '**Class AB** (' + th + '°). Biased above the threshold, so each transistor conducts for more than half a cycle' + (Number(th) > 270 ? ' — with this much bias for most of it, close to class A' : '') + '. In a push-pull pair the halves overlap, which removes crossover distortion at a small cost in efficiency. Almost every audio amplifier works this way.';
        else note = '**Class C** (' + th + '°). Biased *below* the threshold, the transistor only conducts in short pulses at the input peaks — very efficient (' + Math.round(effMax(angle(bias)) * 100) + ' % at best), but useless for audio. A tuned LC tank in the collector rings at the signal frequency and restores a sine: radio transmitters use class C. (Class D, the switching amplifier, is a different idea altogether: see the lesson.)';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      /* ------------------------------------------------------------ loop */
      const roC = ctx.readout('Class', { color: 'var(--c-accent)' });
      const roT = ctx.readout('Conduction angle');
      const roE = ctx.readout('Best-case efficiency');
      const loop = ctx.loop((dt) => {
        const T = ctx.theme();
        if (dt > 0) ph += dt * TAU * 0.25;
        c.clear();
        const L = layout();
        drawGraph(T, L);
        drawDial(T, L.dial);
        drawBars(T, L.bars);
        const st = state();
        roC.set(st.cls);
        roT.set(Math.round(st.theta) + '°');
        roE.set(st.cls === 'A' ? '25 % / 50 %' : Math.round(st.effMax) + ' %');
        narrate();
      });
      ctx.playbar(loop, { reset: () => { ph = 0; } });

      const seg = ctx.segmented({ label: 'Class (preset bias)', options: [['A', 'A'], ['AB', 'AB'], ['B', 'B'], ['C', 'C']], value: classOf(bias), onChange: (v) => { bias = PRESETS[v]; sB.set(bias); emit(); loop.redraw(); } });
      const sB = ctx.slider({ label: 'Bias (× input peak)', min: -0.9, max: 1.3, step: 0.05, value: bias, fmt: (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2), onInput: (v) => { bias = Math.abs(v) < 0.001 ? 0 : v; seg.set(classOf(bias)); emit(); loop.redraw(); } });

      emit();
      return {
        state,
        set(p) {
          if (p.cls && PRESETS[p.cls] != null) { bias = PRESETS[p.cls]; }
          if (p.bias != null) { bias = A.clamp(Number(p.bias), -0.9, 1.3); }
          sB.set(bias);
          seg.set(classOf(bias));
          emit();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
