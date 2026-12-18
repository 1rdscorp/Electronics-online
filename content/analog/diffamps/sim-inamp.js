/* Instrumentation amplifiers — sim: inamp-bench (bench)
 * A 350 Ω quarter-bridge strain gauge, excited from 5 V, sits at the end of a long cable. Its ground
 * is not quite the amplifier's ground: a 60 Hz ground-loop voltage lifts both bridge outputs together
 * (common mode), on top of their 2.5 V DC level. A three-op-amp instrumentation amplifier
 * (R = 25 kΩ, gain set by R_G, unity-gain difference stage with 10 kΩ resistors of chosen matching)
 * picks out the microvolt-to-millivolt difference. The scope shows one input lead and the output.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.diffKit;
  const AMP = EL.ampKit;

  const VEX = 5, R0 = 350, GF = 2;
  const R = 25000, RD = 10000;
  const FS = 10, FH = 60, SPAN = 0.2, N = 800; // SPAN holds whole periods of both: 2 of the strain, 12 of the hum
  const VSAT = 13.5;
  const STRAINS = [0, 50, 100, 200, 300, 500, 1000, 2000]; // µε peak
  const HUMS = [0, 0.1, 0.2, 0.5, 1, 2];
  const RGS = [Infinity].concat(K.eseries(47, 100000, 'E12').reverse());
  const MATCH = [0.01, 0.001, 0.0001];

  EL.sim('inamp-bench', {
    title: 'Instrumentation amplifier on a strain-gauge bridge',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'A strain-gauge bridge gives a millivolt signal sitting on 2.5 V of DC and a volt of 60 Hz hum. Watch a three-op-amp instrumentation amplifier pull the signal out, set its gain with one resistor, and see why its CMRR improves with gain.',
    howto:
      '* The bridge output is the **difference** between its two outputs — at most a few millivolts. Both outputs also sit at about 2.5 V and carry the same **hum** from the ground loop: that is common mode.\n' +
      '* CH1 shows one input lead: all you can see is DC and hum. CH2 shows the in-amp output.\n' +
      '* Make $R_G$ smaller to raise the gain $G = 1 + 2R/R_G$ (here $R$ = 25 kΩ). Stage 1 amplifies the difference by $G$ but passes the common mode at a gain of only 1.\n' +
      '* The difference stage removes the common mode — as well as its resistors are matched. Compare 1 % with 0.01 % resistors, at low and high gain.',
    defaults: { strain: 500, hum: 1, RG: 100, match: 0.01 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w >= 760 ? K.clamp(w * 0.44, 340, 410) : 300 + K.clamp(w * 0.7, 240, 280)) });
      const g = c.g;
      const idx = (list, v) => K.nearestIndex(list.map((x) => x || 1e-9), v || 1e-9);
      let strain = STRAINS[idx(STRAINS, Number(params.strain))];
      let hum = HUMS[idx(HUMS, Number(params.hum))];
      let rgI = rgIndex(params.RG);
      let match = MATCH[K.nearestIndex(MATCH, Number(params.match) || 0.01)];
      let res = null;
      let lastNote = '';

      function rgIndex(v) {
        if (v === 'open' || v === Infinity || v == null || Number(v) <= 0 || !isFinite(Number(v))) return 0;
        const fin = RGS.slice(1);
        return 1 + K.nearestIndex(fin, Number(v));
      }

      /* ------------------------------------------------------------- model */
      function compute() {
        const RG = RGS[rgI];
        const G = 1 + (2 * R) / RG;
        const d = match; // worst case: R_d (to ground) is high by the full tolerance
        const ka = 2 * (1 + d) / (2 + d); // gain of the + path of the difference stage
        const x1 = new Float64Array(N + 1), y = new Float64Array(N + 1);
        const o1 = new Float64Array(N + 1), o2 = new Float64Array(N + 1);
        let clipped = false;
        let vdPk = 0;
        // mean (DC) and rms deviation (AC) of the node voltages and part voltages, for the multimeter
        const st = {};
        const acc = (k, x) => {
          const a = st[k] || (st[k] = { n: 0, m: 0, q: 0 });
          a.n++;
          const dd = x - a.m;
          a.m += dd / a.n;
          a.q += dd * (x - a.m);
        };
        const PAIRS = [['top', 'p'], ['p', 'bot'], ['n1', 'n2'], ['n1', 'a1'], ['n2', 'a2'], ['a1', 'jm'], ['a2', 'jp'], ['jm', 'out']];
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * SPAN;
          const eps = strain * 1e-6 * Math.sin(2 * Math.PI * FS * t);
          const Rg = R0 * (1 + GF * eps);
          const vh = hum * Math.sin(2 * Math.PI * FH * t + 0.6);
          const Vp = (VEX * Rg) / (R0 + Rg) + vh; // gauge node → A2 (+ side of the in-amp)
          const Vm = VEX / 2 + vh; // reference half of the bridge → A1
          const vd = Vp - Vm;
          vdPk = Math.max(vdPk, Math.abs(vd));
          let a1 = Vm - (R / RG) * vd, a2 = Vp + (R / RG) * vd;
          if (Math.abs(a1) > VSAT || Math.abs(a2) > VSAT) clipped = true;
          a1 = K.clamp(a1, -VSAT, VSAT);
          a2 = K.clamp(a2, -VSAT, VSAT);
          let out = a2 * ka - a1;
          if (Math.abs(out) > VSAT) clipped = true;
          out = K.clamp(out, -VSAT, VSAT);
          x1[i] = Vp;
          y[i] = out;
          o1[i] = a1;
          o2[i] = a2;
          if (i < N) {
            // the inverting inputs sit on the R – R_G – R divider between the two outputs; the difference
            // stage junctions on its 10 k dividers
            const I = isFinite(RG) ? (a2 - a1) / (2 * R + RG) : 0;
            const nv = { top: VEX + vh, bot: vh, p: Vp, m: Vm, a1, a2, n1: a1 + I * R, n2: a2 - I * R, out, jm: (a1 + out) / 2, jp: (a2 * ka) / 2, ig: (Vp - vh) / Rg };
            Object.keys(nv).forEach((k) => acc(k, nv[k]));
            PAIRS.forEach(([a, b]) => acc(a + '-' + b, nv[a] - nv[b]));
          }
        }
        const dc = {}, ac = {};
        Object.keys(st).forEach((k) => { dc[k] = st[k].m; ac[k] = Math.sqrt(Math.max(0, st[k].q / st[k].n)); });
        const Acm = ka - 1; // = d/(2+d)
        const Ad = G * (ka + 1) / 2;
        const sigOut = Ad * (VEX * GF * strain * 1e-6) / 4;
        const cmrr = Ad / Acm;
        let yMax = -Infinity, yMin = Infinity, o1Max = 0, o2Max = 0;
        for (let i = 0; i <= N; i++) {
          yMax = Math.max(yMax, y[i]);
          yMin = Math.min(yMin, y[i]);
          o1Max = Math.max(o1Max, Math.abs(o1[i]));
          o2Max = Math.max(o2Max, Math.abs(o2[i]));
        }
        res = {
          RG, G, Ad, Acm, cmrr, cmrrDb: 20 * Math.log10(cmrr), x1, y, o1, o2, clipped, vdPk, sigOut,
          humOut: hum * Acm, dcOut: (VEX / 2) * Acm, outPP: yMax - yMin, yMax, yMin, o1Max, o2Max, dc, ac,
        };
        ctx.emit(state());
      }
      function state() {
        return {
          strain, hum, RG: isFinite(res.RG) ? res.RG : 0, rgOpen: !isFinite(res.RG), G: res.G, match, VEX, Vcm: VEX / 2,
          vdPk: res.vdPk, sigOut: res.sigOut, humOut: res.humOut, dcOut: res.dcOut, Acm: res.Acm, Ad: res.Ad,
          CMRR: res.cmrr, CMRRdB: res.cmrrDb, outPP: res.outPP, outMax: res.yMax, outMin: res.yMin,
          stage1Max: Math.max(res.o1Max, res.o2Max), clipped: res.clipped,
        };
      }
      const at = (arr, t) => {
        const u = K.clamp(t / SPAN, 0, 1) * N;
        const i = Math.min(N - 1, Math.floor(u));
        return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
      };

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const sw = Math.round(W * 0.6);
          return { sch: { x: 6, y: 6, w: sw - 8, h: H - 12 }, sc: { x: sw + 4, y: 6, w: W - sw - 10, h: H - 12 }, wide: true };
        }
        const sh = 296;
        return { sch: { x: 4, y: 4, w: W - 8, h: sh - 6 }, sc: { x: 4, y: sh + 2, w: W - 8, h: H - sh - 6 }, wide: false };
      }

      /* --------------------------------------------------------- schematic */
      function drawSchematic(T, s) {
        K.panel(g, s.x, s.y, s.w, s.h, { title: 'STRAIN BRIDGE → THREE-OP-AMP IN-AMP' });
        // virtual 560 × 300 drawing, stretched to the panel; text stays full size
        const ux = (s.w - 12) / 560, uy = (s.h - 30) / 300;
        const P = (x, y) => [s.x + 6 + x * ux, s.y + 24 + y * uy];
        const X = (x) => s.x + 6 + x * ux, Y = (y) => s.y + 24 + y * uy;
        const small = ux < 0.8;
        const W = (pts, o) => D.wire(g, pts.map((p) => P(p[0], p[1])), o);
        const ow = 62 * Math.min(1, ux * 1.1), oh = 56 * Math.min(1, uy * 1.05);
        // bridge (diamond): top = +5 V, bottom = remote ground, left = gauge node, right = reference node
        const bc = small ? [60, 132] : [70, 132], br = small ? 40 : 46;
        const top = P(bc[0], bc[1] - br), bot = P(bc[0], bc[1] + br), lft = P(bc[0] - br, bc[1]), rgt = P(bc[0] + br, bc[1]);
        const arm = (a, b2, o) => D.resistor(g, a[0], a[1], b2[0], b2[1], Object.assign({ len: 26 }, o || {}));
        // multimeter values: DC = mean, AC = rms over the scope's whole periods; v from node to node
        const dc = res.dc, ac = res.ac;
        const mv = (a, b, ohms, o) => Object.assign({ ohms, v: dc[a] - (b ? dc[b] : 0), vac: ac[b ? a + '-' + b : a] || 0 }, o || {});
        arm(top, lft, mv('top', 'p', R0));
        arm(top, rgt, { ohms: R0, v: dc.top - dc.m, vac: 0 });
        arm(lft, bot, mv('p', 'bot', R0, { color: T.analog, i: dc.ig, iac: ac.ig }));
        arm(rgt, bot, { ohms: R0, v: dc.m - dc.bot, vac: 0 });
        [top, bot, lft, rgt].forEach((p) => D.dot(g, p[0], p[1], 3));
        W([[bc[0], bc[1] - br], [bc[0], bc[1] - br - 18]], { v: dc.top, vac: ac.top });
        K.tag(g, '+' + VEX + ' V', top[0], Y(bc[1] - br - 26), { align: 'center', size: 10.5, bold: true, color: T.pos });
        K.tag(g, 'gauge', X(bc[0]), Y(bc[1]) + 4, { align: 'center', size: 10, bold: true, color: T.analog });
        // remote ground → hum source → amplifier ground
        const yh = bc[1] + br + 40;
        W([[bc[0], bc[1] + br], [bc[0], yh - 12 / uy]], { v: dc.bot, vac: ac.bot });
        AMP.gen(g, X(bc[0]), Y(yh), 12, T, T.warn);
        W([[bc[0], yh + 12 / uy], [bc[0], yh + 30]]);
        // for the multimeter: the excitation supply floats on the remote ground (top = 5 V + hum), so its
        // current leaves the +5 V lead and returns at the bottom corner; the hum source carries none
        const iEx = dc.ig + VEX / (2 * R0);
        D.meterPin(g, top[0], Y(bc[1] - br - 18), { i: iEx });
        D.meterPin(g, bot[0], bot[1], { i: -iEx });
        D.meterPart(g, 'source', X(bc[0]), Y(yh) - 12, X(bc[0]), Y(yh) + 12, { type: 'ac', v: dc.bot, vac: ac.bot, i: 0 });
        D.ground(g, X(bc[0]), Y(yh + 30) + 6);
        K.tag(g, small ? 'hum' : 'ground-loop hum', X(bc[0]) + 16, Y(yh) + 4, { size: 10, bold: true, color: T.warn });
        // first stage
        const xA = 205, y1 = 62, y2 = 230;
        const A1 = D.opamp(g, X(xA), Y(y1), { w: ow, h: oh, flip: true, supplies: false });
        const A2 = D.opamp(g, X(xA), Y(y2), { w: ow, h: oh, supplies: false });
        // reference node → A1 +, gauge node → A2 + (routed under the bridge)
        D.wire(g, [rgt, [X(bc[0] + br + 26), rgt[1]], [X(bc[0] + br + 26), A1.inP[1]], A1.inP], { v: dc.m, vac: ac.m });
        D.wire(g, [lft, [X(14), lft[1]], [X(14), Y(288)], [X(160), Y(288)], [X(160), A2.inP[1]], A2.inP], { v: dc.p, vac: ac.p });
        K.badge(g, 'CH1', X(160) + 6, Y(270), T.trace1);
        // feedback resistors and R_G
        const xN = A1.inM[0] - 16, xF = A1.out[0] + 14;
        const yF1 = A1.inM[1] + 26 * uy, yF2 = A2.inM[1] - 26 * uy;
        const nd = (k) => ({ v: dc[k], vac: ac[k] });
        D.wire(g, [A1.inM, [xN, A1.inM[1]], [xN, yF1]], nd('n1'));
        D.wire(g, [A2.inM, [xN, A2.inM[1]], [xN, yF2]], nd('n2'));
        D.resistor(g, xN + 6, yF1, xF - 4, yF1, mv('n1', 'a1', R, { len: Math.min(40, (xF - xN) * 0.5) }));
        D.resistor(g, xN + 6, yF2, xF - 4, yF2, mv('n2', 'a2', R, { len: Math.min(40, (xF - xN) * 0.5) }));
        D.wire(g, [[xN, yF1], [xN + 6, yF1]], nd('n1'));
        D.wire(g, [[xN, yF2], [xN + 6, yF2]], nd('n2'));
        D.wire(g, [[xF - 4, yF1], [xF, yF1], [xF, A1.out[1]]], nd('a1'));
        D.wire(g, [[xF - 4, yF2], [xF, yF2], [xF, A2.out[1]]], nd('a2'));
        D.wire(g, [A1.out, [xF, A1.out[1]]], nd('a1'));
        D.wire(g, [A2.out, [xF, A2.out[1]]], nd('a2'));
        D.dot(g, xN, yF1, 3);
        D.dot(g, xN, yF2, 3);
        if (isFinite(res.RG)) D.resistor(g, xN, yF1, xN, yF2, mv('n1', 'n2', res.RG, { len: Math.min(34, (yF2 - yF1) * 0.5), color: T.accent }));
        K.tag(g, 'R_G', xN - 8, (yF1 + yF2) / 2 - (small ? 0 : 7), { align: 'right', size: 11, bold: true, color: T.accent });
        if (!small) K.tag(g, isFinite(res.RG) ? K.ohm(res.RG) : 'open', xN - 8, (yF1 + yF2) / 2 + 9, { align: 'right', size: 10.5, mono: true, color: T.accent });
        K.tag(g, 'R', (xN + xF) / 2, yF1 - 15, { align: 'center', size: 10.5, bold: true });
        K.tag(g, 'R', (xN + xF) / 2, yF2 + 18, { align: 'center', size: 10.5, bold: true });
        // difference stage
        const xB = 410, yB = (y1 + y2) / 2;
        const A3 = D.opamp(g, X(xB), Y(yB), { w: ow, h: oh, supplies: false });
        const xJ = X(xB) - 20, xR1 = xF + 10;
        const yTopFb = A3.inM[1] - 40 * uy;
        D.wire(g, [[xF, A1.out[1]], [xR1, A1.out[1]]], nd('a1'));
        D.resistor(g, xR1, A1.out[1], xJ - 12, A1.out[1], mv('a1', 'jm', RD, { len: Math.min(40, (xJ - xR1) * 0.5) }));
        D.wire(g, [[xJ - 12, A1.out[1]], [xJ, A1.out[1]], [xJ, A3.inM[1]], A3.inM], nd('jm'));
        D.wire(g, [[xF, A2.out[1]], [xR1, A2.out[1]]], nd('a2'));
        D.resistor(g, xR1, A2.out[1], xJ - 12, A2.out[1], mv('a2', 'jp', RD, { len: Math.min(40, (xJ - xR1) * 0.5) }));
        D.wire(g, [[xJ - 12, A2.out[1]], [xJ, A2.out[1]], [xJ, A3.inP[1]], A3.inP], nd('jp'));
        // feedback of the difference stage
        const xO = A3.out[0] + 16;
        D.dot(g, xJ, yTopFb, 3);
        D.resistor(g, xJ, yTopFb, xO, yTopFb, mv('jm', 'out', RD, { len: Math.min(40, (xO - xJ) * 0.5) }));
        D.wire(g, [[xO, yTopFb], [xO, A3.out[1]]], nd('out'));
        D.wire(g, [A3.out, [X(548), A3.out[1]]], nd('out'));
        D.dot(g, xO, A3.out[1], 3);
        // op-amp leads, for the multimeter: ideal inputs draw nothing; each output feeds the resistors on its node
        [A1, A2, A3].forEach((A) => [A.inM, A.inP].forEach((p) => D.meterPin(g, p[0], p[1], { i: 0 })));
        D.meterPin(g, A1.out[0], A1.out[1], { i: (dc.a1 - dc.n1) / R + (dc.a1 - dc.jm) / RD });
        D.meterPin(g, A2.out[0], A2.out[1], { i: (dc.a2 - dc.n2) / R + (dc.a2 - dc.jp) / RD });
        D.meterPin(g, A3.out[0], A3.out[1], { i: (dc.out - dc.jm) / RD });
        // R_d to ground from the + junction
        const yJ2 = A2.out[1];
        D.dot(g, xJ, yJ2, 3);
        D.wire(g, [[xJ, yJ2], [xJ + 22, yJ2]], nd('jp'));
        D.resistor(g, xJ + 22, yJ2, xJ + 22, Y(285), mv('jp', null, RD * (1 + match), { len: Math.min(30, (Y(285) - yJ2) * 0.6), color: T.warn }));
        D.ground(g, xJ + 22, Y(285) + 6);
        K.tag(g, '±' + K.sig(match * 100, 2) + ' %', xJ + 32, (yJ2 + Y(285)) / 2 + 4, { size: 10, bold: true, color: T.warn });
        if (!small) {
          K.tag(g, '10k', (xR1 + xJ) / 2 - 6, A1.out[1] - 15, { align: 'center', size: 10, color: T.muted });
          K.tag(g, '10k', (xR1 + xJ) / 2 - 6, A2.out[1] + 18, { align: 'center', size: 10, color: T.muted });
          K.tag(g, '10k', (xJ + xO) / 2, yTopFb - 15, { align: 'center', size: 10, color: T.muted });
        }
        K.badge(g, 'CH2', X(548), A3.out[1] - 14, T.trace2, 'right');
        K.tag(g, 'V_{out}', X(548), A3.out[1] + 15, { align: 'right', size: 10.5, bold: true });
        // what each stage does
        const cap1 = 'diff × ' + K.sig(res.G, 3) + ', CM × 1';
        const cap2 = (small ? '' : 'diff × 1, ') + 'CM × ' + K.sig(res.Acm, 2);
        K.tag(g, 'stage 1', X(xA + 30), Y(y1) - oh / 2 - 13, { align: 'center', size: 10, bold: true, color: T.muted });
        K.tag(g, cap1, X(xA + 30), Y(300) - 2, { align: 'center', size: 10, mono: true, color: T.accent });
        const yc2 = (A3.out[1] + oh / 2 + A2.out[1]) / 2;
        K.tag(g, 'stage 2', xJ + 10, yc2 - 8, { size: 10, bold: true, color: T.muted });
        K.tag(g, cap2, xJ + 10, yc2 + 7, { size: 10, mono: true, color: T.warn });
      }

      /* -------------------------------------------------------------- scope */
      function drawScope(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OSCILLOSCOPE · 20 ms/div', fill: T.dark ? '#141b2b' : '#dfe3ea' });
        const r = { x: b.x + 10, y: b.y + 24, w: b.w - 20, h: b.h - 24 - 30 };
        const v1 = K.niceCeil(Math.max(0.5, (VEX / 2 + hum) / 4.6));
        const pk2 = Math.max(Math.abs(res.yMax), Math.abs(res.yMin), 2e-5);
        const v2 = K.vdiv(pk2, 2.0);
        K.scope(g, r, {
          divX: 10, divY: 8, tSpan: SPAN, t0: 0,
          traces: [
            { fn: (t) => at(res.x1, t), color: T.trace1, vPerDiv: v1, offsetDiv: -3.4, label: 'CH1 one input lead', marker: true },
            { fn: (t) => at(res.y, t), color: T.trace2, vPerDiv: v2, offsetDiv: 0.9, label: 'CH2 V_{out}', marker: true },
          ],
        });
        const bw = b.w < 330 ? 140 : 150;
        K.measBox(g, r, [
          ['signal', K.fmt(res.sigOut, 'V') + ' pk', T.trace2],
          ['hum', K.fmt(res.humOut, 'V') + ' pk', T.warn],
          ['DC err', K.fmt(res.dcOut, 'V'), T.muted],
        ], bw);
        if (res.clipped) D.label(g, 'CLIPPING', r.x + r.w / 2, r.y + r.h - 14, { align: 'center', size: 11, bold: true, color: '#fff', bg: T.bad, pad: 4 });
        const yb = r.y + r.h + 15;
        let x = r.x;
        x += K.badge(g, 'CH1 ' + K.fmt(v1, 'V') + '/div', x, yb, T.trace1) + 10;
        K.badge(g, 'CH2 ' + K.fmt(v2, 'V') + '/div', x, yb, T.trace2);
      }

      function narrate() {
        let note;
        const db = Math.round(res.cmrrDb) + ' dB';
        if (res.clipped) note = '**Clipping.** At a gain of ' + K.sig(res.G, 3) + ' the output tries to swing past the supply. Use a larger $R_G$ (less gain) or expect less strain.';
        else if (!isFinite(res.RG)) note = '**$R_G$ open: gain 1.** The in-amp is just a difference amplifier now: the output carries the bare ' + K.fmt(res.vdPk, 'V') + ' bridge signal plus ' + K.fmt(res.humOut, 'V') + ' of hum (CMRR only ' + db + '). Add gain with $R_G$ — the signal grows, the hum does not.';
        else if (strain === 0) note = '**No strain.** With the bridge balanced, everything on CH2 is error: hum and a DC offset that leaked through the difference stage. CMRR ' + db + '.';
        else if (res.humOut > 0.05 * res.sigOut && hum > 0) note = '**Hum still visible.** Gain ' + K.sig(res.G, 3) + ' lifts the signal to ' + K.fmt(res.sigOut, 'V') + ', but ' + K.fmt(res.humOut, 'V') + ' of hum gets through (CMRR ' + db + '). Raise the gain or use better-matched resistors.';
        else note = '**Clean.** Stage 1 multiplies the difference by ' + K.sig(res.G, 3) + ' but the common mode only by 1; the difference stage then removes the common mode to within its resistor matching. CMRR ' + db + ' — it rises with the gain.';
        if (note !== lastNote) {
          lastNote = note;
          ctx.note(note);
        }
      }

      const roG = ctx.readout('Gain $G = 1 + 2R/R_G$', { color: 'var(--c-accent)' });
      const roV = ctx.readout('Bridge signal $v_d$');
      const roS = ctx.readout('Output signal', { color: 'var(--c-trace2)' });
      const roH = ctx.readout('Output hum', { color: 'var(--c-warn)' });
      const roC = ctx.readout('CMRR', { color: 'var(--c-analog)' });
      const loop = ctx.loop(() => {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSchematic(T, L.sch);
        drawScope(T, L.sc);
        roG.set(K.sig(res.G, 4));
        roV.set(strain ? K.fmt(res.vdPk, 'V') + ' pk' : '0');
        roS.set(strain ? K.fmt(res.sigOut, 'V') + ' pk' : '0');
        roH.set(hum ? K.fmt(res.humOut, 'V') + ' pk' : '0');
        roC.set(EL.util.group(K.sig(res.cmrr, 3)) + ' = ' + res.cmrrDb.toFixed(1) + ' dB');
        narrate();
      }, { autoplay: false });

      /* ------------------------------------------------------------ controls */
      const upd = () => { compute(); loop.redraw(); };
      const gIn = ctx.group('Sensor');
      const sS = ctx.slider({ group: gIn, label: 'Strain (10 Hz vibration)', min: 0, max: STRAINS.length - 1, step: 1, value: STRAINS.indexOf(strain), fmt: (i) => (STRAINS[i] ? STRAINS[i] + ' µε pk' : 'none'), onInput: (i) => { strain = STRAINS[i]; upd(); } });
      const sH = ctx.slider({ group: gIn, label: 'Ground-loop hum (60 Hz, common mode)', min: 0, max: HUMS.length - 1, step: 1, value: HUMS.indexOf(hum), fmt: (i) => (HUMS[i] ? K.fmt(HUMS[i], 'V') + ' pk' : 'off'), onInput: (i) => { hum = HUMS[i]; upd(); } });
      const gA = ctx.group('In-amp');
      const sG = ctx.slider({ group: gA, label: 'Gain resistor $R_G$', min: 0, max: RGS.length - 1, step: 1, value: rgI, fmt: (i) => (isFinite(RGS[i]) ? K.ohm(RGS[i]) + ' → G = ' + K.sig(1 + (2 * R) / RGS[i], 3) : 'open → G = 1'), onInput: (i) => { rgI = i; upd(); } });
      const segM = ctx.segmented({ group: gA, label: 'Difference-stage resistor matching', options: MATCH.map((m) => [String(m), K.sig(m * 100, 2) + ' %']), value: String(match), onChange: (v) => { match = Number(v); upd(); } });

      compute();
      return {
        state,
        set(p) {
          if (p.strain != null) { strain = STRAINS[idx(STRAINS, Number(p.strain))]; sS.set(STRAINS.indexOf(strain)); }
          if (p.hum != null) { hum = HUMS[idx(HUMS, Number(p.hum))]; sH.set(HUMS.indexOf(hum)); }
          if (p.RG != null) { rgI = rgIndex(p.RG); sG.set(rgI); }
          if (p.match != null) { match = MATCH[K.nearestIndex(MATCH, Number(p.match))]; segM.set(String(match)); }
          upd();
        },
        destroy() {},
      };
    },
  });
})();
