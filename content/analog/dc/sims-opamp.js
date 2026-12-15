/* Operational amplifiers — simulations.
 *   op-amp-inside     (animation) open-loop gain slams the output to a rail; negative feedback settles it (virtual short)
 *   op-amp-amplifier  (bench)     inverting / non-inverting / follower with a built-in two-channel scope and clipping
 */
(function () {
  'use strict';
  const D = EL.draw;
  const U = EL.util;

  /* ------------------------------------------------------------------ helpers */
  function rgb(c) {
    c = String(c || '').trim();
    if (c[0] === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    const m = c.match(/[\d.]+/g);
    return m && m.length >= 3 ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  const alpha = (c, a) => 'rgba(' + rgb(c).join(',') + ',' + a + ')';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
  function eng(v, unit, digits = 3) {
    if (!isFinite(v)) return (v > 0 ? '∞' : '−∞') + ' ' + unit;
    const a = Math.abs(v);
    if (a < 1e-12) return (0).toFixed(digits - 1) + ' ' + unit;
    for (const [f, p] of PFX) if (a >= f * 0.9995) return (v / f).toPrecision(digits).replace('-', '−') + ' ' + p + unit;
    return v.toExponential(2) + ' ' + unit;
  }
  const sgn = (v, txt) => (v > 0 ? '+' : '') + txt;
  function eValues(min, max) {
    const out = [];
    for (let dec = 1; dec <= 1e7; dec *= 10) {
      U.E.E12.forEach((b) => {
        const v = Math.round(b * dec * 100) / 100;
        if (v >= min - 1e-9 && v <= max + 1e-9) out.push(v);
      });
    }
    return out;
  }
  function eSlider(ctx, o) {
    const vals = eValues(o.min, o.max);
    const idx = (v) => {
      let best = 0;
      vals.forEach((x, i) => {
        if (Math.abs(Math.log(x / v)) < Math.abs(Math.log(vals[best] / v))) best = i;
      });
      return best;
    };
    const w = ctx.slider({ label: o.label, min: 0, max: vals.length - 1, step: 1, value: idx(o.value), fmt: (i) => U.ohm(vals[Math.round(i)]), onInput: (i) => o.onInput(vals[Math.round(i)]) });
    if (o.html) w.querySelector('.ctl-label').innerHTML = o.html;
    w.snap = (v) => vals[idx(v)];
    w.setValue = (v) => {
      w.set(idx(v));
      return vals[idx(v)];
    };
    return w;
  }
  function rcanvas(ctx, o) {
    const host = ctx.stage;
    const opts = { aspect: o.aspect || 16 / 9, maxHeight: o.maxHeight };
    Object.defineProperty(opts, 'minHeight', { get: () => ((host.clientWidth || 600) < (o.breakpoint || 620) ? o.narrowMin : o.wideMin) });
    return ctx.canvas(opts);
  }
  const tag = (g, text, x, y, o, T) => D.label(g, text, x, y, Object.assign({ bg: alpha(T.simBg, 0.9), pad: 2 }, o));
  function knock(g, x, y, w, h, T) {
    g.save();
    g.fillStyle = T.simBg;
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.restore();
  }

  /** Op-amp triangle. (x, y) = middle of the left edge. Returns pin positions. */
  function opamp(g, x, y, w, h, T, o = {}) {
    g.save();
    g.beginPath();
    g.moveTo(x, y - h / 2);
    g.lineTo(x + w, y);
    g.lineTo(x, y + h / 2);
    g.closePath();
    g.fillStyle = o.fill || T.panel;
    g.fill();
    g.strokeStyle = o.color || T.ink;
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.stroke();
    g.restore();
    const yM = y - h / 4, yP = y + h / 4;
    D.label(g, '−', x + 12, yM, { align: 'center', size: 18, bold: true, color: T.neg });
    D.label(g, '+', x + 12, yP, { align: 'center', size: 17, bold: true, color: T.pos });
    // supply pins on the slanted edges
    const f = 0.42;
    const top = [x + f * w, y - (h / 2) * (1 - f)];
    const bot = [x + f * w, y + (h / 2) * (1 - f)];
    // the supply stubs sit at the rails (for the multimeter)
    D.wire(g, [top, [top[0], top[1] - 14]], { width: 2, v: o.vcc ? +o.vcc : undefined });
    D.wire(g, [bot, [bot[0], bot[1] + 14]], { width: 2, v: o.vcc ? -o.vcc : undefined });
    if (o.vcc) {
      D.label(g, '+' + o.vcc + ' V', top[0] + 6, top[1] - 16, { size: 11, mono: true, color: T.pos });
      D.label(g, '−' + o.vcc + ' V', bot[0] + 6, bot[1] + 16, { size: 11, mono: true, color: T.neg });
    }
    return { inM: [x, yM], inP: [x, yP], out: [x + w, y] };
  }
  /** A small vertical gauge from −Vcc to +Vcc with the saturation limits marked. */
  function swingGauge(g, x, yc, hh, v, vsat, vcc, T, fs) {
    const top = yc - hh / 2, bot = yc + hh / 2;
    const Y = (u) => yc - (u / vcc) * (hh / 2);
    g.save();
    D.roundRect(g, x - 7, top, 14, hh, 4);
    g.fillStyle = alpha(T.ink, 0.06);
    g.fill();
    g.strokeStyle = T.line;
    g.stroke();
    // forbidden zones beyond saturation
    g.fillStyle = alpha(T.bad, 0.18);
    g.fillRect(x - 7, top, 14, Y(vsat) - top);
    g.fillRect(x - 7, Y(-vsat), 14, bot - Y(-vsat));
    g.strokeStyle = T.muted;
    g.beginPath();
    g.moveTo(x - 10, yc + 0.5);
    g.lineTo(x + 10, yc + 0.5);
    g.stroke();
    g.restore();
    const atRail = Math.abs(v) >= vsat - 0.05;
    g.save();
    g.fillStyle = atRail ? T.bad : T.accent;
    g.beginPath();
    const yy = Y(v);
    g.moveTo(x - 12, yy);
    g.lineTo(x - 20, yy - 6);
    g.lineTo(x - 20, yy + 6);
    g.closePath();
    g.fill();
    g.fillRect(x - 7, yy - 1.5, 14, 3);
    g.restore();
    D.label(g, '+' + vsat, x + 11, Y(vsat), { size: fs - 2, mono: true, color: T.muted });
    D.label(g, '0', x + 11, yc, { size: fs - 2, mono: true, color: T.muted });
    D.label(g, '−' + vsat, x + 11, Y(-vsat), { size: fs - 2, mono: true, color: T.muted });
    D.label(g, 'swing', x, top - 10, { align: 'center', size: fs - 2, color: T.muted });
  }
  /** Pick a 1-2-5 volts/div so that `peak` fits in `divs` divisions. */
  function niceDiv(peak, divs) {
    const steps = [];
    for (let e = -6; e <= 2; e++) [1, 2, 5].forEach((m) => steps.push(m * 10 ** e));
    return steps.find((s) => peak <= s * divs) || steps[steps.length - 1];
  }

  /* =========================================================== 4. inside the op-amp */
  EL.sim('op-amp-inside', {
    title: 'Inside the op-amp: huge gain and negative feedback',
    kind: 'animation',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'See why a bare op-amp slams its output into a supply rail — and how negative feedback lets the output settle at exactly the value that makes V− equal V+.',
    howto:
      '* **Open loop:** the op-amp amplifies $V_d = V_+ - V_-$ by about 200 000. Shrink the input amplitude and look for the tiny window (about ±68 µV) where the output is *not* stuck at a rail.\n' +
      '* **Negative feedback:** part of the output is fed back to the − input. Watch each step of the input: the output moves, $V_-$ catches up with $V_+$, and $V_d$ collapses to microvolts — the *virtual short*.\n' +
      '* Choose a larger gain and a large input to see what happens when the output needs more than the rails allow.',
    defaults: { mode: 'open', amp: 1, gain: 2 },
    create(root, params, ctx) {
      const c = rcanvas(ctx, { wideMin: 420, narrowMin: 580, maxHeight: 500, breakpoint: 700 });
      const g = c.g;
      const A = 200000;
      const VCC = 15, VSAT = 13.5;
      const AMPS = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
      const STEPS = [2, -1.5, 1, 3, 0.5, -2.5];
      let mode = params.mode === 'feedback' ? 'feedback' : 'open';
      let amp = params.amp || 1; // mV peak of V+ in open loop
      let gain = params.gain || 2;
      let Vin = STEPS[0];
      let auto = true;
      let stepT = 0, stepIdx = 0;
      let Vout = 0, Vp = 0, Vm = 0, vStar = 0;
      let simT = 0, lastSample = -1;
      let hist = [];
      const SPAN = 8;
      let lastNote = '';
      let changedAt = 0;

      const segMode = ctx.segmented({ label: 'Connection', options: [['open', 'Open loop'], ['feedback', 'Negative feedback']], value: mode, onChange: (v) => { mode = v; resetRun(); sync(); } });
      const ampSl = ctx.slider({ label: 'V+ amplitude', min: 0, max: AMPS.length - 1, step: 1, value: Math.max(0, AMPS.indexOf(amp)), fmt: (i) => AMPS[Math.round(i)] + ' mV', onInput: (i) => { amp = AMPS[Math.round(i)]; } });
      const gainSeg = ctx.segmented({ label: 'Closed-loop gain', options: [[1, '×1 follower'], [2, '×2'], [5, '×5'], [10, '×10']], value: gain, onChange: (v) => { gain = Number(v); changedAt = simT; } });
      const vinSl = ctx.slider({ label: 'Input V_in', min: -5, max: 5, step: 0.1, value: Vin, unit: 'V', onInput: (v) => { Vin = v; auto = false; autoTg.input.checked = false; changedAt = simT; } });
      vinSl.querySelector('.ctl-label').innerHTML = 'Input V<sub>in</sub> (to +)';
      ampSl.querySelector('.ctl-label').innerHTML = 'V<sub>+</sub> amplitude';
      const autoTg = ctx.toggle({ label: 'Step the input automatically', value: auto, onChange: (v) => { auto = v; stepT = 0; } });
      const roVd = ctx.readout('V_d');
      const roOut = ctx.readout('V_out');
      const roSt = ctx.readout('State');
      roVd.querySelector('span').innerHTML = 'V<sub>d</sub> = V<sub>+</sub> − V<sub>−</sub>';
      roOut.querySelector('span').innerHTML = 'V<sub>out</sub>';

      function resetRun() {
        hist = [];
        lastSample = -1;
        Vout = 0;
        stepT = 0;
        changedAt = simT;
      }
      function sync() {
        const fb = mode === 'feedback';
        ampSl.style.display = fb ? 'none' : '';
        gainSeg.style.display = fb ? '' : 'none';
        vinSl.style.display = fb ? '' : 'none';
        autoTg.style.display = fb ? '' : 'none';
        if (!loop.running) loop.redraw();
      }
      const Vd = () => Vp - Vm;
      const saturated = () => Math.abs(Vout) >= VSAT - 0.02;
      const settled = () => mode === 'feedback' && !saturated() && Math.abs(Vout - vStar) < 2e-6 * (1 + Math.abs(vStar));

      function stepModel(h) {
        simT += h;
        if (mode === 'open') {
          Vp = amp * 1e-3 * Math.sin(2 * Math.PI * 0.2 * simT);
          Vm = 0;
          const target = clamp(A * (Vp - Vm), -VSAT, VSAT);
          const SR = 60;
          Vout += clamp(target - Vout, -SR * h, SR * h);
        } else {
          if (auto) {
            stepT += h;
            if (stepT > 4.2) {
              stepT = 0;
              stepIdx = (stepIdx + 1) % STEPS.length;
              Vin = STEPS[stepIdx];
              vinSl.set(Vin);
              changedAt = simT;
            }
          }
          Vp = Vin;
          // exact closed-loop result of an op-amp with gain A and feedback fraction 1/gain
          const Vstar = (vStar = clamp((A * Vp) / (1 + A / gain), -VSAT, VSAT));
          const err = Vstar - Vout;
          // slow enough to watch at first, then finishing quickly so V_d collapses to microvolts
          const k = 3 * Math.sqrt(gain) * (1 + 0.003 / Math.max(1e-9, Math.abs(err)));
          Vout += clamp(Math.min(1, k * h) * err, -25 * h, 25 * h);
          if (Math.abs(Vstar - Vout) < 1e-9) Vout = Vstar;
          Vm = Vout / gain;
        }
        if (simT - lastSample >= 1 / 40) {
          lastSample = simT;
          hist.push([simT, mode === 'open' ? (Vp - Vm) * 1e3 : Vp, mode === 'open' ? null : Vm, Vout]);
          while (hist.length && hist[0][0] < simT - SPAN - 0.5) hist.shift();
        }
      }

      function layout(W, H) {
        const wide = W >= 700;
        if (wide) {
          const sw = Math.round(W * 0.55);
          return { wide, fs: 13, sch: { x: 6, y: 6, w: sw - 6, h: H - 12 }, ch: { x: sw + 8, y: 10, w: W - sw - 18, h: H - 20 } };
        }
        const sh = Math.round(H * 0.5);
        return { wide, fs: W < 420 ? 11 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 4 }, ch: { x: 8, y: sh + 4, w: W - 16, h: H - sh - 12 } };
      }

      function drawSchematic(r, fs, T, t) {
        const fb = mode === 'feedback';
        const roomy = r.w >= 520;
        const tw = Math.min(150, r.w * 0.3), th = tw * 0.95;
        const ox = r.x + r.w * (roomy ? 0.36 : 0.4), oy = r.y + r.h * 0.55;
        const outX = ox + tw + 30;
        const yM = oy - th / 4, yP = oy + th / 4;
        const nx = ox - 58;
        const yF = oy - th / 2 - 44;
        const xs = ox - 44; // source for the + input, hanging below it
        const yG = Math.min(r.y + r.h - 24, oy + th / 2 + 40);
        const sy = (yP + 10 + yG) / 2;
        // the + input wire runs down through the source to ground; it is drawn in two pieces that meet the
        // source's terminals (the gap is under the source), so each piece is one node for the multimeter
        const sh = fb ? 14 : 17;
        D.wire(g, [[ox, yP], [xs, yP], [xs, sy - sh]], { v: Vp });
        D.wire(g, [[xs, sy + sh], [xs, yG]], { v: 0 });
        D.dot(g, xs, yP, 0.1);
        if (fb) {
          knock(g, xs, sy, 42, 24, T);
          D.battery(g, xs, sy - 14, xs, sy + 14, { flip: Vin < 0, volts: Math.abs(Vin), i: 0 });
          D.label(g, 'V_{in}', xs - 24, sy - 8, { align: 'right', size: fs, bold: true });
          D.label(g, eng(Vin, 'V'), xs - 24, sy + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          // feedback network (with R_f, in two pieces that stop at its ends, under its knock-out: V− and the output)
          if (gain > 1) {
            const rc = (nx + outX) / 2;
            D.wire(g, [[ox, yM], [nx, yM], [nx, yF], [rc - 32, yF]], { v: Vm });
            D.wire(g, [[rc + 32, yF], [outX, yF], [outX, oy]], { v: Vout });
          } else D.wire(g, [[ox, yM], [nx, yM], [nx, yF], [outX, yF], [outX, oy]], { v: Vout });
          D.dot(g, nx, yM, 4);
          D.dot(g, outX, oy, 4);
          if (gain > 1) {
            const rc = (nx + outX) / 2;
            knock(g, rc, yF, 64, 24, T);
            D.resistor(g, rc - 32, yF, rc + 32, yF, { color: T.analog, len: 52, v: Vm - Vout });
            D.label(g, 'R_f', rc, yF - 20, { align: 'center', size: fs, bold: true, color: T.analog });
            D.label(g, 'β = 1/' + gain, rc, yF + 18, { align: 'center', size: fs - 2, mono: true, color: T.muted });
            const xg = Math.max(r.x + 14, nx - 76);
            D.wire(g, [[nx, yM], [xg, yM], [xg, yM + 6]]);
            const rc2 = (nx + xg) / 2;
            knock(g, rc2, yM, Math.abs(nx - xg) - 8, 22, T);
            D.resistor(g, xg + 4, yM, nx - 4, yM, { color: T.accent, len: Math.min(46, Math.abs(nx - xg) - 12), v: -Vm });
            D.label(g, 'R_i', rc2, yM - 18, { align: 'center', size: fs, bold: true, color: T.accent });
            D.ground(g, xg, yM + 14);
          } else {
            D.label(g, 'feedback wire (β = 1)', (nx + outX) / 2, yF - 12, { align: 'center', size: fs - 1, color: T.muted });
          }
          // the correction signal travelling round the loop while the output is still moving
          if (!settled() && !saturated()) {
            g.save();
            g.globalAlpha = 0.9;
            D.flow(g, [[outX, oy], [outX, yF], [nx, yF], [nx, yM], [ox, yM]], t * 60, { kind: 'conventional', color: T.warn, spacing: 30, r: 3.2 });
            g.restore();
          }
        } else {
          knock(g, xs, sy, 36, 36, T);
          // a slow (0.2 Hz) sine: v follows it, vac is its rms
          D.acSource(g, xs, sy - 17, xs, sy + 17, { r: 15, v: Vp, vac: (amp * 1e-3) / Math.SQRT2, i: 0, iac: 0 });
          D.label(g, 'V_+', xs - 24, sy - 8, { align: 'right', size: fs, bold: true });
          D.label(g, '±' + amp + ' mV', xs - 24, sy + 9, { align: 'right', size: fs - 1, mono: true, color: T.muted });
          // V− held at 0 V
          const xt = ox - 64;
          D.wire(g, [[ox, yM], [xt + 5, yM]], { v: 0 });
          g.save();
          g.fillStyle = T.simBg;
          g.strokeStyle = T.wire;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(xt, yM, 4.5, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.restore();
          D.label(g, 'V_− = 0 V', xt - 9, yM, { align: 'right', size: fs - 1, mono: true, color: T.muted });
        }
        D.ground(g, xs, yG + 8);
        // output
        D.wire(g, [[ox + tw, oy], [outX + 26, oy]], { v: Vout });
        const pins = opamp(g, ox, oy, tw, th, T, { vcc: VCC });
        D.label(g, 'A_{OL}', ox + tw * 0.36, oy - 4, { align: 'center', size: fs - 1, bold: true, color: T.muted });
        D.label(g, '200 000', ox + tw * 0.36, oy + 12, { align: 'center', size: fs - 3, mono: true, color: T.muted });
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(outX + 30, oy, 4.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        const sat = saturated();
        D.label(g, 'V_{out}', outX + 30, oy - 26, { align: 'center', size: fs, bold: true });
        tag(g, eng(Vout, 'V'), outX + 30, oy + 22, { align: 'center', size: fs, bold: true, mono: true, color: sat ? T.bad : T.ink }, T);
        if (roomy) swingGauge(g, Math.min(r.x + r.w - 40, outX + 84), oy, Math.min(th * 1.5, r.h * 0.6), Vout, VSAT, VCC, T, fs);
        // ideal-input annotations: no current into either input
        D.label(g, 'i ≈ 0', pins.inM[0] - 6, pins.inM[1] - 11, { align: 'right', size: fs - 2, bold: true, color: T.good });
        D.label(g, 'i ≈ 0', pins.inP[0] - 6, pins.inP[1] + 12, { align: 'right', size: fs - 2, bold: true, color: T.good });
        const vd = Vd();
        const vdTxt = 'V_d = ' + (vd >= 0 ? '+' : '') + eng(vd, 'V');
        if (fb) {
          const ok = settled();
          const col = sat ? T.bad : ok ? T.good : T.warn;
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(ox - 2, yM + 6);
          g.lineTo(ox - 9, yM + 6);
          g.lineTo(ox - 9, yP - 6);
          g.lineTo(ox - 2, yP - 6);
          g.stroke();
          g.restore();
          tag(g, vdTxt, ox - 14, oy, { align: 'right', size: fs - 1, mono: true, bold: true, color: col }, T);
          const msg = sat ? 'saturated — no virtual short' : ok ? 'virtual short: V_− ≈ V_+' : 'output adjusting…';
          tag(g, msg, r.x + 10, r.y + 14, { size: fs, bold: true, color: col }, T);
          tag(g, 'V_+ = ' + eng(Vp, 'V') + '    V_− = ' + eng(Vm, 'V'), r.x + 10, r.y + 34, { size: fs - 1, mono: true, color: T.ink }, T);
        } else {
          const big = Math.abs(vd * A) >= VSAT;
          tag(g, vdTxt, ox - 14, oy, { align: 'right', size: fs - 1, mono: true, bold: true, color: big ? T.warn : T.good }, T);
          const msg = big ? 'output slammed to the ' + (vd > 0 ? '+' : '−') + ' rail' : 'inside the ±68 µV linear window';
          tag(g, msg, r.x + 10, r.y + 14, { size: fs, bold: true, color: big ? T.bad : T.good }, T);
          tag(g, 'A_{OL} × V_d = ' + eng(A * vd, 'V') + (big ? '  → limited to ' + eng(clamp(A * vd, -VSAT, VSAT), 'V') : ''), r.x + 10, r.y + 34, { size: fs - 1, mono: true, color: T.ink }, T);
        }
      }

      function drawCharts(r, fs, T) {
        const gap = 26;
        const h1 = (r.h - gap * 2) * 0.45;
        const h2 = r.h - gap * 2 - h1;
        const s1 = { x: r.x, y: r.y + gap - 6, w: r.w, h: h1 };
        const s2 = { x: r.x, y: r.y + gap * 2 + h1 - 6, w: r.w, h: h2 };
        const t0 = simT - SPAN;
        const pts = (k) => hist.filter((p) => p[k] != null).map((p) => [p[0], p[k]]);
        if (mode === 'open') {
          const vpd = niceDiv(amp * 1.05, 2.6);
          D.label(g, 'Difference input V_d', s1.x, s1.y - 9, { size: fs - 1, bold: true, color: T.muted });
          D.label(g, vpd + ' mV/div', s1.x + s1.w, s1.y - 9, { align: 'right', size: fs - 2, mono: true, color: T.muted });
          D.scope(g, s1, { divX: 8, divY: 6, t0, tSpan: SPAN, vPerDiv: vpd, traces: [{ points: pts(1), color: T.trace1 }] });
          // linear window band
          const band = (VSAT / A) * 1e3;
          const yc = s1.y + s1.h / 2, k = s1.h / 6 / vpd;
          g.save();
          g.fillStyle = 'rgba(124,240,124,0.22)';
          g.fillRect(s1.x + 2, yc - band * k, s1.w - 4, Math.max(1.5, band * 2 * k));
          g.restore();
          D.label(g, 'linear window ±68 µV', s1.x + s1.w - 8, s1.y + 12, { align: 'right', size: fs - 2, mono: true, color: '#7cf07c' });
        } else {
          D.label(g, 'Inputs: V_+ (yellow), V_− (cyan)', s1.x, s1.y - 9, { size: fs - 1, bold: true, color: T.muted });
          D.label(g, '2 V/div', s1.x + s1.w, s1.y - 9, { align: 'right', size: fs - 2, mono: true, color: T.muted });
          D.scope(g, s1, { divX: 8, divY: 6, t0, tSpan: SPAN, vPerDiv: 2, traces: [{ points: pts(1), color: T.trace1, width: 3 }, { points: pts(2), color: T.trace2, width: 2 }] });
        }
        D.label(g, 'Output V_{out}', s2.x, s2.y - 9, { size: fs - 1, bold: true, color: T.muted });
        D.label(g, '5 V/div · ' + (SPAN / 8) + ' s/div', s2.x + s2.w, s2.y - 9, { align: 'right', size: fs - 2, mono: true, color: T.muted });
        D.scope(g, s2, { divX: 8, divY: 8, t0, tSpan: SPAN, vPerDiv: 5, traces: [{ points: pts(3), color: T.trace3 }] });
        // rails
        const yc = s2.y + s2.h / 2, k = s2.h / 8 / 5;
        g.save();
        g.strokeStyle = 'rgba(255,120,120,0.75)';
        g.setLineDash([6, 5]);
        g.lineWidth = 1.3;
        [VSAT, -VSAT].forEach((v) => {
          g.beginPath();
          g.moveTo(s2.x + 2, yc - v * k);
          g.lineTo(s2.x + s2.w - 2, yc - v * k);
          g.stroke();
        });
        g.restore();
        D.label(g, '+V_{sat}', s2.x + 6, yc - VSAT * k - 8, { size: fs - 2, mono: true, color: '#ff9a9a' });
        D.label(g, '−V_{sat}', s2.x + 6, yc + VSAT * k + 8, { size: fs - 2, mono: true, color: '#ff9a9a' });
      }

      function narrate() {
        const f = ctx.fmt;
        let md;
        if (mode === 'open') {
          md = '**Open loop.** $V_+$ swings only ±' + amp + ' mV, yet the op-amp multiplies the difference by about 200 000. ' +
            (amp * 1e-3 * A > VSAT ? 'Any $V_d$ beyond about ±68 µV asks for more than the supply can give, so the output spends almost all its time pinned at a rail. Used this way the op-amp is a **comparator**: output high when $V_+ > V_-$, low when $V_+ < V_-$.' : 'At this tiny amplitude the output just stays inside the rails — a ±' + U.sig(amp * 1e-3 * A, 3) + ' V copy of the input. Real circuits never rely on this: a few microvolts of drift would push the output into a rail.');
        } else if (saturated()) {
          md = '**Saturated.** To make $V_-$ equal $V_+$ = ' + f(Vp, 'V') + ' the output would need ' + f(Vp * gain, 'V') + ', but it cannot go beyond about ±13.5 V. Feedback loses control, $V_d$ stays large and the virtual short no longer holds.';
        } else if (!settled()) {
          md = '**Feedback at work.** $V_+$ just changed to ' + f(Vp, 'V') + '. ' + (Vp > Vm ? '$V_-$ is lower, so $V_d$ is positive and the output **rises**' : '$V_-$ is higher, so $V_d$ is negative and the output **falls**') + '. As it moves, the feedback carries ' + (gain > 1 ? '1/' + gain + ' of it' : 'all of it') + ' back to $V_-$, shrinking $V_d$.';
        } else {
          md = '**Settled.** $V_{out}$ = ' + f(Vout, 'V') + ', so $V_-$ = ' + f(Vm, 'V') + ' — equal to $V_+$. $V_d$ is only $V_{out}/A$ ≈ ' + f(Math.abs(Vout / A), 'V') + ': the inputs sit at the same voltage (the **virtual short**) while no current flows into them. The gain is set by the feedback alone: ×' + gain + '.';
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      const loop = ctx.loop((dt, t) => {
        const n = Math.max(1, Math.ceil(dt / 0.004));
        for (let i = 0; i < n; i++) stepModel(dt / n);
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawSchematic(L.sch, L.fs, T, t);
        drawCharts(L.ch, L.fs, T);
        roVd.set((Vd() >= 0 ? '+' : '') + ctx.fmt(Vd(), 'V'));
        roOut.set(ctx.fmt(Vout, 'V'));
        roSt.set(mode === 'open' ? (saturated() ? 'at a rail' : 'linear') : saturated() ? 'saturated' : settled() ? 'settled' : 'settling');
        narrate();
        ctx.emit({ mode, Vp, Vm, Vd: Vd(), Vout, gain, saturated: saturated(), settled: settled() });
      });
      ctx.playbar(loop, { reset: () => { simT = 0; resetRun(); } });
      ctx.onSettings(() => (lastNote = ''));
      sync();
      // a meaningful first frame for learners with reduced motion: run the model briefly
      for (let i = 0; i < 400; i++) stepModel(0.005);

      return {
        state: () => ({ mode, Vin, Vp, Vm, Vd: Vd(), Vout, gain, saturated: saturated(), settled: settled() }),
        set(p) {
          if (p.mode) { mode = p.mode === 'feedback' ? 'feedback' : 'open'; segMode.set(mode); resetRun(); }
          if (p.gain) { gain = Number(p.gain); gainSeg.set(gain); }
          if (p.Vin != null) { Vin = clamp(p.Vin, -5, 5); vinSl.set(Vin); auto = false; autoTg.input.checked = false; }
          if (p.amp) { amp = p.amp; ampSl.set(Math.max(0, AMPS.indexOf(amp))); }
          sync();
        },
      };
    },
  });

  /* =========================================================== 5. amplifier bench */
  EL.sim('op-amp-amplifier', {
    title: 'Op-amp amplifier bench',
    kind: 'bench',
    category: 'analog',
    subcategory: 'op-amps',
    description: 'Build an inverting, non-inverting or follower amplifier, set the resistors, feed it a sine wave and watch input and output together on the oscilloscope — including clipping at the supply rails.',
    howto:
      '* Choose the **configuration**, then set $R_f$ and $R_i$ (standard E12 values).\n' +
      '* The scope shows the input (CH1, yellow) and the output (CH2, cyan) at the **same volts/div**, so the height ratio *is* the gain. The bright dots are the beam; the probe values on the schematic follow it.\n' +
      '* Raise the input or the gain until the output tries to go beyond $\\pm V_{sat}$ (about 1.5 V inside the supply rails): the dashed curve shows what the gain asks for, the solid trace what you actually get.\n' +
      '* Readouts: ideal gain, output peak, input impedance and whether the output is clipping.',
    defaults: { mode: 'inverting', Rf: 22000, Ri: 10000, Vin: 1, f: 1000, Vcc: 15 },
    create(root, params, ctx) {
      const c = rcanvas(ctx, { wideMin: 400, narrowMin: 560, maxHeight: 500, breakpoint: 700 });
      const g = c.g;
      let mode = params.mode || 'inverting';
      let Rf = params.Rf, Ri = params.Ri;
      let Vin = params.Vin, f = params.f, Vcc = params.Vcc;
      let lastNote = '';
      let beam = 0;

      const segMode = ctx.segmented({ label: 'Configuration', options: [['inverting', 'Inverting'], ['noninverting', 'Non-inverting'], ['follower', 'Follower']], value: mode, onChange: (v) => { mode = v; update(); } });
      const rfSl = eSlider(ctx, { label: 'Rf', html: 'Feedback R<sub>f</sub>', min: 1000, max: 1e6, value: Rf, onInput: (v) => { Rf = v; update(); } });
      const riSl = eSlider(ctx, { label: 'Ri', html: 'Input R<sub>i</sub>', min: 1000, max: 1e6, value: Ri, onInput: (v) => { Ri = v; update(); } });
      const vinSl = ctx.slider({ label: 'Input amplitude', min: 0, max: 5, step: 0.05, value: Vin, fmt: (v) => U.sig(v, 3) + ' V peak', onInput: (v) => { Vin = v; update(); } });
      const fSel = ctx.select({ label: 'Frequency', options: [[100, '100 Hz'], [500, '500 Hz'], [1000, '1 kHz'], [5000, '5 kHz']], value: f, onChange: (v) => { f = Number(v); update(); } });
      const vccSel = ctx.select({ label: 'Supply', options: [[5, '±5 V'], [9, '±9 V'], [12, '±12 V'], [15, '±15 V']], value: Vcc, onChange: (v) => { Vcc = Number(v); update(); } });
      Rf = rfSl.snap(Rf);
      Ri = riSl.snap(Ri);
      const roG = ctx.readout('Gain (ideal)');
      const roP = ctx.readout('Output peak');
      const roZ = ctx.readout('Input impedance');
      const roS = ctx.readout('Output');

      const gainOf = () => (mode === 'inverting' ? -Rf / Ri : mode === 'noninverting' ? 1 + Rf / Ri : 1);
      const vsat = () => Vcc - 1.5;
      const vinAt = (t) => Vin * Math.sin(2 * Math.PI * f * t);
      const voutAt = (t) => clamp(gainOf() * vinAt(t), -vsat(), vsat());
      /** v− for an input vi and output vo (the virtual short holds unless the output is clipping). */
      function vminusAt(vi, vo, clipping) {
        if (mode === 'inverting') return clipping && Math.abs(gainOf() * vi) > vsat() ? (vi * Rf + vo * Ri) / (Rf + Ri) : 0;
        return mode === 'noninverting' ? (vo * Ri) / (Rf + Ri) : vo;
      }
      /** rms values over one period, for the multimeter: in, out, v−, and the drops across R_i and R_f. */
      function rmsNow(clipping) {
        const N = 240;
        const q = { vi: 0, vo: 0, vm: 0, ri: 0, rf: 0 };
        for (let k = 0; k < N; k++) {
          const t = k / N / f;
          const vi = vinAt(t), vo = voutAt(t), vm = vminusAt(vi, vo, clipping);
          q.vi += vi * vi;
          q.vo += vo * vo;
          q.vm += vm * vm;
          q.ri += mode === 'inverting' ? (vi - vm) ** 2 : vm * vm;
          q.rf += (vm - vo) ** 2;
        }
        Object.keys(q).forEach((k) => (q[k] = Math.sqrt(q[k] / N)));
        return q;
      }
      function st() {
        const G = gainOf();
        const ideal = Math.abs(G) * Vin;
        return { mode, Rf, Ri, Vin, f, Vcc, Vsat: vsat(), gain: G, Vout_ideal: ideal, Vout_peak: Math.min(ideal, vsat()), clipping: ideal > vsat() + 1e-9 };
      }

      function writeNote(s) {
        const G = s.gain;
        let md;
        if (mode === 'inverting') {
          md = '**Inverting amplifier.** Feedback holds the − input at a **virtual ground** (0 V), so the input current is $v_{in}/R_i$ and all of it continues through $R_f$ — none enters the op-amp. The output must therefore be $-R_f/R_i$ times the input: $A_v$ = −' + U.sig(-G, 3) + ' — ' + (-G > 1.0005 ? 'bigger *and* upside down' : -G < 0.9995 ? 'smaller *and* upside down' : 'the same size, but upside down') + ' (180° out of phase).';
        } else if (mode === 'noninverting') {
          md = '**Non-inverting amplifier.** Feedback makes $v_-$ follow $v_+ = v_{in}$. $R_f$ and $R_i$ divide the output down to $v_-$, so the output must be $1 + R_f/R_i$ = ' + U.sig(G, 3) + ' times the input, in phase. The input current is practically zero — a very high input impedance.';
        } else {
          md = '**Voltage follower.** The output is wired straight to the − input, so $v_{out} = v_{in}$ (gain 1, in phase). It does not amplify the voltage, but it draws almost no current from the source and can drive a load: a **buffer**.';
        }
        if (s.clipping) {
          md += ' **Clipping!** The gain asks for ±' + U.sig(s.Vout_ideal, 3) + ' V, but on ±' + Vcc + ' V supplies the output only reaches about ±' + U.sig(vsat(), 3) + ' V, so the peaks are flattened. Lower the input or the gain, or raise the supply.' +
            (mode === 'inverting' ? ' While the output is stuck at a rail, feedback can no longer hold $v_-$ at 0 V: watch the $v_-$ reading leave zero on the flat tops.' : ' While the output is stuck at a rail, $v_-$ can no longer keep up with $v_+$: the two inputs are no longer equal.');
        }
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function update() {
        const fol = mode === 'follower';
        rfSl.style.display = fol ? 'none' : '';
        riSl.style.display = fol ? 'none' : '';
        const s = st();
        roG.set((s.gain > 0 ? '+' : '−') + U.sig(Math.abs(s.gain), 3));
        roP.set(ctx.fmt(s.Vout_peak, 'V'));
        roZ.set(mode === 'inverting' ? U.ohm(Ri) + ' (= Rᵢ)' : 'very high (≫ 1 MΩ)');
        roS.set(s.clipping ? 'CLIPPING' : 'linear');
        roS.style.setProperty('--ro', s.clipping ? 'var(--c-bad)' : '');
        writeNote(s);
        ctx.emit(s);
        if (!loop.running) loop.redraw();
      }

      function layout(W, H) {
        const wide = W >= 700;
        if (wide) {
          const sw = Math.round(W * 0.53);
          return { wide, fs: 13, sch: { x: 6, y: 6, w: sw - 6, h: H - 12 }, sc: { x: sw + 10, y: 16, w: W - sw - 22, h: H - 32 } };
        }
        const sh = Math.round(H * 0.52);
        return { wide, fs: W < 420 ? 11 : 12, sch: { x: 4, y: 4, w: W - 8, h: sh - 4 }, sc: { x: 10, y: sh + 6, w: W - 20, h: H - sh - 16 } };
      }

      function drawSchematic(r, fs, T, tb) {
        const s = st();
        const tw = Math.min(120, r.w * 0.24), th = tw * 0.95;
        const ox = r.x + r.w * 0.47, oy = r.y + r.h * 0.6;
        const yM = oy - th / 4, yP = oy + th / 4;
        const nx = ox - 30;
        const outX = ox + tw + 26;
        const yF = Math.max(r.y + 34, oy - th / 2 - 52);
        const xsrc = r.x + Math.max(34, r.w * 0.08);
        const yG = Math.min(r.y + r.h - 22, oy + th / 2 + 30);
        const vi = vinAt(tb), vo = voutAt(tb);
        const vminus = vminusAt(vi, vo, s.clipping);
        // true at the instants when the output sits at a rail: feedback has lost control of v−
        const railed = s.clipping && Math.abs(s.gain * vi) > vsat();
        // for the multimeter: no DC anywhere (v: 0), AC as rms over a period
        const q = rmsNow(s.clipping);
        // feedback path and output (with R_f, the feedback wire is drawn in two pieces that stop at its ends,
        // under its knock-out, so that V− and the output are each one node)
        if (mode !== 'follower') {
          const rc = (nx + outX) / 2;
          D.wire(g, [[ox, yM], [nx, yM], [nx, yF], [rc - 31, yF]], { v: 0, vac: q.vm });
          D.wire(g, [[rc + 31, yF], [outX, yF], [outX, oy]], { v: 0, vac: q.vo });
        } else D.wire(g, [[ox, yM], [nx, yM], [nx, yF], [outX, yF], [outX, oy]], { v: 0, vac: q.vo });
        D.wire(g, [[ox + tw, oy], [r.x + r.w - 26, oy]], { v: 0, vac: q.vo });
        if (mode !== 'follower') {
          const rc = (nx + outX) / 2;
          knock(g, rc, yF, 62, 24, T);
          D.resistor(g, rc - 31, yF, rc + 31, yF, { color: T.analog, len: 52, ohms: Rf, vac: q.rf });
          D.label(g, 'R_f ' + U.ohm(Rf), rc, yF - 20, { align: 'center', size: fs, bold: true, color: T.analog });
        } else {
          D.label(g, 'output tied to − input', (nx + outX) / 2, yF - 12, { align: 'center', size: fs - 1, color: T.muted });
        }
        const xi = Math.max(xsrc + 40, nx - Math.min(110, r.w * 0.22));
        const sy = mode === 'inverting' ? (yM + yG) / 2 : (yP + yG) / 2;
        if (mode === 'inverting') {
          // source -> Ri -> − node; + to ground (the wire in pieces that stop at the ends of the source and of
          // R_i, under their knock-outs: ground, v_in, v−)
          const rc = (xi + nx) / 2;
          D.wire(g, [[xsrc, yG], [xsrc, sy + 17]], { v: 0, vac: 0 });
          D.wire(g, [[xsrc, sy - 17], [xsrc, yM], [rc - 31, yM]], { v: 0, vac: q.vi });
          D.wire(g, [[rc + 31, yM], [nx, yM]], { v: 0, vac: q.vm });
          knock(g, rc, yM, 62, 24, T);
          D.resistor(g, rc - 31, yM, rc + 31, yM, { color: T.accent, len: 50, ohms: Ri, vac: q.ri });
          D.label(g, 'R_i ' + U.ohm(Ri), rc, yM - 20, { align: 'center', size: fs, bold: true, color: T.accent });
          D.wire(g, [[ox, yP], [ox - 18, yP], [ox - 18, yG - 6]]);
          D.ground(g, ox - 18, yG + 2);
          // same current through Ri and Rf (the − input takes none, clipping or not); while the output is
          // at a rail v− is no longer 0 V, so the current is (v_in − v−) / R_i
          const i = (vi - vminus) / Ri;
          if (Math.abs(i) > 1e-9) {
            const dir = i > 0 ? 1 : -1;
            const ax = rc - 16 * dir, ay = yM + 17;
            D.arrow(g, ax, ay, ax + 32 * dir, ay, { color: T.warn, width: 2, head: 8 });
            const fx = (nx + outX) / 2 - 16 * dir;
            D.arrow(g, fx, yF + 17, fx + 32 * dir, yF + 17, { color: T.warn, width: 2, head: 8 });
            if (r.w >= 480) tag(g, 'i = ' + eng(Math.abs(i), 'A'), rc, yM + 32, { align: 'center', size: fs - 2, mono: true, color: T.warn }, T);
          }
        } else {
          D.wire(g, [[xsrc, yG], [xsrc, sy + 17]], { v: 0, vac: 0 });
          D.wire(g, [[xsrc, sy - 17], [xsrc, yP], [ox, yP]], { v: 0, vac: q.vi });
          if (mode === 'noninverting') {
            const xg = nx - Math.min(76, r.w * 0.15);
            D.wire(g, [[nx, yM], [xg, yM], [xg, yM + 8]]);
            const rc = (xg + nx) / 2;
            knock(g, rc, yM, Math.abs(nx - xg) - 6, 24, T);
            D.resistor(g, xg + 3, yM, nx - 3, yM, { color: T.accent, len: Math.min(50, Math.abs(nx - xg) - 12), ohms: Ri, vac: q.ri });
            D.label(g, 'R_i ' + U.ohm(Ri), rc, yM - 20, { align: 'center', size: fs, bold: true, color: T.accent });
            D.ground(g, xg, yM + 16);
          }
        }
        // source (it delivers the current through R_i in the inverting amplifier, none otherwise)
        knock(g, xsrc, sy, 36, 36, T);
        D.acSource(g, xsrc, sy - 17, xsrc, sy + 17, { r: 15, vac: q.vi, i: 0, iac: mode === 'inverting' ? q.ri / Ri : 0 });
        D.ground(g, xsrc, yG + 8);
        D.label(g, 'v_{in}', xsrc + 22, sy - 8, { size: fs, bold: true, color: T.dark ? T.trace1 : '#a77d00' });
        D.label(g, U.sig(Vin, 3) + ' V pk', xsrc + 22, sy + 9, { size: fs - 2, mono: true, color: T.muted });
        D.dot(g, nx, yM, 4);
        D.dot(g, outX, oy, 4);
        opamp(g, ox, oy, tw, th, T, { vcc: Vcc });
        // output terminal
        const tx = r.x + r.w - 22;
        g.save();
        g.fillStyle = T.simBg;
        g.strokeStyle = T.wire;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(tx, oy, 4.5, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.restore();
        // output probe
        D.label(g, 'v_{out}', tx, oy - 20, { align: 'center', size: fs, bold: true, color: T.dark ? T.trace2 : '#0e8c88' });
        tag(g, eng(vo, 'V'), tx + 4, oy + 20, { align: 'right', size: fs - 1, mono: true, bold: true, color: s.clipping && Math.abs(vo) >= vsat() - 1e-6 ? T.bad : T.ink }, T);
        // the − node: 0 V while feedback is in control; its real value (set clear of the op-amp body) at a rail
        if (mode === 'inverting' && railed) tag(g, eng(vminus, 'V'), nx - 6, yM - 38, { align: 'right', size: fs - 2, mono: true, bold: true, color: T.bad }, T);
        else if (mode === 'inverting') tag(g, '0 V', nx + 4, yM - 13, { size: fs - 2, mono: true, bold: true, color: T.good }, T);
        // gain formula box
        const gtxt = mode === 'inverting' ? 'A_v = −R_f / R_i = ' + U.sig(s.gain, 3).replace('-', '−') : mode === 'noninverting' ? 'A_v = 1 + R_f / R_i = ' + U.sig(s.gain, 3) : 'A_v = 1';
        tag(g, gtxt, r.x + 8, r.y + 14, { size: fs, bold: true, mono: true }, T);
        tag(g, (mode === 'inverting' ? 'Z_{in} = R_i = ' + U.ohm(Ri) : 'Z_{in} very high') + '   ±' + Vcc + ' V supply', r.x + 8, r.y + 34, { size: fs - 2, color: T.muted }, T);
        if (s.clipping) tag(g, 'CLIPPING', r.x + r.w - 10, r.y + 14, { align: 'right', size: fs, bold: true, color: T.bad }, T);
        // probe panel (live values at the beam position)
        if (r.w >= 480) {
          const px = r.x + r.w - 10;
          let py = r.y + (s.clipping ? 38 : 16);
          const row = (name, v, col, note) => {
            D.label(g, name, px - 92, py, { align: 'right', size: fs - 1, bold: true, color: col });
            D.label(g, eng(v, 'V'), px - (note ? 0 : 0), py, { align: 'right', size: fs - 1, mono: true, color: T.ink });
            py += fs + 6;
          };
          row('v_{in}', vi, T.dark ? T.trace1 : '#a77d00');
          row('v_−', vminus, railed ? T.bad : mode === 'inverting' ? T.good : T.ink);
          row('v_{out}', vo, T.dark ? T.trace2 : '#0e8c88');
          if (railed) D.label(g, mode === 'inverting' ? 'output at the rail: v_− is no longer 0 V' : 'output at the rail: v_− no longer equals v_+', px, py + 2, { align: 'right', size: fs - 2, color: T.bad });
          else if (mode === 'inverting') D.label(g, 'v_− stays at 0 V: virtual ground', px, py + 2, { align: 'right', size: fs - 2, color: T.good });
        }
      }

      function drawScope(r, fs, T, tb) {
        const s = st();
        const span = 2 / f;
        const peak = Math.max(Vin, s.Vout_peak, 0.05);
        const vpd = niceDiv(peak, 3.6);
        const scr = { x: r.x, y: r.y + 4, w: r.w, h: r.h - 30 };
        D.scope(g, scr, {
          divX: 10, divY: 8, t0: 0, tSpan: span, vPerDiv: vpd,
          traces: [
            { fn: vinAt, color: T.trace1, label: 'CH1  v_{in}' },
            { fn: voutAt, color: T.trace2, label: 'CH2  v_{out}' },
          ],
        });
        const yc = scr.y + scr.h / 2, k = scr.h / 8 / vpd;
        g.save();
        D.roundRect(g, scr.x, scr.y, scr.w, scr.h, 8);
        g.clip();
        // what the gain asks for (dashed) when clipping
        if (s.clipping) {
          g.strokeStyle = 'rgba(56,225,220,0.55)';
          g.setLineDash([5, 5]);
          g.lineWidth = 1.5;
          g.beginPath();
          for (let i = 0; i <= 300; i++) {
            const tt = (i / 300) * span;
            const x = scr.x + (i / 300) * scr.w;
            const y = yc - s.gain * vinAt(tt) * k;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
          g.setLineDash([]);
        }
        // rails
        g.strokeStyle = 'rgba(255,120,120,0.8)';
        g.setLineDash([6, 5]);
        g.lineWidth = 1.3;
        [vsat(), -vsat()].forEach((v) => {
          const y = yc - v * k;
          if (y > scr.y && y < scr.y + scr.h) {
            g.beginPath();
            g.moveTo(scr.x, y);
            g.lineTo(scr.x + scr.w, y);
            g.stroke();
          }
        });
        g.setLineDash([]);
        // beam dots
        const bx = scr.x + (tb / span) * scr.w;
        [[vinAt(tb), T.trace1], [voutAt(tb), T.trace2]].forEach(([v, col]) => {
          g.fillStyle = col;
          g.shadowColor = col;
          g.shadowBlur = 10;
          g.beginPath();
          g.arc(bx, yc - v * k, 4, 0, Math.PI * 2);
          g.fill();
        });
        g.restore();
        if (yc - vsat() * k > scr.y + 8) D.label(g, '+V_{sat}', scr.x + scr.w - 8, yc - vsat() * k - 8, { align: 'right', size: fs - 2, mono: true, color: '#ff9a9a' });
        // bezel text
        const tpd = span / 10;
        D.label(g, 'CH1, CH2: ' + U.fmt(vpd, 'V', { notation: 'engineering' }) + '/div   time: ' + U.fmt(tpd, 's', { notation: 'engineering' }) + '/div', scr.x + 2, scr.y + scr.h + 14, { size: fs - 2, mono: true, color: T.muted });
        // clipping LED
        D.led(g, scr.x + scr.w - 64, scr.y + scr.h + 14, 5, s.clipping, T.bad);
        D.label(g, 'CLIP', scr.x + scr.w - 54, scr.y + scr.h + 14, { size: fs - 2, bold: true, color: s.clipping ? T.bad : T.muted });
      }

      const loop = ctx.loop((dt) => {
        beam = (beam + dt * 0.45) % 1;
        const tb = beam * (2 / f);
        const T = ctx.theme();
        c.clear();
        const L = layout(c.W, c.H);
        drawSchematic(L.sch, L.fs, T, tb);
        drawScope(L.sc, L.fs, T, tb);
      });
      ctx.playbar(loop, { reset: () => (beam = 0) });
      ctx.onSettings(() => { lastNote = ''; update(); });
      beam = 0.125;
      update();

      return {
        state: st,
        set(p) {
          if (p.mode) { mode = p.mode; segMode.set(mode); }
          if (p.Rf) Rf = rfSl.setValue(p.Rf);
          if (p.Ri) Ri = riSl.setValue(p.Ri);
          if (p.Vin != null) { Vin = clamp(p.Vin, 0, 5); vinSl.set(Vin); }
          if (p.f) { f = Number(p.f); fSel.input.value = f; }
          if (p.Vcc) { Vcc = Number(p.Vcc); vccSel.input.value = Vcc; }
          update();
        },
      };
    },
  });
})();
