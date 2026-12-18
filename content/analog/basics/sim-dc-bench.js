/* Electricity Fundamentals — lab bench: variable DC supply, resistor or lamp, ammeter in series, voltmeter across. */
EL.sim('dc-bench', {
  title: 'DC lab bench',
  kind: 'bench',
  category: 'analog',
  subcategory: 'basics',
  description: 'A variable 0–24 V supply drives a resistor or lamp. An ammeter in series and a voltmeter across the load read the current and voltage; the part glows and can burn out if you exceed its power rating.',
  howto:
    'Turn the supply’s **VOLTAGE** knob (drag it, scroll over it, or use the slider). The **ammeter** is wired *in series* — all the current passes through it. ' +
    'The **voltmeter** is clipped *across* the load. Change the resistor and its **power rating**, or swap in a **lamp** to see a part whose resistance changes as it heats up.\n\n' +
    'If the power $P = V \\cdot I$ exceeds the rating the part runs hot, glows and smokes; leave it too long and it burns **open** — then press **Replace part**. ' +
    'Switch to **Schematic** to see the same circuit as a diagram.',
  defaults: { V: 5, R: 1000, rating: 0.25, load: 'resistor', view: 'bench', Vmax: 24 },
  create(root, params, ctx) {
    const K = EL.basicsKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ aspect: 16 / 9.2, minHeight: 480, maxHeight: 520 });
    const g = c.g;

    const VMAX = Number(params.Vmax) || 24;
    let V = clampV(Number(params.V) || 0);
    let R = Number(params.R) || 1000;
    let rating = Number(params.rating) || 0.25;
    let load = params.load === 'lamp' ? 'lamp' : 'resistor';
    let view = params.view === 'schematic' ? 'schematic' : 'bench';
    let temp = 0; // heat relative to rating (1 = running at the rating)
    let damage = 0;
    let burnt = false;
    let phase = 0;
    let smoke = [];
    let knobDrag = false;
    let tr = { s: 1, ox: 0, oy: 0, narrow: false };
    let knobAt = null; // virtual coords of the knob {x,y,r}

    const R_OPTIONS = [10, 22, 47, 100, 220, 470, 1000, 2200, 4700, 10000, 22000, 47000, 100000];
    const RATINGS = [0.125, 0.25, 0.5, 1, 2, 5, 10];
    const LAMP = { Vr: 12, Ir: 0.25, P: 3, Rcold: 7 };

    function clampV(v) {
      return Math.max(0, Math.min(VMAX, Math.round(v * 10) / 10));
    }

    /* ---------------- electrical model ---------------- */
    function model() {
      let I = 0, Rl = R, P = 0, rat = rating;
      if (load === 'lamp') {
        rat = LAMP.P;
        if (burnt) {
          Rl = Infinity;
        } else if (V > 0) {
          I = LAMP.Ir * Math.pow(V / LAMP.Vr, 0.6);
          Rl = V / I;
        } else Rl = LAMP.Rcold;
      } else if (burnt) {
        Rl = Infinity;
      } else {
        I = V / R;
      }
      P = V * I;
      return { V, I, R: Rl, P, rating: rat, overheated: !burnt && P > rat * 1.0001 };
    }

    /* ---------------- layouts (virtual coordinates) ---------------- */
    function dmmJacks(b) {
      const y = b.y + b.h - 18;
      return { a10: [b.x + b.w * 0.22, y], com: [b.x + b.w * 0.5, y], v: [b.x + b.w * 0.78, y] };
    }
    function layout() {
      const narrow = c.W < 620;
      if (!narrow) {
        const L = { narrow, VW: 820, VH: 470 };
        L.psu = { x: 16, y: 96, w: 196, h: 356 };
        L.vm = { x: 330, y: 10, w: 170, h: 200 };
        L.am = { x: 606, y: 122, w: 170, h: 200 };
        L.card = { x: 520, y: 12, w: 286, h: 96 };
        L.load = { cx: 415, cy: 300, half: 96 };
        return L;
      }
      const L = { narrow, VW: 400, VH: 634 };
      L.psu = { x: 10, y: 10, w: 176, h: 236 };
      L.am = { x: 214, y: 10, w: 176, h: 200 };
      L.vm = { x: 112, y: 274, w: 176, h: 186 };
      L.card = null;
      L.load = { cx: 200, cy: 540, half: 92 };
      return L;
    }
    function psuJacks(L) {
      const b = L.psu;
      const y = b.y + b.h * 0.88;
      return { pos: [b.x + b.w * 0.3, y], neg: [b.x + b.w * 0.7, y] };
    }
    function cables(L) {
      const pj = psuJacks(L);
      const aj = dmmJacks(L.am);
      const vj = dmmJacks(L.vm);
      const { cx, cy, half } = L.load;
      const cl = [cx - half, cy], cr = [cx + half, cy];
      const vl = [cx - half + 17, cy], vr = [cx + half - 17, cy];
      let plus, com, ret, vcom, vpos;
      if (!L.narrow) {
        plus = [pj.pos, [pj.pos[0] + 4, 440], [160, 458], [420, 460], [700, 456], [aj.v[0] + 10, 420], [aj.v[0] + 2, 352], [aj.v[0], aj.v[1] + 3]];
        com = [[aj.com[0], aj.com[1] + 3], [aj.com[0] - 4, 352], [620, 382], [540, 372], [cr[0] + 6, cy + 30], [cr[0], cy + 5]];
        ret = [[cl[0], cy + 5], [cl[0] - 8, cy + 36], [300, 356], [220, 380], [pj.neg[0] + 18, 372], [pj.neg[0], pj.neg[1] - 3]];
        vcom = load === 'lamp'
          // the lamp's glass stands right under the COM socket: swing the lead round it to the left
          ? [[vj.com[0], vj.com[1] + 3], [vj.com[0] - 17, 208], [vj.com[0] - 43, 232], [vl[0] + 8, 262], [vl[0], cy - 5]]
          : [[vj.com[0], vj.com[1] + 3], [vj.com[0] - 6, 232], [vl[0] + 20, 256], [vl[0], cy - 5]];
        vpos = [[vj.v[0], vj.v[1] + 3], [vj.v[0] + 4, 232], [vr[0] - 18, 256], [vr[0], cy - 5]];
      } else {
        plus = [pj.pos, [pj.pos[0] + 8, 262], [200, 268], [330, 262], [aj.v[0] + 8, 238], [aj.v[0], aj.v[1] + 3]];
        com = [[aj.com[0], aj.com[1] + 3], [aj.com[0] + 4, 238], [350, 290], [378, 420], [368, 560], [cr[0] + 14, 578], [cr[0], cy + 5]];
        ret = [[cl[0], cy + 5], [cl[0] - 16, 578], [40, 560], [20, 470], [22, 300], [pj.neg[0] - 40, 270], [pj.neg[0] - 6, 252], [pj.neg[0], pj.neg[1] + 3]];
        vcom = [[vj.com[0], vj.com[1] + 3], [vj.com[0] - 4, 482], [vl[0] + 18, 500], [vl[0], cy - 5]];
        vpos = [[vj.v[0], vj.v[1] + 3], [vj.v[0] + 4, 482], [vr[0] - 16, 500], [vr[0], cy - 5]];
      }
      return {
        plus: K.smooth(plus, 10),
        com: K.smooth(com, 10),
        ret: K.smooth(ret, 10),
        vcom: K.smooth(vcom, 10),
        vpos: K.smooth(vpos, 10),
        cl, cr, vl, vr, pj, aj, vj,
      };
    }

    /* ---------------- drawing helpers ---------------- */
    const RED = '#d8363a';
    function blackLead(T) {
      return T.dark ? '#59606e' : '#24272e';
    }
    function drawPSU(T, b, m) {
      const narrow = tr.narrow;
      g.save();
      // case
      D.roundRect(g, b.x, b.y, b.w, b.h, 12);
      g.fillStyle = T.dark ? '#283044' : '#e4e8ef';
      g.fill();
      g.strokeStyle = T.dark ? '#3a4660' : '#b9c1cf';
      g.lineWidth = 1.5;
      g.stroke();
      D.roundRect(g, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 8);
      g.fillStyle = T.dark ? '#1d2434' : '#f3f5f9';
      g.fill();
      g.restore();
      D.label(g, 'DC POWER SUPPLY', b.x + b.w / 2, b.y + b.h * 0.075, { align: 'center', size: 11, bold: true, color: T.muted });
      // LCD
      const lx = b.x + 16, ly = b.y + b.h * 0.13, lw = b.w - 32, lh = b.h * 0.17;
      D.lcd(g, lx, ly, lw, lh, V.toFixed(1) + ' V', { size: Math.min(26, lh * 0.56) });
      D.label(g, 'CV', lx + 8, ly + 11, { size: 9, bold: true, color: T.dark ? '#7df0a8' : '#1d3b22' });
      D.label(g, '0 – ' + VMAX + ' V', b.x + b.w / 2, ly + lh + 13, { align: 'center', size: 10.5, color: T.muted, mono: true });
      // knob
      const kx = b.x + b.w / 2, ky = b.y + b.h * 0.6, kr = Math.min(b.w, b.h) * (narrow ? 0.16 : 0.2);
      knobAt = { x: kx, y: ky, r: kr };
      if (!narrow) D.label(g, 'VOLTAGE', kx, ky - kr - 34, { align: 'center', size: 10, bold: true, color: T.muted });
      // ticks
      for (let i = 0; i <= 8; i++) {
        const a = ((-225 + (270 * i) / 8) * Math.PI) / 180;
        const r0 = kr + 4, r1 = kr + (i % 2 ? 7 : 10);
        g.strokeStyle = T.muted;
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(kx + Math.cos(a) * r0, ky + Math.sin(a) * r0);
        g.lineTo(kx + Math.cos(a) * r1, ky + Math.sin(a) * r1);
        g.stroke();
        if (!narrow && i % 2 === 0) D.label(g, String((VMAX * i) / 8), kx + Math.cos(a) * (kr + 19), ky + Math.sin(a) * (kr + 19), { align: 'center', size: 9, color: T.muted, mono: true });
      }
      const kg = g.createRadialGradient(kx - kr * 0.3, ky - kr * 0.35, kr * 0.1, kx, ky, kr);
      kg.addColorStop(0, '#5d6678');
      kg.addColorStop(1, '#1b2029');
      g.fillStyle = kg;
      g.beginPath();
      g.arc(kx, ky, kr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = knobDrag ? T.accent : '#0d1016';
      g.lineWidth = knobDrag ? 3 : 1.5;
      g.stroke();
      const ka = ((-225 + (270 * V) / VMAX) * Math.PI) / 180;
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(kx + Math.cos(ka) * kr * 0.25, ky + Math.sin(ka) * kr * 0.25);
      g.lineTo(kx + Math.cos(ka) * kr * 0.85, ky + Math.sin(ka) * kr * 0.85);
      g.stroke();
      g.lineCap = 'butt';
      // output jacks
      const pj = psuJacks(currentL);
      K.jack(g, pj.pos[0], pj.pos[1], 7.5, RED, null, T);
      K.jack(g, pj.neg[0], pj.neg[1], 7.5, '#2a2d33', null, T);
      D.label(g, '+', pj.pos[0] - 19, pj.pos[1] - 13, { align: 'center', size: 15, bold: true, color: T.pos });
      D.label(g, '−', pj.neg[0] - 19, pj.neg[1] - 13, { align: 'center', size: 15, bold: true, color: T.muted });
      D.label(g, 'OUTPUT', (pj.pos[0] + pj.neg[0]) / 2, pj.pos[1] - 26, { align: 'center', size: 9, bold: true, color: T.muted });
      D.led(g, (pj.pos[0] + pj.neg[0]) / 2, pj.pos[1], 3.5, V > 0, T.good);
    }

    function drawDMM(T, b, mode, reading, unit, role) {
      g.save();
      D.roundRect(g, b.x, b.y, b.w, b.h, 16);
      g.fillStyle = T.dark ? '#c99510' : '#f1b51c';
      g.fill();
      g.strokeStyle = T.dark ? '#7d5c08' : '#b88608';
      g.lineWidth = 1.5;
      g.stroke();
      D.roundRect(g, b.x + 9, b.y + 9, b.w - 18, b.h - 18, 10);
      g.fillStyle = '#2b3038';
      g.fill();
      // LCD
      const lx = b.x + 17, ly = b.y + 17, lw = b.w - 34, lh = Math.max(40, b.h * 0.25);
      D.roundRect(g, lx, ly, lw, lh, 5);
      g.fillStyle = '#c9d6b8';
      g.fill();
      g.strokeStyle = '#11151b';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
      const digitSize = Math.min(24, lh * 0.55, lw / 6.2);
      D.label(g, reading, lx + lw - 30, ly + lh / 2 + 2, { align: 'right', size: digitSize, bold: true, mono: true, color: '#1b2a12' });
      D.label(g, unit, lx + lw - 6, ly + lh / 2 + 4, { align: 'right', size: 11, bold: true, color: '#1b2a12' });
      D.label(g, 'DC', lx + 6, ly + 9, { size: 8.5, bold: true, color: '#3b4a2c' });
      // role
      D.label(g, role, b.x + b.w / 2, ly + lh + 12, { align: 'center', size: 10.5, bold: true, color: '#f4f6fa' });
      // dial
      const dr = Math.min(b.w, b.h) * 0.12;
      const dx = b.x + b.w / 2, dy = Math.max(ly + lh + 30 + dr, b.y + b.h * 0.64);
      const modes = [['OFF', -90], ['V⎓', -30], ['A⎓', 30], ['Ω', 150]];
      modes.forEach(([m, deg]) => {
        const a = (deg * Math.PI) / 180;
        D.label(g, m, dx + Math.cos(a) * (dr + 16), dy + Math.sin(a) * (dr + 11), { align: 'center', size: 9.5, bold: m === mode, color: m === mode ? '#ffd34d' : '#aab3c2' });
      });
      g.fillStyle = '#14171c';
      g.beginPath();
      g.arc(dx, dy, dr, 0, Math.PI * 2);
      g.fill();
      const sel = modes.find((x) => x[0] === mode);
      const sa = ((sel ? sel[1] : -90) * Math.PI) / 180;
      g.strokeStyle = '#ffd34d';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(dx, dy);
      g.lineTo(dx + Math.cos(sa) * dr * 0.85, dy + Math.sin(sa) * dr * 0.85);
      g.stroke();
      // jacks
      const j = dmmJacks(b);
      D.label(g, '10A', j.a10[0], j.a10[1] - 15, { align: 'center', size: 8.5, color: '#aab3c2' });
      D.label(g, 'COM', j.com[0], j.com[1] - 15, { align: 'center', size: 8.5, color: '#aab3c2' });
      D.label(g, 'VΩmA', j.v[0], j.v[1] - 15, { align: 'center', size: 8.5, color: '#aab3c2' });
      K.jack(g, j.a10[0], j.a10[1], 5.5, '#4a505c', null, T);
      K.jack(g, j.com[0], j.com[1], 5.5, '#2a2d33', null, T);
      K.jack(g, j.v[0], j.v[1], 5.5, RED, null, T);
    }

    function clip(T, x, y, color, up) {
      g.save();
      g.translate(x, y);
      g.fillStyle = color;
      D.roundRect(g, -6, up ? -15 : 1, 12, 14, 3);
      g.fill();
      g.fillStyle = '#c6ccd6';
      g.fillRect(-5, up ? -3 : 0, 10, 3);
      g.restore();
    }

    function drawLoad(T, L, m) {
      const { cx, cy, half } = L.load;
      if (load === 'lamp') return drawLamp(T, cx, cy, half, m);
      const r = rating;
      const sizes = { 0.125: [74, 22], 0.25: [92, 28], 0.5: [108, 32], 1: [124, 37], 2: [142, 43] };
      const glowK = burnt ? 0 : temp;
      if (r >= 5) {
        // cement power resistor
        const len = r >= 10 ? 150 : 132, hh = r >= 10 ? 42 : 36;
        g.save();
        g.lineCap = 'round';
        g.strokeStyle = T.dark ? '#8f98aa' : '#8a93a3';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - half, cy); g.lineTo(cx - len / 2, cy);
        g.moveTo(cx + len / 2, cy); g.lineTo(cx + half, cy);
        g.stroke();
        if (glowK > 0.85) {
          const k = Math.min(1, (glowK - 0.85) / 2.2);
          const gr = g.createRadialGradient(cx, cy, 10, cx, cy, len * 0.8);
          gr.addColorStop(0, 'rgba(255,110,30,' + 0.5 * k + ')');
          gr.addColorStop(1, 'rgba(255,110,30,0)');
          g.fillStyle = gr;
          g.fillRect(cx - len, cy - len, len * 2, len * 2);
        }
        D.roundRect(g, cx - len / 2, cy - hh / 2, len, hh, 4);
        g.fillStyle = burnt ? '#3b3128' : K.mix('#f1efe8', '#c8642a', Math.max(0, Math.min(0.8, (glowK - 0.85) / 3)));
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.lineWidth = 1;
        g.stroke();
        g.restore();
        D.label(g, r + 'W ' + K.ohm(R).replace(' ', '') + ' J', cx, cy, { align: 'center', size: 12, bold: true, mono: true, color: '#2a2a2a' });
      } else {
        const [len, dia] = sizes[r] || sizes[0.25];
        const enc = K.encode(R, 4, 'gold');
        K.drawResistor(g, cx, cy, len, dia, enc.bands || ['brown', 'black', 'red', 'gold'], {
          leadTo: [cx - half - 2, cx + half + 2],
          heat: glowK,
          burnt,
          scorch: burnt ? 0.7 : Math.max(0, (glowK - 2) / 6),
        });
      }
      // label
      const lbl = K.ohm(R) + ' · ' + K.watts(r);
      D.label(g, lbl, cx, cy + 34, { align: 'center', size: 12, bold: true, mono: true, color: T.ink, bg: K.rgba(T.simBg, 0.85) });
      if (burnt) D.label(g, 'BURNED OPEN', cx, cy - 34, { align: 'center', size: 12, bold: true, color: '#fff', bg: T.bad, pad: 4 });
      else if (m.overheated) D.label(g, temp > 2 ? 'TOO HOT!' : 'over rating', cx, cy - 34, { align: 'center', size: 11.5, bold: true, color: '#fff', bg: temp > 2 ? T.bad : T.warn, pad: 4 });
    }

    function drawLamp(T, cx, cy, half, m) {
      // base board with two screw terminals at the clip points
      const bw = half * 2 + 20, bh = 22;
      g.save();
      D.roundRect(g, cx - bw / 2, cy - bh / 2, bw, bh, 6);
      g.fillStyle = T.dark ? '#3a3f4b' : '#5b616e';
      g.fill();
      [cx - half, cx + half].forEach((x) => {
        g.fillStyle = '#c6ccd6';
        g.beginPath();
        g.arc(x, cy, 6, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#707785';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x - 4, cy); g.lineTo(x + 4, cy);
        g.stroke();
      });
      // socket
      g.fillStyle = '#9aa1ad';
      g.fillRect(cx - 14, cy - bh / 2 - 16, 28, 16);
      g.strokeStyle = '#6d7480';
      g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(cx - 14, cy - bh / 2 - 3 - k * 4);
        g.lineTo(cx + 14, cy - bh / 2 - 1 - k * 4);
        g.stroke();
      }
      // bulb
      const by = cy - bh / 2 - 16 - 26, br = 27;
      const b = burnt ? 0 : Math.max(0, Math.min(1.3, m.P / LAMP.P));
      if (b > 0.03) {
        const gr = g.createRadialGradient(cx, by, 4, cx, by, br * (1.6 + b * 1.8));
        gr.addColorStop(0, 'rgba(255,214,90,' + Math.min(0.9, 0.8 * b) + ')');
        gr.addColorStop(1, 'rgba(255,214,90,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(cx, by, br * (1.6 + b * 1.8), 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.arc(cx, by, br, Math.PI * 0.72, Math.PI * 2.28);
      g.lineTo(cx + 12, by + br + 6);
      g.lineTo(cx - 12, by + br + 6);
      g.closePath();
      g.fillStyle = b > 0.03 ? 'rgba(255,236,170,' + (0.25 + 0.6 * Math.min(1, b)) + ')' : T.dark ? 'rgba(200,215,240,0.12)' : 'rgba(210,225,245,0.55)';
      g.fill();
      g.strokeStyle = T.dark ? 'rgba(220,230,255,0.55)' : 'rgba(90,110,140,0.6)';
      g.lineWidth = 1.5;
      g.stroke();
      // filament
      const fil = burnt ? '#444' : b < 0.04 ? (T.dark ? '#8a8f99' : '#5a5f69') : K.mix('#b8401a', '#fff6d0', Math.min(1, b));
      g.strokeStyle = fil;
      g.lineWidth = b > 0.04 ? 2.2 : 1.4;
      g.beginPath();
      g.moveTo(cx - 6, by + br + 4);
      g.lineTo(cx - 8, by);
      if (burnt) {
        g.lineTo(cx - 3, by - 3);
        g.moveTo(cx + 3, by - 3);
      } else {
        for (let k = 0; k <= 6; k++) g.lineTo(cx - 8 + (16 * k) / 6, by + (k % 2 ? -5 : 0));
      }
      g.lineTo(cx + 8, by);
      g.lineTo(cx + 6, by + br + 4);
      g.stroke();
      g.restore();
      D.label(g, 'lamp 12 V 0.25 A', cx, cy + 30, { align: 'center', size: 12, bold: true, mono: true, color: T.ink, bg: K.rgba(T.simBg, 0.85) });
      if (burnt) D.label(g, 'FILAMENT OPEN', cx + 70, by, { align: 'left', size: 11.5, bold: true, color: '#fff', bg: T.bad, pad: 4 });
    }

    function drawCard(T, b, m) {
      g.save();
      D.roundRect(g, b.x, b.y, b.w, b.h, 10);
      g.fillStyle = K.rgba(T.panel, 0.9);
      g.fill();
      g.strokeStyle = T.line;
      g.lineWidth = 1;
      g.stroke();
      g.restore();
      D.label(g, 'Power in the ' + (load === 'lamp' ? 'lamp' : 'resistor'), b.x + 12, b.y + 16, { size: 12, bold: true, color: T.ink });
      const eq = burnt ? 'open circuit: I = 0, so P = 0' : 'P = V × I = ' + ctx.fmt(m.V, 'V') + ' × ' + ctx.fmt(m.I, 'A') + ' = ' + ctx.fmt(m.P, 'W');
      D.label(g, eq, b.x + 12, b.y + 37, { size: 11.5, mono: true, color: T.ink });
      // bar from 0 to 2 × rating
      const bx = b.x + 12, by = b.y + 58, bw = b.w - 24, bh = 12;
      const f = Math.min(1, m.P / (2 * m.rating));
      g.save();
      D.roundRect(g, bx, by, bw, bh, 6);
      g.fillStyle = K.rgba(T.muted, 0.18);
      g.fill();
      if (f > 0.002) {
        D.roundRect(g, bx, by, Math.max(8, bw * f), bh, 6);
        g.fillStyle = m.P > m.rating ? (temp > 2 ? T.bad : T.warn) : T.good;
        g.fill();
      }
      g.strokeStyle = T.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(bx + bw / 2, by - 4);
      g.lineTo(bx + bw / 2, by + bh + 4);
      g.stroke();
      g.restore();
      D.label(g, 'rating ' + K.watts(m.rating), bx + bw / 2, by + bh + 13, { align: 'center', size: 10.5, color: T.muted });
      D.label(g, heatWord(), bx + bw, by + bh + 13, { align: 'right', size: 10.5, bold: true, color: m.overheated ? T.bad : T.muted });
      D.label(g, '0', bx, by + bh + 13, { size: 10.5, color: T.muted });
    }
    function heatWord() {
      if (burnt) return 'burned out';
      if (temp < 0.25) return 'cool';
      if (temp < 0.7) return 'warm';
      if (temp <= 1.0001) return 'hot (at limit)';
      if (temp < 2) return 'too hot';
      return 'smoking!';
    }

    function drawSmoke(T) {
      smoke.forEach((p) => {
        const a = Math.max(0, 1 - p.age / p.life);
        g.fillStyle = T.dark ? 'rgba(190,190,200,' + 0.35 * a + ')' : 'rgba(90,90,100,' + 0.3 * a + ')';
        g.beginPath();
        g.arc(p.x, p.y, p.r + p.age * 14, 0, Math.PI * 2);
        g.fill();
      });
    }

    /* ---------------- bench view ---------------- */
    let currentL = null;
    function drawBench(T, m) {
      const L = currentL;
      const C = cables(L);
      // bench mat
      g.save();
      D.roundRect(g, 4, 4, L.VW - 8, L.VH - 8, 14);
      g.fillStyle = K.rgba(T.muted, T.dark ? 0.07 : 0.06);
      g.fill();
      g.restore();
      drawPSU(T, L.psu, m);
      const [ar, au] = K.dmmAmps(m.I);
      drawDMM(T, L.am, 'A⎓', ar, au, 'AMMETER · in series');
      const [vr, vu] = K.dmmVolts(burnt ? V : load === 'lamp' || R > 0 ? V : 0);
      drawDMM(T, L.vm, 'V⎓', vr, vu, 'VOLTMETER · across');
      if (L.card) drawCard(T, L.card, m);
      drawLoad(T, L, m);
      // cables (circuit first, then voltmeter leads on top)
      const blk = blackLead(T);
      K.cable(g, C.plus, RED, 6);
      K.cable(g, C.ret, blk, 6);
      K.cable(g, C.com, blk, 6);
      K.cable(g, C.vcom, blk, 5);
      K.cable(g, C.vpos, RED, 5);
      // plugs at jacks
      [[C.pj.pos, RED], [C.pj.neg, blk], [C.aj.v, RED], [C.aj.com, blk], [C.vj.com, blk], [C.vj.v, RED]].forEach(([p, col]) => {
        g.fillStyle = col;
        D.roundRect(g, p[0] - 5, p[1] - 2, 10, 13, 3);
        g.fill();
      });
      // clips
      clip(T, C.cl[0], C.cl[1], blk, false);
      clip(T, C.cr[0], C.cr[1], blk, false);
      clip(T, C.vl[0], C.vl[1], blk, true);
      clip(T, C.vr[0], C.vr[1], RED, true);
      // moving charges along the current path
      if (m.I > 0) {
        const o = { spacing: 20, r: 3.2, color: ctx.flow() > 0 ? '#ffcf3f' : '#8fd0ff' };
        D.flow(g, C.plus, phase, o);
        D.flow(g, C.com, phase, o);
        // through the part itself — but not over the printed face of a cement power resistor
        if (!(load === 'resistor' && rating >= 5)) D.flow(g, [[C.cr[0], C.cr[1]], [C.cl[0], C.cl[1]]], phase, o);
        D.flow(g, C.ret, phase, o);
      }
      drawSmoke(T);
      if (!L.card) {
        // narrow: compact power line under the load
        const P = burnt ? 'open: no current' : 'P = ' + ctx.fmt(m.P, 'W') + ' (rating ' + K.watts(m.rating) + ')';
        D.label(g, P, L.load.cx, L.load.cy + 62, { align: 'center', size: 12, bold: true, mono: true, color: m.overheated ? T.bad : T.ink, bg: K.rgba(T.simBg, 0.9) });
      }
    }

    /* ---------------- schematic view ---------------- */
    function drawSchematic(T, m) {
      const W = c.W, H = c.H;
      const narrow = W < 620;
      const bw = Math.min(W - (narrow ? 40 : 120), 640);
      const x0 = (W - bw) / 2;
      const xl = x0 + (narrow ? 56 : 90);
      const xr = x0 + bw * (narrow ? 0.6 : 0.56);
      const xv = x0 + bw * (narrow ? 0.92 : 0.84);
      const yt = narrow ? 104 : 100;
      const yb = Math.min(H - (narrow ? 96 : 76), yt + (narrow ? 330 : 300));
      const ym = (yt + yb) / 2;
      const xa = (xl + xr) / 2;
      const rh = 46; // half length of the load symbol
      const loopPath = [[xl, ym - 16], [xl, yt], [xr, yt], [xr, yb], [xl, yb], [xl, ym + 16]];
      D.label(g, 'The same circuit as a schematic', 16, 24, { size: 13, bold: true, color: T.ink });
      D.label(g, narrow ? 'ammeter in series, voltmeter in parallel' : 'ammeter in series · voltmeter in parallel with the load', 16, 44, { size: 11.5, color: T.muted });
      // wires
      D.wire(g, [[xl, ym - 16], [xl, yt], [xr, yt], [xr, ym - rh]]);
      D.wire(g, [[xr, ym + rh], [xr, yb], [xl, yb], [xl, ym + 16]]);
      // voltmeter branch
      const yvt = ym - rh - 22, yvb = ym + rh + 22;
      D.wire(g, [[xr, yvt], [xv, yvt], [xv, ym - 16]]);
      D.wire(g, [[xv, ym + 16], [xv, yvb], [xr, yvb]]);
      D.dot(g, xr, yvt, 4);
      D.dot(g, xr, yvb, 4);
      // moving charges (drawn before the parts so the symbols sit on top)
      if (m.I > 0) D.flow(g, loopPath, phase, { spacing: 22 });
      // parts
      D.battery(g, xl, ym - 16, xl, ym + 16, { cells: 2, volts: V, i: -m.I });
      D.label(g, 'V_S', xl - 30, ym - 9, { align: 'right', size: 14, bold: true });
      D.label(g, V.toFixed(1) + ' V', xl - 30, ym + 12, { align: 'right', size: 12.5, mono: true, color: T.muted });
      D.meterSymbol(g, xa, yt, 'A', { r: 16, i: m.I });
      D.label(g, ctx.fmt(m.I, 'A'), xa, yt - 30, { align: 'center', size: 13, bold: true, mono: true, color: T.accent });
      if (load === 'lamp') {
        D.wire(g, [[xr, ym - rh], [xr, ym - 20]]);
        D.wire(g, [[xr, ym + 20], [xr, ym + rh]]);
        D.lamp(g, xr, ym, 20, burnt ? 0 : Math.min(1, m.P / LAMP.P), { v: V, i: m.I, ohms: m.R });
        D.label(g, 'lamp', xr - 30, ym - 9, { align: 'right', size: 13, bold: true });
        D.label(g, burnt ? 'open' : ctx.fmt(m.R, 'Ω'), xr - 30, ym + 12, { align: 'right', size: 12, mono: true, color: T.muted });
      } else if (burnt) {
        D.wire(g, [[xr, ym - rh], [xr, ym - 9]]);
        D.wire(g, [[xr, ym + 9], [xr, ym + rh]]);
        D.label(g, 'OPEN', xr - 12, ym, { align: 'right', size: 12, bold: true, color: T.bad });
      } else {
        D.resistor(g, xr, ym - rh, xr, ym + rh, { len: 66, color: m.overheated ? T.bad : undefined, glow: m.overheated ? T.bad : null, ohms: R, v: V, i: m.I });
        D.label(g, 'R', xr - 24, ym - 9, { align: 'right', size: 14, bold: true });
        D.label(g, K.ohm(R), xr - 24, ym + 12, { align: 'right', size: 12, mono: true, color: T.muted });
      }
      D.meterSymbol(g, xv, ym, 'V', { r: 16, v: V, i: 0 });
      D.label(g, ctx.fmt(V, 'V'), narrow ? xv : xv + 24, narrow ? ym + 34 : ym, { align: narrow ? 'center' : 'left', size: 13, bold: true, mono: true, color: T.accent, bg: K.rgba(T.simBg, 0.85) });
      // power line
      const py = yb + 34;
      const ptxt = burnt
        ? (narrow ? 'Open: I = 0, V across the break' : 'Open circuit: I = 0, the voltmeter reads the whole supply voltage across the break.')
        : 'P = V × I = ' + ctx.fmt(m.P, 'W') + (load === 'lamp' ? '' : '   (rating ' + K.watts(rating) + ')');
      D.label(g, ptxt, W / 2, py, { align: 'center', size: narrow ? 11.5 : 13, bold: true, mono: !burnt, color: m.overheated || burnt ? T.bad : T.ink });
    }

    /* ---------------- frame ---------------- */
    function frame(dt) {
      const T = ctx.theme();
      let m = model();
      // thermal model
      if (dt > 0 && loop.running) {
        const target = m.P / m.rating;
        temp += (target - temp) * (1 - Math.exp(-dt / 1.4));
        const lim = load === 'lamp' ? 1.9 : 3;
        if (!burnt && temp > lim) {
          damage += dt * (temp - lim);
          if (damage > (load === 'lamp' ? 1.2 : 3)) {
            burnt = true;
            refreshUI();
            m = model();
            setTimeout(() => { narrate(); ctx.emit(state()); }, 0);
          }
        } else damage = Math.max(0, damage - dt * 0.2);
        // smoke
        const smokeRate = burnt ? 0 : load === 'lamp' ? 0 : Math.max(0, temp - 1.6) * 7;
        if (Math.random() < smokeRate * dt && smoke.length < 60) {
          const L = currentL;
          smoke.push({ x: L.load.cx + (Math.random() - 0.5) * 40, y: L.load.cy - 10, vx: (Math.random() - 0.5) * 12, vy: -24 - Math.random() * 20, age: 0, life: 1.8 + Math.random(), r: 3 + Math.random() * 3 });
        }
        smoke.forEach((p) => { p.age += dt; p.x += p.vx * dt + Math.sin(p.age * 3) * 0.3; p.y += p.vy * dt; });
        smoke = smoke.filter((p) => p.age < p.life);
        phase += dt * 130 * (m.I / (m.I + 0.008));
      } else if (!loop.running) {
        temp = burnt ? 0 : m.P / m.rating;
      }
      currentL = layout();
      c.clear();
      if (view === 'bench') {
        const L = currentL;
        const s = Math.min(c.W / L.VW, c.H / L.VH);
        tr = { s, ox: (c.W - L.VW * s) / 2, oy: (c.H - L.VH * s) / 2, narrow: L.narrow };
        g.save();
        g.translate(tr.ox, tr.oy);
        g.scale(s, s);
        drawBench(T, m);
        g.restore();
      } else {
        drawSchematic(T, m);
      }
      roV.set(V.toFixed(1) + ' V');
      roI.set(burnt ? '0 (open)' : ctx.fmt(m.I, 'A'));
      roP.set(ctx.fmt(m.P, 'W'));
      roP.style.setProperty('--ro', m.overheated ? 'var(--c-bad)' : 'var(--c-good)');
      roR.set(!isFinite(m.R) ? '∞ (open)' : ctx.fmt(m.R, 'Ω'));
      return m;
    }

    /* ---------------- narration ---------------- */
    let lastNote = '';
    function narrate() {
      const m = model();
      const flow = ctx.flow() > 0 ? 'conventional current (arrows, + to −)' : 'electron flow (dots, − to +)';
      let md;
      if (burnt) {
        md = load === 'lamp'
          ? '**The filament has burned open.** The circuit is broken, so the ammeter reads **0** — but the voltmeter still reads the full **' + V.toFixed(1) + ' V**: with no current there is no voltage drop anywhere else, so the whole supply voltage appears across the break. Press **Replace part**.'
          : '**The resistor has burned open.** It dissipated far more than its ' + K.watts(rating) + ' rating for too long. Now the ammeter reads **0**, yet the voltmeter shows the full **' + V.toFixed(1) + ' V** across the gap — the classic sign of an open part. Press **Replace part**.';
      } else if (V === 0) {
        md = 'The supply is at **0 V**, so there is no current. Turn the **VOLTAGE** knob to push charge around the loop. The ammeter is in **series** (the current must pass through it); the voltmeter is **across** the ' + (load === 'lamp' ? 'lamp' : 'resistor') + '.';
      } else if (load === 'lamp') {
        md = '**' + V.toFixed(1) + ' V** across the lamp drives **' + ctx.fmt(m.I, 'A') + '**, so its resistance right now is $R = V/I$ = **' + ctx.fmt(m.R, 'Ω') + '**. A tungsten filament’s resistance rises steeply as it heats up, so a lamp does **not** follow Ohm’s law with a fixed R: double the voltage and the current rises far less than double.';
        if (m.overheated) md += ' ⚠ It is above its 3 W rating and will soon burn out.';
      } else {
        md = '**' + V.toFixed(1) + ' V** across **' + K.ohm(R) + '** gives $I = V/R$ = **' + ctx.fmt(m.I, 'A') + '**, and the resistor turns $P = V \\cdot I$ = **' + ctx.fmt(m.P, 'W') + '** into heat. ';
        if (m.overheated) md += '⚠ That is **more than its ' + K.watts(rating) + ' rating** — it is running too hot. Lower the voltage or fit a resistor with a higher power rating.';
        else md += m.P > rating * 0.5 ? 'That is over half its ' + K.watts(rating) + ' rating — it will be hot to touch; designers usually leave a 2× margin.' : 'Comfortably inside its ' + K.watts(rating) + ' rating.';
      }
      md += ' Moving markers show ' + flow + '.';
      if (md !== lastNote) {
        lastNote = md;
        ctx.note(md);
      }
    }

    /* ---------------- controls ---------------- */
    const vSlider = ctx.slider({ label: 'Supply voltage', min: 0, max: VMAX, step: 0.1, value: V, unit: 'V', onInput: (v) => setV(v) });
    function rOptions() {
      const list = R_OPTIONS.slice();
      if (!list.includes(R)) list.push(R);
      list.sort((a, b) => a - b);
      return list.map((r) => [String(r), K.ohm(r) + ' resistor']).concat([['lamp', '12 V lamp']]);
    }
    let loadSel = ctx.select({ label: 'Load', options: rOptions(), value: load === 'lamp' ? 'lamp' : String(R), onChange: (v) => setLoad(v) });
    const ratSel = ctx.select({ label: 'Power rating', options: RATINGS.map((r) => [String(r), K.watts(r)]), value: String(rating), onChange: (v) => { rating = Number(v); fresh(); } });
    const viewSeg = ctx.segmented({ label: 'View', options: [['bench', 'Bench'], ['schematic', 'Schematic']], value: view, onChange: (v) => { view = v; loop.redraw(); } });
    const replaceBtn = ctx.button('Replace part', () => { burnt = false; damage = 0; temp = 0; smoke = []; fresh(); }, 'small primary', 'reset');
    const roV = ctx.readout('Supply voltage');
    const roI = ctx.readout('Current I', { big: true, color: 'var(--c-accent)' });
    const roP = ctx.readout('Power P');
    const roR = ctx.readout('Load resistance');

    function rebuildLoadSel() {
      const sel = loadSel.input;
      sel.innerHTML = '';
      rOptions().forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (v === (load === 'lamp' ? 'lamp' : String(R))) o.selected = true;
        sel.appendChild(o);
      });
    }
    function refreshUI() {
      replaceBtn.style.display = burnt ? '' : 'none';
      ratSel.style.display = load === 'lamp' ? 'none' : '';
    }
    function setV(v) {
      V = clampV(v);
      vSlider.set(V);
      fresh();
    }
    function setLoad(v) {
      if (v === 'lamp') load = 'lamp';
      else {
        load = 'resistor';
        R = Number(v);
      }
      burnt = false;
      damage = 0;
      temp = 0;
      smoke = [];
      fresh();
    }
    function fresh() {
      refreshUI();
      narrate();
      loop.redraw();
      ctx.emit(state());
    }
    function state() {
      const m = model();
      return { V, R: m.R, I: m.I, P: m.P, rating: m.rating, overheated: m.overheated, burnt, load, temp };
    }

    /* ---------------- knob interaction ---------------- */
    function toVirtual(p) {
      return { x: (p.x - tr.ox) / tr.s, y: (p.y - tr.oy) / tr.s };
    }
    function onKnob(p) {
      if (view !== 'bench' || !knobAt) return false;
      const q = toVirtual(p);
      return Math.hypot(q.x - knobAt.x, q.y - knobAt.y) <= knobAt.r + 12;
    }
    function knobTo(p) {
      const q = toVirtual(p);
      let f = (Math.atan2(q.y - knobAt.y, q.x - knobAt.x) * 180) / Math.PI + 90;
      if (f > 180) f -= 360;
      f = Math.max(-135, Math.min(135, f));
      setV(((f + 135) / 270) * VMAX);
    }
    c.cv.addEventListener('pointerdown', (e) => {
      const p = c.pos(e);
      if (onKnob(p)) {
        knobDrag = true;
        c.cv.setPointerCapture && c.cv.setPointerCapture(e.pointerId);
        knobTo(p);
        e.preventDefault();
      }
    });
    c.cv.addEventListener('pointermove', (e) => {
      const p = c.pos(e);
      if (knobDrag) knobTo(p);
      else c.cv.style.cursor = onKnob(p) ? 'grab' : 'default';
    });
    const endDrag = () => {
      if (knobDrag) {
        knobDrag = false;
        loop.redraw();
      }
    };
    c.cv.addEventListener('pointerup', endDrag);
    c.cv.addEventListener('pointercancel', endDrag);
    c.cv.addEventListener('wheel', (e) => {
      if (!onKnob(c.pos(e))) return;
      e.preventDefault();
      setV(V + (e.deltaY < 0 ? 0.1 : -0.1) * (e.shiftKey ? 10 : 1));
    }, { passive: false });

    const loop = ctx.loop((dt) => frame(dt));
    ctx.playbar(loop, { reset: () => { setV(0); burnt = false; damage = 0; temp = 0; smoke = []; fresh(); } });
    ctx.onSettings(() => { lastNote = ''; narrate(); });
    refreshUI();
    narrate();
    ctx.emit(state());

    return {
      state,
      set: (p) => {
        if (p.load === 'lamp') {
          setLoad('lamp');
          rebuildLoadSel(); // keep the Load box in step with the part on the bench
        } else if (p.load === 'resistor' && load === 'lamp' && p.R == null) {
          setLoad(String(R));
          rebuildLoadSel();
        }
        if (p.R != null && isFinite(p.R) && p.R > 0) {
          R = Number(p.R);
          load = 'resistor';
          burnt = false;
          damage = 0;
          temp = 0;
          rebuildLoadSel();
        }
        if (p.rating != null) {
          rating = Number(p.rating);
          if (!RATINGS.includes(rating)) RATINGS.push(rating);
          ratSel.input.value = String(rating);
        }
        if (p.replace) { burnt = false; damage = 0; temp = 0; smoke = []; }
        if (p.view) { view = p.view === 'schematic' ? 'schematic' : 'bench'; viewSeg.set(view); }
        if (p.V != null) setV(Number(p.V));
        else fresh();
      },
    };
  },
});
