/* Sim: rom-lookup (interactive) — a ROM drawn as what it is inside: a decoder (a fixed AND array that
 * makes every minterm of the address) followed by a programmable OR array. A dot where a word line
 * crosses a bit line stores a 1. Presets fill the ROM with lookup tables: squares, Gray code, a
 * hexadecimal seven-segment decoder, binary to BCD, a full adder, a 2-bit multiplier and a sine table.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const DL = EL.dlogic;
  const L2 = EL.logic2Kit;
  const M = EL.memKit;
  const { h } = EL.util;

  const SEG_HEX = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg', 'abcefg', 'cdefg', 'adef', 'bcdeg', 'adefg', 'aefg'];
  const segWord = (s) => 'abcdefg'.split('').reduce((acc, ch, i) => acc | (s.indexOf(ch) >= 0 ? 1 << (6 - i) : 0), 0);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const PRESETS = {
    squares: {
      label: 'Squares: x → x²', n: 3, m: 6, fill: (x) => x * x,
      what: 'The address is a number x from 0 to 7; the word stored at address x is x². A 3-bit input needs a 6-bit output because 7² = 49 needs 6 bits.',
      inNames: 'x = A₂A₁A₀',
    },
    gray: {
      label: 'Binary → Gray code', n: 4, m: 4, fill: (x) => x ^ (x >> 1),
      what: 'Each address holds its own Gray code: G = x ⊕ (x >> 1). Neighboring addresses hold words that differ in exactly one bit.',
      inNames: 'x = A₃A₂A₁A₀',
    },
    seg7: {
      label: 'Hex digit → seven segments', n: 4, m: 7, fill: (x) => segWord(SEG_HEX[x]), names: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
      what: 'A hexadecimal seven-segment decoder: address x (0 to F) holds the seven segment bits a–g that draw the digit. Change a dot and the digit on the display changes.',
      inNames: 'digit = A₃A₂A₁A₀',
    },
    bcd: {
      label: 'Binary → BCD (two digits)', n: 4, m: 5, fill: (x) => ((x >= 10 ? 1 : 0) << 4) | x % 10, names: ['T', 'U_{3}', 'U_{2}', 'U_{1}', 'U_{0}'],
      what: 'Binary 0–15 converted to two BCD digits: the tens digit T (0 or 1) and the units digit U₃U₂U₁U₀. For example address 13 holds 1 0011.',
      inNames: 'x = A₃A₂A₁A₀',
    },
    adder: {
      label: 'Full adder (A, B, Cin → Cout, S)', n: 3, m: 2, fill: (x) => { const s = (x >> 2 & 1) + (x >> 1 & 1) + (x & 1); return s; }, names: ['C_{out}', 'S'],
      what: 'The ROM is the truth table: address A₂A₁A₀ = A B Cᵢₙ, word = Cₒᵤₜ S (the 2-bit sum A + B + Cᵢₙ). Compare with the PLA version of the same function.',
      inNames: 'A₂ = A, A₁ = B, A₀ = Cᵢₙ',
    },
    mult: {
      label: '2-bit × 2-bit multiplier', n: 4, m: 4, fill: (x) => (x >> 2) * (x & 3),
      what: 'The address is two 2-bit numbers side by side: a = A₃A₂ and b = A₁A₀. The word is the 4-bit product a × b.',
      inNames: 'a = A₃A₂, b = A₁A₀',
    },
    sine: {
      label: 'Sine table (16 × 8)', n: 4, m: 8, fill: (x) => Math.round(127.5 + 127.5 * Math.sin((2 * Math.PI * x) / 16)),
      what: 'One period of a sine wave in 16 steps, stored as unsigned 8-bit samples (127.5 + 127.5 sin θ, rounded: 128 at the start, 255 at the peak, 0 at the trough). Stepping through the addresses and feeding the words to a DAC makes a sine wave — a direct digital synthesizer does exactly this.',
      inNames: 'phase step = A₃A₂A₁A₀',
    },
    blank: { label: 'Blank 16 × 8 (program it yourself)', n: 4, m: 8, fill: () => 0, what: 'An unprogrammed ROM: every word is 0. Click crosspoints to store 1s.', inNames: 'A₃A₂A₁A₀' },
  };

  EL.sim('rom-lookup', {
    title: 'A ROM as a lookup table',
    kind: 'interactive',
    category: 'digital',
    subcategory: 'memory',
    description: 'A ROM drawn as a decoder plus a programmable OR array. Load a lookup table (squares, Gray code, a seven-segment decoder, a sine table…), set the address and read the word — or click the dots to program your own function.',
    howto:
      '* The **decoder** on the left raises exactly one **word line**: the one whose number is on the address inputs. It makes every minterm of the address, so it is a fixed AND array.\n' +
      '* Each output column is a **bit line** feeding an OR gate. A **dot** where a word line crosses a bit line is a programmed connection — a stored 1. No dot, a 0.\n' +
      '* Click the address bits (or a row of the table, or a word-line label) to choose an address. Click a crosspoint to add or remove a dot — that changes the stored word, and so the function.\n' +
      '* Any function of $n$ inputs with $m$ outputs fits in a $2^n \\times m$ ROM: the ROM simply **stores the truth table**.',
    defaults: { preset: 'seg7', address: 5 },
    create(root, params, ctx) {
      DL.css();
      L2.css();
      let key = PRESETS[params.preset] ? params.preset : 'seg7';
      let n = PRESETS[key].n;
      let m = PRESETS[key].m;
      let mem = [];
      let addr = 0;
      let hits = [];
      let custom = false;
      const say = K.narrator(ctx);

      function load(k) {
        key = k;
        const p = PRESETS[k];
        n = p.n;
        m = p.m;
        mem = range(1 << n).map((x) => p.fill(x) & ((1 << m) - 1));
        addr = Math.min(addr, (1 << n) - 1);
        custom = false;
      }
      load(key);
      addr = Math.max(0, Math.min((1 << n) - 1, Number(params.address) || 0));

      const names = () => PRESETS[key].names || range(m).map((j) => 'D_{' + (m - 1 - j) + '}');
      const word = () => mem[addr];
      const ones = () => mem.reduce((a, w) => a + DL.popcount(w), 0);

      /* ---------------------------------------------------------------- layout */
      const row = h('div.dl-row');
      const cvWrap = h('div.dl-cv');
      const side = h('div.dl-side.l2-panel');
      row.append(cvWrap, side);
      root.appendChild(row);
      const DW = 470;
      const rowH = () => (n === 4 ? 22 : 32);
      const Y0 = 58;
      const DHf = () => Y0 + (1 << n) * rowH() + 118;
      const heightFn = (w) => Math.round(DHf() * Math.min(1.25, Math.max(0.62, w / DW)));
      const c = DL.canvas(ctx, cvWrap, heightFn);
      const g = c.g;
      const whatBox = h('p.dl-small', { style: 'margin:0;color:var(--ink-2)' });
      const ttHost = h('div', { style: 'max-height:430px;overflow:auto' });
      side.appendChild(h('div.dl-card', h('h4', 'What is stored'), whatBox));
      side.appendChild(h('div.dl-card', h('h4', 'Contents (the truth table)'), ttHost));

      const X0 = 168;
      const cw = 34;
      const colX = (j) => X0 + (j + 0.5) * cw;
      const rowY = (r) => Y0 + (r + 0.5) * rowH();

      function draw() {
        const t = ctx.theme();
        c.clear();
        hits = [];
        const DH = DHf();
        const F = K.fit(c.W, c.H, DW, DH, { max: 1.25 });
        const s = F.s;
        const P = (x, y) => [F.X(x), F.Y(y)];
        const fs = (v) => Math.max(9.5, v * Math.min(1.1, s));
        const lw = (v) => v * Math.min(1.1, Math.max(0.8, s));
        const N = 1 << n;
        const yBot = Y0 + N * rowH();
        const xR = X0 + m * cw;
        const w = word();
        // panels
        const pb = (x1, y1, x2, y2) => {
          g.save();
          D.roundRect(g, F.X(x1), F.Y(y1), (x2 - x1) * s, (y2 - y1) * s, 8);
          g.fillStyle = K.rgba(t.accent, t.dark ? 0.06 : 0.035);
          g.fill();
          g.strokeStyle = K.rgba(t.accent, 0.3);
          g.setLineDash([4, 4]);
          g.stroke();
          g.restore();
        };
        pb(X0 - 6, Y0 - 30, xR + 8, yBot + 4);
        D.label(g, 'OR array (programmable)', F.X((X0 + xR) / 2), F.Y(Y0 - 40), { align: 'center', size: fs(11), bold: true, color: t.muted });
        // address pads and lines into the decoder
        const decX0 = 74, decX1 = 112;
        const decTop = Y0 - 24, decBot = yBot + 6;
        const midY = (decTop + decBot) / 2;
        const sp = Math.min(44, (decBot - decTop - 30) / n);
        for (let i = 0; i < n; i++) {
          const bit = n - 1 - i;
          const v = (addr >> bit) & 1;
          const y = midY + (i - (n - 1) / 2) * sp;
          D.wire(g, [P(50, y), P(decX0, y)], { color: K.lc(v), width: lw(v ? 2.6 : 1.8) });
          K.pad(g, F.X(40), F.Y(y), 'A_{' + bit + '}', v, { size: 22 * Math.min(1.05, s), fs: fs(12), labelSize: fs(12), ring: true });
          hits.push({ x: F.X(40) - 34, y: F.Y(y) - 16, w: 50, h: 32, kind: 'addr', bit });
        }
        // decoder box
        g.save();
        D.roundRect(g, F.X(decX0), F.Y(decTop), (decX1 - decX0) * s, (decBot - decTop) * s, 7 * s);
        g.fillStyle = t.panel;
        g.fill();
        g.strokeStyle = t.digital;
        g.lineWidth = 1.8;
        g.stroke();
        g.restore();
        g.save();
        g.translate(F.X((decX0 + decX1) / 2), F.Y(midY));
        g.rotate(-Math.PI / 2);
        D.label(g, n + '-to-' + N + ' decoder (fixed AND array)', 0, 0, { align: 'center', size: fs(10.5), bold: true, color: t.digital });
        g.restore();
        // word lines
        for (let r = 0; r < N; r++) {
          const y = rowY(r);
          const on = r === addr;
          if (on) {
            g.save();
            g.shadowColor = t.high;
            g.shadowBlur = 10;
            D.wire(g, [P(decX1, y), P(xR + 4, y)], { color: t.high, width: lw(3) });
            g.restore();
          } else D.wire(g, [P(decX1, y), P(xR + 4, y)], { color: K.rgba(t.low, 0.85), width: lw(1.4) });
          D.label(g, M.bin(r, n), F.X(decX1 + 26), F.Y(y - (n === 4 ? 6 : 8)), { align: 'center', size: Math.max(8.5, 9.5 * Math.min(1.1, s)), mono: true, bold: on, color: on ? t.high : t.muted });
          hits.push({ x: F.X(decX1 + 4), y: F.Y(y - rowH() / 2), w: (X0 - decX1 - 10) * s, h: rowH() * s, kind: 'row', r });
        }
        // bit lines and OR gates
        const outBit = (j) => (w >> (m - 1 - j)) & 1;
        for (let j = 0; j < m; j++) {
          const x = colX(j);
          const v = outBit(j);
          D.wire(g, [P(x, Y0 - 8), P(x, yBot + 10)], { color: v ? t.high : K.rgba(t.muted, 0.6), width: lw(v ? 2.6 : 1.4) });
          K.lbl(g, names()[j], F.X(x), F.Y(Y0 - 18), { align: 'center', size: fs(11), bold: true, color: t.ink });
          // OR gate pointing down
          const top = yBot + 10;
          const gw = 24 * s, gh = 24 * s;
          const cx = F.X(x), ty = F.Y(top);
          g.save();
          g.beginPath();
          g.moveTo(cx - gw / 2, ty);
          g.quadraticCurveTo(cx, ty + gh * 0.3, cx + gw / 2, ty);
          g.quadraticCurveTo(cx + gw / 2, ty + gh * 0.62, cx, ty + gh);
          g.quadraticCurveTo(cx - gw / 2, ty + gh * 0.62, cx - gw / 2, ty);
          g.closePath();
          g.fillStyle = v ? K.rgba(t.high, t.dark ? 0.25 : 0.15) : t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.3;
          g.stroke();
          g.restore();
          D.wire(g, [[cx, ty + gh], P(x, top + 40)], { color: K.lc(v), width: lw(v ? 2.4 : 1.6) });
          K.pad(g, cx, F.Y(top + 52), '', v, { size: 22 * Math.min(1.05, s), fs: fs(12) });
        }
        // crosspoints
        for (let r = 0; r < N; r++) {
          for (let j = 0; j < m; j++) {
            const [x, y] = P(colX(j), rowY(r));
            const bit = (mem[r] >> (m - 1 - j)) & 1;
            if (bit) {
              const live = r === addr;
              g.save();
              if (live) {
                g.shadowColor = t.high;
                g.shadowBlur = 10;
              }
              D.dot(g, x, y, 5.2 * Math.min(1.1, s), live ? t.high : t.accent);
              g.restore();
            } else {
              g.save();
              g.strokeStyle = K.rgba(t.muted, 0.45);
              g.lineWidth = 1;
              g.beginPath();
              g.arc(x, y, 3.2 * Math.min(1, s), 0, Math.PI * 2);
              g.stroke();
              g.restore();
            }
            hits.push({ x: x - (cw / 2) * s, y: y - (rowH() / 2) * s, w: cw * s, h: rowH() * s, kind: 'dot', r, j });
          }
        }
        // the output word
        const yW = yBot + 94;
        const wTxt = 'word ' + M.bin(w, m) + ' = ' + M.hex(w, Math.ceil(m / 4)) + 'h = ' + w;
        D.label(g, wTxt, F.X((X0 + xR) / 2), F.Y(yW), { align: 'center', size: fs(12), bold: true, mono: true, color: t.digital });
        // seven-segment display for the seg7 preset (outputs a–g)
        if (key === 'seg7') {
          const lit = {};
          'abcdefg'.split('').forEach((ch, i) => (lit[ch] = (w >> (6 - i)) & 1));
          const hh = 62 * s;
          K.seg7(g, F.X(30), F.Y(yBot + 22), hh, lit, { labels: false });
        } else if (key === 'sine') {
          // tiny plot of the stored samples with the current one marked
          const x0 = F.X(14), y0 = F.Y(yBot + 24), pw = 120 * s, ph = 62 * s;
          K.panel(g, x0, y0, pw, ph, { r: 6 });
          g.save();
          g.strokeStyle = t.digital;
          g.lineWidth = 1.6;
          g.beginPath();
          mem.forEach((v, i) => {
            const xx = x0 + 6 + (i / 15) * (pw - 12);
            const yy = y0 + ph - 6 - (v / 255) * (ph - 12);
            if (i) g.lineTo(xx, yy);
            else g.moveTo(xx, yy);
          });
          g.stroke();
          g.restore();
          const xx = x0 + 6 + (addr / 15) * (pw - 12);
          const yy = y0 + ph - 6 - (w / 255) * (ph - 12);
          D.dot(g, xx, yy, 4, t.high);
        }
        D.label(g, PRESETS[key].inNames + (custom ? ' (edited)' : ''), F.X(14), F.Y(Y0 - 40), { size: fs(10.5), bold: true, color: t.muted });
      }

      function panel() {
        whatBox.innerHTML = EL.inline(PRESETS[key].what + (custom ? ' **You have changed the contents** — the ROM now holds your own function.' : ''));
        const N = 1 << n;
        const tb = h('table.dl-tt.tight.l2-tt');
        tb.appendChild(h('tr', h('th', 'addr'), h('th', 'x'), h('th.y', 'word'), h('th', 'hex')));
        for (let r = 0; r < N; r++) {
          const tr = h('tr.row' + (r === addr ? '.on' : ''), { tabindex: '0' }, h('td', M.bin(r, n)), h('td', String(r)), h('td.y', M.bin(mem[r], m)), h('td', M.hex(mem[r], Math.ceil(m / 4))));
          const pick = () => {
            addr = r;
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
      }

      function narrate() {
        const w = word();
        let md = 'Address ' + M.bin(addr, n) + ' (= ' + addr + ') raises word line ' + addr + '. ';
        const dots = [];
        for (let j = 0; j < m; j++) if ((w >> (m - 1 - j)) & 1) dots.push(names()[j].replace(/_\{(\w+)\}/, '$1'));
        md += dots.length ? 'It has dots on ' + dots.join(', ') + ', so those OR gates output 1: ' : 'It has no dots, so every output is 0: ';
        md += 'the word is **' + M.bin(w, m) + '**';
        if (key === 'seg7' && !custom) md += ' — the segments of the digit **' + M.hex(addr) + '**.';
        else if (key === 'squares' && !custom) md += ' = ' + w + ' = ' + addr + '².';
        else if (key === 'mult' && !custom) md += ' = ' + (addr >> 2) + ' × ' + (addr & 3) + ' = ' + w + '.';
        else if (key === 'bcd' && !custom) md += ' — BCD for ' + addr + '.';
        else md += ' (' + w + ').';
        say(md);
      }

      function update() {
        draw();
        panel();
        narrate();
        const st = api.state();
        roA.set(st.addressBin + ' = ' + st.address);
        roW.set(st.wordBin + ' = ' + st.word);
        roN.set(String(st.ones) + ' of ' + ((1 << n) * m));
        ctx.emit(st);
      }

      /* ---------------------------------------------------------------- controls */
      const roA = ctx.readout('Address');
      const roW = ctx.readout('Output word', { color: 'var(--good)' });
      const roN = ctx.readout('Dots (stored 1s)');
      const pSel = ctx.select({
        label: 'Load a table',
        options: Object.keys(PRESETS).map((k) => [k, PRESETS[k].label]),
        value: key,
        onChange: (v) => {
          if (PRESETS[v]) {
            load(v);
            c.refit();
          }
          update();
        },
      });
      ctx.button('Address − 1', () => { addr = (addr + (1 << n) - 1) % (1 << n); update(); });
      ctx.button('Address + 1', () => { addr = (addr + 1) % (1 << n); update(); });
      ctx.button('Clear all dots', () => { mem = mem.map(() => 0); custom = true; update(); });

      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = L2.hit(hits, p);
        if (!hh) return;
        if (hh.kind === 'addr') addr ^= 1 << hh.bit;
        else if (hh.kind === 'row') addr = hh.r;
        else if (hh.kind === 'dot') {
          mem[hh.r] ^= 1 << (m - 1 - hh.j);
          custom = true;
        }
        update();
      });
      L2.hover(c, () => hits);
      c.onResize && c.onResize(() => update());
      ctx.onSettings(() => update());

      const api = {
        state: () => {
          const w = word();
          return {
            preset: key, n, m, words: 1 << n, address: addr, addressBin: M.bin(addr, n), word: w, wordBin: M.bin(w, m), wordHex: M.hex(w, Math.ceil(m / 4)),
            outputs: M.bin(w, m).split('').map(Number), contents: mem.slice(), ones: ones(), custom,
          };
        },
        set: (p) => {
          if (p.preset && PRESETS[p.preset]) {
            load(p.preset);
            pSel.input.value = p.preset;
            c.refit();
          }
          if (p.contents) {
            mem = mem.map((_, i) => (p.contents[i] || 0) & ((1 << m) - 1));
            custom = true;
          }
          (p.words || []).forEach(([r, v]) => {
            mem[r] = v & ((1 << m) - 1);
            custom = true;
          });
          (p.bits || []).forEach(([r, b, v]) => {
            const mask = 1 << b;
            mem[r] = v == null ? mem[r] ^ mask : v ? mem[r] | mask : mem[r] & ~mask;
            custom = true;
          });
          if (p.address != null) addr = Math.max(0, Math.min((1 << n) - 1, p.address | 0));
          update();
        },
        destroy: () => {},
      };
      update();
      return api;
    },
  });
})();
