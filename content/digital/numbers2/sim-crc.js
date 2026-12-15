/* Digital → numbers: crc-lfsr — a cyclic redundancy check computed two ways at once: modulo-2 long division
 * on paper and the shift register (LFSR) that does the same division one bit per clock.
 * Register stages hold the r-bit window of the long division; the bit leaving the top stage decides whether
 * the generator is XORed in (feedback into the stages where the generator has a 1). */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const N = EL.num2Kit;
  const { h } = EL.util;
  const esc = EL.util.esc;
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const pow = (e) => (e === 0 ? '1' : e === 1 ? 'x' : 'x' + SUP[e]);

  EL.sim('crc-lfsr', {
    title: 'CRC: long division and its shift-register circuit',
    kind: 'animation',
    category: 'digital',
    subcategory: 'numbers',
    description: 'A cyclic redundancy check computed by modulo-2 long division and, side by side, by the linear-feedback shift register that does the same division one bit per clock. Then play the receiver: divide the received word and see a remainder of zero, or flip bits and watch the error show up.',
    howto:
      '* **Sender:** the message gets r zeros appended (r = degree of the generator) and is divided by the generator, modulo 2. Each clock feeds one bit into the register; when the bit leaving the top stage is 1, the generator is XORed in. After the last clock the register holds the **remainder**, the CRC, which replaces the zeros.\n' +
      '* **Receiver:** the whole code word is divided. A remainder of **000…** means no error was detected. **Click bits** of the received word to flip them and divide again.\n' +
      '* **Click message bits** (sender) to change the message, or press **Random message**. Step with **Step ▶** or run with ▶.\n' +
      '* Compare the shaded **window** in the long division with the register: they are always the same bits.',
    defaults: { gen: '1011', message: '11010011', mode: 'sender', autorun: false },
    create(root, params, ctx) {
      N.css();
      const gens = N.CRC_GENS.map((x) => x.id);
      let gen = gens.includes(String(params.gen)) ? String(params.gen) : '1011';
      const cleanMsg = (s) => {
        const b = String(s == null ? '' : s).replace(/[^01]/g, '');
        return b.length >= 4 && b.length <= 8 ? b : null;
      };
      let msg = cleanMsg(params.message) || '11010011';
      let mode = params.mode === 'receiver' ? 'receiver' : 'sender';
      let flips = new Set();
      let step = 0;
      let C = null; // N.crc result for the current dividend
      let crc = null; // the true CRC of the message
      let tc = 0;
      let anim = null;
      let hover = null;
      const PERIOD = 0.9;
      const say = K.narrator(ctx);

      const wrap = h('div.n2-wrap');
      const cvWrap = h('div');
      const logBox = h('div.n2-card.n2-scroll.n2-tall');
      wrap.append(cvWrap, logBox);
      root.appendChild(wrap);

      const r = () => gen.length - 1;
      function build() {
        crc = N.crc(msg, gen);
        if (mode === 'sender') C = crc;
        else {
          const cw = crc.codeword.split('');
          flips.forEach((p) => p < cw.length && (cw[p] = cw[p] === '1' ? '0' : '1'));
          C = N.crc(cw.join(''), gen, { append: false });
        }
        step = Math.min(step, C.dividend.length);
      }
      build();
      const total = () => C.dividend.length;
      /** Working word after `j` clocks: the dividend with every XOR at position ≤ j − r − 1 applied. */
      function working(j) {
        const w = C.dividend.split('').map(Number);
        const g = gen.split('').map(Number);
        for (let i = 0; i + r() < w.length && i <= j - r() - 1; i++) if (w[i]) for (let k = 0; k <= r(); k++) w[i + k] ^= g[k];
        return w;
      }

      /* ---------------- geometry */
      const DW = 800;
      const DH = 430;
      const heightFor = (w) => DH * Math.min(1.15, (w - 6) / DW) + 4;
      const c = ctx.canvas({ parent: cvWrap, height: (w) => heightFor(Math.max(200, w || 600)) });
      const g = c.g;
      const scale = () => Math.min(1.15, (c.W - 6) / DW);
      const origin = () => (c.W - DW * scale()) / 2;
      const CW = 36;
      const X0 = 150;
      const Y = { div: 40, work: 150, gen: 200, ff: 322, bus: 274 };
      const xOf = (i) => X0 + i * CW;

      function draw() {
        const t = ctx.theme();
        c.clear();
        const s = scale();
        g.save();
        g.translate(origin(), 2);
        g.scale(s, s);
        const L = total();
        const rr = r();
        const lbl = (txt, x, y, o = {}) => D.label(g, txt, x, y, Object.assign({ size: 12.5, color: t.muted, bold: true }, o));
        const genTxt = N.polyText(gen);
        lbl('Generator G = ' + gen + '  (' + genTxt + '),  r = ' + rr, DW - 16, 14, { align: 'right', size: 12.5, color: t.ink });

        // dividend
        lbl(mode === 'sender' ? 'Dividend' : 'Received', 24, Y.div + 9, { color: t.ink, size: 13 });
        lbl(mode === 'sender' ? 'click message bits' : 'click to flip bits', 24, Y.div + 27, { bold: false, size: 11.5 });
        const mLen = msg.length;
        const dv = C.dividend;
        N.cells(g, xOf(0), Y.div, dv, {
          cw: CW,
          ch: 34,
          colors: dv.split('').map((b, i) => (mode === 'receiver' && flips.has(i) ? t.bad : i >= mLen ? t.analog : t.digital)),
          hi: hover ? [hover.i] : [],
        });
        // brackets
        const br = (x1, x2, txt, col) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(x1 + 3, Y.div + 42);
          g.lineTo(x1 + 3, Y.div + 48);
          g.lineTo(x2 - 3, Y.div + 48);
          g.lineTo(x2 - 3, Y.div + 42);
          g.stroke();
          g.restore();
          D.label(g, txt, (x1 + x2) / 2, Y.div + 60, { align: 'center', size: 11.5, color: col, bold: true });
        };
        br(xOf(0), xOf(mLen), 'message (' + mLen + ' bits)', t.digital);
        br(xOf(mLen), xOf(L), mode === 'sender' ? rr + ' zeros' : 'CRC', t.analog);

        // working word with the register window
        const w = working(step);
        lbl('Long division', 24, Y.work + 9, { color: t.ink, size: 13 });
        lbl('after ' + step + ' clock' + (step === 1 ? '' : 's'), 24, Y.work + 27, { bold: false, size: 11.5 });
        const lo = step - rr;
        let wtxt = '';
        const wdim = [];
        for (let i = 0; i < L; i++) {
          const fed = i < step;
          wtxt += fed ? String(w[i]) : dv[i];
          if (!(i >= lo && i < step)) wdim.push(i);
        }
        N.cells(g, xOf(0), Y.work, wtxt, { cw: CW, ch: 34, color: t.accent, dim: wdim });
        if (step > 0) {
          const a = Math.max(0, lo);
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 2.2;
          D.roundRect(g, xOf(a) - 6, Y.work - 7, (step - a) * CW + 12, 48, 9);
          g.stroke();
          g.restore();
          D.label(g, 'window = register', xOf(a) + ((step - a) * CW) / 2, Y.work - 15, { align: 'center', size: 11, bold: true, color: t.accent });
        }
        // the XOR that the last clock made
        const fb = step > 0 ? C.feedback[step - 1] : 0;
        const at = step - 1 - rr;
        if (step > 0 && fb && at >= 0) {
          D.label(g, '⊕ G', xOf(at) - 10, Y.gen + 13, { align: 'right', size: 12.5, bold: true, color: t.warn });
          for (let k = 0; k <= rr; k++) {
            const x = xOf(at + k);
            D.roundRect(g, x + 4, Y.gen, CW - 8, 26, 5);
            g.fillStyle = K.rgba(t.warn, t.dark ? 0.24 : 0.12);
            g.fill();
            g.strokeStyle = t.warn;
            g.lineWidth = 1;
            g.stroke();
            D.label(g, gen[k], x + CW / 2, Y.gen + 13.5, { align: 'center', size: 13, mono: true, bold: true, color: t.warn });
          }
          D.label(g, 'the top bit was 1, so G was subtracted (XOR) here', xOf(at + rr + 1) + 8, Y.gen + 13, { size: 11.5, color: t.muted });
        } else if (step > 0 && step > rr) D.label(g, 'the top bit was 0: nothing to subtract, just shift', xOf(Math.max(0, at)), Y.gen + 13, { size: 11.5, color: t.muted });

        // the LFSR
        lbl('Shift register', 24, Y.ff + 12, { color: t.ink, size: 13 });
        lbl('one bit per clock', 24, Y.ff + 30, { bold: false, size: 11.5 });
        const reg = step > 0 ? C.regs[step - 1] : '0'.repeat(rr);
        const FW = 48;
        const PX = rr <= 3 ? 120 : rr === 4 ? 100 : 86;
        const fx0 = 250;
        const fxOf = (sI) => fx0 + sI * PX;
        const yMid = Y.ff + 22;
        const fbCol = fb ? t.high : t.low;
        // feedback: out of the top stage (left), up, along the bus, down into the XORs
        const outX = fxOf(0) - 46;
        K.wire(g, [[fxOf(0), yMid], [outX, yMid]], fb, { width: 2.4 });
        K.wire(g, [[outX, yMid], [outX, Y.bus], [fxOf(rr - 1) + FW + 46, Y.bus]], fb, { width: 2.4 });
        D.dot(g, outX, yMid, 3.5, fbCol);
        D.label(g, 'out ' + (step > 0 ? fb : '–'), outX - 8, yMid, { align: 'right', size: 12, bold: true, mono: true, color: step > 0 && fb ? t.accent : t.muted });
        for (let sI = 0; sI < rr; sI++) {
          const x = fxOf(sI);
          const bit = Number(reg[sI]);
          const nextX = sI < rr - 1 ? fxOf(sI + 1) : x + FW + 46 + 40;
          const tap = gen[sI + 1] === '1';
          const xx = x + FW + (nextX - x - FW) / 2; // XOR position between this stage and the next one
          if (sI === rr - 1) {
            // input
            const inBit = step < L ? Number(C.dividend[step]) : null;
            K.wire(g, [[nextX, yMid], [x + FW, yMid]], inBit || 0, { width: 2.4 });
            D.label(g, 'in ' + (inBit == null ? '–' : inBit), nextX + 8, yMid, { size: 12, bold: true, mono: true, color: t.ink });
          } else K.wire(g, [[nextX, yMid], [x + FW, yMid]], Number(reg[sI + 1]), { width: 2.4 });
          if (tap) {
            const xc = sI === rr - 1 ? x + FW + 24 : xx;
            K.wire(g, [[xc, Y.bus], [xc, yMid - 11]], fb, { width: 2.2 });
            D.dot(g, xc, Y.bus, 3.5, fbCol);
            g.save();
            g.beginPath();
            g.arc(xc, yMid, 11, 0, Math.PI * 2);
            g.fillStyle = t.bg;
            g.fill();
            g.strokeStyle = t.ink;
            g.lineWidth = 1.6;
            g.stroke();
            g.beginPath();
            g.moveTo(xc - 7, yMid);
            g.lineTo(xc + 7, yMid);
            g.moveTo(xc, yMid - 7);
            g.lineTo(xc, yMid + 7);
            g.stroke();
            g.restore();
          }
          K.panel(g, x, Y.ff, FW, 44, { r: 8, fill: bit ? K.rgba(t.accent, t.dark ? 0.3 : 0.15) : t.panel, stroke: t.accent, lw: 1.8 });
          D.label(g, String(bit), x + FW / 2, yMid + 1, { align: 'center', size: 18, mono: true, bold: true, color: bit ? t.accent : t.muted });
          D.label(g, pow(rr - 1 - sI), x + FW / 2, Y.ff + 58, { align: 'center', size: 12, color: t.muted, bold: true });
        }
        D.label(g, 'XOR where G has a 1 (' + genTxt + ')', fxOf(0), Y.bus - 14, { size: 11.5, color: t.muted });

        // result
        const done = step >= L;
        const yRes = DH - 26;
        if (done) {
          const rem = C.remainder;
          if (mode === 'sender') D.label(g, 'Remainder (CRC) = ' + rem + '   →   send ' + msg + ' ' + rem, 24, yRes, { size: 14, bold: true, mono: true, color: t.good });
          else {
            const ok = !/1/.test(rem);
            D.label(g, 'Remainder = ' + rem + (ok ? (flips.size ? '   →   no error detected (but ' + flips.size + ' bits were flipped!)' : '   →   no error detected') : '   →   error detected'), 24, yRes, { size: 14, bold: true, mono: true, color: ok ? (flips.size ? t.warn : t.good) : t.bad });
          }
        } else D.label(g, 'clock ' + step + ' of ' + L, 24, yRes, { size: 12.5, color: t.muted });
        g.restore();
        narrate();
        renderLog();
      }

      function narrate() {
        const L = total();
        let md;
        if (step === 0) md = mode === 'sender' ? 'The message `' + msg + '` gets ' + r() + ' zeros appended: the dividend is `' + C.dividend + '`. The register starts at 0. Each clock shifts one dividend bit in from the right.' : 'The receiver divides the whole received word `' + C.dividend + '` by G. If nothing went wrong the remainder will be 0.';
        else if (step < L) {
          const fb = C.feedback[step - 1];
          md = '**Clock ' + step + '.** Bit ' + C.dividend[step - 1] + ' enters; the bit leaving the top stage is **' + fb + '**' + (fb ? ', so the generator is XORed in (that is one subtraction step of the long division).' : ', so the register just shifts.') + ' Register = `' + C.regs[step - 1] + '`.';
        } else if (mode === 'sender') md = '**Done.** The remainder `' + C.remainder + '` is the CRC. The sender transmits `' + msg + ' ' + C.remainder + '`: that word divides by G with no remainder.';
        else {
          const ok = !/1/.test(C.remainder);
          md = ok ? (flips.size ? '**Remainder 0 even though bits were flipped**: the error pattern is itself a multiple of G, so this CRC cannot see it. Errors like this are rare for good generators.' : '**Remainder 0:** the word divides exactly by G, so no error is detected.') : '**Remainder `' + C.remainder + '`, not 0:** the receiver knows the word was damaged and asks for it again.';
        }
        say(md);
      }

      function renderLog() {
        let html = '<h4>Clock log</h4><table class="n2-log"><thead><tr><th>clock</th><th>bit in</th><th>top bit out</th><th>XOR G?</th><th>register</th></tr></thead><tbody>';
        html += '<tr' + (step === 0 ? ' class="cur"' : '') + '><td>0</td><td>–</td><td>–</td><td>–</td><td>' + '0'.repeat(r()) + '</td></tr>';
        for (let j = 0; j < step; j++) html += '<tr' + (j === step - 1 ? ' class="cur"' : '') + '><td>' + (j + 1) + '</td><td>' + esc(C.dividend[j]) + '</td><td>' + C.feedback[j] + '</td><td class="op">' + (C.feedback[j] ? 'yes' : 'no') + '</td><td>' + esc(C.regs[j]) + '</td></tr>';
        html += '</tbody></table>';
        if (logBox._html !== html) {
          logBox._html = html;
          logBox.innerHTML = html;
          N.scrollCur(logBox);
        }
      }

      function go(j) {
        step = Math.max(0, Math.min(total(), j));
        loop.redraw();
        ctx.emit(api.state());
      }

      /* ---------------- interaction */
      function hitTest(e) {
        const pt = c.pos(e);
        const sc = scale();
        const x = (pt.x - origin()) / sc;
        const y = (pt.y - 2) / sc;
        if (y < Y.div - 4 || y > Y.div + 38) return null;
        const i = Math.floor((x - X0) / CW);
        if (i < 0 || i >= total()) return null;
        if (mode === 'sender' && i >= msg.length) return null;
        return { i };
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const hit = hitTest(e);
        if (!hit) return;
        e.preventDefault();
        loop.pause();
        if (mode === 'sender') {
          const m = msg.split('');
          m[hit.i] = m[hit.i] === '1' ? '0' : '1';
          msg = m.join('');
          step = 0;
        } else {
          flips.has(hit.i) ? flips.delete(hit.i) : flips.add(hit.i);
          step = 0;
        }
        build();
        go(0);
      });
      c.cv.addEventListener('pointermove', (e) => {
        const hit = hitTest(e);
        c.cv.style.cursor = hit ? 'pointer' : '';
        const k = hit ? hit.i : null;
        if (k !== (hover ? hover.i : null)) {
          hover = hit;
          loop.redraw();
        }
      });
      c.cv.addEventListener('pointerleave', () => {
        hover = null;
        loop.redraw();
      });

      const loop = ctx.loop(
        (dt) => {
          if (dt > 0) {
            tc += dt;
            if (tc >= PERIOD - 1e-6) {
              tc = 0;
              if (step < total()) go(step + 1);
            }
          }
          draw();
          if (loop.running && step >= total()) loop.pause();
        },
        { autoplay: params.autorun === true },
      );
      ctx.playbar(loop, { stepDt: PERIOD, restartPauses: true, reset: () => { tc = 0; go(0); } });
      void anim;

      /* ---------------- controls */
      const gs = ctx.group('Setup');
      const segMode = ctx.segmented({ label: 'Side', options: [['sender', 'Sender'], ['receiver', 'Receiver']], value: mode, group: gs, onChange: (v) => setMode(v) });
      const selG = ctx.select({ label: 'Generator', options: N.CRC_GENS.map((x) => [x.id, x.name + '  (' + x.id + ')']), value: gen, group: gs, onChange: (v) => setGen(v) });
      const segLen = ctx.segmented({ label: 'Message bits', options: [[4, '4'], [6, '6'], [8, '8']], value: [4, 6, 8].includes(msg.length) ? msg.length : 8, group: gs, onChange: (v) => setLen(Number(v)) });
      const gc = ctx.group('Clock');
      ctx.button('◀ Back', () => { loop.pause(); go(step - 1); }, '', null, gc);
      ctx.button('Step ▶', () => { loop.pause(); tc = 0; go(step + 1); }, 'primary', null, gc);
      ctx.button('Finish', () => { loop.pause(); go(total()); }, '', null, gc);
      ctx.button('Random message', () => {
        let m = '';
        for (let i = 0; i < msg.length; i++) m += Math.random() < 0.5 ? '1' : '0';
        if (!/1/.test(m)) m = '1' + m.slice(1);
        msg = m;
        flips.clear();
        loop.pause();
        step = 0;
        build();
        go(0);
      }, '', null, gc);

      function setMode(v) {
        mode = v === 'receiver' ? 'receiver' : 'sender';
        segMode.set(mode);
        flips.clear();
        loop.pause();
        step = 0;
        build();
        go(0);
      }
      function setGen(v) {
        gen = gens.includes(String(v)) ? String(v) : gen;
        selG.input.value = gen;
        flips.clear();
        loop.pause();
        step = 0;
        build();
        go(0);
      }
      function setLen(nl) {
        nl = [4, 6, 8].includes(nl) ? nl : 8;
        segLen.set(nl);
        msg = msg.length >= nl ? msg.slice(0, nl) : msg + '1'.repeat(nl - msg.length);
        if (!/1/.test(msg)) msg = '1' + msg.slice(1);
        flips.clear();
        loop.pause();
        step = 0;
        build();
        go(0);
      }

      const api = {
        state() {
          const done = step >= total();
          return {
            mode, gen, r: r(), message: msg, dividend: C.dividend, step, total: total(), done,
            register: step > 0 ? C.regs[step - 1] : '0'.repeat(r()), feedback: step > 0 ? C.feedback[step - 1] : null,
            remainder: done ? C.remainder : null, crc: crc.remainder, codeword: crc.codeword,
            received: mode === 'receiver' ? C.dividend : null, errors: Array.from(flips).sort((a, b) => a - b),
            ok: done && mode === 'receiver' ? !/1/.test(C.remainder) : null,
          };
        },
        set(p) {
          loop.pause();
          let re = false;
          if (p.mode != null) {
            mode = p.mode === 'receiver' ? 'receiver' : 'sender';
            segMode.set(mode);
            flips.clear();
            re = true;
          }
          if (p.gen != null && gens.includes(String(p.gen))) {
            gen = String(p.gen);
            selG.input.value = gen;
            flips.clear();
            re = true;
          }
          if (p.message != null && cleanMsg(p.message)) {
            msg = cleanMsg(p.message);
            if ([4, 6, 8].includes(msg.length)) segLen.set(msg.length);
            flips.clear();
            re = true;
          }
          if (p.flip != null) {
            flips = new Set((Array.isArray(p.flip) ? p.flip : [p.flip]).map(Number).filter((x) => x >= 0));
            re = true;
          }
          if (re) {
            step = 0;
            build();
          }
          let to = step;
          if (p.reset) to = 0;
          if (p.step != null) to = Number(p.step);
          if (p.finish) to = total();
          go(to);
          if (p.run === true) loop.play();
        },
        destroy() {},
      };
      loop.redraw();
      return api;
    },
  });
})();
