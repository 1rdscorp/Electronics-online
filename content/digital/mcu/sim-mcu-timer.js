/* Sim: mcu-timer-pwm (animation) — inside a microcontroller's 8-bit timer.
 * The system clock goes through a prescaler (÷N); every N clocks the counter TCNT goes up by one.
 * A comparator holds the output pin high while TCNT < OCR (set at 0, cleared at the compare match),
 * so the pin is a PWM signal with duty OCR/256 and frequency f_clk/(256·N). When TCNT rolls over from
 * 255 to 0 the overflow flag TOV is set; if the overflow interrupt is enabled the CPU finishes its
 * current instruction, saves its place, jumps to the interrupt routine (which counts overflows and
 * clears the flag) and returns. A new OCR value takes effect at the next 0, as in real timers whose
 * compare register is double-buffered in PWM mode.
 * Time runs in timer ticks (about 90 ticks per second at 1×); the readouts give the real times.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const MK = EL.mcuKit;

  const PRESCALERS = [1, 8, 64, 256, 1024];
  const CLOCKS = [1, 8, 16];
  const TICK_RATE = 90; // ticks per second of animation at 1×
  const STEP = 0.32; // seconds per CPU line (drawn slowed down too)
  const MAIN = ['while (1) {', '  read_sensor();', '  update_display();', '}'];
  const ISR = ['ISR(TIMER_OVF) {', '  overflows++;', '}  // return'];
  const fmt = (v, u) => EL.util.fmt(v, u, { notation: 'engineering', digits: 4 });

  EL.sim('mcu-timer-pwm', {
    title: 'Inside a microcontroller: timer, PWM and an interrupt',
    kind: 'animation',
    category: 'digital',
    subcategory: 'microcontrollers',
    description:
      'A prescaler divides the clock, an 8-bit counter counts the slow ticks, a compare register turns the count into a PWM signal on a pin, and every overflow raises an interrupt that sends the CPU to a short handler and back.',
    howto:
      '* **Prescaler** sets how many clock cycles make one timer tick. **OCR** sets where in the 0–255 count the pin goes low: duty = OCR/256.\n' +
      '* Watch the counter roll over from 255 to 0: the **overflow flag** is set, and with the interrupt enabled the CPU leaves its main loop, runs the handler and returns.\n' +
      '* A new OCR value waits for the next 0 before it is used, so no PWM period is cut short.\n' +
      '* The animation runs about 90 ticks a second at 1×; the panel and readouts give the real times for the chosen clock.',
    defaults: { prescaler: 64, ocr: 64, fclk: 16, toie: true },
    create(root, params, ctx) {
      let N = PRESCALERS.includes(Number(params.prescaler)) ? Number(params.prescaler) : 64;
      let ocr = Math.max(0, Math.min(255, Math.round(Number(params.ocr) || 0)));
      let ocrActive = ocr;
      let fclk = CLOCKS.includes(Number(params.fclk)) ? Number(params.fclk) : 16;
      let toie = params.toie !== false;
      let tk = 40; // timer time in ticks (meaningful first frame: part way through a period)
      let tov = 0, overflows = 0, isrCount = 0;
      let pc = { where: 'main', line: 1, t: 0 }; // CPU position
      let pending = false;
      const ocrAt = new Map([[0, ocr], [-1, ocr], [-2, ocr], [-3, ocr]]);
      let flash = 0; // overflow flash
      const say = K.narrator(ctx);

      const tickS = () => N / (fclk * 1e6);
      const count = () => Math.floor(tk) % 256;
      const period = () => Math.floor(tk / 256);
      const ocrOf = (p) => (ocrAt.has(p) ? ocrAt.get(p) : ocrActive);
      const pinAt = (t) => (Math.floor(t) % 256 < ocrOf(Math.floor(t / 256)) ? 1 : 0);

      /* ---------------------------------------------------------------- canvas, loop, controls */
      const PLOT_Y = 268;
      const heightFor = () => PLOT_Y + 182;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const loop = ctx.loop(frame);
      ctx.playbar(loop, {
        reset: () => {
          tk = 0;
          tov = 0;
          overflows = 0;
          isrCount = 0;
          pending = false;
          ocrActive = ocr;
          ocrAt.clear();
          ocrAt.set(0, ocr);
          pc = { where: 'main', line: 1, t: 0 };
        },
        stepDt: 1 / 15,
      });
      const presSel = ctx.select({
        label: 'Prescaler',
        options: PRESCALERS.map((n) => [n, '÷' + n]),
        value: N,
        onChange: (v) => {
          N = Number(v);
          changed();
        },
      });
      const ocrSl = ctx.slider({
        label: 'OCR (compare)', min: 0, max: 255, step: 1, value: ocr, fmt: (v) => String(v),
        onInput: (v) => {
          ocr = Math.round(v);
          changed();
        },
      });
      const fSel = ctx.select({
        label: 'Clock',
        options: CLOCKS.map((f) => [f, f + ' MHz']),
        value: fclk,
        onChange: (v) => {
          fclk = Number(v);
          changed();
        },
      });
      const ieTg = ctx.toggle({
        label: 'Overflow interrupt on',
        value: toie,
        onChange: (v) => {
          toie = v;
          changed();
        },
      });
      const roTick = ctx.readout('One tick');
      const roF = ctx.readout('PWM frequency');
      const roDuty = ctx.readout('Duty');
      const roIsr = ctx.readout('Interrupts');

      function changed() {
        K.kick(loop);
        loop.redraw();
        emit();
      }

      /* ---------------------------------------------------------------- model step */
      function frame(dt) {
        if (dt > 0) {
          const before = tk;
          tk += dt * TICK_RATE;
          const p0 = Math.floor(before / 256), p1 = Math.floor(tk / 256);
          for (let p = p0 + 1; p <= p1; p++) {
            // roll-over: overflow flag, the new OCR is loaded at BOTTOM
            tov = 1;
            overflows++;
            flash = 0.5;
            ocrActive = ocr;
            ocrAt.set(p, ocr);
            ocrAt.delete(p - 6);
          }
          if (!ocrAt.has(period())) ocrAt.set(period(), ocrActive);
          if (tov && toie && pc.where === 'main') pending = true;
          flash = Math.max(0, flash - dt);
          // the CPU, one line per STEP seconds
          pc.t += dt;
          if (pc.t >= STEP) {
            pc.t = 0;
            if (pc.where === 'main') {
              if (pending) {
                pc = { where: 'enter', line: 0, t: 0 };
                pending = false;
              } else pc.line = pc.line >= 2 ? 1 : pc.line + 1;
            } else if (pc.where === 'enter') {
              pc = { where: 'isr', line: 0, t: 0, back: 1 };
              tov = 0; // entering the handler clears the flag
            } else if (pc.where === 'isr') {
              if (pc.line === 1) isrCount++;
              if (pc.line >= ISR.length - 1) pc = { where: 'return', line: 0, t: 0 };
              else pc.line++;
            } else if (pc.where === 'return') {
              pc = { where: 'main', line: 1, t: 0 };
            }
          }
        }
        draw();
        const key = count() + '|' + pc.where + pc.line + '|' + tov;
        if (key !== lastKey) {
          lastKey = key;
          emit();
        }
      }
      let lastKey = '';

      /* ---------------------------------------------------------------- drawing */
      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const gap = (W - 24) * 0.03;
        const u = (f) => (W - 24) * f;
        const y1 = 30, h1 = 80;
        const bx = [];
        let x = 12;
        [0.14, 0.15, 0.24, 0.2, 0.15].forEach((f) => {
          bx.push({ x, w: u(f) });
          x += u(f) + gap;
        });
        const [bClk, bPre, bCnt, bCmp, bPin] = bx;
        const n = count();
        const pin = pinAt(tk);
        const frac = tk - Math.floor(tk);
        const act = t.digital;
        // arrows between the first-row blocks
        const arrow = (a, b, col, label) => {
          D.arrow(g, a.x + a.w + 2, y1 + h1 / 2, b.x - 3, y1 + h1 / 2, { color: col || t.ink, width: 1.8, head: 7 });
          if (label) D.label(g, label, (a.x + a.w + b.x) / 2, y1 + h1 / 2 - 10, { align: 'center', size: 9.5, color: t.muted });
        };
        arrow(bClk, bPre);
        arrow(bPre, bCnt, act);
        arrow(bCnt, bCmp);
        arrow(bCmp, bPin, pin ? t.high : t.ink);
        D.label(g, 'Inside the microcontroller', 12, 12, { size: 11.5, bold: true, color: t.muted });
        // clock
        K.panel(g, bClk.x, y1, bClk.w, h1, { r: 8, fill: K.rgba(t.panel, 0.95) });
        D.label(g, 'Clock', bClk.x + 8, y1 + 15, { size: 12, bold: true, color: t.ink });
        D.label(g, fclk + ' MHz', bClk.x + 8, y1 + 33, { size: 12, mono: true, bold: true, color: t.accent });
        {
          const wx = bClk.x + 8, ww = bClk.w - 16, wy = y1 + 50, wh = 18;
          g.save();
          g.strokeStyle = t.accent;
          g.lineWidth = 1.5;
          g.beginPath();
          const cyc = 6;
          const ph = (loop.t * 3) % 1;
          for (let i = 0; i <= cyc * 2; i++) {
            const xx = wx + ((i - ph * 2) / (cyc * 2)) * ww;
            const lvl = i % 2 === 0 ? wy : wy + wh;
            const xa = Math.max(wx, Math.min(wx + ww, xx)), xb = Math.max(wx, Math.min(wx + ww, xx + ww / (cyc * 2)));
            if (i === 0) g.moveTo(xa, lvl);
            g.lineTo(xa, lvl);
            g.lineTo(xb, lvl);
          }
          g.stroke();
          g.restore();
        }
        // prescaler
        K.panel(g, bPre.x, y1, bPre.w, h1, { r: 8, fill: K.rgba(t.panel, 0.95) });
        D.label(g, 'Prescaler', bPre.x + 8, y1 + 15, { size: 12, bold: true, color: t.ink });
        D.label(g, '÷' + N, bPre.x + 8, y1 + 33, { size: 13, mono: true, bold: true, color: t.accent });
        {
          const cx = bPre.x + bPre.w / 2, cy = y1 + 58, r = 12;
          g.save();
          g.strokeStyle = t.line;
          g.lineWidth = 4;
          g.beginPath();
          g.arc(cx, cy, r, 0, Math.PI * 2);
          g.stroke();
          g.strokeStyle = act;
          g.beginPath();
          g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
          g.stroke();
          g.restore();
          if (bPre.w > 96) D.label(g, Math.floor(frac * N) + '/' + N, cx + r + 8, cy, { size: 9.5, mono: true, color: t.muted });
        }
        D.label(g, '1 tick', (bPre.x + bPre.w + bCnt.x) / 2, y1 + h1 / 2 + 12, { align: 'center', size: 9.5, color: t.muted });
        // counter
        K.panel(g, bCnt.x, y1, bCnt.w, h1, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: flash > 0 ? t.warn : t.line, lw: flash > 0 ? 2.2 : 1 });
        D.label(g, 'Counter TCNT', bCnt.x + 8, y1 + 15, { size: 12, bold: true, color: t.ink });
        D.label(g, String(n), bCnt.x + bCnt.w - 10, y1 + 17, { align: 'right', size: 18, bold: true, mono: true, color: act });
        D.label(g, MK.bin4(n), bCnt.x + 8, y1 + 39, { size: 12, mono: true, color: t.ink });
        {
          const bx0 = bCnt.x + 8, bw = bCnt.w - 16, by = y1 + 54, bh = 14;
          g.save();
          g.fillStyle = K.rgba(t.ink, 0.08);
          g.fillRect(bx0, by, bw, bh);
          g.fillStyle = K.rgba(act, 0.55);
          g.fillRect(bx0, by, bw * ((n + 1) / 256), bh);
          // the OCR mark
          g.strokeStyle = t.analog;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(bx0 + bw * (ocrActive / 256), by - 3);
          g.lineTo(bx0 + bw * (ocrActive / 256), by + bh + 3);
          g.stroke();
          g.restore();
          D.label(g, '0', bx0, by + bh + 7, { size: 9, mono: true, color: t.muted });
          D.label(g, '255', bx0 + bw, by + bh + 7, { align: 'right', size: 9, mono: true, color: t.muted });
        }
        // comparator
        K.panel(g, bCmp.x, y1, bCmp.w, h1, { r: 8, fill: K.rgba(t.panel, 0.95) });
        D.label(g, 'Compare', bCmp.x + 8, y1 + 15, { size: 12, bold: true, color: t.ink });
        D.label(g, 'OCR = ' + ocrActive + (ocr !== ocrActive ? ' (→' + ocr + ')' : ''), bCmp.x + 8, y1 + 34, { size: 11.5, mono: true, bold: true, color: t.analog });
        D.label(g, n + ' < ' + ocrActive + ' ?', bCmp.x + 8, y1 + 54, { size: 11.5, mono: true, color: t.ink });
        D.label(g, pin ? 'yes → pin high' : 'no → pin low', bCmp.x + 8, y1 + 70, { size: 10.5, bold: true, color: pin ? t.high : t.muted });
        // pin
        K.panel(g, bPin.x, y1, bPin.w, h1, { r: 8, fill: K.rgba(t.panel, 0.95) });
        D.label(g, 'PWM pin', bPin.x + 8, y1 + 15, { size: 12, bold: true, color: t.ink });
        D.led(g, bPin.x + 22, y1 + 46, 9, !!pin, t.bad);
        D.label(g, String(pin), bPin.x + 44, y1 + 46, { size: 18, bold: true, mono: true, color: pin ? t.high : t.muted });
        D.label(g, pin ? '5 V' : '0 V', bPin.x + 44, y1 + 66, { size: 10, mono: true, color: t.muted });

        // second row: overflow flag, enable, CPU; info panel on the left
        const y2 = 140, h2 = 112;
        const bInfo = { x: 12, w: bClk.w + gap + bPre.w };
        const bFlag = { x: bCnt.x, w: bCnt.w * 0.55 };
        const bCpu = { x: bCmp.x - gap * 0.4, w: W - 12 - (bCmp.x - gap * 0.4) };
        // info panel with the numbers
        K.panel(g, bInfo.x, y2, bInfo.w, h2, { r: 8, fill: K.rgba(t.panel, 0.6), dash: [4, 3] });
        const ts = tickS();
        const rows = [
          ['tick', fmt(ts, 's')],
          ['256 ticks', fmt(256 * ts, 's')],
          ['f_{PWM}', fmt(1 / (256 * ts), 'Hz')],
          ['duty', EL.util.sig((ocr / 256) * 100, 3) + ' %'],
        ];
        rows.forEach(([k, v], i) => {
          D.label(g, k, bInfo.x + 10, y2 + 18 + i * 25, { size: 10.5, color: t.muted });
          D.label(g, v, bInfo.x + bInfo.w - 10, y2 + 18 + i * 25, { align: 'right', size: 12, bold: true, mono: true, color: t.ink });
        });
        // overflow → flag
        const fx = bFlag.x + 8;
        D.arrow(g, bCnt.x + bCnt.w * 0.3, y1 + h1 + 2, bCnt.x + bCnt.w * 0.3, y2 - 3, { color: flash > 0 ? t.warn : t.ink, width: 1.8, head: 7 });
        D.label(g, '255 → 0', bCnt.x + bCnt.w * 0.3 + 6, (y1 + h1 + y2) / 2, { size: 10, mono: true, color: flash > 0 ? t.warn : t.muted });
        K.panel(g, bFlag.x, y2, bFlag.w, 50, { r: 8, fill: tov ? K.rgba(t.warn, t.dark ? 0.26 : 0.16) : K.rgba(t.panel, 0.95), stroke: tov ? t.warn : t.line, lw: tov ? 2 : 1 });
        D.label(g, 'Overflow flag', fx, y2 + 15, { size: 11, bold: true, color: t.ink });
        D.label(g, 'TOV = ' + tov, fx, y2 + 35, { size: 12, bold: true, mono: true, color: tov ? t.warn : t.muted });
        // enable "AND"
        const ax = bFlag.x + 8, ay = y2 + 62;
        K.panel(g, bFlag.x, ay, bFlag.w, 44, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: toie ? t.line : t.line });
        D.label(g, 'Interrupt enable', ax, ay + 14, { size: 11, bold: true, color: t.ink });
        D.label(g, toie ? 'on' : 'off', ax, ay + 32, { size: 12, bold: true, mono: true, color: toie ? t.good : t.bad });
        const req = tov && toie;
        D.arrow(g, bFlag.x + bFlag.w + 2, y2 + 52, bCpu.x - 3, y2 + 52, { color: req ? t.warn : t.ink, width: req ? 2.4 : 1.4, head: 7 });
        D.label(g, req ? 'request!' : 'request', (bFlag.x + bFlag.w + bCpu.x) / 2, y2 + 41, { align: 'center', size: 10, bold: req, color: req ? t.warn : t.muted });
        // CPU listing
        K.panel(g, bCpu.x, y2, bCpu.w, h2, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: pc.where !== 'main' ? t.warn : t.line, lw: pc.where !== 'main' ? 2 : 1 });
        D.label(g, 'CPU', bCpu.x + 10, y2 + 14, { size: 12, bold: true, color: t.ink });
        const where = pc.where === 'main' ? 'main loop' : pc.where === 'enter' ? 'saving its place, jumping to the handler' : pc.where === 'isr' ? 'in the interrupt handler' : 'returning to the main loop';
        D.label(g, where, bCpu.x + bCpu.w - 10, y2 + 14, { align: 'right', size: 10.5, bold: true, color: pc.where === 'main' ? t.muted : t.warn });
        const colW = (bCpu.w - 20) / 2;
        const lh = 17;
        // shrink the listing font when the CPU box is narrow (lesson width at 1024 px)
        const longest = Math.max(...MAIN.concat(ISR).map((s) => s.length));
        const fs = Math.max(8.5, Math.min(11, (colW - 10) / (longest * 0.62)));
        const lineAt = (x0, y0, txt, on, col) => {
          if (on) {
            g.save();
            g.fillStyle = K.rgba(col, t.dark ? 0.3 : 0.18);
            D.roundRect(g, x0 - 4, y0 - lh / 2 + 1, colW - 4, lh - 2, 4);
            g.fill();
            g.restore();
          }
          D.label(g, txt, x0, y0, { size: fs, mono: true, raw: true, bold: on, color: on ? t.ink : t.muted });
        };
        MAIN.forEach((s, i) => lineAt(bCpu.x + 14, y2 + 36 + i * lh, s, pc.where === 'main' && pc.line === i, act));
        ISR.forEach((s, i) => lineAt(bCpu.x + 14 + colW, y2 + 36 + i * lh, s, pc.where === 'isr' && pc.line === i, t.warn));
        D.label(g, 'overflows = ' + isrCount, bCpu.x + 14 + colW, y2 + 36 + 3 * lh + 2, { size: 10.5, mono: true, bold: true, color: t.warn });
        if (pc.where === 'enter' || pc.where === 'return') {
          const ya = y2 + 36 + lh * 1;
          const xa = bCpu.x + 14 + colW - 14, xb = bCpu.x + 14 + colW - 2;
          if (pc.where === 'enter') D.arrow(g, xa - 30, ya, xb, y2 + 36, { color: t.warn, width: 2, head: 7 });
          else D.arrow(g, xb, y2 + 36 + 2 * lh, xa - 30, ya, { color: t.warn, width: 2, head: 7 });
        }

        drawPlot(t, W);
        // readouts and narration
        roTick.set(fmt(ts, 's'));
        roF.set(fmt(1 / (256 * ts), 'Hz'));
        roDuty.set(EL.util.sig((ocr / 256) * 100, 3) + ' %');
        roIsr.set(String(isrCount));
        let s;
        if (pc.where === 'enter') s = 'The counter rolled over, **TOV** is set and the interrupt is enabled: the CPU finishes its current instruction, **saves its place** (the return address goes on the stack) and jumps to the handler.';
        else if (pc.where === 'isr') s = 'The **interrupt handler** runs: it counts the overflow. Entering it cleared the flag. Meanwhile the timer and the PWM pin carry on by themselves — they need no help from the CPU.';
        else if (pc.where === 'return') s = 'The handler ends with a **return from interrupt**: the CPU takes its saved place off the stack and carries on with the main loop as if nothing had happened.';
        else if (tov && !toie) s = 'The counter overflowed and **TOV = 1**, but the interrupt is off: the flag just stays set until the program polls and clears it.';
        else s = 'Every ' + N + ' clock cycle' + (N > 1 ? 's' : '') + ' (' + fmt(ts, 's') + ') the counter goes up by one. The pin is high while TCNT < OCR = ' + ocrActive + ', so it is high for ' + ocrActive + ' of every 256 ticks: duty ' + EL.util.sig((ocrActive / 256) * 100, 3) + ' %.';
        say(s);
      }

      function drawPlot(t, W) {
        const x0 = 64, x1 = W - 16;
        const span = 640;
        const tEnd = Math.max(span, tk);
        const tStart = tEnd - span;
        const X = (tt) => x0 + ((tt - tStart) / span) * (x1 - x0);
        const yT = PLOT_Y + 8, hT = 86, yP = yT + hT + 14, hP = 26, yI = yP + hP + 14;
        const Y = (v) => yT + hT - (v / 255) * hT;
        D.label(g, 'TCNT', 12, yT + 8, { size: 11, bold: true, mono: true, color: t.digital });
        D.label(g, '255', x0 - 6, Y(255), { align: 'right', size: 9.5, mono: true, color: t.muted });
        D.label(g, '0', x0 - 6, Y(0), { align: 'right', size: 9.5, mono: true, color: t.muted });
        D.label(g, 'pin', 12, yP + hP / 2, { size: 11, bold: true, mono: true, color: t.high });
        D.label(g, 'TOV', 12, yI + 5, { size: 11, bold: true, mono: true, color: t.warn });
        g.save();
        g.strokeStyle = t.grid;
        g.lineWidth = 1;
        g.strokeRect(x0 + 0.5, yT + 0.5, x1 - x0 - 1, hT);
        g.restore();
        // period boundaries with real-time labels
        const ts = tickS();
        for (let p = Math.ceil(tStart / 256); p * 256 <= tEnd; p++) {
          const xx = X(p * 256);
          if (xx < x0) continue;
          g.save();
          g.strokeStyle = K.rgba(t.ink, 0.18);
          g.setLineDash([3, 3]);
          g.beginPath();
          g.moveTo(xx, yT);
          g.lineTo(xx, yI + 10);
          g.stroke();
          g.restore();
          if (p > 0) D.label(g, fmt(p * 256 * ts, 's'), xx, yI + 22, { align: 'center', size: 9.5, mono: true, color: t.muted });
          // overflow marker
          if (p > 0 && p * 256 <= tk) {
            g.save();
            g.fillStyle = t.warn;
            g.beginPath();
            g.moveTo(xx, yI - 2);
            g.lineTo(xx - 5, yI + 8);
            g.lineTo(xx + 5, yI + 8);
            g.closePath();
            g.fill();
            g.restore();
          }
        }
        // OCR line per period, the staircase, the pin
        const tNow = tk;
        g.save();
        g.beginPath();
        g.rect(x0, yT - 4, X(tNow) - x0, yI + 14 - yT);
        g.clip();
        for (let p = Math.floor(tStart / 256); p * 256 <= tEnd; p++) {
          const o = ocrOf(p);
          const xa = Math.max(x0, X(p * 256)), xb = Math.min(x1, X((p + 1) * 256));
          g.strokeStyle = t.analog;
          g.lineWidth = 1.5;
          g.setLineDash([5, 3]);
          g.beginPath();
          g.moveTo(xa, Y(o));
          g.lineTo(xb, Y(o));
          g.stroke();
          g.setLineDash([]);
        }
        g.strokeStyle = t.digital;
        g.lineWidth = 1.8;
        g.beginPath();
        let prev = null;
        const stepT = Math.max(0.5, span / (x1 - x0));
        for (let tt = Math.max(0, tStart); tt <= tNow + 1e-9; tt += stepT) {
          const v = Math.floor(tt) % 256;
          const xx = X(tt), yy = Y(v);
          if (prev === null) g.moveTo(xx, yy);
          else {
            if (v < prev) g.lineTo(xx, Y(prev));
            g.lineTo(xx, yy);
          }
          prev = v;
        }
        g.stroke();
        // pin waveform
        g.strokeStyle = t.high;
        g.lineWidth = 2;
        g.beginPath();
        let last = null;
        for (let tt = Math.max(0, tStart); tt <= tNow; tt += 0.5) {
          const v = pinAt(tt);
          const yy = v ? yP : yP + hP;
          if (last === null) g.moveTo(X(tt), yy);
          else if (v !== last) g.lineTo(X(tt), last ? yP : yP + hP);
          g.lineTo(X(tt), yy);
          last = v;
        }
        g.stroke();
        g.restore();
        // cursor
        g.save();
        g.strokeStyle = t.ink;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(X(tNow), yT - 4);
        g.lineTo(X(tNow), yI + 12);
        g.stroke();
        g.restore();
        D.label(g, 'OCR', x1 - 4, Y(ocrOf(period())) - 8, { align: 'right', size: 10, bold: true, color: t.analog, bg: t.simBg, pad: 1 });
      }

      /* ---------------------------------------------------------------- state */
      function state() {
        const ts = tickS();
        return {
          prescaler: N, ocr, ocrActive, fclk, toie,
          tick: ts, overflowPeriod: 256 * ts, fpwm: 1 / (256 * ts), duty: (ocr / 256) * 100,
          count: count(), pin: pinAt(tk), tov, cpu: pc.where, inIsr: pc.where === 'isr', isrCount, overflows,
        };
      }
      const emit = () => ctx.emit(state());
      emit();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.prescaler != null && PRESCALERS.includes(Number(p.prescaler))) {
            N = Number(p.prescaler);
            presSel.input.value = String(N);
          }
          if (p.ocr != null) {
            ocr = Math.max(0, Math.min(255, Math.round(Number(p.ocr))));
            ocrSl.set(ocr);
            if (p.now) {
              ocrActive = ocr;
              ocrAt.set(period(), ocr);
            }
          }
          if (p.fclk != null && CLOCKS.includes(Number(p.fclk))) {
            fclk = Number(p.fclk);
            fSel.input.value = String(fclk);
          }
          if (p.toie != null) {
            toie = !!p.toie;
            ieTg.input.checked = toie;
          }
          loop.redraw();
          emit();
        },
        destroy() {},
      };
    },
  });
})();
