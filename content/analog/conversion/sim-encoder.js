/* Data conversion — sim: shaft-encoder (interactive)
 * Incremental: a slotted disk and two sensors a quarter of a slot apart give the quadrature signals A and B;
 * which one leads tells the direction, and counting every edge gives four counts per slot.
 * Absolute: a disk with one track per bit gives the position directly; with misaligned sensors a binary disk
 * can read nonsense at a boundary, a Gray-code disk is at most one step out.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;
  const TAU = Math.PI * 2;
  const MIS = [1.5, -1, -2, -1.5]; // degrees: sensor misalignment per track (MSB first), when switched on

  EL.sim('shaft-encoder', {
    title: 'Optical shaft encoders: quadrature and Gray code',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'conversion',
    description: 'Turn an incremental encoder and watch the A and B signals: which leads gives the direction, every edge is a count. Then try an absolute encoder and see why its tracks are Gray-coded.',
    howto:
      '* **Incremental:** set a speed (negative turns the other way) or step one count at a time. Light through a slot makes a sensor output **1**. Sensor B sits a quarter of a slot after A, so the two square waves are 90° apart.\n' +
      '* Clockwise, **A rises before B**; counterclockwise, B rises first. The decoder counts **every edge of both** — four counts per slot.\n' +
      '* **Absolute:** each ring is one bit (inner ring = MSB). Turn on **misaligned sensors** and park the disk on a boundary: compare **Binary** with **Gray**.',
    defaults: { mode: 'incremental', rpm: 6, lines: 12, angle: 0, code: 'binary', misalign: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 640 : w < 760 ? 640 : 400) });
      const g = c.g;
      let mode = params.mode === 'absolute' ? 'absolute' : 'incremental';
      let rpm = K.clamp(Number(params.rpm == null ? 6 : params.rpm), -30, 30);
      let lines = Number(params.lines) === 24 ? 24 : 12;
      let theta = Number(params.angle) || 0; // degrees, clockwise, unwrapped
      let code = params.code === 'gray' ? 'gray' : 'binary';
      let misalign = !!params.misalign;
      let hist = []; // [{t, a, b}]
      let tNow = 0;
      let lastNote = '';

      /* ------------------------------------------------------------ incremental */
      const res = () => 360 / (4 * lines);
      const sensorAt = (alpha) => {
        const ph = (lines * (alpha - theta)) / 360;
        return ph - Math.floor(ph) < 0.5 ? 1 : 0;
      };
      const posB = () => 90 / lines; // B is a quarter of a slot clockwise of A
      const A = () => sensorAt(0);
      const B = () => sensorAt(posB());
      /** An ideal ×4 decoder: one count per edge of A or B. */
      const count = () => Math.floor((theta + 1e-9) / res());
      const wrap = (a) => ((a % 360) + 360) % 360;

      /* ------------------------------------------------------------ absolute */
      const sector = (deg) => Math.floor(wrap(deg) / 22.5) % 16;
      const trackCode = (j) => (code === 'gray' ? K.gray(j) : j);
      /** Bits read by the four sensors (MSB first), each looking at its own (possibly misaligned) spot. */
      function readBits() {
        return [0, 1, 2, 3].map((k) => {
          const j = sector(-theta + (misalign ? MIS[k] : 0));
          return (trackCode(j) >> (3 - k)) & 1;
        });
      }
      const rawCode = () => readBits().reduce((a, b) => a * 2 + b, 0);
      const decoded = () => (code === 'gray' ? K.ungray(rawCode()) : rawCode());
      const trueSector = () => sector(-theta);
      const absErr = () => {
        let e = decoded() - trueSector();
        if (e > 8) e -= 16;
        if (e < -8) e += 16;
        return e;
      };

      /* ------------------------------------------------------------ drawing */
      function disk(T, cx, cy, R) {
        const rot = (theta * Math.PI) / 180;
        const opaque = T.dark ? '#151a24' : '#3b4252';
        const clear = T.dark ? 'rgba(255,236,170,0.42)' : 'rgba(255,214,90,0.28)';
        g.save();
        g.translate(cx, cy);
        g.rotate(rot);
        // hub
        g.fillStyle = K.alpha(T.muted, 0.15);
        g.strokeStyle = T.line;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.fill();
        g.stroke();
        if (mode === 'incremental') {
          const r1 = R * 0.72;
          for (let i = 0; i < 2 * lines; i++) {
            const a0 = (i * Math.PI) / lines - Math.PI / 2, a1 = ((i + 1) * Math.PI) / lines - Math.PI / 2;
            g.fillStyle = i % 2 === 0 ? clear : opaque;
            g.beginPath();
            g.arc(0, 0, R - 2, a0, a1);
            g.arc(0, 0, r1, a1, a0, true);
            g.closePath();
            g.fill();
          }
        } else {
          const r0 = R * 0.3;
          const dr = (R - 2 - r0) / 4;
          for (let k = 0; k < 4; k++) {
            const ri = r0 + k * dr, ro = ri + dr;
            for (let j = 0; j < 16; j++) {
              const bit = (trackCode(j) >> (3 - k)) & 1;
              const a0 = (j * TAU) / 16 - Math.PI / 2, a1 = ((j + 1) * TAU) / 16 - Math.PI / 2;
              g.fillStyle = bit ? clear : opaque;
              g.beginPath();
              g.arc(0, 0, ro, a0, a1);
              g.arc(0, 0, ri, a1, a0, true);
              g.closePath();
              g.fill();
            }
          }
          // sector numbers
          for (let j = 0; j < 16; j++) {
            const a = ((j + 0.5) * TAU) / 16 - Math.PI / 2;
            g.save();
            g.translate(Math.cos(a) * (R + 12), Math.sin(a) * (R + 12));
            g.rotate(-rot);
            D.label(g, String(j), 0, 0, { align: 'center', size: 10, mono: true, color: j === trueSector() ? T.accent : T.muted });
            g.restore();
          }
        }
        // shaft and a mark that shows the rotation
        g.fillStyle = T.panel;
        g.strokeStyle = T.ink;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 0, R * 0.12, 0, TAU);
        g.fill();
        g.stroke();
        g.strokeStyle = T.bad;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -R * 0.12);
        g.stroke();
        g.restore();
      }

      function sensorBox(T, cx, cy, r, deg, lab, on) {
        const a = (deg * Math.PI) / 180 - Math.PI / 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        g.save();
        g.translate(x, y);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = on ? K.alpha(T.high, 0.85) : K.alpha(T.low, 0.5);
        g.strokeStyle = T.ink;
        g.lineWidth = 1.4;
        g.fillRect(-4, -5, 8, 10);
        g.strokeRect(-4, -5, 8, 10);
        g.restore();
        return [x, y];
      }

      function drawIncremental(T, L) {
        const b = L.disk;
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'INCREMENTAL DISK — ' + lines + ' SLOTS' });
        const R = Math.min(b.w / 2 - 36, b.h / 2 - 40);
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 10;
        disk(T, cx, cy, R);
        const rs = R * 0.86;
        const pa = sensorBox(T, cx, cy, rs, 0, 'A', A());
        const pb = sensorBox(T, cx, cy, rs, posB(), 'B', B());
        D.label(g, 'A', pa[0] - 8, pa[1] - 18, { align: 'center', size: 12, bold: true, color: T.warn });
        D.label(g, 'B', pb[0] + 10, pb[1] - 16, { align: 'center', size: 12, bold: true, color: T.trace2 });
        // direction arrow
        if (Math.abs(rpm) > 0.01) {
          g.save();
          g.strokeStyle = T.accent;
          g.lineWidth = 2;
          g.beginPath();
          const a0 = Math.PI * 0.15, a1 = Math.PI * 0.55;
          g.arc(cx, cy, R + 14, a0, a1);
          g.stroke();
          const ae = rpm > 0 ? a1 : a0;
          const tx = cx + Math.cos(ae) * (R + 14), ty = cy + Math.sin(ae) * (R + 14);
          const dir = rpm > 0 ? 1 : -1;
          const tg = [-Math.sin(ae) * dir, Math.cos(ae) * dir];
          g.fillStyle = T.accent;
          g.beginPath();
          g.moveTo(tx + tg[0] * 8, ty + tg[1] * 8);
          g.lineTo(tx - tg[1] * 5, ty + tg[0] * 5);
          g.lineTo(tx + tg[1] * 5, ty - tg[0] * 5);
          g.closePath();
          g.fill();
          g.restore();
          D.label(g, rpm > 0 ? 'clockwise' : 'counterclockwise', cx + R * 0.7 + 8, cy + R + 22, { align: 'center', size: 10.5, bold: true, color: T.accent });
        }
        // waveforms
        const w = L.side;
        K.panel(g, w.x, w.y, w.w, w.h, { title: 'QUADRATURE SIGNALS (last 2 s)' });
        const r = { x: w.x + 34, y: w.y + 30, w: w.w - 48, h: w.h - 110 };
        const lane = r.h / 2;
        const span = 2;
        const X = (t) => r.x + r.w - ((tNow - t) / span) * r.w;
        [['A', 0, T.warn, 'a'], ['B', 1, T.trace2, 'b']].forEach(([lab, i, col, key]) => {
          const y1 = r.y + i * lane + 10, y0 = r.y + (i + 1) * lane - 10;
          D.label(g, lab, r.x - 12, (y0 + y1) / 2, { align: 'center', size: 13, bold: true, color: col });
          K.dashed(g, r.x, y0, r.x + r.w, y0, K.alpha(T.muted, 0.4), [2, 4], 1);
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.4;
          g.beginPath();
          let prev = null;
          hist.forEach((hp, j) => {
            const x = Math.max(r.x, X(hp.t));
            const y = hp[key] ? y1 : y0;
            if (j === 0) g.moveTo(x, y);
            else {
              if (prev !== y) g.lineTo(x, prev);
              g.lineTo(x, y);
            }
            prev = y;
          });
          g.stroke();
          g.restore();
        });
        D.label(g, 'now →', r.x + r.w, r.y + r.h + 10, { align: 'right', size: 10, color: T.muted });
        // the state sequence
        const seq = ['00', '10', '11', '01'];
        const cur = String(A()) + String(B());
        const sy = r.y + r.h + 34;
        D.label(g, 'AB sequence ' + (rpm >= 0 ? '(clockwise →)' : '(counterclockwise ←)'), w.x + 14, sy, { size: 10.5, bold: true, color: T.muted });
        const bw = Math.min(54, (w.w - 40) / 4 - 8);
        seq.forEach((s, i) => {
          const x = w.x + 14 + i * (bw + 10);
          const on = s === cur;
          g.save();
          D.roundRect(g, x, sy + 12, bw, 26, 5);
          g.fillStyle = on ? K.alpha(T.accent, T.dark ? 0.3 : 0.18) : 'transparent';
          g.fill();
          g.strokeStyle = on ? T.accent : T.line;
          g.lineWidth = on ? 2 : 1;
          g.stroke();
          g.restore();
          D.label(g, s, x + bw / 2, sy + 25, { align: 'center', size: 12.5, bold: true, mono: true, color: on ? T.accent : T.muted });
        });
        D.label(g, 'count ' + count(), w.x + w.w - 14, sy, { align: 'right', size: 12, bold: true, mono: true, color: T.digital });
      }

      function drawAbsolute(T, L) {
        const b = L.disk;
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'ABSOLUTE DISK — 4 TRACKS, ' + (code === 'gray' ? 'GRAY CODE' : 'BINARY') });
        const R = Math.min(b.w / 2 - 36, b.h / 2 - 40);
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2 + 10;
        disk(T, cx, cy, R);
        const r0 = R * 0.3, dr = (R - 2 - r0) / 4;
        const bits = readBits();
        for (let k = 0; k < 4; k++) sensorBox(T, cx, cy, r0 + (k + 0.5) * dr, misalign ? MIS[k] : 0, '', bits[k]);
        K.dashed(g, cx, cy - R - 4, cx, cy - r0 + 4, K.alpha(T.accent, 0.8), [3, 3], 1.2);
        D.label(g, 'read line', cx + 6, cy - r0 + 14, { size: 10, bold: true, color: T.accent });
        // table
        const w = L.side;
        K.panel(g, w.x, w.y, w.w, w.h, { title: 'WHAT THE SENSORS READ' });
        const x0 = w.x + 16;
        let y = w.y + 40;
        D.label(g, 'tracks (MSB inner → LSB outer)', x0, y, { size: 10.5, color: T.muted });
        K.bitRow(g, x0, y + 22, bits, { w: 30, h: 30, gap: 6 });
        y += 76;
        const err = absErr();
        const rows = [
          ['raw code', K.bin(rawCode(), 4), T.ink],
          [code === 'gray' ? 'Gray → binary' : 'as binary', K.bin(decoded(), 4) + ' = ' + decoded(), err ? T.bad : T.good],
          ['true sector', String(trueSector()), T.accent],
          ['error', err ? (err > 0 ? '+' : '−') + Math.abs(err) + ' sector' + (Math.abs(err) > 1 ? 's' : '') : 'none', err ? T.bad : T.good],
        ];
        rows.forEach(([a, v, col], i) => {
          D.label(g, a, x0, y + i * 20, { size: 11, color: T.muted });
          D.label(g, v, x0 + 120, y + i * 20, { size: 12, bold: true, mono: true, color: col });
        });
        // code sequence around the current sector
        y += 4 * 20 + 16;
        if (y + 70 < w.y + w.h) {
          D.label(g, (code === 'gray' ? 'Gray' : 'binary') + ' codes near here (changed bits in color)', x0, y, { size: 10.5, color: T.muted });
          const ts = trueSector();
          const nShow = w.w > 380 ? 5 : 3;
          for (let i = 0; i < nShow; i++) {
            const j = (ts - Math.floor(nShow / 2) + i + 16) % 16;
            const jp = (j + 15) % 16;
            const cc = trackCode(j), cp = trackCode(jp);
            const xx = x0 + i * ((w.w - 32) / nShow);
            D.label(g, String(j), xx + 22, y + 18, { align: 'center', size: 10, mono: true, color: j === ts ? T.accent : T.muted });
            K.bin(cc, 4).split('').forEach((ch, k) => {
              const changed = ((cc ^ cp) >> (3 - k)) & 1;
              D.label(g, ch, xx + 4 + k * 12, y + 36, { size: 12.5, bold: true, mono: true, color: changed ? T.bad : T.ink });
            });
          }
        }
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const dw = Math.min(H, W * 0.42);
          return { disk: { x: 4, y: 4, w: dw, h: H - 8 }, side: { x: dw + 12, y: 4, w: W - dw - 16, h: H - 8 } };
        }
        const dh = 340;
        return { disk: { x: 4, y: 4, w: W - 8, h: dh }, side: { x: 4, y: dh + 12, w: W - 8, h: H - dh - 16 } };
      }

      function narrate() {
        let s;
        if (mode === 'incremental') {
          s = 'A = ' + A() + ', B = ' + B() + '. ' + (Math.abs(rpm) < 0.01 ? 'The shaft is still. ' : (rpm > 0 ? 'Turning **clockwise**: every edge of A comes a quarter-slot **before** the matching edge of B. ' : 'Turning **counterclockwise**: now **B leads A**. ')) +
            'The ×4 decoder counts every edge of both: ' + lines + ' slots → **' + 4 * lines + ' counts per turn**, ' + K.num(res(), 3) + '° each. Count ' + String(count()).replace('-', '−') + ' = ' + K.num(count() * res(), 4) + '°. Lose power and the count is gone — the shaft has to find home again.';
        } else {
          const e = absErr();
          s = 'The disk is in sector ' + trueSector() + '. The sensors read ' + K.bin(rawCode(), 4) + (code === 'gray' ? ', Gray code, which converts to ' + K.bin(decoded(), 4) + ' = ' + decoded() : ' = ' + decoded()) + '. ';
          s += e ? '**Wrong by ' + Math.abs(e) + ' sector' + (Math.abs(e) > 1 ? 's' : '') + '**: on this boundary several bits change at once, and slightly misaligned sensors do not switch together.' : misalign ? (code === 'gray' ? 'With Gray code only **one bit** changes between neighbors, so a misaligned sensor can only make the reading one step late — never wild.' : 'Correct here — park the disk right on a boundary such as 7 → 8 to see the problem.') : 'The position is known at power-up, with no counting.';
        }
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const L = layout();
        if (mode === 'incremental') drawIncremental(T, L);
        else drawAbsolute(T, L);
        if (mode === 'incremental') {
          roA.set(A() + ' ' + B());
          roC.set(String(count()));
          roP.set(K.num(count() * res(), 4) + '°');
          roR.set(K.num(res(), 3) + '° per count');
        } else {
          roA.set(K.bin(rawCode(), 4));
          roC.set(String(decoded()));
          roP.set(String(trueSector()));
          roR.set(absErr() ? 'error ' + absErr() : 'correct');
        }
        narrate();
      }

      function sample() {
        hist.push({ t: tNow, a: A(), b: B() });
        while (hist.length > 2 && hist[1].t < tNow - 2.05) hist.shift();
      }
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          const n = Math.max(1, Math.ceil(dt / 0.004));
          for (let i = 0; i < n; i++) {
            tNow += dt / n;
            theta += ((rpm * 360) / 60) * (dt / n);
            if (mode === 'incremental') sample();
          }
          if (Math.abs(rpm) > 0.01) ctx.emit(state());
        }
        draw();
      });
      sample();
      ctx.playbar(loop, { reset: () => { theta = 0; hist = []; tNow = 0; sample(); ctx.emit(state()); } });
      const segM = ctx.segmented({ label: 'Encoder', options: [['incremental', 'Incremental'], ['absolute', 'Absolute']], value: mode, onChange: (v) => { mode = v; sync(); changed(); } });
      const sR = ctx.slider({ label: 'Speed', min: -30, max: 30, step: 1, value: rpm, fmt: (v) => String(v).replace('-', '−') + ' rpm', onInput: (v) => { rpm = v; changed(); } });
      const gI = ctx.group('Incremental');
      const segL = ctx.segmented({ group: gI, label: 'Slots', options: [[12, '12'], [24, '24']], value: lines, onChange: (v) => { lines = Number(v); hist = []; sample(); changed(); } });
      ctx.button('One count back', () => { loop.pause(); theta = (count() - 1) * res() + res() / 2; tNow += 0.25; sample(); changed(); }, 'small', 'chevronLeft', gI);
      ctx.button('One count on', () => { loop.pause(); theta = (count() + 1) * res() + res() / 2; tNow += 0.25; sample(); changed(); }, 'small', 'chevron', gI);
      const gA = ctx.group('Absolute');
      const segC = ctx.segmented({ group: gA, label: 'Code on the disk', options: [['binary', 'Binary'], ['gray', 'Gray']], value: code, onChange: (v) => { code = v; changed(); } });
      const tMis = ctx.toggle({ group: gA, label: 'Misaligned sensors', value: misalign, onChange: (v) => { misalign = v; changed(); } });
      const sAng = ctx.slider({ group: gA, label: 'Disk angle', min: 0, max: 359.5, step: 0.5, value: wrap(theta), fmt: (v) => v.toFixed(1) + '°', onInput: (v) => { loop.pause(); theta = v; changed(); } });
      ctx.button('Park on the 7 → 8 boundary', () => { loop.pause(); rpm = 0; sR.set(0); theta = 360 - 180 - 0.6; sAng.set(wrap(theta)); changed(); }, 'small', 'target', gA);
      const roA = ctx.readout('Sensors');
      const roC = ctx.readout('Count / code', { color: 'var(--c-digital)' });
      const roP = ctx.readout('Position');
      const roR = ctx.readout('Resolution');
      function sync() {
        gI.style.display = mode === 'incremental' ? '' : 'none';
        gA.style.display = mode === 'absolute' ? '' : 'none';
        roA.label(mode === 'incremental' ? 'A B' : 'Raw code');
        roC.label(mode === 'incremental' ? 'Count' : 'Decoded');
        roP.label(mode === 'incremental' ? 'Angle' : 'True sector');
        roR.label(mode === 'incremental' ? 'Resolution' : 'Reading');
      }
      sync();

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        return {
          mode, rpm, angle: wrap(theta), lines, a: A(), b: B(), count: count(), resolution: res(), direction: rpm > 0 ? 'cw' : rpm < 0 ? 'ccw' : 'stopped',
          code, misalign, bits: readBits().join(''), rawCode: rawCode(), decoded: decoded(), sector: trueSector(), error: absErr(),
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.mode != null) { mode = p.mode === 'absolute' ? 'absolute' : 'incremental'; segM.set(mode); sync(); }
          if (p.rpm != null) { rpm = K.clamp(Number(p.rpm), -30, 30); sR.set(rpm); }
          if (p.lines != null) { lines = Number(p.lines) === 24 ? 24 : 12; segL.set(lines); }
          if (p.angle != null) {
            theta = Number(p.angle);
            sAng.set(wrap(theta));
            if (p.rpm == null) { rpm = 0; sR.set(0); }
          }
          if (p.code != null) { code = p.code === 'gray' ? 'gray' : 'binary'; segC.set(code); }
          if (p.misalign != null) { misalign = !!p.misalign; tMis.input.checked = misalign; }
          hist = [];
          sample();
          changed();
        },
        destroy() {},
      };
    },
  });
})();
