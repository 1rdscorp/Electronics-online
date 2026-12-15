/* Extra Materials — tool: the Ohm's law wheel.
 *
 * The twelve formulas that link voltage (E), current (I), resistance (R) and power (P), drawn as a
 * wheel in SVG. Type any two values and the other two are worked out (the slices used are outlined);
 * click a slice for its formula, a plain explanation and a worked example you can edit; click a
 * quantity name for the three formulas that solve for it. Styles: css/extra.css (.ow-…).
 */
(function () {
  'use strict';
  const EL = window.EL;
  let count = 0;

  /* ---------- data ---------- */
  const Q = {
    E: { name: 'Voltage', unit: 'V', units: 'volts', hub: 'VOLTS', tok: 'vol', a0: 0,
      about: 'Voltage is the electrical pressure that pushes charge through a circuit, measured in volts (V). This wheel writes it as E, for electromotive force. Many books, and the rest of this course, use V for the same thing.' },
    R: { name: 'Resistance', unit: 'Ω', units: 'ohms', hub: 'OHMS', tok: 'res', a0: 90,
      about: 'Resistance is how strongly a part opposes the flow of current, measured in ohms (Ω). For the same voltage, more resistance means less current.' },
    P: { name: 'Power', unit: 'W', units: 'watts', hub: 'WATTS', tok: 'pow', a0: 180,
      about: 'Power is the rate at which a circuit uses energy, measured in watts (W). In a resistor all of it comes out as heat.' },
    I: { name: 'Current', unit: 'A', units: 'amps', hub: 'AMPS', tok: 'cur', a0: 270,
      about: 'Current is the flow of charge through a circuit, measured in amps (A). The letter I stands for intensity of current.' },
  };
  const ORDER = ['E', 'R', 'P', 'I'];
  const SYMS = ['I', 'E', 'P', 'R'];

  /* ---------- formula layout (monospace metrics, drawn as SVG) ---------- */
  const n = (v) => +v.toFixed(2);
  const S = (ch, sup) => (fs) => {
    const cw = 0.6 * fs, w = cw + (sup ? 0.4 * fs : 0);
    return { w, top: sup ? -0.52 * fs : -0.35 * fs, bottom: 0.35 * fs,
      draw: (x, y) => `<text class="ow-fx-l" x="${n(x + cw / 2)}" y="${n(y + 0.35 * fs)}" font-size="${n(fs)}">${ch}</text>` +
        (sup ? `<text class="ow-fx-l" x="${n(x + cw + 0.19 * fs)}" y="${n(y - 0.1 * fs)}" font-size="${n(fs * 0.6)}">${sup}</text>` : '') };
  };
  const O = (ch) => (fs) => {
    const w = (ch === '=' ? 0.92 : 0.84) * fs;
    return { w, top: -0.35 * fs, bottom: 0.35 * fs,
      draw: (x, y) => `<text class="ow-fx-o" x="${n(x + w / 2)}" y="${n(y + 0.35 * fs)}" font-size="${n(fs)}">${ch}</text>` };
  };
  const row = (...ks) => (fs) => {
    const ms = ks.map((k) => k(fs));
    return { w: ms.reduce((s, m) => s + m.w, 0),
      top: Math.min(...ms.map((m) => m.top)), bottom: Math.max(...ms.map((m) => m.bottom)),
      draw: (x, y) => { let o = ''; for (const m of ms) { o += m.draw(x, y); x += m.w; } return o; } };
  };
  const frac = (a, b) => (fs) => {
    const A = a(fs), B = b(fs), g = 0.2 * fs, w = Math.max(A.w, B.w) + 0.28 * fs;
    const ya = -g - A.bottom, yb = g - B.top;
    return { w, top: ya + A.top, bottom: yb + B.bottom,
      draw: (x, y) => A.draw(x + (w - A.w) / 2, y + ya) + B.draw(x + (w - B.w) / 2, y + yb) +
        `<line class="ow-fx-s" x1="${n(x + 0.03 * fs)}" x2="${n(x + w - 0.03 * fs)}" y1="${n(y)}" y2="${n(y)}" stroke-width="${n(0.09 * fs)}"/>` };
  };
  const sqrt = (k) => (fs) => {
    const M = k(fs), rw = 0.62 * fs, top = M.top - 0.17 * fs, bottom = M.bottom + 0.03 * fs, w = rw + M.w + 0.1 * fs;
    return { w, top: top - 0.05 * fs, bottom,
      draw: (x, y) => {
        const yt = y + top, yb = y + bottom, hh = yb - yt;
        const d = `M${n(x + 0.04 * fs)} ${n(yb - 0.42 * hh)}L${n(x + 0.17 * fs)} ${n(yb - 0.5 * hh)}L${n(x + 0.34 * fs)} ${n(yb - 0.03 * fs)}L${n(x + 0.56 * fs)} ${n(yt)}L${n(x + w)} ${n(yt)}`;
        return `<path class="ow-fx-s" d="${d}" fill="none" stroke-linejoin="round" stroke-width="${n(0.09 * fs)}"/>` + M.draw(x + rw, y);
      } };
  };
  function fx(tree, fs) {
    const m = tree(fs);
    return { w: m.w, h: m.bottom - m.top, at: (cx, cy) => m.draw(cx - m.w / 2, cy - (m.top + m.bottom) / 2) };
  }
  function fxSvg(tree, fs, label) {
    const f = fx(tree, fs), p = 0.18 * fs, W = n(f.w + 2 * p), H = n(f.h + 2 * p);
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg viewBox="${-W / 2} ${-H / 2} ${W} ${H}" width="${W}" height="${H}" ${a11y}>${f.at(0, 0)}</svg>`;
  }

  /* ---------- number formatting ---------- */
  const N = (x) => {
    if (!isFinite(x)) return '?';
    const r = Number(x.toPrecision(5));
    return r.toLocaleString('en-US', { maximumSignificantDigits: 5, useGrouping: Math.abs(r) >= 10000 });
  };
  function prefixed(x, unit) {
    const a = Math.abs(x);
    if (!isFinite(x) || a === 0) return '';
    for (const [m, p] of [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']])
      if (a >= m) return p ? `${N(x / m)} ${p}${unit}` : '';
    return '';
  }
  const fieldNum = (x) => String(Number(x.toPrecision(5)));

  /* ---------- the twelve formulas, clockwise from the top ---------- */
  const F = [
    { q: 'E', tree: row(S('E'), O('='), sqrt(row(S('P'), O('×'), S('R')))), needs: ['P', 'R'], def: [50, 8],
      say: 'Voltage equals the square root of power times resistance',
      calc: (a, b) => Math.sqrt(a * b), work: (a, b) => `E = √(${N(a)} × ${N(b)}) = √${N(a * b)}`,
      ask: (a, b) => `A speaker rated ${b} Ω is driven with ${a} W. What voltage is across its terminals?`,
      why: 'Power and resistance together pin down the voltage. Start from P = E² ÷ R, multiply both sides by R, then take the square root.' },
    { q: 'E', tree: row(S('E'), O('='), frac(S('P'), S('I'))), needs: ['P', 'I'], def: [60, 5],
      say: 'Voltage equals power divided by current',
      calc: (a, b) => a / b, work: (a, b) => `E = ${N(a)} ÷ ${N(b)}`,
      ask: (a, b) => `A lamp uses ${a} W and draws ${b} A. What voltage is it running on?`,
      why: 'Power is voltage times current, so dividing the power by the current leaves the voltage.' },
    { q: 'E', tree: row(S('E'), O('='), S('I'), O('×'), S('R')), needs: ['I', 'R'], def: [0.02, 220],
      say: 'Voltage equals current times resistance',
      calc: (a, b) => a * b, work: (a, b) => `E = ${N(a)} × ${N(b)}`,
      ask: (a, b) => `A resistor of ${b} Ω carries ${a} A. What is the voltage drop across it?`,
      why: 'This is Ohm’s law in its basic form. The voltage across a part equals the current through it times its resistance, which makes it the usual way to find the drop across a resistor.' },

    { q: 'R', tree: row(S('R'), O('='), frac(S('E'), S('I'))), needs: ['E', 'I'], def: [3, 0.02],
      say: 'Resistance equals voltage divided by current',
      calc: (a, b) => a / b, work: (a, b) => `R = ${N(a)} ÷ ${N(b)}`,
      ask: (a, b) => `A series resistor has to drop ${a} V while ${b} A flows through it. What resistance do you need?`,
      why: 'Resistance is the voltage across a part divided by the current through it. This is the formula for sizing a series resistor, such as the one that limits current to an LED.' },
    { q: 'R', tree: row(S('R'), O('='), frac(S('E', '2'), S('P'))), needs: ['E', 'P'], def: [120, 1200],
      say: 'Resistance equals voltage squared divided by power',
      calc: (a, b) => (a * a) / b, work: (a, b) => `R = ${N(a)}² ÷ ${N(b)} = ${N(a * a)} ÷ ${N(b)}`,
      ask: (a, b) => `A heater is rated ${b} W at ${a} V. What is the resistance of its element when hot?`,
      why: 'Finds the working resistance of a heater, lamp or other load from its nameplate ratings. It is P = E² ÷ R with R and P swapped.' },
    { q: 'R', tree: row(S('R'), O('='), frac(S('P'), S('I', '2'))), needs: ['P', 'I'], def: [100, 5],
      say: 'Resistance equals power divided by current squared',
      calc: (a, b) => a / (b * b), work: (a, b) => `R = ${N(a)} ÷ ${N(b)}² = ${N(a)} ÷ ${N(b * b)}`,
      ask: (a, b) => `A load dissipates ${a} W while drawing ${b} A. What is its resistance?`,
      why: 'Rearranged from P = I² × R. Because the current is squared, a small error in the current reading changes the answer a lot.' },

    { q: 'P', tree: row(S('P'), O('='), frac(S('E', '2'), S('R'))), needs: ['E', 'R'], def: [12, 6],
      say: 'Power equals voltage squared divided by resistance',
      calc: (a, b) => (a * a) / b, work: (a, b) => `P = ${N(a)}² ÷ ${N(b)} = ${N(a * a)} ÷ ${N(b)}`,
      ask: (a, b) => `A resistor of ${b} Ω has ${a} V across it. How much power does it dissipate?`,
      why: 'Shows how much heat a resistance gives off at a given voltage. Doubling the voltage makes four times the power, which is why a resistor’s wattage rating matters.' },
    { q: 'P', tree: row(S('P'), O('='), S('I', '2'), O('×'), S('R')), needs: ['I', 'R'], def: [2, 0.5],
      say: 'Power equals current squared times resistance',
      calc: (a, b) => a * a * b, work: (a, b) => `P = ${N(a)}² × ${N(b)} = ${N(a * a)} × ${N(b)}`,
      ask: (a, b) => `A cable with ${b} Ω of resistance carries ${a} A. How much power is lost as heat in the cable?`,
      why: 'This is the heat lost in anything that carries current: wires, traces, connectors and fuses. Doubling the current makes four times the heat.' },
    { q: 'P', tree: row(S('P'), O('='), S('E'), O('×'), S('I')), needs: ['E', 'I'], def: [19, 3.42],
      say: 'Power equals voltage times current',
      calc: (a, b) => a * b, work: (a, b) => `P = ${N(a)} × ${N(b)}`,
      ask: (a, b) => `A laptop charger delivers ${a} V at ${b} A. How much power is that?`,
      why: 'The basic power formula. Volts times amps gives watts, so you can read the power of a supply or a load straight from its voltage and current.' },

    { q: 'I', tree: row(S('I'), O('='), frac(S('E'), S('R'))), needs: ['E', 'R'], def: [12, 4],
      say: 'Current equals voltage divided by resistance',
      calc: (a, b) => a / b, work: (a, b) => `I = ${N(a)} ÷ ${N(b)}`,
      ask: (a, b) => `A supply of ${a} V is connected across a load of ${b} Ω. How much current flows?`,
      why: 'Ohm’s law as it is most often stated. More voltage pushes more current through, and more resistance holds it back.' },
    { q: 'I', tree: row(S('I'), O('='), frac(S('P'), S('E'))), needs: ['P', 'E'], def: [1500, 120],
      say: 'Current equals power divided by voltage',
      calc: (a, b) => a / b, work: (a, b) => `I = ${N(a)} ÷ ${N(b)}`,
      ask: (a, b) => `A heater rated ${a} W is plugged into an outlet at ${b} V. How much current does it draw?`,
      why: 'Tells you how much current a device pulls from its supply, which is what you need to choose a fuse, breaker or wire size.' },
    { q: 'I', tree: row(S('I'), O('='), sqrt(frac(S('P'), S('R')))), needs: ['P', 'R'], def: [0.25, 100],
      say: 'Current equals the square root of power divided by resistance',
      calc: (a, b) => Math.sqrt(a / b), work: (a, b) => `I = √(${N(a)} ÷ ${N(b)}) = √${N(a / b)}`,
      ask: (a, b) => `A resistor of ${b} Ω is rated for ${a} W. What is the most current it can carry?`,
      why: 'Rearranged from P = I² × R. A common use is finding the most current a resistor can carry without exceeding its wattage rating.' },
  ];

  /* ---------- wheel geometry ---------- */
  const R0 = 84, R1 = 262, R2 = 300;
  const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
  function sector(r0, r1, a0, a1) {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    if (!r0) return `M0 0L${n(x0)} ${n(y0)}A${r1} ${r1} 0 0 1 ${n(x1)} ${n(y1)}Z`;
    return `M${n(x0)} ${n(y0)}A${r1} ${r1} 0 0 1 ${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}A${r0} ${r0} 0 0 0 ${n(x3)} ${n(y3)}Z`;
  }
  const sliceStart = (i) => Q[F[i].q].a0 + 30 * (i % 3);
  const lower = (s) => Q[s].name.toLowerCase();

  EL.sim('ohms-law-wheel', {
    title: 'Ohm’s law wheel',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'The twelve formulas that link voltage, current, resistance and power on one wheel. Type any two values to get the other two, or click a slice for its formula, a plain explanation and a worked example you can change.',
    howto:
      '**Any two values:** type two of voltage, current, resistance and power in the calculator. The other two are worked out, and the two slices that did it are outlined on the wheel. ' +
      'If you type a third value, the oldest of the three is dropped.\n\n' +
      '**One formula:** click a slice to see its formula, when to use it and a worked example. Change either number in the example to run your own values; press **Explain** beside a calculator result to open its formula with your numbers.\n\n' +
      '**One quantity:** click VOLTAGE, CURRENT, RESISTANCE or POWER on the rim (or a letter in the centre) for the three formulas that solve for it.\n\n' +
      'Click an empty part of the wheel, press **Esc** or press **Back to calculator** to return. Every slice and rim label also works from the keyboard with Tab and Enter.',
    defaults: {},
    create(root) {
      const id = 'ow' + ++count + '-';
      const host = document.createElement('div');
      host.className = 'ow-host';
      host.innerHTML =
        '<div class="ow">' +
        '<div class="ow-dial"><svg class="ow-wheel" viewBox="-316 -316 632 632" role="group" aria-label="Ohm’s law wheel with twelve formulas"></svg></div>' +
        '<section class="ow-panel" tabindex="-1" aria-live="polite" aria-label="Formula details"></section>' +
        '</div>';
      root.appendChild(host);
      const wheel = host.querySelector('.ow-wheel');
      const panel = host.querySelector('.ow-panel');
      const $ = (sel) => host.querySelector(sel);

      /* ---------- the wheel ---------- */
      function buildWheel() {
        let defs = '', body = '';
        for (const q of ORDER) {
          const d = Q[q], a0 = d.a0, a1 = a0 + 90, upper = q === 'E' || q === 'I';
          const rb = upper ? 274.5 : 288;
          const [sx, sy] = pt(rb, upper ? a0 : a1), [ex, ey] = pt(rb, upper ? a1 : a0);
          defs += `<path id="${id}arc-${q}" d="M${n(sx)} ${n(sy)}A${rb} ${rb} 0 0 ${upper ? 1 : 0} ${n(ex)} ${n(ey)}"/>`;
          const [hx, hy] = pt(46, a0 + 45);
          body += `<g class="ow-quad" data-q="${q}" style="--c:var(--ow-${d.tok});--cs:var(--ow-${d.tok}-soft)">` +
            `<g class="ow-bez" data-pick="${q}" tabindex="0" role="button" aria-pressed="false" aria-label="${d.name}. Select to list the three formulas that solve for ${d.name.toLowerCase()}.">` +
            `<path class="ow-sl" d="${sector(R1, R2, a0, a1)}"/><text class="ow-bez-t"><textPath href="#${id}arc-${q}" startOffset="50%">${d.name.toUpperCase()}</textPath></text></g>` +
            `<g class="ow-hub" data-pick="${q}" aria-hidden="true"><path class="ow-sl" d="${sector(0, R0, a0, a1)}"/>` +
            `<text class="ow-hub-u" x="${n(hx)}" y="${n(hy - 13)}">${d.hub}</text><text class="ow-hub-l" x="${n(hx)}" y="${n(hy + 21)}">${q}</text></g>`;
          F.forEach((f, i) => {
            if (f.q !== q) return;
            const s0 = sliceStart(i), mid = s0 + 15;
            const rl = 181 + 24 * Math.cos((mid * Math.PI) / 180) ** 2;
            const [lx, ly] = pt(rl, mid), [dx, dy] = pt(6, mid);
            body += `<g class="ow-seg" data-f="${i}" tabindex="0" role="button" aria-pressed="false" aria-label="${f.say}" style="--dx:${n(dx)}px;--dy:${n(dy)}px">` +
              `<path class="ow-sl" d="${sector(R0, R1, s0, s0 + 30)}"/>${fx(f.tree, 19).at(lx, ly)}</g>`;
          });
          body += '</g>';
        }
        wheel.innerHTML = `<defs>${defs}</defs>${body}<path class="ow-sel ow-use0" d=""/><path class="ow-sel ow-use1" d=""/><path class="ow-sel ow-pick" d=""/>`;
      }

      /* ---------- state ---------- */
      let state = { q: null, f: null };
      const vals = {}; // worked-example values per formula
      const calc = { v: { I: '', E: '', P: '', R: '' }, known: [] }; // the two most recently typed values are the knowns

      function outline(d, from, to) {
        const sel = $('.ow-pick');
        if (!d) { sel.classList.remove('on'); return; }
        sel.style.transition = 'none';
        sel.setAttribute('d', d);
        sel.style.transform = from;
        sel.getBoundingClientRect();
        sel.style.transition = '';
        sel.style.transform = to;
        sel.classList.add('on');
      }
      function markUsed(list) {
        [0, 1].forEach((k) => {
          const el = $('.ow-use' + k), i = list[k];
          if (i == null) { el.classList.remove('on'); return; }
          const s0 = sliceStart(i);
          el.setAttribute('d', sector(R0, R1, s0, s0 + 30));
          el.classList.add('on');
        });
      }
      function apply(reveal) {
        const { q, f } = state, mode = f != null ? 'f' : q ? 'q' : '';
        wheel.querySelectorAll('.ow-quad').forEach((g) => {
          const on = mode === 'q' && g.dataset.q === q;
          g.classList.toggle('lift', on);
          g.querySelector('.ow-bez').setAttribute('aria-pressed', String(on));
        });
        wheel.querySelectorAll('.ow-seg').forEach((s) => {
          const on = mode === 'f' && +s.dataset.f === f;
          s.classList.toggle('pop', on);
          s.setAttribute('aria-pressed', String(on));
        });
        if (mode === 'f') {
          const s0 = sliceStart(f), [dx, dy] = pt(6, s0 + 15);
          outline(sector(R0, R1, s0, s0 + 30), 'translate(0px,0px)', `translate(${n(dx)}px,${n(dy)}px)`);
        } else if (mode === 'q') {
          outline(sector(0, R2, Q[q].a0, Q[q].a0 + 90), 'scale(1)', 'scale(1.035)');
        } else outline('');
        if (mode) markUsed([]);
        renderPanel();
        if (reveal) requestAnimationFrame(showPanel);
      }
      function pickFormula(i, reveal) {
        state = state.f === i ? { q: null, f: null } : { q: F[i].q, f: i };
        apply(reveal);
      }
      function pickQuantity(q, reveal) {
        state = state.f == null && state.q === q ? { q: null, f: null } : { q, f: null };
        apply(reveal);
      }
      function showPanel() {
        const el = panel.querySelector('.ow-main, .ow-choices') || panel;
        const vh = window.innerHeight || document.documentElement.clientHeight;
        if (el.getBoundingClientRect().bottom > vh) {
          const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || EL.settings.get('motion') === 'reduced';
          el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
        }
      }

      /* ---------- panel ---------- */
      const CLEAR = '<button type="button" class="ow-ghost" data-act="clear">Back to calculator</button>';
      const heading = (txt, dot) => `<div class="ow-eyebrow" role="heading" aria-level="3">${dot ? '<span class="ow-dot"></span>' : ''}${txt}</div>`;
      function renderPanel() {
        const { q, f } = state;
        panel.style.setProperty('--c', q ? `var(--ow-${Q[q].tok})` : 'var(--muted)');
        if (f != null) panelFormula(f);
        else if (q) panelQuantity(q);
        else panelCalc();
      }
      function solve() {
        if (calc.known.length < 2) return { msg: calc.known.length
          ? 'Enter one more value.'
          : 'Enter any two values. The other two are worked out for you, and the slices used are outlined on the wheel.' };
        const [k1, k2] = calc.known, x = { [k1]: parseFloat(calc.v[k1]), [k2]: parseFloat(calc.v[k2]) };
        if (!(x[k1] >= 0) || !(x[k2] >= 0)) return { msg: 'Use numbers of zero or more.' };
        const out = [];
        for (const s of SYMS) {
          if (s === k1 || s === k2) continue;
          const i = F.findIndex((f) => f.q === s && f.needs.includes(k1) && f.needs.includes(k2));
          const [a, b] = F[i].needs.map((sym) => x[sym]), res = F[i].calc(a, b);
          if (!isFinite(res)) return { msg: `${Q[s].name} can’t be worked out while one of these values is zero. Change it to get an answer.` };
          out.push({ s, i, a, b, res });
        }
        return { out };
      }
      function panelCalc() {
        const field = (s) =>
          `<div class="ow-field" style="--c:var(--ow-${Q[s].tok})"><label for="${id}calc-${s}"><span class="ow-chip">${s}</span>${Q[s].name}<em class="ow-tag"></em></label>` +
          `<div class="ow-box"><input id="${id}calc-${s}" data-calc="${s}" type="number" min="0" step="any" inputmode="decimal" placeholder="?" value="${calc.known.includes(s) ? calc.v[s] : ''}"><span>${Q[s].unit}</span></div></div>`;
        panel.innerHTML =
          `<div class="ow-head">${heading('Calculator · enter any two')}<button type="button" class="ow-ghost" data-act="calc-clear">Clear</button></div>` +
          `<div class="ow-fields">${SYMS.map(field).join('')}</div>` +
          '<div class="ow-results"></div>';
        updateCalc();
      }
      function updateCalc() {
        const sol = solve(), by = {};
        (sol.out || []).forEach((o) => { by[o.s] = o; });
        for (const s of SYMS) {
          const el = $(`[data-calc="${s}"]`);
          if (!el) return;
          const box = el.closest('.ow-field'), c = by[s];
          box.classList.toggle('calc', !!c);
          box.querySelector('.ow-tag').textContent = c ? 'worked out' : '';
          if (!calc.known.includes(s)) { const v = c ? fieldNum(c.res) : ''; if (el.value !== v) el.value = v; }
        }
        $('.ow-results').innerHTML = sol.out ? sol.out.map((o) => {
          const f = F[o.i], d = Q[o.s], alt = prefixed(o.res, d.unit);
          return `<button type="button" class="ow-res" data-f="${o.i}" style="--c:var(--ow-${d.tok})" aria-label="${d.name}: ${N(o.res)} ${d.units}. Open the explanation of this formula.">` +
            `<span class="ow-res-fx">${fxSvg(f.tree, 17)}</span>` +
            `<span class="ow-res-main"><span class="ow-res-work">${f.work(o.a, o.b)} =</span><span class="ow-res-val">${N(o.res)} ${d.unit}${alt ? `<small>that is ${alt}</small>` : ''}</span></span>` +
            '<span class="ow-res-go">Explain</span></button>';
        }).join('') : `<p class="ow-hint">${sol.msg}</p>`;
        markUsed(sol.out ? sol.out.map((o) => o.i) : []);
      }
      function calcInput(s, value) {
        calc.known = calc.known.filter((k) => k !== s);
        calc.v[s] = value;
        if (value !== '') calc.known.push(s);
        if (calc.known.length > 2) calc.known.shift();
        updateCalc();
      }
      function panelQuantity(q) {
        const d = Q[q];
        panel.innerHTML =
          `<div class="ow-head">${heading(`${d.name} · ${q} · ${d.units} (${d.unit})`, true)}${CLEAR}</div>` +
          `<p class="ow-prose">${d.about}</p>` +
          heading('Three ways to find it') +
          '<div class="ow-choices">' + F.map((f, i) => (f.q !== q ? '' :
            `<button type="button" class="ow-choice" data-f="${i}" aria-label="${f.say}">${fxSvg(f.tree, 24)}<span>from ${lower(f.needs[0])} and ${lower(f.needs[1])}</span></button>`)).join('') +
          '</div>';
      }
      function panelFormula(i) {
        const f = F[i], d = Q[f.q], [a, b] = f.needs;
        const v = vals[i] || f.def.map(String);
        const key = (s) => `<li><b>${s}</b>${lower(s)}, ${Q[s].units} (${Q[s].unit})</li>`;
        const field = (role, s, val) =>
          `<div class="ow-field"><label for="${id}in-${role}">${Q[s].name} <b>${s}</b></label>` +
          `<div class="ow-box"><input id="${id}in-${role}" data-ex="${role}" type="number" min="0" step="any" inputmode="decimal" value="${val}"><span>${Q[s].unit}</span></div></div>`;
        panel.innerHTML =
          `<div class="ow-head">${heading(`Solve for ${lower(f.q)} · ${d.units} (${d.unit})`, true)}${CLEAR}</div>` +
          `<div class="ow-main"><div class="ow-fxbox">${fxSvg(f.tree, 38, f.say)}</div>` +
          `<div><p class="ow-when"><strong>Use it when</strong> you know ${lower(a)} and ${lower(b)}.</p>` +
          `<p class="ow-why">${f.why}</p><ul class="ow-legend">${key(f.q)}${key(a)}${key(b)}</ul></div></div>` +
          `<div class="ow-ex">${heading('Worked example')}<p class="ow-prose ow-scenario"></p>` +
          `<div class="ow-exgrid"><div class="ow-fields">${field('a', a, v[0])}${field('b', b, v[1])}</div>` +
          '<div class="ow-readout"><p class="ow-work"></p><p class="ow-result"></p></div></div>' +
          '<p class="ow-hint">Change either number to run your own values.</p></div>';
        updateExample();
      }
      function updateExample() {
        const i = state.f;
        if (i == null) return;
        const f = F[i], d = Q[f.q];
        const a = parseFloat($('[data-ex="a"]').value), b = parseFloat($('[data-ex="b"]').value);
        const res = f.calc(a, b), ok = a >= 0 && b >= 0 && isFinite(res);
        $('.ow-scenario').textContent = f.ask(N(a), N(b));
        const work = $('.ow-work'), out = $('.ow-result');
        if (ok) {
          const alt = prefixed(res, d.unit);
          work.textContent = f.work(a, b) + ' =';
          out.innerHTML = `${f.q} = ${N(res)} ${d.unit}` + (alt ? `<small>that is ${alt}</small>` : '');
        } else {
          work.textContent = 'Enter two numbers above zero to see the answer.';
          out.textContent = `${f.q} = ?`;
        }
      }

      /* ---------- events (all inside this tool) ---------- */
      function fromWheel(t) {
        const seg = t.closest('.ow-seg'), pick = t.closest('[data-pick]');
        if (seg) pickFormula(+seg.dataset.f, true);
        else if (pick) pickQuantity(pick.dataset.pick, true);
      }
      wheel.addEventListener('click', (e) => fromWheel(e.target));
      wheel.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        fromWheel(e.target);
      });
      panel.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.dataset.act === 'clear') { state = { q: null, f: null }; apply(false); }
        else if (t.dataset.act === 'calc-clear') { calc.v = { I: '', E: '', P: '', R: '' }; calc.known = []; panelCalc(); }
        else if (t.dataset.f != null) {
          const i = +t.dataset.f;
          if (t.classList.contains('ow-res')) vals[i] = F[i].needs.map((sym) => calc.v[sym]);
          pickFormula(i, false);
        } else return;
        panel.focus({ preventScroll: true });
      });
      panel.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.calc) { calcInput(t.dataset.calc, t.value); return; }
        if (state.f == null || !t.dataset.ex) return;
        vals[state.f] = [$('[data-ex="a"]').value, $('[data-ex="b"]').value];
        updateExample();
      });
      /* a click on an empty part of the tool (or Esc) goes back to the whole wheel */
      function showAll() {
        if (state.q == null && state.f == null) return;
        state = { q: null, f: null };
        apply(false);
      }
      host.addEventListener('click', (e) => {
        const t = e.target;
        if (!t.closest || t.closest('.ow-panel, .ow-seg, [data-pick], button, input, label, a')) return;
        if (window.getSelection && String(window.getSelection())) return;
        showAll();
      });
      host.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !e.target.closest('input') && (state.q != null || state.f != null)) {
          e.stopPropagation();
          showAll();
        }
      });

      buildWheel();
      apply(false);

      return {
        state: () => ({ quantity: state.q, formula: state.f, known: calc.known.slice(), values: Object.assign({}, calc.v) }),
        set(patch) {
          if (!patch) return;
          if (Number.isInteger(patch.formula) && F[patch.formula]) state = { q: F[patch.formula].q, f: patch.formula };
          else if (Q[patch.quantity]) state = { q: patch.quantity, f: null };
          apply(false);
        },
        destroy() { host.remove(); },
      };
    },
  });
})();
