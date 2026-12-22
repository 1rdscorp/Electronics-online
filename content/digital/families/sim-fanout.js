/* Sim: logic-fanout-calc (interactive) — pair a driver family with a load family.
 * Left: the guaranteed output levels of the driver beside the input thresholds of the load, with both
 * noise margins. Middle: the driver and its N load inputs, with the current the output must source
 * (HIGH) or sink (LOW). Right: the two current budgets against I_OH and I_OL, the DC fan-out and a
 * verdict. All figures come from EL.famKit.FAM (worst-case datasheet limits).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const F = EL.famKit;
  const FAM = F.FAM;
  const ORDER = F.FAM_ORDER;
  const UL_H = 40e-6, UL_L = 1.6e-3; // one unit load: a standard 74-series input
  /** Whole number for display; thousands separators only from five digits (4000, 24,000). */
  const whole = (v) => {
    const k = Math.floor(v + 1e-9);
    return k >= 10000 ? k.toLocaleString('en-US') : String(k);
  };

  /** Everything the drawing and state() need for driver d, load l and n inputs. */
  function analyse(dId, lId, n) {
    const d = FAM[dId], l = FAM[lId];
    const fo = F.fanout(d, l);
    const m = F.margins(d, l);
    const IH = n * l.IIH, IL = n * l.IIL;
    const okH = IH <= d.IOH * (1 + 1e-9), okL = IL <= d.IOL * (1 + 1e-9);
    const okLevels = m.H >= -1e-9 && m.L >= -1e-9;
    // a 3.3 V driver may not reach a 5 V CMOS input threshold; a 5 V driver may only feed a 3.3 V
    // input that is 5 V tolerant (LVC is)
    const over = d.vcc > 4 && l.vcc < 4 && !l.tolerant5;
    return {
      d, l, n, fo, m, IH, IL, okH, okL, okLevels, over,
      ok: okH && okL && okLevels && !over,
      cap: n * l.cin,
    };
  }

  EL.sim('logic-fanout-calc', {
    title: 'Fan-out and noise-margin calculator',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Choose the family of the driving gate and of the gates it drives, set the number of inputs, and see both noise margins, the HIGH and LOW current budgets and the DC fan-out — straight from datasheet limits.',
    howto:
      '* Pick a **driver** family and a **load** family, then set how many load inputs hang on the output.\n' +
      '* **Left:** the driver’s guaranteed output levels beside the load’s input thresholds. $NM_H = V_{OH} - V_{IH}$ and $NM_L = V_{IL} - V_{OL}$ must both be positive, or the pair is not compatible at any fan-out.\n' +
      '* **Right:** with the output HIGH the driver **sources** $N \\cdot I_{IH}$; with it LOW it **sinks** $N \\cdot I_{IL}$. Each must stay within $I_{OH}$ or $I_{OL}$. The fan-out is the smaller of the two whole-number ratios.\n' +
      '* Try 74LS driving standard 74, 74HC driving 74LS, standard TTL driving 74HC (and then 74HCT), and 74LVC driving 74HC.\n' +
      '* Levels are worst-case limits: 5 V families at $V_{CC}$ = 4.5 V (CMOS) or 4.75 V (TTL), 74LVC at 3.0 V.',
    defaults: { driver: 'ls', load: 'std', n: 4 },
    create(root, params, ctx) {
      let driver = FAM[params.driver] ? params.driver : 'ls';
      let load = FAM[params.load] ? params.load : 'std';
      let n = Math.max(1, Math.min(40, Math.round(Number(params.n) || 4)));
      let res = analyse(driver, load, n);
      const c = ctx.canvas({ height: (w) => (w >= 700 ? Math.max(340, Math.min(420, w * 0.36)) : Math.round(w * 1.25)) });
      const g = c.g;

      function state() {
        const r = res;
        const q = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
        return {
          driver, load, n,
          fanH: Math.floor(r.fo.high + 1e-9), fanL: Math.floor(r.fo.low + 1e-9), fanout: r.fo.n,
          NMH: q(r.m.H, 3), NML: q(r.m.L, 3),
          IH: q(r.IH * 1e3, 6), IL: q(r.IL * 1e3, 6), IOH: q(r.d.IOH * 1e3), IOL: q(r.d.IOL * 1e3),
          okH: r.okH, okL: r.okL, okLevels: r.okLevels, ok: r.ok, capPF: q(r.cap * 1e12, 2),
        };
      }
      const api = {
        state,
        set(p) {
          if (p.driver != null && FAM[p.driver]) driver = p.driver;
          if (p.load != null && FAM[p.load]) load = p.load;
          if (p.n != null) n = Math.max(1, Math.min(40, Math.round(Number(p.n))));
          sync();
        },
        destroy() {},
      };

      /* ------------------------------------------------------------------ drawing */
      function draw() {
        const T = ctx.theme();
        c.clear();
        const W = c.W, H = c.H;
        const wide = W >= 700;
        const fs = wide ? (W >= 1000 ? 12 : 11) : 11;
        if (wide) {
          const wA = W * 0.29, wB = W * 0.33;
          ladder(T, 10, 8, wA - 10, H - 16, fs);
          circuit(T, wA + 8, 8, wB - 16, H - 16, fs);
          budget(T, wA + wB, 8, W - wA - wB - 10, H - 16, fs);
        } else {
          const h1 = H * 0.36, h2 = H * 0.22;
          ladder(T, 8, 6, W - 16, h1 - 10, fs);
          circuit(T, 8, h1, W - 16, h2 - 6, fs);
          budget(T, 8, h1 + h2, W - 16, H - h1 - h2 - 8, fs);
        }
      }

      /** Driver output levels next to load input thresholds, with the noise margins between. */
      function ladder(T, x, y, w, h, fs) {
        const r = res;
        F.panel(g, x, y, w, h, T, { title: 'LEVELS (WORST CASE)' });
        const yT = y + 52, yB = y + h - 22;
        const Y = (v) => yB - (v / 5) * (yB - yT);
        const ax = x + 30;
        // axis
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(ax, Y(0));
        g.lineTo(ax, Y(5) - 4);
        g.stroke();
        for (let v = 0; v <= 5; v++) {
          g.beginPath();
          g.moveTo(ax - 4, Y(v));
          g.lineTo(ax, Y(v));
          g.stroke();
          D.label(g, v + ' V', ax - 6, Y(v), { size: fs - 2, color: T.muted, align: 'right', mono: true });
        }
        g.restore();
        const bw = Math.max(34, Math.min(70, w * 0.2));
        const xd = ax + 10, xl = x + w - bw - 10;
        const band = (bx, v0, v1, col, a, txt) => {
          g.save();
          g.fillStyle = F.alpha(col, a);
          g.fillRect(bx, Y(v1), bw, Y(v0) - Y(v1));
          g.restore();
          if (txt && Y(v0) - Y(v1) > fs + 2) D.label(g, txt, bx + bw / 2, (Y(v0) + Y(v1)) / 2, { size: fs - 2, align: 'center', bold: true, color: T.ink });
        };
        const hatch = (bx, v0, v1) => {
          g.save();
          g.beginPath();
          g.rect(bx, Y(v1), bw, Y(v0) - Y(v1));
          g.clip();
          g.strokeStyle = F.alpha(T.muted, 0.45);
          g.lineWidth = 1;
          for (let k = -h; k < h; k += 7) {
            g.beginPath();
            g.moveTo(bx + k, Y(v1));
            g.lineTo(bx + k + (Y(v0) - Y(v1)), Y(v0));
            g.stroke();
          }
          g.restore();
        };
        const d = r.d, l = r.l;
        const vd = d.vcc > 4 ? 5 : 3.3, vl = l.vcc > 4 ? 5 : 3.3;
        // driver: guaranteed LOW and HIGH output ranges
        band(xd, 0, d.VOL, T.low, 0.38, 'LOW');
        band(xd, d.VOH, vd, T.high, 0.38, 'HIGH');
        hatch(xd, d.VOL, d.VOH);
        // load: accepted LOW, undefined, accepted HIGH
        band(xl, 0, l.VIL, T.low, 0.38, 'LOW');
        band(xl, l.VIL, l.VIH, T.warn, 0.16, '');
        if (Y(l.VIL) - Y(l.VIH) > 2 * fs) D.label(g, '?', xl + bw / 2, (Y(l.VIL) + Y(l.VIH)) / 2, { size: fs + 2, align: 'center', bold: true, color: T.warn });
        band(xl, l.VIH, vl, T.high, 0.38, 'HIGH');
        if (l.tolerant5 && vl < 5) {
          hatch(xl, vl, 5);
          D.label(g, 'tolerant', xl + bw / 2, (Y(vl) + Y(5)) / 2, { size: fs - 2.5, align: 'center', color: T.muted });
        }
        g.save();
        g.strokeStyle = T.line;
        g.lineWidth = 1.2;
        g.strokeRect(xd, Y(vd), bw, Y(0) - Y(vd));
        g.strokeRect(xl, Y(l.tolerant5 ? 5 : vl), bw, Y(0) - Y(l.tolerant5 ? 5 : vl));
        g.restore();
        D.label(g, 'driver out', xd + bw / 2, yT - 26, { size: fs - 1.5, align: 'center', color: T.muted });
        D.label(g, d.short, xd + bw / 2, yT - 12, { size: fs, align: 'center', bold: true });
        D.label(g, 'load in', xl + bw / 2, yT - 26, { size: fs - 1.5, align: 'center', color: T.muted });
        D.label(g, l.short, xl + bw / 2, yT - 12, { size: fs, align: 'center', bold: true });
        // threshold lines and margins
        const dash = (v, x1, x2, col) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 1.3;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(x1, Y(v));
          g.lineTo(x2, Y(v));
          g.stroke();
          g.restore();
        };
        const gx0 = xd + bw, gx1 = xl;
        dash(d.VOH, gx0, gx1, T.ink);
        dash(l.VIH, gx0, gx1, T.muted);
        dash(d.VOL, gx0, gx1, T.ink);
        dash(l.VIL, gx0, gx1, T.muted);
        const mx = (gx0 + gx1) / 2;
        const mArrow = (v0, v1, val, name, above) => {
          const col = val >= -1e-9 ? T.good : T.bad;
          if (Math.abs(Y(v0) - Y(v1)) > 6) D.arrow(g, mx, Y(v0), mx, Y(v1), { color: col, width: 2, head: 6 });
          const ly = above ? Math.min(Y(v0), Y(v1)) - 9 : Math.max(Y(v0), Y(v1)) + 10;
          D.label(g, name + ' = ' + (val >= 0 ? '' : '−') + Math.abs(val).toFixed(2) + ' V', mx, ly, { size: fs - 1, align: 'center', bold: true, color: col, bg: F.alpha(T.panel, 0.9), pad: 2 });
        };
        mArrow(d.VOH, l.VIH, r.m.H, 'NM_H', true);
        mArrow(d.VOL, l.VIL, r.m.L, 'NM_L', false);
        // small value tags at the bar edges
      }

      /** The driver, the line and the N load inputs, with the two currents. */
      function circuit(T, x, y, w, h, fs) {
        const r = res;
        F.panel(g, x, y, w, h, T, { title: 'CURRENTS' });
        const cy = y + h * 0.5;
        const gw = Math.min(64, w * 0.2), gh = gw * 0.72;
        const gx = x + 16;
        const dg = D.gate(g, 'NAND', gx + 10, cy - gh / 2, gw, gh, {});
        dg.ins.forEach((p) => D.wire(g, [[p[0] - 10, p[1]], p], { color: T.muted }));
        D.label(g, r.d.short, gx + 10 + gw / 2 - 4, cy + gh / 2 + 13, { size: fs - 1, align: 'center', bold: true });
        D.label(g, 'driver', gx + 10 + gw / 2 - 4, cy + gh / 2 + 13 + fs + 1, { size: fs - 2, align: 'center', color: T.muted });
        // loads: up to five symbols
        const lx = x + w - 20 - gw * 0.8;
        const shown = Math.min(r.n, 5);
        const top = y + 40, bot = y + h - 48;
        const step = shown > 1 ? (bot - top) / (shown - 1 + (r.n > 5 ? 1 : 0)) : 0;
        const bus = lx - 18;
        const ys = [];
        for (let i = 0; i < shown; i++) {
          const yy = shown === 1 ? cy : top + i * step + (r.n > 5 && i === shown - 1 ? step : 0);
          ys.push(yy);
          const lgw = gw * 0.62, lgh = lgw * 0.72;
          const lg = D.gate(g, 'NAND', lx, yy - lgh / 2, lgw, lgh, { color: T.muted });
          D.wire(g, [[bus, lg.ins[0][1]], lg.ins[0]], {});
          ys[i] = lg.ins[0][1];
        }
        if (r.n > 5) D.label(g, '⋮', lx + gw * 0.25, top + 4 * step, { size: fs + 4, align: 'center', color: T.muted });
        D.wire(g, [dg.out, [bus, dg.out[1]]], {});
        D.wire(g, [[bus, Math.min(ys[0], dg.out[1])], [bus, Math.max(ys[ys.length - 1], dg.out[1])]], {});
        D.dot(g, bus, dg.out[1], 3);
        D.label(g, 'N = ' + r.n + ' input' + (r.n === 1 ? '' : 's') + ' (' + r.l.short + ')', x + w - 10, y + h - 12, { size: fs - 1, align: 'right', bold: true });
        // the two currents
        const ax0 = dg.out[0] + 8, ax1 = bus - 8;
        const yHi = cy - 26, yLo = cy + 26;
        const colH = r.okH ? T.accent : T.bad, colL = r.okL ? T.accent : T.bad;
        D.arrow(g, ax0, yHi, ax1, yHi, { color: colH, width: 2.2, head: 7 });
        D.arrow(g, ax1, yLo, ax0, yLo, { color: colL, width: 2.2, head: 7 });
        const lxm = (ax0 + ax1) / 2;
        D.label(g, 'output HIGH: sources', lxm, yHi - 22, { size: fs - 2, align: 'center', color: T.muted });
        D.label(g, F.eng(r.IH, 'A'), lxm, yHi - 9, { size: fs, align: 'center', bold: true, mono: true, color: colH });
        D.label(g, F.eng(r.IL, 'A'), lxm, yLo + 11, { size: fs, align: 'center', bold: true, mono: true, color: colL });
        D.label(g, 'output LOW: sinks', lxm, yLo + 24, { size: fs - 2, align: 'center', color: T.muted });
      }

      /** Current budgets, fan-out and verdict. */
      function budget(T, x, y, w, h, fs) {
        const r = res, d = r.d, l = r.l;
        F.panel(g, x, y, w, h, T, { title: 'BUDGET' });
        let yy = y + 34;
        const lh = fs + 5;
        const bar = (label, used, cap, ok, col) => {
          D.label(g, label, x + 12, yy, { size: fs - 0.5, bold: true });
          D.label(g, F.eng(used, 'A') + ' of ' + F.eng(cap, 'A'), x + w - 12, yy, { size: fs - 1, mono: true, align: 'right', color: ok ? T.ink : T.bad });
          yy += 11;
          const bx = x + 12, bw = w - 24, scale = 1.5;
          g.save();
          g.fillStyle = F.alpha(T.line, 0.6);
          D.roundRect(g, bx, yy, bw, 10, 4);
          g.fill();
          g.fillStyle = ok ? col : T.bad;
          D.roundRect(g, bx, yy, Math.max(2, Math.min(1, used / cap / scale) * bw), 10, 4);
          g.fill();
          const xl = bx + bw / scale;
          g.strokeStyle = T.ink;
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(xl, yy - 3);
          g.lineTo(xl, yy + 13);
          g.stroke();
          g.restore();
          yy += 10 + lh;
        };
        bar('HIGH: N × I_{IH}', r.IH, d.IOH, r.okH, T.accent);
        bar('LOW: N × I_{IL}', r.IL, d.IOL, r.okL, T.accent);
        yy += 2;
        const kv = (k, v, col, bold) => {
          D.label(g, k, x + 12, yy, { size: fs - 1, color: T.muted });
          D.label(g, v, x + w - 12, yy, { size: fs - 0.5, mono: true, align: 'right', bold: !!bold, color: col || T.ink });
          yy += lh;
        };
        const big = whole;
        kv('fan-out HIGH  I_{OH}/I_{IH}', big(r.fo.high));
        kv('fan-out LOW  I_{OL}/I_{IL}', big(r.fo.low));
        kv('DC fan-out', big(r.fo.n), r.okLevels ? T.accent : T.muted, true);
        const ulH = l.IIH / UL_H, ulL = l.IIL / UL_L;
        const fmtUL = (u) => (u >= 0.1 ? String(+u.toFixed(3)) : u.toPrecision(2));
        kv('one ' + l.short + ' input', fmtUL(ulH) + ' UL (H), ' + fmtUL(ulL) + ' UL (L)');
        if (l.tech === 'CMOS') kv('N × input capacitance', F.eng(r.cap, 'F'));
        yy += 4;
        const vAt = yy;
        yy += lh + 14;
        // verdict
        let verdict, col;
        if (r.over) {
          verdict = 'A 5 V output would overdrive this 3.3 V input.';
          col = T.bad;
        } else if (!r.okLevels) {
          verdict = r.m.H < 0 ? 'Not compatible: V_{OH} is below V_{IH}.' : 'Not compatible: V_{OL} is above V_{IL}.';
          col = T.bad;
        } else if (!r.okH || !r.okL) {
          verdict = 'Overloaded: ' + (!r.okL ? 'LOW' : 'HIGH') + ' current exceeds the limit.';
          col = T.bad;
        } else {
          verdict = 'OK: levels and currents within limits.';
          col = T.good;
        }
        g.save();
        g.fillStyle = F.alpha(col, 0.14);
        g.strokeStyle = F.alpha(col, 0.6);
        D.roundRect(g, x + 8, vAt - lh / 2 - 2, w - 16, lh + 6, 6);
        g.fill();
        g.stroke();
        g.restore();
        D.label(g, verdict, x + 14, vAt + 1, { size: fs - 1, bold: true, color: col });
        // the driver's own speed and power
        if (yy + lh * 4 < y + h) {
          D.label(g, 'DRIVER ' + d.short, x + 12, yy, { size: 10.5, bold: true, color: T.muted, raw: true });
          yy += lh;
          kv('output drive', F.eng(d.IOH, 'A') + ' / ' + F.eng(d.IOL, 'A'));
          kv('typ. delay t_{pd}', F.eng(d.tpd, 's'));
          kv(d.tech === 'CMOS' ? 'power at 1 MHz, 15 pF' : 'power per gate', F.eng(F.power(d), 'W'));
          if (yy + lh < y + h) kv('speed–power product', F.eng(F.pdp(d), 'J'));
        }
      }

      function narrate() {
        const r = res, d = r.d, l = r.l;
        let t;
        if (r.over) {
          t = 'This 3.3 V load input is not 5 V tolerant, so a 5 V output would push current through its protection diodes. Use a level shifter.';
        } else if (r.m.H < 0) {
          t = '**' + d.short + '** guarantees only ' + d.VOH.toFixed(2) + ' V for a HIGH, but **' + l.short + '** needs at least ' + l.VIH.toFixed(2) + ' V to be sure it sees a HIGH. ' +
            (d.tech === 'TTL' ? 'Use an HCT/ACT load, whose thresholds are set for TTL levels, or add a pull-up resistor to 5 V on the line.' : 'Use a level shifter, or a load family with TTL-compatible thresholds (HCT, ACT).');
        } else if (r.m.L < 0) {
          t = 'The driver’s guaranteed LOW is above the load’s LOW threshold: not compatible.';
        } else {
          const fh = Math.floor(r.fo.high + 1e-9), fl = Math.floor(r.fo.low + 1e-9);
          t = 'Both noise margins are positive (' + r.m.H.toFixed(2) + ' V HIGH, ' + r.m.L.toFixed(2) + ' V LOW). ' +
            (l.tech === 'CMOS' && l.IIL === l.IIH
              ? 'Each ' + l.short + ' input takes at most ' + F.eng(l.IIL, 'A') + ' of leakage current in either state. '
              : 'With the output LOW each ' + l.short + ' input pushes up to ' + F.eng(l.IIL, 'A') + ' into the driver; with it HIGH it draws ' + F.eng(l.IIH, 'A') + '. ') +
            (fh === fl ? 'Both states allow the same number of inputs, so the fan-out is **' + whole(r.fo.n) + '**.' : 'The **' + (fh < fl ? 'HIGH' : 'LOW') + '** state sets the fan-out: **' + whole(r.fo.n) + '**.');
          if (l.tech === 'CMOS') t += ' CMOS inputs take almost no DC current, so the real limit is their capacitance (' + F.eng(l.cin, 'F') + ' each), which slows the edges as you add inputs.';
          if (!r.okH || !r.okL) t += ' With ' + r.n + ' inputs the output is overloaded: the datasheet no longer guarantees its output levels.';
        }
        ctx.note(t);
      }

      const roF = ctx.readout('DC fan-out');
      const roM = ctx.readout('Noise margins (H / L)');
      const loop = ctx.loop(() => draw(), { autoplay: false });
      const opts = ORDER.map((id) => [id, FAM[id].name]);
      const selD = ctx.select({ label: 'Driver family', options: opts, value: driver, onChange: (v) => { driver = v; sync(); } });
      const selL = ctx.select({ label: 'Load family', options: opts, value: load, onChange: (v) => { load = v; sync(); } });
      const slN = ctx.slider({ label: 'Number of load inputs N', min: 1, max: 40, step: 1, value: n, fmt: (v) => String(v), onInput: (v) => { n = v; sync(); } });
      ctx.onSettings(() => loop.redraw());

      function sync() {
        res = analyse(driver, load, n);
        if (selD.input && selD.input.value !== driver) selD.input.value = driver;
        if (selL.input && selL.input.value !== load) selL.input.value = load;
        slN.set(n);
        roF.set(whole(res.fo.n) + (res.ok ? '' : res.over || !res.okLevels ? ' — levels do not fit' : ' — overloaded'));
        roM.set((res.m.H.toFixed(2) + ' V / ' + res.m.L.toFixed(2) + ' V').replace(/-/g, '−'));
        narrate();
        loop.redraw();
        ctx.emit(state());
      }
      sync();
      return api;
    },
  });
})();
