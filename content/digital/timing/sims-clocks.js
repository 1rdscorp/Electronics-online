/* One-shots, clock oscillators and power-on reset
 *   oneshot-retrigger  (animation) a non-retriggerable and a retriggerable one-shot answering the same trigger train:
 *                      slow and fast triggers, bursts, a missing pulse, or your own triggers
 *   schmitt-clock      (interactive) a Schmitt-trigger inverter with R and C: the capacitor bouncing between the two
 *                      thresholds, the hysteresis loop, frequency and duty cycle
 *   power-on-reset     (animation) RC + Schmitt reset, with a discharge diode, and a supervisor IC as the supply
 *                      ramps up, browns out or is switched off and on
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.timingKit;

  /* ======================================================================= oneshot-retrigger */
  EL.sim('oneshot-retrigger', {
    title: 'Retriggerable and non-retriggerable one-shots',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'The same trigger pulses drive two one-shots. The non-retriggerable one ignores triggers while its pulse runs; the retriggerable one restarts its timing every time, so it stays high while triggers keep coming — and drops when one is missing.',
    howto:
      '* Choose a **trigger pattern** and the **pulse width** $t_w$. The ramps show how far each one-shot’s timing has got: the pulse ends when a ramp reaches the top.\n' +
      '* **Non-retriggerable** (74121, 555): a trigger during the pulse is ignored. **Retriggerable** (74123): every trigger restarts the ramp.\n' +
      '* With **Missing pulse**, set $t_w$ a little longer than the trigger period: the retriggerable output stays high until a trigger fails to arrive — a missing-pulse detector.\n' +
      '* With **Your own triggers**, press *Trigger* as the cursor sweeps across.',
    defaults: { pattern: 'fast', tw: 1.2 },
    create(root, params, ctx) {
      const PATS = [['slow', 'Slow'], ['fast', 'Fast'], ['burst', 'Bursts'], ['missing', 'Missing pulse'], ['manual', 'Your own triggers']];
      let pattern = PATS.some((p) => p[0] === params.pattern) ? params.pattern : 'fast';
      let tw = K.clamp(Number(params.tw) || 1.2, 0.3, 3);
      const SPAN = 12; // ms across the window
      const TW = 0.08; // trigger pulse width (drawn)
      let manual = [];
      let cur = 0;
      let res = null;
      const say = K.narrator(ctx);
      const c = ctx.canvas({ height: (w) => (w < 560 ? 430 : 400) });
      const g = c.g;

      function triggers() {
        if (pattern === 'manual') return manual.slice().sort((a, b) => a - b);
        const out = [];
        if (pattern === 'slow') for (let t = 0.5; t < SPAN; t += 2.6) out.push(t);
        else if (pattern === 'fast') for (let t = 0.5; t < 7.6; t += 0.75) out.push(t);
        else if (pattern === 'burst') [0.5, 1.1, 1.7, 2.3, 6.0, 6.6, 7.2].forEach((t) => out.push(t));
        else for (let t = 0.5, k = 0; t < SPAN; t += 0.8, k++) if (k !== 7 && k !== 11) out.push(t);
        return out;
      }
      function compute() {
        const tr = triggers();
        const non = [], ret = [];
        let end = -1;
        tr.forEach((t) => {
          if (t >= end) {
            non.push({ a: t, b: t + tw });
            end = t + tw;
          }
        });
        tr.forEach((t) => {
          const last = ret[ret.length - 1];
          if (last && t < last.b) {
            last.b = t + tw;
            last.restarts.push(t);
          } else ret.push({ a: t, b: t + tw, restarts: [t] });
        });
        res = { tr, non, ret };
      }
      const inP = (list, t) => list.find((p) => t >= p.a && t < p.b);
      const trigAt = (t) => res.tr.some((x) => t >= x && t < x + TW);
      function rampNon(t) {
        const p = inP(res.non, t);
        return p ? (t - p.a) / tw : 0;
      }
      function rampRet(t) {
        const p = inP(res.ret, t);
        if (!p) return 0;
        let s = p.a;
        p.restarts.forEach((x) => { if (x <= t) s = x; });
        return (t - s) / tw;
      }
      /** In the missing-pulse pattern: where the retriggerable output has dropped although the train is still running. */
      function alarm(t) {
        if (pattern !== 'missing') return false;
        return !inP(res.ret, t) && t > res.tr[0] + tw && t < res.tr[res.tr.length - 1];
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const r = { x: 6, y: 6, w: W - 12, h: H - 44 };
        const rows = [
          { name: 'trigger', color: T.trace3, fn: (t) => (trigAt(t) ? 1 : 0) },
          { name: 'timing', color: K.alpha(T.trace2, 0.95), kind: 'a', lo: 0, hi: 1.05, levels: [{ v: 1, label: 't_w' }], fn: rampNon, nameSize: 10.5 },
          { name: 'Q non-retrig.', color: T.trace1, fn: (t) => (inP(res.non, t) ? 1 : 0), nameSize: 10.5 },
          { name: 'timing', color: K.alpha(T.trace2, 0.95), kind: 'a', lo: 0, hi: 1.05, levels: [{ v: 1, label: 't_w' }], fn: rampRet, nameSize: 10.5 },
          { name: 'Q retrig.', color: T.good, fn: (t) => (inP(res.ret, t) ? 1 : 0), hl: pattern === 'missing' ? alarm : null, nameSize: 10.5 },
        ];
        const out = K.rows(g, r, rows, { t0: 0, t1: SPAN, labelW: W < 560 ? 92 : 104, grid: 1, cursor: cur, hlColor: T.bad });
        // group labels
        const yA = out.rowY(1) - out.rh / 2, yB = out.rowY(3) - out.rh / 2;
        K.line(g, [[r.x + 4, yA + 4], [r.x + 4, yA + 2 * out.rh - 4]], K.pen(T.trace1, 0.28), 3);
        K.line(g, [[r.x + 4, yB + 4], [r.x + 4, yB + 2 * out.rh - 4]], T.good, 3);
        // time axis
        for (let k = 0; k <= SPAN; k += 2) D.label(g, k + ' ms', out.X(k) + (k === SPAN ? 8 : 0), r.y + r.h + 12, { align: k === SPAN ? 'right' : 'center', size: 10, color: T.muted });
        // t_w bracket on the first non-retriggerable pulse
        const p0 = res.non[0];
        if (p0) {
          const yq = out.rowY(2) - out.rh * 0.32 - 7;
          K.line(g, [[out.X(p0.a), yq], [out.X(p0.b), yq]], T.muted, 1.2);
          K.line(g, [[out.X(p0.a), yq - 4], [out.X(p0.a), yq + 4]], T.muted, 1.2);
          K.line(g, [[out.X(p0.b), yq - 4], [out.X(p0.b), yq + 4]], T.muted, 1.2);
          K.tag(g, 't_w = ' + K.num(tw, 3) + ' ms', (out.X(p0.a) + out.X(p0.b)) / 2, yq, { align: 'center', size: 10, bold: true, color: T.ink });
        }
        if (pattern === 'missing') {
          const a = res.ret.length > 1 ? res.ret[0].b : null;
          if (a != null && a < SPAN) K.tag(g, 'missing pulse detected', out.X(a) + 6, out.rowY(4) + out.rh * 0.28, { size: 10, bold: true, color: T.bad });
        }
        narrate();
        roN.set(res.non.length + ' pulse' + (res.non.length === 1 ? '' : 's'));
        roR.set(res.ret.length + ' pulse' + (res.ret.length === 1 ? '' : 's'));
        const longest = res.ret.reduce((m, p) => Math.max(m, p.b - p.a), 0);
        roL.set(longest ? K.num(longest, 3) + ' ms' : '—');
      }
      function narrate() {
        let s;
        const tr = res.tr;
        if (!tr.length) s = 'No triggers yet. Press **Trigger** while the cursor sweeps across.';
        else if (pattern === 'slow') s = 'The triggers are further apart than $t_w$, so every trigger finds both one-shots idle and they behave identically: one pulse of $t_w$ per trigger.';
        else if (pattern === 'fast') s = 'Triggers every 0.75 ms. The **non-retriggerable** one-shot ignores those that arrive during its pulse and fires again only on the first trigger after it has finished. The **retriggerable** one restarts its timing at every trigger, so its output stays high until $t_w$ after the **last** trigger: a single pulse of $(n - 1)T + t_w$.';
        else if (pattern === 'burst') s = 'Each burst stretches the retriggerable output into one long pulse that ends $t_w$ after the burst’s last trigger — a pulse stretcher that turns a burst into one clean pulse. The non-retriggerable one-shot fires at the start of a burst and once more for any trigger that arrives after its pulse ends.';
        else if (pattern === 'missing') s = tw > 0.8 && tw < 1.6 ? 'With $t_w$ between one and two trigger periods, the retriggerable output stays high as long as the triggers keep coming and drops only when a trigger is **missing**. That is a missing-pulse (or watchdog) detector.' : 'Set $t_w$ between one and two trigger periods (0.8 ms to 1.6 ms) to turn the retriggerable one-shot into a missing-pulse detector.';
        else s = 'Your triggers: ' + tr.length + '. Press Trigger quickly twice and compare the two outputs.';
        say(s);
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          cur += dt * 2.2;
          if (cur > SPAN) cur = 0;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { cur = 0; if (pattern === 'manual') { manual = []; compute(); } } });
      const segP = ctx.segmented({ label: 'Triggers', options: PATS, value: pattern, onChange: (v) => { pattern = v; sync(); compute(); changed(); } });
      const sW = ctx.slider({ label: 'Pulse width $t_w$', min: 0.3, max: 3, step: 0.05, value: tw, fmt: (v) => K.num(v, 3) + ' ms', onInput: (v) => { tw = v; compute(); changed(); } });
      const bT = ctx.button('Trigger', () => { manual.push(cur); compute(); if (!loop.running) loop.play(); changed(); });
      const roN = ctx.readout('Non-retriggerable');
      const roR = ctx.readout('Retriggerable');
      const roL = ctx.readout('Longest retriggered pulse');
      function sync() {
        bT.style.display = pattern === 'manual' ? '' : 'none';
      }
      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const longest = res.ret.reduce((m, p) => Math.max(m, p.b - p.a), 0);
        return { pattern, tw, triggers: res.tr.length, nonPulses: res.non.length, retPulses: res.ret.length, retLongest: longest, nonLongest: res.non.length ? tw : 0 };
      }
      compute();
      sync();
      cur = 9.5;
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.pattern) { pattern = p.pattern; segP.set(pattern); }
          if (p.tw != null) { tw = K.clamp(Number(p.tw), 0.3, 3); sW.set(tw); }
          if (p.trigger) manual.push(cur);
          sync();
          compute();
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= schmitt-clock */
  /** Typical 74HC14 thresholds as fractions of V_DD, and the two ends of the datasheet spread. */
  const SPREAD = { typ: [0.52, 0.32], low: [0.42, 0.24], high: [0.62, 0.42] };

  EL.sim('schmitt-clock', {
    title: 'Schmitt-trigger RC oscillator',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'sequential',
    description: 'One Schmitt-trigger inverter, one resistor and one capacitor make a clock. The capacitor charges and discharges between the two switching thresholds; the hysteresis loop shows why the circuit cannot settle in the middle.',
    howto:
      '* The output is high while C charges through R from $V_{T-}$ up to $V_{T+}$; then the inverter switches and C discharges back to $V_{T-}$.\n' +
      '* $t_H = RC\\ln\\frac{V_{DD} - V_{T-}}{V_{DD} - V_{T+}}$ and $t_L = RC\\ln\\frac{V_{T+}}{V_{T-}}$, taking the output as swinging rail to rail.\n' +
      '* **Thresholds** picks a typical 74HC14 or one at either end of the datasheet range: the same R and C can give quite different frequencies on different chips.\n' +
      '* The dot moves around the hysteresis loop on the right in slow motion.',
    defaults: { R: 10000, C: 100e-9, vdd: 5, spread: 'typ' },
    create(root, params, ctx) {
      const RS = K.eseries(1000, 1e6, 'E12');
      const CS = K.eseries(100e-12, 10e-6, 'E6');
      let R = Number(params.R) || 10000;
      let C = Number(params.C) || 100e-9;
      let vdd = K.clamp(Number(params.vdd) || 5, 2, 6);
      let spread = SPREAD[params.spread] ? params.spread : 'typ';
      let res = null;
      let tau = 0;
      const say = K.narrator(ctx);
      const c = ctx.canvas({ height: (w) => (w >= 700 ? 360 : 640) });
      const g = c.g;
      function calc() {
        const [a, b] = SPREAD[spread];
        const vtp = a * vdd, vtm = b * vdd;
        const o = K.schmittOsc(R, C, vtp, vtm, vdd, 0);
        res = Object.assign(o, { vtp, vtm });
      }
      function wave(t) {
        const ph = ((t % res.T) + res.T) % res.T;
        if (ph < res.tH) return [vdd, vdd - (vdd - res.vtm) * Math.exp(-ph / (R * C))];
        return [0, res.vtp * Math.exp(-(ph - res.tH) / (R * C))];
      }
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 700) {
          const lw = Math.round(K.clamp(W * 0.36, 280, 380));
          const sw = Math.round(K.clamp(W * 0.25, 190, 260));
          return { sch: { x: 4, y: 4, w: lw - 8, h: H - 8 }, scope: { x: lw + 2, y: 8, w: W - lw - sw - 10, h: H - 16 }, loop: { x: W - sw - 4, y: 8, w: sw, h: H - 16 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 230 }, scope: { x: 6, y: 240, w: W - 12, h: 200 }, loop: { x: 6, y: 448, w: W - 12, h: 186 } };
      }
      function drawSch(T, b, now) {
        const s = Math.min(b.w / 300, b.h / 250, 1.35);
        g.save();
        g.translate(b.x + (b.w - 300 * s) / 2, b.y + (b.h - 250 * s) / 2);
        g.scale(s, s);
        const [vo, vc] = now;
        const i = (vo - vc) / R;
        const wc = T.wire;
        const gx = 120, gy = 96, gw = 70, gh = 50;
        const pins = D.gate(g, 'NOT', gx, gy, gw, gh, {});
        // hysteresis symbol inside the gate
        const hx = gx + 14, hy = gy + gh / 2;
        K.line(g, [[hx, hy + 7], [hx + 12, hy + 7], [hx + 12, hy - 7], [hx + 20, hy - 7]], T.ink, 1.5);
        K.line(g, [[hx + 4, hy + 7], [hx + 4, hy - 7], [hx + 16, hy - 7]], T.ink, 1.5);
        const yTop = 40, xin = 70, xout = 240;
        D.wire(g, [pins.out, [xout, pins.out[1]]], { color: wc, v: vo });
        D.wire(g, [[xout, pins.out[1]], [xout, yTop]], { color: wc, v: vo });
        D.resistor(g, xout, yTop, xin, yTop, { len: 44, ohms: R, v: vo - vc, i, color: T.analog });
        D.wire(g, [[xin, yTop], [xin, pins.ins[0][1]], pins.ins[0]], { color: wc, v: vc });
        D.capacitor(g, xin, pins.ins[0][1], xin, 200, { gap: 8, plate: 13, v: vc, i, charge: K.clamp(vc / vdd, 0, 1), color: T.good });
        D.ground(g, xin, 208);
        D.dot(g, xin, pins.ins[0][1], 3);
        D.dot(g, xout, pins.out[1], 3);
        D.wire(g, [[xout, pins.out[1]], [282, pins.out[1]]], { color: wc, v: vo });
        D.meterPin(g, pins.ins[0][0], pins.ins[0][1], { i: 0 });
        D.meterPin(g, pins.out[0], pins.out[1], { i });
        D.meterPin(g, 282, pins.out[1], { i: 0 });
        D.label(g, 'clock out', 252, pins.out[1] - 12, { size: 10, color: T.muted });
        D.label(g, 'R ' + K.eng(R, 'Ω'), (xin + xout) / 2, yTop - 20, { align: 'center', size: 11, bold: true, color: T.analog });
        D.label(g, 'C', xin - 18, 168, { align: 'right', size: 11.5, bold: true, color: T.good });
        D.label(g, K.eng(C, 'F'), xin - 18, 182, { align: 'right', size: 10, color: T.muted });
        D.label(g, '74HC14', gx + 30, gy + gh + 16, { align: 'center', size: 10, color: T.muted });
        D.label(g, 'V_C ' + K.num(vc, 3) + ' V', xin + 10, 232, { size: 10.5, bold: true, mono: true, color: K.pen(T.trace2) });
        D.label(g, (vo > 0 ? 'HIGH ' : 'LOW ') + K.num(vo, 3) + ' V', xout + 6, pins.out[1] + 16, { size: 10.5, bold: true, mono: true, color: vo > 0 ? K.pen(T.trace1) : T.muted });
        D.flow(g, vo > vc ? [[xout, yTop], [xin, yTop], [xin, pins.ins[0][1]]] : [[xin, pins.ins[0][1]], [xin, yTop], [xout, yTop]], tau * 30, { spacing: 16, r: 2.4, kind: 'conventional', color: K.alpha(T.analog, 0.85) });
        g.restore();
      }
      function drawScope(T, r, tNow) {
        const span = K.timeDiv(2.2 * res.T, 10) * 10;
        const vpd = vdd <= 4 ? 0.5 : 1;
        const traces = [
          { fn: (t) => wave(t)[1], color: T.trace2, vPerDiv: vpd, offsetDiv: -0.4, res: 1 },
          { fn: (t) => wave(t)[0], color: T.trace1, vPerDiv: vpd * 2, offsetDiv: -3.7, res: 1 },
        ];
        D.scope(g, r, { divX: 10, divY: 8, tSpan: span, traces, cursorT: tNow % span });
        const divH = r.h / 8;
        const Y = (off, vp, v) => r.y + r.h / 2 - (off + v / vp) * divH;
        [[res.vtp, 'V_{T+}'], [res.vtm, 'V_{T−}']].forEach(([v, l], k) => {
          K.dashed(g, r.x, Y(-0.4, vpd, v), r.x + r.w, Y(-0.4, vpd, v), K.alpha(T.warn, 0.9), [6, 4], 1.2);
          D.label(g, l + ' ' + K.num(v, 3) + ' V', r.x + r.w - 6, Y(-0.4, vpd, v) + (k ? 9 : -9), { align: 'right', size: 9.5, bold: true, color: T.warn, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        });
        D.label(g, 'V_C', r.x + 6, Y(-0.4, vpd, 0) - 9, { size: 10, bold: true, color: T.trace2, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        D.label(g, 'OUT', r.x + 6, Y(-3.7, vpd * 2, 0) - 9, { size: 10, bold: true, color: T.trace1, bg: K.alpha(T.scopeBg, 0.75), pad: 2 });
        D.label(g, K.eng(span / 10, 's') + '/div', r.x + r.w - 6, r.y + 11, { align: 'right', size: 9.5, mono: true, color: T.scopeText, bg: K.alpha(T.scopeBg, 0.8), pad: 2 });
      }
      function drawLoop(T, r, now) {
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8 });
        D.label(g, 'Transfer characteristic', r.x + 10, r.y + 13, { size: 10.5, bold: true, color: T.muted });
        const p = { x: r.x + 34, y: r.y + 30, w: r.w - 48, h: r.h - 62 };
        const X = (v) => p.x + (v / vdd) * p.w;
        const Y = (v) => p.y + p.h - (v / vdd) * p.h;
        K.line(g, [[p.x, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]], T.line, 1.2);
        D.label(g, 'V_{in}', p.x + p.w, p.y + p.h + 14, { align: 'right', size: 10, color: T.muted });
        D.label(g, 'V_{out}', p.x - 4, p.y - 6, { align: 'center', size: 10, color: T.muted });
        // the loop: high until V_T+, low back to V_T−
        const col = T.digital;
        K.line(g, [[X(0), Y(vdd)], [X(res.vtp), Y(vdd)], [X(res.vtp), Y(0)], [X(vdd), Y(0)]], col, 2);
        K.line(g, [[X(vdd), Y(0)], [X(res.vtm), Y(0)], [X(res.vtm), Y(vdd)]], K.alpha(col, 0.55), 2, [5, 4]);
        D.arrow(g, X(res.vtp), Y(vdd * 0.62), X(res.vtp), Y(vdd * 0.38), { color: col, width: 1.6, head: 7 });
        D.arrow(g, X(res.vtm), Y(vdd * 0.38), X(res.vtm), Y(vdd * 0.62), { color: K.alpha(col, 0.7), width: 1.6, head: 7 });
        D.label(g, 'V_{T−}', X(res.vtm), p.y + p.h + 14, { align: 'center', size: 9.5, bold: true, color: T.warn });
        D.label(g, 'V_{T+}', X(res.vtp), p.y + p.h + 14, { align: 'center', size: 9.5, bold: true, color: T.warn });
        // where the circuit is now
        g.save();
        g.fillStyle = T.trace2;
        g.shadowColor = T.trace2;
        g.shadowBlur = 8;
        g.beginPath();
        g.arc(X(now[1]), Y(now[0]), 5.5, 0, 2 * Math.PI);
        g.fill();
        g.restore();
      }
      function narrate(now) {
        const charging = now[0] > 0;
        say((charging ? '**Output high:** C charges through R toward $V_{DD}$; when $V_C$ reaches $V_{T+}$ = ' + K.num(res.vtp, 3) + ' V the output snaps low.' : '**Output low:** C discharges through R toward 0 V; when $V_C$ falls to $V_{T-}$ = ' + K.num(res.vtm, 3) + ' V the output snaps high.') +
          ' The hysteresis of ' + K.num(res.vtp - res.vtm, 3) + ' V is what keeps it oscillating: an ordinary inverter would settle with its input in the middle. $f$ = ' + K.fhz(res.f) + ', duty cycle ' + K.num(res.duty * 100, 3) + ' %.');
      }
      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        const tNow = ((tau * 0.6) % 1) * res.T * 2; // two cycles every 3.3 s
        const now = wave(tNow);
        drawSch(T, L.sch, now);
        drawScope(T, L.scope, tNow);
        drawLoop(T, L.loop, now);
        narrate(now);
        roF.set(K.fhz(res.f));
        roH.set(K.fs(res.tH));
        roL.set(K.fs(res.tL));
        roD.set(K.num(res.duty * 100, 3) + ' %');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) tau += dt;
        draw();
      });
      const sR = ctx.slider({ label: 'R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { R = RS[k]; changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => K.eng(CS[k], 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const sV = ctx.slider({ label: '$V_{DD}$', min: 2, max: 6, step: 0.1, value: vdd, fmt: (v) => K.num(v, 3) + ' V', onInput: (v) => { vdd = v; changed(); } });
      const segS = ctx.segmented({ label: 'Thresholds', options: [['low', 'Low end'], ['typ', 'Typical'], ['high', 'High end']], value: spread, onChange: (v) => { spread = v; changed(); } });
      const roF = ctx.readout('Frequency', { color: 'var(--c-accent)' });
      const roH = ctx.readout('$t_H$');
      const roL = ctx.readout('$t_L$');
      const roD = ctx.readout('Duty cycle');
      function changed() {
        calc();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return { R, C, vdd, spread, vtp: res.vtp, vtm: res.vtm, f: res.f, T: res.T, tH: res.tH, tL: res.tL, duty: res.duty * 100 };
      }
      calc();
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.R != null) { R = RS[K.nearestIndex(RS, Number(p.R))]; sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = CS[K.nearestIndex(CS, Number(p.C))]; sC.set(K.nearestIndex(CS, C)); }
          if (p.vdd != null) { vdd = K.clamp(Number(p.vdd), 2, 6); sV.set(vdd); }
          if (p.spread && SPREAD[p.spread]) { spread = p.spread; segS.set(spread); }
          changed();
        },
        destroy() {},
      };
    },
  });

  /* ======================================================================= power-on-reset */
  EL.sim('power-on-reset', {
    title: 'Power-on reset: RC, diode and supervisor',
    kind: 'animation',
    category: 'digital',
    subcategory: 'sequential',
    description: 'Watch the reset line of a 5 V processor as its supply comes up, dips or is switched off and on. A simple RC with a Schmitt trigger works for a clean switch-on; a diode fixes quick off-on cycles; only a supervisor IC catches a brown-out.',
    howto:
      '* **Circuit:** RC + Schmitt trigger, the same with a **diode** across R, or a **supervisor** IC (4.4 V threshold, 20 ms timeout).\n' +
      '* **Supply:** a clean switch-on with a fast or slow ramp, a **brown-out** to 3.5 V, or a quick **off-on**.\n' +
      '* The processor needs at least **4.0 V**. Red marks any time it runs (reset released) with less than that: anything can happen then.\n' +
      '* Change R and C to change the RC delay. The Schmitt input is treated as ideal (no clamp diodes).',
    defaults: { circuit: 'rc', event: 'on', ramp: 2, R: 47000, C: 220e-9 },
    create(root, params, ctx) {
      const RS = K.eseries(4700, 470000, 'E12');
      const CS = K.eseries(10e-9, 2.2e-6, 'E6');
      const SPAN = 100; // ms
      const VMIN = 4.0, VSUP = 4.4, TSUP = 20, VD = 0.6;
      let circuit = ['rc', 'rcd', 'sup'].includes(params.circuit) ? params.circuit : 'rc';
      let event = ['on', 'brown', 'offon'].includes(params.event) ? params.event : 'on';
      let ramp = [1, 2, 10, 50].includes(Number(params.ramp)) ? Number(params.ramp) : 2;
      let R = Number(params.R) || 47000;
      let C = Number(params.C) || 220e-9;
      let sim = null;
      let cur = 0;
      const say = K.narrator(ctx);
      const c = ctx.canvas({ height: (w) => (w >= 760 ? 380 : 620) });
      const g = c.g;

      /** Supply voltage at t (ms). */
      function vddAt(t) {
        const on = (t0, tr) => K.clamp((t - t0) / tr, 0, 1) * 5;
        if (event === 'on') return on(5, ramp);
        if (event === 'brown') {
          let v = on(5, ramp);
          if (t > 45) v = 5 - 1.5 * K.clamp((t - 45) / 2, 0, 1);
          if (t > 62) v = 3.5 + 1.5 * K.clamp((t - 62) / 2, 0, 1);
          return v;
        }
        let v = on(5, ramp);
        if (t > 40) v = 5 * (1 - K.clamp((t - 40) / 1, 0, 1));
        if (t > 50) v = on(50, Math.min(ramp, 2));
        return v;
      }
      function run() {
        const dt = 0.01; // ms
        const tau = R * C * 1000; // ms
        const pts = [];
        let vc = 0, out = 0, supT = -1, iC = 0;
        let releasedAt = null, unsafe = 0, unsafeDown = 0, resets = 0, prevOut = 0, vPrev = 0;
        for (let t = 0; t <= SPAN + 1e-9; t += dt) {
          const v = vddAt(t);
          if (circuit === 'sup') {
            if (v >= VSUP) { if (supT < 0) supT = t; } else supT = -1;
            out = supT >= 0 && t - supT >= TSUP ? 1 : 0;
            vc = 0;
            iC = 0;
          } else {
            const prev = vc;
            vc += (v - vc) * (1 - Math.exp(-dt / tau));
            if (circuit === 'rcd' && vc > v + VD) vc = v + VD;
            iC = ((vc - prev) / (dt / 1000)) * C;
            const vtp = 0.52 * v, vtm = 0.32 * v;
            if (v < 1.2) out = 0;
            else if (vc > vtp) out = 1;
            else if (vc < vtm) out = 0;
          }
          const run = out === 1 && v >= 1.2;
          if (run && v < VMIN) {
            unsafe += dt;
            if (v < vPrev - 1e-9) unsafeDown += dt;
          }
          vPrev = v;
          if (out && !prevOut && releasedAt == null) releasedAt = t;
          if (!out && prevOut) resets++;
          prevOut = out;
          if (Math.round(t / dt) % 5 === 0) pts.push([t, v, vc, out, iC]);
        }
        sim = { pts, releasedAt, unsafe, unsafeDown, unsafeUp: unsafe - unsafeDown, resets };
      }
      function at(t, k) {
        const P = sim.pts;
        const i = K.clamp(Math.round(t / 0.05), 0, P.length - 1);
        return P[i][k];
      }
      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.round(K.clamp(W * 0.32, 260, 340));
          return { sch: { x: 4, y: 4, w: lw - 8, h: H - 8 }, plot: { x: lw, y: 6, w: W - lw - 6, h: H - 30 } };
        }
        return { sch: { x: 4, y: 4, w: W - 8, h: 250 }, plot: { x: 6, y: 260, w: W - 12, h: H - 284 } };
      }
      function drawSch(T, b) {
        const s = Math.min(b.w / 300, b.h / 280, 1.3);
        g.save();
        g.translate(b.x + (b.w - 300 * s) / 2, b.y + (b.h - 280 * s) / 2);
        g.scale(s, s);
        const t = cur;
        const v = at(t, 1), vc = at(t, 2), out = at(t, 3), iC = at(t, 4);
        const wc = T.wire;
        const rail = 30, xs = 24, xr = 110, yN = 150;
        const iRes = circuit === 'sup' ? 0 : (v - vc) / R;
        // when the diode clamps the capacitor to V_DD + 0.6 V it carries whatever C sheds that R does not
        const clamped = circuit === 'rcd' && vc >= v + VD - 1e-6 && iC < 0;
        const idio = clamped ? iRes - iC : 0;
        const iCap = clamped ? iC : iRes;
        const iSup = iRes - idio; // supply current into the RC network
        D.wire(g, [[xs, rail], [270, rail]], { color: wc, v });
        D.wire(g, [[xs, rail], [xs, 120]], { color: wc, v });
        D.battery(g, xs, 120, xs, 160, { volts: v, i: -iSup });
        D.wire(g, [[xs, 160], [xs, 170]], { color: wc, v: 0 });
        D.ground(g, xs, 178);
        D.label(g, 'V_{DD}', xs + 26, 134, { size: 10.5, bold: true, color: T.pos }); // right of the battery’s + sign
        D.label(g, K.num(v, 2) + ' V', xs + 26, 148, { size: 10.5, bold: true, mono: true, color: T.pos });
        const xm = 250; // the processor
        g.save();
        D.roundRect(g, 214, 186, 76, 70, 6);
        g.fillStyle = K.alpha(T.panel, 0.95);
        g.fill();
        g.strokeStyle = T.ink;
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
        D.label(g, 'processor', xm + 2, 240, { align: 'center', size: 10, bold: true, color: T.muted });
        K.lbl(g, '~RESET', 220, 206, { size: 10, bold: true, color: T.ink });
        D.wire(g, [[270, rail], [270, 186]], { color: wc, v });
        D.meterPin(g, 270, 186, { i: 0 });
        const vOut = out ? v : 0;
        if (circuit === 'sup') {
          g.save();
          D.roundRect(g, 80, 110, 90, 80, 6);
          g.fillStyle = K.alpha(T.panel, 0.95);
          g.fill();
          g.strokeStyle = T.ink;
          g.lineWidth = 1.8;
          g.stroke();
          g.restore();
          D.label(g, 'supervisor', 125, 140, { align: 'center', size: 10.5, bold: true, color: T.ink });
          D.label(g, '4.4 V, 20 ms', 125, 156, { align: 'center', size: 9.5, color: T.muted });
          D.wire(g, [[125, rail], [125, 110]], { color: wc, v });
          D.meterPin(g, 125, 110, { i: 0 });
          D.wire(g, [[125, 190], [125, 204]], { color: wc, v: 0 });
          D.meterPin(g, 125, 190, { i: 0 });
          D.ground(g, 125, 212);
          D.wire(g, [[170, 150], [192, 150], [192, 206], [214, 206]], { color: out ? T.high : T.low, v: vOut, width: 2.6 });
          D.meterPin(g, 170, 150, { i: 0 });
          D.meterPin(g, 214, 206, { i: 0 });
          D.dot(g, 125, rail, 3);
        } else {
          D.resistor(g, xr, rail, xr, yN, { len: 40, ohms: R, v: v - vc, i: iRes, color: T.analog });
          D.label(g, 'R ' + K.eng(R, 'Ω'), xr - 14, 86, { align: 'right', size: 10.5, bold: true, color: T.analog });
          D.capacitor(g, xr, yN, xr, 214, { gap: 8, plate: 13, v: vc, i: iCap, charge: K.clamp(vc / 5, 0, 1), color: T.good });
          D.ground(g, xr, 222);
          D.label(g, 'C ' + K.eng(C, 'F'), xr - 18, 186, { align: 'right', size: 10.5, bold: true, color: T.good });
          if (circuit === 'rcd') {
            const xd = 146;
            D.wire(g, [[xr, yN], [xd, yN]], { color: wc, v: vc });
            D.diode(g, xd, yN, xd, rail, { len: 26, on: idio > 0, v: vc - v, i: idio });
            D.dot(g, xd, rail, 3);
          }
          // Schmitt buffer
          const pins = D.gate(g, 'BUF', 160, yN + 28, 40, 30, {});
          const hx = 166, hy = yN + 43;
          K.line(g, [[hx, hy + 5], [hx + 9, hy + 5], [hx + 9, hy - 5], [hx + 15, hy - 5]], T.ink, 1.3);
          K.line(g, [[hx + 3, hy + 5], [hx + 3, hy - 5], [hx + 12, hy - 5]], T.ink, 1.3);
          D.wire(g, [[xr, yN], [xr, pins.ins[0][1]], pins.ins[0]], { color: wc, v: vc });
          D.meterPin(g, pins.ins[0][0], pins.ins[0][1], { i: 0 });
          D.wire(g, [pins.out, [206, pins.out[1]], [206, 206], [214, 206]], { color: out ? T.high : T.low, v: vOut, width: 2.6 });
          D.meterPin(g, pins.out[0], pins.out[1], { i: 0 });
          D.meterPin(g, 214, 206, { i: 0 });
          D.dot(g, xr, yN, 3);
          D.dot(g, xr, rail, 3);
          D.label(g, 'V_C ' + K.num(vc, 2) + ' V', xr + 8, 236, { size: 10.5, bold: true, mono: true, color: K.pen(T.trace2) });
        }
        D.wire(g, [[270, 256], [270, 266]], { color: wc, v: 0 });
        D.meterPin(g, 270, 256, { i: 0 });
        D.ground(g, 270, 274);
        D.label(g, out ? 'running' : 'held in reset', xm + 2, 224, { align: 'center', size: 10.5, bold: true, color: out ? (v < VMIN ? T.bad : T.good) : T.warn });
        g.restore();
      }
      function drawPlot(T, r) {
        const unsafeAt = (t) => at(t, 3) === 1 && at(t, 1) >= 1.2 && at(t, 1) < VMIN;
        const rows = [
          { name: 'V_{DD}', color: T.trace1, kind: 'a', lo: 0, hi: 5.8, levels: [{ v: VMIN, label: '4.0 V min', below: true }], fn: (t) => at(t, 1) },
        ];
        if (circuit !== 'sup') rows.push({ name: 'V_C', color: T.trace2, kind: 'a', lo: 0, hi: 5.8, levels: [{ v: 2.6, label: 'V_{T+} at 5 V' }], fn: (t) => at(t, 2) });
        rows.push({ name: '~RESET', color: T.trace3, fn: (t) => (at(t, 1) < 1.2 ? null : at(t, 3)), hl: unsafeAt });
        rows.push({ name: 'processor', color: T.good, fn: (t) => (at(t, 1) < 1.2 ? null : at(t, 3)), hl: unsafeAt });
        const out = K.rows(g, r, rows, { t0: 0, t1: SPAN, labelW: 80, grid: 10, cursor: cur, hlColor: T.bad });
        for (let k = 0; k <= SPAN; k += 20) D.label(g, k + ' ms', out.X(k) + (k === SPAN ? 8 : 0), r.y + r.h + 12, { align: k === SPAN ? 'right' : 'center', size: 10, color: T.muted });
        const last = rows.length - 1;
        D.label(g, 'running', out.x0 + out.w - 4, out.rowY(last) - out.rh * 0.28 - 8, { align: 'right', size: 9, color: T.muted });
        D.label(g, 'in reset', out.x0 + out.w - 4, out.rowY(last) + out.rh * 0.3 + 8, { align: 'right', size: 9, color: T.muted });
      }
      function narrate() {
        let s;
        const u = sim.unsafe, uUp = sim.unsafeUp;
        const down = ' The thin red sliver as the supply dies is the processor running on while $V_{DD}$ falls through 4 V: no RC circuit can prevent that, but a supervisor resets at 4.4 V on the way down.';
        if (circuit === 'sup') s = u > 0.05 ? 'The supervisor let the processor run below 4.0 V for ' + K.num(u, 2) + ' ms.' : 'The **supervisor** holds RESET low whenever $V_{DD}$ is below 4.4 V and for 20 ms after it comes back, whatever the shape of the supply. ' + (event === 'brown' ? 'It caught the brown-out: the processor was reset and restarted cleanly.' : event === 'offon' ? 'The quick off-on cycle gives a full reset too, and the processor is stopped as soon as the supply starts to fall.' : 'Even a slow ramp is no problem: the timeout starts only when the supply is good.');
        else if (event === 'brown' && u > 0.05) s = '**Brown-out not caught.** The supply sagged to 3.5 V, below the 4.0 V the processor needs, but the capacitor was still charged and the RC circuit kept RESET high. The processor ran out of specification for ' + K.num(u, 2) + ' ms. Only a voltage supervisor (or the processor’s own brown-out detector) catches this.';
        else if (event === 'offon' && uUp > 0.05) s = '**No reset after the quick off-on.** With the supply gone for only 10 ms, C could not discharge through R in time, so RESET came straight back high while $V_{DD}$ was still rising. ' + (circuit === 'rc' ? 'Switch on the **diode** across R: it empties C into the dead supply rail at once.' : 'Make the off time longer, or use a supervisor.');
        else if (event === 'offon') s = '**Clean restart.** When the supply dropped, the diode emptied C into the dead supply rail, so the second switch-on got a full reset delay like the first.' + (sim.unsafeDown > 0.05 ? down : '');
        else if (u > 0.05) s = '**Reset released too early.** The supply ramps up slowly, so the RC voltage follows it and crosses the threshold while $V_{DD}$ is still below 4.0 V. Make RC much longer than the ramp, or use a supervisor.';
        else s = '**Clean reset.** RESET stayed low while the supply came up and for ' + (sim.releasedAt != null ? K.num(sim.releasedAt - 5, 3) + ' ms' : 'a while') + ' after switch-on (RC = ' + K.num(R * C * 1000, 3) + ' ms). Try a brown-out or a quick off-on next.';
        say(s);
      }
      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        drawSch(T, L.sch);
        drawPlot(T, L.plot);
        narrate();
        roRel.set(sim.releasedAt != null ? K.num(sim.releasedAt, 3) + ' ms' : 'never');
        roU.set(sim.unsafe > 0.05 ? K.num(sim.unsafe, 2) + ' ms' : 'none');
        roTau.set(K.num(R * C * 1000, 3) + ' ms');
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          cur += dt * 20;
          if (cur > SPAN) cur = 0;
        }
        draw();
      });
      ctx.playbar(loop, { reset: () => { cur = 0; } });
      const segC = ctx.segmented({ label: 'Circuit', options: [['rc', 'RC + Schmitt'], ['rcd', 'RC + diode'], ['sup', 'Supervisor IC']], value: circuit, onChange: (v) => { circuit = v; sync(); changed(); } });
      const segE = ctx.segmented({ label: 'Supply', options: [['on', 'Switch-on'], ['brown', 'Brown-out'], ['offon', 'Quick off-on']], value: event, onChange: (v) => { event = v; changed(); } });
      const segR = ctx.segmented({ label: 'Supply ramp', options: [[1, '1 ms'], [2, '2 ms'], [10, '10 ms'], [50, '50 ms']], value: ramp, onChange: (v) => { ramp = Number(v); changed(); } });
      const sR = ctx.slider({ label: 'R', min: 0, max: RS.length - 1, step: 1, value: K.nearestIndex(RS, R), fmt: (k) => K.eng(RS[k], 'Ω'), onInput: (k) => { R = RS[k]; changed(); } });
      const sC = ctx.slider({ label: 'C', min: 0, max: CS.length - 1, step: 1, value: K.nearestIndex(CS, C), fmt: (k) => K.eng(CS[k], 'F'), onInput: (k) => { C = CS[k]; changed(); } });
      const roRel = ctx.readout('Reset released at');
      const roU = ctx.readout('Running below 4.0 V', { color: 'var(--c-bad)' });
      const roTau = ctx.readout('RC');
      function sync() {
        sR.style.display = circuit === 'sup' ? 'none' : '';
        sC.style.display = circuit === 'sup' ? 'none' : '';
      }
      function changed() {
        run();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return { circuit, event, ramp, R, C, rc: R * C, releasedAt: sim.releasedAt, unsafe: sim.unsafe, unsafeUp: sim.unsafeUp, unsafeDown: sim.unsafeDown, resets: sim.resets, safe: sim.unsafe <= 0.05, cleanRestart: sim.unsafeUp <= 0.05 };
      }
      run();
      sync();
      cur = 30;
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.circuit) { circuit = p.circuit; segC.set(circuit); }
          if (p.event) { event = p.event; segE.set(event); }
          if (p.ramp != null) { ramp = Number(p.ramp); segR.set(ramp); }
          if (p.R != null) { R = RS[K.nearestIndex(RS, Number(p.R))]; sR.set(K.nearestIndex(RS, R)); }
          if (p.C != null) { C = CS[K.nearestIndex(CS, Number(p.C))]; sC.set(K.nearestIndex(CS, C)); }
          sync();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
