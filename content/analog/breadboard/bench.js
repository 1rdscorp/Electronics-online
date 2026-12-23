/* Breadboard lesson — the interactive bench (sim breadboard-bench): build on a virtual breadboard.
 *
 * params / set(): {mode:'free'|'build'|'fix'|'map', project, fault, lock (hide the chooser), parts:[…], v, on, split,
 *   chooser:false (hide the free/builds/repair switch), xray, volts, light, meter:'V'|'ohm', probes:{r, b}, hold:[bool…] (buttons kept pressed), clear}
 * state(): {on, v, trip, light, nParts, nLit, leds:[mA], Iled (mA, first LED), Isup (mA), burnt, pressed, blinks, floating,
 *   meter, V, ohms, onOut, project, step, built, fault, fixed}
 */
(function () {
  'use strict';
  const EL = window.EL, BB = EL.bb;
  const { h, esc } = EL.util;
  const T = BB.TYPES;
  const mA = (i) => i * 1000;
  const clone = (ps) => ps.map((q) => Object.assign({}, q, { p: q.p.slice() }));
  const VB = { x: -136, y: 0, w: BB.W + 140, h: BB.H };

  EL.sim('breadboard-bench', {
    title: 'Breadboard bench',
    kind: 'tool',
    category: 'calculator',
    subcategory: 'reference-tools',
    description: 'A virtual breadboard. Push parts into the holes, switch on the power and the circuit works as a real one would: LEDs light, burn out or stay dark. Measure any hole with the multimeter, follow seven guided builds, or repair eleven faulty boards.',
    howto:
      '* **Place a part:** choose it under the board, then click a hole for each lead. Chips, transistors and buttons need one click.\n' +
      '* **Change a part:** click it to see its current, change its value, turn it around or remove it. Drag a lead to move it to another hole.\n' +
      '* **See the connections:** point at a hole to light every hole joined to it. **X-ray** shows the metal strips, **Voltages** colors every strip by its voltage.\n' +
      '* **Measure:** drag the red and black probes into holes. Use V with the power on, and Ω with it off.\n' +
      '* **Keyboard:** focus the board, move with the arrow keys, press Enter to use a hole and Delete to remove the selected part.',
    defaults: { mode: 'free' },
    create(root, params, ctx) {
      let mode = params.mode || 'free', parts = clone(params.parts || []), on = !!params.on, v = params.v || 5, split = !!params.split;
      let xray = !!params.xray, volts = !!params.volts, light = params.light == null ? 0.8 : params.light, meter = params.meter || 'V';
      let probes = Object.assign({ r: null, b: null }, params.probes || {});
      let project = BB.PROJECTS.find((q) => q.id === params.project) || BB.PROJECTS[0], step = 0, built = false;
      let fault = BB.FAULTS.find((q) => q.id === params.fault) || BB.FAULTS[0], fixed = false;
      let tool = null, first = null, sel = null, hover = null, cursor = 'a5', undo = [], trip = false, tripT = 0, blinks = 0, wasLit = false, drag = null, showGhost = true;
      const map = mode === 'map';
      const supply = ['rp1', 'rn1'];
      const cir = new BB.Circuit({ parts, v, on, split, light, supply });

      /* ---- markup ---- */
      const card = h('div.bb-card'), status = h('div.bb-status', { 'aria-live': 'polite' }), panel = h('div.bb-panel'), palette = h('div.bb-palette', { role: 'toolbar', 'aria-label': 'Parts' }), holds = h('div.bb-holds');
      const scroll = h('div.bb-scroll');
      const vb = map ? { x: 0, y: 0, w: BB.W, h: BB.H } : VB;
      scroll.innerHTML = `<svg class="bb-svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" tabindex="0" role="application" aria-label="Breadboard. Arrow keys move between holes, Enter uses a hole."><g class="g-board"></g><g class="g-volt"></g><g class="g-net"></g><g class="g-ghost"></g><g class="g-parts"></g><g class="g-top"></g><g class="g-inst"></g></svg>`;
      const svg = scroll.firstChild, G = (n) => svg.querySelector('.g-' + n);
      root.append(...(map ? [scroll, status] : [card, scroll, status, panel, holds, palette]));
      const say = (t, kind) => { status.textContent = t; status.className = 'bb-status' + (kind ? ' ' + kind : ''); };

      /* ---- controls ---- */
      let cPow, cV, cMeter, cLight, cUndo;
      const cX = ctx.toggle({ label: 'X-ray', value: xray, onChange: (x) => { xray = x; draw(); } });
      if (map) ctx.toggle({ label: 'Split rails', value: split, onChange: (x) => { split = x; changed(); } });
      else {
        cPow = ctx.button('Power on', () => power(!(on && !trip)), 'primary', 'play');
        cV = ctx.select({ label: 'Supply', options: [['3.3', '3.3 V'], ['5', '5 V'], ['9', '9 V']], value: String(v), onChange: (x) => { v = Number(x); changed(); } });
        cMeter = ctx.segmented({ label: 'Meter', options: [['V', 'V'], ['ohm', 'Ω']], value: meter, onChange: (x) => { meter = x; live(); } });
        ctx.toggle({ label: 'Voltages', value: volts, onChange: (x) => { volts = x; draw(); } });
        cLight = ctx.slider({ label: 'Light on the board', min: 0, max: 1, step: 0.02, value: light, fmt: (x) => (x < 0.3 ? 'dark' : x < 0.6 ? 'dim' : 'bright'), onInput: (x) => { light = x; changed(true); } });
        cUndo = ctx.button('Undo', () => { if (undo.length) { parts = undo.pop(); sel = null; changed(); } }, 'small', 'reset');
        ctx.button('Clear', () => { if (parts.length) { save(); parts = []; sel = null; changed(); say('The board is empty. Undo brings the parts back.'); } }, 'small', 'trash');
      }
      const save = () => { undo.push(clone(parts)); if (undo.length > 60) undo.shift(); };

      /* ---- the board's logic ---- */
      const isLit = (I) => mA(I) > 0.6;
      const taken = (id, skip) => (supply.includes(id) && !map) || parts.some((q, i) => q.p.some((z, k) => z === id && !(skip && skip.i === i && (skip.k == null || skip.k === k))));
      const reg = () => cir.update({ parts, v, on: on && !trip, split, light, supply });
      function power(x) {
        status.className = 'bb-status';
        on = x; trip = false; tripT = 0; blinks = 0; wasLit = false;
        if (x) cir.mem.clear();
        changed();
        if (x && !trip && !/good|bad/.test(status.className)) say(parts.length ? 'Power on.' : 'Power on, but the board is empty.');
        else if (!x) say('Power off.');
      }
      /** Settle or advance the circuit, burn what must burn, trip the supply on a short. */
      function solve(dt) {
        reg();
        for (let k = 0; k < 6; k++) {
          cir.solve(dt);
          if (!cir.on) break;
          const bad = parts.filter((q) => q.t === 'led' && !q.burnt && mA(cir.amps(q)) > 60);
          if (!bad.length) break;
          bad.forEach((q) => { q.burnt = true; });
          say('Pop! ' + BB.partName(bad[0]) + ' burned out: it had no resistor to limit its current. Click it to fit a new one.', 'bad');
          drawParts(); reg();
        }
        if (cir.on && cir.I > 0.5) {
          tripT += dt || 1;
          if (tripT > 0.03) { trip = true; reg(); cir.solve(0); say('The supply shut off: too much current. + and − are joined somewhere. Find the short, then switch on again.', 'bad'); drawInst(); }
        } else tripT = 0;
      }
      function changed(quiet) {
        reg();
        if (!cir.dynamic) solve(0); else { solve(0.001); loop.play(); }
        if (!cir.dynamic && loop.running) loop.pause();
        if (!quiet) draw(); else drawParts();
        check(); live(true);
      }
      let acc = 0;
      const loop = ctx.loop((dt) => {
        if (!dt || !cir.dynamic) return;
        acc += dt;
        cir.noise = Math.random() < 0.5;
        const n = Math.min(25, Math.max(1, Math.round(dt / 0.002)));
        for (let i = 0; i < n && !trip; i++) solve(dt / n);
        const l1 = cir.leds().some(isLit);
        if (l1 && !wasLit) blinks++;
        wasLit = l1;
        glow();
        if (acc > 0.12) { acc = 0; check(); live(); }
      }, { autoplay: false });

      /* ---- guided builds and faults ---- */
      const same = (a, b) => BB.strip(a, split) === BB.strip(b, split);
      const POLAR = { led: 1, npn: 1, ne555: 1, nand: 1 };
      function matches(want, got) {
        if (want.t !== got.t || got.burnt) return false;
        if (['res', 'cap', 'pot'].includes(want.t) && Math.abs(got.v / want.v - 1) > 0.01) return false;
        const fwd = want.p.every((z, i) => same(z, got.p[i])), rev = want.p.every((z, i) => same(z, got.p[got.p.length - 1 - i]));
        return fwd || (!(POLAR[want.t] || (want.t === 'cap' && want.v > 5e-7)) && rev);
      }
      const missing = (s) => { const pool = parts.slice(); return (s.add || []).filter((w) => { const i = pool.findIndex((q) => matches(w, q)); if (i < 0) return true; pool.splice(i, 1); return false; }); };
      function check() {
        if (mode === 'build') {
          let k = 0;
          const st = state();
          const n = project.steps.length;
          while (k < n) {
            const s = project.steps[k];
            if (s.add ? missing(s).length : built ? false : !s.act(st)) break;
            k++;
          }
          if (built) k = n;
          if (k === n && !built) { built = true; EL.ui.beep(true); say('It works. Build finished.', 'good'); }
          if (k !== step || built !== check.b) { step = k; check.b = built; drawCard(); drawGhost(); }
          else if (project.steps[k] && project.steps[k].add) { const m = missing(project.steps[k]).length; if (m !== check.m) { check.m = m; drawCard(); drawGhost(); } }
        } else if (mode === 'fix') {
          const ok = fault.ok({ parts, v, split, light });
          if (ok && !fixed) { fixed = true; EL.ui.beep(true); say('Repaired. The board works now.', 'good'); drawCard(); }
          else if (!ok && fixed) { fixed = false; drawCard(); }
        }
      }
      function load(kind, x) {
        undo = []; sel = null; tool = null; first = null; on = false; trip = false; blinks = 0; built = false; fixed = false; step = 0; check.b = null; check.m = null; hintOpen = false;
        probes = { r: null, b: null }; cir.mem.clear();
        if (kind === 'build') { project = x; parts = []; split = false; v = 5; light = 0.8; }
        else { fault = x; parts = clone(x.parts); split = !!x.split; v = x.v; light = x.light == null ? 0.8 : x.light; on = true; }
        cV && (cV.input.value = String(v)); cLight && cLight.input && (cLight.input.value = light, cLight.input.dispatchEvent(new Event('input')));
        changed(); drawCard();
        say(kind === 'build' ? 'An empty board. Follow the steps above.' : 'Power is on. Find the fault and repair it.');
      }
      let hintOpen = false;
      function drawCard() {
        card.innerHTML = '';
        const choose = !map && !params.lock && params.chooser !== false;
        card.hidden = map || (mode === 'free' && !choose);
        if (card.hidden) return;
        if (choose) card.appendChild(h('div.bb-pick', EL.ui.segmented({ label: 'What do you want to do?', options: [['free', 'Build freely'], ['build', 'Guided builds'], ['fix', 'Repair a board']], value: mode, onChange: (m) => { if (m === mode) return; mode = m; if (m === 'build') load('build', project); else if (m === 'fix') load('fix', fault); else { drawGhost(); drawCard(); say('Choose a part below, then click a hole for each lead.'); } } })));
        if (mode === 'free') return;
        const list = mode === 'build' ? BB.PROJECTS : BB.FAULTS, cur = mode === 'build' ? project : fault;
        if (!params.lock) card.appendChild(h('div.bb-pick', EL.ui.select({ label: mode === 'build' ? 'Guided build' : 'Faulty board', options: list.map((q) => [q.id, q.name]), value: cur.id, onChange: (id) => load(mode, list.find((q) => q.id === id)) })));
        const main = h('div.bb-main');
        if (mode === 'build') {
          const s = project.steps[step], txt = h('div.bb-text');
          txt.append(h('b.bb-title', project.name), h('div.bb-dots', { role: 'img', 'aria-label': Math.min(step + 1, project.steps.length) + ' of ' + project.steps.length }, project.steps.map((_, i) => h('span' + (i < step ? '.done' : i === step ? '.now' : '')))));
          if (s) {
            txt.appendChild(h('div.prose', { html: EL.md('**Step ' + (step + 1) + ' of ' + project.steps.length + '.** ' + s.md) }));
            const row = h('div.btn-row');
            if (s.add) {
              const m = missing(s);
              if (m[0]) row.appendChild(EL.ui.button('Pick up: ' + BB.partName(m[0]), () => pick(m[0]), 'small primary'));
              row.appendChild(EL.ui.button('Place it for me', () => { save(); m.forEach((q) => { parts = parts.filter((z) => !z.p.some((id) => q.p.includes(id))); parts.push(...clone([q])); }); changed(); }, 'small ghost'));
              row.appendChild(EL.ui.button(showGhost ? 'Hide the outline' : 'Show where', () => { showGhost = !showGhost; drawCard(); drawGhost(); }, 'small ghost'));
            } else if (s.tip) row.appendChild(EL.ui.button('Place the probes for me', () => { meter = 'V'; cMeter.set && cMeter.set('V'); probes = Object.assign({}, s.tip); drawInst(); live(true); check(); }, 'small ghost'));
            txt.appendChild(row);
          } else {
            txt.appendChild(h('div.prose.bb-good', { html: EL.md('**Finished.** ' + project.done) }));
            const nx = BB.PROJECTS[BB.PROJECTS.indexOf(project) + 1], row = h('div.btn-row');
            if (nx && !params.lock) row.appendChild(EL.ui.button('Next: ' + nx.name, () => { load('build', nx); }, 'small primary'));
            row.appendChild(EL.ui.button('Build it again', () => load('build', project), 'small ghost', 'reset'));
            txt.appendChild(row);
          }
          main.append(txt, h('div.bb-sch', { html: project.schem }));
        } else {
          const txt = h('div.bb-text', h('b.bb-title', fault.name), h('p', fault.symptom));
          if (fixed) txt.appendChild(h('div.prose.bb-good', { html: EL.md('**Repaired.** ' + fault.why) }));
          else if (hintOpen) txt.appendChild(h('p.bb-hint', h('b', 'Hint: '), fault.hint));
          const row = h('div.btn-row'), nx = BB.FAULTS[BB.FAULTS.indexOf(fault) + 1];
          if (fixed && nx) row.appendChild(EL.ui.button('Next board', () => load('fix', nx), 'small primary', 'arrowRight'));
          if (!fixed) row.append(EL.ui.button('Hint', () => { hintOpen = !hintOpen; drawCard(); }, 'small'), EL.ui.button('Show the repair', () => { save(); parts = clone(fault.fix(parts)); on = true; trip = false; cir.mem.clear(); changed(); drawCard(); }, 'small ghost'));
          row.appendChild(EL.ui.button('Start this board again', () => load('fix', fault), 'small ghost', 'reset'));
          txt.appendChild(row);
          main.appendChild(txt);
        }
        card.appendChild(main);
      }

      /* ---- drawing ---- */
      const order = () => [...parts.keys()].sort((a, b) => (parts[a].t === 'wire') - (parts[b].t === 'wire'));
      const lit = (q) => (cir.on ? BB.glow(cir.amps(q)) : 0);
      function drawParts() {
        G('parts').innerHTML = order().map((i) => BB.drawPart(parts[i], i, { lit, sel })).join('');
        const q = parts[sel];
        G('top').innerHTML = (q ? q.p.map((id, k) => { const o = BB.HOLE[id]; return T[q.t].ends || k === 0 ? `<circle class="bb-end" data-k="${k}" cx="${o.x}" cy="${o.y}" r="10" fill="#1240e0" fill-opacity=".18" stroke="#1240e0" stroke-width="2.4"/>` : ''; }).join('') : '') + cur();
      }
      function cur() {
        let s = '';
        if (document.activeElement === svg && svg.matches(':focus-visible')) { const o = BB.HOLE[cursor]; s += `<rect x="${o.x - 10}" y="${o.y - 10}" width="20" height="20" rx="4" fill="none" stroke="#1240e0" stroke-width="3"/>`; }
        if (first && hover) { const a = BB.HOLE[first], b = BB.HOLE[hover]; s += `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#1240e0" stroke-width="3" stroke-dasharray="7 6"/>`; }
        if (first) { const a = BB.HOLE[first]; s += `<circle cx="${a.x}" cy="${a.y}" r="9" fill="none" stroke="#1240e0" stroke-width="3"/>`; }
        return s;
      }
      function drawGhost() {
        const s = mode === 'build' && project.steps[step];
        G('ghost').innerHTML = s && s.add && showGhost ? missing(s).map((q) => `<g opacity=".38">${BB.drawPart(q, -1, { marks: true })}</g>` + q.p.map((id) => { const o = BB.HOLE[id]; return `<circle class="bb-target" cx="${o.x}" cy="${o.y}" r="9.5" fill="none" stroke="#c9541c" stroke-width="2.6"/>`; }).join('')).join('') : '';
      }
      function drawNet() { G('net').innerHTML = hover ? BB.netSvg({ parts, split }, hover) : ''; }
      function drawVolt() {
        if (!volts || !cir.on) return (G('volt').innerHTML = '');
        const mix = (x) => { const k = Math.max(0, Math.min(1, x / v)), a = [47, 95, 184], b = [226, 58, 46]; return `rgb(${a.map((z, i) => Math.round(z + (b[i] - z) * k)).join(',')})`; };
        G('volt').innerHTML = BB.HOLES.map((o) => { const x = cir.at(o.id); return x == null || !cir.driven[cir.net(o.id)] ? '' : `<rect x="${o.x - 8}" y="${o.y - 8}" width="16" height="16" rx="4" fill="${mix(x)}" opacity=".6"/>`; }).join('');
      }
      const PARK = { r: { x: -84, y: 372 }, b: { x: -44, y: 372 } };
      function drawInst() {
        if (map) return;
        const live1 = on && !trip, sp = supply.map((id) => BB.HOLE[id]);
        const wire = (d, c) => `<path d="${d}" fill="none" stroke="#20242c" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
        const probe = (k, c) => { const at = probes[k] ? BB.HOLE[probes[k]] : null, p = at || PARK[k]; const x0 = k === 'r' ? -84 : -44; const d = at ? `M${x0} 338C${x0} 400 ${p.x - 60} ${p.y + 80} ${p.x} ${p.y}` : ''; const g = `<path d="M0 0l3 12h8l-3 40h-16l-3-40h8z" transform="${at ? 'rotate(24)' : 'translate(0 -26)'}" fill="${c}" stroke="#20242c" stroke-width="2.2" stroke-linejoin="round"/>`; return (at ? `<path d="M${x0} 338C${x0} 412 ${p.x - 70} ${Math.min(410, p.y + 110)} ${p.x - 18} ${p.y + 44}" fill="none" stroke="#20242c" stroke-width="5.6"/><path d="M${x0} 338C${x0} 412 ${p.x - 70} ${Math.min(410, p.y + 110)} ${p.x - 18} ${p.y + 44}" fill="none" stroke="${c}" stroke-width="3.2"/>` : '') + (d ? '' : '') + `<g class="bb-probe" data-probe="${k}" transform="translate(${p.x} ${p.y})"><circle r="16" cy="16" fill="transparent"/>${g}</g>`; };
        G('inst').innerHTML =
          wire(`M-22 62C0 62 20 34 ${sp[0].x} ${sp[0].y}`, BB.WIRE.red) + wire(`M-22 92C0 92 20 56 ${sp[1].x} ${sp[1].y}`, BB.WIRE.black) +
          `<g class="bb-supply" role="button" aria-label="Power switch"><rect x="-128" y="26" width="110" height="92" rx="9" fill="#39404c" stroke="#20242c" stroke-width="2.4"/><rect x="-118" y="36" width="66" height="30" rx="4" fill="#12161d"/><text x="-85" y="57" font-size="16" text-anchor="middle" font-family="JetBrains Mono,monospace" font-weight="600" fill="${trip ? '#ff6b5e' : live1 ? '#7cf0a0' : '#56606f'}">${trip ? 'TRIP' : live1 ? v.toFixed(1) + ' V' : 'OFF'}</text><rect x="-116" y="78" width="46" height="26" rx="13" fill="${live1 ? '#2f9e58' : '#20242c'}" stroke="#8b92a0" stroke-width="1.6"/><circle cx="${live1 ? -83 : -103}" cy="91" r="9.5" fill="#eef0f4"/><text x="-40" y="68" font-size="15" fill="#ff8b80" text-anchor="middle" font-weight="700" font-family="Inter,Arial">+</text><text x="-40" y="98" font-size="15" fill="#a9c4ff" text-anchor="middle" font-weight="700" font-family="Inter,Arial">−</text></g>` +
          `<g><rect x="-128" y="196" width="118" height="144" rx="12" fill="#e9a72c" stroke="#20242c" stroke-width="2.4"/><rect x="-118" y="206" width="98" height="116" rx="7" fill="#39404c"/><rect x="-111" y="214" width="84" height="38" rx="4" fill="#cfd9c4"/><text class="bb-lcd" x="-32" y="239" font-size="16.5" text-anchor="end" font-family="JetBrains Mono,monospace" font-weight="600" fill="#1c2417"></text><circle cx="-69" cy="285" r="21" fill="#20242c" stroke="#8b92a0" stroke-width="1.6"/><path d="M-69 285V268" stroke="#eef0f4" stroke-width="4" stroke-linecap="round" transform="rotate(${meter === 'V' ? -45 : 45} -69 285)"/><text x="-100" y="270" font-size="12" fill="#eef0f4" text-anchor="middle" font-weight="700" font-family="Inter,Arial">V</text><text x="-37" y="270" font-size="12" fill="#eef0f4" text-anchor="middle" font-weight="700" font-family="Inter,Arial">Ω</text></g>` +
          probe('b', '#3a3f4a') + probe('r', '#e0463a');
        showLcd();
      }
      function reading() {
        const { r, b } = probes;
        if (!r || !b) return { text: meter === 'V' ? '- - -' : 'OL' };
        if (meter === 'V') { const x = cir.at(r), y = cir.at(b), fl = (id) => !cir.driven[cir.net(id)] && !(id === supply[0] || id === supply[1]); if (cir.net(r) === cir.net(b)) return { V: 0, text: '0.00 V' }; if (x == null || y == null || !cir.on || fl(r) || fl(b)) return { V: 0, text: '0.00 V' }; return { V: x - y, text: (x - y < 0 ? '−' : '') + Math.abs(x - y).toFixed(2) + ' V' }; }
        if (on && !trip) return { text: 'PWR ON', warn: 1 };
        const R = BB.ohms({ parts, split, light }, r, b);
        return R === 0 ? { ohms: 0, text: '♪ 0.0 Ω' } : R === Infinity ? { ohms: Infinity, text: 'OL' } : { ohms: R, text: R >= 1e6 ? (R / 1e6).toFixed(2) + ' MΩ' : R >= 1000 ? (R / 1000).toFixed(2) + ' kΩ' : R.toFixed(0) + ' Ω' };
      }
      function showLcd() { const t = svg.querySelector('.bb-lcd'); if (t) t.textContent = reading().text; }
      function glow() { svg.querySelectorAll('.g-parts [data-led]').forEach((e) => { const x = lit(parts[e.dataset.led] || {}); e.setAttribute('opacity', (e.classList.contains('bb-glow') ? x * 0.42 : 0.12 + x * 0.8).toFixed(3)); }); if (volts) drawVolt(); }
      function draw() {
        G('board').innerHTML = BB.boardSvg({ split, xray });
        drawParts(); drawGhost(); drawNet(); drawVolt(); drawInst(); drawPalette(); drawPanel(true); drawHolds();
        if (cPow) { cPow.querySelector('span').textContent = on && !trip ? 'Power off' : 'Power on'; }
        if (cUndo) cUndo.disabled = !undo.length;
        if (cLight) cLight.hidden = !(parts.some((q) => q.t === 'ldr') || (mode === 'build' && project.id === 'night'));
      }

      /* ---- palette, panel, buttons ---- */
      const PAL = [['wire', 'red'], ['wire', 'black'], ['wire', 'yellow'], ['wire', 'green'], ['wire', 'blue'], ['res'], ['led', 'red'], ['led', 'green'], ['cap'], ['btn'], ['pot'], ['ldr'], ['npn'], ['ne555'], ['nand']];
      const PIC = {
        wire: (c) => `<path d="M4 22Q22 -2 40 22" fill="none" stroke="#20242c" stroke-width="7" stroke-linecap="round"/><path d="M4 22Q22 -2 40 22" fill="none" stroke="${BB.WIRE[c]}" stroke-width="4" stroke-linecap="round"/>`,
        res: () => '<path d="M2 15H42" stroke="#8b92a0" stroke-width="3"/><rect x="9" y="8" width="26" height="14" rx="5" fill="#ecc994" stroke="#20242c" stroke-width="2"/><path d="M15 9v12M21 9v12M29 9v12" stroke="#b4552f" stroke-width="3"/>',
        led: (c) => `<path d="M17 20v9M27 20v7" stroke="#8b92a0" stroke-width="3"/><path d="M13 20V11a9 9 0 0 1 18 0v9z" fill="${BB.LEDC[c]}" stroke="#20242c" stroke-width="2"/>`,
        cap: () => '<path d="M17 20v9M27 20v7" stroke="#8b92a0" stroke-width="3"/><rect x="12" y="2" width="20" height="19" rx="3" fill="#34487c" stroke="#20242c" stroke-width="2"/><path d="M27 3v17" stroke="#dfe4ee" stroke-width="4"/>',
        btn: () => '<rect x="10" y="3" width="24" height="24" rx="3" fill="#c5cbd5" stroke="#20242c" stroke-width="2"/><circle cx="22" cy="15" r="7" fill="#4d525e" stroke="#20242c" stroke-width="2"/>',
        pot: () => '<rect x="9" y="3" width="26" height="24" rx="3" fill="#4f8fd0" stroke="#20242c" stroke-width="2"/><circle cx="22" cy="14" r="8" fill="#f3f5f8" stroke="#20242c" stroke-width="2"/><path d="M22 14l4-5" stroke="#20242c" stroke-width="3"/>',
        ldr: () => '<circle cx="22" cy="14" r="11" fill="#f1e6cf" stroke="#20242c" stroke-width="2"/><path d="M16 9h11q3 0 3 3t-3 3h-9q-3 0-3 3t3 2h10" fill="none" stroke="#c2543a" stroke-width="2.2"/>',
        npn: () => '<path d="M14 18v11M22 18v11M30 18v11" stroke="#8b92a0" stroke-width="3"/><path d="M9 19V13A13 11 0 0 1 35 13V19Z" fill="#4d525e" stroke="#20242c" stroke-width="2"/>',
        ne555: () => '<path d="M10 4v22M18 4v22M26 4v22M34 4v22" stroke="#8b92a0" stroke-width="3.4"/><rect x="5" y="8" width="34" height="14" rx="2" fill="#454a56" stroke="#20242c" stroke-width="2"/>',
      };
      PIC.nand = PIC.ne555;
      const SHORT = { wire: 'Wire', res: 'Resistor', led: 'LED', cap: 'Capacitor', btn: 'Button', pot: 'Potentiom.', ldr: 'Light sensor', npn: 'Transistor', ne555: '555', nand: '74HC00' };
      function drawPalette() {
        if (map) return;
        palette.innerHTML = '';
        PAL.forEach(([t, c]) => {
          const b = h('button', { type: 'button', 'aria-pressed': String(!!tool && tool.t === t && (!c || tool.c === c)), 'aria-label': (c ? c + ' ' : '') + T[t].name, title: (c ? c[0].toUpperCase() + c.slice(1) + ' ' : '') + T[t].name, html: `<svg viewBox="0 0 44 30" aria-hidden="true">${PIC[t](c)}</svg><span>${SHORT[t]}</span>` });
          b.onclick = () => (tool && tool.t === t && (!c || tool.c === c) ? pick(null) : pick({ t, c, v: T[t].v }));
          palette.appendChild(b);
        });
      }
      function pick(q) {
        tool = q ? { t: q.t, c: q.c, v: q.v } : null; first = null; sel = null;
        drawPalette(); drawPanel(true); drawParts();
        say(!q ? 'Nothing in hand.' : T[q.t].ends ? 'Click a hole for ' + (T[q.t].polar ? 'the ' + T[q.t].polar[0] : 'the first end') + ' of the ' + BB.partName(tool).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()) + '.' : q.t === 'npn' || q.t === 'pot' ? 'Click the hole for its left pin.' : 'Click the column for its left pins. It sits across the center channel.');
      }
      function drawPanel(full) {
        if (map) return;
        const q = parts[sel] || tool;
        if (!q) { panel.hidden = true; panel.innerHTML = ''; return; }
        panel.hidden = false;
        if (full) {
          panel.innerHTML = '';
          const placed = !!parts[sel];
          panel.appendChild(h('div.bb-ptext', h('b', placed ? BB.partName(q) : 'In hand: ' + BB.partName(q)), h('span.bb-live')));
          const row = h('div.bb-pctl');
          if (T[q.t].vals) row.appendChild(EL.ui.select({ label: 'Value', options: T[q.t].vals.concat(T[q.t].vals.includes(q.v) ? [] : [q.v]).map((x) => [x, BB.valueText({ t: q.t, v: x })]), value: q.v, onChange: (x) => { if (placed) save(); q.v = Number(x); placed ? changed() : drawPanel(true); } }));
          if (q.t === 'led') row.appendChild(EL.ui.select({ label: 'Color', options: Object.keys(BB.LEDC).map((c) => [c, c]), value: q.c, onChange: (x) => { if (placed) save(); q.c = x; placed ? changed() : drawPanel(true); } }));
          if (placed) {
            if (q.t === 'pot') row.appendChild(EL.ui.slider({ label: 'Turn', min: 0, max: 1, step: 0.01, value: q.pos == null ? 0.5 : q.pos, fmt: (x) => Math.round(x * 100) + ' %', onInput: (x) => { q.pos = x; changed(true); } }));
            if (q.burnt) row.appendChild(EL.ui.button('Fit a new one', () => { q.burnt = false; changed(); say('New LED fitted.'); }, 'small primary'));
            if (T[q.t].ends && q.t !== 'wire' || q.t === 'npn') row.appendChild(EL.ui.button('Turn around', () => { save(); q.p.reverse(); changed(); }, 'small', 'repeat'));
            row.appendChild(EL.ui.button('Remove', () => remove(), 'small', 'trash'));
          }
          panel.appendChild(row);
        }
        const out = panel.querySelector('.bb-live');
        if (out && parts[sel]) {
          const N = (id) => BB.stripName(id);
          const where = q.p.length === 2 ? N(q.p[0]) + ' → ' + N(q.p[1]) : BB.PINS[q.t] && q.p.length === 3 ? q.p.map((id, i) => BB.PINS[q.t][i] + ' ' + id).join(', ') : q.t === 'btn' ? (q.on ? 'pressed' : 'open') + ', legs ' + q.p.join(', ') : 'pin 1 in ' + q.p[0];
          const I = cir.on ? cir.amps(q) : null;
          const dv = cir.on && q.p.length === 2 && q.t !== 'wire' ? cir.volt(cir.idx[cir.net(q.p[0])]) - cir.volt(cir.idx[cir.net(q.p[1])]) : null;
          const m = (x, u) => { const s = EL.util.fmt(Math.abs(x) < (u === 'A' ? 1e-7 : 1e-3) ? 0 : Math.abs(x), u, { notation: 'engineering' }); return s; };
          out.textContent = (q.burnt ? 'burned out · ' : '') + where + (dv != null ? ' · ' + m(dv, 'V') : '') + (I != null && q.t !== 'wire' ? ' · ' + m(I, 'A') : '') + (q.t === 'res' && I != null && I * I * q.v > 0.25 ? ' · ' + m(I * I * q.v, 'W') + ': too hot for a ¼ W part' : '');
        }
      }
      function drawHolds() {
        if (map) return;
        holds.innerHTML = '';
        const bs = parts.filter((q) => q.t === 'btn');
        holds.hidden = !bs.length;
        bs.forEach((q, i) => holds.appendChild(EL.ui.toggle({ label: 'Hold button' + (bs.length > 1 ? ' ' + 'ABCDEFGH'[i] : ''), value: q.hold, onChange: (x) => { q.hold = x; q.on = x; changed(); } })));
      }
      function remove() { if (parts[sel]) { save(); const q = parts.splice(sel, 1)[0]; sel = null; changed(); say(BB.partName(q) + ' removed.'); } }
      function live(force) { if (map) return; showLcd(); drawPanel(); if (force) glow(); ctx.emit(state()); }

      /* ---- placing ---- */
      function use(id) {
        if (!id) { if (!tool) { sel = null; drawParts(); drawPanel(true); } return; }
        if (map || !tool) { hover = id; drawNet(); say(BB.holeName(id) + ' is in ' + BB.stripName(id) + '.' + (map ? '' : ' Every lit hole is joined to it.')); return; }
        const t = T[tool.t], o = BB.HOLE[id];
        if (!t.ends) {
          const lastCol = BB.COLS - t.span + 1, c = Math.max(1, Math.min(lastCol, o.c));
          if (/^[rR]/.test(o.r)) return say('That part goes in the main area, not in a rail.', 'bad');
          const p = t.at(c, o.r);
          const hit = p.find((z) => taken(z));
          if (hit) return say('Hole ' + hit + ' is already in use. Choose another column.', 'bad');
          save(); parts.push(Object.assign({ p }, tool, tool.t === 'pot' ? { pos: 0.5 } : {})); done();
          return;
        }
        if (taken(id)) return say(BB.holeName(id) + ' is already in use: one lead per hole. Any free hole in the same strip is the same connection.', 'bad');
        if (!first) { first = id; drawParts(); say('First end in ' + BB.holeName(id) + '. Now click a hole for ' + (t.polar ? 'the ' + t.polar[1] : 'the other end') + '.'); return; }
        if (id === first) { first = null; drawParts(); return say('Start again: click a hole for the first end.'); }
        const L = Math.hypot(BB.HOLE[id].x - BB.HOLE[first].x, BB.HOLE[id].y - BB.HOLE[first].y) / 22;
        const max = { led: 6, res: 14, ldr: 9, cap: 8 }[tool.t];
        if (max && L > max) return say('Its leads aren’t that long. Choose a nearer hole, or use a jumper.', 'bad');
        const p = [first, id], sameStrip = BB.strip(p[0], split) === BB.strip(p[1], split);
        save(); parts.push(Object.assign({ p }, tool)); done(sameStrip && 'Both leads are in the same strip, so the metal joins them: this part does nothing there.');
      }
      function done(warn) {
        first = null; sel = parts.length - 1;
        const q = parts[sel];
        tool = null; hover = null;
        const was = status.className;
        changed(); void was;
        if (warn) say(warn, 'bad'); else if (!/bad|good/.test(status.className) || !on) say(BB.partName(q) + ' placed.');
      }

      /* ---- pointer and keyboard ---- */
      const pos = (e) => { const r = svg.getBoundingClientRect(); return { x: vb.x + ((e.clientX - r.left) / r.width) * vb.w, y: vb.y + ((e.clientY - r.top) / r.height) * vb.h }; };
      const press = (i, x) => { const q = parts[i]; if (q && (x || !q.hold)) { q.on = x; changed(true); drawPanel(); } };
      svg.addEventListener('pointerdown', (e) => {
        if (e.button) return;
        const p = pos(e), o = BB.nearest(p.x, p.y), el = e.target.closest ? e.target : null;
        if (map) return use(o && o.id);
        const pr = el.closest('.bb-probe'), end = el.closest('.bb-end'), cap = el.closest('.bb-cap'), part = el.closest('.g-parts .bb-part');
        if (pr) { drag = { kind: 'probe', k: pr.dataset.probe }; e.preventDefault(); }
        else if (tool) { use(o && o.id); return; }
        else if (el.closest('.bb-supply')) return power(!(on && !trip));
        else if (end) { drag = { kind: 'end', i: sel, k: Number(end.dataset.k), from: parts[sel].p.slice() }; e.preventDefault(); }
        else if (cap) { drag = { kind: 'press', i: Number(cap.dataset.btn) }; press(drag.i, true); e.preventDefault(); }
        else if (part) { sel = Number(part.dataset.i); drawParts(); drawPanel(true); say(BB.partName(parts[sel]) + ' selected.'); return; }
        else { sel = null; drawParts(); drawPanel(true); use(o && o.id); return; }
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      });
      svg.addEventListener('pointermove', (e) => {
        const p = pos(e), o = BB.nearest(p.x, p.y);
        if (drag && drag.kind === 'probe') { const g = svg.querySelector(`[data-probe="${drag.k}"]`); if (g) g.setAttribute('transform', `translate(${o ? o.x : p.x} ${o ? o.y : p.y})`); drag.at = o ? o.id : null; hover = drag.at; return drawNet(); }
        if (drag && drag.kind === 'end') {
          const q = parts[drag.i];
          if (!o || !q) return;
          let np = drag.from.slice();
          if (T[q.t].ends) np[drag.k] = o.id;
          else { const d = o.c - BB.HOLE[drag.from[0]].c, rowed = q.t === 'npn' || q.t === 'pot'; if (/^[rR]/.test(o.r) && rowed) return; np = drag.from.map((id) => (rowed ? o.r : BB.HOLE[id].r) + (BB.HOLE[id].c + d)); }
          if (np.some((id, k) => !BB.HOLE[id] || taken(id, { i: drag.i }) || np.indexOf(id) !== k)) return;
          if (np.join() !== q.p.join()) { if (!drag.saved) { save(); drag.saved = true; } q.p = np; hover = null; changed(true); drawGhost(); drawNet(); }
          return;
        }
        if (drag) return;
        const id = o ? o.id : null;
        if (id !== hover && e.pointerType !== 'touch') { hover = id; drawNet(); if (first) drawParts(); }
      });
      const up = () => {
        if (!drag) return;
        const d = drag; drag = null;
        if (d.kind === 'press') press(d.i, false);
        if (d.kind === 'probe') { if (d.at !== undefined) probes[d.k] = d.at; hover = null; drawNet(); drawInst(); check(); live(true); if (probes[d.k]) say((d.k === 'r' ? 'Red' : 'Black') + ' probe in ' + BB.holeName(probes[d.k]) + '. ' + reading().text); }
        if (d.kind === 'end') draw();
      };
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
      svg.addEventListener('pointerleave', () => { if (!drag && !map) { hover = null; drawNet(); } });
      svg.addEventListener('focus', drawParts);
      svg.addEventListener('blur', drawParts);
      svg.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (d) {
          e.preventDefault();
          const o = BB.HOLE[cursor], rows = ['rp', 'rn', ...'abcdefghij', 'Rp', 'Rn'];
          let c = o.c, r = rows.indexOf(o.r);
          for (let k = 0; k < 3; k++) { c = Math.max(1, Math.min(BB.COLS, c + d[0])); r = Math.max(0, Math.min(rows.length - 1, r + d[1])); if (BB.HOLE[rows[r] + c]) break; if (!d[0]) c--; }
          if (BB.HOLE[rows[r] + c]) cursor = rows[r] + c;
          hover = cursor; drawNet(); drawParts(); status.textContent = BB.holeName(cursor);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const i = parts.findIndex((q) => q.p.includes(cursor));
          if (!tool && !map && i >= 0) { sel = i; drawParts(); drawPanel(true); say(BB.partName(parts[i]) + ' selected.'); } else use(cursor);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && parts[sel]) { e.preventDefault(); remove(); }
        else if (e.key === 'Escape' && (tool || first || sel != null)) { e.stopPropagation(); pick(null); }
      });

      /* ---- state for labs ---- */
      function state() {
        const L = cir.on ? cir.leds() : [], r = map ? {} : reading();
        const N = cir.net;
        return { on: on && !trip, v, trip, light, split, nParts: parts.length, nLit: L.filter(isLit).length, leds: L.map(mA), Iled: L.length ? mA(L[0]) : 0, Isup: mA(cir.I || 0), burnt: parts.some((q) => q.burnt), pressed: parts.filter((q) => q.t === 'btn' && q.on).length, blinks, floating: cir.floating,
          meter, V: r.V == null ? null : r.V, ohms: r.ohms == null ? null : r.ohms, onOut: [probes.r, probes.b].some((id) => id && N(id) === N('a10')), project: mode === 'build' ? project.id : null, step, built, fault: mode === 'fix' ? fault.id : null, fixed };
      }
      function set(s) {
        if (s.clear) { parts = []; sel = null; }
        if (s.project) { mode = 'build'; load('build', BB.PROJECTS.find((q) => q.id === s.project)); }
        if (s.fault) { mode = 'fix'; load('fix', BB.FAULTS.find((q) => q.id === s.fault)); }
        if (s.parts) { save(); parts = clone(s.parts); sel = null; }
        if (s.add) { save(); s.add.forEach((q) => { parts = parts.filter((z) => !z.p.some((id) => q.p.includes(id))); parts.push(...clone([q])); }); }
        if (s.v) { v = s.v; if (cV) cV.input.value = String(v); }
        if (s.split != null) split = s.split;
        if (s.light != null) { light = s.light; if (cLight) cLight.set ? cLight.set(light) : (cLight.input.value = light); }
        if (s.meter) { meter = s.meter; if (cMeter && cMeter.set) cMeter.set(meter); }
        if (s.probes) probes = Object.assign({ r: null, b: null }, s.probes);
        if (s.xray != null) { xray = s.xray; cX.set(xray); }
        if (s.hold) parts.filter((q) => q.t === 'btn').forEach((q, i) => { q.hold = q.on = !!s.hold[i]; });
        if (s.on != null) { on = s.on; trip = false; tripT = 0; blinks = 0; if (on) cir.mem.clear(); }
        changed();
      }

      if (mode === 'fix') load('fix', fault); else if (mode === 'build') { if (params.parts) { changed(); drawCard(); } else load('build', project); } else { drawCard(); changed(); say(map ? 'Point at a hole or tap it: every hole joined to it lights up.' : parts.length ? 'Click a part to inspect it, or choose one below to add it.' : 'Choose a part below, then click a hole for each lead.'); }
      return { state, set };
    },
  });
})();
