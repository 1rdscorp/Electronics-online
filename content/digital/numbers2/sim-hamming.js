/* Digital → numbers: hamming-74 — a Hamming (7,4) encoder and decoder, with optional SEC-DED parity.
 * Click data bits to change the message, click received bits to damage them, and watch the three parity
 * checks (and the overall check) recomputed: the failed checks spell the position of a single error. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const N = EL.num2Kit;
  const { h } = EL.util;

  const SUBS = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇' };
  const NAME = (p) => (p === 0 || N.HAM_PARITY_POS.includes(p) ? 'p' : 'd') + SUBS[p];

  EL.sim('hamming-74', {
    title: 'Hamming (7,4) code: encode, damage, correct',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'numbers',
    description: 'Encode four data bits with three Hamming parity bits, flip any bit of the received word and watch the parity checks find it: the failed checks spell the position of the error in binary. Switch on SEC-DED to add an overall parity bit that also detects double errors.',
    howto:
      '* **Click a data bit** (top row) to change the message; the parity bits $p_1, p_2, p_4$ are recomputed.\n' +
      '* **Click a received bit** to flip it, as noise on the line would. Flip one bit, then try two.\n' +
      '* Each check row XORs the received bits it covers. A check that fails gives 1. Read the results as $c_4c_2c_1$: that binary number is the **syndrome**, the position of a single error.\n' +
      '* **SEC-DED** adds $p_0$, the parity of the whole word. A single error makes the overall check fail; a double error leaves it passing while the syndrome is not zero, so the decoder reports “uncorrectable” instead of making things worse.',
    defaults: { data: '1011', secded: false, flip: [] },
    create(root, params, ctx) {
      N.css();
      const parseBits = (s, len) => {
        const b = String(s == null ? '' : s).replace(/[^01]/g, '').slice(0, len);
        return b.length === len ? b : null;
      };
      let data = parseBits(params.data, 4) || '1011';
      let secded = !!params.secded;
      let flips = new Set();
      (Array.isArray(params.flip) ? params.flip : []).forEach((p) => Number(p) >= 0 && Number(p) <= 7 && flips.add(Number(p)));
      let anim = null; // {t}
      let hover = null;
      const say = K.narrator(ctx);

      const wrap = h('div.n2-wrap');
      const cvWrap = h('div');
      wrap.append(cvWrap);
      root.appendChild(wrap);

      function compute() {
        const enc = N.ham74(data);
        const sent = enc.word.slice();
        const r = sent.slice();
        flips.forEach((p) => p >= 1 && (r[p] ^= 1));
        const r0 = enc.p0 ^ (flips.has(0) ? 1 : 0);
        const dec = N.hamDecode(r, secded, r0);
        return { enc, sent, r, r0, dec };
      }

      /* ---------------- geometry */
      const DW = 800;
      const DH = () => (secded ? 522 : 492);
      const heightFor = (w) => DH() * Math.min(1.15, (w - 6) / DW) + 4;
      const c = ctx.canvas({ parent: cvWrap, height: (w) => heightFor(Math.max(200, w || 600)) });
      const g = c.g;
      const CW = 54;
      const CH = 42;
      const PITCH = 62;
      const X1 = 230;
      const xOf = (p) => (p === 0 ? X1 - 86 : X1 + (p - 1) * PITCH);
      const Y = { data: 34, pos: 104, sent: 132, recv: 232, chk: 312, rowH: 30 };
      const scale = () => Math.min(1.15, (c.W - 6) / DW);
      const origin = () => (c.W - DW * scale()) / 2;

      function cell(x, y, bit, o = {}) {
        const t = ctx.theme();
        const col = o.color || t.digital;
        D.roundRect(g, x, y, CW, CH, 8);
        g.fillStyle = o.fill || (bit ? K.rgba(col, t.dark ? 0.3 : 0.16) : t.bg);
        g.fill();
        g.lineWidth = o.lw || 1.4;
        g.strokeStyle = o.stroke || (bit ? col : t.line);
        g.stroke();
        D.label(g, String(bit), x + CW / 2, y + CH / 2 + 0.5, { align: 'center', size: 19, mono: true, bold: true, color: o.text || (bit ? col : t.muted) });
        if (o.hover) {
          D.roundRect(g, x - 3, y - 3, CW + 6, CH + 6, 10);
          g.strokeStyle = K.rgba(t.accent, 0.6);
          g.lineWidth = 1.5;
          g.stroke();
        }
      }

      function draw() {
        const t = ctx.theme();
        const S = compute();
        c.clear();
        const s = scale();
        g.save();
        g.translate(origin(), 2);
        g.scale(s, s);
        const lbl = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 12.5, color: t.muted, bold: true }, o));
        const positions = secded ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7];
        const parCol = t.analog;
        const prog = anim ? anim.t : 1;
        const checks = secded ? [1, 2, 4, 0] : [1, 2, 4];
        const rowsN = checks.length;

        // data row
        lbl('Data word', 24, Y.data + CH / 2 - 8, { color: t.ink, size: 13 });
        lbl('click to change', 24, Y.data + CH / 2 + 10, { bold: false, size: 11.5 });
        N.HAM_DATA_POS.forEach((p, i) => {
          const x = xOf(p) + (CW - 46) / 2;
          cell(x - 4, Y.data, Number(data[i]), { hover: hover && hover.kind === 'data' && hover.i === i });
          D.arrow(g, xOf(p) + CW / 2, Y.data + CH + 4, xOf(p) + CW / 2, Y.sent - 32, { color: t.line, width: 1.4, head: 6 });
        });
        // position numbers
        positions.forEach((p) => {
          lbl(p === 0 ? 'overall' : String(p), xOf(p) + CW / 2, Y.pos - 4, { align: 'center', size: 13, color: t.ink });
          if (p) lbl(N.bits(p, 3), xOf(p) + CW / 2, Y.pos + 12, { align: 'center', size: 11, bold: false, mono: true });
        });
        // sent
        lbl('Sent', 24, Y.sent + CH / 2 - 8, { color: t.ink, size: 13 });
        lbl('code word', 24, Y.sent + CH / 2 + 10, { bold: false, size: 11.5 });
        positions.forEach((p) => {
          const bit = p === 0 ? S.enc.p0 : S.sent[p];
          const par = p === 0 || N.HAM_PARITY_POS.includes(p);
          cell(xOf(p), Y.sent, bit, { color: par ? parCol : t.digital });
          lbl(NAME(p), xOf(p) + CW / 2, Y.sent + CH + 12, { align: 'center', size: 12, bold: false, color: par ? parCol : t.digital });
        });
        // channel
        positions.forEach((p) => {
          const x = xOf(p) + CW / 2;
          const hit = flips.has(p);
          D.arrow(g, x, Y.sent + CH + 22, x, Y.recv - 6, { color: hit ? t.bad : t.line, width: hit ? 2.2 : 1.2, head: 6, dash: hit ? null : [3, 4] });
          if (hit) K.tag(g, 'flip', x + 7, Y.sent + CH + 38, t.bad, { align: 'left', size: 11 });
        });
        lbl('channel', 24, (Y.sent + CH + Y.recv) / 2 + 6, { bold: false, size: 11.5 });
        // received
        lbl('Received', 24, Y.recv + CH / 2 - 8, { color: t.ink, size: 13 });
        lbl('click to flip', 24, Y.recv + CH / 2 + 10, { bold: false, size: 11.5 });
        const showResult = prog >= 1;
        positions.forEach((p) => {
          const bit = p === 0 ? S.r0 : S.r[p];
          const hit = flips.has(p);
          const pointed = showResult && S.dec.verdict === 'single' && S.dec.position === p;
          cell(xOf(p), Y.recv, bit, { color: hit ? t.bad : t.digital, stroke: pointed ? t.accent : hit ? t.bad : null, lw: pointed ? 3 : hit ? 2.2 : 1.4, hover: hover && hover.kind === 'recv' && hover.p === p });
        });
        // check rows
        const xr = xOf(7) + CW + 26;
        checks.forEach((ck, ri) => {
          const y = Y.chk + ri * Y.rowH;
          const u = Math.max(0, Math.min(1, prog * rowsN - ri));
          const covered = ck === 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7].filter((p) => N.hamCovers(ck, p));
          const val = ck === 0 ? S.dec.overall : S.dec.checks[ck];
          const name = ck === 0 ? 'P (all)' : 'c' + SUBS[ck];
          lbl(name, 24, y + 10, { color: t.ink, size: 13 });
          lbl(ck === 0 ? 'every bit' : 'positions ' + covered.join(','), 84, y + 10, { bold: false, size: 11.5 });
          g.save();
          g.strokeStyle = K.rgba(t.line, 0.8);
          g.lineWidth = 1;
          g.setLineDash([2, 4]);
          g.beginPath();
          g.moveTo(xOf(ck === 0 ? 0 : 1) - 6, y + 10);
          g.lineTo(xr - 10, y + 10);
          g.stroke();
          g.restore();
          covered.forEach((p, j) => {
            const lit = u >= (j + 1) / (covered.length + 1);
            const bit = p === 0 ? S.r0 : S.r[p];
            const x = xOf(p) + CW / 2;
            D.roundRect(g, x - 11, y, 22, 20, 6);
            g.fillStyle = lit ? (bit ? K.rgba(t.digital, t.dark ? 0.32 : 0.18) : t.bg) : t.bg;
            g.fill();
            g.strokeStyle = lit ? (flips.has(p) ? t.bad : t.digital) : t.line;
            g.lineWidth = 1.2;
            g.stroke();
            D.label(g, lit ? String(bit) : '·', x, y + 10.5, { align: 'center', size: 12.5, mono: true, bold: true, color: lit ? t.ink : t.muted });
          });
          const doneRow = u >= 1;
          D.label(g, '⊕ =', xr - 4, y + 10, { size: 12.5, color: t.muted });
          D.roundRect(g, xr + 30, y - 1, 30, 22, 6);
          g.fillStyle = doneRow ? (val ? K.rgba(t.bad, t.dark ? 0.35 : 0.18) : K.rgba(t.good, t.dark ? 0.28 : 0.14)) : t.bg;
          g.fill();
          g.strokeStyle = doneRow ? (val ? t.bad : t.good) : t.line;
          g.lineWidth = 1.4;
          g.stroke();
          D.label(g, doneRow ? String(val) : '?', xr + 45, y + 10.5, { align: 'center', size: 13, mono: true, bold: true, color: doneRow ? (val ? t.bad : t.good) : t.muted });
          if (doneRow) D.label(g, val ? 'fails' : 'passes', xr + 68, y + 10.5, { size: 11.5, color: val ? t.bad : t.good, bold: true });
        });
        // syndrome and verdict
        const ys = Y.chk + rowsN * Y.rowH + 12;
        K.panel(g, 24, ys, DW - 48, 64, { r: 10, fill: K.rgba(t.panel, 0.6), stroke: t.line });
        if (showResult) {
          const syn = S.dec.checks[4] + '' + S.dec.checks[2] + S.dec.checks[1];
          D.label(g, 'Syndrome c₄c₂c₁ = ' + syn + ' = ' + S.dec.syndrome, 40, ys + 20, { size: 14, mono: true, bold: true, color: S.dec.syndrome ? t.accent : t.good });
          let verdict;
          let col = t.good;
          const v = S.dec.verdict;
          if (v === 'ok') verdict = 'No error detected: data ' + S.dec.data;
          else if (v === 'single') verdict = 'Single error at position ' + S.dec.position + ' (' + NAME(S.dec.position) + '): flip it back → data ' + S.dec.data;
          else if (v === 'p0') verdict = 'Only the overall bit p₀ is wrong: data ' + S.dec.data + ' is fine';
          else {
            verdict = 'Double error detected: not correctable, ask for the data again';
            col = t.bad;
          }
          const right = S.dec.data === data;
          if (v !== 'double' && !right) col = t.bad;
          D.label(g, verdict + (v !== 'double' ? (right ? '  ✓' : '  ✗ (wrong!)') : ''), 40, ys + 44, { size: 13.5, bold: true, color: col });
          if (secded) D.label(g, 'overall P = ' + S.dec.overall, DW - 40, ys + 20, { align: 'right', size: 13, mono: true, bold: true, color: S.dec.overall ? t.bad : t.good });
        } else D.label(g, 'Checking…', 40, ys + 32, { size: 14, bold: true, color: t.muted });
        g.restore();
        narrate(S);
      }

      function narrate(S) {
        const n = flips.size;
        const v = S.dec.verdict;
        let md = 'Data `' + data + '` is sent as `' + S.enc.text + '`' + (secded ? ' with $p_0$ = ' + S.enc.p0 : '') + '. ';
        if (!n) md += 'Nothing has been flipped, so every check passes and the syndrome is 0. **Click a received bit** to damage it.';
        else if (v === 'single') md += 'Checks ' + [1, 2, 4].filter((ck) => S.dec.checks[ck]).map((ck) => '$c_' + ck + '$').join(', ') + ' fail, so the syndrome is ' + [4, 2, 1].map((ck) => S.dec.checks[ck]).join('') + ' = **' + S.dec.position + '**: the decoder flips position ' + S.dec.position + '.' + (n > 1 ? ' But ' + n + ' bits were flipped, so this “correction” is wrong — a (7,4) code can only correct one error. Switch on **SEC-DED** to catch this.' : '');
        else if (v === 'ok') md += n > 1 ? 'The flipped bits cancel in every check: this error pattern is itself a code word, so it **goes unnoticed**.' : 'Every check passes.';
        else if (v === 'p0') md += 'Only the overall parity check fails and the syndrome is 0: the error is in $p_0$ itself; the data is fine.';
        else md += 'The syndrome is not 0, but the overall parity check **passes**: an even number of bits changed. SEC-DED reports a **double error** instead of “correcting” the wrong bit.';
        say(md);
      }

      /* ---------------- interaction */
      function hitTest(e) {
        const pt = c.pos(e);
        const s = scale();
        const x = (pt.x - origin()) / s;
        const y = (pt.y - 2) / s;
        for (let i = 0; i < 4; i++) {
          const p = N.HAM_DATA_POS[i];
          const x0 = xOf(p) + (CW - 46) / 2 - 4;
          if (x >= x0 && x <= x0 + CW && y >= Y.data && y <= Y.data + CH) return { kind: 'data', i };
        }
        const positions = secded ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7];
        for (const p of positions) if (x >= xOf(p) && x <= xOf(p) + CW && y >= Y.recv && y <= Y.recv + CH) return { kind: 'recv', p };
        return null;
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const hit = hitTest(e);
        if (!hit) return;
        e.preventDefault();
        if (hit.kind === 'data') {
          const d = data.split('');
          d[hit.i] = d[hit.i] === '1' ? '0' : '1';
          data = d.join('');
        } else if (flips.has(hit.p)) flips.delete(hit.p);
        else flips.add(hit.p);
        changed(true);
      });
      c.cv.addEventListener('pointermove', (e) => {
        const hit = hitTest(e);
        const key = hit ? hit.kind + (hit.i != null ? hit.i : hit.p) : '';
        c.cv.style.cursor = hit ? 'pointer' : '';
        if (key !== (hover ? hover.key : '')) {
          hover = hit ? Object.assign({ key }, hit) : null;
          loop.redraw();
        }
      });
      c.cv.addEventListener('pointerleave', () => {
        if (hover) {
          hover = null;
          loop.redraw();
        }
      });

      function changed(animate) {
        anim = animate && EL.settings.get('motion') !== 'reduced' ? { t: 0 } : null;
        if (anim && !loop.running) loop.play();
        loop.redraw();
        ctx.emit(api.state());
      }

      const loop = ctx.loop(
        (dt) => {
          if (anim) {
            anim.t += dt / 1.6;
            if (anim.t >= 1) {
              anim = null;
              ctx.emit(api.state());
            }
          }
          draw();
          if (!anim && loop.running) loop.pause();
        },
        { autoplay: false },
      );

      /* ---------------- controls */
      const gk = ctx.group('Options');
      const segC = ctx.segmented({ label: 'Code', options: [['74', 'Hamming (7,4)'], ['secded', 'SEC-DED (8,4)']], value: secded ? 'secded' : '74', group: gk, onChange: (v) => setSecded(v === 'secded') });
      const ga = ctx.group('Actions');
      ctx.button('Random data', () => {
        data = N.bits(Math.floor(Math.random() * 16), 4);
        changed(true);
      }, '', null, ga);
      ctx.button('Flip a random bit', () => {
        const pos = (secded ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6, 7]).filter((p) => !flips.has(p));
        if (pos.length) flips.add(pos[Math.floor(Math.random() * pos.length)]);
        changed(true);
      }, '', null, ga);
      ctx.button('Clear errors', () => {
        flips.clear();
        changed(true);
      }, '', null, ga);
      ctx.button('Run the checks again', () => changed(true), '', null, ga);

      function setSecded(on) {
        secded = !!on;
        segC.set(secded ? 'secded' : '74');
        if (!secded) flips.delete(0);
        c.fit();
        changed(false);
      }

      const api = {
        state() {
          const S = compute();
          const word = S.r.slice(1).join('');
          return {
            data, secded, code: S.enc.text, p0: S.enc.p0, received: word, r0: secded ? S.r0 : null,
            flipped: Array.from(flips).sort((a, b) => a - b), errors: flips.size,
            c1: S.dec.checks[1], c2: S.dec.checks[2], c4: S.dec.checks[4], syndrome: S.dec.syndrome,
            overall: S.dec.overall, verdict: S.dec.verdict, position: S.dec.position,
            corrected: S.dec.corrected.slice(1).join(''), decoded: S.dec.data, decodedOk: S.dec.data === data,
            checking: !!anim,
          };
        },
        set(p) {
          if (p.secded != null) {
            secded = !!p.secded;
            segC.set(secded ? 'secded' : '74');
            if (!secded) flips.delete(0);
            c.fit();
          }
          if (p.data != null) {
            const b = parseBits(p.data, 4);
            if (b) data = b;
          }
          if (p.clear) flips.clear();
          if (p.flip != null) {
            const list = Array.isArray(p.flip) ? p.flip : [p.flip];
            if (Array.isArray(p.flip)) flips.clear();
            list.forEach((q) => {
              q = Number(q);
              if (q < 0 || q > 7 || (q === 0 && !secded)) return;
              if (!Array.isArray(p.flip) && flips.has(q)) flips.delete(q);
              else flips.add(q);
            });
          }
          anim = null;
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      loop.redraw();
      return api;
    },
  });
})();
