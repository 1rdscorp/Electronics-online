/* Digital → numbers: float-explorer — IEEE 754 half and single precision, bit by bit.
 * Click bits or type a decimal (or hex) value: sign, stored and unbiased exponent, significand with
 * its hidden bit, the exact value, the neighboring floats and the ULP; special values highlighted. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const { h, esc } = EL.util;

  const KIND = {
    normal: ['normal number', 'good'],
    subnormal: ['subnormal number', 'warn'],
    zero: ['zero', 'acc'],
    inf: ['infinity', 'bad'],
    nan: ['NaN (not a number)', 'bad'],
  };

  EL.sim('float-explorer', {
    title: 'IEEE 754 floating-point explorer',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'numbers',
    description: 'IEEE 754 half and single precision bit by bit: sign, biased exponent and fraction with the hidden 1, the exact value stored, the neighboring floats and the spacing (ULP). Zeros, subnormals, infinities and NaN are marked.',
    howto:
      '* **Click any bit** to flip it (or focus the bits and use the arrow keys and Space).\n' +
      '* **Type a decimal** (such as 0.1, −6.5, 1e-5 or inf): the nearest float is stored and the rounding error is shown. You can also type the bit pattern in **hex**.\n' +
      '* **Next up / next down** step to the neighboring float: the step is one ULP.\n' +
      '* The strip at the bottom shows where the value sits between the smallest subnormal and overflow (log scale).',
    defaults: { fmt: 'single', x: 0.1 },
    autoplay: false,
    create(root, params, ctx) {
      A.css();
      let F = params.fmt === 'half' ? A.FMT.half : A.FMT.single;
      let u = 0;
      let typedX = null; // the decimal the learner typed (null after clicking bits)
      let kbd = false, focusBit = F.bits - 1;

      /* ---------------- HTML parts */
      const wrap = h('div.ak-wrap');
      const cvWrap = h('div');
      const fieldsEl = h('div.dl-fields');
      const mkField = (label, pre, mode) => {
        const inp = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', inputmode: mode, 'aria-label': label });
        const row = h('div.dl-in-row', pre ? h('span.dl-pre', pre) : null, inp);
        fieldsEl.appendChild(h('label.dl-field', h('span', label), row));
        inp.addEventListener('keydown', (e) => e.key === 'Enter' && inp.blur());
        return { inp, row };
      };
      const fDec = mkField('Decimal value', '', 'decimal');
      const fHex = mkField('Bit pattern in hex', '0x', 'text');
      const msg = h('div.dl-msg');
      const cards = h('div.ak-row.ak-wide-cards');
      const kvFields = h('div.ak-kv');
      const kvValue = h('div.ak-kv');
      const kvFmt = h('div.ak-kv');
      const kindBox = h('div.ak-pills');
      const formula = h('p.ak-small');
      cards.append(h('div.ak-card', h('h4', 'Fields'), kvFields, formula), h('div.ak-card', h('h4', 'Value'), kindBox, kvValue), h('div.ak-card', h('h4', 'Format'), kvFmt));
      wrap.append(cvWrap, fieldsEl, msg, cards);
      root.appendChild(wrap);

      fDec.inp.addEventListener('input', () => {
        const v = A.parseDec(fDec.inp.value);
        if (v == null) {
          fDec.row.classList.add('bad');
          msg.textContent = fDec.inp.value.trim() ? 'Type a decimal number such as 0.1, −6.5, 6.02e23 or inf.' : '';
          return;
        }
        fDec.row.classList.remove('bad');
        msg.textContent = '';
        setValue(v, true);
      });
      fDec.inp.addEventListener('blur', () => syncFields());
      fHex.inp.addEventListener('input', () => {
        const s = fHex.inp.value.trim().replace(/^0x/i, '').replace(/[\s_]/g, '');
        const ok = /^[0-9a-f]+$/i.test(s) && s.length <= F.bits / 4;
        if (!ok) {
          fHex.row.classList.add('bad');
          msg.textContent = s ? 'Type up to ' + F.bits / 4 + ' hex digits, such as ' + (F.bits === 32 ? '3DCCCCCD' : '2E66') + '.' : '';
          return;
        }
        fHex.row.classList.remove('bad');
        msg.textContent = '';
        typedX = null;
        u = parseInt(s, 16);
        refresh(true);
      });
      fHex.inp.addEventListener('blur', () => syncFields());

      function syncFields(skip) {
        const d = A.decode(u, F);
        if (skip !== 'dec' && document.activeElement !== fDec.inp) fDec.inp.value = typedX != null ? fmtTyped(typedX) : A.shortest(d).replace('−', '-').replace(' × 10', 'e').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/, (m) => supToNum(m));
        if (skip !== 'hex' && document.activeElement !== fHex.inp) fHex.inp.value = A.hex(u, F.bits);
        fDec.row.classList.remove('bad');
        fHex.row.classList.remove('bad');
      }
      // 2^e as text: '= value' when the decimal shown is exact (2¹ = 2, 2⁻³ = 0.125), '≈ value' when it is rounded
      const pow2Text = (e, dig) => '2' + A.sup(e) + (A.exact(1, e).digits.length <= dig ? ' = ' : ' ≈ ') + A.num(2 ** e, dig);
      // US digit groups in the whole part of a long plain decimal: 16777216 → 16,777,216
      const group = (txt) => txt.replace(/^(−?)(\d{5,})(?=$|[.…])/, (m, sg, int) => sg + int.replace(/\B(?=(\d{3})+$)/g, ','));
      const SUPN = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
      const supToNum = (s) => s.split('').map((c) => SUPN[c] || c).join('');
      const fmtTyped = (v) => (Number.isNaN(v) ? 'NaN' : v === Infinity ? 'inf' : v === -Infinity ? '-inf' : Object.is(v, -0) ? '-0' : String(v));

      /* ---------------- canvas */
      const narrow = (w) => w < 640;
      // the bit rows: desktop one row; phones split sign+exponent / fraction / fraction
      function layout(W) {
        const nar = narrow(W);
        const fb = F.fb, eb = F.eb;
        const pad = nar ? 6 : 14;
        if (!nar) {
          const gap = 12;
          const cw = Math.min(40, (W - 2 * pad - 2 * gap) / F.bits);
          const ch = Math.min(38, Math.max(28, cw * 1.05));
          const x0 = (W - (cw * F.bits + 2 * gap)) / 2;
          const rows = [{ y: 50, start: F.bits - 1, end: 0, x0, gaps: [F.bits - 1, fb + eb], gap }];
          return { nar, pad, cw, ch, rows, noteY: 50 + ch + 46, stripY: 50 + ch + 104, H: 50 + ch + 104 + 62 };
        }
        const half = Math.ceil(fb / 2);
        const maxCells = Math.max(eb + 1 + 1, half);
        const cw = Math.min(34, (W - 2 * pad - 10) / maxCells);
        const ch = Math.min(34, Math.max(26, cw * 1.1));
        const rowH = ch + 52;
        const rows = [];
        const y0 = 46;
        const xs = (cells, g) => (W - (cw * cells + g)) / 2;
        rows.push({ y: y0, start: F.bits - 1, end: fb, x0: xs(eb + 1, 10), gaps: [F.bits - 1], gap: 10 });
        rows.push({ y: y0 + rowH, start: fb - 1, end: fb - half, x0: xs(half, 0), gaps: [], gap: 0 });
        rows.push({ y: y0 + 2 * rowH, start: fb - half - 1, end: 0, x0: xs(fb - half, 0), gaps: [], gap: 0 });
        const stripY = y0 + 3 * rowH + 50;
        return { nar, pad, cw, ch, rows, noteY: y0 + 3 * rowH - 2, stripY, H: stripY + 62 };
      }
      const c = A.canvas(ctx, cvWrap, (w) => layout(w).H);
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('aria-label', 'Bits of the floating-point word: arrow keys choose a bit, Space flips it');
      let rects = []; // {x, y, w, h, bit}

      const fieldOf = (bit) => (bit === F.bits - 1 ? 's' : bit >= F.fb ? 'e' : 'f');
      function draw() {
        const t = ctx.theme();
        c.clear();
        const L = layout(c.W);
        const d = A.decode(u, F);
        const col = { s: t.bad, e: t.warn, f: t.digital };
        D.label(g, F.id === 'half' ? 'Half precision (16 bits)' : 'Single precision (32 bits)', L.pad, 16, { size: 13, bold: true });
        const [kName, kCol] = KIND[d.kind];
        const pillCol = { good: t.good, warn: t.warn, acc: t.accent, bad: t.bad }[kCol];
        A.pill(g, kName, c.W - L.pad, 16, pillCol, { align: 'right' });
        rects = [];
        L.rows.forEach((row) => {
          let x = row.x0;
          const cells = [];
          for (let bit = row.start; bit >= row.end; bit--) {
            const v = Math.floor(u / 2 ** bit) % 2;
            const fld = fieldOf(bit);
            const cx = x;
            const color = col[fld];
            D.roundRect(g, cx + 1.5, row.y, L.cw - 3, L.ch, Math.min(7, L.cw * 0.22));
            g.fillStyle = v ? K.rgba(color, t.dark ? 0.32 : 0.18) : t.bg;
            g.fill();
            const hi = kbd && focusBit === bit;
            g.strokeStyle = hi ? t.accent : v ? color : K.rgba(color, 0.55);
            g.lineWidth = hi ? 2.6 : v ? 1.6 : 1.1;
            g.stroke();
            D.label(g, String(v), cx + L.cw / 2, row.y + L.ch / 2 + 0.5, { align: 'center', size: Math.max(10, Math.min(16, L.cw * 0.52)), bold: true, mono: true, color: v ? color : t.muted });
            // weight above the cell
            let top;
            if (fld === 's') top = '±';
            else if (fld === 'e') top = String(2 ** (bit - F.fb));
            else top = '2^{−' + (F.fb - bit) + '}';
            const tsz = L.cw < 22 ? 8 : L.cw < 30 ? 9 : 10;
            if (fld !== 'f' || L.cw >= 17 || (F.fb - bit) % 2 === 1) D.label(g, top, cx + L.cw / 2, row.y - 8, { align: 'center', size: tsz, mono: true, color: t.muted });
            rects.push({ x: cx, y: row.y, w: L.cw, h: L.ch, bit });
            cells.push({ bit, x: cx });
            x += L.cw;
            if (row.gaps.includes(bit)) x += row.gap;
          }
          // brackets under each field present in this row
          const by = row.y + L.ch + 6;
          ['s', 'e', 'f'].forEach((fld) => {
            const cs = cells.filter((q) => fieldOf(q.bit) === fld);
            if (!cs.length) return;
            const xa = cs[0].x + 2, xb = cs[cs.length - 1].x + L.cw - 2;
            g.strokeStyle = col[fld];
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(xa, by);
            g.lineTo(xa, by + 5);
            g.lineTo(xb, by + 5);
            g.lineTo(xb, by);
            g.stroke();
            let lab;
            if (fld === 's') lab = L.nar ? 's=' + d.s : 'sign ' + d.s;
            else if (fld === 'e') lab = 'exponent E = ' + d.E + (L.nar ? '' : ' (' + F.eb + ' bits)');
            else {
              const all = cs.length === F.fb;
              lab = all ? 'fraction f (' + F.fb + ' bits)' : 'fraction bits ' + cs[0].bit + '…' + cs[cs.length - 1].bit;
            }
            const xm = (xa + xb) / 2;
            D.label(g, lab, xm, by + 18, { align: 'center', size: L.nar ? 10.5 : 11, bold: true, color: col[fld] });
          });
        });
        // what the exponent field means
        const note = d.kind === 'normal' ? 'e = E − ' + F.bias + ' = ' + d.e + ', hidden bit 1'
          : d.kind === 'subnormal' ? 'E = 0: subnormal, e = ' + (1 - F.bias) + ', hidden bit 0'
          : d.kind === 'zero' ? 'E = 0 and f = 0: zero'
          : d.kind === 'inf' ? 'E all ones, f = 0: infinity'
          : 'E all ones, f ≠ 0: NaN';
        D.label(g, note, c.W / 2, L.noteY, { align: 'center', size: L.nar ? 11 : 12, bold: true, color: pillCol });

        // the magnitude strip (log scale)
        drawStrip(t, L, d);
      }

      function drawStrip(t, L, d) {
        const y = L.stripY;
        const lo = 1 - F.bias - F.fb; // smallest subnormal exponent
        const mn = 1 - F.bias; // smallest normal exponent
        const hi = F.bias + 1; // overflow
        const x0 = L.pad + (L.nar ? 8 : 40), x1 = c.W - L.pad - (L.nar ? 22 : 60);
        const X = (e) => x0 + ((e - lo) / (hi - lo)) * (x1 - x0);
        D.label(g, L.nar ? 'magnitude |x| (log scale)' : 'where |x| sits: from the smallest subnormal to overflow (log scale)', L.pad, y - 26, { size: 11, bold: true, color: t.muted });
        const band = (a, b, color, text) => {
          g.fillStyle = K.rgba(color, t.dark ? 0.26 : 0.16);
          g.fillRect(X(a), y - 8, X(b) - X(a), 16);
          if (text && X(b) - X(a) > text.length * 6) D.label(g, text, (X(a) + X(b)) / 2, y + 0.5, { align: 'center', size: 10, bold: true, color });
        };
        band(lo, mn, t.warn, 'subnormal');
        band(mn, hi, t.good, 'normal numbers');
        g.fillStyle = K.rgba(t.bad, t.dark ? 0.3 : 0.18);
        g.fillRect(X(hi), y - 8, L.nar ? 18 : 30, 16);
        D.label(g, '∞', X(hi) + (L.nar ? 9 : 15), y + 0.5, { align: 'center', size: 12, bold: true, color: t.bad });
        const tick = (e, txt) => {
          g.strokeStyle = t.ink;
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(X(e), y + 8);
          g.lineTo(X(e), y + 13);
          g.stroke();
          D.label(g, txt, X(e), y + 24, { align: 'center', size: 10, mono: true, color: t.muted });
        };
        tick(lo, '2^{' + A.minus(lo) + '}');
        if (X(mn) - X(lo) > 46) tick(mn, '2^{' + A.minus(mn) + '}');
        tick(0, '1');
        tick(hi, '2^{' + hi + '}');
        // marker
        let e = null;
        if (d.kind === 'normal' || d.kind === 'subnormal') e = Math.log2(Math.abs(d.value));
        const mx = d.kind === 'zero' ? X(lo) - 8 : d.kind === 'inf' ? X(hi) + (L.nar ? 9 : 15) : e != null ? X(e) : null;
        if (mx != null) {
          g.fillStyle = t.accent;
          g.beginPath();
          g.moveTo(mx, y - 9);
          g.lineTo(mx - 6, y - 19);
          g.lineTo(mx + 6, y - 19);
          g.closePath();
          g.fill();
        }
        if (d.kind === 'normal' || d.kind === 'subnormal') {
          const ul = 'spacing here: 1 ULP = ' + pow2Text(d.exp2, 4);
          D.label(g, ul, c.W / 2, y + 44, { align: 'center', size: L.nar ? 10.5 : 11.5, bold: true, color: t.accent });
        } else if (d.kind === 'zero') D.label(g, 'zero sits below the smallest subnormal', c.W / 2, y + 44, { align: 'center', size: 11, color: t.muted });
        else if (d.kind === 'nan') D.label(g, 'NaN has no place on the number line', c.W / 2, y + 44, { align: 'center', size: 11, color: t.bad });
        else D.label(g, 'beyond the largest finite value', c.W / 2, y + 44, { align: 'center', size: 11, color: t.bad });
      }

      /* ---------------- cards */
      function renderCards() {
        const d = A.decode(u, F);
        const kv = (rows) => rows.map(([k, v]) => '<span>' + k + '</span><b>' + esc(v) + '</b>').join('');
        const fbits = A.bin(d.f, F.fb);
        const fshow = fbits.replace(/0+$/, '') || '0';
        const fRows = [
          ['Sign s', d.s + (d.s ? '  (negative)' : '  (positive)')],
          ['Exponent E (stored)', d.E + ' = ' + A.bin(d.E, F.eb) + '₂'],
        ];
        if (d.kind === 'normal') fRows.push(['Exponent e = E − ' + F.bias, A.minus(d.e)]);
        else if (d.kind === 'subnormal' || d.kind === 'zero') fRows.push(['Exponent e', A.minus(1 - F.bias) + ' (fixed for E = 0)']);
        else fRows.push(['Exponent e', '— (E all ones is reserved)']);
        fRows.push(['Fraction f', fbits]);
        if (d.kind === 'normal' || d.kind === 'subnormal') {
          fRows.push(['Significand', d.hidden + '.' + fshow + '₂ = ' + A.minus(String(d.sig / 2 ** F.fb))]);
        }
        kvFields.innerHTML = kv(fRows);
        let fm = '';
        if (d.kind === 'normal') fm = 'value = (−1)<sup>' + d.s + '</sup> × 1.f × 2<sup>' + A.minus(d.e) + '</sup> = ' + (d.s ? '−' : '') + esc(A.minus(String(d.sig / 2 ** F.fb))) + ' × 2<sup>' + A.minus(d.e) + '</sup>';
        else if (d.kind === 'subnormal') fm = 'value = (−1)<sup>' + d.s + '</sup> × 0.f × 2<sup>' + A.minus(1 - F.bias) + '</sup> (no hidden 1)';
        else if (d.kind === 'zero') fm = 'E = 0 and f = 0 is ' + (d.s ? 'minus' : 'plus') + ' zero; +0 and −0 compare equal.';
        else if (d.kind === 'inf') fm = 'E all ones with f = 0 is ' + (d.s ? '−∞' : '+∞') + ': the result of overflow or of dividing a non-zero number by zero.';
        else fm = 'E all ones with f ≠ 0 is NaN, the result of 0/0, ∞ − ∞ or √−1. NaN is not equal to anything, not even itself.';
        formula.innerHTML = fm;

        const [kName, kCol] = KIND[d.kind];
        kindBox.innerHTML = '<span class="ak-tag ' + kCol + '">' + kName + '</span>';
        const vRows = [['Exact value', group(A.exactText(d, 60))]];
        if (d.kind === 'normal' || d.kind === 'subnormal') {
          vRows.push(['Shortest decimal', A.shortest(d)]);
          vRows.push(['1 ULP here', pow2Text(d.exp2, 6)]);
        }
        if (d.kind !== 'nan') {
          const nb = (v) => {
            const dd = A.decode(v, F);
            return (dd.kind === 'normal' || dd.kind === 'subnormal') && A.exactDigits(dd) <= 10 ? group(A.exactText(dd)) : A.shortest(dd);
          };
          vRows.push(['Next float up', nb(A.nextUp(u, F))]);
          vRows.push(['Next float down', nb(A.nextDown(u, F))]);
        }
        if (typedX != null && isFinite(typedX)) {
          vRows.push(['You typed', A.num(typedX, 17)]);
          const err = d.value - typedX;
          vRows.push(['Rounding error', !isFinite(err) ? 'overflow to ' + A.num(d.value) : err === 0 ? '0 (stored exactly)' : (err > 0 ? '+' : '') + A.num(err, 4) + (typedX !== 0 ? '  (relative ' + A.num(Math.abs(err / typedX), 3) + ')' : '')]);
        }
        kvValue.innerHTML = kv(vRows);
        const fm2 = [
          ['Bits: sign / E / f', '1 / ' + F.eb + ' / ' + F.fb],
          ['Exponent bias', String(F.bias)],
          ['Largest finite', A.num(A.decode(A.special('max', F), F).value, 6)],
          ['Smallest normal', '2' + A.sup(1 - F.bias) + ' ≈ ' + A.num(2 ** (1 - F.bias), 4)],
          ['Smallest subnormal', '2' + A.sup(1 - F.bias - F.fb) + ' ≈ ' + A.num(2 ** (1 - F.bias - F.fb), 4)],
          ['ULP of 1 (machine epsilon)', '2' + A.sup(-F.fb) + ' ≈ ' + A.num(2 ** -F.fb, 4)],
          ['Decimal digits', '≈ ' + ((F.fb + 1) * Math.log10(2)).toFixed(1)],
        ];
        kvFmt.innerHTML = kv(fm2);
        const d2 = A.decode(u, F);
        roV.set(A.shortest(d2));
        roH.set('0x' + A.hex(u, F.bits));
      }

      function refresh(fromField) {
        loop.redraw();
        renderCards();
        if (fromField === true) syncFields(document.activeElement === fDec.inp ? 'dec' : document.activeElement === fHex.inp ? 'hex' : null);
        else syncFields();
        ctx.emit(api.state());
      }
      function setValue(v, fromField) {
        typedX = v;
        u = A.encode(v, F);
        refresh(fromField);
      }
      function setFormat(id) {
        const v = A.decode(u, F).value;
        F = id === 'half' ? A.FMT.half : A.FMT.single;
        segF.set(F.id);
        focusBit = Math.min(focusBit, F.bits - 1);
        // keep the same number (rounded into the new format)
        const keep = typedX != null ? typedX : v;
        u = A.encode(keep, F);
        refresh();
      }
      function flip(bit) {
        typedX = null;
        u = Math.floor(u / 2 ** bit) % 2 ? u - 2 ** bit : u + 2 ** bit;
        refresh();
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });

      /* ---------------- controls */
      const gfm = ctx.group('Format');
      const segF = ctx.segmented({ label: 'Precision', options: [['half', 'half (16-bit)'], ['single', 'single (32-bit)']], value: F.id, group: gfm, onChange: (v) => setFormat(v) });
      const gst = ctx.group('Step');
      ctx.button('◀ Next down', () => { typedX = null; u = A.nextDown(u, F); refresh(); }, '', null, gst);
      ctx.button('Next up ▶', () => { typedX = null; u = A.nextUp(u, F); refresh(); }, '', null, gst);
      ctx.button('± Flip sign', () => flip(F.bits - 1), '', null, gst);
      const gp = ctx.group('Special values');
      const pillWrap = h('div.ak-pills');
      [['+0', '+0'], ['−0', '-0'], ['1', 'one'], ['0.1', 0.1], ['min subnormal', 'minsub'], ['max subnormal', 'maxsub'], ['min normal', 'minnorm'], ['max finite', 'max'], ['+∞', '+inf'], ['NaN', 'nan']].forEach(([lab, sp]) => {
        const b = h('button', { type: 'button' }, lab);
        b.addEventListener('click', () => {
          if (typeof sp === 'number') setValue(sp);
          else {
            typedX = null;
            u = A.special(sp, F);
            refresh();
          }
        });
        pillWrap.appendChild(b);
      });
      gp.appendChild(pillWrap);
      const roV = ctx.readout('Value');
      const roH = ctx.readout('Hex');

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const i = A.hit(rects, p, 2);
        if (i >= 0) {
          focusBit = rects[i].bit;
          flip(rects[i].bit);
        }
      });
      c.cv.addEventListener('focus', () => ((kbd = true), loop.redraw()));
      c.cv.addEventListener('blur', () => ((kbd = false), loop.redraw()));
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') focusBit = Math.min(F.bits - 1, focusBit + 1);
        else if (e.key === 'ArrowRight') focusBit = Math.max(0, focusBit - 1);
        else if (e.key === ' ' || e.key === 'Enter') flip(focusBit);
        else return;
        e.preventDefault();
        loop.redraw();
      });

      const api = {
        state: () => {
          const d = A.decode(u, F);
          const fin = d.kind !== 'nan' && d.kind !== 'inf';
          return {
            fmt: F.id, bits: A.bin(u, F.bits), hex: A.hex(u, F.bits), code: u,
            sign: d.s, E: d.E, e: fin ? (d.kind === 'normal' ? d.e : 1 - F.bias) : null, frac: d.f, hidden: fin ? d.hidden || 0 : null,
            significand: fin ? d.sig / 2 ** F.fb : null, kind: d.kind, value: d.value,
            ulp: fin ? 2 ** d.exp2 : null,
            next: d.kind === 'nan' ? NaN : A.decode(A.nextUp(u, F), F).value,
            prev: d.kind === 'nan' ? NaN : A.decode(A.nextDown(u, F), F).value,
            typed: typedX, error: typedX != null && isFinite(typedX) ? d.value - typedX : null,
            absError: typedX != null && isFinite(typedX) ? Math.abs(d.value - typedX) : null,
          };
        },
        set(p) {
          if (p.fmt && p.fmt !== F.id) setFormat(p.fmt);
          if (p.x != null) {
            const v = typeof p.x === 'number' ? p.x : A.parseDec(p.x);
            if (v != null) setValue(v);
          }
          if (p.hex != null) {
            typedX = null;
            u = parseInt(String(p.hex).replace(/^0x/i, ''), 16) % 2 ** F.bits;
          }
          if (p.bits != null) {
            typedX = null;
            u = parseInt(String(p.bits).replace(/\s/g, ''), 2) % 2 ** F.bits;
          }
          if (p.special) {
            typedX = null;
            u = A.special(p.special, F);
          }
          if (p.step) {
            typedX = null;
            u = p.step > 0 ? A.nextUp(u, F) : A.nextDown(u, F);
          }
          refresh();
        },
        destroy() {},
      };
      // initial value
      const x0 = params.x != null ? (typeof params.x === 'number' ? params.x : A.parseDec(params.x)) : 1;
      typedX = x0;
      u = A.encode(x0, F);
      setTimeout(() => {
        renderCards();
        syncFields();
      }, 0);
      return api;
    },
  });
})();
