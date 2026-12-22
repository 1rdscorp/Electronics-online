/* Conductors, sources and meters — animation: moving-coil-meter
 * The d'Arsonval (permanent-magnet moving-coil) movement. Current in the coil sits in the radial
 * field of a permanent magnet, so the two coil sides feel opposite forces and the coil turns until
 * the hairspring balances it. The pointer angle is proportional to the current. Add a shunt to make
 * an ammeter or a series multiplier to make a voltmeter.
 *
 * Model: steady deflection = I_m / I_fs (fraction of full scale). The pointer follows a damped
 * second-order response (ω0 ≈ 2π·1.1 rad/s, ζ ≈ 0.55) and stops at pins just beyond both ends.
 *   ammeter:   R_sh = R_m·I_fs/(I_range − I_fs), I_m = I·R_sh/(R_sh + R_m)
 *   voltmeter: R_mult = V_range/I_fs − R_m,      I_m = V/(R_mult + R_m)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;

  const MOVEMENTS = {
    '1mA': { name: '1 mA, 100 Ω movement', Ifs: 1e-3, Rm: 100 },
    '50uA': { name: '50 µA, 2 kΩ movement', Ifs: 50e-6, Rm: 2000 },
  };
  const RANGES = {
    movement: null,
    ammeter: [0.01, 0.1, 1],
    voltmeter: [2.5, 10, 50],
  };
  /**
   * `range` means the same thing as a param, in a set() patch and in the emitted state: the full-scale
   * value of the range in the mode's unit (0.1 for the 100 mA range, 10 for the 10 V range).
   * A 0, 1 or 2 that is not one of the mode's range values is read as a position in the list
   * (0, the default, is the lowest range). Returns the position, or -1 when there is no such range.
   */
  function rangeIndex(mode, r) {
    const list = RANGES[mode];
    r = Number(r);
    if (!list || !isFinite(r)) return -1;
    const i = list.findIndex((v) => Math.abs(v / r - 1) < 1e-6);
    if (i >= 0) return i;
    return Number.isInteger(r) && r >= 0 && r < list.length ? r : -1;
  }
  const W0 = 2 * Math.PI * 1.1;
  const ZETA = 0.55;
  const STOP_LO = -0.035;
  const STOP_HI = 1.045;

  EL.sim('moving-coil-meter', {
    title: "The moving-coil (d'Arsonval) meter",
    kind: 'animation',
    category: 'analog',
    subcategory: 'dc-circuits',
    description: 'See inside an analog meter: the coil turns in a magnetic field until the hairspring balances it. Add a shunt to make an ammeter or a multiplier resistor to make a voltmeter.',
    howto:
      '* **Bare movement:** slide the current. The magnetic torque grows with the current, the hairspring torque with the angle, so the pointer settles where they balance — the deflection is proportional to the current.\n' +
      '* Press **Switch on** to watch the pointer swing, overshoot a little and settle: eddy currents in the coil former damp the motion.\n' +
      '* **Ammeter:** a low-value **shunt** in parallel carries most of the current; only $I_{fs}$ goes through the coil at full scale.\n' +
      '* **Voltmeter:** a high-value **multiplier** in series limits the coil current to $I_{fs}$ at the full-scale voltage.\n' +
      '* **Reverse the leads** or go over range and the pointer slams into a stop pin.',
    defaults: { mode: 'movement', movement: '1mA', range: 0, value: 0.6, reversed: false },
    create(root, params, ctx) {
      const K = EL.b2Kit;
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.round((Math.min(w, 430) * 748) / 340) : Math.min(500, Math.round((w * 440) / 860))) });
      const g = c.g;
      let mode = RANGES[params.mode] !== undefined ? params.mode : 'movement';
      let mv = MOVEMENTS[params.movement] ? params.movement : '1mA';
      let rangeIdx = Math.max(0, rangeIndex(mode, params.range));
      let reversed = !!params.reversed;
      let theta = 0;
      let omega = 0;
      let lastNote = '';
      let wob = 0;

      const M = () => MOVEMENTS[mv];
      const range = () => (mode === 'movement' ? M().Ifs : RANGES[mode][rangeIdx]);
      let input = (Number(params.value) || 0.6) * range();

      function calc() {
        const { Ifs, Rm } = M();
        const R = range();
        let Rsh = Infinity;
        let Rmult = 0;
        let Im = input;
        let Rmeter = Rm;
        if (mode === 'ammeter') {
          Rsh = (Rm * Ifs) / (R - Ifs);
          Im = (input * Rsh) / (Rsh + Rm);
          Rmeter = K.par(Rm, Rsh);
        } else if (mode === 'voltmeter') {
          Rmult = R / Ifs - Rm;
          Im = input / (Rmult + Rm);
          Rmeter = Rmult + Rm;
        }
        if (reversed) Im = -Im;
        const target = Im / Ifs;
        return { Ifs, Rm, R, Rsh, Rmult, Im, Rmeter, target, sens: 1 / Ifs, over: target > 1.001, Ish: mode === 'ammeter' ? Math.abs(input) - Math.abs(Im) : 0 };
      }

      function step(dt, target) {
        const n = Math.max(1, Math.ceil(dt / 0.004));
        const h = dt / n;
        for (let k = 0; k < n; k++) {
          const a = W0 * W0 * (target - theta) - 2 * ZETA * W0 * omega;
          omega += a * h;
          theta += omega * h;
          // stop pins: a fast pointer bounces a little, a slow one just rests against the pin
          if (theta > STOP_HI) { theta = STOP_HI; if (omega > 0) { if (omega > 0.4) wob = Math.min(1, omega * 0.4); omega = omega > 0.4 ? -omega * 0.25 : 0; } }
          if (theta < STOP_LO) { theta = STOP_LO; if (omega < 0) { if (omega < -0.4) wob = Math.min(1, -omega * 0.4); omega = omega < -0.4 ? -omega * 0.25 : 0; } }
        }
        wob = Math.max(0, wob - dt * 2.5);
      }

      /* ------------------------------------------------------------ layout */
      function layout() {
        if (c.W >= 620) return { VW: 860, VH: 440, mov: { x: 6, y: 6, w: 470, h: 428 }, side: { x: 486, y: 6, w: 368, h: 428 } };
        return { VW: 340, VH: 748, mov: { x: 4, y: 6, w: 332, h: 356 }, side: { x: 4, y: 370, w: 332, h: 372 } };
      }

      /* ------------------------------------------------------------ the movement */
      function drawMovement(T, b, m) {
        const narrow = b.w < 400;
        K.panel(g, b.x, b.y, b.w, b.h, 'INSIDE THE MOVEMENT');
        const s = narrow ? 0.78 : 1;
        const cx = b.x + b.w / 2;
        const cy = b.y + (narrow ? 214 : 252);
        const Rs = 172 * s; // scale radius
        const a0 = (-50 * Math.PI) / 180;
        const a1 = (50 * Math.PI) / 180;
        const ang = (f) => -Math.PI / 2 + a0 + (a1 - a0) * f;
        const P = (f, r) => [cx + Math.cos(ang(f)) * r, cy + Math.sin(ang(f)) * r];
        const ink = T.ink;
        // scale card
        g.save();
        g.beginPath();
        g.arc(cx, cy, Rs + 36 * s, ang(-0.08), ang(1.08));
        g.arc(cx, cy, Rs - 32 * s, ang(1.08), ang(-0.08), true);
        g.closePath();
        g.fillStyle = T.dark ? '#e6e2d6' : '#fbf9f2';
        g.fill();
        g.strokeStyle = T.line;
        g.stroke();
        g.restore();
        const R = range();
        const sm = K.scaleMarks(R);
        const nMaj = sm.major.length - 1;
        const nMin = nMaj * sm.minorPerMajor;
        g.save();
        g.strokeStyle = '#22262c';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(cx, cy, Rs, ang(0), ang(1));
        g.stroke();
        for (let i = 0; i <= nMin; i++) {
          const f = i / nMin;
          const major = i % sm.minorPerMajor === 0;
          const [x1, y1] = P(f, Rs);
          const [x2, y2] = P(f, Rs + (major ? 11 : 6) * s);
          g.lineWidth = major ? 1.6 : 1;
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
          g.stroke();
        }
        g.restore();
        const unit = mode === 'voltmeter' ? 'V' : 'A';
        const scaleUnit = mode === 'voltmeter' ? { f: 1, u: 'V' } : R >= 1 ? { f: 1, u: 'A' } : R >= 1e-3 ? { f: 1e3, u: 'mA' } : { f: 1e6, u: 'µA' };
        sm.major.forEach((v, i) => {
          const [lx, ly] = P(i / nMaj, Rs + 22 * s);
          D.label(g, U.sig(v * scaleUnit.f, 3), lx, ly, { align: 'center', size: 11.5, mono: true, color: '#22262c' });
        });
        D.label(g, scaleUnit.u + ' DC', cx, cy - Rs + 17 * s, { align: 'center', size: 12, bold: true, color: '#22262c' });
        void unit;

        // magnet, pole pieces, core
        const rc = 30 * s; // core radius
        const rg = 44 * s; // coil-side radius (in the gap)
        const rp = 58 * s; // pole-face radius
        const pw = 54 * s; // pole block width
        const ph = 120 * s;
        const nCol = T.pos;
        const sCol = T.neg;
        // horseshoe yoke
        g.save();
        g.fillStyle = T.dark ? '#5a6170' : '#8a93a3';
        const yk = cy + ph / 2 - 6 * s;
        g.beginPath();
        g.moveTo(cx - rp - pw, cy - ph / 2);
        g.lineTo(cx - rp - pw, yk + 40 * s);
        g.quadraticCurveTo(cx - rp - pw, yk + 70 * s, cx - rp, yk + 70 * s);
        g.lineTo(cx + rp, yk + 70 * s);
        g.quadraticCurveTo(cx + rp + pw, yk + 70 * s, cx + rp + pw, yk + 40 * s);
        g.lineTo(cx + rp + pw, cy - ph / 2);
        g.lineTo(cx + rp + 14 * s, cy - ph / 2);
        g.lineTo(cx + rp + 14 * s, yk + 30 * s);
        g.lineTo(cx - rp - 14 * s, yk + 30 * s);
        g.lineTo(cx - rp - 14 * s, cy - ph / 2);
        g.closePath();
        g.fill();
        g.restore();
        // pole pieces with concave faces
        const pole = (side, col, letter) => {
          g.save();
          g.fillStyle = K.mix(col, T.simBg, 0.25);
          g.beginPath();
          if (side < 0) {
            g.moveTo(cx - rp - pw, cy - ph / 2);
            g.lineTo(cx - rp * Math.cos(0.95), cy - ph / 2);
            g.arc(cx, cy, rp, Math.PI + 0.95, Math.PI - 0.95, true);
            g.lineTo(cx - rp * Math.cos(0.95), cy + ph / 2 - 8 * s);
            g.lineTo(cx - rp - pw, cy + ph / 2 - 8 * s);
          } else {
            g.moveTo(cx + rp + pw, cy - ph / 2);
            g.lineTo(cx + rp * Math.cos(0.95), cy - ph / 2);
            g.arc(cx, cy, rp, -0.95, 0.95);
            g.lineTo(cx + rp * Math.cos(0.95), cy + ph / 2 - 8 * s);
            g.lineTo(cx + rp + pw, cy + ph / 2 - 8 * s);
          }
          g.closePath();
          g.fill();
          g.restore();
          D.label(g, letter, cx + side * (rp + pw * 0.55), cy, { align: 'center', size: 22, bold: true, color: '#ffffff' });
        };
        pole(-1, nCol, 'N');
        pole(1, sCol, 'S');
        // radial field lines in the gap
        g.save();
        g.strokeStyle = K.alpha(T.ink, 0.28);
        g.lineWidth = 1;
        for (let k = -3; k <= 3; k++) {
          const a = k * 0.26;
          [[Math.PI - a, -1], [a, 1]].forEach(([aa, dir]) => {
            const x1 = cx + Math.cos(aa) * (dir < 0 ? rp - 2 : rc + 2);
            const y1 = cy + Math.sin(aa) * (dir < 0 ? rp - 2 : rc + 2);
            const x2 = cx + Math.cos(aa) * (dir < 0 ? rc + 2 : rp - 2);
            const y2 = cy + Math.sin(aa) * (dir < 0 ? rc + 2 : rp - 2);
            D.arrow(g, x1, y1, x2, y2, { color: K.alpha(T.ink, 0.3), width: 1, head: 5 });
          });
        }
        g.restore();
        // soft-iron core
        g.save();
        const cg = g.createRadialGradient(cx - rc * 0.3, cy - rc * 0.3, 2, cx, cy, rc);
        cg.addColorStop(0, '#c9ced6');
        cg.addColorStop(1, '#7d8592');
        g.fillStyle = cg;
        g.beginPath();
        g.arc(cx, cy, rc, 0, Math.PI * 2);
        g.fill();
        g.restore();
        // the coil: a frame through the axis with two sides in the gap
        const phi = a0 + (a1 - a0) * theta; // angle of the pointer from vertical
        const right = [cx + Math.cos(phi) * rg, cy + Math.sin(phi) * rg];
        const left = [cx - Math.cos(phi) * rg, cy - Math.sin(phi) * rg];
        g.save();
        g.strokeStyle = K.alpha(T.copper, 0.75);
        g.lineWidth = 3 * s;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.moveTo(left[0], left[1]);
        g.lineTo(right[0], right[1]);
        g.stroke();
        g.restore();
        const I = m.Im;
        const coilSide = ([x, y], out) => {
          g.save();
          g.fillStyle = T.copper;
          g.strokeStyle = K.mix(T.copper, '#000000', 0.4);
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(x, y, 9 * s, 0, Math.PI * 2);
          g.fill();
          g.stroke();
          g.strokeStyle = '#ffffff';
          g.fillStyle = '#ffffff';
          g.lineWidth = 1.8;
          if (Math.abs(I) > 1e-12) {
            if (out) {
              g.beginPath();
              g.arc(x, y, 2.4 * s, 0, Math.PI * 2);
              g.fill();
            } else {
              const d = 4.2 * s;
              g.beginPath();
              g.moveTo(x - d, y - d);
              g.lineTo(x + d, y + d);
              g.moveTo(x + d, y - d);
              g.lineTo(x - d, y + d);
              g.stroke();
            }
          }
          g.restore();
        };
        // for positive current: left side out of the page (⊙), right side into it (⊗) -> clockwise torque
        coilSide(left, I > 0);
        coilSide(right, I < 0);
        // tangential forces (clockwise for positive current)
        const fl = Math.max(-1.25, Math.min(1.25, m.target)) * 34 * s;
        if (Math.abs(fl) > 1.5) {
          const tx = -Math.sin(phi);
          const ty = Math.cos(phi);
          D.arrow(g, right[0], right[1], right[0] + tx * fl, right[1] + ty * fl, { color: T.accent, width: 2.4, head: 8 });
          D.arrow(g, left[0], left[1], left[0] - tx * fl, left[1] - ty * fl, { color: T.accent, width: 2.4, head: 8 });
        }
        // hairspring: inner end turns with the shaft, outer end fixed
        g.save();
        g.strokeStyle = T.dark ? '#d8c27a' : '#a8862a';
        g.lineWidth = 1.3;
        g.beginPath();
        const turns = 3.2;
        const N = 120;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const rr = (5 + 17 * u) * s;
          const aa = -Math.PI / 2 + u * turns * Math.PI * 2 + (1 - u) * (phi - a0) * 1.0;
          const x = cx + Math.cos(aa) * rr;
          const y = cy + Math.sin(aa) * rr;
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.stroke();
        g.restore();
        // pointer
        const [px, py] = P(Math.max(STOP_LO, Math.min(STOP_HI, theta)), Rs + 8 * s);
        g.save();
        g.strokeStyle = '#c62828';
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(px, py);
        g.stroke();
        g.fillStyle = '#2b2f36';
        g.beginPath();
        g.arc(cx, cy, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
        // stop pins
        [STOP_LO - 0.012, STOP_HI + 0.012].forEach((f) => {
          const [x, y] = P(f, Rs - 8 * s);
          D.dot(g, x, y, 3.2, '#4a505c');
        });
        if (wob > 0.05) {
          const [x, y] = P(theta > 0.5 ? STOP_HI : STOP_LO, Rs - 8 * s);
          g.save();
          g.strokeStyle = K.alpha(T.bad, wob);
          g.lineWidth = 2;
          g.beginPath();
          g.arc(x, y, 8 + 10 * (1 - wob), 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        // labels
        const fy = b.y + b.h - (narrow ? 20 : 30);
        D.label(g, 'permanent magnet', cx, yk + 52 * s, { align: 'center', size: narrow ? 10 : 11, bold: true, color: '#ffffff' });
        if (!narrow) {
          K.tag(g, 'soft-iron core', cx + rp + pw + 10, cy + 40, { size: 11, color: T.muted });
          K.tag(g, 'hairspring', cx + rp + pw + 10, cy + 58, { size: 11, color: T.muted });
          K.tag(g, 'coil (end view)', cx - rp - pw - 10, cy + 40, { size: 11, color: T.muted, align: 'right' });
          K.tag(g, 'force F = BIL', cx - rp - pw - 10, cy + 58, { size: 11, color: T.accent, align: 'right' });
        }
        const sym = I > 0 ? 'current: ⊙ out of the page, ⊗ into it' : I < 0 ? 'current reversed: the coil is pushed the wrong way' : 'no current: the spring holds the pointer at zero';
        D.label(g, sym, cx, fy, { align: 'center', size: 11.5, color: I < 0 ? T.bad : T.muted });
      }

      /* ------------------------------------------------------------ side panel */
      function drawSide(T, b, m) {
        const narrow = b.w < 360;
        const title = mode === 'ammeter' ? 'AMMETER: SHUNT IN PARALLEL' : mode === 'voltmeter' ? 'VOLTMETER: MULTIPLIER IN SERIES' : 'BARE MOVEMENT';
        K.panel(g, b.x, b.y, b.w, b.h, title);
        const x0 = b.x + 30;
        const x1 = b.x + b.w - 30;
        const yT = b.y + 62;
        const yB = b.y + 180;
        const xm = (x0 + x1) / 2;
        const flow = Math.abs(m.Im) > 0;
        const inA = Math.abs(input);
        const fmtA = (v) => U.fmt(v, 'A');
        // terminals
        const term = (x, y, col, sgn) => {
          g.save();
          g.fillStyle = col;
          g.beginPath();
          g.arc(x, y, 6, 0, Math.PI * 2);
          g.fill();
          g.restore();
          D.label(g, sgn, x, y + 17, { align: 'center', size: 14, bold: true, color: col });
        };
        // for the multimeter: currents flow left to right (negative with the leads reversed), so the coil
        // carries m.Im with m.Im·R_m across it, and the shunt the rest of the input
        const sgn = reversed ? -1 : 1;
        const movement = (x, y) => {
          D.meterSymbol(g, x, y, 'M', { color: T.analog, r: 18, v: m.Im * m.Rm, i: m.Im, ohms: m.Rm });
        };
        if (mode === 'movement') {
          D.wire(g, [[x0, yT], [xm - 18, yT]]);
          D.wire(g, [[xm + 18, yT], [x1, yT]]);
          if (flow) D.flow(g, reversed ? [[x1, yT], [x0, yT]] : [[x0, yT], [x1, yT]], ph, { spacing: 22 });
          movement(xm, yT);
          term(x0, yT, reversed ? T.neg : T.pos, reversed ? '−' : '+');
          term(x1, yT, reversed ? T.pos : T.neg, reversed ? '+' : '−');
          K.tag(g, 'R_{m} = ' + U.fmt(m.Rm, 'Ω'), xm, yT + 34, { align: 'center', size: 12 });
          K.tag(g, 'I_{m} = ' + fmtA(Math.abs(m.Im)), xm, yT + 54, { align: 'center', size: 12, mono: true });
        } else if (mode === 'ammeter') {
          const xa = x0 + 40;
          const xb = x1 - 40;
          D.wire(g, [[x0, yT], [xa, yT]]);
          D.wire(g, [[xb, yT], [x1, yT]]);
          D.wire(g, [[xa, yT], [xm - 18, yT]]);
          D.wire(g, [[xm + 18, yT], [xb, yT]]);
          D.wire(g, [[xa, yT], [xa, yT + 62]]);
          D.wire(g, [[xb, yT], [xb, yT + 62]]);
          D.resistor(g, xa, yT + 62, xb, yT + 62, { len: 64, color: T.warn, ohms: m.Rsh, v: sgn * m.Ish * m.Rsh, i: sgn * m.Ish });
          D.dot(g, xa, yT, 3.5);
          D.dot(g, xb, yT, 3.5);
          term(x0, yT, reversed ? T.neg : T.pos, reversed ? '−' : '+');
          term(x1, yT, reversed ? T.pos : T.neg, reversed ? '+' : '−');
          K.tag(g, 'I_{m} = ' + fmtA(Math.abs(m.Im)), xm, yT - 30, { align: 'center', size: 11.5, mono: true });
          K.tag(g, 'R_{sh} = ' + U.fmt(m.Rsh, 'Ω', { digits: 4 }), xm, yT + 84, { align: 'center', size: 11.5, color: T.ink });
          K.tag(g, 'I_{sh} = ' + fmtA(m.Ish), xm, yT + 102, { align: 'center', size: 11.5, mono: true });
          K.tag(g, 'I = ' + fmtA(inA), x0 + 12, yT - 16, { size: 11.5, mono: true });
          if (flow) {
            const sp = (k) => (reversed ? k.slice().reverse() : k);
            D.flow(g, sp([[x0, yT], [xa, yT], [xm - 18, yT]]), ph, { spacing: 22 });
            D.flow(g, sp([[xm + 18, yT], [xb, yT], [x1, yT]]), ph, { spacing: 22 });
            D.flow(g, sp([[xa, yT], [xa, yT + 62], [xb, yT + 62], [xb, yT]]), ph * Math.min(3, 1 + m.Ish / Math.max(1e-12, Math.abs(m.Im)) * 0.05), { spacing: 12 });
          }
          movement(xm, yT);
        } else {
          const xr1 = x0 + 24;
          const xr2 = xm - 4;
          D.wire(g, [[x0, yT], [xr1, yT]]);
          D.resistor(g, xr1, yT, xr2, yT, { len: 70, color: T.warn, ohms: m.Rmult, v: m.Im * m.Rmult, i: m.Im });
          D.wire(g, [[xr2, yT], [xm + 30, yT]]);
          D.wire(g, [[xm + 66, yT], [x1, yT]]);
          if (flow) D.flow(g, reversed ? [[x1, yT], [x0, yT]] : [[x0, yT], [x1, yT]], ph, { spacing: 22 });
          movement(xm + 48, yT);
          term(x0, yT, reversed ? T.neg : T.pos, reversed ? '−' : '+');
          term(x1, yT, reversed ? T.pos : T.neg, reversed ? '+' : '−');
          K.tag(g, 'R_{mult} = ' + U.fmt(m.Rmult, 'Ω', { digits: 4 }), (xr1 + xr2) / 2, yT + 30, { align: 'center', size: 11.5 });
          K.tag(g, 'R_{m} = ' + U.fmt(m.Rm, 'Ω'), xm + 48, yT + 30, { align: 'center', size: 11.5 });
          K.tag(g, 'V = ' + U.fmt(inA, 'V'), xm, yT + 56, { align: 'center', size: 11.5, mono: true });
          K.tag(g, 'I_{m} = ' + fmtA(Math.abs(m.Im)), xm, yT + 76, { align: 'center', size: 11.5, mono: true });
        }
        // the source driving the two terminals is not drawn: give the multimeter the current that comes in
        // at the left terminal and leaves at the right one (negative with the leads reversed)
        const iIn = mode === 'ammeter' ? m.Im + sgn * m.Ish : m.Im;
        D.meterPin(g, x0, yT, { i: iIn });
        D.meterPin(g, x1, yT, { i: -iIn });
        // numbers
        let y = yB + 4;
        const row = (label, val, col) => {
          D.label(g, label, b.x + 16, y, { size: 12, color: T.muted });
          D.label(g, val, b.x + b.w - 16, y, { size: 12, mono: true, color: col || T.ink, align: 'right' });
          y += 21;
        };
        row('Full-scale current I_{fs}', fmtA(m.Ifs));
        row('Sensitivity 1/I_{fs}', U.fmt(m.sens, 'Ω/V'));
        if (mode === 'ammeter') row('Meter resistance R_{m} ∥ R_{sh}', U.fmt(m.Rmeter, 'Ω', { digits: 4 }));
        else if (mode === 'voltmeter') row('Meter resistance R_{mult} + R_{m}', U.fmt(m.Rmeter, 'Ω', { digits: 4 }));
        else row('Coil resistance R_{m}', U.fmt(m.Rm, 'Ω'));
        row('Pointer reads', reading(m), m.over || m.target < -0.001 ? T.bad : T.analog);
        // torque bars
        y += 10;
        const bw = b.w - 32;
        const tm = Math.max(0, m.target);
        K.bar(g, b.x + 16, y + 10, bw, 9, Math.min(1.2, Math.abs(m.target)) / 1.2, { color: T.accent, label: 'Magnetic torque (∝ coil current)', value: Math.round(Math.abs(m.target) * 100) + ' %' });
        K.bar(g, b.x + 16, y + 46, bw, 9, Math.max(0, Math.abs(theta)) / 1.2, { color: T.dark ? '#d8c27a' : '#a8862a', label: 'Spring torque (∝ angle)', value: Math.round(Math.abs(theta) * 100) + ' %' });
        void tm;
        const settled = isSettled(m);
        D.label(g, settled ? (m.over ? 'Pinned against the stop: over range!' : m.target < -0.001 ? 'Pinned against the zero stop: leads reversed' : 'Balanced: the two torques are equal') : 'Swinging: the torques are not yet equal', b.x + 16, y + 76, { size: 11.5, bold: true, color: settled && !m.over && m.target >= -0.001 ? T.good : T.warn });
        void narrow;
      }

      function reading(m) {
        const f = Math.max(0, Math.min(1, theta));
        const v = f * range();
        if (mode === 'voltmeter') return U.fmt(v, 'V');
        return U.fmt(v, 'A');
      }
      function isSettled(m) {
        const tgt = Math.max(STOP_LO, Math.min(STOP_HI, m.target));
        return Math.abs(omega) < 0.01 && Math.abs(theta - tgt) < 0.004;
      }

      function narrate(m) {
        let md;
        if (m.over) md = '**Over range.** The coil current is ' + Math.round(m.target * 100) + ' % of full scale, so the pointer is pinned against the stop. A big overload can burn out the fine coil wire or the hairspring: start on the **highest** range and work down.';
        else if (m.target < -0.001) md = '**Reversed leads.** The current runs the wrong way through the coil, so the torque turns the pointer below zero into the stop pin. A moving-coil meter is polarized: red lead to the more positive point.';
        else if (mode === 'ammeter') md = 'Only ' + U.fmt(Math.abs(m.Im), 'A') + ' of the ' + U.fmt(Math.abs(input), 'A') + ' passes through the coil; the **shunt** (' + U.fmt(m.Rsh, 'Ω', { digits: 4 }) + ') carries the rest. Shunt and coil have the same voltage across them, so $I_{sh} R_{sh} = I_m R_m$. The whole meter is only ' + U.fmt(m.Rmeter, 'Ω', { digits: 3 }) + ', so it hardly disturbs the circuit it is put in series with.';
        else if (mode === 'voltmeter') md = 'The **multiplier** (' + U.fmt(m.Rmult, 'Ω', { digits: 4 }) + ') in series sets the meter resistance to ' + U.fmt(m.Rmeter, 'Ω', { digits: 3 }) + ', so full-scale ' + U.fmt(range(), 'V') + ' drives exactly $I_{fs}$ = ' + U.fmt(m.Ifs, 'A') + ' through the coil. That is ' + U.fmt(m.sens, 'Ω/V') + ' on every range: the **ohms-per-volt** rating.';
        else md = 'Current in the coil sits in the magnet’s radial field, so each side feels a force $F = BIL$ — one up, one down — and the coil turns. The hairspring twists back harder the further it turns, so the pointer stops where the two torques balance: **deflection ∝ current**.';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      let ph = 0;
      function frame(dt) {
        const T = ctx.theme();
        const L = layout();
        const m = calc();
        if (dt > 0) {
          step(Math.min(dt, 0.05), m.target);
          ph += dt * 40;
        } else if (!loop.running) {
          // drawn on demand (paused or reduced motion): show the settled reading
          theta = Math.max(STOP_LO, Math.min(STOP_HI, m.target));
          omega = 0;
        }
        const f = K.fit(c, L.VW, L.VH);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawMovement(T, L.mov, m);
        drawSide(T, L.side, m);
        g.restore();
        roIm.set(U.fmt(Math.abs(m.Im), 'A') + (m.Im < 0 ? ' (reversed)' : ''));
        roD.set(String(Math.round(Math.max(STOP_LO, Math.min(STOP_HI, theta)) * 100)).replace('-', '−') + ' %');
        roR.set(reading(m));
        roM.set(U.fmt(m.Rmeter, 'Ω', { digits: 4 }));
        narrate(m);
        ctx.emit(state());
      }

      let loop = null;
      loop = ctx.loop((dt) => frame(dt));
      const segMode = ctx.segmented({ label: 'Build', options: [['movement', 'Bare movement'], ['ammeter', 'Ammeter'], ['voltmeter', 'Voltmeter']], value: mode, onChange: (v) => setMode(v) });
      const selMv = ctx.select({ label: 'Movement', options: Object.keys(MOVEMENTS).map((k) => [k, MOVEMENTS[k].name]), value: mv, onChange: (v) => { const fr = input / range(); mv = v; if (mode === 'movement') input = fr * range(); syncSlider(); loop.redraw(); } });
      const selR = ctx.select({ label: 'Range', options: [['0', '—']], value: '0', onChange: (v) => { const fr = input / range(); rangeIdx = Number(v); input = fr * range(); syncSlider(); loop.redraw(); } });
      const slIn = ctx.slider({ label: 'Input', min: 0, max: 1.25, step: 0.005, value: input / range(), fmt: (v) => U.fmt(v * range(), mode === 'voltmeter' ? 'V' : 'A'), onInput: (v) => { input = v * range(); loop.redraw(); } });
      const tgRev = ctx.toggle({ label: 'Reverse the leads', value: reversed, onChange: (v) => { reversed = v; loop.redraw(); } });
      ctx.button('Switch on (from zero)', () => { theta = 0; omega = 0; loop.play && loop.play(); }, 'small', 'play');
      const roIm = ctx.readout('Coil current $I_m$', { color: 'var(--c-analog)' });
      const roD = ctx.readout('Deflection');
      const roR = ctx.readout('Pointer reads');
      const roM = ctx.readout('Meter resistance');

      function syncRanges() {
        const sel = selR.input;
        sel.innerHTML = '';
        const list = RANGES[mode];
        if (!list) {
          const o = document.createElement('option');
          o.value = '0';
          o.textContent = 'full scale = ' + U.fmt(M().Ifs, 'A');
          sel.appendChild(o);
          selR.style.display = 'none';
          return;
        }
        selR.style.display = '';
        list.forEach((v, i) => {
          const o = document.createElement('option');
          o.value = String(i);
          o.textContent = U.fmt(v, mode === 'voltmeter' ? 'V' : 'A');
          if (i === rangeIdx) o.selected = true;
          sel.appendChild(o);
        });
      }
      function syncSlider() {
        slIn.set(input / range());
        const lab = slIn.querySelector('.ctl-label');
        if (lab) lab.textContent = mode === 'voltmeter' ? 'Input voltage' : 'Input current';
      }
      function setMode(v) {
        if (RANGES[v] === undefined) return;
        const fr = input / range();
        mode = v;
        if (rangeIdx > 2) rangeIdx = 0;
        input = fr * range();
        segMode.set(mode);
        syncRanges();
        syncSlider();
        lastNote = '';
        loop.redraw();
      }
      syncRanges();
      syncSlider();
      // start at rest at zero, then swing up to the reading so the first frames show the motion
      theta = 0;
      ctx.onSettings(() => { lastNote = ''; });

      function state() {
        const m = calc();
        return {
          mode, movement: mv, Ifs: m.Ifs, Rm: m.Rm, range: range(), input, Im: m.Im, defl: theta, target: m.target,
          Rsh: isFinite(m.Rsh) ? m.Rsh : null, Rmult: m.Rmult, Rmeter: m.Rmeter, sens: m.sens,
          reading: Math.max(0, Math.min(1, theta)) * range(), settled: isSettled(m), reversed, over: m.over,
        };
      }
      return {
        state,
        set(p) {
          if (p.mode) setMode(p.mode);
          if (p.movement && MOVEMENTS[p.movement]) { const fr = input / range(); mv = p.movement; selMv.input.value = mv; if (mode === 'movement') input = fr * range(); }
          if (p.range != null) {
            const idx = rangeIndex(mode, p.range);
            if (idx >= 0) { const fr = input / range(); rangeIdx = idx; input = fr * range(); }
            syncRanges();
          }
          if (p.value != null) input = Number(p.value) * range();
          if (p.input != null) input = Number(p.input);
          if (p.reversed != null) { reversed = !!p.reversed; tgRev.input.checked = reversed; }
          if (p.settle) { const m = calc(); theta = Math.max(STOP_LO, Math.min(STOP_HI, m.target)); omega = 0; }
          if (p.kick) { theta = 0; omega = 0; }
          syncSlider();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
