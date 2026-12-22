/* Digital → numbers: booth-multiplier — Booth’s algorithm (radix 2), one micro-operation per step.
 * Registers A (n bits), Q (n bits, the multiplier), Q₋₁ (1 bit), M (n bits, the multiplicand) and a counter.
 * Each cycle: examine the pair Q₀Q₋₁, add or subtract M (or do nothing), then shift A:Q:Q₋₁ right
 * arithmetically. After n cycles A:Q holds the 2n-bit product. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const N = EL.num2Kit;
  const { h } = EL.util;
  const esc = EL.util.esc;

  const ACTION = {
    '00': { op: 'none', short: 'no arithmetic', why: 'inside a run of 0s' },
    '01': { op: 'add', short: 'A ← A + M', why: 'a run of 1s has just ended' },
    '10': { op: 'sub', short: 'A ← A − M', why: 'a run of 1s starts here' },
    '11': { op: 'none', short: 'no arithmetic', why: 'inside a run of 1s' },
  };
  const sgn = (v) => (v > 0 ? '+' + v : N.minus(v));

  EL.sim('booth-multiplier', {
    title: 'Booth’s algorithm: signed multiplication step by step',
    kind: 'animation',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Watch Booth’s algorithm multiply two two’s-complement numbers: the registers A, Q, Q₋₁ and M, the bit pair it examines, the addition or subtraction it chooses and the arithmetic shift, one step at a time.',
    howto:
      '* Choose the word length n and the two signed numbers: the **multiplicand M** and the **multiplier Q**.\n' +
      '* Press **Step ▶** (or ▶ to run). Each cycle has three steps: **examine** the pair $Q_0Q_{-1}$, **add or subtract** M (10 → A − M, 01 → A + M, 00 or 11 → nothing) and **shift** A, Q, $Q_{-1}$ one place right, copying the sign bit of A.\n' +
      '* After n cycles the product is in **A:Q** (2n bits). The log lists every step, as you would write it on paper.\n' +
      '* Try a multiplier with a long run of 1s, such as 0111 1100: Booth needs only two operations for the whole run.\n' +
      '* The multiplicand stops one short of the most negative number (−7 for 4 bits, not −8): −M would not fit in the n-bit register A. Real multipliers give A one more bit.',
    defaults: { n: 4, M: 5, Q: -3, autorun: false },
    create(root, params, ctx) {
      N.css();
      const clampN = (v) => ([4, 6, 8].includes(Number(v)) ? Number(v) : 4);
      let n = clampN(params.n);
      const rangeM = () => N.boothRange(n);
      const rangeQ = () => [-(2 ** (n - 1)), 2 ** (n - 1) - 1];
      const clamp = (v, r) => Math.max(r[0], Math.min(r[1], Math.round(Number(v) || 0)));
      let M = clamp(params.M, rangeM());
      let Qv = clamp(params.Q, rangeQ());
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

      function build() {
        R = N.booth(M, Qv, n);
        frames = [{ phase: 'load', k: 0, regs: Object.assign({}, R.init) }];
        rows = [{ at: 0, step: 'load', pair: '—', what: 'A ← 0, Q ← ' + sgn(Qv) + ', Q₋₁ ← 0', regs: R.init }];
        R.cycles.forEach((c) => {
          const cnt = n - c.k + 1;
          frames.push({ phase: 'examine', k: c.k, c, regs: { A: c.before.A, Q: c.before.Q, q1: c.before.q1, count: cnt } });
          frames.push({ phase: 'op', k: c.k, c, regs: { A: c.afterOp.A, Q: c.afterOp.Q, q1: c.afterOp.q1, count: cnt } });
          frames.push({ phase: 'shift', k: c.k, c, regs: Object.assign({}, c.after) });
          if (c.op !== 'none') rows.push({ at: frames.length - 2, step: String(c.k), pair: c.pair, what: ACTION[c.pair].short, regs: Object.assign({ count: cnt }, c.afterOp) });
          rows.push({ at: frames.length - 1, step: c.op === 'none' ? String(c.k) : '', pair: c.op === 'none' ? c.pair : '', what: c.op === 'none' ? 'shift only' : 'shift right', regs: c.after, shift: true });
        });
        cur = Math.min(cur, frames.length - 1);
      }

      build();

      /* ---------------- geometry (design units, scaled to the canvas width) */
      const DW = 800;
      const DH = 400;
      const heightFor = (w) => DH * Math.min(1.15, (w - 6) / DW) + 4;
      const c = ctx.canvas({ parent: cvWrap, height: (w) => heightFor(Math.max(200, w || 600)) });
      const g = c.g;

      function lay() {
        const cw = n === 8 ? 30 : n === 6 ? 35 : 42;
        const ch = 38;
        const xA = 56;
        const xQ = xA + n * cw + 22;
        const xq = xQ + n * cw + 22;
        return { cw, ch, xA, xQ, xq, yM: 44, yR: 132 };
      }

      function draw() {
        const t = ctx.theme();
        c.clear();
        const s = Math.min(1.15, (c.W - 6) / DW);
        g.save();
        g.translate((c.W - DW * s) / 2, 2);
        g.scale(s, s);
        const L = lay();
        const { cw, ch, xA, xQ, xq, yM, yR } = L;
        const fr = frames[cur];
        const r = fr.regs;
        const done = cur === frames.length - 1;
        const f = anim ? Math.min(1, anim.t) : 1;
        const lbl = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 12.5, color: t.muted, bold: true }, o));

        // M and −M
        lbl('M', xA - 12, yM + ch / 2, { align: 'right', size: 14, color: t.ink });
        N.cells(g, xA, yM, N.bits(M, n), { cw, ch, color: t.analog });
        lbl('multiplicand = ' + sgn(M) + '      −M = ' + N.bits(-M, n), xA + n * cw + 18, yM + ch / 2, { color: t.muted, bold: false, size: 13 });

        // register titles
        lbl('A', xA + (n * cw) / 2, yR - 22, { align: 'center', size: 13.5, color: t.ink });
        lbl('Q (multiplier ' + sgn(Qv) + ')', xQ + (n * cw) / 2, yR - 22, { align: 'center', size: 12.5, color: t.ink });
        lbl('Q_{−1}', xq + cw / 2, yR - 22, { align: 'center', size: 13, color: t.ink });

        // registers (a right shift slides the contents in from the left)
        const sliding = anim && anim.kind === 'shift' && f < 1;
        const opFlash = anim && anim.kind === 'op' && f < 1;
        const showPair = fr.phase === 'examine' || fr.phase === 'op';
        N.cells(g, xA, yR, N.bits(r.A, n), { cw, ch, color: t.digital, slide: sliding ? -1 : 0, f, stroke: opFlash ? t.accent : null });
        N.cells(g, xQ, yR, N.bits(r.Q, n), { cw, ch, color: t.digital, slide: sliding ? -1 : 0, f, hi: showPair ? [n - 1] : [] });
        N.cells(g, xq, yR, String(r.q1), { cw, ch, color: t.digital, slide: sliding ? -1 : 0, f, hi: showPair ? [0] : [] });
        lbl('= ' + sgn(N.sval(r.A, n)), xA + (n * cw) / 2, yR + ch + 18, { align: 'center', size: 12, bold: false, mono: true });
        if (fr.phase === 'shift' && fr.k) {
          // the sign bit is copied into the new MSB of A
          const x0 = xA + cw / 2;
          D.arrow(g, x0 - 22, yR - 30, x0 - 4, yR - 6, { color: t.accent, width: 1.8, head: 7 });
          lbl('sign copied', x0 - 26, yR - 36, { align: 'left', size: 11, color: t.accent });
        }
        // the examined pair
        if (showPair) {
          const px = xQ + (n - 1) * cw - 6;
          const pw = xq + cw + 6 - px;
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 2;
          g.setLineDash([5, 4]);
          D.roundRect(g, px, yR - 8, pw, ch + 16, 9);
          g.stroke();
          g.restore();
          K.tag(g, 'Q₀Q₋₁ = ' + fr.c.pair, px + pw / 2, yR + ch + 22, t.accent, { align: 'center', size: 12 });
        }
        // counter
        const kx = DW - 112;
        K.panel(g, kx, yR - 4, 96, ch + 8, { r: 8, fill: t.panel, stroke: t.ink, lw: 1.4 });
        D.label(g, String(r.count), kx + 48, yR + ch / 2 + 0.5, { align: 'center', size: 16, bold: true, mono: true });
        lbl('count', kx + 48, yR - 22, { align: 'center', color: t.ink, size: 12.5 });

        // rule table
        const tx = 24;
        const ty = 218;
        const rw = 400;
        const rh = 24;
        K.panel(g, tx, ty, rw, rh * 5 + 34, { r: 10, fill: K.rgba(t.panel, 0.55), stroke: t.line });
        lbl('Rule: look at Q₀ Q₋₁', tx + 12, ty + 15, { size: 12 });
        ['00', '01', '10', '11'].forEach((p, i) => {
          const y = ty + 30 + i * rh;
          const on = showPair && fr.c.pair === p;
          if (on) {
            D.roundRect(g, tx + 6, y, rw - 12, rh - 2, 6);
            g.fillStyle = K.rgba(t.accent, t.dark ? 0.26 : 0.14);
            g.fill();
          }
          D.label(g, p[0] + ' ' + p[1], tx + 18, y + rh / 2, { size: 13, mono: true, bold: true, color: on ? t.accent : t.ink });
          D.label(g, ACTION[p].short, tx + 64, y + rh / 2, { size: 12.5, bold: on, color: on ? t.accent : t.ink });
          D.label(g, '(' + ACTION[p].why + ')', tx + 200, y + rh / 2, { size: 11.5, color: t.muted });
        });
        const sy = ty + 30 + 4 * rh;
        const shOn = fr.phase === 'shift' && fr.k > 0;
        if (shOn) {
          D.roundRect(g, tx + 6, sy, rw - 12, rh - 2, 6);
          g.fillStyle = K.rgba(t.accent, t.dark ? 0.26 : 0.14);
          g.fill();
        }
        D.label(g, 'then shift A, Q, Q₋₁ right (copy the sign); count − 1', tx + 18, sy + rh / 2, { size: 12, bold: shOn, color: shOn ? t.accent : t.ink });

        // working panel
        const wx = 444;
        const ww = DW - wx - 16;
        K.panel(g, wx, ty, ww, rh * 5 + 34, { r: 10, fill: K.rgba(t.panel, 0.55), stroke: t.line });
        const mono = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 14, mono: true, bold: true, color: t.ink }, o));
        const head = (txt) => lbl(txt, wx + 12, ty + 15, { size: 12 });
        const c0 = fr.c;
        if (fr.phase === 'load') {
          head('Load');
          mono('A   ← ' + N.bits(0, n), wx + 16, ty + 44);
          mono('Q   ← ' + N.bits(Qv, n), wx + 16, ty + 68);
          mono('Q₋₁ ← 0', wx + 16, ty + 92);
          mono('count ← ' + n, wx + 16, ty + 116);
          D.label(g, 'Press Step ▶ to examine the first pair.', wx + 16, ty + 146, { size: 12, color: t.muted });
        } else if (fr.phase === 'examine') {
          head('Cycle ' + fr.k + ' of ' + n + ': examine');
          D.label(g, 'Q₀ = ' + c0.pair[0] + ',  Q₋₁ = ' + c0.pair[1], wx + 16, ty + 46, { size: 14, mono: true, bold: true, color: t.accent });
          D.label(g, ACTION[c0.pair].why + ',', wx + 16, ty + 76, { size: 13 });
          D.label(g, c0.op === 'none' ? 'so A is left alone.' : 'so the next step is ' + ACTION[c0.pair].short + '.', wx + 16, ty + 98, { size: 13 });
        } else if (fr.phase === 'op') {
          head('Cycle ' + fr.k + ' of ' + n + ': ' + (c0.op === 'none' ? 'no arithmetic' : c0.op === 'add' ? 'add M' : 'subtract M'));
          if (c0.op === 'none') {
            mono('A = ' + N.bits(c0.before.A, n), wx + 16, ty + 50);
            D.label(g, 'stays as it is.', wx + 16, ty + 80, { size: 13 });
          } else {
            const xr = wx + 130;
            mono('A', wx + 20, ty + 48, { color: t.muted });
            mono(N.bits(c0.before.A, n), xr, ty + 48);
            mono('(' + sgn(N.sval(c0.before.A, n)) + ')', xr + n * 10 + 18, ty + 48, { color: t.muted, bold: false, size: 12.5 });
            mono(c0.op === 'add' ? '+ M' : '+ (−M)', wx + 20, ty + 74, { color: t.muted });
            mono(N.bits(c0.op === 'add' ? M : -M, n), xr, ty + 74);
            mono('(' + sgn(c0.op === 'add' ? M : -M) + ')', xr + n * 10 + 18, ty + 74, { color: t.muted, bold: false, size: 12.5 });
            g.save();
            g.strokeStyle = t.ink;
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(wx + 16, ty + 89);
            g.lineTo(xr + n * 10 + 6, ty + 89);
            g.stroke();
            g.restore();
            mono('A', wx + 20, ty + 104, { color: t.accent });
            mono(N.bits(c0.afterOp.A, n), xr, ty + 104, { color: t.accent });
            mono('(' + sgn(N.sval(c0.afterOp.A, n)) + ')', xr + n * 10 + 18, ty + 104, { color: t.accent, bold: false, size: 12.5 });
            D.label(g, 'A carry out of the MSB is dropped.', wx + 16, ty + 136, { size: 11.5, color: t.muted });
          }
        } else {
          const b = c0.afterOp;
          const a = c0.after;
          head(done ? 'Cycle ' + fr.k + ': shift — finished' : 'Cycle ' + fr.k + ' of ' + n + ': arithmetic shift right');
          mono('before ' + N.bits(b.A, n) + ' ' + N.bits(b.Q, n) + ' ' + b.q1, wx + 16, ty + 46, { size: 13.5, bold: false });
          mono('after  ' + N.bits(a.A, n) + ' ' + N.bits(a.Q, n) + ' ' + a.q1, wx + 16, ty + 70, { size: 13.5 });
          if (done) {
            const ok = R.product === M * Qv;
            D.label(g, 'Product A:Q = ' + N.nib(R.productBits), wx + 16, ty + 104, { size: 13.5, mono: true, bold: true, color: t.good });
            D.label(g, '= ' + sgn(R.product) + '  (' + sgn(M) + ' × ' + sgn(Qv) + ')' + (ok ? '  ✓' : ''), wx + 16, ty + 128, { size: 13.5, mono: true, bold: true, color: ok ? t.good : t.bad });
          } else D.label(g, 'count = ' + a.count + ' → ' + a.count + ' more cycle' + (a.count === 1 ? '' : 's'), wx + 16, ty + 104, { size: 13, color: t.muted });
        }
        // progress
        const ops = R.cycles.filter((q, i) => q.op !== 'none' && 3 * i + 2 <= cur).length;
        D.label(g, 'step ' + cur + ' of ' + (frames.length - 1) + '   ·   additions/subtractions so far: ' + ops, 24, DH - 12, { size: 12, color: t.muted });
        g.restore();

        narrate();
        renderLog();
      }

      function narrate() {
        const fr = frames[cur];
        const c0 = fr.c;
        let md;
        if (fr.phase === 'load') md = '**Load.** A ← 0, Q ← the multiplier ' + sgn(Qv) + ' = `' + N.bits(Qv, n) + '`, $Q_{-1}$ ← 0 and count ← ' + n + '. M holds the multiplicand ' + sgn(M) + ' = `' + N.bits(M, n) + '`.';
        else if (fr.phase === 'examine') md = '**Cycle ' + fr.k + ', examine.** $Q_0Q_{-1}$ = **' + c0.pair + '**: ' + ACTION[c0.pair].why + ', so ' + (c0.op === 'none' ? 'no addition or subtraction is needed.' : 'Booth will **' + (c0.op === 'add' ? 'add' : 'subtract') + ' M**.');
        else if (fr.phase === 'op') md = c0.op === 'none' ? '**Cycle ' + fr.k + '.** Nothing to add: A stays `' + N.bits(c0.before.A, n) + '`.' : '**Cycle ' + fr.k + ', ' + ACTION[c0.pair].short + '.** `' + N.bits(c0.before.A, n) + '` + `' + N.bits(c0.op === 'add' ? M : -M, n) + '` = `' + N.bits(c0.afterOp.A, n) + '` (' + sgn(N.sval(c0.afterOp.A, n)) + ')' + (c0.op === 'sub' ? ': subtracting M means adding its two’s complement.' : '.');
        else {
          md = '**Cycle ' + fr.k + ', shift.** A, Q and $Q_{-1}$ move one place right as one long register. The sign bit of A (' + (c0.afterOp.A >= 2 ** (n - 1) ? 1 : 0) + ') is copied, $Q_0$ drops into $Q_{-1}$ and count becomes ' + c0.after.count + '.';
          if (cur === frames.length - 1) {
            const nOps = R.cycles.filter((q) => q.op !== 'none').length;
            md += ' **Done:** A:Q = `' + N.nib(R.productBits) + '` = **' + sgn(R.product) + '** = ' + sgn(M) + ' × ' + sgn(Qv) + '. Booth used ' + nOps + ' addition' + (nOps === 1 ? '' : 's') + '/subtraction' + (nOps === 1 ? '' : 's') + '.';
          }
        }
        say(md);
      }

      function renderLog() {
        let html = '<h4>Register log</h4><table class="n2-log"><thead><tr><th>cycle</th><th>Q₀Q₋₁</th><th>operation</th><th>A</th><th>Q</th><th>Q₋₁</th><th>count</th></tr></thead><tbody>';
        const shown = rows.filter((x) => x.at <= cur);
        shown.forEach((x, i) => {
          const cls = [i === shown.length - 1 ? 'cur' : '', x.step && x.step !== 'load' && i ? 'sep' : ''].filter(Boolean).join(' ');
          html += '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(x.step) + '</td><td>' + esc(x.pair) + '</td><td class="op">' + esc(x.what) + '</td><td>' + N.bits(x.regs.A, n) + '</td><td>' + N.bits(x.regs.Q, n) + '</td><td>' + x.regs.q1 + '</td><td>' + (x.regs.count != null ? x.regs.count : '') + '</td></tr>';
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
          else if (ph === 'op' && frames[cur].c.op !== 'none') anim = { kind: 'op', t: 0 };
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
      ctx.playbar(loop, {
        stepDt: PERIOD,
        restartPauses: true,
        reset: () => {
          tc = 0;
          go(0);
        },
      });

      // a manual step still animates while the clock is stopped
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
      const gi = ctx.group('Numbers');
      const fmtV = (v) => sgn(v) + ' = ' + N.bits(v, n);
      const segN = ctx.segmented({ label: 'Bits n', options: [[4, '4'], [6, '6'], [8, '8']], value: n, group: gi, onChange: (v) => setN(Number(v)) });
      const slM = ctx.slider({ label: 'Multiplicand M', min: rangeM()[0], max: rangeM()[1], step: 1, value: M, group: gi, fmt: fmtV, onInput: (v) => setMQ(v, Qv) });
      const slQ = ctx.slider({ label: 'Multiplier Q', min: rangeQ()[0], max: rangeQ()[1], step: 1, value: Qv, group: gi, fmt: fmtV, onInput: (v) => setMQ(M, v) });
      const gc = ctx.group('Steps');
      ctx.button('◀ Back', () => {
        loop.pause();
        go(cur - 1);
      }, '', null, gc);
      ctx.button('Step ▶', () => {
        loop.pause();
        tc = 0;
        go(cur + 1, true);
      }, 'primary', null, gc);
      ctx.button('Finish', () => {
        loop.pause();
        go(frames.length - 1);
      }, '', null, gc);
      ctx.button('Reset', () => {
        loop.pause();
        go(0);
      }, '', null, gc);

      function setN(v) {
        n = clampN(v);
        segN.set(n);
        M = clamp(M, rangeM());
        Qv = clamp(Qv, rangeQ());
        slM.input.min = rangeM()[0];
        slM.input.max = rangeM()[1];
        slQ.input.min = rangeQ()[0];
        slQ.input.max = rangeQ()[1];
        slM.set(M);
        slQ.set(Qv);
        cur = 0;
        build();
        loop.pause();
        go(0);
      }
      function setMQ(m, q) {
        M = clamp(m, rangeM());
        Qv = clamp(q, rangeQ());
        cur = 0;
        build();
        loop.pause();
        go(0);
      }

      const api = {
        state() {
          const fr = frames[cur];
          const r = fr.regs;
          const done = cur === frames.length - 1;
          const pair = fr.c ? fr.c.pair : null;
          const upto = R.cycles.filter((q, i) => 3 * i + 2 <= cur);
          return {
            n, M, Q: Qv, frame: cur, frames: frames.length, cycle: fr.k, phase: fr.phase, done,
            A: N.sval(r.A, n), aBits: N.bits(r.A, n), qBits: N.bits(r.Q, n), q1: r.q1, count: r.count,
            pair, action: fr.c ? fr.c.op : null,
            adds: upto.filter((q) => q.op === 'add').length, subs: upto.filter((q) => q.op === 'sub').length,
            opsTotal: R.cycles.filter((q) => q.op !== 'none').length,
            product: done ? R.product : null, productBits: done ? R.productBits : null,
            expected: M * Qv, correct: done && R.product === M * Qv,
          };
        },
        set(p) {
          loop.pause();
          if (p.n != null && clampN(p.n) !== n) setN(p.n);
          if (p.M != null || p.Q != null) {
            M = clamp(p.M != null ? p.M : M, rangeM());
            Qv = clamp(p.Q != null ? p.Q : Qv, rangeQ());
            slM.set(M);
            slQ.set(Qv);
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
