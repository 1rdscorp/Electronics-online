/* Magnetism & Electromagnetism — lesson: Magnetic fields and flux */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  const fig = EL.magKit.fig;

  /** Cutting a magnet never separates its poles: every piece is a complete magnet. */
  function cutMagnetSvg() {
    const b = fig(610, 232, 'A bar magnet cut in half gives two complete magnets, each with its own north and south pole; cut again and there are four complete magnets');
    const C = b.C;
    const h = 34;
    b.magnet(60, 22, 320, h, { sz: 16 });
    b.line(220, 10, 220, 68, { c: C.bad, w: 2, dash: '5 4' });
    [[60, 150], [230, 150]].forEach(([x, w]) => b.magnet(x, 98, w, h, { sz: 15 }));
    [60, 135, 230, 305].forEach((x) => b.magnet(x, 174, 65, h, { sz: 14 }));
    [[135, 86], [305, 86], [92, 162], [168, 162], [262, 162], [338, 162]].forEach(([x, y]) => b.arrow(x, y - 20, x, y, { c: C.muted, w: 1.6, head: 7 }));
    const tx = 408;
    b.text(tx, 36, 'One magnet', { a: 'l', b: 1, sz: 13.5 });
    b.text(tx, 54, 'cut at the dashed line', { a: 'l', sz: 12.5, c: C.bad });
    b.text(tx, 112, 'Two complete magnets', { a: 'l', b: 1, sz: 13.5 });
    b.text(tx, 130, 'new poles appear at the cut', { a: 'l', sz: 12.5, c: C.muted });
    b.text(tx, 188, 'Four complete magnets', { a: 'l', b: 1, sz: 13.5 });
    b.text(tx, 206, 'never a pole on its own', { a: 'l', sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The same flux through two areas: flux density is how crowded the lines are. */
  function fluxSvg() {
    const b = fig(690, 266, 'The same flux of 400 microwebers passes through an area of 8 square centimeters, giving 0.5 tesla, and through an area of 4 square centimeters, giving 1 tesla: the lines are twice as crowded');
    const C = b.C;
    const draw = (px, title, ys, top, bot, extra, formula, hs) => {
      b.panel(px, 10, 330, 246, title);
      extra.forEach((y) => {
        b.fline([[px + 22, y], [px + 308, y]], { c: C.muted, w: 1.4, dash: '5 5', at: [0.88], s: 8 });
      });
      ys.forEach((y, k) => b.fline([[px + 22, y], [px + 308, y]], { w: 2, at: [k % 2 ? 0.8 : 0.9], s: hs }));
      // the area, seen slightly from the side
      const fx = px + 132;
      b.poly([[fx, top], [fx + 44, top + 20], [fx + 44, bot + 20], [fx, bot]], { c: C.accent, w: 2.4, fill: C.accent, fop: 0.14 });
      b.text(px + 165, 240, formula, { b: 1, sz: 13.5 });
    };
    const wide = [];
    for (let k = 0; k < 8; k++) wide.push(82 + k * 12);
    const tight = [];
    for (let k = 0; k < 8; k++) tight.push(104 + k * 6);
    draw(10, 'Flux Φ = 400 µWb through 8 cm²', wide, 66, 174, [50, 210], 'B = Φ / A = 400 µWb / 8 cm² = 0.5 T', 9);
    b.text(318, 70, 'outside A: not counted', { a: 'r', sz: 12, c: C.muted });
    b.text(84, 196, 'area A = 8 cm²', { c: C.accent, b: 1, sz: 13 });
    draw(350, 'The same 400 µWb through 4 cm²', tight, 95, 149, [], 'B = Φ / A = 400 µWb / 4 cm² = 1 T', 7);
    b.text(504, 194, 'area A = 4 cm²', { c: C.accent, b: 1, sz: 13 });
    b.text(515, 76, 'same eight lines, twice as crowded', { sz: 12.5, c: C.field, b: 1 });
    return b.svg();
  }

  /** The pole face of the first worked example: its size and the flux that leaves it. */
  function poleFaceSvg() {
    const b = fig(520, 196, 'A magnet whose flat pole face measures 2 centimeters by 3 centimeters; 180 microwebers of flux leave the face');
    const C = b.C;
    // the magnet body: front side, top and the pole face on its right-hand end
    b.poly([[40, 78], [220, 78], [220, 158], [40, 158]], { c: C.ink, w: 1.6, fill: C.pos, fop: 0.85 });
    b.poly([[40, 78], [100, 38], [280, 38], [220, 78]], { c: C.ink, w: 1.6, fill: C.pos, fop: 0.6 });
    b.poly([[220, 78], [280, 38], [280, 118], [220, 158]], { c: C.accent, w: 2.4, fill: C.accent, fop: 0.22 });
    b.text(130, 125, 'N', { sz: 20, b: 2, c: C.page });
    [[232, 86], [250, 74], [268, 62], [232, 126], [250, 114], [268, 102]].forEach(([x, y]) => b.fline([[x, y], [x + 150, y]], { at: [0.7], w: 2 }));
    b.dim(294, 38, 294, 118);
    b.text(302, 30, '2 cm', { a: 'l', c: C.accent, b: 1, sz: 13 });
    b.dim(216, 170, 276, 130);
    b.text(262, 172, '3 cm', { a: 'l', c: C.accent, b: 1, sz: 13 });
    b.text(450, 150, 'Φ = 180 µWb', { c: C.field, b: 1, sz: 13.5 });
    b.text(450, 170, 'leaves the face', { c: C.field, sz: 12.5 });
    b.text(130, 182, 'pole face A = 2 cm × 3 cm', { c: C.accent, b: 1, sz: 13 });
    return b.svg();
  }

  /** Magnetic domains: random, lined up by an outside field, and what that does to a nail. */
  function domainsSvg() {
    const b = fig(710, 236, 'Magnetic domains in iron: with no outside field they point in all directions and cancel; an outside field swings them into line so that their fields add; a magnet lines up the domains of a nail, which makes the near end an opposite pole, and then attracts it');
    const C = b.C;
    const block = (px, angles) => {
      const x0 = px + 26, y0 = 50, cw = 43, ch = 34;
      b.rect(x0, y0, cw * 4, ch * 3, { fill: C.metal, fop: 0.22, c: C.ink, w: 1.6, r: 3 });
      for (let i = 1; i < 4; i++) b.line(x0 + i * cw, y0, x0 + i * cw, y0 + ch * 3, { c: C.muted, w: 1 });
      for (let j = 1; j < 3; j++) b.line(x0, y0 + j * ch, x0 + cw * 4, y0 + j * ch, { c: C.muted, w: 1 });
      angles.forEach((deg, k) => {
        const cx = x0 + ((k % 4) + 0.5) * cw, cy = y0 + (Math.floor(k / 4) + 0.5) * ch;
        const a = (deg * Math.PI) / 180;
        b.arrow(cx - Math.cos(a) * 13, cy + Math.sin(a) * 13, cx + Math.cos(a) * 13, cy - Math.sin(a) * 13, { c: C.accent, w: 2.2, head: 7 });
      });
    };
    b.panel(10, 10, 224, 216, 'Iron, no outside field');
    block(10, [20, 200, 110, 290, 250, 70, 160, 340, 300, 120, 45, 225]);
    b.text(122, 190, 'domains point every way:', { sz: 12.5, c: C.muted });
    b.text(122, 208, 'their fields cancel', { sz: 12.5, c: C.muted });
    b.panel(243, 10, 224, 216, 'In an outside field');
    block(243, [0, 6, -5, 0, 4, 0, -6, 3, 0, -4, 5, 0]);
    b.arrow(275, 168, 365, 168, { c: C.field, w: 2.4, head: 9 });
    b.text(373, 172, 'outside field', { a: 'l', sz: 12.5, c: C.field, b: 1 });
    b.text(355, 190, 'domains swing into line:', { sz: 12.5, c: C.muted });
    b.text(355, 208, 'their fields add to it', { sz: 12.5, c: C.muted });
    b.panel(476, 10, 224, 216, 'A magnet and a nail');
    b.magnet(490, 84, 76, 30, { sz: 14 });
    // the nail: point toward the magnet, head at the far end
    b.poly([[584, 99], [598, 93], [676, 93], [676, 105], [598, 105]], { fill: C.metal, fop: 0.45, c: C.ink, w: 1.6 });
    b.rect(676, 87, 6, 24, { fill: C.metal, fop: 0.45, c: C.ink, w: 1.6, r: 1 });
    [606, 630, 654].forEach((x) => b.arrow(x, 99, x + 17, 99, { c: C.accent, w: 2, head: 6 }));
    b.text(592, 80, 'S', { sz: 14, b: 2, c: C.neg });
    b.text(676, 80, 'N', { sz: 14, b: 2, c: C.pos });
    b.arrow(650, 132, 596, 132, { c: C.warn, w: 3, head: 10 });
    b.text(623, 152, 'pulled in', { sz: 12.5, c: C.warn, b: 1 });
    b.text(588, 190, 'the near end becomes an', { sz: 12.5, c: C.muted });
    b.text(588, 208, 'opposite pole: attraction', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The Earth as a magnet: dipole field lines computed from r = L sin²θ around the tilted magnetic axis. */
  function earthSvg() {
    const b = fig(660, 330, 'The Earth’s magnetic field: it is like the field of a bar magnet inside the Earth, tilted about 11 degrees from the rotation axis, with its south pole in the north; field lines leave the southern hemisphere, are level near the equator and plunge steeply into the ground near the poles');
    const C = b.C;
    const cx = 330, cy = 172, R = 68;
    const t = (11 * Math.PI) / 180;
    const a = [Math.sin(t), -Math.cos(t)]; // unit vector along the magnetic axis, toward the northern end
    const p = [Math.cos(t), Math.sin(t)];
    const P = (r, th, s) => [cx + r * (Math.cos(th) * a[0] + s * Math.sin(th) * p[0]), cy + r * (Math.cos(th) * a[1] + s * Math.sin(th) * p[1])];
    // field direction of a dipole whose moment points along −a (its north pole is in the south)
    const Bdir = (x, y) => {
      const rx = x - cx, ry = y - cy;
      const r = Math.hypot(rx, ry);
      const ux = rx / r, uy = ry / r;
      const md = -(a[0] * ux + a[1] * uy);
      const bx = 3 * md * ux + a[0], by = 3 * md * uy + a[1];
      const m = Math.hypot(bx, by);
      return [bx / m, by / m];
    };
    [1.5, 2.1, 3].forEach((k) => {
      const L = k * R;
      const th0 = Math.asin(Math.sqrt(R / L));
      [-1, 1].forEach((s) => {
        const pts = [];
        for (let i = 0; i <= 60; i++) pts.push(P(L * Math.pow(Math.sin(Math.PI - th0 - ((Math.PI - 2 * th0) * i) / 60), 2), Math.PI - th0 - ((Math.PI - 2 * th0) * i) / 60, s));
        b.fline(pts, { at: [0.5], w: 1.8 });
      });
    });
    // along the axis: out of the south, into the north
    b.fline([P(R, Math.PI, 1), P(R * 1.55, Math.PI, 1)], { at: [0.66], w: 1.8 });
    b.fline([P(R * 1.55, 0, 1), P(R, 0, 1)], { at: [0.5], w: 1.8 });
    b.circle(cx, cy, R, { fill: C.panel, c: C.ink, w: 2 });
    b.line(cx, cy - R - 34, cx, cy + R + 34, { c: C.muted, w: 1.4, dash: '6 4' });
    b.line(cx - R, cy, cx + R, cy, { c: C.muted, w: 1, dash: '3 4' });
    b.magnet(cx - 38, cy - 10, 76, 20, { n: 'l', rot: -79, sz: 13 });
    // compass needles just above the surface: the red end follows the field
    const needle = (th, s) => {
      const q = P(R + 18, th, s);
      const d = Bdir(q[0], q[1]);
      b.circle(q[0], q[1], 14, { fill: C.bg, c: C.muted, w: 1.4 });
      b.line(q[0] - d[0] * 11, q[1] - d[1] * 11, q[0], q[1], { c: C.muted, w: 3 });
      b.arrow(q[0], q[1], q[0] + d[0] * 12, q[1] + d[1] * 12, { c: C.pos, w: 3, head: 7 });
      return q;
    };
    const q1 = needle(Math.PI / 2, -1);
    const q2 = needle((36 * Math.PI) / 180, 1);
    b.text(q1[0] - 20, q1[1] + 4, 'level', { a: 'r', sz: 13, b: 1, halo: true });
    b.text(q2[0] + 14, q2[1] - 14, 'steep', { a: 'l', sz: 13, b: 1, halo: true });
    b.text(cx - 10, 28, 'geographic North Pole', { a: 'r', b: 1, sz: 13 });
    b.text(cx - 10, 45, '(on the rotation axis)', { a: 'r', sz: 12, c: C.muted });
    const mp = P(R, 0, 1);
    b.text(mp[0] + 60, 28, 'magnetic pole in the north:', { a: 'l', sz: 12.5, c: C.neg, b: 1 });
    b.text(mp[0] + 60, 45, 'a magnetic south pole', { a: 'l', sz: 12.5, c: C.neg, b: 1 });
    b.leader(mp[0] + 56, 40, P(R * 1.6, 0, 1)[0] + 5, P(R * 1.6, 0, 1)[1] + 2);
    b.text(cx + R + 8, cy + 4, 'equator', { a: 'l', sz: 12, c: C.muted, halo: true });
    b.text(cx, 322, 'A compass needle’s red, north-seeking end follows the field: about 50 µT at the surface', { sz: 12.5, c: C.muted });
    return b.svg();
  }

  /** The linear Hall sensor of the worked example: output against flux density, V = 2.5 V + 5 mV/mT × B. */
  function hallLineSvg(solved) {
    const b = fig(560, 286, solved
      ? 'Output of the linear Hall sensor against flux density: the line through 2.5 volts with a slope of 5 millivolts per millitesla reaches the reading of 2.85 volts at 70 millitesla'
      : 'Output of a linear Hall sensor against flux density: a straight line through 2.5 volts at zero field with a slope of 5 millivolts per millitesla; the reading of 2.85 volts is marked');
    const C = b.C;
    const VQ = 2.5, S = 0.005;
    const v = (B) => VQ + S * B;
    const P = b.plot({ x: 76, y: 34, w: 440, h: 190, x0: -200, x1: 200, y0: 1.5, y1: 3.5 });
    P.xticks([-200, -100, 0, 100, 200], (x) => (x < 0 ? '−' : x > 0 ? '+' : '') + Math.abs(x));
    P.yticks([1.5, 2, 2.5, 3, 3.5], (y) => y.toFixed(1));
    P.axes();
    b.text(76, 22, 'V_{out} (V)', { a: 'l', b: 1, sz: 13 });
    b.text(296, 272, 'flux density B through the sensor (mT)', { b: 1, sz: 13 });
    P.curve(v, -200, 200, { n: 2, w: 2.6 });
    b.circle(P.X(0), P.Y(VQ), 4.5, { fill: C.accent, c: 'none', w: 0 });
    b.text(P.X(-8), P.Y(VQ) - 9, 'V_Q = 2.5 V', { a: 'r', sz: 12.5, c: C.accent, b: 1, halo: true });
    b.text(P.X(-194), P.Y(3.3), 'slope S = 5 mV per mT', { a: 'l', sz: 12.5, c: C.accent, b: 1, halo: true });
    if (!solved) {
      b.line(P.X(-200), P.Y(2.85), P.X(200), P.Y(2.85), { c: C.analog, w: 1.8, dash: '6 4' });
      b.text(P.X(-194), P.Y(2.85) - 8, 'reading: 2.85 V', { a: 'l', sz: 12.5, c: C.analog, b: 1, halo: true });
      b.text(P.X(194), P.Y(2.85) + 18, 'B = ?', { a: 'r', sz: 13, c: C.analog, b: 1, halo: true });
    } else {
      b.line(P.X(-200), P.Y(VQ), P.X(0), P.Y(VQ), { c: C.accent, w: 1.4, dash: '3 4' });
      b.wire([[P.X(-200), P.Y(2.85)], [P.X(70), P.Y(2.85)], [P.X(70), P.Y(1.5)]], { c: C.analog, w: 1.8, dash: '6 4' });
      b.arrow(P.X(-176), P.Y(2.5), P.X(-176), P.Y(2.85), { c: C.analog, both: true, w: 1.6, head: 6 });
      b.text(P.X(-168), P.Y(2.675) + 4, '350 mV', { a: 'l', sz: 12.5, c: C.analog, b: 1, halo: true });
      b.text(P.X(-194), P.Y(2.85) - 8, 'reading: 2.85 V', { a: 'l', sz: 12.5, c: C.analog, b: 1, halo: true });
      b.circle(P.X(70), P.Y(2.85), 5, { fill: C.analog, c: 'none', w: 0 });
      b.text(P.X(78), P.Y(1.5) - 9, 'B = 70 mT', { a: 'l', sz: 12.5, c: C.analog, b: 1, halo: true });
    }
    return b.svg();
  }

  /** A soft-iron ring gives the field an easy path around the space inside it. */
  function shieldSvg() {
    const cx = 260;
    const cy = 125;
    let s = S.open(520, 268, 'A high-permeability ring diverts the field lines around the space inside it');
    s += S.circle(cx, cy, 61, { col: 'metal', w: 18 });
    s += S.circle(cx, cy, 52, { col: 'line', w: 1 });
    s += S.circle(cx, cy, 70, { col: 'line', w: 1 });
    const P = (r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
    const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    // lines that go around the top (clockwise on screen) and the bottom
    // lines nearer the axis enter the wall nearer its sides and run around its inner part, so no two lines cross
    [[-46, 66, 48], [-22, 57, 22], [22, 57, 22], [46, 66, 48]].forEach(([d, r, e]) => {
      const y0 = cy + d;
      const top = d < 0;
      const thIn = top ? 180 - e : 180 + e;
      const thOut = top ? e : 360 - e;
      const pin = P(r, thIn);
      const pout = P(r, thOut);
      const t = (th) => {
        const a = (th * Math.PI) / 180;
        return top ? [Math.sin(a), Math.cos(a)] : [-Math.sin(a), -Math.cos(a)];
      };
      const ti = t(thIn);
      const to = t(thOut);
      const L = 12 + 0.45 * e;
      const d1 = 'M20 ' + y0 + ' C150 ' + y0 + ' ' + f([pin[0] - L * ti[0], pin[1] - L * ti[1]]) + ' ' + f(pin) +
        ' A' + r + ' ' + r + ' 0 0 ' + (top ? 1 : 0) + ' ' + f(pout) +
        ' C' + f([pout[0] + L * to[0], pout[1] + L * to[1]]) + ' 370 ' + y0 + ' 500 ' + y0;
      s += S.path(d1, { col: 'field', w: 2 });
      s += S.head(110, y0, 0, 'field', 8);
      s += S.head(470, y0, 0, 'field', 8);
    });
    [[-100, -16], [-78, -12], [78, 12], [100, 16]].forEach(([d, b]) => {
      const y0 = cy + d;
      s += S.path('M20 ' + y0 + ' Q260 ' + (y0 + b) + ' 500 ' + y0, { col: 'field', w: 1.6 });
      s += S.head(470, y0 + b * 0.12, 0.02 * Math.sign(-b), 'field', 8);
    });
    s += S.t(cx, cy - 4, 'almost no', { col: 'good', size: 13 });
    s += S.t(cx, cy + 13, 'field inside', { col: 'good', size: 13 });
    s += S.t(cx, 262, 'soft-iron or mu-metal ring', { col: 'ink', size: 13.5 });
    s += S.t(70, 14, 'field from outside', { col: 'field', size: 12.5 });
    return s + S.close();
  }

  /** A Hall plate: current along it, field into the page, carriers pushed to one edge. */
  function hallSvg() {
    let s = S.open(520, 250, 'Hall effect: a magnetic field pushes the moving charge carriers to one edge of a thin plate, giving a small voltage across it');
    s += S.rect(130, 80, 240, 90, { fill: 'silicon', col: 'line', w: 1.5, rx: 3, op: 0.9 });
    // field into the page
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) s += S.cross(165 + i * 58, 108 + j * 36, 7, 'field');
    // carriers crowding the top edge
    for (let k = 0; k < 11; k++) s += '<circle cx="' + (140 + k * 21.5) + '" cy="88" r="3.4" style="fill:var(--c-analog)"/>';
    for (let k = 0; k < 4; k++) s += '<circle cx="' + (170 + k * 60) + '" cy="160" r="3" style="fill:var(--c-analog);opacity:.45"/>';
    // current leads
    s += S.line(30, 125, 130, 125);
    s += S.line(370, 125, 420, 125);
    s += S.arrow(50, 108, 110, 108, { col: 'analog', w: 2.5 });
    s += S.t(80, 98, 'current I', { col: 'analog', size: 13 });
    // Hall voltage pick-offs
    s += S.line(250, 80, 250, 44);
    s += S.line(250, 44, 460, 44);
    s += S.line(460, 44, 460, 103);
    s += S.line(250, 170, 250, 214);
    s += S.line(250, 214, 460, 214);
    s += S.line(460, 214, 460, 147);
    s += S.circle(460, 125, 22, { col: 'accent', fill: 'simBg', w: 2.5 });
    s += S.t(460, 131, 'V', { col: 'accent', size: 16, weight: 700 });
    s += S.t(498, 131, 'V_H', { col: 'accent', size: 13 }).replace('V_H', 'V<tspan dy="4" style="font-size:11.5px">H</tspan>');
    s += S.t(242, 66, 'carriers pushed to this edge', { col: 'analog', size: 12.5, anchor: 'end', weight: 500 });
    s += S.t(250, 240, 'B into the page (⊗)', { col: 'field', size: 13 });
    return s + S.close();
  }

  EL.lesson({
    id: 'magnetic-fields',
    subcategory: 'magnetism',
    title: 'Magnetic fields and flux',
    summary: 'What a magnetic field is and how to picture it: poles and field lines, magnetic flux and flux density, permeability and the three kinds of magnetic material, shielding, the Earth’s field and Hall-effect sensors.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Describe a magnetic field with poles and field lines, and predict when magnets attract or repel',
      'Define magnetic flux (weber) and flux density (tesla), and use $B = \\Phi/A$',
      'Explain permeability and classify materials as ferromagnetic, paramagnetic or diamagnetic',
      'Explain how magnetic shielding works and describe the Earth’s magnetic field',
      'Describe how a Hall-effect sensor turns a magnetic field into a voltage',
    ],
    references: [
      { book: 'grob', where: 'Chapter 13, Magnetism (sections 13-1 to 13-9)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (section 7-1, The Magnetic Field)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.1 Electromagnetism, 2.24.2 Magnetic Fields and Their Influence)' },
    ],
    tags: ['magnet', 'magnetic field', 'flux', 'flux density', 'tesla', 'weber', 'permeability', 'shielding', 'hall effect'],
    blocks: [
      {
        type: 'text',
        md:
          'Hold a magnet near a paper clip and the clip jumps across the gap. Nothing visible connects them, yet the magnet clearly reaches out into the space around it. That region of influence is a [[magnetic field]].\n\n' +
          'You cannot see the field, but you can map it. Put a small compass anywhere near the magnet and its needle swings around to line up with the field at that spot. Join up the directions the needle points and you get **field lines** — the curves you see when iron filings are sprinkled on paper over a magnet.',
      },
      {
        type: 'sim',
        id: 'magnet-field-lines',
        caption: 'Drag the compass around the magnet and watch the needle follow the field lines. Switch to two magnets and compare like and unlike poles.',
      },
      {
        type: 'text',
        md:
          'Field lines follow a few simple rules:\n\n' +
          '- Outside a magnet they run from its **north** pole to its **south** pole; inside the magnet they carry on from south back to north. Every line is a **closed loop**.\n' +
          '- The direction of a line is the way the north end of a compass needle would point.\n' +
          '- Lines never cross: at any point the field has only one direction.\n' +
          '- Where the lines are crowded the field is **strong**; where they spread out it is weak. That is why the field is strongest at the poles.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Poles always come in pairs',
        md: 'The ends of a magnet, where the field is concentrated, are its [[magnetic pole|poles]]. **Like poles repel, unlike poles attract.** Break a bar magnet in half and you do not get a lone north and a lone south: you get two complete, smaller magnets, each with both poles. Nobody has ever found an isolated magnetic pole.',
      },
      { type: 'figure', svg: cutMagnetSvg(), caption: 'Cutting a magnet does not separate its poles. A new pair of poles appears at every cut, so each piece is a whole magnet, however small you make it.' },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Two bar magnets lie end to end, with the north pole of one facing the north pole of the other. What happens to the field lines in the gap between them?',
          choices: [
            'They bend away from each other, leaving a near field-free spot in the middle — the magnets repel',
            'They run straight across the gap from one magnet to the other — the magnets attract',
            'They cross each other in the middle of the gap',
            'There is no field in the gap at all',
          ],
          answer: 0,
          explain: 'Both poles push lines outward, and lines never cross, so they bend away sideways. The crowded, sideways-bent lines show the repulsion. Between unlike poles the lines run straight across the gap and the magnets attract.',
        },
      },
      { type: 'text', md: '## Magnetic flux and flux density' },
      {
        type: 'text',
        md:
          'To put numbers on a field we need two quantities.\n\n' +
          '**[[Magnetic flux]]** $\\Phi$ (the Greek letter phi) is the *total amount* of field passing through a surface — think of it as how many field lines go through. Its unit is the [[weber]] (Wb). A weber is a lot of flux; electronic devices deal in milliwebers and microwebers.\n\n' +
          '**[[Flux density]]** $B$ is how *concentrated* the flux is: the flux through each square meter of area at right angles to the field. Its unit is the [[tesla]] (T), one weber per square meter. Flux density is what a compass needle, a Hall sensor or a moving wire actually responds to — it is what people usually mean by “the strength of the field”.',
      },
      { type: 'figure', svg: fluxSvg(), caption: 'The same flux through two areas. Flux counts the lines that pass through the area; flux density is how crowded they are. Halve the area and the same flux gives twice the flux density.' },
      {
        type: 'formula',
        tex: 'B = \\frac{\\Phi}{A} \\qquad \\Phi = B \\cdot A',
        caption: 'Flux density is flux per unit area (with the area at right angles to the field)',
        where: [
          ['B', 'flux density, in teslas (T) — 1 T = 1 Wb/m²'],
          ['\\Phi', 'magnetic flux, in webers (Wb)'],
          ['A', 'area at right angles to the field, in square meters (m²)'],
        ],
      },
      {
        type: 'example',
        title: 'Flux density at a pole face',
        problem: 'The flat pole face of a magnet measures 2 cm × 3 cm and 180 µWb of flux leaves it. What is the flux density at the face?',
        figure: { svg: poleFaceSvg(), caption: 'The area that counts is the pole face, at right angles to the flux that leaves it.' },
        steps: [
          'Convert the area to square meters: $A = 0.02 \\times 0.03 = 6 \\times 10^{-4}$ m².',
          '$B = \\Phi / A = 180 \\times 10^{-6} / 6 \\times 10^{-4}$.',
          '$B = 0.3$ T, or 300 mT.',
        ],
        answer: '0.3 T',
      },
      {
        type: 'example',
        title: 'Flux in a transformer core',
        problem: 'A transformer core has a cross-section of 4 cm² and is designed to run at a peak flux density of 1.2 T. How much flux is that?',
        steps: [
          '$A = 4$ cm² $= 4 \\times 10^{-4}$ m² (1 cm² is $10^{-4}$ m²).',
          '$\\Phi = B \\cdot A = 1.2 \\times 4 \\times 10^{-4} = 4.8 \\times 10^{-4}$ Wb.',
          'That is 480 µWb, or 0.48 mWb.',
        ],
        answer: '480 µWb',
      },
      {
        type: 'keys',
        calc: '180e-6/6e-4',
        unit: 'T',
        title: 'On the calculator: the pole-face example, $B = \\Phi/A$',
        caption: 'Where a power of ten is a metric prefix, key the prefix with SHIFT; any other power goes in with the EXP key, which keeps the number and its exponent together.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistake: square centimeters',
        md: 'A centimeter is $10^{-2}$ m, but a **square** centimeter is $10^{-2} \\times 10^{-2} = 10^{-4}$ m². Convert an area with $10^{-2}$ and every answer is out by a factor of 100. A quick check: an iron core rarely works above 2 T, so if a core comes out at 120 T, look at the area first.',
      },
      {
        type: 'table',
        head: ['Field', 'Typical flux density'],
        rows: [
          ['The Earth’s field at the surface', '25–65 µT'],
          ['Fridge magnet, at its surface', 'about 5 mT'],
          ['Ferrite (ceramic) magnet, at its surface', '0.1–0.3 T'],
          ['Neodymium magnet, at its surface', '0.3–0.6 T'],
          ['Gap of a loudspeaker magnet', 'about 1 T'],
          ['Saturated silicon-steel transformer core', 'about 1.6–2 T'],
          ['Hospital MRI scanner', '1.5–3 T'],
        ],
        caption: 'Some flux densities for scale',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Older units',
        md: 'Some datasheets still use the CGS units: the **gauss** (G) for flux density, where 1 T = 10,000 G (so 1 mT = 10 G), and the **maxwell** for flux, where 1 Wb = 10⁸ maxwells — one maxwell was pictured as one field line.',
      },
      {
        type: 'reveal',
        title: 'What if the area is tilted?',
        md: 'Only the part of the field that goes **through** the surface counts. Tilt a loop of area $A$ so that its face makes an angle $\\theta$ with the position where it squarely faces the field, and the flux through it falls to $\\Phi = B A \\cos\\theta$. Edge-on ($\\theta = 90°$) no flux passes through at all. A generator uses exactly this: turning a coil in a field makes the flux through it rise and fall (see [Electromagnetic induction](#lesson-electromagnetic-induction)).',
      },
      { type: 'text', md: '## Permeability: how materials take a field' },
      {
        type: 'text',
        md:
          'Put a piece of iron in a magnetic field and the field lines crowd into it: iron carries flux hundreds or thousands of times more easily than air. That ability is called [[permeability]], $\\mu$. The permeability of empty space (and, very nearly, of air) is $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m. It is usually more convenient to compare a material with that: its [[relative permeability]] $\\mu_r = \\mu/\\mu_0$ has no unit, and is 1 for air.\n\n' +
          'Iron is so permeable because it is made of tiny regions called **domains**, each already a little magnet. Normally the domains point every which way and cancel out. An outside field swings them into line, and their fields add to it. That is also why a magnet attracts an unmagnetized nail: the magnet magnetizes the nail first (the near end becomes an opposite pole), then attracts it.',
      },
      { type: 'figure', svg: domainsSvg(), caption: 'Each domain is a small magnet. Left alone they cancel; an outside field lines them up and their fields add to it, which is why iron carries so much flux. The nail on the right is attracted only after the magnet has lined up its domains.' },
      {
        type: 'table',
        head: ['Type', 'Relative permeability', 'Behavior', 'Examples'],
        rows: [
          ['[[Ferromagnetic material|Ferromagnetic]]', 'large: about 100 to over 100,000', 'Strongly attracted; can be magnetized; can saturate', 'Iron, steel, nickel, cobalt, silicon steel, ferrites, mu-metal'],
          ['[[Paramagnetic material|Paramagnetic]]', 'very slightly more than 1', 'Very weakly attracted', 'Aluminum, platinum, air, oxygen'],
          ['[[Diamagnetic material|Diamagnetic]]', 'very slightly less than 1', 'Very weakly repelled', 'Copper, silver, gold, bismuth, water, plastics'],
        ],
        caption: 'The three kinds of magnetic behavior. For practical purposes paramagnetic and diamagnetic materials are “non-magnetic”: $\\mu_r \\approx 1$.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Soft magnetic materials',
            md: 'Easy to magnetize and they let go of their magnetism when the field is removed. Used where the field must change: transformer and motor cores (silicon steel), relay cores, inductor cores. **Ferrites** are ceramic magnetic materials that hardly conduct electricity, so they work at high frequencies — switch-mode power supply cores, AM radio antenna rods, the lumps on USB cables.',
          },
          {
            title: 'Hard magnetic materials',
            md: 'Hard to magnetize, but once magnetized they stay that way: **permanent magnets**. Alnico (aluminum-nickel-cobalt alloys), hard ferrite (fridge magnets, loudspeakers), neodymium-iron-boron (the strongest: motors, headphones, the arm that moves a hard disk’s heads) and samarium-cobalt (high temperatures).',
          },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which material would you choose for the core of a power-line transformer?',
          choices: ['Silicon steel', 'Copper', 'Aluminum', 'Brass'],
          answer: 0,
          explain: 'A core must carry as much flux as possible for a given winding, so it must be a soft ferromagnetic material with a high permeability. Copper, aluminum and brass all have $\\mu_r \\approx 1$.',
        },
      },
      { type: 'text', md: '## Magnetic shielding' },
      {
        type: 'text',
        md:
          'There is no such thing as a magnetic insulator: a field passes straight through plastic, wood, copper and air. To keep a field away from something sensitive you do the opposite of insulating — you give the field an **easier** path. Surround the space with a high-permeability material and the field lines crowd into the material and travel around the inside space instead of through it. This is [[magnetic shielding]].',
      },
      { type: 'figure', svg: shieldSvg(), caption: 'A ring of high-permeability material carries the field around the space it encloses.' },
      {
        type: 'text',
        md:
          'Steel cans around sensitive transformers and sensors, and boxes of **mu-metal** (a nickel–iron alloy with an enormous permeability) around photomultiplier tubes and old cathode-ray tubes, all work this way. Static and low-frequency magnetic fields need ferromagnetic shields; a copper or aluminum box stops electric fields and high-frequency interference, but does nothing to a steady magnetic field.',
      },
      { type: 'text', md: '## The Earth’s magnetic field' },
      {
        type: 'text',
        md:
          'The Earth behaves as if it had a huge bar magnet inside it, roughly lined up with its axis. That is what a compass responds to. The end of a compass needle that points north is called its north pole — short for *north-seeking* pole. Since unlike poles attract, the magnetic pole up near the geographic North Pole must actually be a magnetic **south** pole.\n\n' +
          'The Earth’s field is weak — about 50 µT — and it does not run exactly north–south: the angle between magnetic and true north (the *declination*) depends on where you are and drifts slowly over the years. The field also dips into the ground at an angle that is steep near the poles and almost horizontal near the equator. Phone compass chips measure all three components of this field with tiny magnetic sensors.',
      },
      { type: 'figure', svg: earthSvg(), caption: 'The Earth’s field is that of a tilted bar magnet with its south pole in the north. Follow the two compass needles: level at the equator, plunging into the ground near the pole.' },
      { type: 'text', md: '## Hall-effect sensors' },
      {
        type: 'text',
        md:
          'How does an electronic circuit measure a magnetic field? The commonest way is the [[Hall effect]]. Pass a current along a thin plate of semiconductor. The moving charge carriers are pushed sideways by any magnetic field at right angles to the plate, so they pile up along one edge. That leaves a small voltage across the plate — the Hall voltage — proportional to the flux density and to the current. Reverse the field and the voltage reverses.',
      },
      { type: 'figure', svg: hallSvg(), caption: 'A Hall plate: current along it, field through it, and a voltage across it.' },
      {
        type: 'text',
        md:
          'The raw Hall voltage is only microvolts to millivolts, so a Hall-effect **sensor** chip combines the plate with an amplifier. **Linear** sensors give an output voltage proportional to B — typically centered on half the supply, rising for one pole and falling for the other. **Switch** and **latch** types give a digital output that changes when the field passes a threshold.\n\n' +
          'You will find them sensing the rotor position in brushless fans and motors, measuring wheel and shaft speed, detecting when a laptop lid or phone cover closes, and measuring current without touching the wire, by sensing the field the current produces. [Sensors, transducers and measurement](#lesson-sensors-and-measurement) sets Hall sensors beside the other ways of measuring position, speed and current.',
      },
      {
        type: 'formula',
        tex: 'V_{out} = V_{Q} + S \\cdot B',
        caption: 'Output of a linear Hall-effect sensor',
        where: [
          ['V_{out}', 'output voltage (V)'],
          ['V_{Q}', 'quiescent output with no field — often half the supply voltage'],
          ['S', 'sensitivity from the datasheet, e.g. in mV/mT'],
          ['B', 'flux density through the sensor (mT); its sign depends on which pole faces the sensor'],
        ],
      },
      {
        type: 'example',
        title: 'Reading a Hall sensor',
        problem: 'A linear Hall sensor on a 5 V supply has a quiescent output of 2.5 V and a sensitivity of 5 mV/mT. With a magnet nearby its output reads 2.85 V. What flux density does it see?',
        figure: { svg: hallLineSvg(false), caption: 'The sensor’s output against flux density: a straight line through the no-field output, rising 5 mV for every millitesla.' },
        solved: { svg: hallLineSvg(true), caption: 'The reading is 350 mV above the no-field output; at 5 mV per millitesla the line reaches it at 70 mT.' },
        steps: [
          'The change from the no-field output is $2.85 - 2.5 = 0.35$ V = 350 mV.',
          '$B = 350 \\text{ mV} / 5 \\text{ mV/mT} = 70$ mT.',
          'The output rose, so the pole facing the sensor is the one that drives it upward (the datasheet says which).',
        ],
        answer: '70 mT',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Strong magnets need respect',
        md: 'Neodymium magnets snap together hard enough to pinch skin and shatter (they are brittle). Keep strong magnets away from pacemakers and other implants, away from bank cards and mechanical watches, and well away from small children — two swallowed magnets can attract each other through the walls of the gut.',
      },
      {
        type: 'keypoints',
        items: [
          'A magnetic field surrounds every magnet; field lines run from N to S outside the magnet, form closed loops, never cross, and crowd together where the field is strong.',
          'Like poles repel and unlike poles attract. Poles always come in N–S pairs.',
          'Flux $\\Phi$ (webers) is the total field through an area; flux density $B = \\Phi/A$ (teslas, Wb/m²) is how concentrated it is. 1 T = 10,000 G.',
          'Permeability $\\mu$ measures how easily a material carries flux; $\\mu_r = \\mu/\\mu_0$ with $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m. Ferromagnetic materials have huge $\\mu_r$; para- and diamagnetic ones have $\\mu_r \\approx 1$.',
          'Soft magnetic materials (silicon steel, ferrite) make cores; hard ones make permanent magnets.',
          'Shielding works by giving the field an easier path through high-permeability material, not by blocking it.',
          'The Earth’s field is about 50 µT; a compass’s north end points to a magnetic south pole near the geographic North Pole.',
          'A Hall-effect sensor gives a voltage proportional to the flux density through it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Outside a bar magnet, magnetic field lines run…',
        choices: ['from the north pole to the south pole', 'from the south pole to the north pole', 'from the middle of the magnet outward to both poles', 'in straight lines away from the magnet'],
        answer: 0,
        explain: 'By convention a field line points the way a compass’s north end would point: out of the N pole, around, and into the S pole. Inside the magnet the line continues from S back to N, closing the loop.',
      },
      {
        type: 'numeric',
        q: 'A flux of 0.6 mWb passes at right angles through an area of 5 cm². What is the flux density?',
        answer: 1.2,
        unit: 'T',
        calc: '0.6e-3/5e-4',
        explain: '$B = \\Phi/A = 0.6 \\times 10^{-3} / 5 \\times 10^{-4} = 1.2$ T.',
      },
      {
        type: 'numeric',
        q: 'A Hall sensor reads 40 mT over a 1.5 cm² area at right angles to a uniform field. How much flux passes through that area?',
        answer: 6e-6,
        unit: 'Wb',
        tolerance: 0.02,
        calc: '40e-3*1.5e-4',
        explain: '$\\Phi = B \\cdot A = 0.04 \\times 1.5 \\times 10^{-4} = 6 \\times 10^{-6}$ Wb = 6 µWb.',
      },
      {
        type: 'tf',
        q: 'If a bar magnet is snapped in half, one piece is a north pole and the other is a south pole.',
        answer: false,
        explain: 'Each piece becomes a complete magnet with its own N and S poles. Magnetic poles always come in pairs.',
      },
      {
        type: 'multi',
        q: 'Which of these are ferromagnetic? Select all that apply.',
        choices: ['Iron', 'Nickel', 'Copper', 'Ferrite', 'Aluminum'],
        answer: [0, 1, 3],
        explain: 'Iron, nickel and cobalt (and alloys and ferrites made from them) are ferromagnetic. Copper is diamagnetic and aluminum is paramagnetic; both have $\\mu_r$ extremely close to 1. (Physicists call the ferrites *ferrimagnetic*, because of the way their atoms line up, but in a circuit they behave like any other ferromagnetic core.)',
      },
      {
        type: 'match',
        q: 'Match each quantity with its unit.',
        pairs: [
          ['Magnetic flux Φ', 'weber (Wb)'],
          ['Flux density B', 'tesla (T)'],
          ['Permeability µ', 'henry per meter (H/m)'],
          ['Relative permeability µr', 'no unit (a ratio)'],
        ],
        explain: '1 T = 1 Wb/m². $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m, and $\\mu_r$ is the ratio $\\mu/\\mu_0$.',
      },
      {
        type: 'mcq',
        q: 'Why does a box of mu-metal protect a sensitive circuit from a nearby transformer’s field?',
        choices: [
          'Its very high permeability gives the field an easy path around the inside of the box',
          'It is a magnetic insulator that the field cannot enter',
          'It absorbs the field and turns it into heat',
          'Its high electrical conductivity reflects the field',
        ],
        answer: 0,
        explain: 'There are no magnetic insulators. A high-permeability shield works by diverting the flux through its walls, leaving the enclosed space nearly field-free.',
      },
      {
        type: 'tf',
        q: 'The magnetic pole near the Earth’s geographic North Pole is a magnetic south pole.',
        answer: true,
        explain: 'It attracts the north (north-seeking) end of a compass needle, and unlike poles attract — so it must be a south pole.',
      },
      {
        type: 'numeric',
        q: 'A linear Hall sensor has a no-field output of 1.65 V and a sensitivity of 2 mV/mT. Its output falls to 1.53 V. What is the size of the flux density through it, in mT?',
        answer: 60,
        unit: 'mT',
        calc: [{ expr: '1.65-1.53', label: 'Size of the change in output (V)', unit: 'V' }, { expr: 'Ans/2e-3', label: 'Divide by 2 mV per mT: $|B|$ in mT' }],
        explain: 'The output changed by $1.53 - 1.65 = -0.12$ V = −120 mV. $|B| = 120/2 = 60$ mT; the fall tells you the field points the opposite way to one that makes the output rise.',
      },
      { type: 'gen', exercise: 'flux-density-from-flux' },
      { type: 'gen', exercise: 'flux-from-density' },
    ],
  });
})();
