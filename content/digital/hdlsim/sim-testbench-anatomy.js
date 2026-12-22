/* Sim: testbench-anatomy (animation) — what the parts of a testbench do while a simulation runs.
 * A clock generator and a stimulus process drive a 4-bit counter (the DUT); a checker keeps its own
 * model of the count and compares it with the DUT on every falling clock edge; a report box counts
 * checks and errors. The waveform underneath is drawn as simulated time advances. A switch puts a bug
 * into the DUT so the learner can watch the checker catch it.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const END = 250; // ns
  const NSPS = 14; // simulated ns per real second at speed 1

  /** The whole run, one entry per ns: {clk, rst, en, count, exp, check:null|'ok'|'bad'}. */
  function simulate(bug) {
    const out = [];
    let count = null, exp = 0, checks = 0, errors = 0;
    for (let t = 0; t <= END; t++) {
      const clk = Math.floor(t / 5) % 2; // rises at 5, 15, 25 …
      const rst = t < 20 ? 1 : 0;
      const en = t >= 20 && (t < 120 || t >= 150) ? 1 : 0;
      let check = null;
      if (t % 10 === 5) {
        // rising edge: the DUT and the checker's model both update
        if (rst) { count = 0; exp = 0; }
        else if (en) {
          count = count === 9 && bug ? 11 : (count + 1) % 16;
          exp = (exp + 1) % 16;
        }
      }
      if (t % 10 === 0 && t >= 10) {
        checks++;
        check = count === exp ? 'ok' : 'bad';
        if (check === 'bad') errors++;
      }
      out.push({ clk, rst, en, count, exp, check, checks, errors });
    }
    return out;
  }
  const PHASES = [
    [0, 'Reset: the stimulus holds **rst = 1** for two clock edges. Before the first rising edge the count is still unknown (shown red); the reset clears it to 0.'],
    [20, 'Counting: the stimulus sets **en = 1** halfway between two rising edges, so the inputs are steady when the DUT samples them. From now on the checker compares the DUT with its own model on every falling edge.'],
    [120, 'Hold: **en = 0** for three cycles. A correct counter keeps its value; the checker’s model holds too.'],
    [150, 'Counting again: the count passes 15 and **wraps around to 0**, just as a 4-bit register must.'],
    [END, 'Finished. A self-checking testbench ends with a summary: how many checks were made and how many failed. Zero errors is the only result you want to see.'],
  ];

  EL.sim('testbench-anatomy', {
    title: 'Inside a testbench: stimulus, DUT and checker',
    kind: 'animation',
    category: 'digital',
    subcategory: 'hdl-fpga',
    description: 'Watch a self-checking testbench at work. A clock generator and a stimulus process drive a 4-bit counter, the design under test. A checker keeps its own model of the count and compares it with the DUT on every falling clock edge, and a report counts the checks and the errors while the waveform is drawn underneath.',
    howto:
      '* Press **play** and watch simulated time advance. Wires light up when their value changes; the waveform below records every signal.\n' +
      '* The **checker** compares the DUT’s count with its own expected value halfway through every clock cycle (on the falling edge), when nothing is changing. A green check mark is a pass, a red cross a failure.\n' +
      '* Turn on **Bug in the DUT**: the counter now jumps from 9 to 11. Watch the checker flag the mistake at once, and keep flagging it, because the expected value and the DUT never agree again.\n' +
      '* **Step** moves on half a clock period at a time; the restart button begins the run again.',
    defaults: { bug: false },
    create(root, params, ctx) {
      let bug = !!params.bug;
      let run = simulate(bug);
      let t = 0; // ns (fractional while animating)
      let lastPhase = -1;
      const c = ctx.canvas({ height: (w) => (w < 560 ? 536 : 400) });
      const g = c.g;
      const tOut = ctx.readout('Time', { value: '0 ns' });
      const chOut = ctx.readout('Checks');
      const erOut = ctx.readout('Errors');
      const loop = ctx.loop((dt) => {
        t = Math.min(END, t + dt * NSPS);
        if (t >= END) loop.pause();
        draw();
      }, { autoplay: true });
      ctx.playbar(loop, { stepDt: 5 / NSPS, reset: () => { t = 0; lastPhase = -1; draw(); } });
      const bugTg = ctx.toggle({ label: 'Bug in the DUT', value: bug, onChange: (v) => { bug = v; run = simulate(bug); lastPhase = -1; draw(); } });
      c.onResize(() => draw());

      const cur = () => run[Math.min(END, Math.floor(t + 1e-6))];
      function layout(W) {
        if (W < 560) {
          const hw = W / 2 - 10;
          return {
            narrow: true, top: 356,
            cg: { x: 6, y: 14, w: hw, h: 64 }, st: { x: W / 2 + 4, y: 14, w: hw, h: 64 },
            dut: { x: W * 0.22, y: 122, w: W * 0.56, h: 88 },
            ck: { x: 6, y: 246, w: hw, h: 80 }, rep: { x: W / 2 + 4, y: 246, w: hw, h: 80 },
          };
        }
        return {
          narrow: false, top: 226,
          cg: { x: W * 0.03, y: 22, w: W * 0.2, h: 62 }, st: { x: W * 0.03, y: 126, w: W * 0.2, h: 70 },
          dut: { x: W * 0.38, y: 52, w: W * 0.22, h: 118 },
          ck: { x: W * 0.75, y: 30, w: W * 0.22, h: 96 }, rep: { x: W * 0.75, y: 140, w: W * 0.22, h: 56 },
        };
      }
      function rr(x, y, w, hh, r) {
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + hh, r);
        g.arcTo(x + w, y + hh, x, y + hh, r);
        g.arcTo(x, y + hh, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();
      }
      function boxDraw(b, title, lines, th, color, glow) {
        rr(b.x, b.y, b.w, b.h, 9);
        g.fillStyle = th.panel;
        g.fill();
        g.lineWidth = glow ? 2.5 : 1.5;
        g.strokeStyle = color;
        g.stroke();
        g.fillStyle = color;
        g.textAlign = 'left';
        g.textBaseline = 'top';
        g.font = '700 12.5px ' + th.font;
        g.fillText(fit(title, b.w - 16), b.x + 8, b.y + 7);
        g.fillStyle = th.ink;
        g.font = '500 11.5px ' + th.font;
        lines.forEach((l, k) => g.fillText(fit(l, b.w - 16), b.x + 8, b.y + 26 + k * 16));
      }
      function fit(s, w) {
        if (g.measureText(s).width <= w) return s;
        while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1);
        return s + '…';
      }
      function wire(pts, th, on, label, bus, flash) {
        g.lineWidth = bus ? 3.5 : 2;
        g.strokeStyle = on == null ? th.bad : on ? th.high : th.low;
        if (bus) g.strokeStyle = on == null ? th.bad : th.digital;
        g.beginPath();
        pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        // arrow head at the end
        const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 2];
        const a = Math.atan2(y1 - y0, x1 - x0);
        g.fillStyle = g.strokeStyle;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x1 - 8 * Math.cos(a - 0.45), y1 - 8 * Math.sin(a - 0.45));
        g.lineTo(x1 - 8 * Math.cos(a + 0.45), y1 - 8 * Math.sin(a + 0.45));
        g.closePath();
        g.fill();
        if (flash > 0) {
          // a pulse traveling along the wire just after a change
          const total = pts.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0), 0);
          let d = total * (1 - flash);
          for (let k = 1; k < pts.length; k++) {
            const L = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
            if (d <= L) {
              const f = L ? d / L : 0;
              g.fillStyle = th.accent;
              g.beginPath();
              g.arc(pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f, 5, 0, 7);
              g.fill();
              break;
            }
            d -= L;
          }
        }
        if (label) {
          g.font = '600 11px ' + th.mono;
          g.fillStyle = th.ink;
          g.textAlign = label.align || 'left';
          g.textBaseline = 'bottom';
          g.fillText(label.text, label.x, label.y);
        }
      }
      /** How recently (0…1) did a value change: 1 just changed, 0 long ago. */
      function recent(key) {
        const now = Math.floor(t + 1e-6);
        for (let k = 0; k <= 3; k++) {
          const a = run[now - k], b = run[now - k - 1];
          if (!a || !b) break;
          if (a[key] !== b[key]) return Math.max(0, 1 - (t - (now - k)) / 4);
        }
        return 0;
      }
      const v = (x) => (x == null ? 'X' : String(x));

      function draw() {
        const th = ctx.theme();
        const W = c.W, Hh = c.H;
        c.clear(th.simBg);
        const L = layout(W);
        const s = cur();
        const { cg, st, dut, ck, rep } = L;
        // the testbench boundary
        g.save();
        g.setLineDash([5, 5]);
        g.strokeStyle = th.muted;
        g.lineWidth = 1;
        rr(2, 4, W - 4, L.top - 10, 12);
        g.stroke();
        g.restore();
        g.fillStyle = th.muted;
        g.font = '600 10.5px ' + th.font;
        g.textAlign = 'right';
        g.textBaseline = 'bottom';
        g.fillText('testbench (no ports)', W - 12, L.top - 9);

        // wires
        const clkOn = !!s.clk;
        let clkPts, clkPts2, stimPts, stimPts2, cntPts;
        if (!L.narrow) {
          const mx = (cg.x + cg.w + dut.x) / 2;
          clkPts = [[cg.x + cg.w, cg.y + cg.h / 2], [mx, cg.y + cg.h / 2], [mx, dut.y + 24], [dut.x, dut.y + 24]];
          clkPts2 = [[mx, cg.y + cg.h / 2], [mx, 14], [ck.x - 22, 14], [ck.x - 22, ck.y + 22], [ck.x, ck.y + 22]];
          const sy = st.y + st.h / 2;
          stimPts = [[st.x + st.w, sy], [mx + 12, sy], [mx + 12, dut.y + dut.h - 26], [dut.x, dut.y + dut.h - 26]];
          stimPts2 = [[mx + 12, sy], [mx + 12, L.top - 22], [ck.x - 36, L.top - 22], [ck.x - 36, ck.y + ck.h - 14], [ck.x, ck.y + ck.h - 14]];
          cntPts = [[dut.x + dut.w, ck.y + 48], [ck.x, ck.y + 48]];
        } else {
          clkPts = [[cg.x + cg.w / 2, cg.y + cg.h], [cg.x + cg.w / 2, dut.y - 20], [dut.x + 24, dut.y - 20], [dut.x + 24, dut.y]];
          clkPts2 = [[cg.x + 14, cg.y + cg.h], [cg.x + 14, ck.y]];
          stimPts = [[st.x + st.w / 2, st.y + st.h], [st.x + st.w / 2, dut.y - 20 + 8], [dut.x + dut.w - 24, dut.y - 12], [dut.x + dut.w - 24, dut.y]];
          stimPts2 = [[st.x + st.w - 14, st.y + st.h], [st.x + st.w - 14, ck.y - 14], [ck.x + ck.w - 14, ck.y - 14], [ck.x + ck.w - 14, ck.y]];
          cntPts = [[dut.x + dut.w / 2, dut.y + dut.h], [dut.x + dut.w / 2, ck.y - 26], [ck.x + ck.w / 2, ck.y - 26], [ck.x + ck.w / 2, ck.y]];
        }
        const fc = recent('clk'), fs = Math.max(recent('rst'), recent('en')), fn = recent('count');
        wire(clkPts2, th, clkOn, null, false, 0);
        wire(clkPts, th, clkOn, null, false, fc);
        wire(stimPts2, th, true, null, true, 0);
        wire(stimPts, th, true, { text: 'rst=' + s.rst + ' en=' + s.en, x: L.narrow ? st.x + st.w / 2 - 6 : st.x + st.w + 6, y: L.narrow ? st.y + st.h + 18 : st.y + st.h / 2 - 4, align: L.narrow ? 'right' : 'left' }, true, fs);
        wire(cntPts, th, s.count == null ? null : true, { text: 'count=' + v(s.count), x: L.narrow ? dut.x + dut.w / 2 + 6 : dut.x + dut.w + 6, y: L.narrow ? dut.y + dut.h + 18 : ck.y + 44 }, true, fn);
        g.font = '600 11px ' + th.mono;
        g.fillStyle = th.ink;
        g.textAlign = 'left';
        g.textBaseline = 'bottom';
        g.fillText('clk=' + s.clk, L.narrow ? cg.x + cg.w / 2 + 6 : cg.x + cg.w + 6, L.narrow ? cg.y + cg.h + 18 : cg.y + cg.h / 2 - 4);

        // boxes
        const phase = t < 20 ? 'reset' : t < 120 ? 'count' : t < 150 ? 'hold' : t < END ? 'count again' : 'done';
        boxDraw(cg, 'Clock generator', ['toggles clk every 5 ns', 'period 10 ns = 100 MHz'], th, th.digital, fc > 0.6);
        boxDraw(st, 'Stimulus', ['now: ' + phase, 'drives rst and en'], th, th.digital, fs > 0.6);
        const dutCol = bug ? th.warn : th.accent;
        boxDraw(dut, 'DUT: 4-bit counter', [bug ? 'has a bug (9 → 11)' : 'design under test'], th, dutCol, fn > 0.6);
        g.font = '700 ' + (L.narrow ? 26 : 32) + 'px ' + th.mono;
        g.fillStyle = s.count == null ? th.bad : th.ink;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(s.count == null ? 'X' : String(s.count), dut.x + dut.w / 2, dut.y + dut.h - (L.narrow ? 24 : 36));
        // checker: show the most recent comparison
        let last = null;
        for (let k = Math.floor(t + 1e-6); k >= 0; k--) if (run[k].check) { last = { k, r: run[k] }; break; }
        const freshCheck = last && t - last.k < 4;
        boxDraw(ck, 'Checker', ['expected = ' + s.exp, last ? 'at ' + last.k + ' ns: ' + v(last.r.count) + (last.r.check === 'ok' ? ' = ' : ' ≠ ') + last.r.exp : 'checks on falling edges'], th, last && last.r.check === 'bad' ? th.bad : th.good, freshCheck);
        if (last) {
          const cx = ck.x + ck.w - 18, cy = ck.y + ck.h - 18;
          g.lineWidth = 3;
          g.strokeStyle = last.r.check === 'ok' ? th.good : th.bad;
          g.globalAlpha = freshCheck ? 1 : 0.45;
          g.beginPath();
          if (last.r.check === 'ok') { g.moveTo(cx - 7, cy); g.lineTo(cx - 2, cy + 5); g.lineTo(cx + 8, cy - 6); }
          else { g.moveTo(cx - 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.moveTo(cx + 6, cy - 6); g.lineTo(cx - 6, cy + 6); }
          g.stroke();
          g.globalAlpha = 1;
        }
        boxDraw(rep, 'Report', [s.checks + ' checks, ' + s.errors + ' errors', t >= END ? (s.errors ? 'TEST FAILED' : 'TEST PASSED') : 'running…'], th, s.errors ? th.bad : th.muted, t >= END);

        // waveform strip
        const y0 = L.top + 8, rowH = L.narrow ? 26 : 25, lw = L.narrow ? 64 : 80;
        const x0 = lw, x1 = W - 10;
        const X = (tt) => x0 + ((x1 - x0) * tt) / END;
        const rowsW = [['clk', 'clk'], ['rst', 'rst'], ['en', 'en'], ['count', 'count'], ['expected', 'exp'], ['check', 'check']];
        g.font = '500 10px ' + th.mono;
        g.fillStyle = th.muted;
        g.textAlign = 'center';
        g.textBaseline = 'top';
        for (let k = 0; k <= END; k += 50) {
          g.fillText(String(k), X(k), y0);
          g.strokeStyle = th.grid;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(Math.round(X(k)) + 0.5, y0 + 12);
          g.lineTo(Math.round(X(k)) + 0.5, y0 + 14 + rowsW.length * rowH);
          g.stroke();
        }
        g.textAlign = 'right';
        g.fillText('ns', x0 - 6, y0);
        const tn = Math.floor(t + 1e-6);
        rowsW.forEach(([name, key], r) => {
          const top = y0 + 16 + r * rowH, bot = top + rowH - 8, mid = (top + bot) / 2;
          g.font = '600 11px ' + th.font;
          g.fillStyle = th.ink;
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.fillText(name, 6, mid);
          if (key === 'check') {
            for (let k = 0; k <= tn; k++) {
              const e = run[k];
              if (!e.check) continue;
              g.fillStyle = e.check === 'ok' ? th.good : th.bad;
              g.beginPath();
              g.arc(X(k), mid, 3.2, 0, 7);
              g.fill();
            }
            return;
          }
          const isBus = key === 'count' || key === 'exp';
          let start = 0;
          for (let k = 1; k <= tn + 1; k++) {
            if (k <= tn && run[k][key] === run[start][key]) continue;
            const a = X(start), b = X(Math.min(k, t)), val = run[start][key];
            if (isBus) {
              const unk = val == null;
              g.strokeStyle = unk ? th.bad : th.digital;
              g.fillStyle = unk ? th.bad : th.digital;
              g.lineWidth = 1.2;
              const sl = Math.min(3, (b - a) / 3);
              g.beginPath();
              g.moveTo(a, mid);
              g.lineTo(a + sl, top);
              g.lineTo(b - sl, top);
              g.lineTo(b, mid);
              g.lineTo(b - sl, bot);
              g.lineTo(a + sl, bot);
              g.closePath();
              g.globalAlpha = unk ? 0.25 : 0.1;
              g.fill();
              g.globalAlpha = 1;
              g.stroke();
              if (b - a > 14) {
                g.fillStyle = unk ? th.bad : th.ink;
                g.font = '600 10px ' + th.mono;
                g.textAlign = 'center';
                g.fillText(v(val), (a + b) / 2, mid + 0.5);
              }
            } else {
              const yy = val ? top : bot;
              g.strokeStyle = th.digital;
              g.lineWidth = 1.5;
              if (val) {
                g.fillStyle = th.digital;
                g.globalAlpha = 0.12;
                g.fillRect(a, top, b - a, bot - top);
                g.globalAlpha = 1;
              }
              g.beginPath();
              if (start > 0) { g.moveTo(a, top); g.lineTo(a, bot); }
              g.moveTo(a, yy);
              g.lineTo(b, yy);
              g.stroke();
            }
            start = k;
          }
        });
        // the "now" line
        g.strokeStyle = th.accent;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(X(t), y0 + 12);
        g.lineTo(X(t), y0 + 16 + rowsW.length * rowH);
        g.stroke();

        tOut.set(Math.floor(t) + ' ns');
        chOut.set(String(s.checks));
        erOut.set(String(s.errors));
        let ph = 0;
        PHASES.forEach(([t0], k) => { if (t >= t0) ph = k; });
        if (bug && s.errors && t < END) ph = -2;
        if (ph !== lastPhase) {
          lastPhase = ph;
          ctx.note(ph === -2 ? 'The checker caught the bug: after 9 the DUT shows 11 while the model expects 10. The console of a real testbench would now print a **FAIL** message with the time, and the waveform tells you exactly which clock edge went wrong.' : PHASES[ph][1]);
        }
        ctx.emit({ t: Math.floor(t), count: s.count, expected: s.exp, checks: s.checks, errors: s.errors, bug, done: t >= END, phase });
      }
      draw();
      return {
        state: () => { const s = cur(); return { t: Math.floor(t), count: s.count, expected: s.exp, checks: s.checks, errors: s.errors, bug, done: t >= END }; },
        set(p) {
          if (p.bug != null) { bug = !!p.bug; run = simulate(bug); bugTg.input.checked = bug; lastPhase = -1; }
          if (p.t != null) t = Math.max(0, Math.min(END, Number(p.t)));
          if (p.play) loop.play();
          draw();
        },
      };
    },
  });
})();
