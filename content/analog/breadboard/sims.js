/* Breadboard lesson — two small sims: breadboard-clip (what happens inside a hole) and breadboard-limits
 * (stray capacitance against frequency, and contact resistance against current). */
(function () {
  'use strict';
  const EL = window.EL;
  const { fmt } = EL.util;

  /* ================================================================= breadboard-clip */
  const WIRES = {
    w28: { n: 'Solid wire, 28 AWG', d: 0.32 }, w24: { n: 'Solid wire, 24 AWG', d: 0.51 }, w22: { n: 'Solid wire, 22 AWG', d: 0.64 }, w20: { n: 'Solid wire, 20 AWG', d: 0.81 }, w18: { n: 'Solid wire, 18 AWG', d: 1.02 },
    s22: { n: 'Stranded wire, 22 AWG', d: 0.76, str: 1 }, qw: { n: 'Lead of a ¼ W resistor', d: 0.6, bare: 1 }, to: { n: 'Pin of a TO-220 regulator', d: 0.95, bare: 1 },
  };
  function judge(w, s) {
    const len = w.bare ? 9 : s;
    if (len < 4.5) return ['bad', 'No contact', 'The insulation stops on the plastic before the metal reaches the clip. It looks plugged in, but nothing is connected.', Infinity];
    if (w.str) return ['bad', 'Unreliable', 'The strands bend and spread as you push. Some may snap off inside and short the strip later. Tin the end with solder, or crimp on a pin.', 0.3];
    if (w.d < 0.4) return ['bad', 'Loose', 'Thinner than the clip’s own gap: it barely touches and falls out. The connection comes and goes when the table moves.', 2];
    if (w.d > 0.9) return ['bad', 'Too thick', 'It goes in only by force and bends the clip open for good. Later, normal leads in this strip will be loose. Solder thin wires to it, or use a terminal adapter.', 0.01];
    if (len > 9.5) return ['warn', 'Too much bare wire', 'The contact is good, but bare metal stands above the hole and can touch the lead next to it.', 0.02];
    if (len < 6) return ['warn', 'Shallow', 'It just reaches the clip. A small tug pulls it out. Strip 6 to 8 mm.', 0.05];
    return ['good', 'Good contact', 'The two leaves press on the wire from both sides, with a clean metal-to-metal contact of a few hundredths of an ohm.', w.d > 0.75 ? 0.012 : 0.02];
  }
  EL.sim('breadboard-clip', {
    title: 'Inside a breadboard hole',
    kind: 'interactive', category: 'analog', subcategory: 'practical',
    description: 'A cut through one hole of a breadboard. Push in wires of different thickness and stripped length and see which ones the spring clip really grips.',
    howto: '* Choose a **wire or lead** and how much of it is **stripped**.\n* Press **Push in** and watch the two leaves of the spring clip.\n* The panel tells you how good the contact is, and why.',
    defaults: { wire: 'w22', strip: 7 },
    create(root, params, ctx) {
      let key = WIRES[params.wire] ? params.wire : 'w22', s = params.strip || 7, depth = params.out ? -4 : 99, target = depth;
      const box = EL.util.h('div.bb-clip', { html: '<svg viewBox="0 0 460 300" role="img" aria-label="Cross-section of a breadboard hole"></svg><div class="bb-verdict"><b></b><p></p></div>' });
      root.appendChild(box);
      const svg = box.firstChild, ver = box.lastChild;
      const PX = 22, TOP = 92, CX = 170;
      const r1 = ctx.readout('Contact resistance'), r2 = ctx.readout('Wire diameter');
      const loop = ctx.loop((dt) => { if (depth !== target) { const d = target - depth; depth = Math.abs(d) < 0.05 ? target : depth + Math.sign(d) * Math.min(Math.abs(d), Math.max(dt, 0.016) * 22); if (depth === target) loop.pause(); } draw(); }, { autoplay: false });
      const full = () => { const w = WIRES[key], len = w.bare ? 9 : s; return Math.min(len, 8); };
      ctx.select({ label: 'Wire or lead', options: Object.entries(WIRES).map(([k, w]) => [k, w.n]), value: key, onChange: (k) => { key = k; sS.hidden = !!WIRES[k].bare; go(); } });
      const sS = ctx.slider({ label: 'Stripped length', min: 2, max: 13, step: 0.5, value: s, fmt: (x) => x + ' mm', onInput: (x) => { s = x; depth = target = Math.min(depth, full()); go(true); } });
      ctx.button('Push in', () => { depth = -4; go(); }, 'small primary', 'chevronDown');
      ctx.button('Pull out', () => { target = -4; loop.play(); }, 'small');
      function go(now) { target = full(); if (now) { depth = target; draw(); } else { if (depth === target) depth = -4; loop.play(); } say(); }
      function say() {
        const [k, t, p, R] = judge(WIRES[key], s);
        ver.className = 'bb-verdict ' + k; ver.firstChild.textContent = t; ver.lastChild.textContent = p;
        r1.set(R === Infinity ? 'open' : (R < 0.1 ? '≈ ' : 'varies, up to ') + fmt(R, 'Ω', { notation: 'engineering' })); r2.set(WIRES[key].d + ' mm');
      }
      function draw() {
        const w = WIRES[key], len = w.bare ? 9 : s, dw = Math.max(5, w.d * PX), O = '#20242c';
        const d = Math.min(depth, full());
        const tip = TOP + d * PX, inClip = d > 3.4;
        const gap = Math.max(4, inClip ? dw : 0), g = Math.max(5, gap) / 2;
        const leaf = (m) => `<path d="M${CX + m * 26} ${TOP + 46}C${CX + m * 26} ${TOP + 66} ${CX + m * (g + 1)} ${TOP + 74} ${CX + m * (g + 1)} ${TOP + 92}C${CX + m * (g + 1)} ${TOP + 112} ${CX + m * 24} ${TOP + 116} ${CX + m * 24} ${TOP + 150}V${TOP + 166}H${CX}" fill="none" stroke="${O}" stroke-width="10" stroke-linejoin="round"/><path d="M${CX + m * 26} ${TOP + 46}C${CX + m * 26} ${TOP + 66} ${CX + m * (g + 1)} ${TOP + 74} ${CX + m * (g + 1)} ${TOP + 92}C${CX + m * (g + 1)} ${TOP + 112} ${CX + m * 24} ${TOP + 116} ${CX + m * 24} ${TOP + 150}V${TOP + 166}H${CX}" fill="none" stroke="#d9a441" stroke-width="5.4" stroke-linejoin="round"/>`;
        const insTop = -10, insBot = tip - len * PX;
        const metal = w.str
          ? [-1.5, -0.5, 0.5, 1.5].map((k) => `<path d="M${CX + k * dw / 4} ${insBot - 4}V${tip - 26}Q${CX + k * dw / 4} ${tip - 8} ${CX + k * (inClip ? 9 : 4.6)} ${tip}" stroke="${O}" stroke-width="${dw / 4 + 2.4}" fill="none" stroke-linecap="round"/><path d="M${CX + k * dw / 4} ${insBot - 4}V${tip - 26}Q${CX + k * dw / 4} ${tip - 8} ${CX + k * (inClip ? 9 : 4.6)} ${tip}" stroke="#d98648" stroke-width="${dw / 4}" fill="none" stroke-linecap="round"/>`).join('')
          : `<rect x="${CX - dw / 2}" y="${w.bare ? -10 : insBot - 4}" width="${dw}" height="${tip - (w.bare ? -10 : insBot - 4)}" rx="${Math.min(4, dw / 2)}" fill="${w.bare ? '#cfd5de' : '#d98648'}" stroke="${O}" stroke-width="2"/>`;
        const ins = w.bare || insBot < insTop ? '' : `<rect x="${CX - 17}" y="${insTop}" width="34" height="${Math.max(0, insBot - insTop)}" rx="4" fill="#e0463a" stroke="${O}" stroke-width="2.4"/>`;
        const mm = (y1, y2, t, x = 330, ty = 0) => `<path d="M${x} ${y1}h16M${x} ${y2}h16M${x + 8} ${y1}V${y2}" stroke="var(--c-muted)" stroke-width="1.6" fill="none"/><text x="${x + 22}" y="${ty || (y1 + y2) / 2 + 5}" font-size="14" fill="var(--c-ink)">${t}</text>`;
        svg.innerHTML =
          `<path d="M40 ${TOP}H${CX - 17}L${CX - 11} ${TOP + 12}V${TOP + 26}H${CX - 36}V${TOP + 176}H${CX + 36}V${TOP + 26}H${CX + 11}V${TOP + 12}L${CX + 17} ${TOP}H300V${TOP + 190}H40Z" fill="#f1efe8" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` +
          `<rect x="40" y="${TOP + 190}" width="260" height="10" fill="#e9c46a" stroke="${O}" stroke-width="2"/>` + leaf(-1) + leaf(1) + metal + ins + (inClip && !w.str && w.d >= 0.4 ? `<path d="M${CX - g - 16} ${TOP + 92}h9m-5 -5l5 5l-5 5M${CX + g + 16} ${TOP + 92}h-9m5 -5l-5 5l5 5" stroke="#15803d" stroke-width="3" fill="none"/>` : '') +
          `<g font-family="Inter,Arial,sans-serif" font-weight="600">${mm(TOP, TOP + 190, '≈ 8.5 mm', 312, TOP + 22)}${mm(TOP + 74, TOP + 112, 'clip grips here', 336)}<text x="56" y="${TOP + 176}" font-size="13" fill="#5a5c63">plastic</text><text x="308" y="${TOP + 200}" font-size="13" fill="var(--c-ink)">sticky foam tape</text></g>`;
      }
      say(); depth = target = full(); draw();
      return { state: () => ({ wire: key, strip: s, verdict: judge(WIRES[key], s)[0] }), set(p) { if (p.wire) key = p.wire; if (p.strip) s = p.strip; go(true); } };
    },
  });

  /* ================================================================= breadboard-limits */
  EL.sim('breadboard-limits', {
    title: 'How far can you push a breadboard?',
    kind: 'interactive', category: 'analog', subcategory: 'practical',
    description: 'Neighboring strips form a small capacitor, and every clip has a little resistance. See when each of them starts to spoil a circuit.',
    howto: '* **Signals:** choose the resistance that drives a strip and the frequency. The stray capacitance to the next strips forms a low-pass filter with it.\n* **Current:** choose the load current and how many contacts it passes through. Each one drops a little voltage and gets warm.',
    defaults: { view: 'signal' },
    create(root, params, ctx) {
      let view = params.view === 'current' ? 'current' : 'signal', R = params.R || 1e5, f = params.f || 1e5, C = 6e-12, I = params.I || 0.1, n = params.n || 4, r = 0.03;
      const c = ctx.canvas({ aspect: 2.4, minHeight: 230, maxHeight: 320 }), g = c.g;
      ctx.segmented({ label: 'Show', options: [['signal', 'Signals'], ['current', 'Current']], value: view, onChange: (x) => { view = x; sync(); } });
      const gs = ctx.group(), gc = ctx.group();
      ctx.slider({ group: gs, label: 'Resistance driving the strip', min: 2, max: 6.5, step: 0.05, value: Math.log10(R), fmt: (x) => fmt(Number((10 ** x).toPrecision(2)), 'Ω', { notation: 'engineering' }), onInput: (x) => { R = Number((10 ** x).toPrecision(2)); sync(); } });
      ctx.slider({ group: gs, label: 'Signal frequency', min: 3, max: 8, step: 0.05, value: Math.log10(f), fmt: (x) => fmt(Number((10 ** x).toPrecision(2)), 'Hz', { notation: 'engineering' }), onInput: (x) => { f = Number((10 ** x).toPrecision(2)); sync(); } });
      ctx.slider({ group: gc, label: 'Load current', min: 0.01, max: 3, step: 0.01, value: I, fmt: (x) => fmt(x, 'A', { notation: 'engineering' }), onInput: (x) => { I = x; sync(); } });
      ctx.slider({ group: gc, label: 'Contacts in the path', min: 2, max: 12, step: 1, value: n, fmt: (x) => String(x), onInput: (x) => { n = x; sync(); } });
      const a = ctx.readout('a'), b = ctx.readout('b'), d = ctx.readout('Verdict');
      const E = { notation: 'engineering' };
      const loop = ctx.loop(draw, { autoplay: false });
      function sync() {
        gs.style.display = view === 'signal' ? '' : 'none'; gc.style.display = view === 'current' ? '' : 'none';
        if (view === 'signal') {
          const fc = 1 / (2 * Math.PI * R * C), G = 1 / Math.sqrt(1 + (f / fc) ** 2);
          a.label('Cutoff frequency'); a.set(fmt(fc, 'Hz', E)); b.label('Signal left'); b.set(Math.round(G * 100) + ' %');
          d.set(G > 0.97 ? 'fine' : G > 0.7 ? 'getting weaker' : 'spoiled');
          ctx.note('The strip has about **6 pF** to its two neighbors and your fingers add more. With ' + fmt(R, 'Ω', E) + ' driving it, everything above ' + fmt(fc, 'Hz', E) + ' fades.');
        } else {
          const V = I * n * r, P = I * I * r;
          a.label('Voltage lost'); a.set(fmt(V, 'V', E)); b.label('Heat in each contact'); b.set(fmt(P, 'W', E));
          d.set(I <= 0.5 ? 'fine' : I <= 1 ? 'at the limit' : 'too much');
          ctx.note(I <= 0.5 ? 'About **30 mΩ** per good contact. At this current the loss hardly matters.' : I <= 1 ? 'Most breadboards are rated for **1 A at best**. Worn clips have ten times the resistance, so they heat up ten times as much.' : '**Don’t do this on a breadboard.** Clips discolor, lose their spring and can melt the plastic. Run heavy loads through a terminal block or solder them.');
        }
        ctx.emit({ view, R, f, I, n }); loop.redraw();
      }
      function draw() {
        const T = ctx.theme(), W = c.W, H = c.H; c.clear();
        if (view === 'signal') {
          const fc = 1 / (2 * Math.PI * R * C), k = 1 / Math.sqrt(1 + (f / fc) ** 2), ph = Math.atan(f / fc), P = [], Q = [];
          const m = EL.draw.axes(g, { x: 46, y: 26, w: W - 62, h: H - 66 }, { x: [0, 2], y: [-1, 1], ticksX: 4, ticksY: 2, xLabel: 'time (periods)', yLabel: '' });
          for (let i = 0; i <= 200; i++) { const t = i / 100; P.push([t, Math.sin(2 * Math.PI * t)]); Q.push([t, k * Math.sin(2 * Math.PI * t - ph)]); }
          EL.draw.plot(g, m, P, { color: T.muted, width: 2, dash: [6, 5] }); EL.draw.plot(g, m, Q, { color: T.accent, width: 3.4 });
          EL.draw.label(g, 'dashed: sent', 52, 14, { size: 13, color: T.muted }); EL.draw.label(g, 'solid: on the strip', 150, 14, { size: 13, color: T.accent, bold: true });
        } else {
          const y = H * 0.42, x0 = 34, x1 = W - 34, st = (x1 - x0) / (n + 1), hot = Math.min(1, (I * I * r) / 0.15);
          EL.draw.label(g, 'supply', x0, y - 40, { size: 13, color: T.muted }); EL.draw.label(g, 'load', x1, y - 40, { size: 13, color: T.muted, align: 'right' });
          g.strokeStyle = T.wire; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
          for (let i = 1; i <= n; i++) { const x = x0 + i * st, s = Math.min(26, st * 0.6); g.fillStyle = `rgb(${Math.round(200 + 40 * hot)},${Math.round(160 - 90 * hot)},${Math.round(70 - 20 * hot)})`; EL.draw.roundRect(g, x - s / 2, y - 18, s, 36, 5); g.fill(); g.strokeStyle = T.ink; g.lineWidth = 1.6; g.stroke(); }
          const V = I * n * r, w = x1 - x0, k = Math.min(1, V / 1);
          EL.draw.label(g, 'Lost of a 5 V supply: ' + fmt(V, 'V', E), x0, y + 52, { size: 14, bold: true, color: T.ink });
          g.fillStyle = T.line; EL.draw.roundRect(g, x0, y + 66, w, 16, 8); g.fill();
          g.fillStyle = I <= 0.5 ? T.good : I <= 1 ? T.warn : T.bad; EL.draw.roundRect(g, x0, y + 66, Math.max(8, w * k), 16, 8); g.fill();
          EL.draw.label(g, '0 V', x0, y + 98, { size: 12, color: T.muted }); EL.draw.label(g, '1 V', x1, y + 98, { size: 12, color: T.muted, align: 'right' });
        }
      }
      sync();
      return { state: () => ({ view, R, f, I, n }), set(p) { if (p.view) view = p.view; if (p.R) R = p.R; if (p.f) f = p.f; if (p.I) I = p.I; if (p.n) n = p.n; sync(); } };
    },
  });
})();
