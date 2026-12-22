/* Digital → numbers: binary-divider — restoring and non-restoring division, one micro-operation per step.
 * Registers A (n + 1 bits, signed), Q (n bits: the dividend, becoming the quotient), M (the divisor) and a
 * counter. Each cycle: shift A:Q left, subtract (or add) M, then set Q₀ from the sign of A (restoring
 * division adds M back when A went negative). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const N = EL.num2Kit;
  const { h } = EL.util;
  const esc = EL.util.esc;
  const sgn = (v) => (v > 0 ? '+' + v : N.minus(v));

  const RULES = {
    restoring: [
      { id: 'shift', text: 'shift A:Q one place left' },
      { id: 'sub', text: 'A ← A − M' },
      { id: 'pos', text: 'A ≥ 0 (sign 0): Q₀ ← 1' },
      { id: 'neg', text: 'A < 0 (sign 1): Q₀ ← 0, restore A ← A + M' },
    ],
    nonrestoring: [
      { id: 'shift', text: 'shift A:Q one place left' },
      { id: 'sub', text: 'A was ≥ 0: A ← A − M' },
      { id: 'add', text: 'A was < 0: A ← A + M' },
      { id: 'q', text: 'Q₀ ← 1 if A ≥ 0, else Q₀ ← 0 (no restoring)' },
      { id: 'fix', text: 'at the end: if A < 0, A ← A + M' },
    ],
  };

  EL.sim('binary-divider', {
    title: 'Restoring and non-restoring division, step by step',
    kind: 'animation',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Binary long division done the way a register-based divider does it: shift A:Q left, subtract the divisor, look at the sign. Compare restoring division, which adds the divisor back after a failed subtraction, with non-restoring division, which saves that step.',
    howto:
      '* Pick **restoring** or **non-restoring**, the word length n, the **dividend** and the **divisor**.\n' +
      '* Press **Step ▶** (or ▶ to run). Each cycle: **shift** A:Q left (the next dividend bit moves into A), **subtract or add** M, then **set the quotient bit** $Q_0$ from the sign of A.\n' +
      '* Restoring division adds M back whenever A goes negative; non-restoring division leaves A negative and adds M in the *next* cycle instead, with one final correction if needed.\n' +
      '* After n cycles Q holds the **quotient** and A the **remainder**. Compare the operation counts of the two methods on the same numbers.\n' +
      '* The divisor runs from 1 (dividing by zero has no answer; a real divider tests for it first) to $2^{n-1}$, so that every partial remainder fits in the n + 1 bits of A.',
    defaults: { mode: 'restoring', n: 4, X: 13, D: 3, autorun: false },
    create(root, params, ctx) {
      N.css();
      const clampN = (v) => ([4, 6, 8].includes(Number(v)) ? Number(v) : 4);
      let mode = params.mode === 'nonrestoring' ? 'nonrestoring' : 'restoring';
      let n = clampN(params.n);
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
      let X = clamp(params.X, 0, 2 ** n - 1);
      let Dv = clamp(params.D, 1, N.divRange(n)[1]);
      let R = null;
      let frames = [];
      let rows = [];
      let cur = 0;
      let anim = null;
      let tc = 0;
      const PERIOD = 1.1;
      const say = K.narrator(ctx);

      const wrap = h('div.n2-wrap');
      const cvWrap = h('div');
      const logBox = h('div.n2-card.n2-scroll.n2-tall');
      wrap.append(cvWrap, logBox);
      root.appendChild(wrap);

      const aw = () => n + 1;
      function build() {
        R = N.divide(X, Dv, n, mode);
        frames = [{ phase: 'load', k: 0, A: 0, Q: N.bits(X, n), count: n }];
        rows = [{ at: 0, step: 'load', what: 'A ← 0, Q ← ' + X + ', M ← ' + Dv, A: 0, Q: N.bits(X, n), count: n }];
        R.cycles.forEach((c) => {
          const cnt = n - c.k + 1;
          const qs = N.bits(c.shifted.Q, n).slice(0, n - 1) + '?';
          frames.push({ phase: 'shift', k: c.k, c, A: c.shifted.A, Q: qs, count: cnt });
          rows.push({ at: frames.length - 1, step: String(c.k), what: 'shift left', A: c.shifted.A, Q: qs, count: cnt });
          frames.push({ phase: 'op', k: c.k, c, A: c.afterOp.A, Q: qs, count: cnt });
          rows.push({ at: frames.length - 1, step: '', what: c.op === 'add' ? 'A ← A + M' : 'A ← A − M', A: c.afterOp.A, Q: qs, count: cnt, neg: c.neg });
          frames.push({ phase: 'set', k: c.k, c, A: c.after.A, Q: N.bits(c.after.Q, n), count: cnt - 1 });
          rows.push({ at: frames.length - 1, step: '', what: 'Q₀ ← ' + c.q0 + (c.restored ? ', restore A ← A + M' : ''), A: c.after.A, Q: N.bits(c.after.Q, n), count: cnt - 1 });
        });
        if (R.correction) {
          frames.push({ phase: 'fix', k: n, A: R.correction.after, Q: N.bits(R.quotient, n), count: 0 });
          rows.push({ at: frames.length - 1, step: 'end', what: 'A < 0: A ← A + M', A: R.correction.after, Q: N.bits(R.quotient, n), count: 0 });
        }
        cur = Math.min(cur, frames.length - 1);
      }
      build();

      /* ---------------- geometry (design units, scaled to the canvas width) */
      const DW = 800;
      const DH = 400;
      const heightFor = (w) => DH * Math.min(1.15, (w - 6) / DW) + 4;
      const c = ctx.canvas({ parent: cvWrap, height: (w) => heightFor(Math.max(200, w || 600)) });
      const g = c.g;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const s = Math.min(1.15, (c.W - 6) / DW);
        g.save();
        g.translate((c.W - DW * s) / 2, 2);
        g.scale(s, s);
        const cw = n === 8 ? 30 : n === 6 ? 35 : 40;
        const ch = 38;
        const xA = 56;
        const xQ = xA + aw() * cw + 22;
        const yM = 44;
        const yR = 132;
        const fr = frames[cur];
        const done = cur === frames.length - 1;
        const f = anim ? Math.min(1, anim.t) : 1;
        const lbl = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 12.5, color: t.muted, bold: true }, o));

        // M
        lbl('M', xA - 12, yM + ch / 2, { align: 'right', size: 14, color: t.ink });
        N.cells(g, xA, yM, N.bits(Dv, aw()), { cw, ch, color: t.analog });
        lbl('divisor = ' + Dv + '      −M = ' + N.bits(-Dv, aw()), xA + aw() * cw + 18, yM + ch / 2, { bold: false, size: 13 });

        lbl('A (' + aw() + ' bits, signed)', xA + (aw() * cw) / 2, yR - 22, { align: 'center', color: t.ink });
        lbl(done ? 'Q = quotient' : 'Q (dividend → quotient)', xQ + (n * cw) / 2, yR - 22, { align: 'center', color: t.ink });
        const sliding = anim && anim.kind === 'shift' && f < 1;
        const flash = anim && anim.kind === 'op' && f < 1;
        const aNeg = fr.A < 0;
        N.cells(g, xA, yR, N.bits(fr.A, aw()), { cw, ch, color: t.digital, slide: sliding ? 1 : 0, f, stroke: flash ? t.accent : null, hi: fr.phase === 'op' || fr.phase === 'set' ? [0] : [] });
        N.cells(g, xQ, yR, fr.Q, { cw, ch, color: t.digital, slide: sliding ? 1 : 0, f, hi: fr.phase === 'set' ? [n - 1] : [] });
        lbl('= ' + sgn(fr.A), xA, yR + ch + 20, { align: 'left', bold: false, mono: true, color: aNeg ? t.bad : t.muted });
        if (fr.phase === 'op' || fr.phase === 'set') K.tag(g, aNeg ? 'sign 1: A < 0' : 'sign 0: A ≥ 0', xA + aw() * cw + 4, yR + ch + 20, aNeg ? t.bad : t.good, { align: 'right', size: 11.5 });
        if (fr.phase === 'shift') {
          // the next dividend bit crosses from Q into A
          D.arrow(g, xQ + cw * 0.5, yR - 34, xQ - 26, yR - 34, { color: t.accent, width: 1.8, head: 7 });
          lbl('next dividend bit → A', xQ + cw * 0.5 + 6, yR - 40, { align: 'left', size: 11, color: t.accent, bold: true });
        }
        // counter
        const kx = DW - 112;
        K.panel(g, kx, yR - 4, 96, ch + 8, { r: 8, fill: t.panel, stroke: t.ink, lw: 1.4 });
        D.label(g, String(fr.count), kx + 48, yR + ch / 2 + 0.5, { align: 'center', size: 16, bold: true, mono: true });
        lbl('count', kx + 48, yR - 22, { align: 'center', color: t.ink });

        // rules
        const tx = 24;
        const ty = 218;
        const rw = 400;
        const rules = RULES[mode];
        const rh = rules.length > 4 ? 24 : 26;
        K.panel(g, tx, ty, rw, 154, { r: 10, fill: K.rgba(t.panel, 0.55), stroke: t.line });
        lbl(mode === 'restoring' ? 'Restoring division, each cycle' : 'Non-restoring division, each cycle', tx + 12, ty + 15, { size: 12 });
        let on = null;
        const c0 = fr.c;
        if (fr.phase === 'shift') on = 'shift';
        else if (fr.phase === 'op') on = c0.op === 'add' ? 'add' : 'sub';
        else if (fr.phase === 'set') on = mode === 'restoring' ? (c0.neg ? 'neg' : 'pos') : 'q';
        else if (fr.phase === 'fix') on = 'fix';
        rules.forEach((ru, i) => {
          const y = ty + 30 + i * rh;
          const hi = ru.id === on;
          if (hi) {
            D.roundRect(g, tx + 6, y, rw - 12, rh - 3, 6);
            g.fillStyle = K.rgba(t.accent, t.dark ? 0.26 : 0.14);
            g.fill();
          }
          D.label(g, (i + 1) + '', tx + 18, y + rh / 2 - 1, { size: 12, bold: true, color: hi ? t.accent : t.muted });
          D.label(g, ru.text, tx + 36, y + rh / 2 - 1, { size: 12.5, bold: hi, color: hi ? t.accent : t.ink });
        });

        // working
        const wx = 444;
        const ww = DW - wx - 16;
        K.panel(g, wx, ty, ww, 154, { r: 10, fill: K.rgba(t.panel, 0.55), stroke: t.line });
        const mono = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 14, mono: true, bold: true, color: t.ink }, o));
        const head = (txt) => lbl(txt, wx + 12, ty + 15, { size: 12 });
        const xr = wx + 120;
        const num = (v, x, y, col) => mono('(' + sgn(v) + ')', x + aw() * 9.4 + 16, y, { color: col || t.muted, bold: false, size: 12.5 });
        if (fr.phase === 'load') {
          head('Load');
          mono('A ← ' + N.bits(0, aw()), wx + 16, ty + 44);
          mono('Q ← ' + N.bits(X, n) + '  (' + X + ')', wx + 16, ty + 68);
          mono('M ← ' + N.bits(Dv, aw()) + '  (' + Dv + ')', wx + 16, ty + 92);
          D.label(g, 'Compute ' + X + ' ÷ ' + Dv + ' in ' + n + ' cycles.', wx + 16, ty + 124, { size: 12.5, color: t.muted });
        } else if (fr.phase === 'shift') {
          head('Cycle ' + fr.k + ' of ' + n + ': shift left');
          mono('A:Q  ' + N.bits(fr.c.shifted.A, aw()) + ' ' + fr.Q, wx + 16, ty + 48);
          D.label(g, 'A doubles and takes in the next dividend bit;', wx + 16, ty + 80, { size: 12.5 });
          D.label(g, 'Q₀ is empty until the sign test.', wx + 16, ty + 100, { size: 12.5 });
        } else if (fr.phase === 'op') {
          const add = c0.op === 'add';
          head('Cycle ' + fr.k + ' of ' + n + ': ' + (add ? 'add M' : 'subtract M'));
          mono('A', wx + 20, ty + 46, { color: t.muted });
          mono(N.bits(c0.shifted.A, aw()), xr, ty + 46);
          num(c0.shifted.A, xr, ty + 46);
          mono(add ? '+ M' : '+ (−M)', wx + 20, ty + 72, { color: t.muted });
          mono(N.bits(add ? Dv : -Dv, aw()), xr, ty + 72);
          num(add ? Dv : -Dv, xr, ty + 72);
          g.save();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(wx + 16, ty + 87);
          g.lineTo(xr + aw() * 9.4 + 6, ty + 87);
          g.stroke();
          g.restore();
          const col = c0.neg ? t.bad : t.good;
          mono('A', wx + 20, ty + 102, { color: col });
          mono(N.bits(c0.afterOp.A, aw()), xr, ty + 102, { color: col });
          num(c0.afterOp.A, xr, ty + 102, col);
          D.label(g, c0.neg ? 'Negative: M did not fit.' : 'Not negative: M fitted.', wx + 16, ty + 132, { size: 12.5, color: col, bold: true });
        } else if (fr.phase === 'set') {
          head('Cycle ' + fr.k + ' of ' + n + ': quotient bit');
          D.label(g, 'Q₀ ← ' + c0.q0, wx + 16, ty + 46, { size: 15, mono: true, bold: true, color: c0.q0 ? t.good : t.bad });
          if (c0.restored) {
            mono('restore: A ← A + M', wx + 16, ty + 74, { size: 13 });
            mono('= ' + N.bits(c0.after.A, aw()) + '  (' + sgn(c0.after.A) + ')', wx + 16, ty + 96, { size: 13 });
          } else if (mode === 'nonrestoring' && c0.neg) {
            D.label(g, 'A stays negative: the next cycle', wx + 16, ty + 76, { size: 12.5 });
            D.label(g, 'adds M instead of subtracting it.', wx + 16, ty + 96, { size: 12.5 });
          } else D.label(g, 'A keeps the new partial remainder.', wx + 16, ty + 76, { size: 12.5 });
          if (done) D.label(g, 'Quotient ' + R.quotient + ', remainder ' + R.remainder + (R.ok ? '  ✓' : ''), wx + 16, ty + 132, { size: 13.5, bold: true, color: t.good });
        } else {
          head('Remainder correction');
          D.label(g, 'A ended negative, so A ← A + M:', wx + 16, ty + 46, { size: 12.5 });
          mono(N.bits(R.correction.before, aw()) + ' + ' + N.bits(Dv, aw()), wx + 16, ty + 72, { size: 13 });
          mono('= ' + N.bits(R.correction.after, aw()) + '  (' + sgn(R.correction.after) + ')', wx + 16, ty + 96, { size: 13 });
          D.label(g, 'Quotient ' + R.quotient + ', remainder ' + R.remainder + (R.ok ? '  ✓' : ''), wx + 16, ty + 132, { size: 13.5, bold: true, color: t.good });
        }
        const sofar = counts(cur);
        D.label(g, 'step ' + cur + ' of ' + (frames.length - 1) + '   ·   subtractions ' + sofar.subs + ', additions ' + sofar.adds + '   ·   ' + X + ' ÷ ' + Dv + ' = ' + Math.floor(X / Dv) + ' r ' + (X % Dv), 24, DH - 12, { size: 12, color: t.muted });
        g.restore();
        narrate();
        renderLog();
      }

      function counts(upto) {
        let adds = 0;
        let subs = 0;
        let restores = 0;
        frames.forEach((fr, i) => {
          if (i > upto) return;
          if (fr.phase === 'op') fr.c.op === 'add' ? adds++ : subs++;
          if (fr.phase === 'set' && fr.c.restored) {
            adds++;
            restores++;
          }
          if (fr.phase === 'fix') adds++;
        });
        return { adds, subs, restores };
      }

      function narrate() {
        const fr = frames[cur];
        const c0 = fr.c;
        let md;
        if (fr.phase === 'load') md = '**Load.** A ← 0, Q ← the dividend ' + X + ' = `' + N.bits(X, n) + '`, M ← the divisor ' + Dv + '. A has one bit more than Q so that it can hold a negative partial remainder.';
        else if (fr.phase === 'shift') md = '**Cycle ' + fr.k + ', shift.** A:Q moves one place left: the top bit of Q (the next dividend bit) enters A, which is now `' + N.bits(c0.shifted.A, aw()) + '` (' + sgn(c0.shifted.A) + ').';
        else if (fr.phase === 'op') md = '**Cycle ' + fr.k + ', ' + (c0.op === 'add' ? 'add' : 'subtract') + '.** A ← A ' + (c0.op === 'add' ? '+' : '−') + ' M = ' + sgn(c0.afterOp.A) + (c0.neg ? ': negative, so the divisor did **not** fit.' : ': not negative, so the divisor fitted.');
        else if (fr.phase === 'set') {
          md = '**Cycle ' + fr.k + ', quotient bit.** $Q_0$ ← ' + c0.q0 + (c0.restored ? ' and A is restored to ' + sgn(c0.after.A) + ' by adding M back.' : mode === 'nonrestoring' && c0.neg ? '; A stays negative and the next cycle will add M.' : '.');
          if (cur === frames.length - 1) md += ' **Done:** quotient Q = `' + N.bits(R.quotient, n) + '` = ' + R.quotient + ', remainder A = ' + R.remainder + '.';
        } else md = '**Correction.** A finished negative, so one last A ← A + M gives the true remainder ' + R.remainder + '. Quotient ' + R.quotient + '.';
        say(md);
      }

      function renderLog() {
        let html = '<h4>Register log (' + (mode === 'restoring' ? 'restoring' : 'non-restoring') + ')</h4><table class="n2-log"><thead><tr><th>cycle</th><th>operation</th><th>A</th><th>Q</th><th>count</th></tr></thead><tbody>';
        const shown = rows.filter((x) => x.at <= cur);
        shown.forEach((x, i) => {
          const cls = [i === shown.length - 1 ? 'cur' : '', x.step && i ? 'sep' : ''].filter(Boolean).join(' ');
          html += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(x.step) + '</td><td class="op">' + esc(x.what) + '</td><td' + (x.A < 0 ? ' class="neg"' : '') + '>' + N.bits(x.A, aw()) + ' (' + esc(sgn(x.A)) + ')</td><td>' + esc(x.Q) + '</td><td>' + x.count + '</td></tr>';
        });
        html += '</tbody></table>';
        if (logBox._html !== html) {
          logBox._html = html;
          logBox.innerHTML = html;
          N.scrollCur(logBox);
        }
      }

      function go(i, animate) {
        const prev = cur;
        cur = Math.max(0, Math.min(frames.length - 1, i));
        anim = null;
        if (animate && cur === prev + 1 && EL.settings.get('motion') !== 'reduced') {
          const ph = frames[cur].phase;
          if (ph === 'shift') anim = { kind: 'shift', t: 0 };
          else if (ph === 'op' || ph === 'fix' || (ph === 'set' && frames[cur].c.restored)) anim = { kind: 'op', t: 0 };
          if (anim && !loop.running) kick();
        }
        loop.redraw();
        ctx.emit(api.state());
      }

      const loop = ctx.loop(
        (dt) => {
          if (anim) {
            anim.t += dt / 0.5;
            if (anim.t >= 1) anim = null;
          }
          if (dt > 0) {
            tc += dt;
            if (tc >= PERIOD - 1e-6) {
              tc = 0;
              if (cur < frames.length - 1) go(cur + 1, true);
            }
          }
          draw();
          if (loop.running && cur === frames.length - 1 && !anim) loop.pause();
        },
        { autoplay: params.autorun === true },
      );
      ctx.playbar(loop, { stepDt: PERIOD, restartPauses: true, reset: () => { tc = 0; go(0); } });

      let raf = 0;
      function kick() {
        if (raf) return;
        let last = performance.now();
        const stepA = (ts) => {
          raf = 0;
          if (!anim || loop.running) return;
          anim.t += Math.min(0.05, (ts - last) / 1000) / 0.5;
          last = ts;
          if (anim.t >= 1) anim = null;
          draw();
          if (anim) raf = requestAnimationFrame(stepA);
        };
        raf = requestAnimationFrame(stepA);
      }
      ctx.onCleanup(() => raf && cancelAnimationFrame(raf));

      /* ---------------- controls */
      const gm = ctx.group('Method');
      const segM = ctx.segmented({ label: 'Algorithm', options: [['restoring', 'Restoring'], ['nonrestoring', 'Non-restoring']], value: mode, group: gm, onChange: (v) => setMode(v) });
      const segN = ctx.segmented({ label: 'Bits n', options: [[4, '4'], [6, '6'], [8, '8']], value: n, group: gm, onChange: (v) => setN(Number(v)) });
      const gi = ctx.group('Numbers');
      const slX = ctx.slider({ label: 'Dividend', min: 0, max: 2 ** n - 1, step: 1, value: X, group: gi, fmt: (v) => v + ' = ' + N.bits(v, n), onInput: (v) => setXD(v, Dv) });
      const slD = ctx.slider({ label: 'Divisor', min: 1, max: N.divRange(n)[1], step: 1, value: Dv, group: gi, fmt: (v) => v + ' = ' + N.bits(v, n), onInput: (v) => setXD(X, v) });
      const gc = ctx.group('Steps');
      ctx.button('◀ Back', () => { loop.pause(); go(cur - 1); }, '', null, gc);
      ctx.button('Step ▶', () => { loop.pause(); tc = 0; go(cur + 1, true); }, 'primary', null, gc);
      ctx.button('Finish', () => { loop.pause(); go(frames.length - 1); }, '', null, gc);
      ctx.button('Reset', () => { loop.pause(); go(0); }, '', null, gc);

      function rebuild() {
        cur = 0;
        build();
        loop.pause();
        go(0);
      }
      function setMode(v) {
        mode = v === 'nonrestoring' ? 'nonrestoring' : 'restoring';
        segM.set(mode);
        rebuild();
      }
      function setN(v) {
        n = clampN(v);
        segN.set(n);
        X = clamp(X, 0, 2 ** n - 1);
        Dv = clamp(Dv, 1, N.divRange(n)[1]);
        slX.input.max = 2 ** n - 1;
        slD.input.max = N.divRange(n)[1];
        slX.set(X);
        slD.set(Dv);
        rebuild();
      }
      function setXD(x, d) {
        X = clamp(x, 0, 2 ** n - 1);
        Dv = clamp(d, 1, N.divRange(n)[1]);
        rebuild();
      }

      const api = {
        state() {
          const fr = frames[cur];
          const done = cur === frames.length - 1;
          const k = counts(cur);
          const all = counts(frames.length - 1);
          return {
            mode, n, X, D: Dv, dividend: X, divisor: Dv, frame: cur, frames: frames.length, cycle: fr.k, phase: fr.phase, done,
            A: fr.A, aBits: N.bits(fr.A, aw()), qBits: fr.Q, count: fr.count,
            adds: k.adds, subs: k.subs, restores: k.restores, opsTotal: all.adds + all.subs, restoresTotal: all.restores,
            quotient: done ? R.quotient : null, remainder: done ? R.remainder : null,
            expectedQ: Math.floor(X / Dv), expectedR: X % Dv, correct: done && R.ok,
          };
        },
        set(p) {
          loop.pause();
          let re = false;
          if (p.mode != null) {
            mode = p.mode === 'nonrestoring' ? 'nonrestoring' : 'restoring';
            segM.set(mode);
            re = true;
          }
          if (p.n != null && clampN(p.n) !== n) {
            n = clampN(p.n);
            segN.set(n);
            slX.input.max = 2 ** n - 1;
            slD.input.max = N.divRange(n)[1];
            re = true;
          }
          if (p.X != null || p.D != null || re) {
            X = clamp(p.X != null ? p.X : X, 0, 2 ** n - 1);
            Dv = clamp(p.D != null ? p.D : Dv, 1, N.divRange(n)[1]);
            slX.set(X);
            slD.set(Dv);
            cur = 0;
            build();
          }
          let to = cur;
          if (p.reset) to = 0;
          if (p.frame != null) to = Number(p.frame);
          if (p.cycle != null) to = Number(p.cycle) <= 0 ? 0 : 3 * Number(p.cycle);
          if (p.finish) to = frames.length - 1;
          if (p.step) to = cur + Number(p.step);
          go(to);
          if (p.run === true) loop.play();
        },
        destroy() {},
      };
      loop.redraw();
      return api;
    },
  });
})();
