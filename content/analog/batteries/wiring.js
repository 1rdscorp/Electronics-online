/* Sim battery-wiring: batteries on a board between two output bars. Draw wires from terminal to terminal,
 * turn and move the batteries, and the solver (EL.batt.solve) shows what the pack does. */
(function () {
  'use strict';
  const EL = window.EL, BT = EL.batt;
  const { h, fmt } = EL.util;
  const TH = 40, XN = 30;
  const c = (v, rev) => ({ v, rev: !!rev });
  /* Every task: batteries as they lie at the start, the goal, and one tidy solution (rows of batteries, each a
   * string from the − bar to the + bar; "bridge" joins the middles of two-battery rows). a: rated current per battery. */
  const AA = { a: 1, ah: 2.5, r: (v) => 0.1 * v };
  const TASKS = {
    max3: { n: '3 V, as much current as possible', cells: [c(1.5), c(3), c(1.5), c(3), c(3), c(3), c(1.5), c(1.5)], cols: 4, V: 3, I: 6, k: AA,
      md: 'Eight batteries: four of **1.5 V** and four of **3 V**. Connect **all** of them so that the output is **3 V** and the pack can give the **most current**.',
      hint: 'A 1.5 V battery may not sit directly beside a 3 V one. Pair the 1.5 V batteries in series first: each pair makes 3 V. Then everything is 3 V and can go in parallel.', sol: [[1], [3], [4], [5], [0, 2], [6, 7]] },
    maxV: { n: 'As much voltage as possible', cells: [c(6), c(8), c(10, 1), c(3)], cols: 4, V: 27, I: 1, k: AA,
      md: 'Four batteries: **6, 8, 10 and 3 V**. Connect them for the **highest voltage**. One of them lies the other way around.',
      hint: 'Highest voltage means one long series chain, + to − every time. Turn the 10 V battery round, or wire it so that its − is met first.', sol: [[0, 1, 2, 3]] },
    s2p2: { n: '3 V that lasts twice as long, four AA cells', cells: [c(1.5), c(1.5), c(1.5), c(1.5)], cols: 2, V: 3, I: 2, k: AA,
      md: 'Four **1.5 V** cells. The flashlight needs **3 V**, and it should run **twice as long** as with two cells.',
      hint: 'Two cells in series make 3 V. Build that twice and put the two strings in parallel (2S2P).', sol: [[0, 1], [2, 3]] },
    s4p2: { n: '6 V from eight AA cells', cells: Array.from({ length: 8 }, () => c(1.5)), cols: 4, V: 6, I: 2, k: AA,
      md: 'Eight **1.5 V** cells. Make **6 V** and use every cell.', hint: '6 / 1.5 = 4 cells in series. Eight cells give two such strings (4S2P).', sol: [[0, 1, 2, 3], [4, 5, 6, 7]] },
    bank: { n: '12 V bank from four 6 V batteries', cells: [c(6), c(6, 1), c(6), c(6)], cols: 2, V: 12, I: 200, k: { a: 100, ah: 200, r: () => 0.004 },
      md: 'Four **6 V, 200 Ah** deep-cycle batteries, as in a camper or an off-grid cabin. Build a **12 V** bank with **400 Ah**. One battery was put down the wrong way around.',
      hint: 'Two in series make 12 V. Two such strings in parallel double the capacity.', sol: [[0, 1], [2, 3]] },
    split: { n: '+9 V and −9 V from two batteries', cells: [c(9), c(9)], cols: 2, mid: true, V: 18, Vs: 9, I: 0.5, k: { a: 0.5, ah: 0.5, r: () => 1.7 },
      md: 'An op-amp wants **+9 V and −9 V** around a common **0 V**. You have two 9 V batteries and a third output post, **0 V**.',
      hint: 'Put the two batteries in series and connect the point between them to the 0 V post.', sol: [[0, 1]], midSol: ['b0+', 'M'] },
    free: { n: 'Build freely', cells: [c(1.5), c(1.5), c(1.5), c(1.5), c(3), c(3), c(9), c(12)], cols: 4, k: AA, md: 'Eight different batteries and no goal. Try anything, also what you would never do on a real table.' },
  };
  BT.tasks = TASKS;
  BT.solution = (key, W = 880, slim = false) => {
    const t = TASKS[key], n = t.sol.length, w = [], pos = [], H = heightOf(t, slim), XP = W - 30;
    t.sol.forEach((row, i) => {
      const y = n === 1 ? H / 2 - (t.mid ? 20 : 0) : 46 + ((H - 92) * i) / (n - 1), st = (XP - XN) / row.length;
      row.forEach((b, j) => { pos[b] = { x: XN + st * (j + 0.5), y }; w.push([j ? 'b' + row[j - 1] + '+' : 'N', 'b' + b + '-']); });
      w.push(['b' + row[row.length - 1] + '+', 'P']);
    });
    if (t.midSol) w.push(t.midSol);
    return { pos, wires: w };
  };
  const heightOf = (t, slim) => (slim && t.cells.length > 4 ? 452 : t.sol && t.sol.length > 4 ? 452 : t.cells.length > 4 ? 330 : t.mid ? 270 : 280);

  EL.sim('battery-wiring', {
    title: 'Battery wiring bench',
    kind: 'interactive', category: 'analog', subcategory: 'basics',
    description: 'Wire batteries together terminal by terminal to reach a voltage and a current, and see at once when a connection is dangerous.',
    howto: '* **Draw a wire:** drag from one terminal to another, or click one and then the other. The long bars on the left and right are the pack’s **−** and **+** output.\n* **Remove a wire:** click it.\n* **Turn a battery around:** double-click it, or select it and press the button. The wires stay where they are. **Move** it by dragging its body.\n* The line below the board tells you what the pack does, and warns you about currents that flow with nothing connected.\n* Keyboard: Tab to a terminal and press Enter, then Tab to the other one and press Enter.',
    defaults: { task: 'max3' },
    create(root, params, ctx) {
      let key = TASKS[params.task] ? params.task : 'max3', cells = [], wires = [], sel = null, arm = null, ghost = null, sym = BT.symStart(params), R = null, won = false, W = 880, XP = 850, LEN = 108, slim = false;
      const goal = h('div.bt-goal'), box = h('div.bt-scroll'), say = h('div.bt-verdict', { 'aria-live': 'polite', html: '<b></b><p></p>' });
      root.append(goal, box, say);
      const list = params.tasks || Object.keys(TASKS);
      const sT = list.length > 1 ? ctx.select({ label: 'Task', options: list.map((k) => [k, TASKS[k].n]), value: key, onChange: load }) : null;
      const bF = ctx.button('Turn battery around', () => { if (sel != null) turn(sel); }, 'small', 'shuffle');
      ctx.button('Undo wire', () => { wires.pop(); sync(); }, 'small');
      ctx.button('Remove all wires', () => { wires = []; arm = null; sync(); }, 'small', 'trash');
      ctx.button('Hint', () => { EL.ui.toast(TASKS[key].hint || 'Try two batteries in series first.', 'info', 9000); }, 'small', 'bulb');
      const bS = ctx.button('Show a solution', solve, 'small', 'eye');
      ctx.segmented({ label: 'Draw batteries as', options: [['real', 'Real'], ['sym', 'Symbol']], value: sym ? 'sym' : 'real', onChange: (x) => { sym = x === 'sym'; draw(); } });
      const rV = ctx.readout('Output, no load'), rI = ctx.readout('Current it can give'), rC = ctx.readout('Capacity'), rR = ctx.readout('Internal resistance'), rX = ctx.readout('Idle current');

      const H = () => heightOf(TASKS[key], slim);
      function load(k) {
        key = k; const t = TASKS[k], n = slim ? 2 : t.cols, rows = Math.ceil(t.cells.length / n), st = (XP - XN - 40) / n;
        cells = t.cells.map((q, i) => ({ v: q.v, rev: q.rev, x: XN + 20 + st * ((i % n) + 0.5), y: rows === 1 ? H() / 2 : rows > 2 ? 62 + ((H() - 110) / (rows - 1)) * Math.floor(i / n) : H() * (0.3 + 0.42 * Math.floor(i / n)), r: t.k.r(q.v), a: t.k.a }));
        wires = []; sel = arm = ghost = null; won = false;
        goal.innerHTML = EL.inline(t.md); bS.hidden = !t.sol; sync();
      }
      function solve() { const q = BT.solution(key, W, slim); cells.forEach((b, i) => { b.rev = false; Object.assign(b, q.pos[i]); }); wires = q.wires.map((w) => w.slice()); arm = null; sync(); }
      // Turned around in its place: the wires stay where they are, so each one now meets the other terminal
      const flip = (i) => { cells[i].rev = !cells[i].rev; const a = 'b' + i + '+', b = 'b' + i + '-'; wires = wires.map((w) => w.map((t) => (t === a ? b : t === b ? a : t))); };
      const turn = (i) => { flip(i); sync(); };
      const dirOf = (t) => (t === 'N' ? 1 : t === 'P' ? -1 : t === 'M' ? 0 : ((t.slice(-1) === '+') !== cells[+t.slice(1, -1)].rev ? 1 : -1));
      const posOf = (t, y) => {
        if (t === 'N') return { x: XN, y: Math.max(18, Math.min(H() - 18, y)) };
        if (t === 'P') return { x: XP, y: Math.max(18, Math.min(H() - 18, y)) };
        if (t === 'M') return { x: W / 2, y: H() - 26 };
        const b = cells[+t.slice(1, -1)]; return { x: b.x + dirOf(t) * (LEN / 2 + 9), y: b.y };
      };
      const blocked = (x1, x2, y, skip) => cells.some((b, i) => !skip.includes(i) && Math.abs(b.y - y) < TH / 2 + 5 && b.x + LEN / 2 + 8 > Math.min(x1, x2) + 2 && b.x - LEN / 2 - 8 < Math.max(x1, x2) - 2);
      const round = (P, q = 9) => { let d = `M${P[0][0]} ${P[0][1]}`; for (let i = 1; i < P.length - 1; i++) { const [a, b, e] = [P[i - 1], P[i], P[i + 1]], k1 = Math.min(q, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2), k2 = Math.min(q, Math.hypot(e[0] - b[0], e[1] - b[1]) / 2), u = (p, k) => { const L = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1; return (b[0] + ((p[0] - b[0]) * k) / L) + ' ' + (b[1] + ((p[1] - b[1]) * k) / L); }; d += `L${u(a, k1)}Q${b[0]} ${b[1]} ${u(e, k2)}`; } const l = P[P.length - 1]; return d + `L${l[0]} ${l[1]}`; };
      function route(A, B, k) {
        const lane = (k % 5) * 6, bus = (t) => t === 'P' || t === 'N';
        if (bus(A) && bus(B)) return `M${XN} 20C${W * 0.3} 4 ${W * 0.7} 4 ${XP} 20`;
        if (bus(A)) [A, B] = [B, A];
        if (A === 'M') { if (bus(B)) { const q = posOf('M'), e = posOf(B, q.y); return `M${q.x} ${q.y}L${e.x} ${e.y}`; } [A, B] = [B, A]; }
        const a = posOf(A), da = dirOf(A), own = +A.slice(1, -1);
        if (bus(B)) {
          const e = posOf(B, a.y), ok = Math.sign(e.x - a.x) === da && !blocked(a.x, e.x, a.y, [own]);
          if (ok) return `M${a.x} ${a.y}H${e.x}`;
          const y = Math.max(14, a.y - TH / 2 - 14 - lane), x = a.x + da * (12 + lane / 2);
          return round([[a.x, a.y], [x, a.y], [x, y], [e.x, y]]);
        }
        const b = posOf(B), x1 = a.x + da * (12 + lane / 2);
        if (B === 'M') return round([[a.x, a.y], [x1, a.y], [x1, b.y - 20 - lane / 2], [b.x, b.y - 20 - lane / 2], [b.x, b.y]]);
        const db = dirOf(B), oth = +B.slice(1, -1), face = Math.sign(b.x - a.x) === da && Math.sign(a.x - b.x) === db;
        if (face && !blocked(a.x, b.x, a.y, [own, oth]) && Math.abs(b.x - a.x) > 6) { if (Math.abs(a.y - b.y) < 3) return `M${a.x} ${a.y}L${b.x} ${b.y}`; const m = (a.x + b.x) / 2; return `M${a.x} ${a.y}C${m} ${a.y} ${m} ${b.y} ${b.x} ${b.y}`; }
        const x2 = b.x + db * (12 + lane / 2), y = Math.abs(a.y - b.y) < TH + 20 ? Math.min(a.y, b.y) - TH / 2 - 14 - lane : (a.y + b.y) / 2 - 8 + lane;
        return Math.abs(x1 - x2) < 8 && Math.abs(a.y - b.y) > TH ? round([[a.x, a.y], [x1, a.y], [x1, b.y], [b.x, b.y]]) : round([[a.x, a.y], [x1, a.y], [x1, y], [x2, y], [x2, b.y], [b.x, b.y]]);
      }
      const NAME = (t) => (t === 'P' ? 'the plus output bar' : t === 'N' ? 'the minus output bar' : t === 'M' ? 'the 0 volt post' : 'battery ' + (+t.slice(1, -1) + 1) + ' ' + (t.slice(-1) === '+' ? 'plus' : 'minus'));
      function draw() {
        const hh = H(), P = R.at('P'), N = R.at('N'), col = (t) => { const k = R.at(t); return k === P && k === N ? 'var(--c-bad)' : k === P ? '#d03a2b' : k === N ? 'var(--c-ink)' : R.at('M') === k && TASKS[key].mid ? 'var(--c-good)' : 'var(--c-accent)'; };
        const bar = (x, t, s, fl) => `<g class="bt-t" data-t="${t}" tabindex="0" role="button" aria-label="${NAME(t)}"><rect x="${x - 20}" y="4" width="40" height="${hh - 8}" fill="transparent"/><rect x="${x - 6}" y="12" width="12" height="${hh - 24}" rx="6" fill="${fl}" stroke="#20242c" stroke-width="2"/></g>` + `<text x="${x + (t === 'P' ? 1 : -1) * 18}" y="${hh / 2 + 8}" text-anchor="middle" font-size="26" font-weight="700" style="fill:${t === 'P' ? 'var(--c-pos)' : 'var(--c-ink)'};pointer-events:none">${s}</text>`;
        let s = bar(XN, 'N', '−', '#4a566b') + bar(XP, 'P', '+', '#d03a2b');
        if (TASKS[key].mid) { const q = posOf('M'); s += `<g class="bt-t" data-t="M" tabindex="0" role="button" aria-label="${NAME('M')}"><circle cx="${q.x}" cy="${q.y}" r="20" fill="transparent"/><circle cx="${q.x}" cy="${q.y}" r="10" fill="#2f9e5b" stroke="#20242c" stroke-width="2.4"/></g>` + BT.text(q.x + 20, q.y + 6, '0 V post', { a: 'start', sz: 15, w: 700, c: 'var(--c-good)' }); }
        const lit = arm || (ghost && ghost.from);
        cells.forEach((b, i) => {
          const hot = Math.min(1, Math.abs(R.idle[i]) / (b.a * 6));
          s += BT.cell(b.x, b.y, { v: b.v, dir: b.rev ? 'l' : 'r', len: LEN, th: TH, sym, sel: sel === i, hot: Math.abs(R.idle[i]) > 0.05 ? Math.max(0.35, hot) : 0, attrs: `class="bt-cell bt-mov" data-i="${i}" tabindex="0" role="button" aria-label="Battery ${i + 1}, ${BT.volt(b.v)}, plus to the ${b.rev ? 'left' : 'right'}. Enter selects it, R turns it around."` });
        });
        wires.forEach((w, k) => { const d = route(w[0], w[1], k), q = col(w[0]); s += `<g class="bt-wire" data-w="${k}"><path d="${d}" fill="none" stroke="transparent" stroke-width="16"/>${BT.path(d, 'var(--c-sim-bg)', 7.5)}${BT.path(d, q, 4.2)}</g>`; });
        cells.forEach((b, i) => ['+', '-'].forEach((g) => { const t = 'b' + i + g, q = posOf(t); s += `<g class="bt-t${lit === t ? ' on' : ''}" data-t="${t}" tabindex="0" role="button" aria-label="${NAME(t)}"><circle cx="${q.x}" cy="${q.y}" r="${slim ? 22 : 17}" fill="transparent"/><circle class="dot" cx="${q.x}" cy="${q.y}" r="${slim ? 9.5 : 7.5}" fill="${g === '+' ? '#d03a2b' : '#4a566b'}" stroke="#f2f4f8" stroke-width="2.4"/></g>`; }));
        if (ghost && ghost.x != null) { const q = posOf(ghost.from, ghost.y); s += BT.path(`M${q.x} ${q.y}L${ghost.x} ${ghost.y}`, 'var(--c-warn)', 4, 'pointer-events="none" stroke-dasharray="9 8"'); }
        box.innerHTML = BT.wrap(W, hh, 'Wiring board with ' + cells.length + ' batteries and ' + wires.length + ' wires', s, 'bt-svg bt-board');
      }
      function judge() {
        const t = TASKS[key], N = BT.num, A = (i) => fmt(Number(i.toPrecision(2)), 'A', { notation: 'engineering' });
        if (!wires.length) return ['', 'No wires yet', 'Drag from a terminal to another terminal, or to one of the two long output bars.'];
        if (R.shortOut && R.worst < 0.05) return ['bad', 'The two output bars are joined', 'With a battery connected this would be a short circuit. Remove the wire that joins − and +.'];
        if (R.worst > 0.05) {
          const k = R.idle.map(Math.abs).indexOf(R.worst), own = R.at('b' + k + '+') === R.at('b' + k + '-');
          return ['bad', 'Stop: ' + A(R.worst) + ' flows with nothing connected', own ? 'A wire leads from the + of the ' + N(cells[k].v) + ' V battery back to its own −: a **short circuit**.' : 'Somewhere two paths side by side do not have the same voltage, so the stronger one pushes current through the weaker one. Look for a battery that is turned around, or for unequal voltages in parallel.'];
        }
        if (!R.joined) return ['', 'No complete path yet', 'Follow the wires from the − bar through the batteries to the + bar. Somewhere the path still stops.'];
        const V = R.V;
        if (key === 'free') return ['good', N(Math.round(V * 100) / 100) + ' V', R.used + ' of ' + cells.length + ' batteries work together, and no current circulates.'];
        if (Math.abs(V + t.V) < 0.02) return ['warn', 'The right size, upside down', 'The output is ' + N(V) + ' V: + and − are swapped.'];
        if (Math.abs(V - t.V) > 0.02) return ['warn', 'The output is ' + N(Math.round(V * 100) / 100) + ' V', t.V > V ? (key === 'maxV' ? 'More is possible. ' : 'Too low. ') + 'Is every battery in the chain, and does each + meet the next −?' : 'Too high. Fewer batteries in series, more in parallel.'];
        if (t.mid) { const a = R.between('P', 'M'), b = R.between('N', 'M'); if (a == null || Math.abs(a - t.Vs) > 0.02) return ['warn', '18 V, but no middle yet', 'Connect the point between the two batteries to the green 0 V post.']; return ['good', 'Done: ' + BT.svolt(a) + ' and ' + BT.svolt(b), 'Measured from the 0 V post, one bar is at +9 V and the other at −9 V. The batteries are ordinary; only the reference point is new.']; }
        if (R.Imax < t.I * 0.99) return ['warn', N(t.V) + ' V is right, but only ' + A(R.Imax), (R.used < cells.length ? (cells.length - R.used) + ' of the ' + cells.length + ' batteries do nothing yet. ' : 'The batteries don’t share the current equally. ') + 'The pack could give ' + A(t.I) + '.'];
        return ['good', 'Done: ' + N(t.V) + ' V and ' + A(R.Imax), key === 'max3' ? 'Six 3 V branches side by side: four 3 V batteries and two pairs of 1.5 V. Each carries one sixth of the load.' : key === 'maxV' ? '6 + 8 + 10 + 3 = 27 V. One chain, so the current is still that of a single battery.' : 'All ' + cells.length + ' batteries work, and they share the load equally.'];
      }
      function sync() {
        R = BT.solve(cells, wires);
        const t = TASKS[key], [k, a, b] = judge(), E = { notation: 'engineering' };
        bF.disabled = sel == null;
        say.className = 'bt-verdict ' + k; say.firstChild.textContent = a; say.lastChild.innerHTML = EL.inline(b);
        const ok = R.joined && R.worst < 0.05;
        rV.set(R.joined ? BT.num(Math.round(R.V * 100) / 100) + ' V' : '—'); rI.set(ok && R.Imax ? fmt(Number(R.Imax.toPrecision(2)), 'A', E) : '—');
        rC.set(ok && R.Imax ? fmt(Number(((R.Imax / t.k.a) * t.k.ah).toPrecision(3)), 'Ah', { notation: 'plain' }) : '—'); rR.set(ok ? fmt(Number(R.Rout.toPrecision(2)), 'Ω', E) : '—'); rX.set(R.worst < 0.005 ? '0 A' : fmt(Number(R.worst.toPrecision(2)), 'A', E));
        draw();
        if (k === 'good' && key !== 'free' && !won) { won = true; EL.ui.beep(true); } else if (k !== 'good') won = false;
        ctx.emit(api.state());
      }
      const api = {
        state: () => ({ task: key, wires: wires.length, V: R && R.joined ? R.V : 0, Imax: R && R.worst < 0.05 ? R.Imax : 0, idle: R ? R.worst : 0, used: R ? R.used : 0, Vp: R && R.joined ? R.between('P', 'M') || 0 : 0, Vn: R && R.joined ? R.between('N', 'M') || 0 : 0, turned: cells.map((q) => (q.rev ? 1 : 0)).join('') }),
        set(p) { if (p.task) { if (sT) sT.set(p.task); load(p.task); } if (p.solve) solve(); const tn = p.turn == null ? [] : [].concat(p.turn); if (p.wires) wires = p.wires.map((w) => w.slice()); if (p.add) wires.push(...p.add); tn.forEach(flip); sync(); },
      };
      function join(a, b) {
        if (!b || a === b) return;
        const k = wires.findIndex((w) => (w[0] === a && w[1] === b) || (w[0] === b && w[1] === a));
        if (k >= 0) return;
        wires.push([a, b]); EL.ui.beep(true);
      }
      const near = (p) => {
        let best = null, d = slim ? 40 : 30;
        cells.forEach((b, i) => ['+', '-'].forEach((g) => { const t = 'b' + i + g, q = posOf(t), z = Math.hypot(q.x - p.x, q.y - p.y); if (z < d) { d = z; best = t; } }));
        if (TASKS[key].mid) { const q = posOf('M'); if (Math.hypot(q.x - p.x, q.y - p.y) < d) best = 'M'; }
        if (!best && p.x < XN + 24) best = 'N';
        if (!best && p.x > XP - 24) best = 'P';
        return best;
      };
      let lastTap = 0, lastI = -1;
      box.addEventListener('pointerdown', (e) => {
        const g = e.target.closest('.bt-t'), b = e.target.closest('.bt-mov'), p0 = BT.pt(box.querySelector('svg'), e);
        if (!g && !b) return;
        e.preventDefault();
        let moved = false;
        const start = b && !g ? { i: +b.dataset.i, dx: cells[+b.dataset.i].x - p0.x, dy: cells[+b.dataset.i].y - p0.y } : null, from = g ? g.dataset.t : null;
        if (from) { ghost = { from }; }
        const move = (ev) => {
          const p = BT.pt(box.querySelector('svg'), ev);
          if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 7) return;
          moved = true;
          if (from) { ghost.x = p.x; ghost.y = p.y; } else { const q = cells[start.i]; q.x = Math.max(XN + LEN / 2 + 24, Math.min(XP - LEN / 2 - 24, p.x + start.dx)); q.y = Math.max(26, Math.min(H() - 26, p.y + start.dy)); }
          draw();
        };
        const up = (ev) => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          const p = BT.pt(box.querySelector('svg'), ev);
          if (from) {
            ghost = null;
            if (moved) { join(from, near(p)); arm = null; } else tap(from);
          } else if (!moved) {
            const now = Date.now();
            if (lastI === start.i && now - lastTap < 380) { sel = start.i; flip(start.i); lastI = -1; } else { sel = sel === start.i ? null : start.i; lastI = start.i; lastTap = now; }
          }
          sync();
        };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      const tap = (t) => { if (arm && arm !== t) { join(arm, t); arm = null; } else arm = arm === t ? null : t; };
      box.addEventListener('click', (e) => { const w = e.target.closest('.bt-wire'); if (w) { wires.splice(+w.dataset.w, 1); sync(); } });
      box.addEventListener('keydown', (e) => {
        const g = e.target.closest('.bt-t'), b = e.target.closest('.bt-mov'); let q = null;
        if (g && (e.key === 'Enter' || e.key === ' ')) { tap(g.dataset.t); q = `.bt-t[data-t="${g.dataset.t}"]`; }
        else if (b && (e.key === 'Enter' || e.key === ' ')) { sel = sel === +b.dataset.i ? null : +b.dataset.i; q = `.bt-mov[data-i="${b.dataset.i}"]`; }
        else if (b && (e.key === 'r' || e.key === 'R')) { flip(+b.dataset.i); q = `.bt-mov[data-i="${b.dataset.i}"]`; }
        if (q) { e.preventDefault(); sync(); const n = box.querySelector(q); n && n.focus({ preventScroll: true }); }
      });
      load(key);
      BT.fit(box, (n) => {
        if (n === slim) return;
        const w0 = W, h0 = H(); slim = n; [W, LEN] = n ? [560, 84] : [880, 108]; XP = W - 30;
        if (!wires.length) return load(key);
        cells.forEach((b) => { b.x = XN + ((b.x - XN) * (W - 60)) / (w0 - 60); b.y = (b.y * H()) / h0; }); draw();
      }, 620);
      if (params.solved) solve();
      return api;
    },
  });
})();
