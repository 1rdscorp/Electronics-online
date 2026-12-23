/* Practical electronics — safety sims.
 *   body-current  (interactive) the body as three resistances in series: what current a touch voltage drives
 *                 and what that current does (rough, cautious model in EL.practicalKit.body)
 *   rcd-trip      (animation)   inside a GFCI (the US ground-fault circuit interrupter; an RCD elsewhere): the hot
 *                 and neutral currents cancel in a core until some current returns by another path; the
 *                 residual current trips the contacts. US practice: 120 V, 60 Hz, trip at about 5 mA.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const U = EL.util;
  const K = EL.practicalKit;
  const TAU = Math.PI * 2;

  const VLIST = [6, 9, 12, 24, 30, 42, 50, 60, 80, 100, 120, 150, 208, 240, 277, 480, 600, 1000];
  const nearestIdx = (list, v) => {
    let b = 0;
    list.forEach((x, i) => {
      if (Math.abs(Math.log(x / v)) < Math.abs(Math.log(list[b] / v))) b = i;
    });
    return b;
  };
  const bandColor = (T, k) => [T.muted, T.good, T.warn, T.bad, T.bad][k];
  /** Small dots along a path, offset by `off` px (AC: the offset swings back and forth). */
  function dots(g, pts, off, col, spacing, r) {
    const L = D.pathLength(pts);
    if (L <= 0) return;
    const sp = spacing || 16;
    const o = ((off % sp) + sp) % sp;
    g.save();
    g.fillStyle = col;
    for (let d = o; d < L; d += sp) {
      const p = D.pointAt(pts, d);
      g.beginPath();
      g.arc(p[0], p[1], r || 3, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  function heart(g, x, y, s, col) {
    g.save();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    g.fill();
    g.restore();
  }

  /* ====================================================================== body-current */
  EL.sim('body-current', {
    title: 'Shock current: voltage, skin and path',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'practical',
    description: 'Treat the body as three resistances in series (the skin where the current enters, the inside of the body, and the skin or shoes where it leaves) and see what current a touch voltage drives, and what that current does to a person.',
    howto:
      '* Set the **touch voltage** and whether it is AC (the 60 Hz power line) or DC. It starts at 120 V, the voltage of an ordinary US outlet, which can kill.\n' +
      '* Choose the **skin** (dry, wet or soaked), the **contact** (a full hand grip or a fingertip) and the **path** the current takes.\n' +
      '* The equivalent circuit adds the three resistances; Ohm’s law gives the current, $I = V/Z$.\n' +
      '* The bar below shows what that current does. The fibrillation threshold depends on how long the shock lasts: pick the **duration**.\n' +
      '* The dashed line marks 5 mA, the current at which a GFCI trips.\n' +
      '* The numbers come from a rough, cautious model: real people differ by a factor of two or more. A small number here never makes a voltage safe to touch. Never test them on yourself.',
    defaults: { V: 120, ac: true, skin: 'dry', contact: 'grip', path: 'hh', t: 1 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 436, maxHeight: 480 });
      const g = c.g;
      let vi = nearestIdx(VLIST, Number(params.V) || 120);
      let ac = !(params.ac === false || params.ac === 'dc');
      let skin = K.body.SKIN[params.skin] ? params.skin : 'dry';
      let contact = params.contact === 'finger' ? 'finger' : 'grip';
      let path = K.body.PATHS[params.path] ? params.path : 'hh';
      let tShock = [0.1, 0.5, 1].includes(Number(params.t)) ? Number(params.t) : 1;
      let phase = 0;
      let lastNote = '';

      function model() {
        const V = VLIST[vi];
        const z = K.body.impedance(V, { skin, contact, path });
        const I = V / z.Z;
        return { V, Rc1: z.Rc1, Rin: z.Rin, Rc2: z.Rc2, Z: z.Z, I, eff: K.body.effect(I, ac, tShock), th: K.body.thresholds(ac, tShock) };
      }

      /* ------------------------------------------------------------ the person */
      function drawPerson(T, P, m) {
        K.panel(g, P.x, P.y, P.w, P.h, 'THE TOUCH');
        const ox = P.x, oy = P.y;
        const hf = path !== 'hh';
        const shoes = path === 'hf-shoes';
        const bodyCol = K.alpha(T.muted, T.dark ? 0.5 : 0.38);
        const floorY = oy + 262;
        const hand = [ox + 46, oy + 116];
        const shL = [ox + 126, oy + 100];
        const shR = [ox + 174, oy + 100];
        const hrt = [ox + 146, oy + 124];
        const hip = [ox + 150, oy + 186];
        const handR = hf ? [ox + 198, oy + 184] : [ox + 254, oy + 116];
        const footL = [ox + 130, floorY - 8];
        const footR = [ox + 170, floorY - 8];
        // floor
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(ox + 14, floorY);
        g.lineTo(ox + P.w - 14, floorY);
        g.stroke();
        g.lineWidth = 1;
        for (let x = ox + 18; x < ox + P.w - 14; x += 12) {
          g.beginPath();
          g.moveTo(x, floorY);
          g.lineTo(x - 7, floorY + 8);
          g.stroke();
        }
        g.restore();
        D.label(g, hf ? (shoes ? 'dry floor' : 'damp floor (grounded)') : 'floor', ox + P.w - 16, floorY - 10, { size: 10.5, color: T.muted, align: 'right' });
        // the hot conductor and (hand to hand) the other conductor
        g.save();
        g.lineCap = 'round';
        g.strokeStyle = T.bad;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(ox + 30, oy + 76);
        g.lineTo(ox + 30, oy + 156);
        g.stroke();
        if (!hf) {
          g.strokeStyle = T.wire;
          g.beginPath();
          g.moveTo(ox + 270, oy + 76);
          g.lineTo(ox + 270, oy + 156);
          g.stroke();
        }
        g.restore();
        D.label(g, m.V + ' V ' + (ac ? 'AC' : 'DC'), ox + 22, oy + 40, { size: 12, bold: true, color: T.bad });
        if (!hf) D.label(g, 'neutral, 0 V', ox + 284, oy + 62, { size: 12, bold: true, color: T.muted, align: 'right' });
        // limbs, torso and head
        g.save();
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.strokeStyle = bodyCol;
        g.lineWidth = 11;
        g.beginPath();
        g.moveTo(hand[0], hand[1]);
        g.lineTo(shL[0], shL[1]);
        g.moveTo(shR[0], shR[1]);
        g.lineTo(handR[0], handR[1]);
        g.moveTo(ox + 138, oy + 180);
        g.lineTo(footL[0], footL[1]);
        g.moveTo(ox + 162, oy + 180);
        g.lineTo(footR[0], footR[1]);
        g.stroke();
        g.fillStyle = bodyCol;
        D.roundRect(g, ox + 122, oy + 90, 56, 98, 16);
        g.fill();
        g.beginPath();
        g.arc(ox + 150, oy + 66, 17, 0, TAU);
        g.fill();
        // shoes
        g.fillStyle = shoes ? (T.dark ? '#151a24' : '#3a3f48') : bodyCol;
        [footL, footR].forEach((f) => {
          D.roundRect(g, f[0] - 11, floorY - (shoes ? 12 : 8), 24, shoes ? 12 : 8, 3);
          g.fill();
        });
        g.restore();
        // the current path
        const col = bandColor(T, m.eff.k);
        const paths = hf ? [[hand, shL, hrt, hip], [hip, [footL[0], floorY - 2]], [hip, [footR[0], floorY - 2]]] : [[hand, shL, hrt, shR, handR]];
        paths.forEach((p) => D.wire(g, p, { overlay: true, color: K.alpha(col, m.eff.k ? 0.4 : 0.2), width: 7 }));
        heart(g, hrt[0], hrt[1], 9, m.eff.k >= 3 ? T.bad : K.alpha(T.bad, 0.55));
        if (m.eff.k > 0) {
          const off = ac ? 7 * Math.sin(phase * 2.2) : phase * (6 + 8 * m.eff.k);
          paths.forEach((p) => dots(g, p, off, col, 15, 2.8));
        }
        // contact labels
        D.label(g, contact === 'finger' ? 'fingertip' : 'grip', hand[0] + 4, hand[1] + 20, { size: 10.5, color: T.muted });
        if (!hf) D.label(g, contact === 'finger' ? 'fingertip' : 'grip', handR[0] - 4, handR[1] + 20, { size: 10.5, color: T.muted, align: 'right' });
        else D.label(g, shoes ? 'shoes' : 'bare feet', ox + 150, floorY + 18, { size: 10.5, color: T.muted, align: 'center' });
        D.label(g, K.body.SKIN_NAMES[skin], ox + P.w - 14, oy + 13, { size: 10.5, color: T.muted, align: 'right' });
      }

      /* ------------------------------------------------------------ equivalent circuit */
      function drawCircuit(T, B, m) {
        K.panel(g, B.x, B.y, B.w, B.h, 'EQUIVALENT CIRCUIT');
        const xl = B.x + 96, xr = B.x + B.w - 214, yt = B.y + 74, yb = B.y + B.h - 62;
        const I = m.I;
        const xa = xl + 90, xb = xl + 210;
        const part = (R) => (ac ? { ohms: R, v: 0, i: 0, vac: I * R, iac: I } : { ohms: R, v: I * R, i: I });
        if (ac) D.acSource(g, xl, yt, xl, yb, { r: 19, v: 0, i: 0, vac: m.V, iac: I, label: 'V', value: m.V + ' V', labelSide: 1 });
        else D.battery(g, xl, yt, xl, yb, { volts: m.V, i: -I, label: 'V', value: m.V + ' V', labelSide: 1 });
        D.wire(g, [[xl, yt], [xa, yt]]);
        D.wire(g, [[xb, yt], [xr, yt], [xr, yt + 14]]);
        D.wire(g, [[xr, yb - 14], [xr, yb], [xb, yb]]);
        D.wire(g, [[xa, yb], [xl, yb]]);
        D.resistor(g, xa, yt, xb, yt, Object.assign(part(m.Rc1), { label: 'R_{skin 1}', value: U.fmt(m.Rc1, 'Ω') }));
        D.resistor(g, xr, yt + 14, xr, yb - 14, Object.assign(part(m.Rin), { label: 'R_{inside}', value: U.fmt(m.Rin, 'Ω') }));
        D.resistor(g, xb, yb, xa, yb, Object.assign(part(m.Rc2), { label: path === 'hh' ? 'R_{skin 2}' : 'R_{feet}', value: U.fmt(m.Rc2, 'Ω') }));
        // current arrow and results
        const col = bandColor(T, m.eff.k);
        D.arrow(g, xb + 22, yt - 14, xb + 74, yt - 14, { color: col, width: 2, head: 8 });
        D.label(g, 'I', xb + 48, yt - 28, { size: 13, bold: true, color: col, align: 'center' });
        const rx = xr + 132;
        D.label(g, 'Z = ' + U.fmt(m.Z, 'Ω'), rx, B.y + 96, { size: 13, bold: true, mono: true, color: T.ink, align: 'center' });
        D.label(g, 'I = V / Z', rx, B.y + 126, { size: 12, color: T.muted, align: 'center' });
        D.label(g, U.fmt(I, 'A'), rx, B.y + 152, { size: 17, bold: true, mono: true, color: col, align: 'center' });
        D.label(g, ac ? 'RMS, 60 Hz' : 'DC', rx, B.y + 174, { size: 10.5, color: T.muted, align: 'center' });
      }

      /* ------------------------------------------------------------ effect scale */
      function drawScale(T, B, m) {
        const tl = tShock >= 1 ? '1 s or more' : tShock + ' s';
        K.panel(g, B.x, B.y, B.w, B.h, 'WHAT THE CURRENT DOES  (' + (ac ? '60 Hz AC' : 'DC') + ', shock lasting ' + tl + ')');
        const x0 = B.x + 26, x1 = B.x + B.w - 26, y0 = B.y + 40, hb = 32;
        const lo = -4, hi = 1;
        const X = (I) => x0 + ((K.clamp(Math.log10(Math.max(1e-9, I)), lo, hi) - lo) / (hi - lo)) * (x1 - x0);
        const th = m.th;
        const edges = [1e-4, th.perc, th.letGo, th.vf, 1, 10];
        const names = ['Not felt', 'Felt', ac ? 'Cannot let go' : 'Strong contraction', 'Fibrillation risk', 'Fibrillation, burns'];
        const shortN = ['—', 'Felt', ac ? 'Let-go' : 'Contr.', 'VF', 'VF + burns'];
        g.save();
        g.font = '600 11px ' + T.font;
        for (let k = 0; k < 5; k++) {
          const a = X(edges[k]), b = X(Math.max(edges[k], edges[k + 1]));
          if (b - a < 1) continue;
          g.fillStyle = K.alpha(bandColor(T, k), k === 4 ? 0.36 : 0.2);
          g.fillRect(a, y0, b - a, hb);
          const nm = g.measureText(names[k]).width + 10 < b - a ? names[k] : g.measureText(shortN[k]).width + 6 < b - a ? shortN[k] : '';
          if (nm) D.label(g, nm, (a + b) / 2, y0 + hb / 2, { size: 11, bold: true, color: T.ink, align: 'center' });
        }
        g.strokeStyle = T.line;
        g.lineWidth = 1;
        g.strokeRect(x0, y0, x1 - x0, hb);
        g.restore();
        [[1e-4, '0.1 mA'], [1e-3, '1 mA'], [1e-2, '10 mA'], [0.1, '100 mA'], [1, '1 A'], [10, '10 A']].forEach(([v, s]) => {
          const x = X(v);
          g.save();
          g.strokeStyle = T.muted;
          g.beginPath();
          g.moveTo(x, y0 + hb);
          g.lineTo(x, y0 + hb + 5);
          g.stroke();
          g.restore();
          D.label(g, s, x, y0 + hb + 14, { size: 10.5, color: T.muted, align: v === 1e-4 ? 'left' : v === 10 ? 'right' : 'center', mono: true });
        });
        if (ac) {
          // a GFCI trips at about 5 mA (between 4 and 6 mA)
          const xr = X(0.005);
          K.dashed(g, xr, y0 - 4, xr, y0 + hb + 4, T.accent, [3, 3], 1.4);
          D.label(g, 'GFCI trips: 5 mA', xr - 4, y0 - 6, { size: 10, color: T.accent, align: 'right' });
        }
        // marker
        const xm = X(m.I);
        const col = bandColor(T, m.eff.k);
        g.save();
        g.fillStyle = col;
        g.strokeStyle = T.ink;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(xm, y0 + 2);
        g.lineTo(xm - 7, y0 - 10);
        g.lineTo(xm + 7, y0 - 10);
        g.closePath();
        g.fill();
        g.stroke();
        g.strokeStyle = col;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(xm, y0);
        g.lineTo(xm, y0 + hb);
        g.stroke();
        g.restore();
        D.label(g, U.fmt(m.I, 'A') + ': ' + m.eff.name + ' — ' + m.eff.text + '.', x0, B.y + B.h - 14, { size: 12, bold: true, color: T.ink });
      }

      function narrate(m) {
        let md = '$Z$ = ' + U.fmt(m.Rc1, 'Ω') + ' + ' + U.fmt(m.Rin, 'Ω') + ' + ' + U.fmt(m.Rc2, 'Ω') + ' = ' + U.fmt(m.Z, 'Ω') + ', so $I = V/Z$ = ' + m.V + ' V / ' + U.fmt(m.Z, 'Ω') + ' = **' + U.fmt(m.I, 'A') + '**: ' + m.eff.name.toLowerCase() + '. ';
        if (ac && m.V === 120) md += '**120 V is the voltage of an ordinary US outlet, and it can kill.** ';
        else if (ac && m.V === 240) md += '240 V is the voltage between the two hot wires of a US home (dryers, ranges) and the outlet voltage in most other countries. ';
        if (path === 'hh' && ac) md += 'Hand to hand between hot and neutral, the current goes out on one conductor and comes back on the other, so a GFCI sees no imbalance and **cannot** help. ';
        else if (ac && m.I >= 0.005) md += 'This current returns through ground, so a GFCI, which trips at about 5 mA, would see it and open the circuit in a fraction of a second: it limits how long the shock lasts, not how big it is. ';
        if (m.V >= 50 && m.eff.k < 3) md += 'A small current here does not make this voltage safe: sweat, a cut in the skin or a firmer grip can raise the current many times. ';
        if (path === 'hf-shoes') md += 'Shoes on a dry floor add a lot of resistance, but wet soles or a metal floor remove it: never rely on them. ';
        if (skin !== 'dry') md += 'Water fills the pores of the skin and its resistance collapses. ';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      function frame(dt) {
        const T = ctx.theme();
        const m = model();
        phase += dt * (ac ? 6 : 1);
        const f = K.fit(c, 900, 436);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawPerson(T, { x: 6, y: 6, w: 300, h: 284 }, m);
        drawCircuit(T, { x: 314, y: 6, w: 580, h: 284 }, m);
        drawScale(T, { x: 6, y: 298, w: 888, h: 132 }, m);
        g.restore();
        roZ.set(U.fmt(m.Z, 'Ω'));
        roI.set(U.fmt(m.I, 'A'));
        roE.set(m.eff.name);
        narrate(m);
        ctx.emit(state());
      }

      const api = {};
      const loop = ctx.loop((dt) => frame(dt), { autoplay: true });
      const slV = ctx.slider({ label: 'Touch voltage $V$', min: 0, max: VLIST.length - 1, step: 1, value: vi, fmt: (i) => VLIST[Math.round(i)] + ' V', onInput: (v) => { vi = Math.round(v); loop.redraw(); } });
      const segAC = ctx.segmented({ label: 'Supply', options: [['ac', 'AC 60 Hz'], ['dc', 'DC']], value: ac ? 'ac' : 'dc', onChange: (v) => { ac = v === 'ac'; loop.redraw(); } });
      const segSkin = ctx.segmented({ label: 'Skin', options: [['dry', 'Dry'], ['wet', 'Wet'], ['soaked', 'Soaked']], value: skin, onChange: (v) => { skin = v; loop.redraw(); } });
      const segC = ctx.segmented({ label: 'Contact', options: [['grip', 'Hand grip'], ['finger', 'Fingertip']], value: contact, onChange: (v) => { contact = v; loop.redraw(); } });
      const selP = ctx.select({ label: 'Path', options: Object.keys(K.body.PATHS).map((k) => [k, K.body.PATHS[k].name]), value: path, onChange: (v) => { path = v; loop.redraw(); } });
      const segT = ctx.segmented({ label: 'Shock lasts', options: [['0.1', '0.1 s'], ['0.5', '0.5 s'], ['1', '1 s or more']], value: String(tShock), onChange: (v) => { tShock = Number(v); loop.redraw(); } });
      const roZ = ctx.readout('Body resistance Z');
      const roI = ctx.readout('Current', { big: true });
      const roE = ctx.readout('Effect');

      function state() {
        const m = model();
        return { V: m.V, ac, skin, contact, path, t: tShock, Rc1: m.Rc1, Rin: m.Rin, Rc2: m.Rc2, Z: m.Z, I: m.I, mA: m.I * 1000, band: m.eff.k, effect: m.eff.name };
      }
      Object.assign(api, {
        state,
        set(p) {
          if (p.V != null) { vi = nearestIdx(VLIST, Number(p.V)); slV.set(vi); }
          if (p.ac != null) { ac = !(p.ac === false || p.ac === 'dc'); segAC.set(ac ? 'ac' : 'dc'); }
          if (p.skin && K.body.SKIN[p.skin]) { skin = p.skin; segSkin.set(skin); }
          if (p.contact) { contact = p.contact === 'finger' ? 'finger' : 'grip'; segC.set(contact); }
          if (p.path && K.body.PATHS[p.path]) { path = p.path; selP.input.value = path; }
          if (p.t != null && [0.1, 0.5, 1].includes(Number(p.t))) { tShock = Number(p.t); segT.set(String(tShock)); }
          loop.redraw();
        },
        destroy() {},
      });
      return api;
    },
  });

  /* ====================================================================== rcd-trip */
  const SITUATIONS = {
    normal: 'Normal: the heater runs',
    leak: 'Insulation leaks to the grounded case',
    person: 'Case hot, ground wire broken: a person touches it',
    ln: 'A person touches hot and neutral',
    test: 'Press the TEST button',
  };
  EL.sim('rcd-trip', {
    title: 'Inside a GFCI: currents that should cancel',
    kind: 'animation',
    category: 'analog',
    subcategory: 'practical',
    description: 'In a GFCI (ground-fault circuit interrupter), hot and neutral both pass through one magnetic core. While every amp that goes out comes back, their fields cancel. When some current returns through ground instead, the core is magnetized, the sense coil wakes the trip and the contacts open in a few hundredths of a second.',
    howto:
      '* The circuit is a 120 V, 60 Hz outlet feeding a heater: a black **hot** wire, a white **neutral** and a green or bare **ground** wire to the metal case.\n' +
      '* The animation runs **25 times slower** than real life, so one power-line cycle (16.7 ms at 60 Hz) takes about 0.4 s.\n' +
      '* Pick a **situation**. Watch the residual current $i_{hot} - i_N$ on the strip chart and the time the GFCI takes to trip.\n' +
      '* **Trip level** sets the sensitivity: a US GFCI trips at about 5 mA (it must trip by 6 mA and must not trip below 4 mA). The 30 mA choice is the RCD used in Europe, shown for comparison.\n' +
      '* After a trip, **Reset** closes the contacts again. If the fault is still there, it trips again.\n' +
      '* Try the person touching **hot and neutral**: the current goes out and comes back through the core, so the GFCI cannot tell the person from a load.',
    defaults: { situation: 'normal', load: 12.5, leak: 8, rating: 5 },
    create(root, params, ctx) {
      const c = ctx.canvas({ aspect: 900 / 452, maxHeight: 490 });
      const g = c.g;
      const SLOW = 25;
      let situation = SITUATIONS[params.situation] ? params.situation : 'normal';
      let load = K.clamp(params.load == null ? 12.5 : Number(params.load) || 0, 0, 15);
      let leak = K.clamp(Number(params.leak == null ? 8 : params.leak) || 0, 0, 100);
      let rating = Number(params.rating) === 30 ? 30 : 5; // 5 = US GFCI, 30 = European RCD
      const LINE = 120; // V RMS, hot to neutral
      const FREQ = 60; // Hz
      const devName = () => (rating === 5 ? 'GFCI' : 'RCD');
      let tr = 0; // real seconds since the situation began
      let tripped = false, tripAt = null;
      let hist = [];
      let lastNote = '';
      const zPerson = K.body.impedance(LINE, { skin: 'dry', contact: 'grip', path: 'hf-bare' }).Z;
      const zHands = K.body.impedance(LINE, { skin: 'dry', contact: 'grip', path: 'hh' }).Z;

      /** rms currents (A) with the contacts closed. */
      function currents() {
        const Il = load;
        let fault = 0, IL = Il, IN = Il, body = 0;
        if (situation === 'leak') { fault = leak / 1000; IL = Il + fault; }
        if (situation === 'person') { fault = LINE / zPerson; body = fault; IL = Il + fault; }
        if (situation === 'ln') { body = LINE / zHands; IL = Il + body; IN = Il + body; }
        if (situation === 'test') { fault = 1.5 * rating / 1000; IL = Il + fault; }
        return { Il, fault, IL, IN, body, res: IL - IN };
      }
      /** The residual current (A) at which this device opens. A GFCI must trip by 6 mA and must not trip below
       *  4 mA, so it is modeled at 5 mA. A 30 mA RCD must trip at 30 mA and must not trip at 15 mA: a typical one
       *  goes at about three quarters of its rating. */
      const tripLevel = () => (rating === 5 ? 0.005 : 0.75 * rating / 1000);
      /** A typical opening time: a few hundredths of a second, a little shorter for a heavy fault. */
      function tripTime(res) {
        const IdN = rating / 1000;
        if (res < tripLevel() - 1e-9) return null;
        return Math.min(0.3, (rating === 5 ? 0.02 : 0.01) + 0.025 * (IdN / res));
      }
      function reset(keepTrip) {
        tr = 0;
        hist = [];
        if (!keepTrip) { tripped = false; tripAt = null; }
      }

      function frame(dt) {
        const T = ctx.theme();
        const cur = currents();
        const tt = tripTime(cur.res);
        if (dt > 0) {
          const step = dt / SLOW;
          const t0 = tr;
          tr += step;
          // sample the residual current for the strip chart (every 0.25 ms of real time)
          for (let s = Math.ceil(t0 / 0.00025) * 0.00025; s <= tr; s += 0.00025) {
            const open = tripped || (tt != null && s >= tt);
            hist.push([s, open ? 0 : Math.SQRT2 * cur.res * Math.sin(TAU * FREQ * s)]);
          }
          if (!tripped && tt != null && tr >= tt) { tripped = true; tripAt = tt; }
          if (tr > 0.1) {
            // the chart window is 100 ms: start a new window
            tr = tr - 0.1;
            hist = [];
            if (tripped) tripAt = null;
          }
        }
        const closed = !tripped;
        const m = { IL: closed ? cur.IL : 0, IN: closed ? cur.IN : 0, res: closed ? cur.res : 0, fault: closed ? cur.fault : 0, body: closed ? cur.body : 0, load: closed ? cur.Il : 0 };
        const f = K.fit(c, 900, 452);
        c.clear();
        g.save();
        g.translate(f.ox, f.oy);
        g.scale(f.s, f.s);
        drawScene(T, m, closed, cur);
        drawChart(T, { x: 6, y: 312, w: 888, h: 136 }, cur);
        g.restore();
        roL.set(U.fmt(m.IL, 'A'));
        roN.set(U.fmt(m.IN, 'A'));
        roR.set(U.fmt(m.res, 'A'));
        roS.set(tripped ? 'Tripped' : 'Closed');
        narrate(cur, tt);
        ctx.emit(state());
      }

      function drawScene(T, m, closed, cur) {
        const yL = 96, yN = 166, yPE = 292;
        const xs = 84;
        const live = Math.sin(TAU * FREQ * tr);
        const amp = (I) => (I > 1e-6 ? 5 + 3 * Math.log10(1 + I / 0.001) : 0);
        // supply
        D.acSource(g, xs, yL, xs, yN, { r: 17, v: 0, i: 0, vac: LINE, iac: m.IL, label: LINE + ' V', labelSide: 1 });
        D.label(g, 'panel', xs - 24, yN + 30, { size: 10.5, color: T.muted, align: 'center' });
        // US insulation colors: hot black, neutral white, ground green (or bare)
        const swatch = (x, y, fill) => {
          g.save();
          D.roundRect(g, x, y - 4.5, 9, 9, 2);
          g.fillStyle = fill;
          g.fill();
          g.lineWidth = 1;
          g.strokeStyle = T.muted;
          g.stroke();
          g.restore();
        };
        swatch(106, yL - 12, '#1c1c1e');
        D.label(g, 'hot', 120, yL - 12, { size: 10.5, bold: true, color: T.muted });
        swatch(93, yN - 12, '#ffffff');
        D.label(g, 'neutral', 106, yN - 12, { size: 10.5, bold: true, color: T.muted });
        D.wire(g, [[xs, yL], [168, yL]], { vac: LINE });
        D.wire(g, [[xs, yN], [168, yN]]);
        D.wire(g, [[xs, yN], [xs, yPE]]);
        D.ground(g, xs, yPE);
        D.label(g, 'neutral bonded to ground at the panel', xs + 8, yPE - 34, { size: 10, color: T.muted });
        // the GFCI (or RCD) box
        K.dashBox(g, 150, 32, 296, 214, K.alpha(T.accent, 0.8), 12);
        D.label(g, devName() + ' (' + rating + ' mA)', 160, 46, { size: 12, bold: true, color: T.accent });
        // once tripped, a click on a contact resets the device, as its Reset button does
        const rearm = closed ? undefined : () => { reset(); loop.redraw(); };
        D.switch(g, 168, yL, 214, yL, { closed, v: 0, i: 0, vac: 0, iac: closed ? m.IL : 0, toggle: rearm });
        D.switch(g, 168, yN, 214, yN, { closed, v: 0, i: 0, vac: 0, iac: closed ? m.IN : 0, toggle: rearm });
        K.dashed(g, 191, yL + (closed ? 2 : -8), 191, yN + 12, T.muted, [3, 3], 1.4);
        // the core (behind the wires)
        const cx = 300, cy = (yL + yN) / 2;
        const net = Math.abs(m.res);
        g.save();
        g.lineWidth = 10;
        g.strokeStyle = net > 1e-4 ? K.mix(T.metal || T.muted, T.bad, Math.min(1, 0.3 + net / (rating / 1000))) : (T.metal || T.muted);
        g.beginPath();
        g.ellipse(cx, cy, 20, 58, 0, 0, TAU);
        g.stroke();
        g.restore();
        D.wire(g, [[214, yL], [430, yL], [560, yL]], { vac: closed ? LINE : 0 });
        D.wire(g, [[214, yN], [430, yN], [560, yN]]);
        // front of the core over the wires
        g.save();
        g.lineWidth = 10;
        g.strokeStyle = net > 1e-4 ? K.mix(T.metal || T.muted, T.bad, Math.min(1, 0.3 + net / (rating / 1000))) : (T.metal || T.muted);
        g.beginPath();
        g.ellipse(cx, cy, 20, 58, 0, Math.PI * 0.55, Math.PI * 1.45);
        g.stroke();
        g.restore();
        D.label(g, 'core', cx + 26, cy - 50, { size: 10.5, color: T.muted });
        // sense coil and detector
        g.save();
        g.strokeStyle = T.copper || T.warn;
        g.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          g.ellipse(cx - 9 + k * 6, cy + 52, 4, 8, 0, 0, TAU);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(cx + 12, cy + 56);
        g.lineTo(cx + 40, cy + 92);
        g.lineTo(352, cy + 92);
        g.stroke();
        g.restore();
        const trigger = closed && net >= tripLevel() - 1e-9;
        g.save();
        D.roundRect(g, 352, cy + 80, 82, 26, 6);
        g.fillStyle = trigger ? K.alpha(T.bad, 0.3) : K.alpha(T.panel, 0.9);
        g.fill();
        g.strokeStyle = trigger ? T.bad : T.line;
        g.stroke();
        g.restore();
        D.label(g, 'detector', 393, cy + 93, { size: 11, bold: true, color: T.ink, align: 'center' });
        D.arrow(g, 352, cy + 100, 204, cy + 100, { color: trigger || !closed ? T.bad : T.muted, width: 1.4, head: 7, dash: [4, 3] });
        D.label(g, 'trip', 236, cy + 90, { size: 10.5, color: T.muted });
        // the appliance
        g.save();
        D.roundRect(g, 560, 50, 210, 196, 14);
        g.fillStyle = K.alpha(T.metal || T.muted, T.dark ? 0.18 : 0.14);
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = T.metal || T.muted;
        g.stroke();
        g.restore();
        D.label(g, 'appliance (metal case)', 665, 64, { size: 11, bold: true, color: T.muted, align: 'center' });
        const RL = cur.Il > 0 ? LINE / cur.Il : Infinity;
        D.wire(g, [[560, yL], [640, yL], [640, yL + 8]], { vac: closed ? LINE : 0 });
        D.wire(g, [[640, yN - 8], [640, yN], [560, yN]]);
        D.resistor(g, 640, yL + 8, 640, yN - 8, { ohms: RL, v: 0, i: 0, vac: closed && RL < Infinity ? LINE : 0, iac: m.load, len: 44, label: 'heater', value: U.fmt(cur.Il, 'A') });
        // the equipment ground wire from the case
        const peBroken = situation === 'person';
        D.wire(g, [[600, 246], [600, yPE]], { color: T.good });
        if (!peBroken) D.wire(g, [[600, yPE], [xs, yPE]], { color: T.good });
        else {
          D.wire(g, [[600, yPE], [500, yPE]], { color: T.good });
          D.wire(g, [[470, yPE], [xs, yPE]], { color: T.good });
          D.label(g, '✕ broken', 485, yPE - 12, { size: 11, bold: true, color: T.bad, align: 'center' });
        }
        swatch(196, yPE + 14, '#22a356');
        D.label(g, 'equipment ground (green or bare)', 210, yPE + 14, { size: 10.5, color: T.good });
        // leak or fault from hot to the case
        if (situation === 'leak' || situation === 'person') {
          const Rf = situation === 'leak' ? (leak > 0 ? LINE / (leak / 1000) : Infinity) : 1;
          // the leak sits below the neutral wire, so the neutral does not seem to pass through it
          D.wire(g, [[600, yL], [600, situation === 'leak' ? yN + 12 : yL + 10]], {});
          if (situation === 'leak') D.resistor(g, 600, yN + 12, 600, 236, { ohms: Rf, v: 0, i: 0, vac: closed && leak > 0 ? LINE : 0, iac: m.fault, len: 34, box: true, color: T.bad, label: 'leak', value: leak + ' mA', labelSide: -1 });
          else D.wire(g, [[600, yL + 10], [600, 236]], { color: T.bad, dash: [5, 3] });
          D.wire(g, [[600, 236], [600, 246]], { color: T.good });
          if (closed && m.fault > 0) dots(g, [[600, yL], [600, yPE], [xs, yPE], [xs, yN]], amp(m.fault) * live * 3, T.bad, 18, 3);
        }
        // the person
        if (situation === 'person' || situation === 'ln') {
          const px = 836, hy = 112;
          const bodyCol = K.alpha(T.muted, T.dark ? 0.55 : 0.42);
          g.save();
          g.lineCap = 'round';
          g.strokeStyle = bodyCol;
          g.lineWidth = 8;
          g.beginPath();
          if (situation === 'person') {
            g.moveTo(px - 6, hy + 30);
            g.lineTo(782, 150);
          } else {
            g.moveTo(px - 6, hy + 26);
            g.lineTo(784, yL);
            g.moveTo(px - 6, hy + 34);
            g.lineTo(784, yN);
          }
          g.moveTo(px, hy + 100);
          g.lineTo(px - 12, yPE - 6);
          g.moveTo(px, hy + 100);
          g.lineTo(px + 12, yPE - 6);
          g.stroke();
          g.fillStyle = bodyCol;
          D.roundRect(g, px - 15, hy + 18, 30, 86, 10);
          g.fill();
          g.beginPath();
          g.arc(px, hy, 13, 0, TAU);
          g.fill();
          g.restore();
          const glow = m.body > 0 ? T.bad : T.muted;
          if (situation === 'person') {
            D.wire(g, [[770, 150], [784, 150]], { color: T.metal || T.muted });
            D.meterPart(g, 'resistor', 784, 150, px, yPE, { ohms: zPerson, v: 0, i: 0, vac: m.body > 0 ? LINE : 0, iac: m.body });
            D.wire(g, [[px, yPE], [px, yPE + 4]], {});
            D.ground(g, px, yPE + 4);
            if (m.body > 0) dots(g, [[784, 150], [px, hy + 40], [px, yPE - 6]], amp(m.body) * live * 3, glow, 14, 3);
          } else {
            D.wire(g, [[640, yL], [784, yL]], { vac: closed ? LINE : 0 });
            D.wire(g, [[640, yN], [784, yN]]);
            D.meterPart(g, 'resistor', 784, yL, 784, yN, { ohms: zHands, v: 0, i: 0, vac: m.body > 0 ? LINE : 0, iac: m.body });
            if (m.body > 0) dots(g, [[784, yL], [px - 6, hy + 30], [784, yN]], amp(m.body) * live * 3, glow, 14, 3);
            D.label(g, 'shoes on a dry floor', px, yPE + 14, { size: 10, color: T.muted, align: 'center' });
          }
          D.label(g, m.body > 0 ? U.fmt(m.body, 'A') + ' through the body' : 'no current now', px - 4, 44, { size: 11, bold: true, color: glow, align: 'center' });
        }
        // the test path: a resistor from hot after the core to neutral before it
        if (situation === 'test') {
          D.wire(g, [[410, yL], [410, 52], [250, 52], [250, yN - 18]], { overlay: true, color: T.warn, dash: [5, 3], width: 2 });
          D.wire(g, [[250, yN - 18], [250, yN]], { overlay: true, color: T.warn, dash: [5, 3], width: 2 });
          D.label(g, 'TEST resistor', 330, 42, { size: 10.5, bold: true, color: T.warn, align: 'center' });
          if (closed) dots(g, [[410, yL], [410, 52], [250, 52], [250, yN]], amp(m.fault) * live * 3, T.warn, 16, 2.6);
        }
        // load current dots on hot and neutral
        if (closed && m.IL > 0) {
          dots(g, [[xs, yL], [640, yL]], amp(m.IL) * live * 3, T.trace1 || T.accent, 22, 3);
          dots(g, [[640, yN], [xs, yN]], amp(m.IN) * live * 3, T.trace2 || T.digital, 22, 3);
        }
        // status
        const tms = (tr * 1000).toFixed(1);
        D.label(g, tripped ? 'TRIPPED after ' + (tripAt != null ? (tripAt * 1000).toFixed(0) + ' ms' : 'the fault') : 't = ' + tms + ' ms  (25× slower)', 450, 20, { size: 12, bold: true, mono: true, color: tripped ? T.bad : T.ink, align: 'center' });
      }

      function drawChart(T, B, cur) {
        K.panel(g, B.x, B.y, B.w, B.h, 'RESIDUAL CURRENT  i(hot) − i(neutral)  (what the core senses)');
        const x0 = B.x + 64, x1 = B.x + B.w - 16, ym = B.y + B.h / 2 + 8, hh = (B.h - 42) / 2;
        const IdN = rating / 1000;
        const full = Math.max(1.6 * Math.SQRT2 * IdN, 1.2 * Math.SQRT2 * Math.abs(cur.res));
        const Y = (v) => ym - (v / full) * hh;
        const X = (t) => x0 + (t / 0.1) * (x1 - x0);
        g.save();
        g.strokeStyle = T.grid;
        g.lineWidth = 1;
        for (let k = 0; k <= 10; k++) {
          g.beginPath();
          g.moveTo(X(k * 0.01), ym - hh);
          g.lineTo(X(k * 0.01), ym + hh);
          g.stroke();
        }
        g.strokeStyle = T.line;
        g.beginPath();
        g.moveTo(x0, ym);
        g.lineTo(x1, ym);
        g.stroke();
        g.restore();
        [1, -1].forEach((sg) => K.dashed(g, x0, Y(sg * Math.SQRT2 * IdN), x1, Y(sg * Math.SQRT2 * IdN), T.bad, [5, 4], 1.2));
        D.label(g, (rating === 5 ? 'trip level ' : 'rated ') + rating + ' mA RMS (peak ' + (Math.SQRT2 * rating).toFixed(0) + ' mA)', x1 - 4, Y(Math.SQRT2 * IdN) - 8, { size: 10, color: T.bad, align: 'right' });
        D.label(g, '+' + U.fmt(full, 'A'), x0 - 6, ym - hh + 2, { size: 10, color: T.muted, align: 'right', mono: true });
        D.label(g, '0', x0 - 6, ym, { size: 10, color: T.muted, align: 'right', mono: true });
        D.label(g, '−' + U.fmt(full, 'A'), x0 - 6, ym + hh - 2, { size: 10, color: T.muted, align: 'right', mono: true });
        D.label(g, '0', X(0), ym + hh + 9, { size: 10, color: T.muted, align: 'center', mono: true });
        D.label(g, '50 ms', X(0.05), ym + hh + 9, { size: 10, color: T.muted, align: 'center', mono: true });
        D.label(g, '100 ms', X(0.1), ym + hh + 9, { size: 10, color: T.muted, align: 'right', mono: true });
        if (hist.length > 1) {
          g.save();
          g.strokeStyle = T.trace3 || T.warn;
          g.lineWidth = 2;
          g.beginPath();
          hist.forEach((p, i) => {
            const x = X(p[0]), y = Y(K.clamp(p[1], -full, full));
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          });
          g.stroke();
          g.restore();
        }
        if (tripAt != null && tripAt <= 0.1) {
          K.dashed(g, X(tripAt), ym - hh, X(tripAt), ym + hh, T.bad, [2, 3], 1.6);
          D.label(g, 'contacts open', X(tripAt) + 5, ym - hh + 10, { size: 10.5, bold: true, color: T.bad });
        }
      }

      function narrate(cur, tt) {
        let md = '';
        const ma = (I) => U.fmt(I, 'A');
        const dev = devName();
        const a = rating === 5 ? 'a ' : 'an ';
        const limits = rating === 5 ? 'a GFCI must trip by 6 mA and must not trip below 4 mA' : 'a 30 mA RCD must trip at 30 mA and must not trip below 15 mA';
        if (situation === 'normal') md = 'Every amp that goes out on the hot wire comes back on the neutral: ' + ma(cur.IL) + ' each way. Their magnetic fields in the core cancel, the sense coil sees nothing, and the ' + dev + ' stays closed whatever the load. (Too much load current is the circuit breaker’s job, not the ' + dev + '’s.)';
        else if (situation === 'ln') md = '**The ' + dev + ' cannot help here.** ' + ma(cur.body) + ' flows through the person from hot to neutral, and it goes out and back through the core like any load, so the residual current is zero. At 120 V that current can kill. Only insulation, isolation and keeping hands off energized parts protect against this.';
        else if (tt == null) md = 'The residual current is ' + ma(cur.res) + ', below the level that trips this ' + dev + ' (' + limits + '). It stays closed.';
        else if (situation === 'person') md = ma(cur.body) + ' flows through the person to ground: enough to cause fibrillation if it lasted a second. The core sees a residual of ' + ma(cur.res) + ' and the ' + dev + ' opens after about **' + (tt * 1000).toFixed(0) + ' ms** (a typical figure). That short time is what saves the person: ' + a + dev + ' limits how long a shock lasts, not how big it is.';
        else if (situation === 'test') md = 'The TEST button sends about ' + ma(cur.fault) + ' from hot, after the core, back to neutral before it, so it passes through the core only once. The ' + dev + ' should trip at once: press it every month.';
        else md = 'The leak sends ' + ma(cur.fault) + ' home through the ground wire instead of the neutral, so the currents in the core differ by that much. The ' + dev + ' opens after about **' + (tt * 1000).toFixed(0) + ' ms** (a typical figure).';
        if (md !== lastNote) {
          lastNote = md;
          ctx.note(md);
        }
      }

      const loop = ctx.loop((dt) => frame(dt), { autoplay: true });
      ctx.playbar(loop, { reset: () => reset() });
      const selS = ctx.select({ label: 'Situation', options: Object.keys(SITUATIONS).map((k) => [k, SITUATIONS[k]]), value: situation, onChange: (v) => { situation = v; reset(); loop.redraw(); } });
      const slLoad = ctx.slider({ label: 'Heater current', min: 0, max: 15, step: 0.5, value: load, fmt: (v) => v + ' A', onInput: (v) => { load = v; loop.redraw(); } });
      const slLeak = ctx.slider({ label: 'Leak current', min: 0, max: 100, step: 1, value: leak, fmt: (v) => v + ' mA', onInput: (v) => { leak = v; reset(tripped); loop.redraw(); } });
      const segR = ctx.segmented({ label: 'Trip level', options: [['5', '5 mA (GFCI)'], ['30', '30 mA (RCD, Europe)']], value: String(rating), onChange: (v) => { rating = Number(v); reset(); loop.redraw(); } });
      ctx.button('Reset', () => { reset(); loop.redraw(); }, 'small', 'reset');
      const roL = ctx.readout('Hot current', { color: 'var(--c-trace1)' });
      const roN = ctx.readout('Neutral current', { color: 'var(--c-trace2)' });
      const roR = ctx.readout('Residual current');
      const roS = ctx.readout('Contacts', { big: true });

      function state() {
        const cur = currents();
        const tt = tripTime(cur.res);
        return { situation, load, leak, rating, IL: tripped ? 0 : cur.IL, IN: tripped ? 0 : cur.IN, residual: cur.res, bodyCurrent: cur.body, willTrip: tt != null, tripMs: tt != null ? tt * 1000 : null, tripped, t: tr * 1000 };
      }
      return {
        state,
        set(p) {
          if (p.situation && SITUATIONS[p.situation]) { situation = p.situation; selS.input.value = situation; reset(); }
          if (p.load != null) { load = K.clamp(Number(p.load) || 0, 0, 15); slLoad.set(load); }
          if (p.leak != null) { leak = K.clamp(Number(p.leak), 0, 100); slLeak.set(leak); reset(); }
          if (p.rating != null) { rating = Number(p.rating) === 30 ? 30 : 5; segR.set(String(rating)); reset(); }
          if (p.reset) reset();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
