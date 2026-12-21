/* Digital → fast adders: carry-lookahead-inside — a 4-bit carry-lookahead adder opened up.
 * Shows g and p of every bit, the expanded carry equations, and (for a chosen carry) the product term
 * that makes it 1: where the carry was generated and which bits pass it on. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const A = EL.arithKit;
  const { h } = EL.util;
  const sub = A.sub;

  /** Terms of c_k (k = 1…4) as lists of literals, highest generate first, the c0 term last. */
  function termsOf(k) {
    const out = [];
    for (let t = k - 1; t >= 0; t--) {
      const tm = [];
      for (let u = k - 1; u > t; u--) tm.push(['p', u]);
      tm.push(['g', t]);
      out.push({ lits: tm, gen: t });
    }
    const last = [];
    for (let u = k - 1; u >= 0; u--) last.push(['p', u]);
    last.push(['c', 0]);
    out.push({ lits: last, gen: -1 });
    return out;
  }
  const texOf = (tm) => tm.lits.map(([s, i]) => s + '_' + i).join(' ');

  EL.sim('carry-lookahead-inside', {
    title: 'Inside a 4-bit carry-lookahead adder',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'combinational',
    autoplay: false,
    description: 'Set two 4-bit numbers and see the generate and propagate signal of every bit, the expanded carry equations, and — for the carry you pick — the product term that makes it 1.',
    howto:
      '* Click the bits of **A** and **B** (and the carry-in $c_0$) to change them.\n' +
      '* $g_i = a_i b_i$: bit $i$ **generates** a carry by itself. $p_i = a_i \\oplus b_i$: bit $i$ **propagates** a carry that arrives from below.\n' +
      '* Click a carry ($c_1$ … $c_4$), on the drawing or in the equations, to see which product term makes it 1 — the arrow shows where that carry was born and which bits pass it on.\n' +
      '* Every carry is a two-level AND-OR function of the g, p signals and $c_0$, so all four are ready together, two gate delays after g and p.',
    defaults: { A: 11, B: 6, c0: 0, sel: 3 },
    create(root, params, ctx) {
      A.css();
      let a = Number(params.A) & 15, b = Number(params.B) & 15, c0 = params.c0 ? 1 : 0, sel = [1, 2, 3, 4].includes(Number(params.sel)) ? Number(params.sel) : 3;
      let focus = { row: 0, bit: 3 }, kbd = false;
      const wrap = h('div.ak-row');
      const cvWrap = h('div.ak-cv');
      const side = h('div.ak-side');
      wrap.append(cvWrap, side);
      root.appendChild(wrap);

      const bit = (x, i) => (x >> i) & 1;
      const gOf = (i) => bit(a, i) & bit(b, i);
      const pOf = (i) => bit(a, i) ^ bit(b, i);
      const lit = ([s, i]) => (s === 'g' ? gOf(i) : s === 'p' ? pOf(i) : c0);
      const termVal = (tm) => (tm.lits.every((l) => lit(l)) ? 1 : 0);
      const carry = (k) => (k === 0 ? c0 : termsOf(k).some((tm) => termVal(tm)) ? 1 : 0);
      const sum = () => {
        let s = 0;
        for (let i = 0; i < 4; i++) s |= (pOf(i) ^ carry(i)) << i;
        return s | (carry(4) << 4);
      };
      /** The term that makes c_k = 1, or null. */
      const why = (k) => termsOf(k).find((tm) => termVal(tm)) || null;

      /* ---------------- side panel: equations */
      const eqCard = h('div.ak-card');
      eqCard.appendChild(h('h4', 'Carry equations'));
      const eqRows = [];
      for (let k = 1; k <= 4; k++) {
        const row = h('div.ak-eq');
        const btn = h('button.lhs', { type: 'button', 'aria-pressed': 'false', title: 'Explain this carry' });
        btn.addEventListener('click', () => select(k));
        row.appendChild(btn);
        row.appendChild(h('span.op', '='));
        const spans = termsOf(k).map((tm, j) => {
          if (j) row.appendChild(h('span.op', '+'));
          const sp = h('span.tm', { html: EL.inline('$' + texOf(tm) + '$') });
          row.appendChild(sp);
          return sp;
        });
        eqCard.appendChild(row);
        eqRows.push({ row, btn, spans });
      }
      const whyCard = h('div.ak-card');
      const costCard = h('div.ak-card');
      side.append(eqCard, whyCard, costCard);

      /* ---------------- canvas */
      const narrow = (w) => w < 470;
      function geo(W) {
        const nar = narrow(W);
        const left = nar ? 44 : 70, right = nar ? 44 : 70;
        const pc = Math.min(104, (W - left - right) / 4);
        const x0 = left + (W - left - right - 4 * pc) / 2;
        const cw = Math.min(40, pc * 0.5), ch = 30;
        // the gap between the B row and the g row holds the dashed arrow of the selected carry
        const y = { idx: 14, A: 30, B: 66, g: 124, p: 158, box: 206, car: 256, sum: 302 };
        return { nar, pc, x0, cw, ch, y, H: 350, colX: (i) => x0 + (3 - i) * pc };
      }
      const c = A.canvas(ctx, cvWrap, (w) => geo(w).H);
      const g = c.g;
      c.cv.tabIndex = 0;
      c.cv.setAttribute('role', 'application');
      c.cv.setAttribute('aria-label', 'A 4-bit carry-lookahead adder. Arrow keys choose a bit of A or B, Space flips it; the keys 1 to 4 choose a carry to explain.');
      let hits = [];

      function cell(x, y, w, hh, v, o, t) {
        const col = o.color || t.digital;
        g.save();
        D.roundRect(g, x, y, w, hh, 6);
        g.fillStyle = o.fill || (v ? K.rgba(col, t.dark ? 0.3 : 0.16) : t.bg);
        g.fill();
        g.strokeStyle = o.ring ? t.accent : v ? col : t.line;
        g.lineWidth = o.ring ? 2.8 : 1.4;
        g.stroke();
        g.restore();
        D.label(g, String(v), x + w / 2, y + hh / 2 + 0.5, { align: 'center', size: 15, bold: true, mono: true, color: v ? col : t.muted });
      }

      function draw() {
        const t = ctx.theme();
        const G = geo(c.W);
        const { pc, cw, ch, y, nar, colX } = G;
        c.clear();
        hits = [];
        const term = why(sel);
        const genBit = term ? term.gen : null;
        const propBits = term ? term.lits.filter((l) => l[0] === 'p').map((l) => l[1]) : [];
        // labels
        const L = (txt, yy) => D.label(g, txt, nar ? 6 : 14, yy, { size: 13, bold: true, color: t.muted });
        L('A', y.A + ch / 2);
        L('B', y.B + ch / 2);
        L('g', y.g + 14);
        L('p', y.p + 14);
        // the c4 pill sits on the sum row at the far left; drop the row label when they would touch
        const c4Left = Math.max(nar ? 27 : 34, colX(3) + pc / 2 - cw / 2 - (nar ? 30 : 40)) - (nar ? 26 : 32);
        if (!nar && c4Left > 50) L('sum', y.sum + ch / 2);
        for (let i = 3; i >= 0; i--) {
          const cx = colX(i) + pc / 2;
          D.label(g, 'bit ' + i, cx, y.idx, { align: 'center', size: 11, color: t.muted });
          const xA = cx - cw / 2;
          cell(xA, y.A, cw, ch, bit(a, i), { ring: kbd && focus.row === 0 && focus.bit === i }, t);
          cell(xA, y.B, cw, ch, bit(b, i), { ring: kbd && focus.row === 1 && focus.bit === i }, t);
          hits.push({ x: xA, y: y.A, w: cw, h: ch, act: () => flip(0, i) });
          hits.push({ x: xA, y: y.B, w: cw, h: ch, act: () => flip(1, i) });
          // g and p tiles (stacked: g above p)
          const tw = cw, tx = cx - tw / 2;
          const isGen = genBit === i, isProp = propBits.includes(i);
          const tile = (yy, v, hi, col) => {
            g.save();
            D.roundRect(g, tx, yy, tw, 28, 6);
            g.fillStyle = hi ? K.rgba(col, t.dark ? 0.4 : 0.22) : v ? K.rgba(t.high, t.dark ? 0.18 : 0.1) : t.bg;
            g.fill();
            g.strokeStyle = hi ? col : v ? t.high : t.line;
            g.lineWidth = hi ? 2.8 : 1.3;
            g.stroke();
            g.restore();
            D.label(g, String(v), cx, yy + 14.5, { align: 'center', size: 14, bold: true, mono: true, color: hi ? col : v ? t.high : t.muted });
          };
          K.wire(g, [[cx, y.B + ch], [cx, y.g]], 0, { color: t.line, width: 1.4 });
          K.wire(g, [[cx, y.p + 28], [cx, y.box]], 0, { color: t.line, width: 1.4 });
          tile(y.g, gOf(i), isGen, t.good);
          tile(y.p, pOf(i), isProp, t.accent);
          if (!nar) {
            D.label(g, 'g_{' + i + '}', tx - 5, y.g + 14, { align: 'right', size: 11, color: t.muted });
            D.label(g, 'p_{' + i + '}', tx - 5, y.p + 14, { align: 'right', size: 11, color: t.muted });
          }
        }
        // lookahead box
        const bx = colX(3) + 6, bw = colX(0) + pc - 6 - bx, bh = 30;
        K.panel(g, bx, y.box, bw, bh, { fill: K.rgba(t.accent, t.dark ? 0.16 : 0.08), stroke: t.accent, lw: 1.8, r: 8 });
        const boxSize = nar ? 11 : 11.5;
        g.save();
        g.font = '600 ' + boxSize + 'px ' + t.font;
        const boxText = ['carry-lookahead logic: every carry from g, p and c₀ in two gate levels', 'carry-lookahead logic: all carries in two gate levels', 'lookahead logic: two gate levels', 'lookahead logic']
          .find((s) => g.measureText(s).width <= bw - 18) || 'lookahead';
        g.restore();
        D.label(g, boxText, bx + bw / 2, y.box + bh / 2 + 0.5, { align: 'center', size: boxSize, bold: true, color: t.accent });
        // carries: c1..c3 drop into the sum XORs of bits 1..3; c4 leaves on the left; c0 enters on the right
        const pill = (k, x, yy) => {
          const v = carry(k);
          const on = sel === k;
          const w = nar ? 52 : 64, hh = 28;
          g.save();
          D.roundRect(g, x - w / 2, yy - hh / 2, w, hh, 14);
          g.fillStyle = t.bg; // opaque first, so the carry wire does not show through the pill
          g.fill();
          g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.3 : 0.16) : t.bg;
          g.fill();
          g.strokeStyle = on ? t.accent : v ? t.high : t.line;
          g.lineWidth = on ? 3 : 1.4;
          g.stroke();
          g.restore();
          D.label(g, 'c_{' + k + '}' + (nar ? '=' : ' = ') + v, x, yy + 0.5, { align: 'center', size: nar ? 11 : 12, bold: true, mono: true, color: v ? t.high : t.muted });
          if (k > 0) hits.push({ x: x - w / 2, y: yy - hh / 2, w, h: hh, act: () => select(k) });
        };
        for (let k = 1; k <= 3; k++) {
          const cx = colX(k) + pc / 2;
          K.wire(g, [[cx, y.box + bh], [cx, y.sum]], carry(k), { width: 2.4 });
          pill(k, cx, y.car);
        }
        // c4 out on the left
        const c4x = Math.max(nar ? 27 : 34, colX(3) + pc / 2 - cw / 2 - (nar ? 30 : 40));
        K.wire(g, [[bx, y.box + bh / 2], [c4x, y.box + bh / 2], [c4x, y.sum + ch / 2 - 14]], carry(4), { width: 2.4 });
        pill(4, c4x, y.sum + ch / 2);
        // c0 in on the right (clickable to toggle)
        const c0x = Math.min(c.W - (nar ? 27 : 34), colX(0) + pc + (nar ? 6 : 16));
        K.wire(g, [[c0x, y.car - 14], [c0x, y.box + bh / 2], [bx + bw, y.box + bh / 2]], c0, { width: 2.4 });
        K.wire(g, [[c0x, y.car + 14], [c0x, y.sum + ch / 2], [colX(0) + pc / 2 + cw / 2, y.sum + ch / 2]], c0, { width: 2 });
        pill(0, c0x, y.car);
        hits.push({ x: c0x - 26, y: y.car - 14, w: 52, h: 28, act: () => setC0(c0 ^ 1) });
        // sums
        for (let i = 3; i >= 0; i--) {
          const cx = colX(i) + pc / 2;
          cell(cx - cw / 2, y.sum, cw, ch, pOf(i) ^ carry(i), { color: t.good }, t);
        }
        // the story of the selected carry: an arrow from where it is born to where it is used
        if (term) {
          const yA = y.g - 6;
          const xFrom = term.gen >= 0 ? colX(term.gen) + pc / 2 : c0x;
          const xTo = sel === 4 ? c4x : colX(sel) + pc / 2;
          g.save();
          g.strokeStyle = t.accent;
          g.fillStyle = t.accent;
          g.lineWidth = 2.4;
          g.setLineDash([6, 4]);
          g.beginPath();
          const midY = yA - 22;
          g.moveTo(xFrom, yA);
          g.bezierCurveTo(xFrom, midY, xTo, midY, xTo, yA - 2);
          g.stroke();
          g.setLineDash([]);
          g.beginPath();
          g.moveTo(xTo, yA + 4);
          g.lineTo(xTo - 6, yA - 6);
          g.lineTo(xTo + 6, yA - 6);
          g.closePath();
          g.fill();
          g.restore();
        }
        syncPanel();
      }

      function syncPanel() {
        eqRows.forEach((r, j) => {
          const k = j + 1;
          const v = carry(k);
          r.btn.innerHTML = EL.inline('$c_' + k + '$') + ' <b>= ' + v + '</b>';
          r.btn.setAttribute('aria-pressed', String(sel === k));
          r.row.classList.toggle('sel', sel === k);
          const w = why(k);
          termsOf(k).forEach((tm, i) => {
            r.spans[i].classList.toggle('on', !!termVal(tm));
            r.spans[i].classList.toggle('why', sel === k && w === tm);
          });
        });
        // explanation
        const k = sel;
        const v = carry(k);
        const w = why(k);
        let md = '**Why is $c_' + k + ' = ' + v + '$?** ';
        if (w) {
          if (w.gen >= 0) {
            md += 'Bit ' + w.gen + ' **generates** a carry ($a_' + w.gen + ' = b_' + w.gen + ' = 1$, so $g_' + w.gen + ' = 1$)';
            const ps = w.lits.filter((l) => l[0] === 'p').map((l) => l[1]);
            md += ps.length ? ', and bit' + (ps.length > 1 ? 's ' : ' ') + ps.slice().reverse().join(', ') + ' **propagate' + (ps.length > 1 ? '' : 's') + '** it (exactly one input is 1). The term $' + texOf(w) + ' = 1$.' : ' right next to it: the term $g_' + w.gen + ' = 1$.';
          } else md += 'The carry-in $c_0 = 1$ and every bit from 0 to ' + (k - 1) + ' propagates it: $' + texOf(w) + ' = 1$.';
        } else {
          let kill = -1;
          for (let j = k - 1; j >= 0; j--) if (!gOf(j) && !pOf(j)) { kill = j; break; }
          if (kill >= 0) md += 'Bit ' + kill + ' has $a_' + kill + ' = b_' + kill + ' = 0$: it neither generates nor propagates, so it **kills** any carry from below' + (kill < k - 1 ? ', and no bit above it (up to bit ' + (k - 1) + ') generates one.' : '.');
          else md += 'Every bit below propagates, but nothing enters the chain: no bit generates a carry and $c_0 = 0$.';
          md += ' Every product term is 0.';
        }
        md += k > 1 ? ' A ripple-carry adder would have to wait for $c_' + (k - 1) + '$ first; the lookahead logic reads all the g and p signals at once.' : ' This first carry is the same in a ripple-carry adder; the lookahead logic gains its time on the carries further up.';
        whyCard.innerHTML = '<h4>Selected carry</h4>' + EL.md(md);
        const ands = (k * (k + 1)) / 2;
        costCard.innerHTML =
          '<h4>Cost of the lookahead logic</h4>' +
          EL.md(
            '$c_' + k + '$ needs ' + k + ' AND gate' + (k > 1 ? 's (with 2 to ' + (k + 1) + ' inputs)' : ' (with 2 inputs)') + ' and an OR gate with ' + (k + 1) + ' inputs. ' +
              'All four carries: **10 AND + 4 OR** gates, largest fan-in 5. For a flat $n$-bit lookahead it is $n(n+1)/2$ AND gates with up to $n + 1$ inputs — ' + ands + (k > 1 ? ' so far for $c_1$…$c_' + k + '$' : ' so far for $c_1$') + ', but 528 for 32 bits.',
          );
        ro.set(a + ' + ' + b + (c0 ? ' + 1' : '') + ' = ' + sum());
        ctx.emit(api.state());
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });
      const ro = ctx.readout('A + B + c₀');
      const pg = ctx.group('Choose a carry');
      const seg = ctx.segmented({ label: 'Explain', options: [[1, '$c_1$'], [2, '$c_2$'], [3, '$c_3$'], [4, '$c_4$']], value: sel, group: pg, onChange: (v) => select(Number(v)) });
      const ig = ctx.group('Inputs');
      ctx.toggle({ label: 'Carry-in $c_0$', value: !!c0, group: ig, onChange: (v) => setC0(v ? 1 : 0) }).classList.add('ak-c0');
      ctx.button('Random', () => {
        a = Math.floor(Math.random() * 16);
        b = Math.floor(Math.random() * 16);
        loop.redraw();
      }, '', null, ig);
      ctx.button('Long carry: 0111 + 0001', () => {
        a = 7;
        b = 1;
        c0 = 0;
        syncC0();
        select(4, true);
        loop.redraw();
      }, '', null, ig);

      function syncC0() {
        const tg = ctx.controlsEl.querySelector('.ak-c0 input');
        if (tg) tg.checked = !!c0;
      }
      function setC0(v) {
        c0 = v;
        syncC0();
        loop.redraw();
      }
      function select(k, quiet) {
        sel = k;
        seg.set(k);
        if (!quiet) loop.redraw();
      }
      function flip(row, i) {
        if (row === 0) a ^= 1 << i;
        else b ^= 1 << i;
        loop.redraw();
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hit = hits.find((r) => p.x >= r.x - 3 && p.x <= r.x + r.w + 3 && p.y >= r.y - 3 && p.y <= r.y + r.h + 3);
        if (hit) hit.act();
      });
      c.cv.addEventListener('focus', () => ((kbd = true), loop.redraw()));
      c.cv.addEventListener('blur', () => ((kbd = false), loop.redraw()));
      c.cv.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') focus.bit = Math.min(3, focus.bit + 1);
        else if (e.key === 'ArrowRight') focus.bit = Math.max(0, focus.bit - 1);
        else if (e.key === 'ArrowUp') focus.row = 0;
        else if (e.key === 'ArrowDown') focus.row = 1;
        else if (e.key === ' ' || e.key === 'Enter') flip(focus.row, focus.bit);
        else if (/^[1-4]$/.test(e.key)) select(Number(e.key), true);
        else return;
        e.preventDefault();
        loop.redraw();
      });

      const api = {
        state: () => {
          let gg = 0, pp = 0, cc = 0;
          for (let i = 0; i < 4; i++) {
            gg |= gOf(i) << i;
            pp |= pOf(i) << i;
          }
          for (let k = 1; k <= 4; k++) cc |= carry(k) << (k - 1);
          return { A: a, B: b, c0, sel, g: gg, p: pp, carries: cc, c4: carry(4), sum: sum() };
        },
        set(p) {
          if (p.A != null) a = Number(p.A) & 15;
          if (p.B != null) b = Number(p.B) & 15;
          if (p.c0 != null) {
            c0 = p.c0 ? 1 : 0;
            syncC0();
          }
          if (p.sel != null) select(Number(p.sel), true);
          loop.redraw();
        },
        destroy() {},
      };
      return api;
    },
  });
})();
