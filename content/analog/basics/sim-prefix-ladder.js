/* Electricity Fundamentals — tool: the metric-prefix ladder (watch the decimal point move). */
EL.sim('prefix-ladder', {
  title: 'Metric prefix ladder',
  kind: 'tool',
  category: 'analog',
  subcategory: 'basics',
  description: 'Type any quantity and see it on every rung from tera to pico. Pick a rung and watch the decimal point slide three places per step.',
  howto:
    'Type a value (you can use prefixes: `4.7m`, `3300k`, `2.2e-6`) and choose its unit. Every rung of the ladder shows the same quantity with a different prefix; ' +
    'the rung marked **eng** is the engineering-notation choice (a number from 1 to 999). Click a rung — or use the arrow buttons — and watch the digits stay put while the decimal point moves.',
  defaults: { value: 0.0047, unit: 'A', prefix: 'm' },
  create(root, params, ctx) {
    const K = EL.basicsKit;
    const D = EL.draw;
    const U = EL.util;
    // taller on phones (the panel goes below the ladder); a getter because the size is re-read on every resize
    const stageW = () => (ctx.stage && ctx.stage.clientWidth) || 600;
    const c = ctx.canvas({ aspect: 16 / 10, get minHeight() { return stageW() < 660 ? 528 : 440; }, maxHeight: 440 });
    const g = c.g;
    const P = K.PREFIXES;
    let v = Number(params.value) || 0.0047;
    let unit = params.unit || 'A';
    let target = (P.find((x) => x.p === params.prefix) || engRung(v)).exp;
    let Pa = target; // animated point position (exponent)
    let prevTarget = target;
    let hits = [];

    function engRung(val) {
      const e = Math.floor(Math.log10(Math.abs(val)) + 1e-9);
      const e3 = Math.max(-12, Math.min(12, Math.floor(e / 3) * 3));
      return P.find((x) => x.exp === e3) || P[4];
    }
    function inPrefix(exp) {
      const dg = K.digitsOf(v, 6);
      const txt = K.decimalText(dg.digits, dg.e - exp);
      if (txt.replace(/[^0-9]/g, '').length > 13) {
        const d2 = K.digitsOf(v / Math.pow(10, exp), 4);
        const m = d2.digits.length > 1 ? d2.digits[0] + '.' + d2.digits.slice(1) : d2.digits;
        return m + ' × 10' + K.sup(d2.e);
      }
      return (dg.neg ? '−' : '') + txt;
    }
    function sci() {
      const dg = K.digitsOf(v, 6);
      const m = dg.digits.length > 1 ? dg.digits[0] + '.' + dg.digits.slice(1) : dg.digits;
      return (dg.neg ? '−' : '') + m + ' × 10' + K.sup(dg.e);
    }
    function eng() {
      const r = engRung(v);
      const dg = K.digitsOf(v, 6);
      return (dg.neg ? '−' : '') + K.decimalText(dg.digits, dg.e - r.exp, false) + ' × 10' + K.sup(r.exp);
    }

    function draw(dt) {
      const T = ctx.theme();
      const W = c.W, H = c.H;
      c.clear();
      // animate the decimal point
      if (dt > 0) Pa += (target - Pa) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - Pa) < 0.01) Pa = target;
      const wide = W >= 660;
      const er = engRung(v);
      // ---------- ladder ----------
      const lx = 14, lw = wide ? W * 0.5 - 24 : W - 28;
      const ly = 34;
      const rh = Math.min(42, wide ? (H - ly - 14) / 9 : 31);
      D.label(g, 'The same quantity on every rung', lx, 16, { size: 12.5, bold: true, color: T.ink });
      hits = [];
      P.forEach((r, k) => {
        const y = ly + k * rh;
        const sel = r.exp === target;
        g.save();
        D.roundRect(g, lx, y + 2, lw, rh - 4, 8);
        g.fillStyle = sel ? K.rgba(T.accent, T.dark ? 0.28 : 0.14) : K.rgba(T.muted, k % 2 ? 0.05 : 0.1);
        g.fill();
        if (sel) {
          g.strokeStyle = T.accent;
          g.lineWidth = 2;
          g.stroke();
        }
        g.restore();
        const cy = y + rh / 2;
        // prefix chip
        D.label(g, r.p || '–', lx + 18, cy, { align: 'center', size: 15, bold: true, mono: true, color: sel ? T.accent : T.ink });
        const nameW = wide ? 112 : 84;
        D.label(g, r.name, lx + 36, cy - (wide ? 7 : 0), { size: wide ? 11.5 : 11, color: T.muted });
        if (wide) D.label(g, '× 10' + K.sup(r.exp), lx + 36, cy + 8, { size: 11, mono: true, color: T.muted });
        // value
        const txt = inPrefix(r.exp) + ' ' + r.p + unit;
        D.label(g, txt, lx + 36 + nameW, cy, { size: wide ? 13.5 : 12, mono: true, bold: sel, color: sel ? T.accent : T.ink });
        if (r.exp === er.exp) D.label(g, 'eng', lx + lw - 8, cy, { align: 'right', size: 10.5, bold: true, color: '#fff', bg: T.good, pad: 3 });
        hits.push({ y0: y, y1: y + rh, x0: lx, x1: lx + lw, exp: r.exp });
      });
      // ---------- right / lower panel ----------
      const px = wide ? W * 0.5 + 18 : 14;
      const pw = wide ? W - px - 16 : W - 28;
      let py = wide ? 22 : ly + 9 * rh + 18;
      D.label(g, 'Scientific notation', px, py, { size: 11.5, color: T.muted });
      D.label(g, sci() + ' ' + unit, px + pw, py, { align: 'right', size: 13, bold: true, mono: true, color: T.ink });
      py += 22;
      D.label(g, 'Engineering notation', px, py, { size: 11.5, color: T.muted });
      D.label(g, eng() + ' ' + unit + ' = ' + inPrefix(er.exp) + ' ' + er.p + unit, px + pw, py, { align: 'right', size: 13, bold: true, mono: true, color: T.good });
      py += wide ? 40 : 30;
      // digit strip: a window of decimal places around the significant digits and the point
      const dg = K.digitsOf(v, 6);
      const eTop = dg.e, eBot = dg.e - dg.digits.length + 1;
      // always include the unprefixed position (exponent 0) so the leading/trailing zeros are visible
      const hi = Math.max(eTop, Math.ceil(Math.max(Pa, prevTarget, target, 0)));
      const lo = Math.min(eBot, Math.floor(Math.min(Pa, prevTarget, target, 0)) - 3);
      const n = hi - lo + 1;
      const cw = Math.max(11, Math.min(wide ? 40 : 34, (pw - 10) / n));
      const ch = Math.min(wide ? 54 : 46, cw * 1.4);
      const sx = px + (pw - n * cw) / 2;
      if (wide) D.label(g, 'The digits stay put — only the decimal point moves', px, py, { size: 12, bold: true, color: T.ink });
      else D.label(g, 'Only the decimal point moves:', px, py, { size: 12, bold: true, color: T.ink });
      py += 16;
      const Pr = Math.round(Pa);
      for (let p = hi; p >= lo; p--) {
        const i = hi - p;
        const x = sx + i * cw;
        const isSig = p <= eTop && p >= eBot;
        const d = isSig ? dg.digits[eTop - p] : '0';
        const shown = isSig || (p > eTop && p <= Pr) || (p < eBot && p >= Pr);
        g.save();
        D.roundRect(g, x + 1.5, py, cw - 3, ch, 6);
        g.fillStyle = isSig ? K.rgba(T.analog, T.dark ? 0.22 : 0.13) : K.rgba(T.muted, shown ? 0.12 : 0.04);
        g.fill();
        g.restore();
        D.label(g, d, x + cw / 2, py + ch / 2 + 1, { align: 'center', size: Math.min(24, cw * 0.7), bold: true, mono: true, color: isSig ? T.analog : shown ? T.ink : K.rgba(T.muted, 0.35) });
      }
      // prefix marks: where the point sits for each prefix
      for (let p = hi; p >= lo; p--) {
        if (((p % 3) + 3) % 3 !== 0 || p < -12 || p > 12 || p - 1 < lo - 1) continue;
        const r = P.find((x) => x.exp === p);
        if (!r) continue;
        const xb = sx + (hi - p + 1) * cw;
        const on = p === target;
        g.strokeStyle = on ? T.accent : K.rgba(T.muted, 0.55);
        g.lineWidth = on ? 2 : 1;
        g.beginPath();
        g.moveTo(xb, py + ch + 7);
        g.lineTo(xb, py + ch + 13);
        g.stroke();
        D.label(g, r.p || '–', xb, py + ch + 23, { align: 'center', size: 11.5, bold: on, mono: true, color: on ? T.accent : T.muted });
      }
      // decimal point between power Pa and Pa-1
      const xp = sx + (hi - Pa + 1) * cw;
      g.fillStyle = T.accent;
      g.beginPath();
      g.arc(xp, py + ch - 4, Math.max(3.5, cw * 0.14), 0, Math.PI * 2);
      g.fill();
      py += ch + 44;
      if (wide) D.label(g, 'ticks: where the point sits for each prefix (– = no prefix)', px + pw / 2, py - 4, { align: 'center', size: 10.5, color: K.rgba(T.muted, 0.9) });
      py += wide ? 22 : 2;
      const rT = P.find((x) => x.exp === target);
      D.label(g, '= ' + inPrefix(target) + ' ' + rT.p + unit, px + pw / 2, py, { align: 'center', size: wide ? 18 : 16, bold: true, mono: true, color: T.accent });
      py += wide ? 30 : 24;
      if (prevTarget !== target) {
        const steps = (prevTarget - target) / 3;
        const right = steps > 0;
        const txt = (right ? 'smaller prefix: × ' : 'bigger prefix: ÷ ') + K.decimalText('1', Math.abs(prevTarget - target)).replace(/ /g, ' ') + ' — point moves ' + Math.abs(prevTarget - target) + ' places ' + (right ? 'right' : 'left');
        D.label(g, txt, px + pw / 2, py, { align: 'center', size: 12, color: T.muted });
      } else {
        D.label(g, 'one rung = a factor of 1000 = three decimal places', px + pw / 2, py, { align: 'center', size: 12, color: T.muted });
      }
      // rule card (wide only — the phone layout has no room)
      if (wide) {
        const cy0 = Math.max(py + 22, ly + 9 * rh - 2 - 100);
        const chh = 100;
        g.save();
        D.roundRect(g, px, cy0, pw, chh, 10);
        g.fillStyle = K.rgba(T.muted, T.dark ? 0.1 : 0.06);
        g.fill();
        g.strokeStyle = K.rgba(T.muted, 0.25);
        g.lineWidth = 1;
        g.stroke();
        g.restore();
        D.label(g, 'Two rules for moving between rungs', px + 14, cy0 + 18, { size: 12, bold: true, color: T.ink });
        const r1 = '▲  bigger prefix (k → M → G):  number ÷ 1000, point 3 places left';
        const r2 = '▼  smaller prefix (m → µ → n):  number × 1000, point 3 places right';
        // shrink the font if the panel is narrow so nothing spills over the card
        g.font = '12px ' + T.font;
        const fs = Math.max(9.5, Math.min(12, (12 * (pw - 28)) / Math.max(g.measureText(r1).width, g.measureText(r2).width)));
        D.label(g, r1, px + 14, cy0 + 44, { size: fs, color: T.ink });
        D.label(g, r2, px + 14, cy0 + 66, { size: fs, color: T.ink });
        D.label(g, 'The quantity itself never changes — only how it is written.', px + 14, cy0 + 88, { size: 11.5, color: T.muted });
      }
      if (Pa !== target && !loop.running && EL.settings.get('motion') !== 'reduced') loop.play();
      if (Pa === target && loop.running) setTimeout(() => loop.pause(), 0);
    }

    /* ---------------- narration ---------------- */
    const roS = ctx.readout('Scientific');
    const roE = ctx.readout('Engineering', { color: 'var(--c-good)' });
    const roC = ctx.readout('Chosen prefix', { big: true, color: 'var(--c-accent)' });
    function update() {
      const er = engRung(v);
      const rT = P.find((x) => x.exp === target);
      roS.set(sci() + ' ' + unit);
      roE.set(inPrefix(er.exp) + ' ' + er.p + unit);
      roC.set(inPrefix(target) + ' ' + rT.p + unit);
      let md = rT.exp
        ? '**' + inPrefix(0) + ' ' + unit + '** = **' + inPrefix(target) + ' ' + rT.p + unit + '** (' + rT.name + ', × 10' + K.sup(rT.exp) + '). '
        : '**' + inPrefix(0) + ' ' + unit + '**, written in the plain unit with no prefix. ';
      if (prevTarget !== target) {
        const up = target > prevTarget;
        md += 'Moving to a ' + (up ? '**bigger** prefix makes the number **smaller** (÷ 1000 per rung, point moves left).' : '**smaller** prefix makes the number **bigger** (× 1000 per rung, point moves right).') + ' ';
      }
      md += 'Engineering notation picks the rung that leaves a number from 1 to 999 — here **' + (er.p || 'no prefix') + (er.p ? unit : '') + '**.';
      ctx.note(md);
      ctx.emit({ value: v, unit, prefix: rT.p });
    }
    function select(exp) {
      if (exp === target) return;
      prevTarget = target;
      target = exp;
      if (EL.settings.get('motion') === 'reduced') Pa = target;
      update();
      loop.play();
      loop.redraw();
    }

    /* ---------------- controls ---------------- */
    const { h } = U;
    const inp = h('input.q-input', { type: 'text', value: String(v), 'aria-label': 'Quantity', autocomplete: 'off', spellcheck: 'false' });
    inp.style.width = '9em';
    const unitSel = h('select', { 'aria-label': 'Unit' });
    [['A', 'A (ampere)'], ['V', 'V (volt)'], ['Ω', 'Ω (ohm)'], ['W', 'W (watt)'], ['F', 'F (farad)'], ['Hz', 'Hz (hertz)'], ['s', 's (second)'], ['C', 'C (coulomb)'], ['J', 'J (joule)']].forEach(([u, l]) => {
      const o = h('option', { value: u }, l);
      if (u === unit) o.selected = true;
      unitSel.appendChild(o);
    });
    unitSel.addEventListener('change', () => { unit = unitSel.value; update(); loop.redraw(); });
    const msg = h('span.muted', { style: { fontSize: '.8rem' } });
    const apply = () => {
      // schematic shorthand, as on the resistor tool: 4k7 = 4.7 k, 2M2 = 2.2 M, 4R7 = 4.7
      const typed = String(inp.value).trim().replace(/^(\d+)([RkKMGmµunp])(\d+)$/, (s, a, p, b) => a + '.' + b + (p === 'R' ? '' : p === 'K' ? 'k' : p));
      const n = U.parseNum(typed, unit);
      if (!isFinite(n) || n === 0 || Math.abs(n) > 1e15 || Math.abs(n) < 1e-15) {
        msg.textContent = 'Enter a non-zero number, e.g. 0.0047 or 4.7m';
        return;
      }
      msg.textContent = '';
      v = n;
      prevTarget = target;
      target = engRung(v).exp;
      Pa = target;
      prevTarget = target;
      update();
      loop.redraw();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    const box = h('div.ctl', h('span.ctl-label', 'Quantity'), h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } }, inp, unitSel, EL.ui.button('Show', apply, 'small'), msg));
    ctx.controlsEl.appendChild(box);
    ctx.button('Bigger prefix', () => select(Math.min(12, target + 3)), 'small ghost');
    ctx.button('Smaller prefix', () => select(Math.max(-12, target - 3)), 'small ghost');
    ctx.button('Engineering choice', () => select(engRung(v).exp), 'small ghost');
    ctx.button('Random', () => {
      const bases = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 47, 100, 220, 330, 470];
      const e = Math.floor(Math.random() * 7) * 3 - 12;
      v = Number((bases[Math.floor(Math.random() * bases.length)] * Math.pow(10, e)).toPrecision(4));
      if (Math.abs(v) >= 1e12) v /= 1000;
      inp.value = String(v);
      target = engRung(v).exp;
      Pa = target;
      prevTarget = target;
      update();
      loop.redraw();
    }, 'small ghost', 'reset');

    c.cv.style.cursor = 'pointer';
    c.cv.addEventListener('pointerdown', (e) => {
      const p = c.pos(e);
      const hit = hits.find((r) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1);
      if (hit) select(hit.exp);
    });

    const loop = ctx.loop((dt) => draw(dt));
    ctx.onSettings(() => loop.redraw());
    update();
    return {
      state: () => ({ value: v, unit, prefix: (P.find((x) => x.exp === target) || {}).p }),
      set: (p) => {
        if (p.value != null) { v = Number(p.value); inp.value = String(v); target = engRung(v).exp; Pa = target; prevTarget = target; }
        if (p.unit) { unit = p.unit; unitSel.value = unit; }
        if (p.prefix != null) { const r = P.find((x) => x.p === p.prefix); if (r) select(r.exp); }
        update();
        loop.redraw();
      },
    };
  },
});
