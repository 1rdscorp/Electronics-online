/* Sim: priority-interrupt (bench) — four devices request interrupts at the same time. Who is served first?
 * Daisy chain: the acknowledge signal INTACK enters the device nearest the CPU and is passed on
 * (PO = PI · not request) until it reaches the first device that is requesting; that device blocks it
 * and puts its vector on the data bus. Priority encoder: the requests, ANDed with the mask register,
 * feed a priority encoder whose output is the vector number; its valid output V (and IEN) drives INT.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.archKit;
  const K = EL.blocksKit;
  // in priority order: index 0 is the highest priority (nearest the CPU in the chain)
  const DEV = [
    { name: 'Disk', vec: 3 },
    { name: 'Network', vec: 2 },
    { name: 'Keyboard', vec: 1 },
    { name: 'Printer', vec: 0 },
  ];

  EL.sim('priority-interrupt', {
    title: 'Priority interrupts: daisy chain and priority encoder',
    kind: 'bench',
    category: 'digital',
    subcategory: 'computer',
    description: 'Four devices ask for service at once. Follow the acknowledge signal down a daisy chain until the first requesting device stops it, or let a mask register and a priority encoder pick the winner in one step — and see the order in which they are served.',
    howto:
      '* Click a device’s **request** lamp (or use the switches below) to make it request an interrupt. All requests share one **INT** line to the CPU (a wired OR in the chain, the encoder’s valid output V in the other mode).\n' +
      '* **Acknowledge** plays the CPU’s answer. In the **daisy chain**, INTACK enters the disk interface first (PI = priority in). A device that is not requesting passes it on (PO = PI · not request); the first one that is requesting keeps it and puts its **vector** on the data bus.\n' +
      '* With the **priority encoder**, each request is ANDed with its bit in the **mask register**; the encoder reports the highest-priority input that is still active as a 2-bit vector number, and its V output, ANDed with the global enable IEN, drives INT. (Disk is wired to input I₃, the highest priority.)\n' +
      '* The served device’s request is cleared by its service routine. Press **Acknowledge** again to serve the next one.',
    defaults: { mode: 'chain' },
    create(root, params, ctx) {
      let mode = params.mode === 'encoder' ? 'encoder' : 'chain';
      let req = [false, false, false, false];
      let en = [true, true, true, true];
      let ien = true;
      let ack = null; // {u, winner}
      let served = [];
      let hits = [];
      const say = K.narrator(ctx);

      const active = (i) => req[i] && en[i];
      const winnerNow = () => {
        for (let i = 0; i < 4; i++) if (active(i)) return i;
        return null;
      };
      const intLine = () => (mode === 'chain' ? DEV.some((_, i) => active(i)) : ien && DEV.some((_, i) => active(i)));
      const narrowFor = (W) => W < 640;
      const c = K.canvas(ctx, root, (W) => (narrowFor(W) ? 470 : 420));
      const g = c.g;

      function lvl(v) {
        const T = ctx.theme();
        return v == null ? T.muted : v ? T.high : T.low;
      }
      function line(pts, v, w) {
        D.wire(g, pts, { color: lvl(v), width: w || (v ? 2.6 : 1.8) });
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        hits = [];
        const W = c.W, H = c.H;
        const nar = narrowFor(W);
        const pad = nar ? 8 : 16;
        // CPU
        const cpu = { x: pad, y: 10, w: nar ? 150 : 210, h: 56 };
        A.box(g, cpu.x, cpu.y, cpu.w, cpu.h, T.accent, { r: 8, lw: 1.6 });
        A.text(g, 'CPU', cpu.x + 10, cpu.y + 16, { size: 13, bold: true });
        const it = intLine();
        A.text(g, 'INT = ' + (it ? 1 : 0), cpu.x + 10, cpu.y + 38, { size: 11, mono: true, bold: true, color: it ? T.bad : T.muted });
        const vecShown = ack && ack.winner != null && ack.u > (mode === 'chain' ? 0.35 * ack.winner + 0.5 : 0.4) ? DEV[ack.winner].vec : null;
        A.text(g, 'vector: ' + (vecShown != null ? vecShown : '—'), cpu.x + cpu.w - 10, cpu.y + 38, { size: 11, mono: true, bold: vecShown != null, color: vecShown != null ? T.good : T.muted, align: 'right' });
        // devices
        const dx = pad + (nar ? 14 : 30);
        const dw = nar ? Math.min(150, W * 0.44) : Math.min(230, W * 0.3);
        const dh = nar ? 58 : 56;
        const gap = nar ? 30 : 28;
        const y0 = cpu.y + cpu.h + 34;
        const dev = DEV.map((d, i) => ({ x: dx, y: y0 + i * (dh + gap), w: dw, h: dh }));
        // acknowledge propagation (chain)
        const STEP = 0.35;
        const pi = [], po = [];
        for (let i = 0; i < 4; i++) {
          const known = ack ? ack.u >= i * STEP : false;
          const inV = i === 0 ? (ack ? 1 : 0) : po[i - 1];
          pi[i] = ack ? (known ? inV : null) : 0;
          po[i] = pi[i] == null ? null : pi[i] && !active(i) ? 1 : 0;
        }
        dev.forEach((r, i) => {
          const d = DEV[i];
          const win = ack && ack.winner === i && (mode === 'encoder' || pi[i] === 1);
          A.box(g, r.x, r.y, r.w, r.h, win ? T.good : T.ink, { r: 6, lw: win ? 2.4 : 1.2, alpha: win ? 0.16 : 0.04 });
          A.text(g, d.name, r.x + 10, r.y + 15, { size: 12, bold: true });
          A.text(g, 'vector ' + d.vec, r.x + 10, r.y + 33, { size: 10.5, mono: true, color: T.muted });
          A.text(g, 'priority ' + (i + 1), r.x + 10, r.y + 48, { size: 9.5, color: T.muted });
          // request lamp (clickable)
          const lx = r.x + r.w - (nar ? 22 : 26), ly = r.y + 17;
          D.led(g, lx, ly, 8, req[i], T.bad);
          A.text(g, 'request', lx - 12, ly, { size: 10, color: req[i] ? T.bad : T.muted, align: 'right' });
          hits.push({ x: lx - (nar ? 60 : 64), y: r.y + 2, w: nar ? 78 : 84, h: 30, req: i });
          // enable bit (clickable)
          const ex = r.x + r.w - (nar ? 22 : 26), ey = r.y + 41;
          A.box(g, ex - 10, ey - 9, 20, 18, en[i] ? T.good : T.bad, { r: 3, lw: 1.1 });
          A.text(g, en[i] ? '1' : '0', ex, ey, { size: 10.5, mono: true, bold: true, align: 'center', color: en[i] ? T.good : T.bad });
          A.text(g, mode === 'chain' ? 'enable' : 'mask', ex - 14, ey, { size: 10, color: T.muted, align: 'right' });
          hits.push({ x: ex - (nar ? 58 : 60), y: r.y + 30, w: nar ? 76 : 80, h: 26, en: i });
        });
        const xr = dx + dw; // right edge of the devices
        if (mode === 'chain') drawChain(nar, W, cpu, dev, pi, po);
        else drawEncoder(nar, W, cpu, dev, xr);
        // served list (narrow: one line at the bottom; wide: under the side notes)
        const txt = served.length ? served.map((i) => DEV[i].name).join(' → ') : 'nobody yet';
        if (nar) A.fitText(g, 'Served: ' + txt, pad, H - 16, W - 2 * pad, { size: 11, bold: true, color: T.muted });
        else {
          const sx = side.x, sy = dev[2].y + 30;
          A.text(g, 'Served so far', sx, sy, { size: 11.5, bold: true, color: T.muted });
          A.fitText(g, txt, sx, sy + 18, W - sx - pad, { size: 11.5, bold: true });
        }
      }
      const side = { x: 0 };
      function notes(x, y, lines) {
        const T = ctx.theme();
        side.x = x;
        lines.forEach((s, k) => A.text(g, s, x, y + k * 18, { size: 10.5, color: T.muted }));
      }

      function drawChain(nar, W, cpu, dev, pi, po) {
        const T = ctx.theme();
        const xa = dev[0].x + 22; // INTACK / PI-PO chain on the left side of the boxes
        const ackOn = ack ? 1 : 0;
        // INTACK out of the CPU into D0
        line([[xa, cpu.y + cpu.h], [xa, dev[0].y]], ack ? pi[0] : 0);
        A.text(g, 'INTACK', xa + 6, cpu.y + cpu.h + 14, { size: 10, bold: true, color: ackOn ? T.high : T.muted });
        for (let i = 0; i < 4; i++) {
          const r = dev[i];
          A.text(g, 'PI', xa - 5, r.y - 7, { size: 9, mono: true, color: T.muted, align: 'right' });
          if (i < 3) {
            line([[xa, r.y + r.h], [xa, dev[i + 1].y]], po[i]);
            A.text(g, 'PO', xa - 5, r.y + r.h + 7, { size: 9, mono: true, color: T.muted, align: 'right' });
          }
          // value tags
          if (ack && pi[i] != null) A.text(g, String(pi[i]), xa + 6, r.y - 8, { size: 10, mono: true, bold: true, color: lvl(pi[i]) });
        }
        // INT wired-OR line on the right, data bus further right
        const xi = dev[0].x + dev[0].w + (nar ? 22 : 40);
        const xb = xi + (nar ? 34 : 70);
        const it = intLine();
        line([[xi, cpu.y + cpu.h / 2], [cpu.x + cpu.w, cpu.y + cpu.h / 2]], it);
        line([[xi, cpu.y + cpu.h / 2], [xi, dev[3].y + 20]], it);
        A.text(g, nar ? 'INT' : 'INT (wired OR)', cpu.x + cpu.w + 6, cpu.y + cpu.h / 2 + 11, { size: 10, bold: true, color: it ? T.bad : T.muted });
        // data bus
        D.wire(g, [[xb, cpu.y + 10], [xb, dev[3].y + dev[3].h]], { color: T.digital, width: 3.2 });
        D.wire(g, [[cpu.x + cpu.w, cpu.y + 14], [xb, cpu.y + 14]], { color: T.digital, width: 3.2 });
        A.text(g, 'data bus', xb + 5, cpu.y + 4, { size: 10, bold: true, color: T.digital });
        dev.forEach((r, i) => {
          const a = active(i);
          line([[r.x + r.w, r.y + 20], [xi, r.y + 20]], a);
          D.dot(g, xi, r.y + 20, 3, lvl(a));
          // vector driver
          const drive = ack && pi[i] === 1 && a;
          const yv = r.y + r.h - 12;
          D.wire(g, [[r.x + r.w, yv], [xb, yv]], { color: drive ? T.good : T.line, width: drive ? 2.8 : 1.2, dash: drive ? null : [4, 3] });
          if (drive) A.text(g, 'VAD: ' + DEV[i].vec, (r.x + r.w + xb) / 2 + (nar ? 4 : 0), yv - 8, { size: 10, bold: true, color: T.good, align: 'center', bg: A.rgba(T.simBg, 0.85) });
        });
        if (!nar)
          notes(xb + 30, dev[0].y + 10, [
            'Each interface: PO = PI · not(request).',
            'The first requesting device on the chain',
            'keeps INTACK and drives its vector (VAD).',
            'Priority = position on the chain.',
          ]);
      }

      function drawEncoder(nar, W, cpu, dev, xr) {
        const T = ctx.theme();
        const xm = xr + (nar ? 18 : 30); // AND gates
        const gw = nar ? 26 : 34;
        const xe = xm + gw + (nar ? 16 : 34); // encoder
        const ew = nar ? 54 : 84;
        const ey0 = dev[0].y - 6, ey1 = dev[3].y + dev[3].h + 6;
        // requests and masks into AND gates
        dev.forEach((r, i) => {
          const yr = r.y + 20, ym = r.y + 41;
          const gy = r.y + 14;
          line([[r.x + r.w, yr], [xm, yr]], req[i]);
          line([[r.x + r.w, ym], [xm, ym]], en[i]);
          const p = D.gate(g, 'AND', xm, gy, gw, 34, { inputs: 2, fill: T.panel, color: active(i) ? T.high : T.ink });
          void p;
          const yo = gy + 17;
          line([[xm + gw, yo], [xe, yo]], active(i));
          A.text(g, 'I' + DEV[i].vec, xe + 4, yo, { size: 10, mono: true, bold: true, color: T.muted });
        });
        A.box(g, xe, ey0, ew, ey1 - ey0, T.accent, { r: 6, lw: 1.6, alpha: 0.06 });
        A.text(g, nar ? 'prio.' : 'priority', xe + ew / 2, (ey0 + ey1) / 2 - 8, { size: 11, bold: true, align: 'center' });
        A.text(g, 'encoder', xe + ew / 2, (ey0 + ey1) / 2 + 8, { size: 11, bold: true, align: 'center' });
        const wv = winnerNow();
        const code = wv == null ? null : DEV[wv].vec;
        const V = wv != null;
        const xo = xe + ew;
        const xc = Math.min(W - (nar ? 30 : 60), xo + (nar ? 34 : 70));
        // outputs: A1A0 to the CPU's vector input, V ANDed with IEN to INT
        A.text(g, 'A₁A₀', xo + 4, ey0 + 22, { size: 10, mono: true, color: T.muted });
        D.wire(g, [[xo, ey0 + 32], [xc, ey0 + 32], [xc, cpu.y + 14], [cpu.x + cpu.w, cpu.y + 14]], { color: T.digital, width: 3 });
        A.text(g, code == null ? '—' : A.bin(code, 2), xc + 6, ey0 + 46, { size: 11, mono: true, bold: true, color: T.digital });
        const yv = ey1 - 20;
        A.text(g, 'V', xo + 4, yv - 10, { size: 10, mono: true, color: T.muted });
        line([[xo, yv], [xc - 20, yv]], V);
        A.text(g, 'IEN = ' + (ien ? 1 : 0), xc + (nar ? 14 : 30), yv + 16, { size: 10, mono: true, bold: true, color: ien ? T.good : T.bad, align: 'right' });
        hits.push({ x: xc - 40, y: yv + 4, w: 74, h: 26, ien: true });
        const it = intLine();
        line([[xc - 20, yv], [xc + (nar ? 10 : 20), yv], [xc + (nar ? 10 : 20), cpu.y + cpu.h / 2 + 8], [cpu.x + cpu.w, cpu.y + cpu.h / 2 + 8]], it);
        A.text(g, 'INT', cpu.x + cpu.w + 6, cpu.y + cpu.h / 2, { size: 10, bold: true, color: it ? T.bad : T.muted });
        if (!nar)
          notes(xc + 60, dev[0].y + 10, [
            'Each request is ANDed with its mask bit.',
            'The encoder outputs the number of the',
            'highest active input (I₃ = disk wins) and',
            'V = 1 if any input is active. INT = V · IEN.',
            'Click IEN to switch all interrupts off.',
          ]);
      }

      function narrate() {
        const w = winnerNow();
        const n = req.filter(Boolean).length;
        if (ack) {
          if (ack.winner == null) return say('The CPU acknowledged, but no enabled device is requesting any more.');
          if (mode === 'chain') {
            const passed = DEV.slice(0, ack.winner).map((d) => d.name);
            return say('**INTACK** travels down the chain. ' + (passed.length ? passed.join(' and ') + (passed.length > 1 ? ' are' : ' is') + ' not requesting, so ' + (passed.length > 1 ? 'they pass' : 'it passes') + ' it on (PO = PI). ' : '') + '**' + DEV[ack.winner].name + '** is requesting: it keeps INTACK (its PO = 0, so nobody further down sees it) and puts vector **' + DEV[ack.winner].vec + '** on the data bus.');
          }
          return say('The encoder already shows the highest-priority active request: **' + DEV[ack.winner].name + '** on input I' + DEV[ack.winner].vec + ', so the CPU reads vector **' + DEV[ack.winner].vec + '** (' + A.bin(DEV[ack.winner].vec, 2) + ') straight from A₁A₀. No signal has to ripple through the devices.');
        }
        if (n === 0) return say('Nobody is requesting: INT = 0. Click the **request** lamps of two or three devices, then press **Acknowledge**.');
        if (w == null) return say('Requests are present, but every requesting device is ' + (mode === 'chain' ? 'disabled' : 'masked') + ': INT stays 0.');
        if (mode === 'encoder' && !ien) return say('IEN (the global interrupt enable) is 0, so INT stays 0 although **' + DEV[w].name + '** wins the encoder.');
        return say(n + ' request' + (n > 1 ? 's' : '') + ' active, INT = 1. ' + (n > 1 ? 'Only one device can be served at a time: ' : '') + 'the next to be served is **' + DEV[w].name + '**. Press **Acknowledge**.');
      }

      const roW = ctx.readout('Next to be served');
      const roV = ctx.readout('Vector');
      const roI = ctx.readout('INT');
      const loop = ctx.loop((dt) => {
        if (ack) {
          ack.u += dt;
          const end = mode === 'chain' ? 0.35 * 4 + 1.4 : 1.4;
          if (ack.u >= end) finishAck();
        }
        draw();
        narrate();
        const s = state();
        roW.set(s.winner != null ? DEV[s.winner].name : '—');
        roV.set(s.vector != null ? String(s.vector) : '—');
        roI.set(s.int ? '1' : '0');
        ctx.emit(s);
        if (!ack && loop.running) loop.pause();
      }, { autoplay: false });
      function startAck() {
        if (ack) return;
        if (!intLine()) {
          loop.redraw();
          return;
        }
        ack = { u: 0, winner: winnerNow() };
        if (EL.settings.get('motion') === 'reduced') {
          finishAck();
          loop.redraw();
        } else loop.play();
      }
      function finishAck() {
        if (!ack) return;
        if (ack.winner != null) {
          served.push(ack.winner);
          req[ack.winner] = false;
          syncReq();
        }
        ack = null;
      }
      const gM = ctx.group('Scheme');
      const segM = ctx.segmented({ label: 'Priority by', options: [['chain', 'daisy chain'], ['encoder', 'priority encoder']], value: mode, group: gM, onChange: (v) => { mode = v; ack = null; loop.redraw(); } });
      const gR = ctx.group('Requests');
      const tg = DEV.map((d, i) => ctx.toggle({ label: d.name, value: req[i], group: gR, onChange: (v) => { req[i] = v; loop.redraw(); } }));
      function syncReq() {
        tg.forEach((t, i) => (t.input.checked = req[i]));
      }
      const gA = ctx.group('CPU');
      ctx.button('Acknowledge', () => startAck(), 'small primary', null, gA);
      ctx.button('All request', () => { req = [true, true, true, true]; syncReq(); served = []; loop.redraw(); }, 'small', null, gA);
      ctx.button('Clear', () => { req = [false, false, false, false]; en = [true, true, true, true]; ien = true; served = []; ack = null; syncReq(); loop.redraw(); }, 'small ghost', 'reset', gA);
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const hh = A.hit(hits, p);
        if (!hh) return;
        if (hh.req != null) req[hh.req] = !req[hh.req];
        if (hh.en != null) en[hh.en] = !en[hh.en];
        if (hh.ien) ien = !ien;
        syncReq();
        loop.redraw();
      });
      c.cv.addEventListener('pointermove', (e) => {
        c.cv.style.cursor = A.hit(hits, c.pos(e)) ? 'pointer' : '';
      });
      ctx.onSettings(() => loop.redraw());
      function state() {
        const w = ack ? ack.winner : winnerNow();
        return {
          mode, req: req.slice(), enabled: en.slice(), ien, int: intLine(), winner: w,
          vector: w != null ? DEV[w].vec : null, served: served.map((i) => DEV[i].name), servedOrder: served.map((i) => DEV[i].name).join(','),
          acknowledging: !!ack, requests: req.filter(Boolean).length,
        };
      }
      return {
        state,
        set(p) {
          if (p.mode) { mode = p.mode === 'encoder' ? 'encoder' : 'chain'; segM.set(mode); ack = null; }
          if (p.reset) { req = [false, false, false, false]; en = [true, true, true, true]; ien = true; served = []; ack = null; }
          if (p.req) req = DEV.map((_, i) => !!p.req[i]);
          if (p.enabled) en = DEV.map((_, i) => p.enabled[i] !== false && p.enabled[i] !== 0);
          if (p.ien != null) ien = !!p.ien;
          syncReq();
          if (p.ack) {
            const n = p.ack === true ? 1 : p.ack | 0;
            for (let k = 0; k < n; k++) {
              if (!intLine()) break;
              ack = { u: 0, winner: winnerNow() };
              finishAck();
            }
          }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
