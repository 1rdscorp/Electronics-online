/* Magnetism & Electromagnetism — lesson: Electromagnetism and the B-H curve */
(function () {
  'use strict';
  const K = EL.magKit;
  const fig = K.fig;
  const MU0 = 4 * Math.PI * 1e-7;
  /** thousands separators from five digits up, as the lesson text writes large numbers */
  const commas = (n) => (Math.abs(n) < 10000 ? String(Math.round(n)) : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','));

  /** Field around a straight wire: side view and two end-on views. */
  function wireSvg() {
    const b = fig(700, 280, 'The magnetic field around a current-carrying wire forms circles around it, weaker farther out; with the current coming out of the page the field runs counterclockwise, with the current going into the page it runs clockwise');
    const C = b.C;
    b.panel(10, 10, 270, 260, 'Side view');
    const wx = 118;
    const ys = [92, 142, 192];
    // back halves of the field circles, then the wire, then the front halves
    ys.forEach((y) => {
      b.path('M' + (wx - 62) + ',' + y + ' A62,16 0 0 1 ' + (wx + 62) + ',' + y, { c: C.field, w: 1.6, dash: '4 4' });
      b.tri(wx - 12, y - 15.6, Math.PI, { s: 8 });
    });
    b.line(wx, 232, wx, 52, { c: C.copper, w: 6 });
    ys.forEach((y) => {
      b.path('M' + (wx - 62) + ',' + y + ' A62,16 0 0 0 ' + (wx + 62) + ',' + y, { c: C.field, w: 2.2 });
      b.tri(wx + 14, y + 15.6, 0, { s: 9 });
    });
    b.arrow(204, 190, 204, 104, { c: C.analog, w: 2.6, head: 10 });
    b.text(214, 152, 'current I', { a: 'l', sz: 13, b: 1, c: C.analog });
    b.text(204, 88, 'thumb', { sz: 12.5, c: C.analog });
    b.text(145, 256, 'right hand: fingers curl with the field', { sz: 12.5, c: C.field });
    b.panel(290, 10, 400, 260, 'End-on views');
    const ring = (cx, cy, out) => {
      [[22, 2.4], [42, 1.9], [66, 1.4]].forEach(([r, w]) => {
        b.circle(cx, cy, r, { c: C.field, w });
        // counterclockwise on screen when the current comes out of the page
        const up = out ? -Math.PI / 2 : Math.PI / 2;
        b.tri(cx + r, cy, up, { s: 8 });
        b.tri(cx - r, cy, -up, { s: 8 });
      });
      if (out) b.out(cx, cy, 11);
      else b.into(cx, cy, 11);
    };
    ring(392, 118, true);
    ring(588, 118, false);
    b.text(392, 208, 'current out of the page', { sz: 13, b: 1, c: C.analog });
    b.text(392, 226, 'field counterclockwise', { sz: 12.5, c: C.field, b: 1 });
    b.text(588, 208, 'current into the page', { sz: 13, b: 1, c: C.analog });
    b.text(588, 226, 'field clockwise', { sz: 12.5, c: C.field, b: 1 });
    b.text(490, 256, 'the circles thin out: the field is weaker farther from the wire', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Two windings with the same ampere-turns. */
  function mmfSvg() {
    const b = fig(670, 214, 'Two coils on the same iron bar with the same magnetomotive force: 400 turns of thin wire carrying 0.25 amperes and 100 turns of thick wire carrying 1 ampere both give 100 ampere-turns');
    const C = b.C;
    const draw = (px, title, n, w, cur, formula, note) => {
      b.panel(px, 10, 320, 194, title);
      const x0 = px + 44;
      b.rect(x0, 66, 190, 28, { fill: C.metal, fop: 0.5, c: C.ink, w: 1.6, r: 3 });
      b.turns(x0 + 14, 66, 162, 28, { n, w, lean: 6 });
      const xa = x0 + 14 + 81 / n - 3, xb = x0 + 14 + 162 - 81 / n - 3;
      b.wire([[xa, 98], [xa, 124]], { c: C.ink });
      b.wire([[xb, 98], [xb, 124]], { c: C.ink });
      b.term(xa, 124);
      b.term(xb, 124);
      b.arrow(xa + 12, 122, xa + 12, 104, { c: C.analog, w: 2, head: 7 });
      b.text(xa + 22, 119, cur, { a: 'l', sz: 12.5, b: 1, c: C.analog });
      [72, 80, 88].forEach((y) => b.fline([[x0 + 194, y], [x0 + 250, y]], { at: [0.8], w: 2, s: 8 }));
      b.text(px + 160, 158, formula, { b: 1, sz: 13.5 });
      b.text(px + 160, 180, note, { sz: 12.5, c: C.muted });
    };
    draw(10, '400 turns of thin wire', 20, 2, '0.25 A', 'F = N · I = 400 × 0.25 A = 100 At', 'many turns, small current');
    draw(340, '100 turns of thick wire', 5, 5, '1 A', 'F = N · I = 100 × 1 A = 100 At', 'few turns, large current: the same flux');
    return b.svg();
  }

  /** The same mmf around a short path and around a long one. */
  function intensitySvg() {
    const b = fig(670, 250, 'The same 100 ampere-turns on two ring cores: around a mean path of 0.25 meters the field intensity is 400 ampere-turns per meter, around a path of 0.5 meters it is 200');
    const C = b.C;
    const ring = (px, title, cx, r, len, H, tx) => {
      b.panel(px, 10, 320, 230, title);
      const cy = 138;
      b.circle(cx, cy, r, { c: C.metal, w: 18, op: 0.55 });
      b.circle(cx, cy, r + 9, { c: C.ink, w: 1.4 });
      b.circle(cx, cy, r - 9, { c: C.ink, w: 1.4 });
      b.circle(cx, cy, r, { c: C.accent, w: 1.8, dash: '6 4' });
      // the winding: five turns across the wall on the left
      [-28, -14, 0, 14, 28].forEach((dy) => {
        const a = Math.PI + dy / r;
        b.line(cx + (r - 13) * Math.cos(a - 0.05), cy + (r - 13) * Math.sin(a - 0.05), cx + (r + 13) * Math.cos(a + 0.05), cy + (r + 13) * Math.sin(a + 0.05), { c: C.copper, w: 3.4 });
      });
      b.text(tx, 96, 'F = 100 At', { a: 'l', sz: 13, b: 1, c: C.copper });
      b.text(tx, 118, 'mean path l = ' + len, { a: 'l', sz: 13, b: 1, c: C.accent });
      b.text(tx, 150, 'H = F / l', { a: 'l', sz: 13.5, b: 1 });
      b.text(tx, 170, '= ' + H, { a: 'l', sz: 13.5, b: 1 });
    };
    ring(10, 'Short path', 86, 34, '0.25 m', '400 At/m', 172);
    ring(340, 'Path twice as long', 436, 68, '0.5 m', '200 At/m', 540);
    b.text(172, 206, 'the mmf is concentrated', { a: 'l', sz: 12.5, c: C.muted });
    b.text(540, 206, 'spread thinner', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** Electric circuit and magnetic circuit side by side. */
  function circuitSvg() {
    const b = fig(700, 270, 'An electric circuit and a magnetic circuit compared: an emf drives a current through a resistance; a magnetomotive force, the ampere-turns of a coil, drives flux around an iron core through its reluctance, most of which is in the air gap');
    const C = b.C;
    b.panel(10, 10, 300, 250, 'Electric circuit');
    b.wire([[88, 106], [88, 72], [214, 72], [214, 100]]);
    b.wire([[214, 160], [214, 188], [88, 188], [88, 154]]);
    b.bat(88, 106, 88, 154);
    b.res(214, 100, 214, 160);
    b.text(64, 128, 'emf', { a: 'r', sz: 12.5, c: C.accent, b: 1 });
    b.text(64, 146, 'E', { a: 'r', sz: 14, c: C.accent, b: 1, it: 1 });
    b.text(230, 128, 'resistance', { a: 'l', sz: 12.5 });
    b.text(230, 146, 'R', { a: 'l', sz: 14, b: 1, it: 1 });
    b.flow(151, 72, 1, 0);
    b.flow(151, 188, -1, 0);
    b.text(151, 60, 'current I', { sz: 12.5, c: C.analog, b: 1 });
    b.text(160, 226, 'I = E / R', { b: 1, sz: 15 });
    b.text(160, 246, 'the emf drives current around the loop', { sz: 12.5, c: C.muted });
    b.panel(320, 10, 370, 250, 'Magnetic circuit');
    // the core, with an air gap in its right-hand leg
    const x0 = 448, x1 = 636, y0 = 52, y1 = 192, t = 28;
    b.path('M' + x0 + ',' + y0 + ' H' + x1 + ' V116 H' + (x1 - t) + ' V' + (y0 + t) + ' H' + (x0 + t) + ' V' + (y1 - t) + ' H' + (x1 - t) + ' V128 H' + x1 + ' V' + y1 + ' H' + x0 + ' Z', { fill: C.metal, fop: 0.5, c: C.ink, w: 1.6 });
    b.turnsV(x0, 84, t, 76, { n: 6, w: 3.6 });
    b.wire([[x0 - 4, 87], [x0 - 26, 87]]);
    b.wire([[x0 - 4, 157], [x0 - 26, 157]]);
    b.term(x0 - 26, 87);
    b.term(x0 - 26, 157);
    b.text(x0 - 36, 108, 'mmf', { a: 'r', sz: 12.5, c: C.accent, b: 1 });
    b.text(x0 - 36, 125, 'F = N · I', { a: 'r', sz: 13, c: C.accent, b: 1 });
    b.text(x0 - 36, 144, 'N turns', { a: 'r', sz: 12, c: C.copper, b: 1 });
    const m = t / 2;
    b.path('M' + (x0 + m) + ',' + (y1 - m) + ' V' + (y0 + m) + ' H' + (x1 - m) + ' V' + (y1 - m) + ' Z', { c: C.field, w: 2, dash: '7 5' });
    b.tri(542, y0 + m, 0, { s: 10 });
    b.tri(542, y1 - m, Math.PI, { s: 10 });
    b.text(542, 104, 'flux Φ', { sz: 13, c: C.field, b: 1 });
    b.text(542, 122, 'reluctance ℛ', { sz: 12.5 });
    b.text(x1 - t - 8, 152, 'air gap', { a: 'r', sz: 12.5, c: C.bad, b: 1 });
    b.arrow(x1 - t - 4, 142, x1 - t + 6, 126, { c: C.bad, w: 1.6, head: 6 });
    b.text(505, 226, 'Φ = F / ℛ', { b: 1, sz: 15 });
    b.text(505, 246, 'the mmf drives flux around the core', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The iron ring of the air-gap example, closed and with its gap. */
  function gapRingSvg() {
    const b = fig(700, 250, 'An iron ring with a mean length of 20 centimeters, a cross-section of 4 square centimeters and a relative permeability of 2000, wound with a 200-turn coil carrying 0.5 amperes: on the left the ring is closed, on the right a 1 millimeter air gap has been cut in it');
    const C = b.C;
    const ring = (px, title, gap) => {
      b.panel(px, 10, 335, 230, title);
      const cx = px + 100, cy = 134, r = 62;
      b.circle(cx, cy, r, { c: C.metal, w: 24, op: 0.55 });
      b.circle(cx, cy, r + 12, { c: C.ink, w: 1.4 });
      b.circle(cx, cy, r - 12, { c: C.ink, w: 1.4 });
      b.circle(cx, cy, r, { c: C.accent, w: 1.6, dash: '6 4' });
      [-36, -24, -12, 0, 12, 24, 36].forEach((dy) => {
        const a = Math.PI + dy / r;
        b.line(cx + (r - 16) * Math.cos(a - 0.04), cy + (r - 16) * Math.sin(a - 0.04), cx + (r + 16) * Math.cos(a + 0.04), cy + (r + 16) * Math.sin(a + 0.04), { c: C.copper, w: 3.4 });
      });
      if (gap) {
        b.rect(cx + r - 14, cy - 3.5, 28, 7, { fill: C.bg, c: 'none', w: 0 });
        b.line(cx + r - 12, cy - 3.5, cx + r + 12, cy - 3.5, { c: C.ink, w: 1.4 });
        b.line(cx + r - 12, cy + 3.5, cx + r + 12, cy + 3.5, { c: C.ink, w: 1.4 });
      }
      return [cx, cy, r];
    };
    const tx = 198;
    ring(10, '(a) The closed ring', false);
    b.text(tx, 82, '200 turns, 0.5 A', { a: 'l', sz: 13, b: 1, c: C.copper });
    b.text(tx, 108, 'mean length 20 cm', { a: 'l', sz: 13, b: 1, c: C.accent });
    b.text(tx, 134, 'cross-section 4 cm²', { a: 'l', sz: 13 });
    b.text(tx, 160, 'iron: µ_r = 2000', { a: 'l', sz: 13 });
    b.text(tx, 196, 'Φ = ?,\u00a0\u00a0B = ?', { a: 'l', sz: 13.5, b: 1 });
    const g = ring(355, '(b) With a 1 mm gap', true);
    b.leader(g[0] + g[2] + 16, g[1], 543, 108);
    b.text(546, 104, '1 mm of air', { a: 'l', sz: 13, b: 1, c: C.bad });
    b.text(546, 122, '(µ_r = 1)', { a: 'l', sz: 12.5, c: C.bad });
    b.text(546, 152, 'same ring,', { a: 'l', sz: 12.5, c: C.muted });
    b.text(546, 169, 'coil and current', { a: 'l', sz: 12.5, c: C.muted });
    b.text(546, 196, 'Φ = ?,\u00a0\u00a0B = ?', { a: 'l', sz: 13.5, b: 1 });
    return b.svg();
  }

  /** The two magnetic circuits of the air-gap example as their electric twins, with the results. */
  function gapSolvedSvg() {
    const A = 4e-4;
    const F = 200 * 0.5;
    const rFe = 0.2 / (2000 * MU0 * A);
    const rGap = 0.001 / (MU0 * A);
    const phiA = F / rFe;
    const phiB = F / (rFe + rGap);
    const b = fig(700, 240, 'The two magnetic circuits drawn like electric circuits: 100 ampere-turns drive 503 microwebers through the iron’s reluctance of 199,000 ampere-turns per weber; with the gap’s 1,990,000 ampere-turns per weber in series the same mmf drives only 46 microwebers');
    const C = b.C;
    const loop = (px, title, gap, phi) => {
      b.panel(px, 10, 335, 220, title);
      const xa = px + 44, xb = px + 204;
      b.wire([[xa, 104], [xa, 78], [xa + 40, 78]]);
      b.res(xa + 40, 78, xb - 40, 78);
      b.wire([[xb - 40, 78], [xb, 78], [xb, gap ? 100 : 160]]);
      if (gap) {
        b.res(xb, 100, xb, 160, { c: C.bad });
        b.text(xb + 20, 126, 'ℛ_{gap} =', { a: 'l', sz: 12.5, b: 1, c: C.bad });
        b.text(xb + 20, 143, commas(Math.round(rGap / 1e4) * 1e4) + ' At/Wb', { a: 'l', sz: 12.5, b: 1, c: C.bad });
      }
      b.wire([[xb, 160], [xb, 182], [xa, 182], [xa, 152]]);
      b.bat(xa, 104, xa, 152, { plusSide: 1 });
      b.text(xa + 26, 126, 'F =', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text(xa + 26, 143, '100 At', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text((xa + xb) / 2, 62, 'ℛ_{Fe} = ' + commas(Math.round(rFe / 1e3) * 1e3) + ' At/Wb', { sz: 12.5, b: 1 });
      b.flow((xa + xb) / 2 + 6, 182, -1, 0, C.field);
      b.text((xa + xb) / 2, 170, 'Φ = ' + Math.round(phi * 1e6) + ' µWb', { sz: 13, b: 1, c: C.field });
      b.text(px + 167, 214, 'B = Φ / A = ' + (phi / A).toFixed(2) + ' T', { sz: 13.5, b: 1 });
    };
    loop(10, '(a) Iron only', false, phiA);
    loop(355, '(b) Iron and gap in series', true, phiB);
    return b.svg();
  }

  /** Initial magnetization curve of the iron core used in the solenoid sim: B = Bs·tanh(µ0·µi·H/Bs) + µ0·H. */
  function bhCurveSvg() {
    const BS = 1.6, MUI = 2000;
    const B = (H) => BS * Math.tanh((MU0 * MUI * H) / BS) + MU0 * H;
    const b = fig(700, 350, 'B-H curve of an iron core: flux density rises steeply at low field intensity, bends over at the knee and flattens toward saturation at about 1.6 teslas; the relative permeability falls from about 1940 at 200 ampere-turns per meter to about 425 at 3000; the line for air lies almost on the axis');
    const C = b.C;
    const g = { x: 72, y: 36, w: 590, h: 250, x0: 0, x1: 3000, y0: 0, y1: 1.8 };
    const P = b.plot(g);
    const band = (h0, h1, c) => b.rect(P.X(h0), g.y, P.X(h1) - P.X(h0), g.h, { fill: c, fop: 0.09, c: 'none', w: 0 });
    band(0, 350, C.good);
    band(350, 1300, C.warn);
    band(1300, 3000, C.bad);
    P.xticks([0, 500, 1000, 1500, 2000, 2500, 3000], (v) => commas(v), { grid: false });
    P.yticks([0, 0.4, 0.8, 1.2, 1.6], (v) => (v ? v.toFixed(1) : '0'));
    P.axes();
    b.text(g.x, 24, 'B (T)', { a: 'l', b: 1, sz: 13 });
    b.text(g.x + g.w / 2, 326, 'field intensity H (At/m)', { b: 1, sz: 13 });
    b.line(P.X(0), P.Y(BS), P.X(3000), P.Y(BS), { c: C.muted, w: 1.4, dash: '6 4' });
    P.curve((H) => MU0 * H, 0, 3000, { c: C.muted, w: 2, n: 2 });
    P.curve(B, 0, 3000, { n: 200, w: 2.8 });
    b.text(P.X(175), g.y + 18, 'steep', { sz: 13, b: 1, c: C.good });
    b.text(P.X(825), g.y + 18, 'knee', { sz: 13, b: 1, c: C.warn });
    b.text(P.X(2150), g.y + 18, 'saturation', { sz: 13, b: 1, c: C.bad });
    b.text(P.X(2990), P.Y(BS) + 17, 'iron core: levels off near 1.6 T', { a: 'r', sz: 12.5, c: C.accent, b: 1 });
    [[200, 12, 6, 'l'], [1000, 10, 22, 'l'], [3000, -10, 40, 'r']].forEach(([H, dx, dy, a]) => {
      const y = B(H);
      b.circle(P.X(H), P.Y(y), 4.5, { fill: C.accent, c: 'none', w: 0 });
      b.text(P.X(H) + dx, P.Y(y) + dy, y.toFixed(2) + ' T: µ_r ≈ ' + commas(Math.round(y / (MU0 * H) / (H > 2000 ? 5 : 10)) * (H > 2000 ? 5 : 10)), { a, sz: 12.5, b: 1, halo: true });
    });
    b.text(P.X(2990), P.Y(0) - 10, 'air: B = µ_0 H, only ' + (MU0 * 3000 * 1000).toFixed(1) + ' mT at 3000 At/m', { a: 'r', sz: 12.5, c: C.muted, halo: true });
    return b.svg();
  }

  /** Hysteresis loops of a soft and a hard material, from the model of the B-H simulation. */
  function loopsSvg() {
    const b = fig(700, 330, 'Hysteresis loops of soft iron and of hard magnet steel, each with its retentivity and coercivity marked: the soft iron loop is tall and narrow with a coercivity of about 80 ampere-turns per meter; the hard steel loop is wide, with a coercivity near 8000 ampere-turns per meter');
    const C = b.C;
    const draw = (px, title, key, kilo, note) => {
      const L = K.bhMajorLoop(key);
      const hm = L.m.Hmax;
      b.panel(px, 10, 335, 310, title);
      const g = { x: px + 46, y: 50, w: 262, h: 196, x0: -hm, x1: hm, y0: -1.8, y1: 1.8 };
      const P = b.plot(g);
      const fmt = (v) => (v < 0 ? '−' : '') + (kilo ? Math.abs(v) / 1000 : Math.abs(v));
      P.xticks([-hm, -hm / 2, hm / 2, hm], fmt);
      P.yticks([-1.5, 1.5], (v) => (v < 0 ? '−1.5' : '1.5'));
      b.line(g.x, P.Y(0), g.x + g.w, P.Y(0), { c: C.ink, w: 1.6 });
      b.line(P.X(0), g.y, P.X(0), g.y + g.h, { c: C.ink, w: 1.6 });
      b.poly(L.loop.map((q) => [P.X(q[0]), P.Y(q[1])]), { c: C.accent, w: 2.6, fill: C.accent, fop: 0.13 });
      // direction of travel: up the right-hand branch, down the left-hand one
      [[-0.55, 1], [0.55, -1]].forEach(([level, dir]) => {
        for (let k = 1; k < L.loop.length; k++) {
          const p0 = L.loop[k - 1], p1 = L.loop[k];
          if ((p1[1] - p0[1]) * dir > 0 && (p0[1] - level) * (p1[1] - level) <= 0) {
            b.tri((P.X(p0[0]) + P.X(p1[0])) / 2, (P.Y(p0[1]) + P.Y(p1[1])) / 2, Math.atan2(P.Y(p1[1]) - P.Y(p0[1]), P.X(p1[0]) - P.X(p0[0])), { c: C.accent, s: 10 });
            break;
          }
        }
      });
      b.text(P.X(0) + 8, g.y + 10, 'B (T)', { a: 'l', sz: 12.5, b: 1 });
      b.text(g.x + g.w, P.Y(0) - 8, kilo ? 'H (kAt/m)' : 'H (At/m)', { a: 'r', sz: 12.5, b: 1, halo: true });
      b.circle(P.X(0), P.Y(L.Br), 4.5, { fill: C.analog, c: 'none', w: 0 });
      b.circle(P.X(-L.Hc), P.Y(0), 4.5, { fill: C.analog, c: 'none', w: 0 });
      b.text(P.X(0) - 9, P.Y(L.Br) - 9, 'B_r ≈ ' + L.Br.toFixed(1) + ' T', { a: 'r', sz: 12.5, b: 1, c: C.analog, halo: true });
      b.text(P.X(-L.Hc) - 9, P.Y(0) + 20, 'H_c ≈ ' + (kilo ? (L.Hc / 1000).toFixed(0) + ' kAt/m' : Math.round(L.Hc / 10) * 10 + ' At/m'), { a: 'r', sz: 12.5, b: 1, c: C.analog, halo: true });
      b.text(px + 167, 284, note[0], { sz: 12.5, c: C.muted });
      b.text(px + 167, 302, note[1], { sz: 12.5, c: C.muted });
    };
    draw(10, 'Soft iron: a narrow loop', 'soft', false, ['small area: little energy lost each cycle', 'for cores and electromagnets']);
    draw(355, 'Hard magnet steel: a wide loop', 'hard', true, ['large B_r and H_c: it stays magnetized', 'for permanent magnets']);
    return b.svg();
  }

  EL.lesson({
    id: 'electromagnetism',
    subcategory: 'magnetism',
    title: 'Electromagnetism and the B-H curve',
    summary: 'Every current makes a magnetic field: the field around a wire and a coil, magnetomotive force and field intensity, reluctance and the magnetic Ohm’s law, the B-H curve with saturation and hysteresis, and electromagnets.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Use the right-hand grip rule to find the field around a wire and the poles of a coil',
      'Calculate magnetomotive force (ampere-turns) and field intensity $H$',
      'Apply the magnetic Ohm’s law $\\Phi = F/ℛ$ with reluctance $ℛ = l/(\\mu A)$',
      'Read a B-H curve: permeability, saturation, hysteresis, retentivity and coercivity',
      'Explain how an electromagnet works and why it uses a soft-iron core',
    ],
    references: [
      { book: 'grob', where: 'Chapter 14, Electromagnetism (sections 14-1 to 14-6)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (sections 7-2, Electromagnetism, and 7-4, Magnetic Hysteresis)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.1 Electromagnetism, 2.24.8 Inductor Cores)' },
    ],
    tags: ['electromagnetism', 'solenoid', 'right-hand rule', 'mmf', 'ampere-turns', 'field intensity', 'reluctance', 'b-h curve', 'hysteresis', 'saturation', 'electromagnet'],
    blocks: [
      {
        type: 'text',
        md:
          'In 1820 Hans Christian Ørsted noticed that a compass needle twitched whenever he switched on a current in a wire lying nearby. Electricity and magnetism are not separate things: **every electric current is surrounded by a magnetic field**. Permanent magnets get their field from the same source — the spinning and orbiting electrons inside their atoms.\n\n' +
          'Around a straight wire the field lines are circles centered on the wire. The field is strongest close to the wire and fades with distance; double the current and you double the field.',
      },
      { type: 'figure', svg: wireSvg(), caption: 'The field around a straight wire. Grip the wire with your right hand, thumb along the current: your fingers curl the way the field goes. Seen end-on, a current coming toward you has its field running counterclockwise.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'The right-hand grip rule',
        md: 'Point the thumb of your **right** hand along the conventional current (+ to −). Your curled fingers show the direction of the field lines around the wire. In end-on drawings, ⊙ is current coming toward you (the point of an arrow) and ⊗ is current going away (its tail feathers).',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Electron flow and the left hand',
        md: 'Some textbooks, Grob’s among them, follow the electron flow (− to +) and use the **left** hand instead. Electrons flow the opposite way to conventional current and the opposite hand curls the opposite way, so both rules give the same field. Just never mix one direction of current with the other hand.',
      },
      { type: 'text', md: '## Coils and solenoids' },
      {
        type: 'text',
        md:
          'Wind the wire into a coil and the circles from all the turns add up. Inside the coil they all point the same way, giving a strong, nearly uniform field down the middle; outside, the field looks just like that of a bar magnet. A long coil like this is called a [[solenoid]], and its ends behave as north and south poles.\n\n' +
          'The right-hand grip rule works for coils too, with the roles swapped: curl the fingers of your right hand around the coil in the direction of the current in the turns, and your **thumb points to the north pole**.',
      },
      {
        type: 'sim',
        id: 'solenoid-field',
        caption: 'Change the current, the number of turns and the core. Watch the poles swap when you reverse the current, and see how much more flux the iron core gives.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Looking at the left-hand end of a coil, you see the conventional current going around the turns **counterclockwise**. Which pole is that end?',
          choices: ['North', 'South', 'It depends on the core material', 'Neither — coils have no poles'],
          answer: 0,
          explain: 'Curl your right-hand fingers counterclockwise as you look at that end: your thumb points toward you, out of that end. The thumb points to the north pole, so the end you are looking at is north. (Seen from the other end, the same current looks clockwise — that end is south.)',
        },
      },
      { type: 'text', md: '## Magnetomotive force: ampere-turns' },
      {
        type: 'text',
        md:
          'What drives flux around a magnetic path? Each turn of the coil contributes the same push, and each turn carries the whole current, so the push grows with **both** the current and the number of turns. Their product is the [[magnetomotive force]] (mmf), measured in [[ampere-turn|ampere-turns]] (A·t, often written At). It plays the same part in a magnetic circuit that an emf plays in an electric one.',
      },
      {
        type: 'formula',
        tex: 'F = N \\cdot I',
        caption: 'Magnetomotive force of a coil',
        where: [
          ['F', 'magnetomotive force, in ampere-turns (At)'],
          ['N', 'number of turns'],
          ['I', 'current in the coil (A)'],
        ],
      },
      {
        type: 'text',
        md:
          'So 400 turns carrying 0.25 A and 100 turns carrying 1 A both give 100 At, and both produce the same field. The designer chooses between them: more turns of thin wire take less current from a higher voltage; fewer turns of thick wire take more current from a lower voltage.',
      },
      { type: 'figure', svg: mmfSvg(), caption: 'Two ways to the same 100 ampere-turns. What counts is the product of turns and current, not either one alone.' },
      { type: 'text', md: '## Field intensity H' },
      {
        type: 'text',
        md:
          'The same mmf spread along a longer magnetic path is less effective. [[Field intensity]] $H$ is the mmf per meter of path length — the magnetizing force the material actually feels. Its unit is ampere-turns per meter (At/m). A turn is only a count, so the strict SI name of the same unit is the ampere per meter: datasheets that quote H in A/m mean exactly this.',
      },
      { type: 'figure', svg: intensitySvg(), caption: 'The same coil on two ring cores. The dashed circle is the mean path the flux follows: double its length and the same ampere-turns give half the field intensity.' },
      {
        type: 'formula',
        tex: 'H = \\frac{F}{l} = \\frac{N \\cdot I}{l} \\qquad B = \\mu H = \\mu_r \\mu_0 H',
        caption: 'Field intensity, and the flux density it produces in a material of permeability µ',
        where: [
          ['H', 'field intensity (magnetizing force), in ampere-turns per meter (At/m)'],
          ['l', 'length of the magnetic path (m) — for a coil, its length; for a ring core, its mean circumference'],
          ['B', 'flux density (T)'],
          ['\\mu', 'permeability of the material (H/m); $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m'],
        ],
      },
      {
        type: 'example',
        title: 'From current to flux density',
        problem: 'A coil of 100 turns, 10 cm long, carries 0.5 A. Find the mmf and the field intensity, then the flux density inside the coil (a) with an air core and (b) wound on a closed iron core with the same 10 cm path, whose relative permeability at this field intensity is 1670.',
        steps: [
          '$F = N \\cdot I = 100 \\times 0.5 = 50$ At.',
          '$H = F/l = 50 / 0.1 = 500$ At/m.',
          '(a) Air: $B = \\mu_0 H = 4\\pi \\times 10^{-7} \\times 500 = 6.28 \\times 10^{-4}$ T, about 0.63 mT.',
          '(b) Iron: $B = \\mu_r \\mu_0 H = 1670 \\times 6.28 \\times 10^{-4} = 1.05$ T. The same 50 ampere-turns give well over a thousand times the flux density.',
          'Check it on the simulation above: set 0.5 A and 100 turns, then switch between the two cores. Raise the current further and the iron’s $\\mu_r$ falls, because the core begins to saturate — the B-H curve below shows why.',
        ],
        answer: '50 At, 500 At/m, 0.63 mT in air, about 1.05 T in the iron core',
      },
      { type: 'text', md: '## Magnetic circuits and reluctance' },
      {
        type: 'text',
        md:
          'Flux in an iron core behaves remarkably like current in a wire. The mmf drives it, and the path opposes it. That opposition is called [[reluctance]], symbol $ℛ$, and it works just like resistance: long, thin paths of low-permeability material have a high reluctance; short, fat paths of iron have a low one. The result is a **magnetic Ohm’s law**.',
      },
      { type: 'figure', svg: circuitSvg(), caption: 'The magnetic circuit is the twin of the electric circuit: mmf for emf, flux for current, reluctance for resistance. Most of the reluctance of this core is in its small air gap.' },
      {
        type: 'formula',
        tex: '\\Phi = \\frac{F}{ℛ} \\qquad ℛ = \\frac{l}{\\mu_r \\mu_0 A}',
        caption: 'The magnetic Ohm’s law, and the reluctance of a path',
        where: [
          ['\\Phi', 'flux (Wb) — like current'],
          ['F', 'magnetomotive force (At) — like emf'],
          ['ℛ', 'reluctance, in ampere-turns per weber (At/Wb) — like resistance'],
          ['l, A', 'length (m) and cross-section area (m²) of the path'],
        ],
      },
      {
        type: 'table',
        head: ['Electric circuit', 'Magnetic circuit'],
        rows: [
          ['emf $E$ (volts)', 'mmf $F = N I$ (ampere-turns)'],
          ['current $I$ (amperes)', 'flux $\\Phi$ (webers)'],
          ['resistance $R = \\rho l / A$ (ohms)', 'reluctance $ℛ = l/(\\mu A)$ (At/Wb)'],
          ['conductivity of the wire', 'permeability of the core'],
          ['$I = E/R$', '$\\Phi = F/ℛ$'],
          ['series resistances add', 'series reluctances add (iron + air gap)'],
        ],
        caption: 'The analogy between electric and magnetic circuits',
      },
      {
        type: 'example',
        title: 'What a 1 mm air gap does',
        problem: 'An iron ring has a mean length of 20 cm, a cross-section of 4 cm² and µr = 2000. A 200-turn coil on it carries 0.5 A. Find the flux and flux density (a) for the closed ring, (b) after a 1 mm gap is cut in it.',
        figure: { svg: gapRingSvg(), caption: 'The ring and its coil, before and after the gap is cut. The gap is drawn wider than its 1 mm so that you can see it.' },
        solved: { svg: gapSolvedSvg(), caption: 'Each magnetic circuit drawn as its electric twin. The millimeter of air adds ten times the reluctance of the whole iron path in series, so the same 100 At drive only about a tenth of the flux.' },
        steps: [
          'mmf: $F = 200 \\times 0.5 = 100$ At.',
          'Iron: $ℛ_{Fe} = 0.2 / (2000 \\times 4\\pi \\times 10^{-7} \\times 4 \\times 10^{-4}) \\approx 199,000$ At/Wb.',
          '(a) $\\Phi = 100 / 199,000 = 503$ µWb, so $B = \\Phi/A = 503 \\times 10^{-6} / 4 \\times 10^{-4} \\approx 1.26$ T.',
          'Gap: $ℛ_{gap} = 0.001 / (1 \\times 4\\pi \\times 10^{-7} \\times 4 \\times 10^{-4}) \\approx 1,990,000$ At/Wb — ten times the whole iron path, from one millimeter of air.',
          '(b) Total $ℛ \\approx 2,190,000$ At/Wb, so $\\Phi = 100 / 2,190,000 \\approx 46$ µWb and $B \\approx 0.11$ T.',
        ],
        answer: '(a) about 503 µWb, 1.26 T; (b) about 46 µWb, 0.11 T',
      },
      {
        type: 'keys',
        calc: { expr: '0.2/(2000*4*pi*1e-7*4e-4)', eng: false },
        title: 'On the calculator: the reluctance of the iron ring, $ℛ = l/(\\mu_r \\mu_0 A)$',
        caption: 'Keep the whole bottom line inside parentheses. Without them the calculator divides by 2000 and then multiplies by everything that follows.',
      },
      {
        type: 'text',
        md:
          'Air gaps dominate magnetic circuits. That is bad news for a motor (the rotor needs some clearance, so it is kept as small as possible) and good news for an inductor that must not saturate: a small deliberate gap makes the inductance depend on the gap rather than on the iron’s varying permeability (more in [Inductors and inductance](#lesson-inductors)).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A coil of 250 turns carries 0.8 A on a core whose magnetic path has a reluctance of 400,000 At/Wb. What flux does it produce?',
          answer: 0.0005,
          unit: 'Wb',
          calc: [{ expr: '250*0.8', label: 'mmf $F = NI$ (At)', unit: 'At' }, { expr: 'Ans/400e3', label: 'Flux $\\Phi = F/ℛ$' }],
          explain: '$F = 250 \\times 0.8 = 200$ At, so $\\Phi = F/ℛ = 200 / 400,000 = 5 \\times 10^{-4}$ Wb = 0.5 mWb.',
        },
      },
      { type: 'text', md: '## The B-H curve' },
      {
        type: 'text',
        md:
          'For air, $B = \\mu_0 H$ is a straight line. For iron it is not: the permeability changes as the iron is magnetized, so the relation is drawn as a graph — the **B-H curve** or magnetization curve.\n\n' +
          '- At first, a small $H$ swings the most easily turned domains into line and $B$ climbs steeply: the permeability is high.\n' +
          '- Beyond the **knee** of the curve most domains are already aligned. Each extra ampere-turn gives less and less extra flux.\n' +
          '- Eventually all the domains are aligned and the iron is in [[magnetic saturation]]: from then on $B$ only grows as slowly as it would in air. Silicon steel saturates at about 1.5–2 T, ferrites at 0.3–0.5 T.\n\n' +
          'Saturation matters in practice. A transformer or inductor driven into saturation suddenly loses its inductance and draws a huge current; a saturated electromagnet gets no stronger however much current you push through it.',
      },
      { type: 'figure', svg: bhCurveSvg(), caption: 'The magnetization curve of the iron core in the coil simulation above. The slope, and with it the permeability, falls as the core saturates. On this scale the line for air is hardly off the axis.' },
      { type: 'text', md: '## Hysteresis' },
      {
        type: 'text',
        md:
          'Now reduce $H$ again. The domains do not all swing back: the flux density comes down along a *different*, higher path, and at $H = 0$ some flux remains. Iron “remembers” how it was magnetized — this lag is [[magnetic hysteresis]].\n\n' +
          '- The flux density left at $H = 0$ is the [[retentivity]] (remanence, $B_r$).\n' +
          '- The reverse field intensity needed to bring $B$ back to zero is the [[coercivity]] ($H_c$).\n' +
          '- Taking the material all the way around, with $H$ alternating, traces a closed loop: the **hysteresis loop**. Its area is the energy lost as heat in each cycle, in every cubic meter of material.',
      },
      {
        type: 'sim',
        id: 'bh-hysteresis',
        caption: 'Sweep the magnetizing force back and forth and watch the domains and the loop. Compare soft iron, ferrite and a hard magnet material, and try demagnetizing.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Narrow loop: soft magnetic material',
            md: 'Low coercivity and little area inside the loop. Easy to magnetize and demagnetize, with little energy lost per cycle — what you want for **transformer, motor and inductor cores**, which are taken around the loop 60 times a second on the power line (or far faster in a switch-mode supply).',
          },
          {
            title: 'Wide loop: hard magnetic material',
            md: 'High retentivity **and** high coercivity: once magnetized it stays magnetized and resists stray fields trying to demagnetize it — what you want for **permanent magnets** and for magnetic recording, where the stored pattern must survive.',
          },
        ],
      },
      { type: 'figure', svg: loopsSvg(), caption: 'The loops of the simulation’s soft iron and hard steel, side by side. Notice the scales: the hard steel’s H axis is in thousands of ampere-turns per meter, so its loop is about a hundred times wider.' },
      {
        type: 'reveal',
        title: 'How do you demagnetize something?',
        md: 'Take the material around its hysteresis loop many times while gradually reducing the amplitude of the alternating field to zero. Each loop is smaller than the last, and the material spirals in to $B = 0$. This is how “degaussing” coils, tape erasers and the demagnetizer in an old color television worked. Heating a magnet above its Curie temperature (770 °C for iron) also destroys its magnetism.',
      },
      { type: 'text', md: '## Electromagnets' },
      {
        type: 'text',
        md:
          'An [[electromagnet]] is a coil wound on a soft-iron core. The core multiplies the coil’s flux many times over, and because soft iron has such a low coercivity, the magnetism almost vanishes when the current stops: the air gap in any practical electromagnet is enough to wipe out the little that the iron would otherwise keep. Unlike a permanent magnet, an electromagnet can be switched on and off, reversed, and made stronger or weaker with the current — up to the point where the core saturates.\n\n' +
          'Electromagnets work relays, door locks, solenoid valves, loudspeakers (with a permanent magnet) and scrap-yard lifting magnets. The coils of MRI scanners are superconducting electromagnets carrying hundreds of amperes with no resistance at all.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Switching coils off',
        md: 'Any coil with an iron core stores energy in its field. Interrupt its current suddenly and that energy produces a large voltage spike — the [[inductive kick]] — which can arc across switch contacts or destroy the transistor driving it. Fit a [[flyback diode]] across DC coils ([Relays, motors and generators](#lesson-relays-and-motors) shows the circuit). And remember a lifting magnet drops its load the instant its power fails.',
      },
      {
        type: 'keypoints',
        items: [
          'Every current makes a magnetic field. Around a wire it forms circles: thumb along the current, fingers give the field (right-hand grip rule, conventional current).',
          'A coil’s field is like a bar magnet’s; curl right-hand fingers with the current in the turns and the thumb points to N.',
          'Magnetomotive force $F = N I$ (ampere-turns) drives flux; field intensity $H = N I / l$ (At/m) is mmf per meter of path; $B = \\mu H$.',
          'Magnetic Ohm’s law: $\\Phi = F/ℛ$, with reluctance $ℛ = l/(\\mu A)$ in At/Wb. Air gaps have huge reluctance.',
          'The B-H curve of iron is steep at first, bends at the knee and flattens at saturation.',
          'Hysteresis: B lags behind H. Retentivity $B_r$ is what is left at $H = 0$; coercivity $H_c$ is the reverse H needed to remove it. The loop area is energy lost per cycle.',
          'Soft magnetic materials (narrow loops) make cores and electromagnets; hard ones (wide loops) make permanent magnets.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A long straight wire carries a current. What shape are the magnetic field lines around it?',
        choices: ['Circles centered on the wire', 'Straight lines parallel to the wire', 'Straight lines pointing away from the wire', 'A figure-of-eight around the two ends'],
        answer: 0,
        explain: 'The field around a straight conductor forms concentric circles in planes at right angles to the wire; the right-hand grip rule gives their direction.',
      },
      {
        type: 'numeric',
        q: 'A relay coil has 2500 turns and draws 24 mA. What is its magnetomotive force?',
        answer: 60,
        unit: 'At',
        calc: '2500*24e-3',
        explain: '$F = N I = 2500 \\times 0.024 = 60$ ampere-turns.',
      },
      {
        type: 'numeric',
        q: 'A coil produces 150 At along a magnetic path 25 cm long. What is the field intensity H?',
        answer: 600,
        unit: 'At/m',
        calc: '150/0.25',
        explain: '$H = F/l = 150 / 0.25 = 600$ At/m.',
      },
      {
        type: 'tf',
        q: 'Doubling the number of turns on a coil, with the same current, doubles its magnetomotive force.',
        answer: true,
        explain: '$F = N I$, so mmf is proportional to the number of turns (as long as the current is the same).',
      },
      {
        type: 'mcq',
        q: 'A 0.5 mm air gap is cut in an iron core. What happens to the flux produced by the same coil current?',
        choices: ['It falls a lot, because the gap adds a large reluctance in series', 'It rises, because air has no resistance', 'It stays the same, because the gap is so small', 'It reverses direction'],
        answer: 0,
        explain: 'Air has $\\mu_r = 1$, against perhaps 2000 for iron, so even a thin gap can have more reluctance than the whole iron path. Series reluctances add, so the flux drops.',
      },
      {
        type: 'match',
        q: 'Match each term on a B-H curve with its meaning.',
        pairs: [
          ['Saturation', 'Extra H gives almost no extra B'],
          ['Retentivity', 'B left when H returns to zero'],
          ['Coercivity', 'Reverse H needed to bring B to zero'],
          ['Hysteresis', 'B lags behind changes in H'],
        ],
        explain: 'Retentivity (remanence) and coercivity are the two places where the hysteresis loop crosses the axes; saturation is where it flattens out.',
      },
      {
        type: 'mcq',
        q: 'Which material is best for the core of a 60 Hz power transformer?',
        choices: [
          'A soft material with a narrow hysteresis loop',
          'A hard material with a wide hysteresis loop',
          'Any material, since hysteresis only matters for DC',
          'A material with the highest possible retentivity',
        ],
        answer: 0,
        explain: 'The core goes around its loop every cycle and the loop area is lost as heat each time, so a narrow loop (low coercivity, low loss) is essential.',
      },
      {
        type: 'numeric',
        q: 'A ring core has a mean path length of 0.15 m, a cross-section of 3 cm² and µr = 1000. What is its reluctance? (Use µ0 = 4π × 10⁻⁷ H/m.)',
        answer: 397887,
        unit: 'At/Wb',
        tolerance: 0.02,
        calc: '0.15/(1000*4*pi*1e-7*3e-4)',
        explain: '$ℛ = l/(\\mu_r \\mu_0 A) = 0.15 / (1000 \\times 4\\pi \\times 10^{-7} \\times 3 \\times 10^{-4}) \\approx 398,000$ At/Wb.',
      },
      {
        type: 'order',
        q: 'Put these in order as the field intensity H applied to a demagnetized piece of iron is increased from zero.',
        items: [
          'B rises steeply as domains swing into line easily',
          'The curve bends over at the knee',
          'Most domains are aligned and B rises only slowly',
          'Saturation: B grows no faster than in air',
        ],
        explain: 'This is the initial magnetization curve: steep, knee, then saturation.',
      },
      { type: 'gen', exercise: 'mmf-ampere-turns' },
      { type: 'gen', exercise: 'reluctance-flux' },
    ],
  });
})();
