/* Digital → numbers: fixed-point-explorer — store a decimal number in Qm.n fixed point.
 * m integer bits (the sign bit counts as one of them when the format is signed) and n fraction bits.
 * Shows the bit weights, the stored code, the value it represents, the error, the range and the
 * resolution, and what happens on overflow (wrap around or saturate) and with each rounding rule. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const { h } = EL.util;

  EL.sim('fixed-point-explorer', {
    title: 'Fixed-point explorer (Qm.n)',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Type a decimal number and see how a Qm.n fixed-point word stores it: the bit weights, the stored bits, the value they represent, the rounding error, the range and resolution, and what overflow does.',
    howto:
      '* Choose the format with **m** (integer bits, the sign bit included when signed) and **n** (fraction bits), or pick a preset.\n' +
      '* **Type a decimal value.** The word stores the nearest code (or the code below it when truncating). The lower number line zooms in on the codes around your value.\n' +
      '* **Click a bit** (or use the arrow keys and Space) to flip it and read the value straight from the weights.\n' +
      '* Type a value beyond the range to see **overflow**: the bits wrap around, or the result **saturates** at the largest or smallest code.',
    defaults: { m: 4, n: 4, signed: true, x: 2.7, round: 'nearest', ovf: 'wrap' },
    autoplay: false,
    create(root, params, ctx) {
      A.css();
      let m = Math.round(Number(params.m));
      let n = Math.round(Number(params.n));
      let signed = params.signed !== false && params.signed !== 'false';
      let rnd = params.round === 'trunc' ? 'trunc' : 'nearest';
      let ovf = params.ovf === 'sat' ? 'sat' : 'wrap';
      let x = Number(params.x);
      if (!isFinite(x)) x = 0;
      let typed = String(params.x != null ? params.x : x);
      let r = null; // quantisation result
      let kbd = false, focusBit = 0;
      const MAXW = 16;

      const clampFormat = () => {
        m = Math.max(signed ? 1 : 0, Math.min(MAXW, m || 0));
        n = Math.max(0, Math.min(MAXW, n || 0));
        if (m + n > MAXW) n = MAXW - m;
        if (m + n < 1) n = 1;
      };
      clampFormat();
      const qname = () => (signed ? 'Q' : 'UQ') + m + '.' + n;
      const fmtV = (v) => (v === 0 ? '0' : A.minus(String(v)));
      const fmtE = (v) => (Math.abs(v) < 1e-15 ? '0' : (v > 0 ? '+' : '') + A.num(v, 4));
      function quantise() {
        r = A.fixed(x, m, n, signed, rnd, ovf);
      }
      quantise();

      /* ---------------- layout */
      const wrap = h('div.ak-wrap');
      const cvWrap = h('div');
      const fields = h('div.dl-fields');
      const inp = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', inputmode: 'decimal', 'aria-label': 'Decimal value to store' });
      const inRow = h('div.dl-in-row', inp);
      fields.appendChild(h('label.dl-field', h('span', 'Value to store (decimal)'), inRow));
      const msg = h('div.dl-msg');
      const cards = h('div.ak-row');
      const storedKV = h('div.dl-kv');
      const fmtKV = h('div.dl-kv');
      const sumBox = h('div.ak-small');
      const tagBox = h('div.ak-pills');
      cards.append(h('div.ak-card', h('h4', 'Stored word'), storedKV, tagBox, sumBox), h('div.ak-card', h('h4', 'Format'), fmtKV));
      wrap.append(cvWrap, fields, msg, cards);
      root.appendChild(wrap);
      inp.value = typed;
      inp.addEventListener('input', () => {
        const v = A.parseDec(inp.value);
        if (v == null || !isFinite(v)) {
          inRow.classList.add('bad');
          msg.textContent = inp.value.trim() ? 'Type a decimal number such as 2.7, −0.375 or 1e-3.' : '';
          return;
        }
        inRow.classList.remove('bad');
        msg.textContent = '';
        typed = inp.value;
        x = v;
        quantise();
        loop.redraw();
        emit();
      });
      inp.addEventListener('keydown', (e) => e.key === 'Enter' && inp.blur());

      const narrow = (w) => w < 560;
      const heightFor = (w) => (narrow(w) ? 318 : 304);
      const c = A.canvas(ctx, cvWrap, heightFor);
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('aria-label', 'Fixed-point word: arrow keys choose a bit, Space flips it');
      let rects = [];

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W, nar = narrow(W);
        const w = m + n;
        const pad = nar ? 8 : 16;
        const pointGap = 10;
        const cw = Math.min(46, (W - 2 * pad - pointGap) / w);
        const ch = Math.min(40, Math.max(26, cw * 0.95));
        const rowW = cw * w + (n > 0 && m > 0 ? pointGap : 0);
        const x0 = (W - rowW) / 2;
        const yB = 44;
        // heading
        D.label(g, qname() + (nar ? '' : signed ? '  (signed, two’s complement)' : '  (unsigned)'), pad, 16, { size: 13, bold: true, color: t.ink });
        D.label(g, w + ' bits', W - pad, 16, { align: 'right', size: 12, color: t.muted, mono: true });
        // bits, MSB first
        const bits = [];
        const tsz = cw < 26 ? 8.5 : cw < 34 ? 9.5 : 11;
        for (let k = w - 1; k >= 0; k--) {
          const e = k - n; // weight exponent
          const sign = signed && k === w - 1;
          const v = Math.floor(r.u / 2 ** k) % 2;
          bits.push({
            v,
            color: sign ? t.bad : t.digital,
            hi: kbd && focusBit === k,
            top: (sign ? '−' : '') + '2^{' + A.minus(e) + '}',
            topColor: sign ? t.bad : t.muted,
          });
        }
        rects = A.bitRow(g, bits, { x: x0, y: yB, cw, ch, point: m > 0 && n > 0 ? m - 1 : null, pointGap, topSize: tsz, topGap: 10 });
        // brackets under the integer and fraction parts
        const yBr = yB + ch + 8;
        const bracket = (i0, i1, text, col) => {
          if (i1 < i0) return;
          const xa = rects[i0].x + 2, xb = rects[i1].x + rects[i1].w - 2;
          g.strokeStyle = col;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(xa, yBr);
          g.lineTo(xa, yBr + 5);
          g.lineTo(xb, yBr + 5);
          g.lineTo(xb, yBr);
          g.stroke();
          D.label(g, text, (xa + xb) / 2, yBr + 17, { align: 'center', size: nar ? 10 : 11, color: col, bold: true });
        };
        const wide = (i0, i1) => (i1 - i0 + 1) * cw > 96;
        if (m > 0) bracket(0, m - 1, wide(0, m - 1) ? 'integer part (m = ' + m + ')' : 'm = ' + m, t.muted);
        if (n > 0) bracket(m, w - 1, wide(m, w - 1) ? 'fraction (n = ' + n + ')' : 'n = ' + n, t.muted);

        // full-range number line
        const lx0 = pad + (nar ? 26 : 70), lx1 = W - pad - (nar ? 26 : 70);
        const y1 = yB + ch + 66;
        const pos = (v) => lx0 + ((v - r.min) / (r.max - r.min || 1)) * (lx1 - lx0);
        D.label(g, nar ? 'range' : 'whole range', pad, y1 - 22, { size: 11, bold: true, color: t.muted });
        g.strokeStyle = t.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(lx0, y1);
        g.lineTo(lx1, y1);
        g.stroke();
        const tick = (v, lab, col, below = true) => {
          const xx = pos(v);
          g.strokeStyle = col || t.ink;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(xx, y1 - 5);
          g.lineTo(xx, y1 + 5);
          g.stroke();
          if (lab) D.label(g, lab, xx, below ? y1 + 16 : y1 - 14, { align: 'center', size: 10.5, mono: true, color: col || t.muted });
        };
        const endLab = (v) => (String(v).length > 8 ? A.num(v, 5) : fmtV(v));
        tick(r.min, endLab(r.min));
        tick(r.max, endLab(r.max));
        if (r.min < 0 && pos(0) - lx0 > 30 && lx1 - pos(0) > 30) tick(0, '0');
        // the typed value (may be outside) and the stored value
        const inR = x >= r.min && x <= r.max;
        const xm = inR ? pos(x) : x < r.min ? lx0 - 14 : lx1 + 14;
        g.fillStyle = r.overflow ? t.bad : t.accent;
        g.beginPath();
        g.moveTo(xm, y1 - 6);
        g.lineTo(xm - 6, y1 - 16);
        g.lineTo(xm + 6, y1 - 16);
        g.closePath();
        g.fill();
        if (!inR) D.label(g, x < r.min ? '◀' : '▶', xm, y1 + 1, { align: 'center', size: 11, color: t.bad });
        D.dot(g, pos(r.value), y1, 5.5, t.good);

        // zoomed number line: neighbouring codes
        const y2 = y1 + 84;
        const span = nar ? 2 : 3;
        const zx0 = pad + 8, zx1 = W - pad - 8;
        const step = (zx1 - zx0) / (2 * span + 1);
        // label the ticks with their values if they fit, otherwise with their integer codes
        let longest = 0;
        for (let k = -span; k <= span; k++) longest = Math.max(longest, fmtV((r.q + k) / 2 ** n).length);
        const fits = longest * 6.4 < step - 6;
        D.label(g, (nar ? 'zoom: nearby codes' : 'zoom: the codes around the stored value') + (fits ? '' : ' (labelled with the integer code q)'), pad, y2 - 34, { size: 11, bold: true, color: t.muted });
        const zpos = (v) => zx0 + step * (span + 0.5) + ((v - r.value) / r.res) * step;
        g.strokeStyle = t.line;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(zx0, y2);
        g.lineTo(zx1, y2);
        g.stroke();
        for (let k = -span; k <= span; k++) {
          const q = r.q + k;
          const ok = q >= r.cmin && q <= r.cmax;
          const xx = zpos(r.value + k * r.res);
          g.strokeStyle = ok ? t.ink : t.line;
          g.lineWidth = k === 0 ? 2.4 : 1.4;
          g.setLineDash(ok ? [] : [3, 3]);
          g.beginPath();
          g.moveTo(xx, y2 - 7);
          g.lineTo(xx, y2 + 7);
          g.stroke();
          g.setLineDash([]);
          const lab = !ok ? '—' : fits ? fmtV(q / 2 ** n) : 'q=' + fmtV(q);
          D.label(g, lab, xx, y2 + 20, { align: 'center', size: nar ? 9.5 : 10.5, mono: true, color: k === 0 ? t.good : ok ? t.muted : t.line, bold: k === 0 });
        }
        if (!fits) D.label(g, '= ' + fmtV(r.value), zpos(r.value), y2 + 34, { align: 'center', size: nar ? 10 : 10.5, mono: true, bold: true, color: t.good });
        D.dot(g, zpos(r.value), y2, 6, t.good);
        // the true value, if it is near enough to show
        const tx = zpos(x);
        if (tx >= zx0 - 2 && tx <= zx1 + 2) {
          g.fillStyle = t.accent;
          g.beginPath();
          g.moveTo(tx, y2 - 6);
          g.lineTo(tx - 6, y2 - 17);
          g.lineTo(tx + 6, y2 - 17);
          g.closePath();
          g.fill();
          D.label(g, 'x', tx, y2 - 25, { align: 'center', size: 11, bold: true, color: t.accent });
          if (Math.abs(r.error) > 1e-15) {
            const a = Math.min(tx, zpos(r.value)), b = Math.max(tx, zpos(r.value));
            if (b - a > 4) {
              g.strokeStyle = t.warn;
              g.lineWidth = 1.6;
              g.beginPath();
              g.moveTo(a, y2 - 11);
              g.lineTo(b, y2 - 11);
              g.stroke();
            }
          }
        } else {
          D.label(g, 'x = ' + A.num(x, 6) + ' is off this scale', (zx0 + zx1) / 2, y2 - 22, { align: 'center', size: 10.5, color: t.bad, bold: true });
        }
        // legend
        const ly = y2 + 54;
        g.fillStyle = t.accent;
        g.beginPath();
        g.moveTo(pad + 6, ly + 4);
        g.lineTo(pad, ly - 6);
        g.lineTo(pad + 12, ly - 6);
        g.closePath();
        g.fill();
        D.label(g, 'value you typed', pad + 18, ly - 1, { size: 10.5, color: t.muted });
        const lx = pad + (nar ? 128 : 150);
        D.dot(g, lx + 5, ly - 1, 5, t.good);
        D.label(g, 'value the word stores', lx + 16, ly - 1, { size: 10.5, color: t.muted });

        renderCards();
      }

      function renderCards() {
        const w = m + n;
        const bstr = A.bin(r.u, w);
        const withPoint = n > 0 && m > 0 ? bstr.slice(0, m) + '.' + bstr.slice(m) : m === 0 ? '.' + bstr : bstr;
        const rows = [
          ['Bits', withPoint],
          ['Hex', '0x' + A.hex(r.u, w)],
          ['Integer code', fmtV(r.q) + ' = value × 2' + A.sup(n)],
          ['Represents', fmtV(r.value)],
          ['Error (stored − typed)', fmtE(r.error)],
        ];
        storedKV.innerHTML = rows.map(([k, v]) => '<span>' + k + '</span><b>' + EL.util.esc(v) + '</b>').join('');
        const fr = [
          ['Word length', w + ' bits (' + 2 ** w + ' codes)'],
          ['Range', fmtV(r.min) + ' … ' + fmtV(r.max)],
          ['Resolution 2' + A.sup(-n), A.num(r.res, 8)],
          ['Max rounding error', rnd === 'trunc' ? 'just under ' + A.num(r.res, 6) : A.num(r.res / 2, 6) + ' (half a step)'],
        ];
        fmtKV.innerHTML = fr.map(([k, v]) => '<span>' + k + '</span><b>' + EL.util.esc(v) + '</b>').join('');
        // sum of weights of the 1 bits
        const terms = [];
        for (let k = w - 1; k >= 0; k--) {
          if (Math.floor(r.u / 2 ** k) % 2) {
            const wt = 2 ** (k - n) * (signed && k === w - 1 ? -1 : 1);
            terms.push(wt);
          }
        }
        let sum = terms.length ? terms.map((v, i) => (i === 0 ? fmtV(v) : v < 0 ? '− ' + fmtV(-v) : '+ ' + fmtV(v))).join(' ') : '0';
        sumBox.innerHTML = '<b>Value from the weights:</b> ' + EL.util.esc(sum) + (terms.length > 1 ? ' = ' + EL.util.esc(fmtV(r.value)) : '');
        const tags = [];
        if (r.overflow) tags.push(r.saturated ? '<span class="ak-tag warn">overflow → saturated</span>' : '<span class="ak-tag bad">overflow → wrapped around</span>');
        else if (Math.abs(r.error) < 1e-15) tags.push('<span class="ak-tag good">stored exactly</span>');
        else tags.push('<span class="ak-tag acc">' + (rnd === 'trunc' ? 'truncated' : 'rounded to nearest') + '</span>');
        tagBox.innerHTML = tags.join('');
        roV.set(fmtV(r.value));
        roE.set(fmtE(r.error));
        roR.set(A.num(r.res, 6));
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });

      /* ---------------- controls */
      const gf = ctx.group('Format');
      const slM = ctx.slider({ label: 'Integer bits m', min: 0, max: 15, step: 1, value: m, group: gf, fmt: (v) => String(v), onInput: (v) => setFormat(v, n, signed, 'm') });
      const slN = ctx.slider({ label: 'Fraction bits n', min: 0, max: 15, step: 1, value: n, group: gf, fmt: (v) => String(v), onInput: (v) => setFormat(m, v, signed, 'n') });
      const tgS = ctx.toggle({ label: 'Signed (two’s complement)', value: signed, group: gf, onChange: (v) => setFormat(m, n, v) });
      const gp = ctx.group('Presets');
      [['Q4.4', 4, 4, true], ['Q8.8', 8, 8, true], ['Q1.15', 1, 15, true], ['Q1.7', 1, 7, true], ['UQ0.8', 0, 8, false]].forEach(([lab, mm, nn, sg]) =>
        ctx.button(lab, () => setFormat(mm, nn, sg), '', null, gp));
      const gq = ctx.group('Quantiser');
      const segR = ctx.segmented({ label: 'Rounding', options: [['nearest', 'to nearest'], ['trunc', 'truncate']], value: rnd, group: gq, onChange: (v) => { rnd = v; update(); } });
      const segO = ctx.segmented({ label: 'On overflow', options: [['wrap', 'wrap around'], ['sat', 'saturate']], value: ovf, group: gq, onChange: (v) => { ovf = v; update(); } });
      const roV = ctx.readout('Stored value');
      const roE = ctx.readout('Error');
      const roR = ctx.readout('Resolution');

      function update() {
        quantise();
        loop.redraw();
        emit();
      }
      function setFormat(mm, nn, sg, changed) {
        m = mm;
        n = nn;
        signed = !!sg;
        // keep the word at most 16 bits: the slider you did not touch gives way
        if (m + n > MAXW) {
          if (changed === 'n') m = MAXW - n;
          else n = MAXW - m;
        }
        clampFormat();
        slM.set(m);
        slN.set(n);
        tgS.input.checked = signed;
        update();
      }
      function setCode(u) {
        const w = m + n;
        u = ((Math.round(u) % 2 ** w) + 2 ** w) % 2 ** w;
        x = A.fixedValue(u, m, n, signed);
        typed = fmtV(x);
        inp.value = typed.replace('−', '-');
        inRow.classList.remove('bad');
        msg.textContent = '';
        update();
      }
      function flip(k) {
        setCode(Math.floor(r.u / 2 ** k) % 2 ? r.u - 2 ** k : r.u + 2 ** k);
      }

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const i = A.hit(rects, p);
        if (i >= 0) {
          focusBit = m + n - 1 - i;
          flip(focusBit);
        }
      });
      c.cv.addEventListener('focus', () => ((kbd = true), loop.redraw()));
      c.cv.addEventListener('blur', () => ((kbd = false), loop.redraw()));
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') focusBit = Math.min(m + n - 1, focusBit + 1);
        else if (e.key === 'ArrowRight') focusBit = Math.max(0, focusBit - 1);
        else if (e.key === ' ' || e.key === 'Enter') flip(focusBit);
        else return;
        e.preventDefault();
        loop.redraw();
      });

      function emit() {
        ctx.emit(api.state());
      }
      const api = {
        state: () => ({
          m, n, w: m + n, signed, format: qname(), round: rnd, ovf, x,
          code: r.u, q: r.q, bits: A.bin(r.u, m + n), value: r.value, error: r.error, absError: Math.abs(r.error),
          min: r.min, max: r.max, res: r.res, overflow: r.overflow, saturated: r.saturated,
        }),
        set(p) {
          if (p.m != null || p.n != null || p.signed != null) setFormat(p.m != null ? Number(p.m) : m, p.n != null ? Number(p.n) : n, p.signed != null ? !!p.signed : signed);
          if (p.round) {
            rnd = p.round === 'trunc' ? 'trunc' : 'nearest';
            segR.set(rnd);
          }
          if (p.ovf) {
            ovf = p.ovf === 'sat' ? 'sat' : 'wrap';
            segO.set(ovf);
          }
          if (p.x != null) {
            x = Number(p.x);
            typed = String(p.x);
            inp.value = typed;
            inRow.classList.remove('bad');
            msg.textContent = '';
          }
          if (p.bits != null) setCode(typeof p.bits === 'string' ? parseInt(p.bits.replace(/[\s.]/g, ''), 2) : Number(p.bits));
          update();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
