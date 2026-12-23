/* Analog circuit builder: how every part is drawn on the canvas, and the small pictures in the palette.
 * The two-terminal parts, the transistors and the meters come from the site's drawing kit (EL.draw), so
 * they follow the Symbols | Real setting and the multimeter can measure them. The parts the kit does not
 * have (changeover switch, transformer, 555, supply rail, probe, note) are drawn here and tell the
 * multimeter about their leads with D.meterPin.
 *
 * EL.analogBuilder.drawPart(g, part, o)
 *   o.live    { v, i, p } of the part, or null (a part being dragged in, or no solution)
 *   o.pins    { pinName: amps INTO the pin }       o.pv   (pinName) → the pin's potential, volts
 *   o.info    the engine's info(id)                 o.values   false hides the values beside the parts
 *   o.vRef, o.iRef   the circuit's scales, for charge marks and glows
 *   o.reading { text, text2 } for a meter           o.color    a probe's trace color
 * EL.analogBuilder.partIcon(type) → an SVG string for the palette
 */
(function () {
  'use strict';
  const AB = EL.analogBuilder;
  const D = EL.draw;
  const u = AB.G;
  const TY = AB.TYPES;
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : undefined);

  /** R1 → R_{1} for the drawing kit's labels. */
  AB.labelOf = function (id) {
    const m = String(id).match(/^([A-Za-z]+)(\d+)$/);
    return m ? m[1] + '_{' + m[2] + '}' : String(id);
  };
  /** Roughly where a part's name and value are written, as rectangles in drawing units (grid × 20):
   *  used to keep node-voltage tags off them and to fit the whole drawing in view. */
  AB.labelBoxes = function (p, values) {
    const ty = TY[p.type];
    if (!ty || p.type === 'NOTE' || p.type === 'GND') return [];
    const pins = AB.pins(p).map((q) => [q.x * u, q.y * u]);
    const a = pins[0], b = pins[1];
    if (p.type === 'PROBE') {
      const q = AB.xform(p, 1.25, -1.15);
      const w = Math.max(16, String(p.label || '').length * 6.5 + 10);
      return [{ x0: q[0] * u - w / 2, y0: q[1] * u - 9, x1: q[0] * u + w / 2, y1: q[1] * u + 9 }];
    }
    const name = String(p.id).length * 8.5;
    const val = values === false ? 0 : (p.type === 'VM' || p.type === 'AM' ? 8 : String(AB.valueText(p) || '').length) * 7.4;
    const w = Math.max(name, val);
    if (ty.pins.length === 2 || p.type === 'POT') {
      const e = p.type === 'POT' ? pins[2] : b;
      const horiz = Math.abs(e[0] - a[0]) >= Math.abs(e[1] - a[1]);
      const mx = (a[0] + e[0]) / 2, my = (a[1] + e[1]) / 2;
      let s;                                     // +1: above or to the right
      if (p.type === 'POT') s = horiz ? (pins[1][1] < my ? -1 : 1) : (pins[1][0] > mx ? -1 : 1);
      else s = (p.type === 'LED' || p.type === 'SW' || p.type === 'PB') !== !!p.labelFlip ? -1 : 1;
      const h2 = val ? 36 : 20;
      const far = p.type === 'LED' && p.labelFlip ? 18 : 0;
      if (horiz) return [s > 0 ? { x0: mx - w / 2, y0: my - 10 - h2, x1: mx + w / 2, y1: my - 10 } : { x0: mx - w / 2, y0: my + 10, x1: mx + w / 2, y1: my + 10 + h2 }];
      return [s > 0 ? { x0: mx + 8, y0: my - 18, x1: mx + 20 + far + w, y1: my + 18 } : { x0: mx - 20 - far - w, y0: my - 18, x1: mx - 8, y1: my + 18 }];
    }
    if (ty.pins.length === 3 && p.type !== 'OPAMP' && p.type !== 'COMP' && p.type !== 'SW2') {   // transistors: the name beside the body
      const bb = AB.bbox(p);
      return [{ x0: bb.x1 * u, y0: (bb.y0 + bb.y1) * u / 2 - 12, x1: bb.x1 * u + 12 + name, y1: (bb.y0 + bb.y1) * u / 2 + 12 }];
    }
    return [];
  };

  const LED_COLORS = { red: '#ff4433', yellow: '#ffc800', green: '#2fd060', blue: '#3f8cff', white: '#f4f2e6' };
  AB.LED_COLORS = LED_COLORS;

  function poly(g, pts, close) {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (close) g.closePath();
  }
  function line(g, a, b) {
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }
  /** Name and value beside a part that runs from a to b, on the upper or right-hand side (side −1 flips). */
  function tag(g, a, b, label, value, flipSide, offset) {
    const t = EL.theme();
    const horiz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const s = flipSide ? -1 : 1;
    if (horiz) {
      if (label) D.label(g, label, mx, my - s * offset, { align: 'center', size: 13, bold: true });
      if (value) D.label(g, value, mx, my - s * (offset + 15) + (label ? 0 : s * 15), { align: 'center', size: 12, color: t.muted, mono: true });
    } else {
      const x = mx + s * (offset - 6);
      const align = s > 0 ? 'left' : 'right';
      if (label) D.label(g, label, x, my - (value ? 8 : 0), { align, size: 13, bold: true });
      if (value) D.label(g, value, x, my + (label ? 9 : 0), { align, size: 12, color: t.muted, mono: true });
    }
  }

  AB.drawPart = function (g, p, o) {
    o = o || {};
    const t = EL.theme();
    const ty = TY[p.type];
    if (!ty) return;
    const P = (lx, ly) => {
      const q = AB.xform(p, lx, ly);
      return [q[0] * u, q[1] * u];
    };
    const pins = AB.pins(p).map((q) => [q.x * u, q.y * u]);
    const live = o.live || null;
    const pinI = o.pins || null;
    const pv = (name) => (o.pv ? num(o.pv(name)) : undefined);
    const lead = (name) => (pinI ? num(-(pinI[name] || 0)) : undefined);      // amps out of the lead into the wire
    const label = AB.labelOf(p.id);
    const value = o.values === false ? '' : AB.valueText(p);
    const real = D.realParts(g);
    const v = live ? num(live.v) : undefined, i = live ? num(live.i) : undefined;
    const a = pins[0], b = pins[1];
    // the side the kit writes the name on: above a part that lies flat, to the right of one that stands
    let side = 1;
    if (b) {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      side = Math.abs(ang) < 0.1 || Math.abs(ang - Math.PI / 2) < 0.1 ? -1 : 1;
    }
    const opposite = p.type === 'LED' || p.type === 'SW' || p.type === 'PB';
    const flipLabel = !!p.labelFlip !== opposite;
    const kit = { label, value, labelSide: flipLabel ? -side : side, v, i };
    const stroke = () => {
      g.strokeStyle = t.wire;
      g.lineWidth = 2.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
    };
    const meterPins = () => ty.pins.forEach(([name], k) => D.meterPin(g, pins[k][0], pins[k][1], { i: lead(name), v: pv(name) }));

    switch (p.type) {
      case 'R':
        D.resistor(g, a[0], a[1], b[0], b[1], Object.assign(kit, { ohms: p.value }));
        break;
      case 'C': {
        const ch = v === undefined ? 0 : Math.max(-1, Math.min(1, v / (o.vRef || 1)));
        D.capacitor(g, a[0], a[1], b[0], b[1], Object.assign(kit, { charge: Math.abs(ch) < 0.08 ? 0 : ch }));
        break;
      }
      case 'L':
        D.inductor(g, a[0], a[1], b[0], b[1], kit);
        break;
      case 'D': case 'ZENER': case 'SCHOTTKY': case 'LED': {
        const led = p.type === 'LED';
        const bright = led && i !== undefined ? Math.max(0, Math.min(1, i / 0.02)) : 0;
        const col = LED_COLORS[p.color] || LED_COLORS.red;
        if (bright > 0.03) {
          const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = 16 + 26 * bright;
          const gr = g.createRadialGradient(mx, my, 2, mx, my, r);
          gr.addColorStop(0, col);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.save();
          g.globalAlpha = 0.25 + 0.5 * bright;
          g.fillStyle = gr;
          g.beginPath();
          g.arc(mx, my, r, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        const raySide = led && !!p.labelFlip;         // the name on the side the light arrows are drawn: write it clear of them
        D.diode(g, a[0], a[1], b[0], b[1], Object.assign(kit, { led, zener: p.type === 'ZENER', on: bright > 0.03, onColor: col, ledColor: col,
          label: raySide ? '' : label, value: o.values === false || raySide ? '' : p.type === 'SCHOTTKY' ? 'Schottky' : value }));
        if (raySide) tag(g, a, b, label, '', side === 1, 38);
        if (p.type === 'SCHOTTKY' && !real) {
          // the hooked cathode bar of a Schottky diode
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          g.save();
          g.translate(a[0], a[1]);
          g.rotate(ang);
          stroke();
          const x = 27 + 26 * 0.8;
          poly(g, [[x, -11], [x - 5, -11], [x - 5, -7]]);
          g.stroke();
          poly(g, [[x, 11], [x + 5, 11], [x + 5, 7]]);
          g.stroke();
          g.restore();
        }
        break;
      }
      case 'SW': case 'PB':
        D.switch(g, a[0], a[1], b[0], b[1], Object.assign(kit, { closed: !!p.closed, iClosed: p.closed ? undefined : o.iClosed }));
        if (p.type === 'PB' && !real) {
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          g.save();
          g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          g.rotate(ang);
          stroke();
          g.lineWidth = 2;
          const y0 = p.closed ? -2 : -8;
          line(g, [0, y0], [0, y0 - 9]);
          line(g, [-7, y0 - 9], [7, y0 - 9]);
          g.restore();
        }
        break;
      case 'VDC':
        D.battery(g, a[0], a[1], b[0], b[1], Object.assign(kit, { volts: p.value }));
        break;
      case 'VAC':
        D.acSource(g, a[0], a[1], b[0], b[1], kit);
        break;
      case 'VSIG': {
        if (real || p.wave === 'sine') {
          D.acSource(g, a[0], a[1], b[0], b[1], kit);
          break;
        }
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = 16;
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const ux = Math.cos(ang), uy = Math.sin(ang);
        D.wire(g, [a, [mx - ux * r, my - uy * r]], { overlay: true });
        D.wire(g, [[mx + ux * r, my + uy * r], b], { overlay: true });
        g.save();
        stroke();
        g.fillStyle = t.simBg;
        g.beginPath();
        g.arc(mx, my, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.lineWidth = 2;
        const w = 9, h = 5;
        const shape = p.wave === 'square' ? [[-w, h], [-w, -h], [0, -h], [0, h], [w, h], [w, -h]]
          : p.wave === 'triangle' ? [[-w, 0], [-w / 2, -h], [w / 2, h], [w, 0]]
            : [[-w, h], [0, -h], [0, h], [w, -h], [w, h]];
        poly(g, shape.map((q) => [mx + q[0], my + q[1]]));
        g.stroke();
        g.restore();
        D.meterPart(g, 'source', a[0], a[1], b[0], b[1], { type: 'ac', v, i, label, value, across: r });
        tag(g, a, b, label, value, kit.labelSide !== side ? true : false, r + 14);
        break;
      }
      case 'IDC':
        D.currentSource(g, a[0], a[1], b[0], b[1], kit);
        break;
      case 'LAMP': case 'VM': case 'AM': {
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const lamp = p.type === 'LAMP';
        const r = lamp ? 13 : 15;
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const ux = Math.cos(ang), uy = Math.sin(ang);
        D.wire(g, [a, [mx - ux * r, my - uy * r]], { v: pv(ty.pins[0][0]) });
        D.wire(g, [[mx + ux * r, my + uy * r], b], { v: pv(ty.pins[1][0]) });
        if (lamp) {
          const bright = live && p.watts > 0 ? Math.max(0, Math.min(1, Math.abs(live.p) / p.watts)) : 0;
          D.lamp(g, mx, my, r, bright, { v, i, label });
          tag(g, a, b, label, value, !!p.labelFlip, 24);
        } else {
          D.meterSymbol(g, mx, my, p.type === 'VM' ? 'V' : 'A', { r, v, i });
          // + marks the terminal the reading counts as positive
          D.label(g, '+', a[0] + ux * 8 + uy * 9, a[1] + uy * 8 - ux * 9, { align: 'center', size: 12, bold: true, color: t.pos });
          const rd = o.reading;
          tag(g, a, b, label, rd ? rd.text : '', !!p.labelFlip, 26);
          if (rd && rd.text2) {
            const horiz = Math.abs(ux) > 0.5, s = p.labelFlip ? -1 : 1;
            if (horiz) D.label(g, rd.text2, mx, my - s * 56, { align: 'center', size: 11, color: t.muted, mono: true });
            else D.label(g, rd.text2, mx + s * 20, my + 24, { align: s > 0 ? 'left' : 'right', size: 11, color: t.muted, mono: true });
          }
        }
        break;
      }
      case 'POT': {
        const w = pins[1], e = pins[2];
        const ux = e[0] - a[0], uy = e[1] - a[1];
        const mx = (a[0] + e[0]) / 2, my = (a[1] + e[1]) / 2;
        const sd = (w[0] - mx) * -uy + (w[1] - my) * ux > 0 ? 1 : -1;
        const pos = Math.max(0, Math.min(1, p.pos));
        const vw = pv('w'), va = pv('a'), vb = pv('b');
        const ia = pinI ? num(pinI.a) : undefined, ib = pinI ? num(-(pinI.b || 0)) : undefined;
        D.pot(g, a[0], a[1], e[0], e[1], { pos, side: sd, reach: 20, ohms: p.value, label, value,
          a: { v: va !== undefined && vw !== undefined ? va - vw : undefined, i: ia },
          b: { v: vb !== undefined && vw !== undefined ? vw - vb : undefined, i: ib }, vw });
        break;
      }
      case 'NPN': case 'PNP': case 'NMOS': case 'PMOS': case 'NJF': case 'PJF': {
        const fet = p.type !== 'NPN' && p.type !== 'PNP';
        const names = fet ? ['d', 'g', 's'] : ['c', 'b', 'e'];
        const iv = pinI ? { [names[0]]: pinI[names[0]] || 0, [names[1]]: pinI[names[1]] || 0, [names[2]]: pinI[names[2]] || 0 } : undefined;
        const vv = o.pv ? { [names[0]]: pv(names[0]), [names[1]]: pv(names[1]), [names[2]]: pv(names[2]) } : undefined;
        const on = i !== undefined ? Math.min(1, Math.abs(i) / (o.iRef || 1e-3)) : 0;
        D.transistor(g, p.x * u, p.y * u, { type: p.type.toLowerCase(), rot: p.rot | 0, flip: !!p.flip, label, on, i: iv, v: vv });
        break;
      }
      case 'OPAMP': case 'COMP': {
        if (real) {
          g.save();
          g.translate(p.x * u, p.y * u);
          g.rotate(((p.rot | 0) * Math.PI) / 2);
          D.opamp(g, 0, 0, { w: 80, h: 80, flip: !!p.flip, supplies: false, label: p.id });
          g.restore();
        } else {
          g.save();
          poly(g, [P(0, -2), P(4, 0), P(0, 2)], true);
          g.fillStyle = t.panel;
          g.fill();
          g.strokeStyle = t.ink;
          g.lineWidth = 2.5;
          g.lineJoin = 'round';
          g.stroke();
          g.restore();
          const m = P(0.6, -1), q = P(0.6, 1), c = P(1.55, 0);
          D.label(g, '−', m[0], m[1], { align: 'center', size: 17, bold: true, color: t.neg });
          D.label(g, '+', q[0], q[1], { align: 'center', size: 16, bold: true, color: t.pos });
          D.label(g, label, c[0], c[1], { align: 'center', size: 11, color: t.muted });
        }
        if (o.values !== false) {
          const s = P(2.9, 1.75);
          const txt = p.vneg === -p.vpos ? '±' + AB.fmt(Math.abs(p.vpos), 'V') : AB.fmt(Math.min(p.vpos, p.vneg), '') + ' to ' + AB.fmt(Math.max(p.vpos, p.vneg), 'V');
          D.label(g, txt, s[0], s[1], { align: 'center', size: 11, color: t.muted, mono: true });
        }
        meterPins();
        break;
      }
      case 'SW2': {
        g.save();
        stroke();
        const up = !p.pos;
        line(g, P(0, 0), P(1, 0));
        line(g, P(3, -1), P(4, -1));
        line(g, P(3, 1), P(4, 1));
        const from = P(1, 0), to = P(3, up ? -1 : 1);
        const L = Math.hypot(to[0] - from[0], to[1] - from[1]);
        line(g, from, [from[0] + ((to[0] - from[0]) * (L - 4)) / L, from[1] + ((to[1] - from[1]) * (L - 4)) / L]);
        g.fillStyle = t.simBg;
        [P(1, 0), P(3, -1), P(3, 1)].forEach((c) => {
          g.beginPath();
          g.arc(c[0], c[1], 3.2, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        });
        g.restore();
        const c = P(1.6, p.labelFlip ? 1.5 : -1.5);
        D.label(g, label, c[0], c[1], { align: 'center', size: 13, bold: true });
        meterPins();
        break;
      }
      case 'XFMR': {
        g.save();
        stroke();
        poly(g, [P(0, 0), P(1.3, 0), P(1.3, 0.6)]);
        g.stroke();
        poly(g, [P(0, 4), P(1.3, 4), P(1.3, 3.4)]);
        g.stroke();
        poly(g, [P(4, 0), P(2.7, 0), P(2.7, 0.6)]);
        g.stroke();
        poly(g, [P(4, 4), P(2.7, 4), P(2.7, 3.4)]);
        g.stroke();
        // the windings: four half-turns each, bulging away from the core
        [[1.3, -1], [2.7, 1]].forEach(([x, dir]) => {
          g.beginPath();
          for (let k = 0; k < 4; k++) {
            const y0 = 0.6 + k * 0.7;
            for (let s = 0; s <= 8; s++) {
              const ph = (s / 8) * Math.PI;
              const q = P(x + dir * 0.42 * Math.sin(ph), y0 + 0.35 - 0.35 * Math.cos(ph));
              if (k === 0 && s === 0) g.moveTo(q[0], q[1]);
              else g.lineTo(q[0], q[1]);
            }
          }
          g.stroke();
        });
        g.lineWidth = 2;
        line(g, P(1.88, 0.6), P(1.88, 3.4));
        line(g, P(2.12, 0.6), P(2.12, 3.4));
        g.fillStyle = t.wire;
        [P(0.7, 0.55), P(3.3, 0.55)].forEach((c) => {
          g.beginPath();
          g.arc(c[0], c[1], 2.6, 0, Math.PI * 2);
          g.fill();
        });
        g.restore();
        const c = P(2, -0.7), d = P(2, 4.7);
        D.label(g, label, c[0], c[1], { align: 'center', size: 13, bold: true });
        if (value) D.label(g, value, d[0], d[1], { align: 'center', size: 12, color: t.muted, mono: true });
        meterPins();
        break;
      }
      case 'NE555': {
        g.save();
        poly(g, [P(0.8, 0.8), P(5.2, 0.8), P(5.2, 7.2), P(0.8, 7.2)], true);
        g.fillStyle = t.panel;
        g.fill();
        g.strokeStyle = t.ink;
        g.lineWidth = 2.5;
        g.lineJoin = 'round';
        g.stroke();
        stroke();
        [[2, 0, 2, 0.8], [4, 0, 4, 0.8], [0, 2, 0.8, 2], [0, 4, 0.8, 4], [0, 6, 0.8, 6], [6, 4, 5.2, 4], [2, 8, 2, 7.2], [4, 8, 4, 7.2]]
          .forEach(([x0, y0, x1, y1]) => line(g, P(x0, y0), P(x1, y1)));
        g.restore();
        const info = o.info || {};
        [['RST', 2, 1.35], ['VCC', 4, 1.35], ['DIS', 1.6, 2], ['THR', 1.6, 4], ['TRIG', 1.7, 6], ['OUT', 4.4, 4], ['GND', 2, 6.65], ['CTRL', 4, 6.65]].forEach(([s, x, y]) => {
          const c = P(x, y);
          D.label(g, s, c[0], c[1], { align: 'center', size: 9.5, color: s === 'OUT' && info.out === 'high' ? t.pos : t.muted, bold: s === 'OUT' && info.out === 'high' });
        });
        const c = P(3, 3.1), d = P(3, 4.9);
        D.label(g, '555', c[0], c[1], { align: 'center', size: 15, bold: true });
        D.label(g, label, d[0], d[1], { align: 'center', size: 11, color: t.muted });
        meterPins();
        break;
      }
      case 'RAIL': {
        const top = P(0, -0.8), l = P(-0.6, -0.8), r = P(0.6, -0.8), c = P(0, -1.4);
        g.save();
        stroke();
        line(g, a, top);
        g.strokeStyle = p.value < 0 ? t.neg : t.pos;
        g.lineWidth = 3.5;
        line(g, l, r);
        g.restore();
        const txt = (p.value > 0 ? '+' : '') + AB.fmt(p.value, 'V');
        D.label(g, txt, c[0], c[1], { align: 'center', size: 12, bold: true, mono: true, color: p.value < 0 ? t.neg : t.pos });
        D.meterPin(g, a[0], a[1], { i: lead('p'), v: pv('p') });
        break;
      }
      case 'GND':
        g.save();
        g.translate(a[0], a[1]);
        g.rotate(((p.rot | 0) * Math.PI) / 2);
        D.ground(g, 0, 8);
        g.restore();
        break;
      case 'PROBE': {
        const col = o.color || t.muted;
        const c = P(1.25, -1.15);
        g.save();
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.lineCap = 'round';
        line(g, a, c);
        g.fillStyle = col;
        g.beginPath();
        g.arc(a[0], a[1], 3.4, 0, Math.PI * 2);
        g.fill();
        g.font = '700 11px ' + t.font;
        const tw = Math.max(16, g.measureText(p.label).width + 10);
        D.roundRect(g, c[0] - tw / 2, c[1] - 9, tw, 18, 5);
        g.fill();
        g.fillStyle = t.simBg;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.label, c[0], c[1] + 0.5);
        g.restore();
        break;
      }
      case 'NOTE': {
        g.save();
        g.fillStyle = t.ink;
        g.globalAlpha = 0.82;
        g.font = '500 13px ' + t.font;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        String(p.text || '').split('\n').forEach((s, k) => g.fillText(s, p.x * u + 6, p.y * u + 14 + k * 18));
        g.restore();
        break;
      }
      default:
        break;
    }
  };

  /* ------------------------------------------------------------ palette pictures (32 × 20) */
  const svg = (inner) => '<svg viewBox="0 0 32 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
  const txt = (x, y, s, str) => '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-family="sans-serif" font-weight="700" fill="currentColor" stroke="none" text-anchor="middle">' + str + '</text>';
  const circ = '<circle cx="16" cy="10" r="7"/><path d="M2 10h7M23 10h7"/>';
  const dio = '<path d="M2 10h9M21 10h9M11 4v12l10-6z"/>';
  const bjt = '<circle cx="17" cy="10" r="8"/><path d="M3 10h10M13 4.5v11M13 8l7-4.5M13 12l7 4.5"/>';
  const fet = '<circle cx="17" cy="10" r="8"/><path d="M3 10h8M11 5v10M14 5v10M14 6.5h6v-4M14 13.5h6v4"/>';
  const amp = '<path d="M9 2v16l15-8zM2 6h7M2 14h7M24 10h6"/>';
  const ICONS = {
    VDC: svg('<path d="M2 10h11M19 10h11M13 3v14"/><path d="M19 6.5v7" stroke-width="3"/>'),
    VAC: svg(circ + '<path d="M11.5 10c1.5-4 3-4 4.5 0s3 4 4.5 0"/>'),
    VSIG: svg(circ + '<path d="M11.5 12.5v-5H16v5h4.5v-5"/>'),
    IDC: svg(circ + '<path d="M11.5 10h8M17 7.5l3 2.5-3 2.5"/>'),
    RAIL: svg('<path d="M16 18V8"/><path d="M9 8h14" stroke-width="2.6"/>' + txt(16, 5.5, 6, '+V')),
    GND: svg('<path d="M16 2v8M8 10h16M11 13.5h10M14 17h4"/>'),
    R: svg('<path d="M2 10h5l1.5-5 3 10 3-10 3 10 3-10 3 10 1.5-5h5"/>'),
    POT: svg('<path d="M2 13h5l1.5-4 3 8 3-8 3 8 3-8 3 8 1.5-4h5M16 2v6M13.5 5.5 16 8l2.5-2.5"/>'),
    C: svg('<path d="M2 10h11.5M18.5 10H30M13.5 3v14M18.5 3v14"/>'),
    L: svg('<path d="M2 12h4a3 3 0 0 1 6 0 3 3 0 0 1 6 0 3 3 0 0 1 6 0h6"/>'),
    SW: svg('<path d="M2 12h7M23 12h7M9 12l12-7"/><circle cx="9" cy="12" r="1.6"/><circle cx="23" cy="12" r="1.6"/>'),
    SW2: svg('<path d="M2 10h7M23 5h7M23 15h7M9 10l13-5"/><circle cx="9" cy="10" r="1.6"/><circle cx="23" cy="5" r="1.6"/><circle cx="23" cy="15" r="1.6"/>'),
    PB: svg('<path d="M2 14h7M23 14h7M9 9h14M16 9V4M12 4h8"/><circle cx="9" cy="14" r="1.6"/><circle cx="23" cy="14" r="1.6"/>'),
    LAMP: svg(circ + '<path d="M11.5 5.5l9 9M20.5 5.5l-9 9"/>'),
    XFMR: svg('<path d="M3 3h6a2 2 0 0 1 0 3.5 2 2 0 0 1 0 3.5 2 2 0 0 1 0 3.5 2 2 0 0 1 0 3.5H3M29 3h-6a2 2 0 0 0 0 3.5 2 2 0 0 0 0 3.5 2 2 0 0 0 0 3.5 2 2 0 0 0 0 3.5h6M15 3v14M17 3v14"/>'),
    D: svg(dio + '<path d="M21 4v12"/>'),
    ZENER: svg(dio + '<path d="M21 4v12M21 4l-2.5-1.5M21 16l2.5 1.5"/>'),
    SCHOTTKY: svg(dio + '<path d="M21 4v12M21 4h-2.5v2M21 16h2.5v-2"/>'),
    LED: svg('<path d="M2 12h9M21 12h9M11 6.5v11l10-5.5zM21 6.5v11M14 4l3-3M18.5 5l3-3"/>'),
    NPN: svg(bjt + '<path d="M20 16.5l-3.4-.4 1.7-2.6z" fill="currentColor"/>'),
    PNP: svg(bjt + '<path d="M13.6 12.4l3.4.3-1.6 2.7z" fill="currentColor"/>'),
    NMOS: svg(fet + '<path d="M14 10h4M14 10l2.5-1.8v3.6z" fill="currentColor"/>'),
    PMOS: svg(fet + '<path d="M14 10h4M18 10l-2.5-1.8v3.6z" fill="currentColor"/>'),
    NJF: svg('<circle cx="17" cy="10" r="8"/><path d="M3 12h10M13 5v10M13 7h7V2.5M13 13h7v4.5"/><path d="M12.5 12 9.5 10.2v3.6z" fill="currentColor"/>'),
    PJF: svg('<circle cx="17" cy="10" r="8"/><path d="M3 12h10M13 5v10M13 7h7V2.5M13 13h7v4.5"/><path d="M7 12l3-1.8v3.6z" fill="currentColor"/>'),
    OPAMP: svg(amp + '<path d="M11 6h2.6M11 14h2.6M12.3 12.7v2.6" stroke-width="1.2"/>'),
    COMP: svg(amp + '<path d="M12 12.5h2v-5h2" stroke-width="1.2"/>'),
    NE555: svg('<rect x="7" y="2" width="18" height="16" rx="1.5"/><path d="M2 6h5M2 14h5M25 10h5"/>' + txt(16, 12.6, 7, '555')),
    VM: svg(circ + txt(16, 13.2, 9, 'V')),
    AM: svg(circ + txt(16, 13.2, 9, 'A')),
    PROBE: svg('<path d="M4 17 14 8"/><circle cx="4" cy="17" r="1.8" fill="currentColor"/><rect x="13" y="2" width="15" height="9" rx="2.5"/><path d="M16 6.5c1.5-3 3-3 4.5 0s3 3 4.5 0" stroke-width="1.2"/>'),
    NOTE: svg(txt(8, 15, 14, 'T') + '<path d="M16 6h12M16 10h12M16 14h8"/>'),
  };
  AB.partIcon = (type) => ICONS[type] || svg('<rect x="6" y="4" width="20" height="12" rx="2"/>');
})();
