/* Sim: noise-margin (interactive) — one logic family drives another. Voltage ladders of the
 * driver's guaranteed output levels and the receiver's input thresholds, the two noise margins
 * between them, and a noisy bit stream at the receiver input that is read with those thresholds.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const L2 = EL.logic2Kit;

  // Rounded worst-case data-sheet style figures (light load, low end of the supply range).
  // top = the voltage a HIGH output actually reaches when lightly loaded.
  const FAM = {
    ttl: { name: '5 V TTL (74xx)', short: '5 V TTL', vcc: 5, voh: 2.4, vol: 0.4, vih: 2.0, vil: 0.8, top: 3.4 },
    hc: { name: '5 V CMOS (74HC)', short: '74HC', vcc: 5, voh: 4.4, vol: 0.1, vih: 3.15, vil: 1.35, top: 5 },
    hct: { name: '5 V CMOS with TTL inputs (74HCT)', short: '74HCT', vcc: 5, voh: 4.4, vol: 0.1, vih: 2.0, vil: 0.8, top: 5 },
    lv33: { name: '3.3 V LVCMOS', short: '3.3 V CMOS', vcc: 3.3, voh: 2.9, vol: 0.4, vih: 2.0, vil: 0.8, top: 3.3 },
    lv18: { name: '1.8 V LVCMOS', short: '1.8 V CMOS', vcc: 1.8, voh: 1.35, vol: 0.45, vih: 1.17, vil: 0.63, top: 1.8 },
  };
  const KEYS = Object.keys(FAM);
  const SPB = 20; // samples per bit in the scrolling trace
  const RATE = 2.4; // bits per second
  const r2 = (v) => Math.round(v * 100) / 100;
  const fv = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' V';

  EL.sim('noise-margin', {
    title: 'Noise margins between logic families',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Pick a driving gate and a receiving gate from different logic families. See the guaranteed output levels next to the input thresholds, the two noise margins between them, and what noise does to a bit stream on the wire.',
    howto:
      '* Left: the **driver** column shows the output voltages the data sheet guarantees (a HIGH is at least $V_{OH}$, a LOW at most $V_{OL}$). The **receiver** column shows what the input accepts (HIGH above $V_{IH}$, LOW below $V_{IL}$, undefined in between).\n' +
      '* The arrows between the columns are the noise margins $NM_H = V_{OH} - V_{IH}$ and $NM_L = V_{IL} - V_{OL}$. A red, negative margin means the two parts cannot talk reliably even without any noise.\n' +
      '* Right: a bit stream at the worst-case output levels plus random noise, read in the middle of every bit. Raise **Noise (peak)** until errors appear — it happens as soon as the noise peak exceeds the smaller margin.\n' +
      '* Try 5 V TTL → 74HC, 3.3 V → 74HC versus 3.3 V → 74HCT, and 5 V CMOS → 3.3 V CMOS (watch the absolute-maximum warning).\n' +
      '* Values are rounded typical worst-case figures; always use the data sheet of your actual part.',
    defaults: { driver: 'ttl', receiver: 'ttl', noise: 0.25 },
    create(root, params, ctx) {
      L2.css();
      let drv = FAM[params.driver] ? params.driver : 'ttl';
      let rcv = FAM[params.receiver] ? params.receiver : 'ttl';
      let noise = Math.max(0, Math.min(1.5, params.noise == null ? 0.25 : Number(params.noise)));
      let phase = 0; // fraction of a bit scrolled
      let stream = [];
      let bits = 0;
      let errors = 0;
      let lastLevel = 0;
      const say = K.narrator(ctx);

      const narrow = (w) => w < 640;
      const heightFor = (w) => (narrow(w) ? 318 + 250 : 430);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      const calc = () => {
        const d = FAM[drv];
        const r = FAM[rcv];
        const nmh = r2(d.voh - r.vih);
        const nml = r2(r.vil - d.vol);
        const absMax = r2(r.vcc + 0.5);
        return { d, r, nmh, nml, compatible: nmh >= 0 && nml >= 0, over: d.top > absMax + 1e-9, absMax };
      };
      const NV = () => (narrow(c.W) ? 7 : 9);

      /* ---------- bit stream */
      function newBit() {
        const { d, r } = calc();
        const b = Math.random() < 0.5 ? 1 : 0;
        const lvl = b ? d.voh : d.vol;
        const s = [];
        for (let i = 0; i < SPB; i++) {
          const ramp = Math.min(1, (i + 1) / 3);
          const v = lastLevel + (lvl - lastLevel) * ramp;
          s.push(v + noise * (2 * Math.random() - 1));
        }
        lastLevel = lvl;
        const vm = s[SPB >> 1];
        const read = vm >= r.vih ? 1 : vm <= r.vil ? 0 : null;
        const ok = read === b;
        bits++;
        if (!ok) errors++;
        return { b, s, read, ok, vm };
      }
      function refill() {
        stream = [];
        bits = errors = 0;
        lastLevel = calc().d.vol;
        for (let i = 0; i < NV() + 2; i++) stream.push(newBit());
      }

      /* ---------- drawing helpers */
      function hatch(x, y, w, h, col, a) {
        if (h <= 0 || w <= 0) return;
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.strokeStyle = K.rgba(col, a);
        g.lineWidth = 1;
        g.beginPath();
        for (let k = -h; k < w + h; k += 7) {
          g.moveTo(x + k, y + h);
          g.lineTo(x + k + h, y);
        }
        g.stroke();
        g.restore();
      }
      function band(x, y0, y1, w, fill, stroke) {
        const top = Math.min(y0, y1);
        const h = Math.abs(y1 - y0);
        if (h < 0.5) return;
        g.save();
        g.fillStyle = fill;
        g.fillRect(x, top, w, h);
        if (stroke) {
          g.strokeStyle = stroke;
          g.lineWidth = 1;
          g.strokeRect(x + 0.5, top + 0.5, w - 1, h - 1);
        }
        g.restore();
      }
      function vArrow(x, ya, yb, col) {
        g.save();
        g.strokeStyle = col;
        g.fillStyle = col;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, ya);
        g.lineTo(x, yb);
        g.stroke();
        const head = (y, dir) => {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x - 4.5, y - dir * 7);
          g.lineTo(x + 4.5, y - dir * 7);
          g.closePath();
          g.fill();
        };
        if (Math.abs(yb - ya) > 12) {
          head(ya, ya < yb ? -1 : 1);
          head(yb, yb < ya ? -1 : 1);
        }
        g.restore();
      }

      /* ---------- the ladder panel */
      function drawLadder(px, py, pw, ph, cc) {
        const t = ctx.theme();
        const { d, r } = cc;
        K.panel(g, px, py, pw, ph);
        D.label(g, 'Voltage levels', px + 12, py + 16, { size: 13, bold: true });
        const showAbs = d.top > r.vcc + 1e-9;
        const vtop = Math.max(d.top, r.vcc, showAbs ? cc.absMax : 0);
        const vmax = Math.ceil((vtop + 0.3) * 2) / 2;
        const y0 = py + ph - 18;
        const y1 = py + 64;
        const Y = (v) => y0 - (v / vmax) * (y0 - y1);
        const s = Math.min(1, pw / 420);
        const axW = 26;
        const labW = Math.round(68 * Math.max(0.86, s));
        const bw = Math.round(Math.max(40, Math.min(64, pw * 0.13)));
        const inner = pw - 16 - axW - 2 * labW - 2 * bw;
        const gap = Math.max(64, inner);
        const ax = px + 8 + axW;
        const dx = ax + labW;
        const rx = dx + bw + gap;
        const fs = s < 0.9 ? 11 : 12;
        // axis + grid
        const step = vmax <= 2.5 ? 0.5 : 1;
        g.save();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        for (let v = 0; v <= vmax + 1e-9; v += step) {
          const yy = Math.round(Y(v)) + 0.5;
          g.beginPath();
          g.moveTo(ax - 4, yy);
          g.lineTo(rx + bw + 4, yy);
          g.stroke();
          D.label(g, (v === 0 ? '0 V' : step < 1 ? v.toFixed(1) : String(v)), ax - 6, yy, { align: 'right', size: 10.5, color: t.muted, mono: true });
        }
        g.restore();
        // column titles
        D.label(g, 'Driver out', dx + bw / 2, py + 38, { align: 'center', size: fs, bold: true });
        D.label(g, d.short, dx + bw / 2, py + 52, { align: 'center', size: 10.5, color: t.muted });
        D.label(g, 'Receiver in', rx + bw / 2, py + 38, { align: 'center', size: fs, bold: true });
        D.label(g, r.short, rx + bw / 2, py + 52, { align: 'center', size: 10.5, color: t.muted });
        const soft = (col) => K.rgba(col, t.dark ? 0.28 : 0.18);
        // driver column: LOW band 0..VOL, forbidden VOL..VOH, HIGH VOH..top
        band(dx, Y(0), Y(d.vol), bw, soft(t.low), K.rgba(t.low, 0.6));
        band(dx, Y(d.voh), Y(d.top), bw, soft(t.high), K.rgba(t.high, 0.6));
        hatch(dx, Y(d.voh), bw, Y(d.vol) - Y(d.voh), t.muted, 0.35);
        D.label(g, '1', dx + bw / 2, (Y(d.voh) + Y(d.top)) / 2, { align: 'center', size: 13, bold: true, mono: true, color: t.high });
        if (Y(0) - Y(d.vol) > 14) D.label(g, '0', dx + bw / 2, (Y(0) + Y(d.vol)) / 2, { align: 'center', size: 13, bold: true, mono: true, color: t.low });
        // receiver column: reads 0 below VIL, undefined, reads 1 above VIH (up to VCC)
        band(rx, Y(0), Y(r.vil), bw, soft(t.low), K.rgba(t.low, 0.6));
        band(rx, Y(r.vih), Y(r.vcc), bw, soft(t.high), K.rgba(t.high, 0.6));
        band(rx, Y(r.vil), Y(r.vih), bw, K.rgba(t.warn, t.dark ? 0.12 : 0.08), null);
        hatch(rx, Y(r.vih), bw, Y(r.vil) - Y(r.vih), t.warn, 0.5);
        D.label(g, '1', rx + bw / 2, (Y(r.vih) + Y(r.vcc)) / 2, { align: 'center', size: 13, bold: true, mono: true, color: t.high });
        D.label(g, '0', rx + bw / 2, (Y(0) + Y(r.vil)) / 2, { align: 'center', size: 13, bold: true, mono: true, color: t.low });
        if (Y(r.vil) - Y(r.vih) > 16) D.label(g, '?', rx + bw / 2, (Y(r.vih) + Y(r.vil)) / 2, { align: 'center', size: 13, bold: true, color: t.warn });
        // absolute maximum of the receiver input
        if (showAbs) {
          const ya = Math.round(Y(cc.absMax)) + 0.5;
          g.save();
          g.strokeStyle = cc.over ? t.bad : K.rgba(t.bad, 0.55);
          g.lineWidth = cc.over ? 2 : 1.2;
          g.setLineDash([4, 3]);
          g.beginPath();
          g.moveTo(rx - 4, ya);
          g.lineTo(rx + bw + 4, ya);
          g.stroke();
          g.restore();
          D.label(g, 'abs. max ' + cc.absMax + ' V', rx + bw / 2, ya - 8, { align: 'center', size: 10.5, color: t.bad, bold: cc.over, bg: t.panel, pad: 1 });
          if (cc.over) {
            band(dx, Y(cc.absMax), Y(d.top), bw, K.rgba(t.bad, 0.18), t.bad);
          }
        }
        // level labels
        const lvl = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v)); // 2 → “2.0”, like the other levels
        const lab = (txt, v, x, align, col) => D.label(g, txt + ' ' + lvl(v), x, Y(v), { align, size: fs, color: col, mono: false });
        lab('V_{OH}', d.voh, dx - 5, 'right', t.ink);
        lab('V_{OL}', d.vol, dx - 5, 'right', t.ink);
        const vihY = Y(r.vih);
        const vilY = Y(r.vil);
        // avoid the abs-max label
        const vihLabY = vihY;
        D.label(g, 'V_{IH} ' + lvl(r.vih), rx + bw + 6, vihLabY, { size: fs });
        D.label(g, 'V_{IL} ' + lvl(r.vil), rx + bw + 6, vilY, { size: fs });
        // extension lines across the gap
        g.save();
        g.setLineDash([3, 3]);
        g.lineWidth = 1;
        g.strokeStyle = t.muted;
        [[dx + bw, Y(d.voh)], [dx + bw, Y(d.vol)]].forEach(([x, y]) => {
          g.beginPath();
          g.moveTo(x, Math.round(y) + 0.5);
          g.lineTo(x + gap * 0.72, Math.round(y) + 0.5);
          g.stroke();
        });
        [[rx, vihY], [rx, vilY]].forEach(([x, y]) => {
          g.beginPath();
          g.moveTo(x, Math.round(y) + 0.5);
          g.lineTo(x - gap * 0.72, Math.round(y) + 0.5);
          g.stroke();
        });
        g.restore();
        // margin arrows
        const mx = dx + bw + gap / 2;
        const arrow = (name, va, vb, nm) => {
          const col = nm >= 0 ? t.good : t.bad;
          vArrow(mx, Y(va), Y(vb), col);
          if (nm < 0) hatch(mx - 9, Math.min(Y(va), Y(vb)), 18, Math.abs(Y(va) - Y(vb)), t.bad, 0.6);
          const ym = (Y(va) + Y(vb)) / 2;
          const big = Math.abs(Y(va) - Y(vb)) > 34;
          const ly = big ? ym : nm >= 0 ? Math.min(Y(va), Y(vb)) - 10 : Math.max(Y(va), Y(vb)) + 10;
          D.label(g, name + ' ' + (nm < 0 ? '−' : '') + Math.abs(nm).toFixed(2), mx, ly - 7, { align: 'center', size: 11, bold: true, color: col, bg: t.panel, pad: 2 });
        };
        arrow('NM_{H}', d.voh, r.vih, cc.nmh);
        arrow('NM_{L}', r.vil, d.vol, cc.nml);
      }

      /* ---------- the scope panel */
      function drawScope(px, py, pw, ph, cc) {
        const t = ctx.theme();
        const { d, r } = cc;
        K.panel(g, px, py, pw, ph);
        const nar = narrow(c.W);
        D.label(g, nar ? 'At the receiver input' : 'At the receiver input: worst-case levels + noise', px + 12, py + 16, { size: 13, bold: true });
        const er = bits ? errors / bits : 0;
        K.tag(g, errors + ' error' + (errors === 1 ? '' : 's') + ' in ' + bits + ' bits', px + pw - 10, py + 16, errors ? t.bad : t.good, { align: 'right', size: 11 });
        const left = px + 40;
        const right = px + pw - 22;
        const top = py + 36;
        const bot = py + ph - 62;
        const vmax = Math.ceil((Math.max(d.top, r.vcc) + 0.3) * 2) / 2;
        const vlo = -0.6;
        const vhi = vmax + 0.6;
        const Y = (v) => bot - ((v - vlo) / (vhi - vlo)) * (bot - top);
        const cl = (y) => Math.max(top, Math.min(bot, y));
        // background bands
        const soft = (col, a) => K.rgba(col, (t.dark ? 1.5 : 1) * a);
        band(left, top, cl(Y(r.vih)), right - left, soft(t.high, 0.08), null);
        band(left, cl(Y(r.vil)), bot, right - left, soft(t.low, 0.08), null);
        band(left, cl(Y(r.vih)), cl(Y(r.vil)), right - left, soft(t.warn, 0.08), null);
        hatch(left, cl(Y(r.vih)), right - left, cl(Y(r.vil)) - cl(Y(r.vih)), t.warn, 0.25);
        // threshold lines
        g.save();
        g.setLineDash([5, 4]);
        g.lineWidth = 1.2;
        [[r.vih, 'V_{IH}'], [r.vil, 'V_{IL}']].forEach(([v, n]) => {
          const yy = Math.round(Y(v)) + 0.5;
          g.strokeStyle = t.warn;
          g.beginPath();
          g.moveTo(left, yy);
          g.lineTo(right, yy);
          g.stroke();
          D.label(g, n, left - 5, yy, { align: 'right', size: 11, color: t.warn, bold: true });
        });
        g.restore();
        // zero line + labels of the zones
        g.save();
        g.strokeStyle = t.line;
        const y0 = Math.round(Y(0)) + 0.5;
        g.beginPath();
        g.moveTo(left, y0);
        g.lineTo(right, y0);
        g.stroke();
        g.restore();
        D.label(g, '0 V', left - 5, y0, { align: 'right', size: 10.5, color: t.muted, mono: true });
        D.label(g, '1', right + 11, (top + cl(Y(r.vih))) / 2, { align: 'center', size: 12, bold: true, mono: true, color: t.high });
        D.label(g, '0', right + 11, (bot + cl(Y(r.vil))) / 2, { align: 'center', size: 12, bold: true, mono: true, color: t.low });
        // trace
        const nv = NV();
        const bw = (right - left) / nv;
        const xs = (i, k) => left + (i - phase) * bw + (k / SPB) * bw;
        g.save();
        g.beginPath();
        g.rect(left, top, right - left, bot - top);
        g.clip();
        g.strokeStyle = t.accent;
        g.lineWidth = 1.6;
        g.lineJoin = 'round';
        g.beginPath();
        let first = true;
        stream.forEach((bt, i) => {
          bt.s.forEach((v, k) => {
            const x = xs(i, k);
            if (x < left - bw / SPB || x > right + bw / SPB) return;
            const y = Y(v);
            if (first) g.moveTo(x, y);
            else g.lineTo(x, y);
            first = false;
          });
        });
        g.stroke();
        g.restore();
        // sampling points + bit rows
        const rowS = bot + 20;
        const rowR = bot + 42;
        D.label(g, 'sent', left - 5, rowS, { align: 'right', size: 10.5, color: t.muted });
        D.label(g, 'read', left - 5, rowR, { align: 'right', size: 10.5, color: t.muted });
        stream.forEach((bt, i) => {
          const x = xs(i, SPB >> 1);
          if (x < left + 4 || x > right - 4) return;
          const y = Y(bt.vm);
          g.save();
          g.strokeStyle = K.rgba(t.muted, 0.35);
          g.setLineDash([2, 3]);
          g.beginPath();
          g.moveTo(x, top);
          g.lineTo(x, bot);
          g.stroke();
          g.restore();
          g.save();
          g.fillStyle = bt.ok ? t.good : t.bad;
          g.beginPath();
          g.arc(x, cl(y), bt.ok ? 3.5 : 5, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, String(bt.b), x, rowS, { align: 'center', size: 13, bold: true, mono: true, color: bt.b ? t.high : t.low });
          D.label(g, bt.read == null ? '?' : String(bt.read), x, rowR, { align: 'center', size: 13, bold: true, mono: true, color: bt.ok ? (bt.read ? t.high : t.low) : t.bad });
        });
      }

      const loop = ctx.loop((dt) => {
        const cc = calc();
        phase += dt * RATE;
        while (phase >= 1) {
          phase -= 1;
          stream.shift();
          stream.push(newBit());
        }
        while (stream.length < NV() + 2) stream.push(newBit());
        c.clear();
        const W = c.W;
        const H = c.H;
        if (narrow(W)) {
          drawLadder(6, 6, W - 12, 306, cc);
          drawScope(6, 318, W - 12, H - 324, cc);
        } else {
          const lw = Math.round(Math.min(440, W * 0.46));
          drawLadder(6, 6, lw, H - 12, cc);
          drawScope(lw + 16, 6, W - lw - 22, H - 12, cc);
        }
        // readouts + narration
        roH.set(fv(cc.nmh));
        roL.set(fv(cc.nml));
        roV.set(cc.over ? 'over-voltage!' : cc.compatible ? 'compatible' : 'not compatible');
        roE.set(errors + ' / ' + bits);
        const minNm = Math.min(cc.nmh, cc.nml);
        let md;
        if (cc.over) {
          md = '**Danger:** a ' + cc.d.short + ' HIGH reaches about ' + cc.d.top + ' V, above the ' + cc.absMax + ' V absolute maximum of a ' + cc.r.short + ' input. Current flows through the input protection diode into the receiver supply and can damage the part. The thresholds may look fine — you still need a **level shifter** (or a series resistor and divider, or an input that is rated for the higher voltage).';
        } else if (!cc.compatible) {
          const bad = cc.nmh < 0 ? 'HIGH: the driver only guarantees ' + cc.d.voh + ' V but the receiver needs at least ' + cc.r.vih + ' V' : 'LOW: the driver may output up to ' + cc.d.vol + ' V but the receiver only accepts up to ' + cc.r.vil + ' V';
          md = '**Not compatible.** For a ' + bad + '. Even a perfectly quiet wire can land in the receiver’s undefined zone. Use a receiver with matching thresholds (e.g. **74HCT** for TTL or 3.3 V drivers) or a level shifter.';
        } else if (noise > minNm + 1e-9) {
          md = 'The noise peak (' + noise.toFixed(2) + ' V) is larger than the smaller noise margin (' + minNm.toFixed(2) + ' V), so now and then a sample lands on the wrong side of a threshold: **bit errors**. Margins are the budget for noise — here it is overdrawn.';
        } else {
          md = 'Both margins are positive: $NM_H$ = ' + cc.d.voh.toFixed(2) + ' − ' + cc.r.vih.toFixed(2) + ' = **' + cc.nmh.toFixed(2) + ' V** and $NM_L$ = ' + cc.r.vil.toFixed(2) + ' − ' + cc.d.vol.toFixed(2) + ' = **' + cc.nml.toFixed(2) + ' V**. Noise up to ' + minNm.toFixed(2) + ' V peak cannot cause an error, even at the worst-case output levels. Raise the noise and see when errors start.';
        }
        say(md);
        ctx.emit(api.state());
      });

      /* ---------- controls */
      const roH = ctx.readout('$NM_H$', { color: 'var(--good)' });
      const roL = ctx.readout('$NM_L$', { color: 'var(--good)' });
      const roV = ctx.readout('Verdict');
      const roE = ctx.readout('Bit errors', { color: 'var(--bad)' });
      ctx.playbar(loop, { reset: () => refill() });
      const opts = KEYS.map((k) => [k, FAM[k].name]);
      const dSel = ctx.select({ label: 'Driver (output)', options: opts, value: drv, onChange: (v) => { drv = v; refill(); loop.redraw(); } });
      const rSel = ctx.select({ label: 'Receiver (input)', options: opts, value: rcv, onChange: (v) => { rcv = v; refill(); loop.redraw(); } });
      const nSl = ctx.slider({ label: 'Noise (peak)', min: 0, max: 1.5, step: 0.05, value: noise, fmt: (v) => Number(v).toFixed(2) + ' V', onInput: (v) => { noise = Number(v); refill(); loop.redraw(); } });
      ctx.button('Swap driver and receiver', () => {
        const a = drv;
        drv = rcv;
        rcv = a;
        dSel.input.value = drv;
        rSel.input.value = rcv;
        refill();
        loop.redraw();
      });

      const api = {
        state: () => {
          const cc = calc();
          return { driver: drv, receiver: rcv, voh: cc.d.voh, vol: cc.d.vol, vih: cc.r.vih, vil: cc.r.vil, nmh: cc.nmh, nml: cc.nml, compatible: cc.compatible, overvoltage: cc.over, noise, bits, errors };
        },
        set: (p) => {
          let ch = false;
          if (p.driver && FAM[p.driver]) {
            drv = p.driver;
            dSel.input.value = drv;
            ch = true;
          }
          if (p.receiver && FAM[p.receiver]) {
            rcv = p.receiver;
            rSel.input.value = rcv;
            ch = true;
          }
          if (p.noise != null) {
            noise = Math.max(0, Math.min(1.5, Number(p.noise)));
            nSl.set(noise);
            ch = true;
          }
          if (ch) refill();
          loop.redraw();
        },
        destroy: () => {},
      };
      refill();
      return api;
    },
  });
})();
