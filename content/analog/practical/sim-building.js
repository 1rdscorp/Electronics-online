/* Practical electronics — building sims.
 *   breadboard-explorer (interactive) a solderless breadboard with its hidden metal strips: click a hole to
 *                       light every hole joined to it, or probe two holes for continuity; four small LED
 *                       circuits each hide one classic wiring mistake
 *   solder-joint        (animation) a through-hole joint in cross-section: heat, wetting and the fillet of a
 *                       good joint against a cold joint, too much and too little solder
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.practicalKit;
  const TAU = Math.PI * 2;

  /* ====================================================================== breadboard-explorer */
  const COLS = 30;
  const ROWS = 'abcdefghij';
  const P = 24; // hole pitch in the virtual drawing
  const X0 = 150;
  const colX = (c) => X0 + (c - 1) * P;
  const ROWY = { rp: 58, rn: 82, a: 124, b: 148, c: 172, d: 196, e: 220, f: 268, g: 292, h: 316, i: 340, j: 364, Rp: 406, Rn: 430 };
  const RAILS = ['rp', 'rn', 'Rp', 'Rn'];
  const railHole = (c) => c % 6 !== 0;

  /** Every hole id: 'a12', 'rp7' … */
  function allHoles() {
    const out = [];
    for (let c = 1; c <= COLS; c++) {
      for (const r of ROWS) out.push({ id: r + c, r, c, x: colX(c), y: ROWY[r] });
      RAILS.forEach((r) => railHole(c) && out.push({ id: r + c, r, c, x: colX(c), y: ROWY[r] }));
    }
    return out;
  }
  const HOLES = allHoles();
  const HOLE = {};
  HOLES.forEach((h) => (HOLE[h.id] = h));

  /** The metal strip a hole belongs to. Rails may be split in the middle (columns 1–15 and 16–30). */
  function strip(h, split) {
    if (RAILS.includes(h.r)) return h.r + (split ? (h.c <= 15 ? 'L' : 'R') : '');
    return ('abcde'.includes(h.r) ? 'T' : 'B') + h.c;
  }

  /* The circuits: a 5 V supply, a 330 Ω resistor and a red LED. Each lists its wires (zero-ohm jumpers), the
   * resistor's and the LED's holes (anode first), whether the rails are split, and what is wrong. */
  const BASE_WIRES = [
    { a: 'rp5', b: 'a5', col: 'red' },
    { a: 'rp28', b: 'Rp28', col: 'red' },
    { a: 'rn29', b: 'Rn29', col: 'black' },
  ];
  const CIRCUITS = {
    ok: {
      name: 'Working LED circuit',
      wires: BASE_WIRES.concat([{ a: 'b13', b: 'rn13', col: 'black' }]),
      R: ['c5', 'c10'], LED: ['d10', 'd13'], split: false,
      fault: 'Nothing is wrong: the current runs + rail → red jumper → strip 5 → resistor → strip 10 → LED → strip 13 → black jumper → − rail.',
    },
    strip: {
      name: 'Circuit 1: the LED stays dark',
      wires: BASE_WIRES.concat([{ a: 'b13', b: 'rn13', col: 'black' }]),
      R: ['c5', 'c10'], LED: ['d13', 'e13'], split: false,
      fault: 'Both legs of the LED are in strip 13, so its own strip shorts it out, and nothing reaches strip 10 from the resistor’s far end. Turn the LED so its legs sit in two different strips (10 and 13).',
    },
    channel: {
      name: 'Circuit 2: the LED stays dark',
      wires: BASE_WIRES.concat([{ a: 'h13', b: 'Rn13', col: 'black' }]),
      R: ['c5', 'c10'], LED: ['g10', 'g13'], split: false,
      fault: 'The resistor ends in strip 10 of the top half (rows a–e), but the LED’s anode is in strip 10 of the bottom half (rows f–j). The centre channel separates the two halves: nothing joins them.',
    },
    split: {
      name: 'Circuit 3: the LED stays dark',
      wires: [{ a: 'rp5', b: 'a5', col: 'red' }, { a: 'b13', b: 'rn20', col: 'black' }],
      R: ['c5', 'c10'], LED: ['d10', 'd13'], split: true,
      fault: 'This board’s rails are split in the middle. The supply’s − lead goes into the left half of the − rail (column 3) but the LED’s return jumper lands in the right half (column 20). Bridge the gap with a short jumper, or move the jumper to the left half.',
    },
    reversed: {
      name: 'Circuit 4: the LED stays dark',
      wires: BASE_WIRES.concat([{ a: 'b13', b: 'rn13', col: 'black' }]),
      R: ['c5', 'c10'], LED: ['d13', 'd10'], split: false,
      fault: 'Every connection is right, but the LED is in backwards: its anode (the longer leg, away from the flat on the rim) is in strip 13 and faces the − rail. A diode blocks current that way.',
    },
  };
  const SUPPLY = { plus: 'rp2', minus: 'rn3' };

  function netsFor(cir) {
    const parent = {};
    const find = (x) => (parent[x] == null || parent[x] === x ? (parent[x] = x) : (parent[x] = find(parent[x])));
    const union = (a, b) => (parent[find(a)] = find(b));
    const sOf = (id) => strip(HOLE[id], cir.split);
    cir.wires.forEach((w) => union(sOf(w.a), sOf(w.b)));
    return { net: (id) => find(sOf(id)), sOf };
  }
  function analyse(cir) {
    const N = netsFor(cir);
    const P = N.net(SUPPLY.plus), G = N.net(SUPPLY.minus);
    const r1 = N.net(cir.R[0]), r2 = N.net(cir.R[1]);
    const a = N.net(cir.LED[0]), k = N.net(cir.LED[1]);
    let lit = false;
    if (a !== k && P !== G) {
      if ((r1 === P && r2 === a && k === G) || (r2 === P && r1 === a && k === G)) lit = true;
      if ((r1 === G && r2 === k && a === P) || (r2 === G && r1 === k && a === P)) lit = true;
    }
    const I = lit ? (5 - 2) / 330 : 0;
    return { lit, I, N };
  }

  EL.sim('breadboard-explorer', {
    title: 'Breadboard explorer: what is connected to what?',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'practical',
    description: 'A solderless breadboard hides rows of spring clips under its holes. Click a hole to light every hole joined to it, see the hidden strips, and use a continuity probe to find the one wiring mistake in each little LED circuit.',
    howto:
      '* **Click any hole**: every hole joined to it by the metal strips and the jumper wires lights up.\n' +
      '* **X-ray** shows the metal strips under the plastic: five holes in each half-column, and long rails along the edges.\n' +
      '* **Continuity probe**: click one hole, then another. The probe beeps if metal joins them (it ignores the resistor and the LED, as a real continuity tester mostly does).\n' +
      '* Circuits 1–4 each hide one classic mistake that keeps the LED dark. Find it, then use **Show the fault** to check.',
    defaults: { circuit: 'ok', xray: false, mode: 'net' },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 470, maxHeight: 500 });
      const g = c.g;
      let circuit = CIRCUITS[params.circuit] ? params.circuit : 'ok';
      let xray = !!params.xray;
      let mode = params.mode === 'probe' ? 'probe' : 'net';
      let sel = params.hole && HOLE[params.hole] ? params.hole : null;
      let probeA = null, probeB = null;
      let showFault = false;
      let hover = null;
      let lastNote = '';
      let fitInfo = K.fit(c, 900, 470);
      const cir = () => CIRCUITS[circuit];

      function wireColor(T, col) {
        return col === 'red' ? '#d23b3b' : col === 'black' ? (T.dark ? '#9aa3b5' : '#2a2e36') : col === 'blue' ? '#3069d0' : '#e2a21a';
      }
      function drawBoard(T, an) {
        const C = cir();
        const N = an.N;
        const net = sel ? N.net(sel) : null;
        // board
        g.save();
        D.roundRect(g, X0 - 34, 30, COLS * P + 44, 422, 12);
        g.fillStyle = T.dark ? '#d9d6cc' : '#f4f1e8';
        g.fill();
        g.strokeStyle = T.dark ? '#8e8a7e' : '#c9c3b2';
        g.lineWidth = 1.5;
        g.stroke();
        // centre channel
        g.fillStyle = T.dark ? '#bdb9ad' : '#e2ddcf';
        g.fillRect(X0 - 34, 236, COLS * P + 44, 16);
        // rail stripes
        const stripe = (y, col, split) => {
          g.strokeStyle = col;
          g.lineWidth = 2;
          g.beginPath();
          if (split) {
            g.moveTo(colX(1) - 6, y);
            g.lineTo(colX(15) + 6, y);
            g.moveTo(colX(16) - 6, y);
            g.lineTo(colX(30) + 6, y);
          } else {
            g.moveTo(colX(1) - 6, y);
            g.lineTo(colX(30) + 6, y);
          }
          g.stroke();
        };
        stripe(44, '#d23b3b', C.split);
        stripe(96, '#3069d0', C.split);
        stripe(392, '#d23b3b', C.split);
        stripe(444, '#3069d0', C.split);
        g.restore();
        const lab = (s, x, y, o) => D.label(g, s, x, y, Object.assign({ size: 10, color: '#6b6656', align: 'center', mono: true }, o || {}));
        lab('+', X0 - 22, ROWY.rp, { color: '#d23b3b', size: 14, bold: true });
        lab('−', X0 - 22, ROWY.rn, { color: '#3069d0', size: 14, bold: true });
        lab('+', X0 - 22, ROWY.Rp, { color: '#d23b3b', size: 14, bold: true });
        lab('−', X0 - 22, ROWY.Rn, { color: '#3069d0', size: 14, bold: true });
        for (const r of ROWS) lab(r, X0 - 22, ROWY[r]);
        [1, 5, 10, 15, 20, 25, 30].forEach((col) => {
          lab(String(col), colX(col), 108);
          lab(String(col), colX(col), 380);
        });
        // x-ray: the metal strips under the holes
        if (xray) {
          g.save();
          g.fillStyle = 'rgba(150,155,165,0.55)';
          for (let col = 1; col <= COLS; col++) {
            D.roundRect(g, colX(col) - 6, ROWY.a - 9, 12, ROWY.e - ROWY.a + 18, 4);
            g.fill();
            D.roundRect(g, colX(col) - 6, ROWY.f - 9, 12, ROWY.j - ROWY.f + 18, 4);
            g.fill();
          }
          RAILS.forEach((r) => {
            if (C.split) {
              D.roundRect(g, colX(1) - 8, ROWY[r] - 6, colX(15) - colX(1) + 16, 12, 4);
              g.fill();
              D.roundRect(g, colX(16) - 8, ROWY[r] - 6, colX(30) - colX(16) + 16, 12, 4);
              g.fill();
            } else {
              D.roundRect(g, colX(1) - 8, ROWY[r] - 6, colX(30) - colX(1) + 16, 12, 4);
              g.fill();
            }
          });
          g.restore();
        }
        // holes
        HOLES.forEach((h) => {
          const n = N.net(h.id);
          const lit = net && n === net;
          g.save();
          if (lit) {
            g.fillStyle = K.alpha(T.accent, 0.35);
            g.beginPath();
            g.arc(h.x, h.y, 10, 0, TAU);
            g.fill();
          }
          g.fillStyle = lit ? T.accent : '#3b3a36';
          g.fillRect(h.x - 3.5, h.y - 3.5, 7, 7);
          if (hover === h.id) {
            g.strokeStyle = T.accent;
            g.lineWidth = 1.5;
            g.strokeRect(h.x - 7, h.y - 7, 14, 14);
          }
          g.restore();
        });
        // the supply and its leads
        g.save();
        D.roundRect(g, 14, 40, 76, 58, 8);
        g.fillStyle = T.dark ? '#2c3445' : '#dfe5ee';
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        D.label(g, '5 V', 52, 60, { size: 14, bold: true, color: T.ink, align: 'center' });
        D.label(g, 'supply', 52, 80, { size: 10.5, color: T.muted, align: 'center' });
        drawJumper(T, [74, 98], HOLE[SUPPLY.plus], 'red', 18);
        drawJumper(T, [62, 98], HOLE[SUPPLY.minus], 'black', 26);
        // jumpers
        C.wires.forEach((w) => drawJumper(T, HOLE[w.a], HOLE[w.b], w.col));
        drawResistor(T, HOLE[C.R[0]], HOLE[C.R[1]]);
        drawLED(T, HOLE[C.LED[0]], HOLE[C.LED[1]], an.lit);
        // probes
        [[probeA, T.bad, 'A'], [probeB, T.ink, 'B']].forEach(([id, col, s]) => {
          if (!id) return;
          const h = HOLE[id];
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(h.x, h.y, 9, 0, TAU);
          g.stroke();
          g.restore();
          K.tag(g, s, h.x + 12, h.y - 12, { size: 11, bold: true, color: col });
        });
        if (showFault && circuit !== 'ok') {
          const pts = faultSpot();
          pts.forEach((p) => {
            g.save();
            g.strokeStyle = T.bad;
            g.lineWidth = 2.5;
            g.setLineDash([5, 3]);
            g.beginPath();
            g.ellipse(p[0], p[1], p[2], p[3], 0, 0, TAU);
            g.stroke();
            g.restore();
          });
        }
      }
      function faultSpot() {
        if (circuit === 'strip') return [[colX(13), (ROWY.d + ROWY.e) / 2, 20, 26]];
        if (circuit === 'channel') return [[colX(10), (ROWY.c + ROWY.g) / 2, 22, 70]];
        if (circuit === 'split') return [[(colX(15) + colX(16)) / 2, ROWY.rn - 4, 26, 26]];
        return [[(colX(10) + colX(13)) / 2, ROWY.d, 52, 20]];
      }
      function drawJumper(T, a, b, col, lift) {
        const ax = Array.isArray(a) ? a[0] : a.x, ay = Array.isArray(a) ? a[1] : a.y;
        const bx = b.x, by = b.y;
        const d = Math.hypot(bx - ax, by - ay);
        const mx = (ax + bx) / 2, my = (ay + by) / 2 - (lift || Math.min(30, 8 + d * 0.18));
        g.save();
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(0,0,0,0.25)';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(ax, ay);
        g.quadraticCurveTo(mx, my, bx, by);
        g.stroke();
        g.strokeStyle = wireColor(T, col);
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(ax, ay);
        g.quadraticCurveTo(mx, my, bx, by);
        g.stroke();
        g.fillStyle = '#b9bcc2';
        [[ax, ay], [bx, by]].forEach((p) => {
          if (!Array.isArray(a) || p[0] !== ax) {
            g.beginPath();
            g.arc(p[0], p[1], 2.6, 0, TAU);
            g.fill();
          }
        });
        g.restore();
      }
      function drawResistor(T, a, b) {
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const L = Math.hypot(b.x - a.x, b.y - a.y);
        g.save();
        g.translate(a.x, a.y);
        g.rotate(ang);
        g.strokeStyle = '#a7abb2';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(L, 0);
        g.stroke();
        const bw = Math.min(58, L - 26);
        const x1 = (L - bw) / 2;
        D.roundRect(g, x1, -8, bw, 16, 7);
        g.fillStyle = '#e7cf9f';
        g.fill();
        g.strokeStyle = '#b49a64';
        g.lineWidth = 1;
        g.stroke();
        ['#e0702a', '#e0702a', '#8a4b1c', '#c9a227'].forEach((col, i) => {
          g.fillStyle = col;
          g.fillRect(x1 + 10 + i * 9 + (i === 3 ? 8 : 0), -8, 4, 16);
        });
        g.restore();
        K.tag(g, '330 Ω', (a.x + b.x) / 2, Math.min(a.y, b.y) - 16, { size: 10.5, color: T.ink, align: 'center' });
      }
      function drawLED(T, an, ca, lit) {
        // legs from the holes to the body, the body between them, the flat (cathode) side marked
        const mx = (an.x + ca.x) / 2, my = (an.y + ca.y) / 2;
        const vertical = Math.abs(an.x - ca.x) < 1;
        const bx = vertical ? mx + 26 : mx, by = vertical ? my : my - 26;
        g.save();
        g.strokeStyle = '#a7abb2';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(an.x, an.y);
        g.lineTo(bx + (vertical ? 0 : -4), by + (vertical ? -4 : 0));
        g.moveTo(ca.x, ca.y);
        g.lineTo(bx + (vertical ? 0 : 4), by + (vertical ? 4 : 0));
        g.stroke();
        if (lit) {
          const gr = g.createRadialGradient(bx, by, 2, bx, by, 34);
          gr.addColorStop(0, 'rgba(255,80,60,0.85)');
          gr.addColorStop(1, 'rgba(255,80,60,0)');
          g.fillStyle = gr;
          g.beginPath();
          g.arc(bx, by, 34, 0, TAU);
          g.fill();
        }
        g.fillStyle = lit ? '#ff5a46' : '#9c2b25';
        g.strokeStyle = '#6d1a16';
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(bx, by, 11, 0, TAU);
        g.fill();
        g.stroke();
        // the flat on the cathode side
        const ca2 = Math.atan2(ca.y - an.y, ca.x - an.x);
        g.strokeStyle = '#2c0a08';
        g.lineWidth = 2.2;
        g.beginPath();
        const fx = bx + Math.cos(ca2) * 11, fy = by + Math.sin(ca2) * 11;
        g.moveTo(fx - Math.sin(ca2) * 7, fy + Math.cos(ca2) * 7);
        g.lineTo(fx + Math.sin(ca2) * 7, fy - Math.cos(ca2) * 7);
        g.stroke();
        g.restore();
        K.tag(g, lit ? 'LED on' : 'LED off', bx + (vertical ? 18 : 0), by - (vertical ? 0 : 22), { size: 10.5, bold: true, color: lit ? T.bad : T.muted, align: vertical ? 'left' : 'center' });
      }

      function narrate(an) {
        let md;
        if (mode === 'probe') {
          if (probeA && probeB) {
            const on = an.N.net(probeA) === an.N.net(probeB);
            md = on ? '**Beep.** Metal joins ' + probeA + ' and ' + probeB + ': a strip, a rail or a jumper wire. ' : '**No beep.** Nothing but plastic (or a resistor or LED) lies between ' + probeA + ' and ' + probeB + '. ';
          } else md = probeA ? 'Probe A is on **' + probeA + '**. Click a second hole for probe B.' : 'Click a hole for probe A.';
        } else if (sel) {
          const n = HOLES.filter((h) => an.N.net(h.id) === an.N.net(sel)).length;
          md = 'Hole **' + sel + '** is joined to ' + (n - 1) + ' other holes. ' + (RAILS.includes(HOLE[sel].r) ? 'Rails run along the board' + (cir().split ? ', but on this board each rail stops in the middle' : '') + '.' : 'Each strip joins the five holes of one half-column; the channel separates the halves.');
        } else md = 'Click any hole to see what it is joined to. ' + (an.lit ? 'The LED is on: about ' + EL.util.fmt(an.I, 'A') + ' flows.' : 'The LED is dark: something in this circuit is wired wrongly.');
        if (showFault) md += '\n\n' + (circuit === 'ok' ? '' : '**The fault:** ') + cir().fault;
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame() {
        const T = ctx.theme();
        const an = analyse(cir());
        fitInfo = K.fit(c, 900, 470);
        c.clear();
        g.save();
        g.translate(fitInfo.ox, fitInfo.oy);
        g.scale(fitInfo.s, fitInfo.s);
        drawBoard(T, an);
        g.restore();
        roLED.set(an.lit ? 'Lit' : 'Dark');
        roC.set(probeA && probeB ? (an.N.net(probeA) === an.N.net(probeB) ? 'Beep (connected)' : 'Open') : '—');
        narrate(an);
        ctx.emit(state());
      }
      const loop = ctx.loop(() => frame(), { autoplay: false });

      function holeAt(e) {
        const p = fitInfo.toV(c.pos(e));
        let best = null, bd = 13;
        HOLES.forEach((h) => {
          const d = Math.hypot(h.x - p.x, h.y - p.y);
          if (d < bd) { bd = d; best = h.id; }
        });
        return best;
      }
      function pick(id) {
        if (!id) return;
        if (mode === 'probe') {
          if (!probeA || probeB) { probeA = id; probeB = null; }
          else probeB = id;
          sel = id;
        } else sel = sel === id ? null : id;
        loop.redraw();
      }
      c.cv.style.cursor = 'pointer';
      c.cv.addEventListener('pointerdown', (e) => pick(holeAt(e)));
      c.cv.addEventListener('pointermove', (e) => {
        const h = holeAt(e);
        if (h !== hover) { hover = h; loop.redraw(); }
      });
      c.cv.addEventListener('pointerleave', () => { hover = null; loop.redraw(); });

      const selC = ctx.select({ label: 'Circuit', options: Object.keys(CIRCUITS).map((k) => [k, CIRCUITS[k].name]), value: circuit, onChange: (v) => { circuit = v; showFault = false; tgF.input.checked = false; loop.redraw(); } });
      const segM = ctx.segmented({ label: 'Click to', options: [['net', 'Show connections'], ['probe', 'Continuity probe']], value: mode, onChange: (v) => { mode = v; probeA = probeB = null; loop.redraw(); } });
      const tgX = ctx.toggle({ label: 'X-ray: show the metal strips', value: xray, onChange: (v) => { xray = v; loop.redraw(); } });
      const tgF = ctx.toggle({ label: 'Show the fault', value: false, onChange: (v) => { showFault = v; loop.redraw(); } });
      ctx.button('Clear', () => { sel = probeA = probeB = null; loop.redraw(); }, 'small ghost', 'reset');
      const roLED = ctx.readout('LED', { big: true });
      const roC = ctx.readout('Continuity');

      function state() {
        const an = analyse(cir());
        const N = an.N;
        return {
          circuit, xray, mode, split: cir().split, selected: sel,
          netSize: sel ? HOLES.filter((h) => N.net(h.id) === N.net(sel)).length : 0,
          ledOn: an.lit, I: an.I, probeA, probeB,
          continuity: probeA && probeB ? N.net(probeA) === N.net(probeB) : null,
          showFault,
        };
      }
      return {
        state,
        set(p) {
          if (p.circuit && CIRCUITS[p.circuit]) { circuit = p.circuit; selC.input.value = circuit; }
          if (p.mode) { mode = p.mode === 'probe' ? 'probe' : 'net'; segM.set(mode); probeA = probeB = null; }
          if (p.xray != null) { xray = !!p.xray; tgX.input.checked = xray; }
          if (p.showFault != null) { showFault = !!p.showFault; tgF.input.checked = showFault; }
          if (p.hole !== undefined) { if (p.hole === null) sel = null; else if (HOLE[p.hole]) pick(p.hole); }
          if (p.probe && Array.isArray(p.probe)) { mode = 'probe'; segM.set('probe'); probeA = HOLE[p.probe[0]] ? p.probe[0] : null; probeB = HOLE[p.probe[1]] ? p.probe[1] : null; sel = probeB || probeA; }
          loop.redraw();
        },
        destroy() {},
      };
    },
  });

  /* ====================================================================== solder-joint */
  const TECH = {
    good: 'Good: heat pad and lead, feed solder into the joint',
    cold: 'Cold joint: solder melted on the iron, dabbed on',
    blob: 'Too much solder',
    starved: 'Too little solder',
  };
  const SOLDERS = {
    leaded: { name: '63/37 tin-lead', melt: 183, iron: 330 },
    free: { name: 'SAC305 lead-free', melt: 219, iron: 360 },
  };
  EL.sim('solder-joint', {
    title: 'Soldering a through-hole joint: wetting and the fillet',
    kind: 'animation',
    category: 'analog',
    subcategory: 'practical',
    description: 'A cross-section of a component lead in a plated hole. Watch the iron heat the pad and the lead, the flux clean them, and molten solder wet both and draw itself into a smooth concave fillet, and compare a cold joint, too much and too little solder.',
    howto:
      '* Press **play**. The joint takes about four seconds, as at a real bench.\n' +
      '* The graph shows the temperature of the **pad** and the **lead**. Solder only wets metal that is above its melting point.\n' +
      '* Choose a **technique** to see the joint a mistake gives you.\n' +
      '* Switch the **solder** between tin-lead and lead-free: lead-free melts about 35 °C higher and needs a hotter iron.',
    defaults: { technique: 'good', solder: 'leaded' },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 420, maxHeight: 470 });
      const g = c.g;
      let tech = TECH[params.technique] ? params.technique : 'good';
      let sol = SOLDERS[params.solder] ? params.solder : 'leaded';
      const TEND = 6.5;
      let lastNote = '';

      /** Phase times (s): iron on, solder in, solder off, iron off. */
      const PH = { ironOn: 0.3, solderIn: 1.5, solderOut: 2.8, ironOff: 3.3 };
      function temps(t) {
        // first-order heating toward the iron temperature while it touches; cooling afterwards
        const S = SOLDERS[sol];
        const room = 25;
        const touchPad = tech !== 'cold';
        const heatT = (T0, tau, t1, t2, Tinf) => {
          let T = T0;
          if (t > t1) T = Tinf + (T0 - Tinf) * Math.exp(-(Math.min(t, t2) - t1) / tau);
          if (t > t2) T = room + (T - room) * Math.exp(-(t - t2) / 1.4);
          return T;
        };
        const iron = S.iron;
        const lead = heatT(room, 0.45, PH.ironOn, PH.ironOff, iron * 0.93);
        const pad = touchPad ? heatT(room, 0.7, PH.ironOn, PH.ironOff, iron * 0.88) : heatT(room, 2.6, PH.ironOn, PH.ironOff, iron * 0.55);
        return { lead, pad, melt: S.melt };
      }
      /** How much solder has gone in (0…1 of this technique's final amount). */
      function fed(t) {
        if (t < PH.solderIn) return 0;
        return K.clamp((t - PH.solderIn) / (PH.solderOut - PH.solderIn), 0, 1);
      }

      function drawJoint(T, B, t) {
        const S = SOLDERS[sol];
        const th = temps(t);
        const f = fed(t);
        const cx = B.x + B.w / 2;
        const top = B.y + 200; // top surface of the board (solder side)
        const thick = 44;
        const holeW = 36, padW = 52, cu = 5;
        // the board
        g.save();
        g.fillStyle = T.dark ? '#3c5a3a' : '#7da36f';
        g.fillRect(B.x + 30, top, B.w - 60, thick);
        g.fillStyle = T.simBg || T.bg;
        g.fillRect(cx - holeW / 2, top, holeW, thick);
        // copper: pads and barrel
        const copper = T.copper || '#c8783a';
        const padCol = th.pad > th.melt ? K.mix(copper, '#ff8a3a', Math.min(1, (th.pad - th.melt) / 150)) : copper;
        g.fillStyle = padCol;
        g.fillRect(cx - holeW / 2 - padW, top - cu, padW + 4, cu);
        g.fillRect(cx + holeW / 2 - 4, top - cu, padW + 4, cu);
        g.fillRect(cx - holeW / 2 - padW, top + thick, padW + 4, cu);
        g.fillRect(cx + holeW / 2 - 4, top + thick, padW + 4, cu);
        g.fillRect(cx - holeW / 2, top - cu, 4, thick + 2 * cu);
        g.fillRect(cx + holeW / 2 - 4, top - cu, 4, thick + 2 * cu);
        g.restore();
        // the component below and its lead through the hole
        g.save();
        D.roundRect(g, cx - 60, top + thick + 26, 120, 50, 10);
        g.fillStyle = '#e7cf9f';
        g.fill();
        g.restore();
        D.label(g, 'component body', cx, top + thick + 51, { size: 11, color: '#5b4a28', align: 'center' });
        const leadCol = th.lead > th.melt ? K.mix('#b7bcc4', '#ff9a50', Math.min(1, (th.lead - th.melt) / 150)) : '#b7bcc4';
        g.save();
        g.fillStyle = leadCol;
        g.fillRect(cx - 5, top - 70, 10, thick + 96);
        g.restore();
        // solder: amount and shape depend on the technique and on how far the joint has got
        const melted = th.lead > th.melt;
        // the pad stays wetted once it has been hot enough while the iron was on (it does not un-wet as it cools)
        const wetPad = tech !== 'cold' && temps(Math.min(t, PH.ironOff)).pad > th.melt;
        const molten = melted && t < PH.ironOff + 0.5;
        const amount = { good: 1, cold: 0.8, blob: 1.9, starved: 0.4 }[tech] * f;
        if (amount > 0.02 && (melted || t > PH.solderOut)) {
          const solderCol = molten ? '#e9edf2' : sol === 'leaded' ? '#c9ced6' : '#b3b7bd';
          g.save();
          g.fillStyle = solderCol;
          g.strokeStyle = T.dark ? '#ffffff' : '#7b828c';
          g.lineWidth = 1.2;
          if (tech === 'cold' || !wetPad) {
            // a ball that clings to the lead and sits on the pad without wetting it
            const r = 18 + 10 * amount;
            g.beginPath();
            g.arc(cx, top - 26 - r * 0.35, r, 0, TAU);
            g.fill();
            g.stroke();
            if (!molten) {
              g.fillStyle = 'rgba(90,90,90,0.35)';
              for (let k = 0; k < 40; k++) {
                const a = (k * 2.39) % TAU, rr = r * Math.sqrt(((k * 37) % 100) / 100);
                g.fillRect(cx + Math.cos(a) * rr, top - 26 - r * 0.35 + Math.sin(a) * rr, 2, 2);
              }
            }
          } else {
            // fill the barrel, then build a fillet from the pad edge up the lead
            const fillHole = Math.min(1, amount * 1.6);
            g.fillRect(cx - holeW / 2 + 4, top + thick * (1 - fillHole), holeW - 8, thick * fillHole);
            const a = Math.max(0, amount - 0.25) / 0.75;
            const spread = (holeW / 2 + padW * (tech === 'starved' ? 0.55 : 0.98)) * Math.min(1, 0.4 + a);
            const height = 18 + 40 * Math.min(a, 1.6);
            const convex = tech === 'blob' && amount > 1;
            g.beginPath();
            g.moveTo(cx - spread, top - cu);
            if (convex) g.bezierCurveTo(cx - spread - 12, top - height * 0.8, cx - 14, top - height * 1.15, cx, top - height * 1.05);
            else g.quadraticCurveTo(cx - 6, top - cu - 2, cx - 5, top - height);
            g.lineTo(cx + 5, top - height);
            if (convex) g.bezierCurveTo(cx + 14, top - height * 1.15, cx + spread + 12, top - height * 0.8, cx + spread, top - cu);
            else g.quadraticCurveTo(cx + 6, top - cu - 2, cx + spread, top - cu);
            g.closePath();
            g.fill();
            g.stroke();
          }
          g.restore();
        }
        // flux smoke while the joint heats
        if (t > PH.solderIn && t < PH.solderOut + 0.6) {
          for (let k = 0; k < 4; k++) {
            const s = (t * 0.9 + k * 0.25) % 1;
            g.save();
            g.fillStyle = K.alpha(T.muted, 0.28 * (1 - s));
            g.beginPath();
            g.arc(cx + 26 + k * 8 + s * 20, top - 40 - s * 90, 6 + s * 12, 0, TAU);
            g.fill();
            g.restore();
          }
        }
        // the iron (from the upper left)
        if (t >= PH.ironOn - 0.25 && t < PH.ironOff + 0.4) {
          const away = t < PH.ironOn ? (PH.ironOn - t) * 160 : t > PH.ironOff ? (t - PH.ironOff) * 160 : 0;
          const tipX = (tech === 'cold' ? cx - 4 : cx - 14) - away, tipY = (tech === 'cold' ? top - 46 : top - 8) - away;
          g.save();
          g.translate(tipX, tipY);
          g.rotate(-0.75);
          g.fillStyle = '#7f8792';
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(-30, -9);
          g.lineTo(-150, -9);
          g.lineTo(-150, 9);
          g.lineTo(-30, 9);
          g.closePath();
          g.fill();
          g.fillStyle = '#3a3f47';
          g.fillRect(-260, -13, 110, 26);
          g.restore();
          D.label(g, 'iron ' + S.iron + ' °C', tipX - 110, tipY - 4, { size: 11, bold: true, color: T.ink, align: 'center' });
        }
        // the solder wire (from the upper right), feeding while in
        if (t >= PH.solderIn - 0.3 && t < PH.solderOut + 0.3 && tech !== 'cold') {
          const back = t < PH.solderIn ? (PH.solderIn - t) * 200 : t > PH.solderOut ? (t - PH.solderOut) * 200 : 0;
          const wx = cx + 20 + back, wy = top - 14 - back * 0.7;
          g.save();
          g.strokeStyle = '#c4c9d1';
          g.lineWidth = 6;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(wx, wy);
          g.lineTo(wx + 160, wy - 110);
          g.stroke();
          g.restore();
          D.label(g, 'solder wire', wx + 120, wy - 56, { size: 11, color: T.muted });
        }
        if (tech === 'cold' && t >= PH.solderIn - 0.3 && t < PH.solderIn + 0.2) D.label(g, 'solder melted on the tip…', cx + 60, top - 100, { size: 11, color: T.muted });
        D.label(g, 'solder side', B.x + 40, top - 16, { size: 10.5, color: T.muted });
        D.label(g, 'board (FR-4)', B.x + 40, top + thick / 2, { size: 10.5, color: '#f2f5ea' });
        D.label(g, 'copper pad', cx + holeW / 2 + padW + 12, top - 16, { size: 10.5, color: T.muted });
      }

      function drawGraph(T, B, t) {
        K.panel(g, B.x, B.y, B.w, B.h, 'TEMPERATURE (°C)');
        const x0 = B.x + 46, x1 = B.x + B.w - 12, y0 = B.y + B.h - 30, y1 = B.y + 30;
        const S = SOLDERS[sol];
        const Tmax = 400;
        const X = (tt) => x0 + (tt / TEND) * (x1 - x0);
        const Y = (v) => y0 - (v / Tmax) * (y0 - y1);
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        [0, 100, 200, 300, 400].forEach((v) => {
          g.beginPath();
          g.moveTo(x0, Y(v));
          g.lineTo(x1, Y(v));
          g.stroke();
          D.label(g, v + '', x0 - 6, Y(v), { size: 10, color: T.muted, align: 'right', mono: true });
        });
        g.restore();
        K.dashed(g, x0, Y(S.melt), x1, Y(S.melt), T.bad, [5, 4], 1.3);
        D.label(g, 'melts ' + S.melt + ' °C', x1 - 4, Y(S.melt) - 9, { size: 10, color: T.bad, align: 'right' });
        D.label(g, '0', X(0), y0 + 12, { size: 10, color: T.muted, align: 'center', mono: true });
        D.label(g, TEND + ' s', X(TEND), y0 + 12, { size: 10, color: T.muted, align: 'right', mono: true });
        [['lead', T.trace1 || T.accent], ['pad', T.trace2 || T.digital]].forEach(([k, col], i) => {
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.2;
          g.beginPath();
          for (let s = 0; s <= Math.min(t, TEND) + 1e-9; s += 0.04) {
            const v = temps(s)[k];
            s ? g.lineTo(X(s), Y(v)) : g.moveTo(X(s), Y(v));
          }
          g.stroke();
          g.restore();
          D.label(g, k, x0 + 60 + i * 44, y1 - 2, { size: 11, bold: true, color: col });
        });
      }

      function caption(t) {
        if (t < PH.ironOn) return 'Ready: a clean, tinned tip.';
        if (t < PH.solderIn) return tech === 'cold' ? '1. The tip touches only the lead: the pad stays cool.' : '1. Touch the tip to the pad and the lead together, so both heat.';
        if (t < PH.solderOut) return tech === 'cold' ? '2. Solder is melted on the iron and carried to the joint: its flux burns off on the tip.' : '2. Feed solder into the joint (not onto the iron). Flux cleans the metal and the solder wets it.';
        if (t < PH.ironOff) return '3. Take the solder away first…';
        if (t < PH.ironOff + 0.6) return '4. …then the iron. Do not move the joint while it freezes.';
        return { good: 'A good joint: a smooth, concave fillet that wets pad and lead, with the hole filled.', cold: 'A cold joint: a dull ball stuck to the lead that never wet the pad. It may work for a while, then fail.', blob: 'Too much solder: a convex blob that hides whether the pad was wetted, and can bridge to the next pad.', starved: 'Too little solder: the fillet does not cover the pad, and the joint is weak.' }[tech];
      }

      function frame(dt, t) {
        const T = ctx.theme();
        const tt = Math.min(t, TEND);
        if (t > TEND + 1.8) loop.t = 0;
        const f = K.fit(c, 900, 420);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawJoint(T, { x: 0, y: 0, w: 600, h: 380 }, tt);
        drawGraph(T, { x: 612, y: 8, w: 282, h: 300 }, tt);
        D.label(g, caption(tt), 12, 400, { size: 13, bold: true, color: T.ink });
        g.restore();
        const th = temps(tt);
        roP.set(Math.round(th.pad) + ' °C');
        roL.set(Math.round(th.lead) + ' °C');
        const md = '**' + TECH[tech] + '**, ' + SOLDERS[sol].name + ' (melts at ' + SOLDERS[sol].melt + ' °C, iron at about ' + SOLDERS[sol].iron + ' °C).';
        if (md !== lastNote) { lastNote = md; ctx.note(md); }
        ctx.emit(state());
      }
      const loop = ctx.loop(frame, { autoplay: true });
      ctx.playbar(loop, { reset: () => {} });
      const selT = ctx.select({ label: 'Technique', options: Object.keys(TECH).map((k) => [k, TECH[k]]), value: tech, onChange: (v) => { tech = v; loop.t = 0; loop.redraw(); } });
      const segS = ctx.segmented({ label: 'Solder', options: [['leaded', '63/37 tin-lead'], ['free', 'Lead-free']], value: sol, onChange: (v) => { sol = v; loop.t = 0; loop.redraw(); } });
      const roP = ctx.readout('Pad', { color: 'var(--c-trace2)' });
      const roL = ctx.readout('Lead', { color: 'var(--c-trace1)' });

      function state() {
        const tt = Math.min(loop ? loop.t : 0, TEND);
        const th = temps(tt);
        return { technique: tech, solder: sol, t: tt, padT: th.pad, leadT: th.lead, melt: th.melt, padWetted: tech !== 'cold' && temps(Math.min(tt, PH.ironOff)).pad > th.melt };
      }
      return {
        state,
        set(p) {
          if (p.technique && TECH[p.technique]) { tech = p.technique; selT.input.value = tech; loop.t = 0; }
          if (p.solder && SOLDERS[p.solder]) { sol = p.solder; segS.set(sol); loop.t = 0; }
          if (p.t != null) loop.t = Number(p.t);
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
