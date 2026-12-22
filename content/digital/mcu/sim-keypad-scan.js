/* Sim: keypad-scan (animation) — a microcontroller scanning a 4 × 4 key matrix.
 * Four pins drive the rows: one row at a time is pulled low, the others are left floating (inputs).
 * Four pins read the columns; each has an internal pull-up, so a column reads 1 unless a pressed key
 * joins it to the low row. Row number + low column = the key. Without a diode in series with every key,
 * three keys at the corners of a rectangle connect the fourth corner too: a "ghost" key appears.
 * Model: without diodes, a column is low if any path of pressed keys (in either direction, through
 * floating rows and other columns) reaches the driven row; with diodes, only a key on the driven row
 * itself can pull its column low.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const MK = EL.mcuKit;

  const LABELS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
  const STEP = 0.55; // seconds per row at 1×
  const HIST = 12; // row steps kept for the timing view

  EL.sim('keypad-scan', {
    title: 'Scanning a keypad matrix',
    kind: 'animation',
    category: 'digital',
    subcategory: 'microcontrollers',
    description:
      'Sixteen keys on eight pins: the microcontroller pulls one row low at a time and reads the four columns through pull-up resistors. A low column in the active row tells it which key is down. Press three keys in a rectangle to meet a ghost key.',
    howto:
      '* **Click keys** to press them (they stay down until you click again). The scan pulls rows R0–R3 low in turn; watch which column reads 0.\n' +
      '* The table under the keypad shows the column readings for each row: a 0 in row r, column c means key (r, c).\n' +
      '* Press **1, 2 and 5** together (three corners of a rectangle): the scan also finds **4**, a key nobody pressed. Turn on **Diodes on keys** to cure it.\n' +
      '* Use the speed menu on the play bar to scan faster — a real program scans all four rows in a few milliseconds.',
    defaults: { keys: '', diodes: false },
    create(root, params, ctx) {
      const pressed = new Array(16).fill(false);
      String(params.keys || '').split('').forEach((ch) => {
        const i = LABELS.indexOf(ch.toUpperCase());
        if (i >= 0) pressed[i] = true;
      });
      let diodes = !!params.diodes;
      let row = 0;
      let tStep = STEP * 0.6;
      let hist = []; // [{row, cols:[4]}]
      let frameSeen = new Set(); // keys found during the current scan of all four rows
      let lastFound = []; // keys found by the last complete scan
      let prevFound = [];
      let typed = '';
      let scans = 0;
      let hits = [];
      const say = K.narrator(ctx);

      /* ---------------------------------------------------------------- electrical model */
      function columns(r) {
        // returns [4] levels (1 = pulled up, 0 = pulled low by the driven row r)
        const low = [false, false, false, false];
        if (diodes) {
          for (let c = 0; c < 4; c++) low[c] = pressed[r * 4 + c];
        } else {
          // breadth-first search over rows/columns joined by pressed keys
          const seenR = [false, false, false, false], seenC = [false, false, false, false];
          const q = [['r', r]];
          seenR[r] = true;
          while (q.length) {
            const [kind, i] = q.shift();
            for (let j = 0; j < 4; j++) {
              if (kind === 'r' && pressed[i * 4 + j] && !seenC[j]) {
                seenC[j] = true;
                q.push(['c', j]);
              } else if (kind === 'c' && pressed[j * 4 + i] && !seenR[j]) {
                seenR[j] = true;
                q.push(['r', j]);
              }
            }
          }
          for (let c = 0; c < 4; c++) low[c] = seenC[c];
        }
        return low.map((l) => (l ? 0 : 1));
      }
      function stepRow() {
        const cols = columns(row);
        hist.push({ row, cols });
        if (hist.length > HIST) hist.shift();
        cols.forEach((v, c) => !v && frameSeen.add(row * 4 + c));
        row = (row + 1) % 4;
        if (row === 0) {
          // a complete scan: keys seen now and in the scan before count as pressed (simple debouncing)
          prevFound = lastFound;
          lastFound = Array.from(frameSeen).sort((a, b) => a - b);
          frameSeen = new Set();
          scans++;
          lastFound.forEach((k) => {
            if (prevFound.indexOf(k) < 0) typed = (typed + LABELS[k]).slice(-16);
          });
        }
      }
      // a ghost: reported by the last scan, not pressed, and still read as low by the matrix right now
      // (a key that was only just released is not a ghost; the next scan drops it)
      const ghosts = () => lastFound.filter((k) => !pressed[k] && columns(k >> 2)[k & 3] === 0);

      /* ---------------------------------------------------------------- canvas, loop, controls */
      const sizeFor = (W) => Math.min(62, Math.max(50, (W - 330) / 5.2));
      const heightFor = (W) => {
        const s = sizeFor(W);
        return 50 + 3.55 * s + 14 + 48 + 34 + 14 + 8 * 17 + 6 + 10;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      const loop = ctx.loop(frame);
      ctx.playbar(loop, {
        reset: () => {
          row = 0;
          tStep = 0;
          hist = [];
          frameSeen = new Set();
          lastFound = [];
          prevFound = [];
          typed = '';
          scans = 0;
        },
        stepDt: STEP,
      });
      const diTg = ctx.toggle({
        label: 'Diodes on keys',
        value: diodes,
        onChange: (v) => {
          diodes = v;
          changed();
        },
      });
      ctx.button('Release all keys', () => {
        pressed.fill(false);
        changed();
      });
      ctx.button('Clear typed text', () => {
        typed = '';
        changed();
      });
      const roRow = ctx.readout('Driven row');
      const roCols = ctx.readout('Columns read');
      const roKeys = ctx.readout('Keys found');
      function changed() {
        loop.redraw();
        emit();
      }

      function frame(dt) {
        if (dt > 0) {
          tStep += dt;
          while (tStep >= STEP) {
            tStep -= STEP;
            stepRow();
            emit();
          }
        }
        draw();
      }

      /* ---------------------------------------------------------------- drawing */
      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        hits = [];
        const s = sizeFor(W);
        const mx = 12, mw = 168;
        const kx0 = mx + mw + 64, ky0 = 50;
        const ky = (r) => ky0 + r * s, kx = (cc) => kx0 + cc * s;
        const yBus = (cc) => ky(3) + s * 0.55 + 14 + cc * 16;
        const cols = columns(row);
        const lvlCol = (v) => (v === 1 ? t.high : v === 0 ? t.digital : t.muted);
        // MCU box
        const mTop = ky0 - 32, mBot = yBus(3) + 18;
        K.panel(g, mx, mTop, mw, mBot - mTop, { r: 8, fill: K.rgba(t.panel, 0.95), stroke: t.ink, lw: 1.5 });
        D.label(g, 'Microcontroller', mx + 10, mTop + 14, { size: 12, bold: true, color: t.ink });
        // row pins (outputs): driven row low, others floating
        for (let r = 0; r < 4; r++) {
          const y = ky(r);
          const drv = r === row;
          const lvl = drv ? 0 : null;
          D.label(g, 'R' + r, mx + mw - 10, y, { align: 'right', size: 11.5, bold: true, mono: true, color: drv ? t.digital : t.ink });
          D.label(g, drv ? 'out 0' : 'input (Z)', mx + mw - 34, y, { align: 'right', size: 10, color: drv ? t.digital : t.muted });
          // row wire across the keypad
          D.wire(g, [[mx + mw, y], [kx(3) + s * 0.45, y]], { color: lvlCol(lvl), width: drv ? 3 : 1.6, dash: drv ? null : [5, 4] });
        }
        // column pins (inputs with pull-ups) and their wires
        const vddY = yBus(0) - 22;
        D.wire(g, [[mx + 27, vddY], [mx + 112, vddY]], { color: t.analog, width: 1.6 });
        D.label(g, '+V', mx + 6, vddY, { size: 10.5, bold: true, color: t.analog });
        for (let cc = 0; cc < 4; cc++) {
          const y = yBus(cc);
          const v = cols[cc];
          // column wire: up through the keypad, down to the bus, left into the MCU
          D.wire(g, [[kx(cc), ky0 - s * 0.45], [kx(cc), y], [mx + mw, y]], { color: lvlCol(v), width: v === 0 ? 3 : 1.8 });
          D.label(g, 'C' + cc, mx + mw - 10, y, { align: 'right', size: 11.5, bold: true, mono: true, color: v === 0 ? t.digital : t.ink });
          D.label(g, 'in ' + v, mx + mw - 34, y, { align: 'right', size: 10, mono: true, color: v === 0 ? t.digital : t.high });
          // pull-up resistor inside the MCU
          const px = mx + 30 + cc * 22;
          g.save();
          g.strokeStyle = t.analog;
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(px, vddY);
          g.lineTo(px, vddY + 3);
          g.stroke();
          g.strokeRect(px - 3.5, vddY + 3, 7, 12);
          g.beginPath();
          g.moveTo(px, vddY + 15);
          g.lineTo(px, y);
          g.lineTo(mx + mw - 64, y);
          g.stroke();
          g.fillStyle = t.analog;
          g.beginPath();
          g.arc(px, y, 2.4, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        D.label(g, 'pull-ups', mx + 118, vddY, { size: 10, color: t.analog });
        // keys
        const found = new Set(lastFound);
        for (let r = 0; r < 4; r++)
          for (let cc = 0; cc < 4; cc++) {
            const i = r * 4 + cc;
            const x = kx(cc), y = ky(r);
            const ks = s * 0.62;
            const on = pressed[i];
            const live = on && r === row && cols[cc] === 0;
            const ghost = found.has(i) && !on;
            K.panel(g, x - ks / 2, y - ks / 2, ks, ks, { r: 7, fill: t.simBg, stroke: false });
            K.panel(g, x - ks / 2, y - ks / 2, ks, ks, {
              r: 7,
              fill: on ? K.rgba(t.digital, t.dark ? 0.4 : 0.22) : ghost ? K.rgba(t.bad, t.dark ? 0.3 : 0.15) : K.rgba(t.simBg, 0.96),
              stroke: live ? t.digital : ghost ? t.bad : on ? t.digital : t.line,
              lw: live || ghost ? 2.4 : 1.3,
              dash: ghost ? [4, 3] : null,
            });
            D.label(g, LABELS[i], x, y + 0.5, { align: 'center', size: Math.round(s * 0.3), bold: true, mono: true, color: on ? t.digital : ghost ? t.bad : t.ink });
            if (on && diodes) {
              // a little diode mark in the key's corner
              const dx = x + ks / 2 - 9, dy = y - ks / 2 + 8;
              g.save();
              g.fillStyle = t.ink;
              g.beginPath();
              g.moveTo(dx - 4, dy - 3.5);
              g.lineTo(dx + 3, dy);
              g.lineTo(dx - 4, dy + 3.5);
              g.closePath();
              g.fill();
              g.fillRect(dx + 3, dy - 3.5, 1.5, 7);
              g.restore();
            }
            if (ghost) D.label(g, 'ghost', x, y + ks / 2 + 8, { align: 'center', size: 9.5, bold: true, color: t.bad, bg: t.simBg, pad: 1 });
            hits.push({ x: x - ks / 2, y: y - ks / 2, w: ks, h: ks, i });
          }
        D.label(g, 'Click keys to press / release', kx0 - s * 0.45, 14, { size: 10.5, color: t.muted });
        // the software's view, right of the keypad (or under it on narrow canvases)
        const ix = kx(3) + s * 0.5 + 24;
        const wide = W - ix > 170;
        const iy = wide ? ky0 - 20 : yBus(3) + 30;
        const iw = wide ? W - 12 - ix : 0;
        if (wide) {
          K.panel(g, ix, iy, iw, ky(3) - iy + s * 0.4, { r: 8, fill: K.rgba(t.panel, 0.7), dash: [4, 3] });
          D.label(g, 'What the program sees', ix + 10, iy + 15, { size: 11.5, bold: true, color: t.muted });
          D.label(g, 'row ' + row + ' low → columns ' + cols.join(''), ix + 10, iy + 40, { size: 11.5, mono: true, raw: true, color: t.ink });
          const here = cols.map((v, cc) => (v === 0 ? LABELS[row * 4 + cc] : null)).filter((x) => x);
          D.label(g, here.length ? 'key' + (here.length > 1 ? 's ' : ' ') + here.join(' ') + ' in this row' : 'no key in this row', ix + 10, iy + 60, { size: 11.5, bold: true, color: here.length ? t.digital : t.muted });
          D.label(g, 'last full scan:', ix + 10, iy + 90, { size: 10.5, color: t.muted });
          D.label(g, lastFound.length ? lastFound.map((k) => LABELS[k]).join(' ') : '—', ix + 10, iy + 110, { size: 14, bold: true, mono: true, raw: true, color: ghosts().length ? t.bad : t.ink });
          D.label(g, 'typed:', ix + 10, iy + 140, { size: 10.5, color: t.muted });
          D.label(g, typed || '—', ix + 10, iy + 160, { size: 14, bold: true, mono: true, raw: true, color: t.ink });
          if (ghosts().length) D.label(g, 'ghost: ' + ghosts().map((k) => LABELS[k]).join(' '), ix + 10, iy + 190, { size: 11.5, bold: true, color: t.bad });
        }
        drawScanTable(t, W, wide ? yBus(3) + 34 : yBus(3) + 34);
        roRow.set('R' + row);
        roCols.set(cols.join(''));
        roKeys.set(lastFound.length ? lastFound.map((k) => LABELS[k]).join(' ') : 'none');
        narrate(cols);
      }

      function drawScanTable(t, W, y0) {
        // timing view of the last row steps: R0–R3 and C0–C3
        const LW = 40, x0 = 12 + LW, x1 = W - 12;
        const n = HIST;
        const sw = (x1 - x0) / n;
        const rh = 14;
        D.label(g, 'Last ' + n + ' scan steps (newest on the right)', 12, y0, { size: 10.5, bold: true, color: t.muted });
        const steps = hist.slice(-n);
        const off = n - steps.length;
        const names = ['R0', 'R1', 'R2', 'R3', 'C0', 'C1', 'C2', 'C3'];
        names.forEach((nm, k) => {
          const y = y0 + 14 + k * (rh + 3) + (k >= 4 ? 6 : 0);
          D.label(g, nm, 12, y + rh / 2, { size: 10.5, bold: true, mono: true, color: k < 4 ? t.ink : t.ink });
          steps.forEach((st, i) => {
            const x = x0 + (off + i) * sw;
            let v;
            if (k < 4) v = st.row === k ? 0 : null;
            else v = st.cols[k - 4];
            g.save();
            if (v === 0) {
              g.fillStyle = K.rgba(t.digital, t.dark ? 0.55 : 0.4);
              g.fillRect(x + 1, y, sw - 2, rh);
            } else if (v === 1) {
              g.fillStyle = K.rgba(t.high, t.dark ? 0.22 : 0.14);
              g.fillRect(x + 1, y, sw - 2, rh);
            } else {
              g.strokeStyle = K.rgba(t.muted, 0.5);
              g.setLineDash([3, 3]);
              g.beginPath();
              g.moveTo(x + 2, y + rh / 2);
              g.lineTo(x + sw - 2, y + rh / 2);
              g.stroke();
            }
            g.restore();
            if (v === 0 || v === 1) D.label(g, String(v), x + sw / 2, y + rh / 2 + 0.5, { align: 'center', size: 9.5, bold: v === 0, mono: true, color: v === 0 ? t.ink : t.muted });
          });
        });
      }

      function narrate(cols) {
        const g1 = ghosts();
        let s;
        if (g1.length) s = 'The scan reports **' + g1.map((k) => LABELS[k]).join(', ') + '** although nobody pressed ' + (g1.length > 1 ? 'them' : 'it') + ': current finds a way around through three pressed keys, so a column goes low in a row it should not. Diodes in series with the keys block that back-path.';
        else if (pressed.every((p) => !p)) s = 'Row **R' + row + '** is pulled low; the other rows float. No key is down, so the pull-ups keep every column at 1. Click a key.';
        else {
          const low = cols.map((v, cc) => (v === 0 ? cc : -1)).filter((x) => x >= 0);
          s = low.length
            ? 'Row **R' + row + '** is low and column' + (low.length > 1 ? 's ' : ' ') + low.map((cc) => '**C' + cc + '**').join(', ') + ' read 0: key' + (low.length > 1 ? 's ' : ' ') + low.map((cc) => '**' + LABELS[row * 4 + cc] + '**').join(', ') + '. Row and column together give the key.'
            : 'Row **R' + row + '** is low, but no pressed key sits in this row, so all columns read 1.';
        }
        say(s);
      }

      /* ---------------------------------------------------------------- input */
      c.cv.addEventListener('pointerdown', (e) => {
        const r = MK.hit(hits, c.pos(e));
        if (!r) return;
        pressed[r.i] = !pressed[r.i];
        changed();
      });
      MK.hover(c, () => hits);

      /* ---------------------------------------------------------------- state */
      function state() {
        const cols = columns(row);
        return {
          row, cols: cols.join(''), diodes,
          pressed: pressed.map((p, i) => (p ? LABELS[i] : '')).join(''),
          found: lastFound.map((k) => LABELS[k]).join(''),
          ghosts: ghosts().map((k) => LABELS[k]).join(''),
          typed, scans,
        };
      }
      const emit = () => ctx.emit(state());
      emit();

      return {
        state,
        set(p) {
          if (!p) return;
          if (p.keys != null) {
            pressed.fill(false);
            String(p.keys).split('').forEach((ch) => {
              const i = LABELS.indexOf(ch.toUpperCase());
              if (i >= 0) pressed[i] = true;
            });
          }
          if (p.diodes != null) {
            diodes = !!p.diodes;
            diTg.input.checked = diodes;
          }
          if (p.scan) {
            // run whole scans at once (for labs and tests)
            for (let k = 0; k < 4 * Number(p.scan); k++) stepRow();
          }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
