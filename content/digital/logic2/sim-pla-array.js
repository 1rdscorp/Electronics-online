/* Sim: pla-array (interactive) — a small programmable logic array: 3 inputs (true and complement
 * lines), 8 product terms in a programmable AND plane, 2 outputs from an OR plane that is either
 * programmable (PLA) or fixed (PAL). Click crosspoints to make or break connections.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const DL = EL.dlogic;
  const L2 = EL.logic2Kit;
  const { h } = EL.util;

  const NR = 8; // product terms
  const NI = 3; // inputs
  const NL = 2 * NI; // input lines: A, A', B, B', C, C'
  const NO = 2; // outputs
  const IN = ['A', 'B', 'C'];
  const LINE_TEX = ['A', '\\overline{A}', 'B', '\\overline{B}', 'C', '\\overline{C}'];
  const LINE_LBL = ['A', '~A', 'B', '~B', 'C', '~C'];
  const DW = 430;
  const DH = 452;

  // literal lists per term: 'A' true, 'a' complemented
  const lit = (s) => {
    const row = Array(NL).fill(false);
    s.split('').forEach((ch) => {
      const i = IN.indexOf(ch.toUpperCase());
      if (i >= 0) row[2 * i + (ch === ch.toUpperCase() ? 0 : 1)] = true;
    });
    return row;
  };
  const PRESETS = {
    fa: {
      label: 'Full adder (F1 = sum, F2 = carry)',
      pla: { terms: ['abC', 'aBc', 'Abc', 'ABC', 'AB', 'AC', 'BC'], or: [[0], [0], [0], [0], [1], [1], [1]] },
      pal: { terms: ['abC', 'aBc', 'Abc', 'ABC', 'AB', 'AC', 'BC'], slots: [0, 1, 2, 3, 4, 5, 6] },
    },
    shared: {
      label: 'Shared term: F1 = AB + B̄C, F2 = AB + AC̄',
      pla: { terms: ['AB', 'bC', 'Ac'], or: [[0, 1], [0], [1]] },
      pal: { terms: ['AB', 'bC', 'AB', 'Ac'], slots: [0, 1, 4, 5] },
    },
    mux: {
      label: '2:1 multiplexer and its inverse',
      pla: { terms: ['Ac', 'BC', 'ac', 'bC'], or: [[0], [0], [1], [1]] },
      pal: { terms: ['Ac', 'BC', 'ac', 'bC'], slots: [0, 1, 4, 5] },
    },
  };

  EL.sim('pla-array', {
    title: 'Programmable logic array (PLA and PAL)',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'logic-families',
    description: 'Program a tiny PLA: click crosspoints to connect input lines to product terms (AND plane) and product terms to outputs (OR plane). Switch to PAL to see the fixed OR plane of the simpler devices.',
    howto:
      '* Each input enters as a **true** and a **complemented** line (A and $\\overline{A}$ …). A cross (×) where a line meets a product row means that literal is in the product.\n' +
      '* Each product row feeds an AND gate; in the **OR plane** a cross connects that product to output $F_1$ or $F_2$. Click any crosspoint to make or break the connection (in a real device: keep or blow a fuse).\n' +
      '* Click the input pads **A, B, C** or a row of the truth table to try input combinations; live rows and outputs light up.\n' +
      '* **PLA**: both planes programmable, so one product can feed both outputs. **PAL**: the OR plane is fixed (P1–P4 → $F_1$, P5–P8 → $F_2$) — cheaper and faster, but a shared product must be built twice.\n' +
      '* A row with no crosses is unused (it gives 0). A row with both $X$ and $\\overline{X}$ is always 0.',
    defaults: { mode: 'pla', preset: 'fa' },
    create(root, params, ctx) {
      L2.css();
      let mode = params.mode === 'pal' ? 'pal' : 'pla';
      const AND = Array.from({ length: NR }, () => Array(NL).fill(false));
      const OR = Array.from({ length: NR }, () => Array(NO).fill(false));
      const inp = { A: 0, B: 1, C: 1 };
      let hits = [];

      /* ---------- logic */
      const lineVal = (k, v = inp) => {
        const x = v[IN[k >> 1]];
        return k & 1 ? 1 - x : x;
      };
      const used = (r) => AND[r].some(Boolean);
      const contra = (r) => [0, 1, 2].some((i) => AND[r][2 * i] && AND[r][2 * i + 1]);
      const term = (r, v = inp) => (used(r) ? (AND[r].every((on, k) => !on || lineVal(k, v)) ? 1 : 0) : 0);
      const orOn = (r, o) => (mode === 'pal' ? (o === 0 ? r < 4 : r >= 4) : OR[r][o]);
      const out = (o, v = inp) => {
        for (let r = 0; r < NR; r++) if (orOn(r, o) && used(r) && term(r, v)) return 1;
        return 0;
      };
      const termTex = (r) => {
        if (!used(r)) return null;
        if (contra(r)) return '0';
        const lits = AND[r].map((on, k) => (on ? LINE_TEX[k] : null)).filter((x) => x);
        // keep the bars of neighbouring complemented letters apart
        return lits.map((l, i) => (i && l[0] === '\\' && lits[i - 1][0] === '\\' ? '\\,' : '') + l).join('');
      };
      const exprTex = (o) => {
        const ts = [];
        for (let r = 0; r < NR; r++) if (orOn(r, o) && used(r)) ts.push(termTex(r));
        const real = ts.filter((x) => x !== '0');
        return real.length ? real.join(' + ') : '0';
      };
      const table = (o) => {
        let s = '';
        for (let m = 0; m < 8; m++) s += out(o, { A: (m >> 2) & 1, B: (m >> 1) & 1, C: m & 1 });
        return s;
      };
      const counts = () => {
        let and = 0;
        let or = 0;
        let terms = 0;
        for (let r = 0; r < NR; r++) {
          AND[r].forEach((x) => (and += x ? 1 : 0));
          if (used(r)) terms++;
          for (let o = 0; o < NO; o++) if (mode === 'pla' && OR[r][o]) or++;
        }
        return { and, or, terms };
      };

      function clearAll() {
        for (let r = 0; r < NR; r++) {
          AND[r].fill(false);
          OR[r].fill(false);
        }
      }
      function loadPreset(key) {
        const p = PRESETS[key];
        if (!p) return;
        clearAll();
        if (mode === 'pla') {
          p.pla.terms.forEach((s, r) => {
            AND[r] = lit(s);
            p.pla.or[r].forEach((o) => (OR[r][o] = true));
          });
        } else {
          p.pal.terms.forEach((s, i) => {
            const r = p.pal.slots[i];
            AND[r] = lit(s);
          });
          // keep the OR matrix consistent with the fixed wiring so switching back to PLA is sensible
          for (let r = 0; r < NR; r++) OR[r] = [r < 4, r >= 4];
        }
      }

      // Switching the device reloads a loaded example in its PLA or PAL form, but keeps the learner's own array:
      // the AND plane stays, and a PAL array shown as a PLA gets the PAL's fixed OR wiring if it has none of its own.
      function switchMode(v) {
        mode = v === 'pal' ? 'pal' : 'pla';
        if (PRESETS[pSel.input.value]) loadPreset(pSel.input.value);
        else if (mode === 'pla' && !OR.some((row) => row.some(Boolean))) for (let r = 0; r < NR; r++) OR[r] = [r < 4, r >= 4];
      }

      /* ---------- layout: canvas + side panel */
      const row = h('div.dl-row');
      const cvWrap = h('div.dl-cv');
      const side = h('div.dl-side.l2-panel');
      row.append(cvWrap, side);
      root.appendChild(row);
      const heightFn = (w) => Math.round(DH * Math.min(1.3, Math.max(0.6, w / DW)));
      const c = DL.canvas(ctx, cvWrap, heightFn);
      const g = c.g;
      const exprBox = h('div');
      const ttHost = h('div');
      const usage = h('div', { style: 'font-size:.86rem;color:var(--ink-2);line-height:1.5' });
      side.appendChild(h('div.dl-card', h('h4', 'Programmed functions'), exprBox));
      side.appendChild(h('div.dl-card', h('h4', 'Truth table'), ttHost));
      side.appendChild(h('div.dl-card', h('h4', 'Resources used'), usage));

      const colX = (k) => 62 + k * 34;
      const rowY = (r) => 114 + r * 33;
      const orX = (o) => 318 + o * 52;
      const andX = 252;
      const andW = 26;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const F = K.fit(c.W, c.H, DW, DH, { max: 1.3 });
        const { s } = F;
        const P = (x, y) => [F.X(x), F.Y(y)];
        hits = [];
        const fs = (v) => Math.max(9.5, v * Math.min(1.1, s));
        const yBot = rowY(NR - 1) + 16;
        // plane backgrounds
        const pb = (x1, y1, x2, y2, title, tx, ty) => {
          g.save();
          D.roundRect(g, F.X(x1), F.Y(y1), (x2 - x1) * s, (y2 - y1) * s, 8);
          g.fillStyle = K.rgba(t.accent, t.dark ? 0.06 : 0.035);
          g.fill();
          g.strokeStyle = K.rgba(t.accent, 0.3);
          g.setLineDash([4, 4]);
          g.stroke();
          g.restore();
          D.label(g, title, F.X(tx), F.Y(ty), { align: 'center', size: fs(11), color: t.muted, bold: true });
        };
        pb(colX(0) - 20, rowY(0) - 18, colX(NL - 1) + 20, yBot + 2, 'AND plane (programmable)', (colX(0) + colX(NL - 1)) / 2, yBot + 14);
        pb(orX(0) - 22, rowY(0) - 18, orX(1) + 22, yBot + 2, mode === 'pla' ? 'OR plane' : 'OR plane', (orX(0) + orX(1)) / 2, 52);
        D.label(g, mode === 'pla' ? '(programmable)' : '(fixed in a PAL)', F.X((orX(0) + orX(1)) / 2), F.Y(68), { align: 'center', size: fs(10.5), color: mode === 'pla' ? t.muted : t.warn, bold: mode === 'pal' });
        // input pads, buffers, inverters and lines
        for (let i = 0; i < NI; i++) {
          const v = inp[IN[i]];
          const xT = colX(2 * i);
          const xC = colX(2 * i + 1);
          D.wire(g, [P(xT, 34), P(xT, yBot)], { color: K.lc(v), width: (v ? 2.4 : 1.6) * Math.min(1, s) });
          D.wire(g, [P(xT, 44), P(xC, 44), P(xC, 52)], { color: K.lc(v), width: (v ? 2.4 : 1.6) * Math.min(1, s) });
          // inverter pointing down
          g.save();
          g.beginPath();
          g.moveTo(...P(xC - 7, 52));
          g.lineTo(...P(xC + 7, 52));
          g.lineTo(...P(xC, 64));
          g.closePath();
          g.fillStyle = t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.3;
          g.stroke();
          g.beginPath();
          g.arc(F.X(xC), F.Y(67), 3 * s, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          D.wire(g, [P(xC, 70), P(xC, yBot)], { color: K.lc(1 - v), width: (v ? 1.6 : 2.4) * Math.min(1, s) });
          D.dot(g, F.X(xT), F.Y(44), 3 * Math.min(1, s), K.lc(v));
          K.pad(g, F.X(xT), F.Y(24), IN[i], v, { size: 22 * Math.min(1, s), ring: true, fs: fs(12), labelSize: fs(13) });
          hits.push({ x: F.X(xT) - 26, y: F.Y(24) - 14, w: 40, h: 28, kind: 'in', name: IN[i] });
        }
        // line labels
        for (let k = 0; k < NL; k++) {
          K.lbl(g, LINE_LBL[k], F.X(colX(k)) + 4, F.Y(88), { size: fs(11.5), bold: true, color: t.ink });
        }
        // OR column lines (under the crosspoints)
        for (let o = 0; o < NO; o++) {
          const v = out(o);
          D.wire(g, [P(orX(o), rowY(0) - 14), P(orX(o), yBot + 8)], { color: K.lc(v), width: (v ? 2.4 : 1.6) * Math.min(1, s) });
        }
        // product rows
        for (let r = 0; r < NR; r++) {
          const y = rowY(r);
          const u = used(r);
          const v = term(r);
          const col = u ? (v ? t.high : t.low) : K.rgba(t.muted, 0.45);
          D.wire(g, [P(colX(0) - 12, y), P(andX, y)], { color: col, width: (u && v ? 2.6 : 1.4) * Math.min(1, s) });
          // AND gate
          g.save();
          const gx = F.X(andX);
          const gy = F.Y(y);
          const gw = andW * s;
          const gh = 18 * s;
          g.beginPath();
          g.moveTo(gx, gy - gh / 2);
          g.lineTo(gx + gw - gh / 2, gy - gh / 2);
          g.arc(gx + gw - gh / 2, gy, gh / 2, -Math.PI / 2, Math.PI / 2);
          g.lineTo(gx, gy + gh / 2);
          g.closePath();
          g.fillStyle = u && v ? K.rgba(t.high, t.dark ? 0.25 : 0.15) : t.panel;
          g.fill();
          g.strokeStyle = u ? t.ink : K.rgba(t.muted, 0.6);
          g.lineWidth = 1.3;
          g.stroke();
          g.restore();
          D.wire(g, [P(andX + andW, y), P(orX(1) + 14, y)], { color: col, width: (u && v ? 2.6 : 1.4) * Math.min(1, s) });
          D.label(g, 'P' + (r + 1), F.X(colX(0) - 16), F.Y(y), { align: 'right', size: fs(11), bold: true, color: u ? t.ink : t.muted });
          // AND crosspoints
          for (let k = 0; k < NL; k++) {
            const [x, yy] = P(colX(k), y);
            if (AND[r][k]) {
              const d = 5 * Math.min(1.1, s);
              g.save();
              g.strokeStyle = t.accent;
              g.lineWidth = 2.4;
              g.beginPath();
              g.moveTo(x - d, yy - d);
              g.lineTo(x + d, yy + d);
              g.moveTo(x + d, yy - d);
              g.lineTo(x - d, yy + d);
              g.stroke();
              g.restore();
            } else {
              g.save();
              g.strokeStyle = K.rgba(t.muted, 0.4);
              g.lineWidth = 1;
              g.beginPath();
              g.arc(x, yy, 3.2 * Math.min(1, s), 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            hits.push({ x: x - 17 * s, y: yy - 16.5 * s, w: 34 * s, h: 33 * s, kind: 'and', r, k });
          }
          // OR crosspoints
          for (let o = 0; o < NO; o++) {
            const [x, yy] = P(orX(o), y);
            if (orOn(r, o)) {
              if (mode === 'pal') D.dot(g, x, yy, 4 * Math.min(1.1, s), t.ink);
              else {
                const d = 5 * Math.min(1.1, s);
                g.save();
                g.strokeStyle = t.accent;
                g.lineWidth = 2.4;
                g.beginPath();
                g.moveTo(x - d, yy - d);
                g.lineTo(x + d, yy + d);
                g.moveTo(x + d, yy - d);
                g.lineTo(x - d, yy + d);
                g.stroke();
                g.restore();
              }
            } else if (mode === 'pla') {
              g.save();
              g.strokeStyle = K.rgba(t.muted, 0.4);
              g.beginPath();
              g.arc(x, yy, 3.2 * Math.min(1, s), 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            if (mode === 'pla') hits.push({ x: x - 24 * s, y: yy - 16.5 * s, w: 48 * s, h: 33 * s, kind: 'or', r, o });
          }
        }
        // OR columns, gates and outputs
        for (let o = 0; o < NO; o++) {
          const v = out(o);
          const x = orX(o);
          const top = yBot + 8;
          const gw = 26 * s;
          const ghh = 26 * s;
          const cx = F.X(x);
          const ty = F.Y(top);
          g.save();
          g.beginPath();
          g.moveTo(cx - gw / 2, ty);
          g.quadraticCurveTo(cx, ty + ghh * 0.3, cx + gw / 2, ty);
          g.quadraticCurveTo(cx + gw / 2, ty + ghh * 0.62, cx, ty + ghh);
          g.quadraticCurveTo(cx - gw / 2, ty + ghh * 0.62, cx - gw / 2, ty);
          g.closePath();
          g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.25 : 0.15) : t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.3;
          g.stroke();
          g.restore();
          D.wire(g, [[cx, ty + ghh], P(x, top + 46)], { color: K.lc(v), width: (v ? 2.4 : 1.6) * Math.min(1, s) });
          K.pad(g, cx, F.Y(top + 58), 'F_{' + (o + 1) + '}', v, { size: 22 * Math.min(1, s), side: o === 0 ? 'left' : 'right', fs: fs(12), labelSize: fs(13) });
        }
      }

      function panel() {
        // one formula per product: a long sum then wraps between products instead of running out of the card
        const ex = [0, 1].map((o) => h('div.l2-expr', { html: exprTex(o).split(' + ').map((p, i) => EL.inline('$' + (i ? '+ ' : 'F_' + (o + 1) + ' = ') + p + '$')).join(' ') }));
        exprBox.replaceChildren(...ex);
        // truth table
        const tb = h('table.dl-tt.tight.l2-tt');
        tb.appendChild(h('tr', h('th', 'A'), h('th', 'B'), h('th', 'C'), h('th.y', { html: EL.inline('$F_1$') }), h('th', { html: EL.inline('$F_2$') })));
        const cur = 4 * inp.A + 2 * inp.B + inp.C;
        for (let m = 0; m < 8; m++) {
          const v = { A: (m >> 2) & 1, B: (m >> 1) & 1, C: m & 1 };
          const f1 = out(0, v);
          const f2 = out(1, v);
          const tr = h('tr.row' + (m === cur ? '.on' : ''), { tabindex: '0' }, h('td', String(v.A)), h('td', String(v.B)), h('td', String(v.C)), h('td.y' + (f1 ? '.y1' : ''), String(f1)), h('td' + (f2 ? '.y1' : ''), { style: 'font-weight:700' }, String(f2)));
          const pick = () => {
            Object.assign(inp, v);
            update();
          };
          tr.addEventListener('click', pick);
          tr.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          });
          tb.appendChild(tr);
        }
        ttHost.replaceChildren(tb);
        const cn = counts();
        usage.innerHTML = EL.inline(
          '**' + cn.terms + '** of 8 product terms · **' + cn.and + '** AND-plane connections' + (mode === 'pla' ? ' · **' + cn.or + '** OR-plane connections' : ' · OR plane hard-wired (4 products per output)')
        );
      }

      function narrate() {
        const cn = counts();
        const live = [];
        for (let r = 0; r < NR; r++) if (used(r) && term(r)) live.push('P' + (r + 1));
        let md = 'Inputs $A B C$ = ' + inp.A + inp.B + inp.C + ': ';
        md += live.length ? 'product' + (live.length > 1 ? 's ' : ' ') + live.join(', ') + (live.length > 1 ? ' are' : ' is') + ' 1, ' : 'no product term is 1, ';
        md += 'so $F_1$ = **' + out(0) + '** and $F_2$ = **' + out(1) + '**. ';
        let shared = false;
        if (mode === 'pla') for (let r = 0; r < NR; r++) if (used(r) && OR[r][0] && OR[r][1]) shared = true;
        if (mode === 'pla' && shared) md += 'One product feeds **both** outputs — sharing like this is what the programmable OR plane of a PLA buys you.';
        else if (mode === 'pal') md += 'In a PAL each output owns its own four products: a product both outputs need must be programmed twice, and an output can never use more than four products.';
        else md += cn.terms + ' of the 8 product rows are in use.';
        ctx.note(md);
      }

      function update() {
        draw();
        panel();
        narrate();
        const st = api.state();
        roF.set(st.f1 + ' / ' + st.f2);
        roT.set(st.terms + ' of 8');
        roX.set(String(st.andFuses + st.orFuses));
        ctx.emit(st);
      }

      /* ---------- controls */
      const roF = ctx.readout('$F_1$ / $F_2$', { color: 'var(--good)' });
      const roT = ctx.readout('Product terms used');
      const roX = ctx.readout('Connections made');
      const modeSeg = ctx.segmented({ label: 'Device', options: [['pla', 'PLA'], ['pal', 'PAL']], value: mode, onChange: (v) => { switchMode(v); update(); } });
      const pSel = ctx.select({ label: 'Load an example', options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]).concat([['custom', '(your own)']]), value: PRESETS[params.preset] ? params.preset : 'fa', onChange: (v) => { if (PRESETS[v]) loadPreset(v); update(); } });
      ctx.button('Clear all connections', () => { clearAll(); pSel.input.value = 'custom'; update(); });

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = L2.hit(hits, p);
        if (!hh) return;
        if (hh.kind === 'in') inp[hh.name] ^= 1;
        else if (hh.kind === 'and') {
          AND[hh.r][hh.k] = !AND[hh.r][hh.k];
          pSel.input.value = 'custom';
        } else if (hh.kind === 'or') {
          OR[hh.r][hh.o] = !OR[hh.r][hh.o];
          pSel.input.value = 'custom';
        }
        update();
      });
      L2.hover(c, () => hits);
      c.onResize && c.onResize(() => update());
      ctx.onSettings(() => update());

      const api = {
        state: () => {
          const cn = counts();
          return {
            mode, A: inp.A, B: inp.B, C: inp.C, f1: out(0), f2: out(1), f1Table: table(0), f2Table: table(1),
            terms: cn.terms, andFuses: cn.and, orFuses: cn.or, expr1: exprTex(0), expr2: exprTex(1),
          };
        },
        set: (p) => {
          if (p.mode && p.mode !== mode) {
            if (!p.preset && !p.clear) switchMode(p.mode);
            else mode = p.mode === 'pal' ? 'pal' : 'pla';
            modeSeg.set(mode);
          }
          if (p.clear) {
            clearAll();
            pSel.input.value = 'custom';
          }
          if (p.preset && PRESETS[p.preset]) {
            loadPreset(p.preset);
            pSel.input.value = p.preset;
          }
          IN.forEach((n) => {
            if (p[n] != null) inp[n] = p[n] ? 1 : 0;
          });
          (p.and || []).forEach(([r, k, v]) => {
            AND[r][k] = v == null ? !AND[r][k] : !!v;
            pSel.input.value = 'custom';
          });
          (p.or || []).forEach(([r, o, v]) => {
            OR[r][o] = v == null ? !OR[r][o] : !!v;
            pSel.input.value = 'custom';
          });
          update();
        },
        destroy: () => {},
      };
      loadPreset(PRESETS[params.preset] ? params.preset : 'fa');
      update();
      return api;
    },
  });
})();
