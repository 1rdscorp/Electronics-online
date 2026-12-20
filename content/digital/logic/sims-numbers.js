/* Sims for Digital → Number systems:
 *   number-converter     (tool)        decimal / binary / hex / octal, clickable bits, two's complement view
 *   binary-adder-visual  (interactive) column-by-column binary addition and subtraction with carries and flags
 */
(function () {
  'use strict';
  const EL = window.EL;
  const DL = EL.dlogic;
  const { h } = EL.util;
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (n) => String(n).split('').map((c) => SUP[c] || c).join('');
  const reduced = () => EL.settings.get('motion') === 'reduced';
  const minus = (s) => String(s).replace('-', '−');
  // whole numbers as a US reader writes them in a sentence: 65,535 and −32,768
  const num = (v) => minus(Number(v).toLocaleString('en-US'));

  /* =================================================================== number-converter */
  EL.sim('number-converter', {
    title: 'Number base converter',
    kind: 'tool',
    category: 'digital',
    subcategory: 'numbers',
    autoplay: false,
    description: 'Type a number in decimal, binary, hexadecimal or octal — or flip individual bits — and see every other form, the place values, the running sum and the division working update together.',
    howto:
      '* **Type** in any of the four boxes; the others follow. Spaces and prefixes such as `0x` or `0b` are fine.\n' +
      '* **Click a bit** (or focus the drawing and use ← → and Space) to flip it. The place value of every 1 bit is added up in the note under the drawing.\n' +
      '* Switch on **Signed (two’s complement)** to see the same bit pattern read as a signed number: the most significant bit is then worth a *negative* amount.\n' +
      '* **Invert** and **+1** let you take the two’s complement by hand. The *Working* panel shows decimal → base conversion by repeated division.',
    defaults: { bits: 8, signed: false, value: 75 },
    create(root, params, ctx) {
      DL.css();
      let bits = [4, 8, 16].includes(Number(params.bits)) ? Number(params.bits) : 8;
      let signed = !!params.signed;
      let u = DL.unsigned(Math.round(Number(params.value) || 0), bits);
      let focusBit = bits - 1;
      let hasFocus = false;
      const flash = {};
      let workBase = 2;

      /* ---------- the four number fields */
      const fieldsEl = h('div.dl-fields');
      const msg = h('div.dl-msg', { 'aria-live': 'polite' });
      root.append(fieldsEl, msg);
      const fields = {};
      const mkField = (key, label, pre, suf) => {
        const inp = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', inputmode: key === 'dec' ? 'numeric' : 'text', 'aria-label': label });
        const row = h('div.dl-in-row', pre ? h('span.dl-pre', pre) : null, inp, h('span.dl-suf', suf));
        fieldsEl.appendChild(h('label.dl-field', h('span', label), row));
        inp.addEventListener('input', () => onType(key));
        inp.addEventListener('blur', () => syncFields());
        inp.addEventListener('keydown', (e) => e.key === 'Enter' && inp.blur());
        fields[key] = { inp, row };
      };
      mkField('dec', 'Decimal', '', '₁₀');
      mkField('bin', 'Binary', '', '₂');
      mkField('hex', 'Hexadecimal', '0x', '₁₆');
      mkField('oct', 'Octal', '', '₈');

      const cvWrap = h('div.dl-cv');
      root.appendChild(cvWrap);
      const work = h('div.dl-work');
      root.appendChild(work);

      const value = () => (signed ? DL.signed(u, bits) : u);

      function fitWidth(v) {
        // smallest of 4/8/16 bits that holds an (un)signed value; null if none
        for (const b of [4, 8, 16]) {
          if (b < bits) continue;
          if (signed ? v >= -(2 ** (b - 1)) && v <= 2 ** (b - 1) - 1 : v >= 0 && v <= 2 ** b - 1) return b;
        }
        return null;
      }
      function onType(key) {
        const f = fields[key];
        const raw = f.inp.value.trim();
        f.row.classList.remove('bad');
        msg.textContent = '';
        if (!raw) return;
        let v = null;
        let err = '';
        if (key === 'dec') {
          const s = raw.replace(/−/g, '-').replace(/[\s_,]/g, '');
          if (!/^[-+]?\d+$/.test(s)) err = 'Decimal uses the digits 0–9 (and a minus sign).';
          else {
            v = parseInt(s, 10);
            if (v < 0 && !signed) err = 'Negative numbers need the signed (two’s complement) view — switch it on below.';
          }
        } else if (key === 'bin') {
          const s = DL.cleanBits(raw);
          if (!/^[01]+$/.test(s)) err = 'Binary uses only the digits 0 and 1.';
          else if (s.length > 16) err = 'This tool works with up to 16 bits.';
          else {
            if (s.length > bits) setBits(s.length <= 8 ? 8 : 16, true, true);
            v = parseInt(s, 2);
            if (signed) v = DL.signed(v, bits);
          }
        } else if (key === 'hex') {
          const s = raw.replace(/^0x|^#|^\$/i, '').replace(/h$/i, '').replace(/[\s_]/g, '');
          if (!/^[0-9a-f]+$/i.test(s)) err = 'Hexadecimal uses 0–9 and A–F.';
          else if (s.length > 4) err = 'This tool works with up to 4 hex digits (16 bits).';
          else {
            if (s.length * 4 > bits) setBits(s.length <= 2 ? 8 : 16, true, true);
            v = parseInt(s, 16);
            if (signed) v = DL.signed(v, bits);
          }
        } else if (key === 'oct') {
          const s = raw.replace(/^0o/i, '').replace(/[\s_]/g, '');
          if (!/^[0-7]+$/.test(s)) err = 'Octal uses only the digits 0–7.';
          else {
            const n = parseInt(s, 8);
            if (n > 65535) err = 'That is more than 16 bits.';
            else {
              if (n > 2 ** bits - 1) setBits(n <= 255 ? 8 : 16, true, true);
              v = signed ? DL.signed(n, bits) : n;
            }
          }
        }
        if (!err && v != null) {
          const fitB = fitWidth(v);
          if (fitB == null) {
            err = signed
              ? 'Out of range: 16-bit two’s complement goes from −32,768 to 32,767.'
              : 'Out of range: 16 bits hold 0 to 65,535.';
          } else {
            if (fitB !== bits) setBits(fitB, true, true);
            u = DL.unsigned(v, bits);
          }
        }
        if (err) {
          f.row.classList.add('bad');
          msg.textContent = err;
          return;
        }
        syncFields(key);
        update();
      }
      function syncFields(except) {
        const vals = {
          dec: minus(value()),
          bin: DL.bin(u, bits),
          hex: DL.hex(u, bits),
          oct: u.toString(8),
        };
        Object.keys(fields).forEach((k) => {
          if (k === except) return;
          if (fields[k].inp.value !== vals[k]) fields[k].inp.value = vals[k];
          fields[k].row.classList.remove('bad');
        });
        if (!except) msg.textContent = '';
      }

      /* ---------- canvas */
      function geom(W) {
        const pad = 14;
        const gapN = 10;
        const one = (W - 2 * pad - 3 * gapN) / 16;
        const rows = bits === 16 && one < 34 ? 2 : 1;
        const per = bits / rows;
        const groups = per / 4;
        const cw = Math.min(64, (W - 2 * pad - (groups - 1) * gapN) / per);
        const rowW = cw * per + (groups - 1) * gapN;
        const ch = Math.min(52, Math.max(30, cw * 0.9));
        const showOct = rows === 1;
        const rowH = 22 + ch + 54 + (showOct ? 30 : 0);
        return { pad, gapN, rows, per, cw, ch, rowW, x0: (W - rowW) / 2, rowH, showOct, H: 8 + rows * rowH + 64 };
      }
      const c = DL.canvas(ctx, cvWrap, (W) => geom(W).H);
      DL.focusable(c, 'Bit switches. Use left and right arrows to choose a bit, Space to flip it.');
      const g = c.g;
      function cellX(G, i) {
        const p = bits - 1 - i;
        const col = p % G.per;
        return G.x0 + col * G.cw + Math.floor(col / 4) * G.gapN;
      }
      function cellRow(G, i) {
        return Math.floor((bits - 1 - i) / G.per);
      }

      function draw() {
        const t = ctx.theme();
        const G = geom(c.W);
        c.clear();
        const sv = value();
        for (let i = bits - 1; i >= 0; i--) {
          const x = cellX(G, i);
          const r = cellRow(G, i);
          const top = 8 + r * G.rowH;
          const on = (u >> i) & 1;
          const msbNeg = signed && i === bits - 1;
          const cx = x + G.cw / 2;
          // power label
          EL.draw.label(g, '2' + sup(i), cx, top + 9, { size: 11, color: t.muted, align: 'center' });
          // the switch cell
          const cy = top + 20;
          const inset = Math.max(2, G.cw * 0.07);
          const fl = flash[i] || 0;
          g.save();
          if (on) {
            g.shadowColor = t.digital;
            g.shadowBlur = 8 + fl * 14;
          }
          EL.draw.roundRect(g, x + inset, cy, G.cw - inset * 2, G.ch, 7);
          g.fillStyle = on ? (msbNeg ? t.bad : t.digital) : t.panel;
          g.fill();
          g.shadowBlur = 0;
          g.lineWidth = 1.5;
          g.strokeStyle = on ? 'transparent' : msbNeg ? t.bad : t.line;
          g.stroke();
          g.restore();
          EL.draw.label(g, String(on), cx, cy + G.ch / 2 + 1, { size: Math.min(26, G.ch * 0.55), mono: true, bold: true, align: 'center', color: on ? '#fff' : t.muted });
          // focus ring
          if (hasFocus && focusBit === i) {
            g.save();
            g.strokeStyle = t.accent;
            g.lineWidth = 2;
            g.setLineDash([4, 3]);
            EL.draw.roundRect(g, x + inset - 3, cy - 3, G.cw - inset * 2 + 6, G.ch + 6, 9);
            g.stroke();
            g.restore();
          }
          // place value
          const pv = msbNeg ? '−' + 2 ** i : String(2 ** i);
          const pvSize = Math.min(13, (G.cw - 4) / (pv.length * 0.62));
          const py = cy + G.ch + 13;
          if (fl > 0.01) {
            g.save();
            g.globalAlpha = fl;
            EL.draw.roundRect(g, x + 2, py - 9, G.cw - 4, 18, 5);
            g.fillStyle = t.glow;
            g.fill();
            g.restore();
          }
          EL.draw.label(g, pv, cx, py, { size: pvSize, mono: true, bold: on === 1, align: 'center', color: msbNeg ? t.bad : on ? t.ink : t.muted });
        }
        // hex brackets (one per nibble) and octal brackets (groups of 3 from the right)
        for (let r = 0; r < G.rows; r++) {
          const top = 8 + r * G.rowH;
          const yB = top + 20 + G.ch + 28;
          for (let nb = 0; nb < G.per / 4; nb++) {
            const hiBit = bits - 1 - r * G.per - nb * 4;
            const xl = cellX(G, hiBit) + 3;
            const xr = cellX(G, hiBit - 3) + G.cw - 3;
            const nib = (u >> (hiBit - 3)) & 15;
            bracket(xl, xr, yB, t.digital);
            EL.draw.label(g, nib.toString(16).toUpperCase(), (xl + xr) / 2, yB + 14, { size: 15, mono: true, bold: true, align: 'center', color: t.digital });
          }
          if (r === 0) EL.draw.label(g, 'hex', G.x0 - 6, yB + 14, { size: 10.5, color: t.muted, align: 'right' });
          if (G.showOct) {
            const yO = yB + 30;
            for (let lo = 0; lo < bits; lo += 3) {
              const hi = Math.min(bits - 1, lo + 2);
              const xl = cellX(G, hi) + 3;
              const xr = cellX(G, lo) + G.cw - 3;
              const dig = (u >> lo) & ((1 << (hi - lo + 1)) - 1);
              bracket(xl, xr, yO, t.field);
              EL.draw.label(g, String(dig), (xl + xr) / 2, yO + 14, { size: 14, mono: true, bold: true, align: 'center', color: t.field });
            }
            EL.draw.label(g, 'octal', G.x0 - 6, yO + 14, { size: 10.5, color: t.muted, align: 'right' });
          }
        }
        // number line
        const ny = c.H - 30;
        const lo = signed ? -(2 ** (bits - 1)) : 0;
        const hi = signed ? 2 ** (bits - 1) - 1 : 2 ** bits - 1;
        const lx0 = G.x0 + 4;
        const lx1 = G.x0 + G.rowW - 4;
        const X = (v) => lx0 + ((v - lo) / (hi - lo)) * (lx1 - lx0);
        g.save();
        g.strokeStyle = t.muted;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(lx0, ny);
        g.lineTo(lx1, ny);
        [lo, signed ? 0 : null, hi].forEach((v) => {
          if (v == null) return;
          g.moveTo(X(v), ny - 5);
          g.lineTo(X(v), ny + 5);
        });
        g.stroke();
        if (signed) {
          g.strokeStyle = t.bad;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(lx0, ny);
          g.lineTo(X(0) - 2, ny);
          g.stroke();
        }
        g.restore();
        EL.draw.label(g, num(lo), lx0, ny + 15, { size: 11, mono: true, color: t.muted, align: 'left' });
        EL.draw.label(g, num(hi), lx1, ny + 15, { size: 11, mono: true, color: t.muted, align: 'right' });
        if (signed) EL.draw.label(g, '0', X(0), ny + 15, { size: 11, mono: true, color: t.muted, align: 'center' });
        const mx = X(sv);
        g.save();
        g.fillStyle = signed && sv < 0 ? t.bad : t.digital;
        g.beginPath();
        g.moveTo(mx, ny - 3);
        g.lineTo(mx - 7, ny - 15);
        g.lineTo(mx + 7, ny - 15);
        g.closePath();
        g.fill();
        g.restore();
        const lbl = num(sv);
        const lw = lbl.length * 8 + 10;
        EL.draw.label(g, lbl, Math.max(lx0 + lw / 2, Math.min(lx1 - lw / 2, mx)), ny - 24, { size: 13, mono: true, bold: true, align: 'center', color: signed && sv < 0 ? t.bad : t.digital });
        function bracket(xl, xr, y, col) {
          g.save();
          g.strokeStyle = col;
          g.globalAlpha = 0.7;
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(xl, y - 6);
          g.lineTo(xl, y);
          g.lineTo(xr, y);
          g.lineTo(xr, y - 6);
          g.stroke();
          g.restore();
        }
      }

      const loop = ctx.loop((dt) => {
        let any = false;
        Object.keys(flash).forEach((k) => {
          flash[k] = Math.max(0, flash[k] - dt * 1.6);
          if (flash[k] > 0) any = true;
        });
        draw();
        if (!any && loop.running) loop.pause();
      });

      /* ---------- the working panel: repeated division */
      const segBtns = {};
      const seg = h('span.dl-seg', { role: 'group', 'aria-label': 'Divide by' });
      [2, 8, 16].forEach((b) => {
        const btn = h('button', { type: 'button', 'aria-pressed': String(b === workBase) }, '÷' + b);
        btn.addEventListener('click', () => {
          workBase = b;
          Object.keys(segBtns).forEach((k) => segBtns[k].setAttribute('aria-pressed', String(Number(k) === b)));
          renderWork();
        });
        segBtns[b] = btn;
        seg.appendChild(btn);
      });
      const workBody = h('div');
      work.append(h('div.dl-work-head', h('span', 'Working: decimal → base by repeated division'), seg), workBody);
      const SUB = { 2: '₂', 8: '₈', 16: '₁₆' };
      function renderWork() {
        const sv = value();
        const neg = signed && sv < 0;
        const mag = Math.abs(sv);
        const b = workBase;
        const steps = [];
        let n = mag;
        if (n === 0) steps.push([0, 0, 0]);
        while (n > 0) {
          steps.push([n, Math.floor(n / b), n % b]);
          n = Math.floor(n / b);
        }
        const digit = (d) => d.toString(16).toUpperCase();
        const lad = h('div.dl-ladder');
        steps.forEach(([x, q, r], k) => {
          if (k) lad.appendChild(h('span.ar', '→'));
          lad.appendChild(h('span.st', { html: num(x) + ' ÷ ' + b + ' = ' + num(q) + ' r <b>' + digit(r) + '</b>' }));
        });
        const read = steps.map((s) => digit(s[2])).reverse().join('');
        workBody.innerHTML = '';
        if (neg) workBody.appendChild(h('p', { style: { margin: '0 0 8px' }, html: EL.inline('The value is negative, so convert the **magnitude** ' + num(mag) + ' first, then take the two’s complement.') }));
        workBody.appendChild(lad);
        workBody.appendChild(h('p', { html: EL.inline('Read the remainders from the **last to the first**: ' + num(mag) + ' = **' + read + SUB[b] + '**' + (b !== 2 ? ' (each ' + (b === 16 ? 'hex digit is 4 bits' : 'octal digit is 3 bits') + ')' : '') + '.') }));
        if (neg) {
          const m = DL.unsigned(mag, bits);
          const inv = ~m & (2 ** bits - 1);
          workBody.appendChild(h('p', { html: EL.inline('Negate in ' + bits + ' bits: `' + DL.bin(m, bits) + '` → invert → `' + DL.bin(inv, bits) + '` → add 1 → `' + DL.bin(u, bits) + '` = ' + num(sv) + '.') }));
        }
      }

      /* ---------- controls */
      const segW = ctx.segmented({ label: 'Width', options: [[4, '4 bits'], [8, '8 bits'], [16, '16 bits']], value: bits, onChange: (v) => setBits(Number(v)) });
      const tg = ctx.toggle({ label: 'Signed (two’s complement)', value: signed, onChange: (v) => { signed = v; syncFields(); update(); } });
      const grp = ctx.group('Bit operations');
      grp.append(
        EL.ui.button('Invert all', () => { u = ~u & (2 ** bits - 1); flashAll(); syncFields(); update(); }, 'small'),
        EL.ui.button('+1', () => { u = (u + 1) & (2 ** bits - 1); syncFields(); update(); }, 'small'),
        EL.ui.button('Clear', () => { u = 0; syncFields(); update(); }, 'small ghost')
      );
      const roU = ctx.readout('Unsigned value');
      const roS = ctx.readout('Two’s complement value', { color: 'var(--bad)' });
      const roN = ctx.readout('Bits set');

      function setBits(b, keepValue, quiet) {
        if (b === bits) return;
        const v = value();
        bits = b;
        if (keepValue) u = DL.unsigned(v, bits);
        else {
          // keep the value if it fits, otherwise keep the low bits
          const fits = signed ? v >= -(2 ** (b - 1)) && v < 2 ** (b - 1) : v < 2 ** b;
          u = fits ? DL.unsigned(v, bits) : u & (2 ** bits - 1);
        }
        focusBit = Math.min(focusBit, bits - 1);
        segW.set(bits);
        if (quiet) return;
        syncFields();
        update();
      }
      function flashAll() {
        for (let i = 0; i < bits; i++) flash[i] = 0.6;
        if (!reduced()) loop.play();
      }
      function toggleBit(i) {
        u ^= 1 << i;
        flash[i] = 1;
        syncFields();
        update();
        if (!reduced()) loop.play();
      }

      function update() {
        const sv = value();
        const parts = [];
        for (let i = bits - 1; i >= 0; i--) if ((u >> i) & 1) parts.push(signed && i === bits - 1 ? '−' + num(2 ** i) : num(2 ** i));
        let note;
        if (!parts.length) note = 'All bits are 0, so the value is **0**. Click a bit to switch it on.';
        else {
          const sum = parts.join(' + ').replace('+ −', '− ');
          note = 'Add the place values of the 1 bits: ' + sum + ' = **' + num(sv) + '**.';
          if (signed && sv < 0) note += ' The most significant bit carries the weight **−' + num(2 ** (bits - 1)) + '**, so this pattern is negative (read as unsigned it would be ' + num(u) + ').';
          else if (signed) note += ' The sign bit is 0, so the signed and unsigned values agree.';
          else note += ' Each hex digit stands for one nibble: `' + DL.bin(u, bits) + '` → `' + DL.hex(u, bits) + '`.';
        }
        ctx.note(note);
        roU.set(num(u));
        roS.set(num(DL.signed(u, bits)));
        roN.set(DL.popcount(u) + ' of ' + bits);
        if (tg.input.checked !== signed) tg.input.checked = signed;
        renderWork();
        c.refit();
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return {
          bits,
          signed,
          unsigned: u,
          value: value(),
          signedValue: DL.signed(u, bits),
          binary: DL.pad(u, bits, 2),
          hex: DL.hex(u, bits),
          octal: u.toString(8),
          ones: DL.popcount(u),
        };
      }

      /* ---------- pointer and keyboard on the canvas */
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const G = geom(c.W);
        for (let i = 0; i < bits; i++) {
          const x = cellX(G, i);
          const top = 8 + cellRow(G, i) * G.rowH + 20;
          if (p.x >= x && p.x <= x + G.cw && p.y >= top - 6 && p.y <= top + G.ch + 22) {
            focusBit = i;
            toggleBit(i);
            return;
          }
        }
      });
      c.cv.addEventListener('focus', () => { hasFocus = true; loop.redraw(); });
      c.cv.addEventListener('blur', () => { hasFocus = false; loop.redraw(); });
      c.cv.addEventListener('keydown', (e) => {
        let handled = true;
        if (e.key === 'ArrowLeft') focusBit = Math.min(bits - 1, focusBit + 1);
        else if (e.key === 'ArrowRight') focusBit = Math.max(0, focusBit - 1);
        else if (e.key === 'Home') focusBit = bits - 1;
        else if (e.key === 'End') focusBit = 0;
        else if (e.key === ' ' || e.key === 'Enter') toggleBit(focusBit);
        else if (e.key === '0' || e.key === '1') {
          if (((u >> focusBit) & 1) !== Number(e.key)) toggleBit(focusBit);
          focusBit = Math.max(0, focusBit - 1);
        } else handled = false;
        if (handled) {
          e.preventDefault();
          loop.redraw();
        }
      });
      ctx.onSettings(() => loop.redraw());

      syncFields();
      update();
      return {
        state,
        set(p) {
          if (p.bits != null) setBits(Number(p.bits));
          if (p.signed != null) signed = !!p.signed;
          if (p.binary != null) u = parseInt(DL.cleanBits(p.binary), 2) & (2 ** bits - 1);
          if (p.value != null) u = DL.unsigned(Math.round(Number(p.value)), bits);
          syncFields();
          update();
        },
      };
    },
  });

  /* =================================================================== binary-adder-visual */
  const PRESETS = {
    4: [
      ['Pick an example…', null],
      ['5 + 2 (no carries out)', ['add', 5, 2]],
      ['3 + 3 (carries ripple)', ['add', 3, 3]],
      ['7 + 1 → signed overflow', ['add', 7, 1]],
      ['12 + 9 → carry out (and signed overflow)', ['add', 12, 9]],
      ['−3 + 5 (carry out, but correct)', ['add', 13, 5]],
      ['6 − 2 (subtract)', ['sub', 6, 2]],
      ['2 − 6 (negative result)', ['sub', 2, 6]],
    ],
    8: [
      ['Pick an example…', null],
      ['45 + 27 (no overflow)', ['add', 45, 27]],
      ['200 + 100 → carry out', ['add', 200, 100]],
      ['100 + 50 → signed overflow', ['add', 100, 50]],
      ['−20 + 50 (ignore the carry)', ['add', 236, 50]],
      ['−100 + (−50) → signed overflow', ['add', 156, 206]],
      ['7 − 12 (subtract)', ['sub', 7, 12]],
      ['−128 − 1 → signed overflow', ['sub', 128, 1]],
    ],
  };

  EL.sim('binary-adder-visual', {
    title: 'Binary addition, column by column',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Watch two 4- or 8-bit numbers being added right to left with carries rippling between columns, then read the unsigned and signed results and the C, V, N and Z flags. Subtraction is shown as adding the two’s complement.',
    howto:
      '* Set **A** and **B** with the sliders, pick an example, or click individual bits in the drawing.\n' +
      '* Press **Play** to watch the columns being added from the right; **Step** does one column at a time.\n' +
      '* **A − B** is done the way hardware does it: invert every bit of B and add with a starting carry of 1.\n' +
      '* The flags: **C** carry out of the top column, **V** signed overflow (carry into the top column ≠ carry out), **N** sign of the result, **Z** result is zero.',
    defaults: { bits: 4, a: 6, b: 3, op: 'add' },
    create(root, params, ctx) {
      DL.css();
      let n = Number(params.bits) === 8 ? 8 : 4;
      let op = params.op === 'sub' ? 'sub' : 'add';
      let a = DL.unsigned(Number(params.a) || 0, n);
      let b = DL.unsigned(Number(params.b) || 0, n);
      const RATE = 0.85; // columns per second at 1×
      let prog = 0;

      const cvWrap = h('div.dl-cv');
      root.appendChild(cvWrap);

      function calc() {
        const mask = 2 ** n - 1;
        const bb = op === 'sub' ? ~b & mask : b;
        const cy = [op === 'sub' ? 1 : 0];
        const s = [];
        const col = [];
        for (let i = 0; i < n; i++) {
          const ai = (a >> i) & 1;
          const bi = (bb >> i) & 1;
          const tot = ai + bi + cy[i];
          s[i] = tot & 1;
          cy[i + 1] = tot >> 1;
          col.push({ ai, bi, ci: cy[i], tot, s: s[i], co: cy[i + 1] });
        }
        const sum = s.reduce((acc, v, i) => acc + v * 2 ** i, 0);
        const sa = DL.signed(a, n);
        const sb = DL.signed(b, n);
        return {
          bb, cy, s, col, sum,
          C: cy[n], V: cy[n] ^ cy[n - 1], N: s[n - 1], Z: sum === 0 ? 1 : 0,
          ua: a, ub: b, uTrue: op === 'add' ? a + b : a - b,
          sa, sb, sTrue: op === 'add' ? sa + sb : sa - sb,
          sRes: DL.signed(sum, n),
        };
      }

      function geom(W) {
        const pad = 12;
        const wide = W >= 640;
        const labelW = W < 460 ? 50 : 66;
        const panelW = wide ? Math.min(330, W * 0.42) : W - 2 * pad;
        const avail = (wide ? W - panelW - 3 * pad - 16 : W - 2 * pad) - labelW;
        const cw = Math.min(58, avail / (n + 1));
        const ch = Math.min(46, Math.max(28, cw * 0.86));
        const bitsTotal = labelW + cw * (n + 1);
        const x0 = wide ? Math.max(pad, (W - bitsTotal - 28 - panelW) / 2) : Math.max(pad, (W - bitsTotal) / 2);
        const xR = x0 + bitsTotal;
        const yC = 26;
        const yA = yC + 30;
        const yB = yA + ch + 8;
        const yS = yB + ch + 16;
        const yBub = yS + ch + 22;
        const yF = yBub + 34;
        const bitsH = yF + 26;
        const panel = wide
          ? { x: xR + 28, y: 14, w: panelW, h: 214 }
          : { x: pad, y: bitsH + 6, w: W - 2 * pad, h: 150 };
        return { pad, wide, labelW, cw, ch, x0, xR, yC, yA, yB, yS, yBub, yF, panel, H: wide ? Math.max(bitsH, panel.y + panel.h) + 12 : bitsH + 168 };
      }
      const c = DL.canvas(ctx, cvWrap, (W) => geom(W).H);
      const g = c.g;
      const colX = (G, i) => G.xR - (i + 0.5) * G.cw;

      function cell(G, x, y, v, o = {}) {
        const t = ctx.theme();
        const w = G.cw - Math.max(4, G.cw * 0.12);
        g.save();
        g.globalAlpha = o.alpha == null ? 1 : o.alpha;
        EL.draw.roundRect(g, x - w / 2, y, w, o.h || G.ch, 6);
        g.fillStyle = v ? o.on || t.digital : t.panel;
        g.fill();
        g.strokeStyle = v ? 'transparent' : t.line;
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
        g.save();
        g.globalAlpha = o.alpha == null ? 1 : o.alpha;
        EL.draw.label(g, String(v), x, y + (o.h || G.ch) / 2 + 1, { size: Math.min(22, (o.h || G.ch) * 0.52), mono: true, bold: true, align: 'center', color: v ? '#fff' : t.muted });
        g.restore();
      }

      function draw() {
        const t = ctx.theme();
        const G = geom(c.W);
        const R = calc();
        c.clear();
        const active = prog < n ? Math.floor(prog) : -1;
        const f = prog - Math.floor(prog);
        // active column highlight
        if (active >= 0) {
          const x = colX(G, active);
          g.save();
          g.globalAlpha = 0.14 + 0.06 * Math.sin(f * Math.PI);
          EL.draw.roundRect(g, x - G.cw / 2, G.yC - 14, G.cw, G.yS + G.ch + 6 - (G.yC - 14), 9);
          g.fillStyle = t.accent;
          g.fill();
          g.restore();
        }
        // row labels
        const lx = G.x0 + 2;
        EL.draw.label(g, 'carry', lx, G.yC, { size: 12, color: t.muted });
        EL.draw.label(g, 'A', lx, G.yA + G.ch / 2, { size: 15, bold: true });
        if (op === 'sub') DL.tex(g, '+\\overline{B}', lx, G.yB + G.ch / 2 + 6, { size: 15, bold: true });
        else EL.draw.label(g, '+ B', lx, G.yB + G.ch / 2, { size: 15, bold: true });
        EL.draw.label(g, 'sum', lx, G.yS + G.ch / 2, { size: 13, bold: true, color: t.muted });
        // column weights
        for (let i = 0; i < n; i++) EL.draw.label(g, '2' + sup(i), colX(G, i), G.yC - 15, { size: 10, color: t.muted, align: 'center' });
        // carries: c[0] always shown, c[i] appears once column i-1 is done
        for (let i = 0; i <= n; i++) {
          const shown = i === 0 || prog >= i;
          if (!shown) continue;
          const v = R.cy[i];
          const x = colX(G, i);
          const w = Math.min(G.cw * 0.62, 26);
          g.save();
          EL.draw.roundRect(g, x - w / 2, G.yC - 10, w, 20, 5);
          g.fillStyle = v ? t.warn : 'transparent';
          g.fill();
          g.strokeStyle = v ? t.warn : t.line;
          g.lineWidth = 1.2;
          g.stroke();
          g.restore();
          EL.draw.label(g, String(v), x, G.yC + 1, { size: 12, mono: true, bold: true, align: 'center', color: v ? '#fff' : t.muted });
          if (i === 0 && op === 'sub') EL.draw.label(g, '+1', x + w / 2 + 3, G.yC - 9, { size: 10, bold: true, color: t.warn });
        }
        // operand rows
        for (let i = 0; i < n; i++) {
          const x = colX(G, i);
          cell(G, x, G.yA, (a >> i) & 1);
          cell(G, x, G.yB, (R.bb >> i) & 1, { on: op === 'sub' ? t.field : t.digital });
        }
        // the line
        g.save();
        g.strokeStyle = t.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(G.xR - n * G.cw - G.cw * 0.9, G.yS - 9);
        g.lineTo(G.xR - 2, G.yS - 9);
        g.stroke();
        g.restore();
        // sum bits (dropping in)
        for (let i = 0; i < n; i++) {
          const start = i + 0.45;
          if (prog < start) continue;
          const k = Math.min(1, (prog - start) / 0.2);
          const x = colX(G, i);
          cell(G, x, G.yS - (1 - k) * 14, R.s[i], { alpha: k, on: t.good });
        }
        // carry out of the top column
        if (prog >= n) {
          const x = colX(G, n);
          cell(G, x, G.yS, R.cy[n], { on: t.warn, alpha: Math.min(1, (prog - n) / 0.3) });
          EL.draw.label(g, 'C', x, G.yS + G.ch + 10, { size: 11, bold: true, align: 'center', color: t.warn });
        }
        // traveling carry
        if (active >= 0 && f > 0.68) {
          const k = (f - 0.68) / 0.32;
          const x0 = colX(G, active);
          const x1 = colX(G, active + 1);
          const x = x0 + (x1 - x0) * k;
          const y = G.yC - Math.sin(k * Math.PI) * 16;
          const v = R.cy[active + 1];
          EL.draw.dot(g, x, y, 9, v ? t.warn : t.muted);
          EL.draw.label(g, String(v), x, y + 1, { size: 11, mono: true, bold: true, align: 'center', color: '#fff' });
        }
        // working bubble for the active column
        if (active >= 0 && f > 0.12) {
          const C = R.col[active];
          const txt = C.ai + ' + ' + C.bi + ' + ' + C.ci + ' = ' + C.tot + ' = ' + (C.tot >> 1) + '' + (C.tot & 1) + '₂';
          g.save();
          g.font = '600 13px ' + t.mono;
          const tw = g.measureText(txt).width + 18;
          g.restore();
          const x = Math.max(G.x0 + tw / 2, Math.min(G.xR + G.cw * 0.5 - tw / 2, colX(G, active)));
          g.save();
          g.globalAlpha = Math.min(1, (f - 0.12) / 0.15);
          EL.draw.roundRect(g, x - tw / 2, G.yBub - 13, tw, 26, 8);
          g.fillStyle = t.panel;
          g.fill();
          g.strokeStyle = t.accent;
          g.lineWidth = 1.2;
          g.stroke();
          EL.draw.label(g, txt, x, G.yBub, { size: 13, mono: true, bold: true, align: 'center', color: t.ink });
          g.restore();
        }
        // flags
        const done = prog >= n + 0.25;
        const flags = [['C', R.C, 'carry out'], ['V', R.V, 'overflow'], ['N', R.N, 'negative'], ['Z', R.Z, 'zero']];
        const fw = Math.min(92, (G.xR - G.x0) / 4);
        flags.forEach(([k, v, lab], j) => {
          const x = G.x0 + 10 + j * fw;
          const on = done && v;
          EL.draw.led(g, x, G.yF, 8, on, k === 'V' ? t.bad : k === 'C' ? t.warn : t.high);
          EL.draw.label(g, k + (done ? ' = ' + v : ''), x + 13, G.yF - 6, { size: 12.5, bold: true, mono: true, color: done ? t.ink : t.muted });
          if (fw > 70) EL.draw.label(g, lab, x + 13, G.yF + 9, { size: 10.5, color: t.muted });
        });
        drawPanel(G, R, t, done);
      }

      function drawPanel(G, R, t, done) {
        const P = G.panel;
        g.save();
        EL.draw.roundRect(g, P.x, P.y, P.w, P.h, 10);
        g.fillStyle = t.panel;
        g.globalAlpha = t.dark ? 0.55 : 0.6;
        g.fill();
        g.restore();
        const c1 = P.x + P.w * 0.47;
        const c2 = P.x + P.w * 0.8;
        let y = P.y + 18;
        const sz = P.w < 300 ? 12 : 13;
        EL.draw.label(g, 'unsigned', c1, y, { size: 11, color: t.muted, align: 'center', bold: true });
        EL.draw.label(g, 'signed', c2, y, { size: 11, color: t.muted, align: 'center', bold: true });
        const rows = [
          ['A', R.ua, R.sa],
          [op === 'sub' ? '− B' : '+ B', R.ub, R.sb],
        ];
        rows.forEach(([k, uu, ss]) => {
          y += 20;
          EL.draw.label(g, k, P.x + 10, y, { size: sz, bold: true });
          EL.draw.label(g, String(uu), c1, y, { size: sz, mono: true, align: 'center' });
          EL.draw.label(g, minus(ss), c2, y, { size: sz, mono: true, align: 'center' });
        });
        y += 13;
        g.save();
        g.strokeStyle = t.line;
        g.beginPath();
        g.moveTo(P.x + 8, y);
        g.lineTo(P.x + P.w - 8, y);
        g.stroke();
        g.restore();
        y += 14;
        EL.draw.label(g, 'true answer', P.x + 10, y, { size: 11.5, color: t.muted });
        EL.draw.label(g, minus(R.uTrue), c1, y, { size: sz, mono: true, align: 'center', color: t.muted });
        EL.draw.label(g, minus(R.sTrue), c2, y, { size: sz, mono: true, align: 'center', color: t.muted });
        y += 21;
        EL.draw.label(g, n + '-bit result', P.x + 10, y, { size: 11.5, bold: true });
        if (done) {
          const uOk = op === 'add' ? !R.C : R.C === 1;
          const sOk = !R.V;
          EL.draw.label(g, String(R.sum), c1, y, { size: sz + 1, mono: true, bold: true, align: 'center', color: uOk ? t.good : t.bad });
          EL.draw.label(g, minus(R.sRes), c2, y, { size: sz + 1, mono: true, bold: true, align: 'center', color: sOk ? t.good : t.bad });
          y += 19;
          EL.draw.label(g, uOk ? '✓ correct' : op === 'add' ? '✗ C = 1' : '✗ borrow', c1, y, { size: 11, align: 'center', color: uOk ? t.good : t.bad, bold: true });
          EL.draw.label(g, sOk ? '✓ correct' : '✗ V = 1', c2, y, { size: 11, align: 'center', color: sOk ? t.good : t.bad, bold: true });
        } else {
          EL.draw.label(g, '…', c1, y, { size: sz, align: 'center', color: t.muted });
          EL.draw.label(g, '…', c2, y, { size: sz, align: 'center', color: t.muted });
        }
        if (G.wide) {
          y += 30;
          const lines = done ? summaryLines(R) : ['Adding column ' + Math.min(n, Math.floor(prog) + 1) + ' of ' + n + '…'];
          lines.forEach((ln) => {
            EL.draw.label(g, ln, P.x + 10, y, { size: 11.5, color: t.ink });
            y += 16;
          });
        }
      }
      function summaryLines(R) {
        const out = [];
        if (op === 'add') out.push(R.C ? 'C = 1: the unsigned sum needed ' + (n + 1) + ' bits.' : 'C = 0: the unsigned sum fits.');
        else out.push(R.C ? 'C = 1: no borrow, A ≥ B (unsigned).' : 'C = 0: borrow, A < B (unsigned).');
        out.push(R.V ? 'V = 1: signed result has the wrong sign.' : 'V = 0: signed result is correct.');
        return out;
      }

      function narrate() {
        const R = calc();
        if (prog < n) {
          const k = Math.floor(prog);
          const C = R.col[k];
          ctx.note('**Column ' + k + '** (weight ' + 2 ** k + '): ' + C.ai + ' + ' + C.bi + ' + carry ' + C.ci + ' = ' + C.tot + ' = `' + (C.tot >> 1) + (C.tot & 1) + '`₂ → write **' + C.s + '** and carry **' + C.co + '** into the next column.' +
            (op === 'sub' && k === 0 ? ' (For A − B the hardware inverts B and starts with a carry of 1: A + B̄ + 1.)' : ''));
          return;
        }
        let s = '';
        if (op === 'add') {
          s += 'Unsigned: ' + R.ua + ' + ' + R.ub + ' = ' + R.uTrue + (R.C ? ', which needs ' + (n + 1) + ' bits — the carry-out **C = 1** flags unsigned overflow and the ' + n + '-bit result is ' + R.sum + ' (' + R.uTrue + ' − ' + 2 ** n + ').' : ' fits in ' + n + ' bits (C = 0).');
        } else {
          s += 'Unsigned: ' + R.ua + ' − ' + R.ub + (R.C ? ' gives ' + R.sum + '; C = 1 means no borrow was needed.' : ' would be negative; C = 0 means a borrow — the unsigned result ' + R.sum + ' is wrong.');
        }
        s += ' Signed: ' + minus(R.sa) + (op === 'add' ? ' + ' : ' − ') + (R.sb < 0 ? '(' + minus(R.sb) + ')' : R.sb) + ' = ' + minus(R.sTrue);
        if (R.V) s += ', which is outside ' + minus(-(2 ** (n - 1))) + '…' + (2 ** (n - 1) - 1) + ': **V = 1**, the carry into the sign column (' + R.cy[n - 1] + ') differs from the carry out (' + R.cy[n] + ').';
        else s += ' fits, so V = 0 and the bits `' + DL.bin(R.sum, n) + '` read correctly as ' + minus(R.sRes) + (R.C && op === 'add' ? ' — the carry-out is simply ignored for signed numbers.' : '.');
        ctx.note(s);
      }

      let lastKey = '';
      const loop = ctx.loop((dt) => {
        prog = Math.min(n + 1.5, prog + dt * RATE);
        draw();
        const key = prog < n ? 'c' + Math.floor(prog) : 'done';
        if (key !== lastKey) {
          lastKey = key;
          narrate();
          showResult(key === 'done');
          ctx.emit(state());
        }
        if (prog >= n + 1.5 && loop.running) loop.pause();
      });
      ctx.playbar(loop, { reset: () => { prog = 0; lastKey = ''; }, stepDt: 1 / RATE });
      // pressing Play on a finished sum starts it again
      loop.onState((on) => {
        if (on && prog >= n + 1.5) {
          prog = 0;
          lastKey = '';
        }
      });

      /* ---------- controls */
      const segN = ctx.segmented({ label: 'Width', options: [[4, '4 bits'], [8, '8 bits']], value: n, onChange: (v) => setWidth(Number(v)) });
      const segOp = ctx.segmented({ label: 'Operation', options: [['add', 'A + B'], ['sub', 'A − B']], value: op, onChange: (v) => { op = v; restart(); } });
      const fmtV = (v) => DL.bin(v, n) + ' (' + v + ')';
      const slA = ctx.slider({ label: 'A', min: 0, max: 2 ** n - 1, step: 1, value: a, fmt: (v) => fmtV(v), onInput: (v) => { a = v; restart(); } });
      const slB = ctx.slider({ label: 'B', min: 0, max: 2 ** n - 1, step: 1, value: b, fmt: (v) => fmtV(v), onInput: (v) => { b = v; restart(); } });
      let pre = null;
      function buildPresets() {
        if (pre) {
          pre.input.innerHTML = '';
          PRESETS[n].forEach(([l], i) => pre.input.appendChild(h('option', { value: i }, l)));
          return;
        }
        pre = ctx.select({
          label: 'Examples',
          options: PRESETS[n].map(([l], i) => [i, l]),
          value: 0,
          onChange: (v) => {
            const p = PRESETS[n][Number(v)][1];
            if (!p) return;
            op = p[0];
            a = p[1];
            b = p[2];
            segOp.set(op);
            syncSliders();
            restart();
          },
        });
      }
      buildPresets();
      ctx.button('Random', () => {
        a = Math.floor(Math.random() * 2 ** n);
        b = Math.floor(Math.random() * 2 ** n);
        syncSliders();
        restart();
      }, 'small', 'shuffle');
      const roRes = ctx.readout('Result bits');
      const roFl = ctx.readout('Flags C V N Z');

      function syncSliders() {
        [slA, slB].forEach((s, k) => {
          s.input.max = 2 ** n - 1;
          s.set(k ? b : a);
        });
      }
      function setWidth(w) {
        if (w === n) return;
        const sa = DL.signed(a, n);
        const sb = DL.signed(b, n);
        n = w;
        a = DL.unsigned(Math.max(-(2 ** (n - 1)), Math.min(2 ** (n - 1) - 1, sa)), n);
        b = DL.unsigned(Math.max(-(2 ** (n - 1)), Math.min(2 ** (n - 1) - 1, sb)), n);
        segN.set(n);
        syncSliders();
        buildPresets();
        c.refit();
        restart();
      }
      function showResult(done) {
        const R = calc();
        roRes.set(done ? DL.bin(R.sum, n) : '…');
        roFl.set(done ? [R.C, R.V, R.N, R.Z].join(' ') : '…');
      }
      function restart() {
        lastKey = '';
        if (reduced()) {
          prog = n + 1.5;
          loop.redraw();
        } else {
          prog = 0;
          loop.redraw();
          loop.play();
        }
        ctx.emit(state());
      }

      // clicking a bit of A or B flips it
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const G = geom(c.W);
        for (let i = 0; i < n; i++) {
          const x = colX(G, i);
          if (Math.abs(p.x - x) > G.cw / 2) continue;
          if (p.y >= G.yA && p.y <= G.yA + G.ch) { a ^= 1 << i; syncSliders(); restart(); return; }
          if (p.y >= G.yB && p.y <= G.yB + G.ch) { b ^= 1 << i; syncSliders(); restart(); return; }
        }
      });
      ctx.onSettings(() => loop.redraw());

      function state() {
        const R = calc();
        return { bits: n, op, a, b, sum: R.sum, C: R.C, V: R.V, N: R.N, Z: R.Z, signedA: R.sa, signedB: R.sb, signedSum: R.sRes, done: prog >= n };
      }
      // first frame: show the finished sum (a meaningful picture even without animation)
      prog = reduced() ? n + 1.5 : 0;
      showResult(prog >= n);
      return {
        state,
        set(p) {
          if (p.bits != null) setWidth(Number(p.bits) === 8 ? 8 : 4);
          if (p.op === 'add' || p.op === 'sub') { op = p.op; segOp.set(op); }
          if (p.a != null) a = DL.unsigned(Number(p.a), n);
          if (p.b != null) b = DL.unsigned(Number(p.b), n);
          syncSliders();
          restart();
        },
      };
    },
  });
})();
