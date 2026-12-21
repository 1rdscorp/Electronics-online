/* Digital → Finite state machines: the hidden process inside an FSM (fsm-inside) and the
 * Moore/Mealy sequence-detector bench (moore-mealy-detector). Uses EL.fsmKit, EL.blocksKit. */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const F = EL.fsmKit;
  const { h } = EL.util;

  /* =====================================================================
   * fsm-inside — block diagram + state diagram + timing, edge by edge
   * ===================================================================== */
  const INSIDE_PRESETS = {
    edge: { title: 'Rising-edge detector', moore: F.presets.edgeMoore, mealy: F.presets.edgeMealy },
    spike: { title: 'Spike detector (010)', moore: () => F.detector('010', 'moore'), mealy: () => F.detector('010', 'mealy') },
  };

  EL.sim('fsm-inside', {
    title: 'Inside a state machine: logic, register and diagram',
    kind: 'animation',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'The hidden process of a clocked state machine: the next-state logic picks the next state, the state register takes it at the clock edge, the output logic follows — while a token walks the state diagram and the timing diagram scrolls. Switch between **Moore** and **Mealy**.',
    howto:
      '* The **next-state logic** keeps computing where the machine should go next from the present state and the input x. The dashed orange arrow in the state diagram is that choice.\n' +
      '* At each **rising clock edge** the **state register** copies the next state; the token travels along the arrow that was taken.\n' +
      '* **Moore:** the output logic sees only the state, so z changes just after a clock edge. **Mealy:** it also sees x, so z can change between edges, as soon as x does.\n' +
      '* Turn *auto input* off to set x yourself, and *auto clock* off to clock with the button.',
    defaults: { preset: 'edge', kind: 'moore' },
    create(root, params, ctx) {
      const RATE = 0.5; // clock cycles per second at 1× speed
      const TCQ = 0.07, TNS = 0.12, TOUT = 0.1;
      let presetId = INSIDE_PRESETS[params.preset] ? params.preset : 'edge';
      let kind = params.kind === 'mealy' ? 'mealy' : 'moore';
      let autoClock = true, autoX = true;
      let m, s, x, z, dval, now, nextEdge, lastEdge, cycles, Q, H, busyNS, busyOut, taken, flash, plan, rng, lastNote, blip;
      const say = K.narrator(ctx);

      function at(t, fn, auto) {
        let i = Q.length;
        while (i > 0 && Q[i - 1].t > t) i--;
        Q.splice(i, 0, { t, fn, auto: !!auto });
      }
      function outOf(st, xi) {
        return m.step(st, xi).o[0];
      }
      function reset() {
        m = INSIDE_PRESETS[presetId][kind]();
        s = 0;
        x = 0;
        z = outOf(0, 0);
        dval = m.step(0, 0).n;
        now = 0;
        nextEdge = 1;
        lastEdge = -10;
        cycles = 0;
        Q = [];
        H = { clk: K.hist(0), x: K.hist(0), s: K.hist(0), z: K.hist(z) };
        busyNS = [-1, -1];
        busyOut = [-1, -1];
        taken = null;
        flash = -10;
        plan = [];
        blip = null;
        lastNote = { kind: 'start', t: 0 };
        rng = mulberry(presetId === 'edge' ? 9 : 13);
        planCycle(0);
        L = null;
        // start with a few cycles already on the logic analyzer
        if (autoX && autoClock) advance(6.55);
      }
      /* small deterministic random generator so every run looks the same at first */
      function mulberry(a) {
        return () => {
          a |= 0;
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      /** Schedule the automatic input changes for the cycle that starts at time t0. */
      function planCycle(t0) {
        if (!autoX) return;
        if (presetId === 'spike') {
          if (!plan.length) {
            const chunks = ['010', '0110', '01010', '1', '0', '0100', '110', '10', '0010'];
            plan = chunks[Math.floor(rng() * chunks.length)].split('').map(Number);
          }
          const b = plan.shift();
          at(t0 + 0.42, () => setX(b, 'auto'), true);
        } else {
          if (!plan.length) {
            // a press: x high for a few cycles, sometimes only a blip between two edges
            const r = rng();
            if (r < 0.18) plan = ['blip', 'stay', 'stay'];
            else {
              const hi = 1 + Math.floor(rng() * 3), lo = 2 + Math.floor(rng() * 2);
              plan = ['rise'].concat(Array(hi - 1).fill('stay'), ['fall'], Array(lo - 1).fill('stay'));
            }
          }
          const p = plan.shift();
          const u = 0.3 + rng() * 0.35;
          if (p === 'rise') at(t0 + u, () => setX(1, 'auto'), true);
          else if (p === 'fall') at(t0 + u, () => setX(0, 'auto'), true);
          else if (p === 'blip') {
            at(t0 + 0.32, () => setX(1, 'auto'), true);
            at(t0 + 0.62, () => setX(0, 'auto'), true);
          }
        }
      }
      function setX(v, src) {
        v = v ? 1 : 0;
        if (v === x) return;
        x = v;
        K.push(H.x, now, x);
        busyNS = [now, now + TNS];
        at(now + TNS, () => (dval = m.step(s, x).n));
        if (kind === 'mealy') {
          busyOut = [now, now + TOUT];
          at(now + TOUT, () => {
            z = outOf(s, x);
            K.push(H.z, now, z);
          });
        }
        if (v === 1) blip = { t: now, edgeBefore: lastEdge };
        else if (blip && blip.edgeBefore === lastEdge) lastNote = { kind: 'blip', t: now };
        if (lastNote.kind !== 'blip' || now - lastNote.t > 0.05) lastNote = { kind: 'x', t: now, v, src };
        if (src !== 'auto') xSeg && xSeg.set(String(x));
      }
      function edge() {
        const from = s;
        const to = dval; // what the next-state logic presents at the edge
        lastEdge = now;
        cycles++;
        flash = now;
        K.push(H.clk, now, 1);
        at(now + 0.5, () => K.push(H.clk, now, 0));
        at(now + TCQ, () => {
          s = to;
          K.push(H.s, now, s);
          taken = { from, to, t0: now };
          busyNS = [now, now + TNS];
          busyOut = [now, now + TOUT];
          at(now + TNS, () => (dval = m.step(s, x).n));
          at(now + TOUT, () => {
            z = outOf(s, x);
            K.push(H.z, now, z);
          });
        });
        lastNote = { kind: 'edge', t: now, from, to };
        planCycle(now);
      }
      function advance(t1) {
        for (let guard = 0; guard < 400; guard++) {
          let tn = Infinity, what = null;
          if (Q.length && Q[0].t <= t1) {
            tn = Q[0].t;
            what = 'q';
          }
          if (autoClock && nextEdge <= t1 && nextEdge < tn) {
            tn = nextEdge;
            what = 'edge';
          }
          if (!what) break;
          now = Math.max(now, tn);
          if (what === 'q') Q.shift().fn();
          else {
            edge();
            nextEdge += 1;
          }
        }
        now = Math.max(now, t1);
      }

      /* ---------------- layout ---------------- */
      const BD = { W: 540, H: 236 };
      const narrow = (w) => w < 700;
      const waveH = 128;
      const heightFor = (w) => {
        if (narrow(w)) {
          const s1 = Math.min(1, (w - 12) / BD.W);
          return BD.H * s1 + 210 + waveH + 22;
        }
        const s1 = Math.min(1.1, (w * 0.57) / BD.W);
        return Math.max(BD.H * s1 + 12, 250) + waveH + 18;
      };
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null;
      function layout() {
        const nar = narrow(c.W);
        let s1, ox, oy, dia;
        if (nar) {
          s1 = Math.min(1, (c.W - 12) / BD.W);
          ox = (c.W - BD.W * s1) / 2;
          oy = 4;
          dia = { x: 6, y: oy + BD.H * s1 + 6, w: c.W - 12, h: 200 };
        } else {
          s1 = Math.min(1.1, (c.W * 0.57) / BD.W);
          ox = 6;
          oy = 6;
          const dx = ox + BD.W * s1 + 10;
          dia = { x: dx, y: 6, w: c.W - dx - 6, h: Math.max(BD.H * s1, 244) };
        }
        const P = (px, py) => [ox + px * s1, oy + py * s1];
        // state diagram layout inside dia
        const lay = layoutFor(m);
        const r = Math.max(17, Math.min(26, dia.w / (m.S * 3.3), dia.h / 6.5));
        const pos = lay.pos.map(([u, v]) => [dia.x + 10 + u * (dia.w - 20), dia.y + 18 + v * (dia.h - 30)]);
        L = { nar, s: s1, P, dia, DL: { pos, r, edges: lay.edges, initial: lay.initial, size: r < 21 ? 11 : 12, stateSize: r < 21 ? 11.5 : null }, wave: { x: 6, y: c.H - waveH - 6, w: c.W - 12, h: waveH } };
      }
      function layoutFor(mm) {
        const lay = F.rowLayout(mm);
        if (mm.id === 'edge-moore') {
          lay.pos = [[0.14, 0.62], [0.5, 0.28], [0.86, 0.62]];
          lay.initial = -Math.PI * 0.72;
          lay.edges = { '0>0': { loop: Math.PI * 0.8 }, '0>1': { bend: -0.12, labelSide: -1 }, '1>0': { bend: -0.12 }, '1>2': { bend: -0.12 }, '2>0': { bend: -0.18 }, '2>2': { loop: Math.PI * 0.25 } };
        } else if (mm.id === 'edge-mealy') {
          lay.pos = [[0.25, 0.52], [0.75, 0.52]];
          lay.initial = Math.PI / 2;
          lay.edges = { '0>0': { loop: Math.PI }, '0>1': { bend: -0.25 }, '1>0': { bend: -0.25 }, '1>1': { loop: 0 } };
        } else {
          lay.pos = lay.pos.map(([u]) => [u, 0.4]);
        }
        return lay;
      }

      /* ---------------- drawing ---------------- */
      function box(t, x0, y0, w, hh, title, sub, busy, o = {}) {
        const { P, s: sc } = L;
        const [bx, by] = P(x0, y0);
        const bw = w * sc, bh = hh * sc;
        const on = busy >= 0 && busy < 1;
        g.save();
        if (on) {
          g.shadowColor = t.glow;
          g.shadowBlur = 16;
        }
        K.panel(g, bx, by, bw, bh, { r: 9, fill: on ? K.rgba(t.glow, t.dark ? 0.22 : 0.3) : o.fill || t.panel, stroke: o.stroke || t.ink, lw: 2 });
        g.restore();
        D.label(g, title, bx + bw / 2, by + 13 * sc, { align: 'center', size: 12 * Math.max(0.85, sc), bold: true, color: o.titleColor || t.ink });
        if (sub) D.label(g, sub, bx + bw / 2, by + 28 * sc, { align: 'center', size: 10.5 * Math.max(0.85, sc), color: t.muted });
        if (on) K.ring(g, bx + bw - 10, by + 10, 5, busy);
        return { x: bx, y: by, w: bw, h: bh };
      }
      function bus(t, pts, label, o = {}) {
        const { P, s: sc } = L;
        const sp = pts.map(([a, b]) => P(a, b));
        g.save();
        g.strokeStyle = o.color || t.digital;
        g.lineWidth = o.width || 4;
        g.lineJoin = 'round';
        if (o.dash) g.setLineDash(o.dash);
        g.beginPath();
        sp.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
        g.restore();
        const n = sp.length;
        if (o.arrow !== false) D.arrow(g, sp[n - 2][0], sp[n - 2][1], sp[n - 1][0], sp[n - 1][1], { color: o.color || t.digital, width: 0.01, head: 9 });
        if (label) {
          const lp = o.labelAt ? P(o.labelAt[0], o.labelAt[1]) : [(sp[0][0] + sp[1][0]) / 2, sp[0][1] - 12];
          D.label(g, label, lp[0], lp[1], { align: 'center', size: 11 * Math.max(0.85, sc), bold: true, mono: true, color: o.labelColor || o.color || t.digital, bg: K.rgba(t.simBg, 0.9), pad: 2 });
        }
      }

      const loop = ctx.loop((dt) => {
        advance(now + dt * RATE);
        draw();
      });
      function draw() {
        const t = ctx.theme();
        c.clear();
        if (!L || L.key !== c.W + 'x' + c.H + m.id) {
          layout();
          L.key = c.W + 'x' + c.H + m.id;
        }
        const { P, s: sc } = L;
        const busyF = (b) => (now >= b[0] && now < b[1] ? (now - b[0]) / (b[1] - b[0]) : -1);
        const nb = m.nff;
        const code = (v) => F.bin(v, nb);
        // --- wires first
        const xCol = K.lc(x);
        // x pad → next-state logic
        K.wire(g, [P(40, 78), P(92, 78)], x);
        D.arrow(g, ...P(84, 78), ...P(92, 78), { color: xCol, width: 0.01, head: 8 });
        if (kind === 'mealy') {
          K.wire(g, [P(60, 78), P(60, 24), P(452, 24), P(452, 50)], x);
          D.arrow(g, ...P(452, 40), ...P(452, 50), { color: xCol, width: 0.01, head: 8 });
          D.dot(g, ...P(60, 78), 3.5, xCol);
        }
        // D bus (next state) → register
        bus(t, [[212, 92], [262, 92]], 'D=' + code(dval), { color: t.warn, labelAt: [237, 74] });
        // Q bus → output logic, and feedback to the next-state logic
        bus(t, [[356, 92], [402, 92]], 'Q=' + code(s), { labelAt: [380, 74] });
        bus(t, [[378, 92], [378, 206], [74, 206], [74, 120], [92, 120]], '', {});
        D.dot(g, ...P(378, 92), 4, t.digital);
        D.label(g, 'present state fed back', ...P(226, 220), { align: 'center', size: 10.5 * Math.max(0.85, sc), color: t.muted });
        // output z
        K.wire(g, [P(500, 92), P(522, 92)], z);
        // clock into the register
        const clkV = K.at(H.clk, now);
        K.wire(g, [P(309, 186), P(309, 150)], clkV);
        // --- boxes
        box(t, 92, 50, 120, 100, 'Next-state', 'logic', busyF(busyNS), { titleColor: t.warn });
        const fl = Math.max(0, 1 - (now - flash) / 0.35);
        const rg = box(t, 262, 50, 94, 100, 'State', 'register', -1, { stroke: fl > 0 ? t.accent : t.ink, fill: fl > 0 ? K.rgba(t.accent, 0.12 + 0.2 * fl) : t.panel });
        box(t, 402, 50, 98, 100, 'Output', 'logic', busyF(busyOut), { titleColor: t.good });
        // contents: next-state logic shows where it points
        D.label(g, '→ ' + m.name(dval), ...P(152, 104), { align: 'center', size: 13.5 * Math.max(0.85, sc), bold: true, color: t.warn });
        D.label(g, 'f(state, x)', ...P(152, 128), { align: 'center', size: 10.5 * Math.max(0.85, sc), mono: true, color: t.muted });
        // register bits
        for (let b = 0; b < nb; b++) {
          const bit = (s >> (nb - 1 - b)) & 1;
          const cx = 309 + (b - (nb - 1) / 2) * 28;
          K.pad(g, ...P(cx, 98), '', bit, { size: 22 * Math.max(0.8, sc), fs: 13 * Math.max(0.85, sc) });
          D.label(g, 'Q' + F.sub(nb - 1 - b), ...P(cx, 119), { align: 'center', size: 10 * Math.max(0.85, sc), color: t.muted });
        }
        D.label(g, m.name(s), rg.x + rg.w / 2, rg.y + rg.h - 17 * sc, { align: 'center', size: 12 * Math.max(0.85, sc), bold: true, color: t.accent }); // above the clock triangle
        // clock triangle on the register's bottom edge
        g.save();
        g.strokeStyle = t.ink;
        g.lineWidth = 1.6;
        g.beginPath();
        const [tx, ty] = P(309, 150);
        g.moveTo(tx - 7 * sc, ty);
        g.lineTo(tx, ty - 9 * sc);
        g.lineTo(tx + 7 * sc, ty);
        g.stroke();
        g.restore();
        K.pad(g, ...P(309, 190), 'CLK', clkV, { size: 20 * Math.max(0.8, sc), fs: 12 * Math.max(0.85, sc), side: 'left', labelSize: 12 * Math.max(0.85, sc) });
        // output logic contents
        D.label(g, kind === 'moore' ? 'f(state)' : 'f(state, x)', ...P(451, 128), { align: 'center', size: 10.5 * Math.max(0.85, sc), mono: true, color: t.muted });
        D.label(g, 'z = ' + z, ...P(451, 104), { align: 'center', size: 13.5 * Math.max(0.85, sc), bold: true, color: z ? t.high : t.muted });
        // pads
        K.pad(g, ...P(30, 78), 'x', x, { size: 22 * Math.max(0.8, sc), fs: 13 * Math.max(0.85, sc), side: 'above', labelSize: 13 * Math.max(0.85, sc) });
        K.pad(g, ...P(530, 92), '', z, { size: 20 * Math.max(0.8, sc), fs: 12 * Math.max(0.85, sc) });
        D.label(g, 'z', ...P(530, 70), { align: 'center', size: 13 * Math.max(0.85, sc), bold: true });
        D.label(g, kind === 'moore' ? 'MOORE' : 'MEALY', ...P(8, 230), { size: 11 * Math.max(0.85, sc), bold: true, color: t.muted });
        // --- state diagram
        const dia = L.dia;
        K.panel(g, dia.x, dia.y, dia.w, dia.h, { r: 10, fill: K.rgba(t.panel, t.dark ? 0.35 : 0.45) });
        D.label(g, 'State diagram', dia.x + 10, dia.y + 12, { size: 11, bold: true, color: t.muted });
        const tk = taken ? { from: taken.from, to: taken.to, t: (now - taken.t0) / 0.4 } : null;
        const showPend = !(tk && tk.t < 1);
        F.diagram(g, m, L.DL, { active: s, pending: showPend ? { from: s, to: dval } : null, taken: tk });
        // --- timing
        const span = L.nar ? 6 : 9;
        K.wave(g, L.wave, [
          { name: 'CLK', H: H.clk, color: t.muted },
          { name: 'x', H: H.x, color: t.analog },
          { name: 'state', H: H.s, color: t.accent, bus: true, fmt: (v) => m.name(v) },
          { name: 'z', H: H.z, color: t.good },
        ], { t0: now - span, t1: now + 0.35, now, grid: 1, labelW: 50 });
        // readouts + narration
        roS.set(m.name(s) + ' (' + code(s) + ')');
        roX.set(String(x));
        roZ.set(String(z));
        roN.set(m.name(dval));
        narrate();
        ctx.emit(state());
      }
      function narrate() {
        const st = m.name(s), nx = m.name(dval);
        let md;
        const age = now - lastNote.t;
        if (lastNote.kind === 'edge' && age < 0.6) {
          md = '**Clock edge.** The state register copies the next state the logic was offering: **' + m.name(lastNote.from) + ' → ' + m.name(lastNote.to) + '**. The token follows that arrow. ' +
            (kind === 'moore' ? 'A moment later the output logic sees the new state and sets **z = ' + outOf(lastNote.to, 0) + '** — in a Moore machine the output can only change now, just after an edge.' : 'The output logic now combines the new state with x, so z = ' + z + '.');
        } else if (lastNote.kind === 'blip' && age < 1.2) {
          md = '**x went 1 and back to 0 between two edges.** The register never saw it, so the state did not change. ' +
            (kind === 'mealy' ? 'But the Mealy output logic looks at x directly, so **z copied the blip** as a short pulse — a Mealy output can glitch whenever its inputs do.' : 'The Moore output ignored it completely: it only depends on the state.');
        } else if (lastNote.kind === 'x' && age < 0.7) {
          md = '**x changed to ' + lastNote.v + '** between clock edges. The next-state logic recomputes at once and now points to **' + nx + '** (dashed arrow), but the register keeps **' + st + '** until the next rising edge. ' +
            (kind === 'mealy' ? 'The Mealy output logic sees x too: **z = ' + z + ' now**, without waiting for the clock.' : 'The Moore output stays at z = ' + z + ': it does not look at x.');
        } else {
          md = 'The register holds **' + st + '**' + (kind === 'moore' ? ' and the output logic decodes it: z = ' + z + '.' : '; with x = ' + x + ' the output logic gives z = ' + z + '.') +
            ' The next-state logic already points to **' + nx + '** — that is where the machine goes at the next rising edge' + (nx === st ? ' (it stays put).' : '.');
        }
        say(md);
      }
      function state() {
        return {
          preset: presetId, kind, state: m.name(s), stateIdx: s, code: F.bin(s, m.nff), x, z, next: m.name(dval),
          cycles, autoClock, autoX, time: now,
        };
      }
      function kick() {
        if (loop.running) return;
        if (EL.settings.get('motion') === 'reduced') {
          advance(now + 0.6);
          loop.redraw();
        } else loop.play();
      }

      /* ---------------- controls ---------------- */
      const roS = ctx.readout('State');
      const roX = ctx.readout('x');
      const roZ = ctx.readout('z', { color: 'var(--good)' });
      const roN = ctx.readout('Next state');
      ctx.playbar(loop, { reset: () => { reset(); loop.redraw(); } });
      const kindSeg = ctx.segmented({
        label: 'Machine type',
        options: [['moore', 'Moore'], ['mealy', 'Mealy']],
        value: kind,
        onChange: (v) => { kind = v; reset(); loop.redraw(); },
      });
      const preSel = ctx.select({
        label: 'Machine',
        options: Object.keys(INSIDE_PRESETS).map((k) => [k, INSIDE_PRESETS[k].title]),
        value: presetId,
        onChange: (v) => { presetId = v; reset(); loop.redraw(); },
      });
      const grp = ctx.group('Input and clock');
      const autoXTog = ctx.toggle({ label: 'auto input', value: autoX, group: grp, onChange: (v) => setAutoX(v) });
      const xSeg = ctx.segmented({ label: 'x', options: [['0', '0'], ['1', '1']], value: '0', group: grp, onChange: (v) => { setAutoX(false); setX(Number(v), 'user'); kick(); } });
      const autoCTog = ctx.toggle({ label: 'auto clock', value: autoClock, group: grp, onChange: (v) => setAutoClock(v) });
      ctx.button('Clock edge ↑', () => { setAutoClock(false); advance(now); edge(); kick(); loop.redraw(); }, 'small primary', null, grp);
      function setAutoX(v) {
        autoX = !!v;
        autoXTog.input.checked = autoX;
        if (!autoX) {
          Q = Q.filter((e) => !e.auto);
          plan = [];
        }
      }
      function setAutoClock(v) {
        autoClock = !!v;
        autoCTog.input.checked = autoClock;
        if (autoClock) nextEdge = Math.max(lastEdge + 1, now + 0.3);
      }
      reset();
      return {
        state,
        set(p) {
          if (p.preset && INSIDE_PRESETS[p.preset]) { presetId = p.preset; preSel.input.value = p.preset; reset(); }
          if (p.kind) { kind = p.kind === 'mealy' ? 'mealy' : 'moore'; kindSeg.set(kind); reset(); }
          if (p.reset) reset();
          if (p.autoX != null) setAutoX(p.autoX);
          if (p.autoClock != null) setAutoClock(p.autoClock);
          if (p.x != null) { setAutoX(false); advance(now); setX(p.x, 'user'); advance(now + 0.3); }
          if (p.edge) { setAutoClock(false); advance(now); edge(); advance(now + 0.5); }
          loop.redraw();
        },
      };
    },
  });

  /* =====================================================================
   * moore-mealy-detector — the same sequence detector as Moore and as Mealy
   * ===================================================================== */
  const PATTERNS = ['010', '101', '110', '0110', '1011'];

  EL.sim('moore-mealy-detector', {
    title: 'Sequence detector: Moore and Mealy side by side',
    kind: 'bench',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'One input stream drives two overlapping sequence detectors at once — a Moore machine and a Mealy machine. Clock bits in by hand, type a sequence or let it run, and compare states, outputs and the one-cycle lag.',
    howto:
      '* Set the input **x** with the 0/1 buttons, then press **Clock ↑**: both machines take one step. Change x between edges and watch the **Mealy** output react at once while the **Moore** output waits for the clock.\n' +
      '* The strip under the diagrams lists every clock cycle: the input bit, the Mealy output during that cycle and the Moore output during that cycle. A detection shows up **one cycle later** in the Moore row.\n' +
      '* **Auto run** feeds one bit per clock — random bits, or the sequence you type (for example `0101001010`).\n' +
      '* Detections are counted at the clock edge: the Mealy machine when its output is 1 just before the edge, the Moore machine when it enters its final state.',
    defaults: { pattern: '010' },
    create(root, params, ctx) {
      F.css();
      const RATE = 0.8; // cycles per second in auto run
      const TCQ = 0.05, TOUT = 0.08;
      let pattern = PATTERNS.includes(String(params.pattern)) ? String(params.pattern) : '010';
      let mo, me, sMo, sMe, x, now, te, cycles, H, cyc, detMo, detMe, auto = false, source = 'random', typed = '0101001010', queue = [], pendX, msg = '', lastDetMo = -1, lastDetMe = -1, finished = false;
      const say = K.narrator(ctx);

      function reset() {
        mo = F.detector(pattern, 'moore');
        me = F.detector(pattern, 'mealy');
        sMo = 0;
        sMe = 0;
        x = 0;
        now = 0.12;
        te = 0;
        cycles = 0;
        detMo = 0;
        detMe = 0;
        lastDetMo = lastDetMe = -1;
        cyc = [];
        queue = [];
        pendX = false;
        finished = false;
        H = { clk: K.hist(0), x: K.hist(0), sMo: K.hist(0), zMo: K.hist(0), sMe: K.hist(0), zMe: K.hist(me.step(0, 0).o[0]) };
        layoutKey = '';
        msg = 'Both machines start in **S0**. Set x and press **Clock ↑**, or switch on auto run.';
      }
      const zMoOf = (st) => mo.step(st, 0).o[0];
      const zMeOf = (st, xi) => me.step(st, xi).o[0];

      /** Change x at time t (between edges). */
      function setX(v, t) {
        v = v ? 1 : 0;
        if (v === x) return;
        x = v;
        K.push(H.x, t, x);
        K.push(H.zMe, t + TOUT, zMeOf(sMe, x));
      }
      /** Rising clock edge at time t. */
      function edge(t) {
        const zMe = zMeOf(sMe, x);
        const zMoDuring = zMoOf(sMo);
        const nMo = mo.step(sMo, x).n, nMe = me.step(sMe, x).n;
        cycles++;
        cyc.push({ x, zMe, zMo: zMoDuring });
        if (zMe) { detMe++; lastDetMe = cycles; }
        sMo = nMo;
        sMe = nMe;
        if (zMoOf(sMo)) { detMo++; lastDetMo = cycles; }
        K.push(H.clk, t, 1);
        K.push(H.clk, t + 0.5, 0);
        K.push(H.sMo, t + TCQ, sMo);
        K.push(H.sMe, t + TCQ, sMe);
        K.push(H.zMo, t + TCQ + TOUT, zMoOf(sMo));
        K.push(H.zMe, t + TCQ + TOUT, zMeOf(sMe, x));
        te = t;
        if (zMe && zMoOf(sMo)) msg = '**Pattern ' + pattern + ' found!** The Mealy output was 1 during the cycle in which the last bit arrived; the Moore machine has just entered **' + mo.name(sMo) + '**, so its output is 1 during the **next** cycle.';
        else if (zMoOf(sMo)) msg = 'Moore machine in **' + mo.name(sMo) + '**: z = 1 for this whole cycle.';
        else msg = 'Clock edge ' + cycles + ': x = ' + cyc[cyc.length - 1].x + ' was taken. Moore → **' + mo.name(sMo) + '**, Mealy → **' + me.name(sMe) + '**.';
      }
      /* manual stepping: time only moves when you act */
      function manualX(v) {
        if ((v ? 1 : 0) === x) return;
        const t = Math.min(te + 0.9, Math.max(now + 0.12, te + 0.35));
        setX(v, t);
        now = t + TOUT + 0.02;
        msg = 'x = ' + x + ' between edges. The **Mealy** output responds at once: z = ' + zMeOf(sMe, x) + '. The Moore output keeps z = ' + zMoOf(sMo) + ' until the state changes.';
      }
      function manualClock() {
        const t = Math.max(te + 1, now + 0.05);
        edge(t);
        now = t + TCQ + TOUT + 0.04;
      }
      function nextBit() {
        if (source === 'typed') {
          if (!queue.length) return null;
          return queue.shift();
        }
        return Math.random() < 0.5 ? 1 : 0;
      }
      function advance(t1) {
        for (let guard = 0; guard < 200; guard++) {
          const tx = te + 0.4, tE = te + 1;
          if (!pendX && tx <= t1) {
            pendX = true;
            const b = nextBit();
            if (b == null) {
              auto = false;
              autoTog.input.checked = false;
              finished = true;
              msg = 'The typed sequence is finished: ' + cycles + ' clock edges, Moore found ' + detMo + ', Mealy found ' + detMe + '.';
              now = Math.max(now, tx);
              return;
            }
            setX(b, tx);
            continue;
          }
          if (tE <= t1) {
            edge(tE);
            pendX = false;
            continue;
          }
          break;
        }
        now = Math.max(now, t1);
      }
      function feed(bits) {
        String(bits).replace(/[^01]/g, '').split('').forEach((b) => {
          const t = Math.max(te + 0.4, now);
          setX(Number(b), t);
          edge(te + 1);
        });
        now = te + TCQ + TOUT + 0.04;
        pendX = false;
      }

      /* ---------------- layout ---------------- */
      const narrow = (w) => w < 700;
      const stripH = 86, waveH = 150;
      const diaH = (w) => (narrow(w) ? 180 : 224);
      const heightFor = (w) => (narrow(w) ? 2 * diaH(w) + 10 : diaH(w)) + stripH + waveH + 26;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      let L = null, layoutKey = '';
      function panelLayout(m, box) {
        const lay = F.rowLayout(m);
        const r = Math.max(15, Math.min(24, box.w / (m.S * 3.2)));
        // states at most 150 px apart (on a very wide panel the long back arrows would dip below it),
        // and low enough for the self-loop labels to stay clear of the panel title
        const iw = Math.min(box.w - 16, m.S * 150);
        const pos = lay.pos.map(([u]) => [box.x + (box.w - iw) / 2 + u * iw, box.y + 44 + r * 2.35]);
        return { pos, r, edges: lay.edges, size: r < 19 ? 10.5 : 11.5, stateSize: r < 19 ? 10.5 : null };
      }
      function layout() {
        const nar = narrow(c.W);
        const dh = diaH(c.W);
        let bMo, bMe;
        if (nar) {
          bMo = { x: 6, y: 6, w: c.W - 12, h: dh };
          bMe = { x: 6, y: 6 + dh + 6, w: c.W - 12, h: dh };
        } else {
          const w = (c.W - 18) / 2;
          bMo = { x: 6, y: 6, w, h: dh };
          bMe = { x: 12 + w, y: 6, w, h: dh };
        }
        const sy = bMe.y + dh + 8;
        L = { nar, bMo, bMe, dMo: panelLayout(mo, bMo), dMe: panelLayout(me, bMe), strip: { x: 6, y: sy, w: c.W - 12, h: stripH }, wave: { x: 6, y: c.H - waveH - 6, w: c.W - 12, h: waveH } };
      }

      function drawPanel(t, b, m, d, st, z, det, title, col) {
        K.panel(g, b.x, b.y, b.w, b.h, { r: 10, fill: K.rgba(t.panel, t.dark ? 0.35 : 0.45) });
        D.label(g, title, b.x + 10, b.y + 13, { size: 12, bold: true, color: col });
        const right = 'state ' + m.name(st) + '   z = ' + z + '   found: ' + det;
        D.label(g, right, b.x + b.w - 10, b.y + 13, { size: 11.5, bold: true, mono: true, align: 'right', color: z ? t.good : t.muted });
        F.diagram(g, m, d, { active: st, pending: { from: st, to: m.step(st, x).n } });
      }
      function drawStrip(t) {
        const r = L.strip;
        K.panel(g, r.x, r.y, r.w, r.h, { r: 8, fill: K.rgba(t.panel, t.dark ? 0.55 : 0.6) });
        const lw = 78;
        const cw = 26;
        const n = Math.max(1, Math.floor((r.w - lw - 10) / cw));
        const rows = [['input x', (cc) => cc.x, t.analog], ['Mealy z', (cc) => cc.zMe, t.field], ['Moore z', (cc) => cc.zMo, t.good]];
        const cur = { x, zMe: zMeOf(sMe, x), zMo: zMoOf(sMo), cur: true };
        const list = cyc.concat([cur]).slice(-n);
        const first = cycles + 1 - (list.length - 1);
        const rh = (r.h - 18) / 3;
        D.label(g, 'cycle', r.x + 8, r.y + 10, { size: 10.5, color: t.muted });
        list.forEach((cc, k) => {
          const xx = r.x + lw + k * cw + cw / 2;
          D.label(g, String(first + k), xx, r.y + 10, { size: 9.5, align: 'center', mono: true, color: t.muted });
          if (cc.cur) {
            g.save();
            g.fillStyle = K.rgba(t.accent, t.dark ? 0.2 : 0.1);
            D.roundRect(g, xx - cw / 2 + 1, r.y + 2, cw - 2, r.h - 4, 5);
            g.fill();
            g.restore();
          }
        });
        rows.forEach(([name, f, col], ri) => {
          const yy = r.y + 18 + ri * rh + rh / 2;
          D.label(g, name, r.x + 8, yy, { size: 11.5, bold: true, color: col });
          list.forEach((cc, k) => {
            const v = f(cc);
            const xx = r.x + lw + k * cw + cw / 2;
            if (v && ri > 0) {
              g.save();
              g.fillStyle = K.rgba(col, t.dark ? 0.3 : 0.18);
              D.roundRect(g, xx - 10, yy - 9, 20, 18, 5);
              g.fill();
              g.restore();
            }
            D.label(g, String(v), xx, yy + 0.5, { size: 12.5, align: 'center', mono: true, bold: !!v, color: v ? (ri ? col : t.ink) : t.muted });
          });
        });
      }

      const loop = ctx.loop((dt) => {
        if (auto) advance(now + dt * RATE);
        draw();
      });
      function draw() {
        const t = ctx.theme();
        c.clear();
        const key = c.W + 'x' + c.H + pattern;
        if (key !== layoutKey || !L) {
          layoutKey = key;
          layout();
        }
        drawPanel(t, L.bMo, mo, L.dMo, sMo, zMoOf(sMo), detMo, 'MOORE (' + mo.S + ' states)', t.good);
        drawPanel(t, L.bMe, me, L.dMe, sMe, zMeOf(sMe, x), detMe, 'MEALY (' + me.S + ' states)', t.field);
        drawStrip(t);
        const span = L.nar ? 7 : 12;
        K.wave(g, L.wave, [
          { name: 'CLK', H: H.clk, color: t.muted },
          { name: 'x', H: H.x, color: t.analog },
          { name: 'Moore', H: H.sMo, color: t.good, bus: true, fmt: (v) => 'S' + v },
          { name: 'z', H: H.zMo, color: t.good },
          { name: 'Mealy', H: H.sMe, color: t.field, bus: true, fmt: (v) => 'S' + v },
          { name: 'z', H: H.zMe, color: t.field },
        ], { t0: now - span, t1: now + 0.6, now, grid: 1, labelW: 56 });
        roMo.set(mo.name(sMo) + ' / ' + zMoOf(sMo));
        roMe.set(me.name(sMe) + ' / ' + zMeOf(sMe, x));
        roD.set(detMo + ' / ' + detMe);
        roC.set(String(cycles));
        say(msg);
        ctx.emit(state());
      }
      function state() {
        return {
          pattern, x, cycles, mooreState: mo.name(sMo), mealyState: me.name(sMe), mooreIdx: sMo, mealyIdx: sMe,
          zMoore: zMoOf(sMo), zMealy: zMeOf(sMe, x), detMoore: detMo, detMealy: detMe, lastDetMoore: lastDetMo, lastDetMealy: lastDetMe,
          auto, source, typed, remaining: queue.length, finished,
          inputs: cyc.map((cc) => cc.x).join(''), mooreOut: cyc.map((cc) => cc.zMo).join(''), mealyOut: cyc.map((cc) => cc.zMe).join(''),
          mooreStates: mo.S, mealyStates: me.S,
        };
      }

      /* ---------------- controls ---------------- */
      const roMo = ctx.readout('Moore state / z', { color: 'var(--good)' });
      const roMe = ctx.readout('Mealy state / z');
      const roD = ctx.readout('Found (Moore / Mealy)');
      const roC = ctx.readout('Clock edges');
      const patSel = ctx.select({
        label: 'Pattern to detect',
        options: PATTERNS.map((p) => [p, p]),
        value: pattern,
        onChange: (v) => { pattern = v; reset(); loop.redraw(); },
      });
      const gIn = ctx.group('Step by hand');
      const xSeg = ctx.segmented({ label: 'x', options: [['0', '0'], ['1', '1']], value: '0', group: gIn, onChange: (v) => { setAuto(false); manualX(Number(v)); loop.redraw(); } });
      ctx.button('Clock ↑', () => { setAuto(false); manualClock(); loop.redraw(); }, 'small primary', null, gIn);
      ctx.button('Reset', () => { setAuto(false); reset(); xSeg.set('0'); loop.redraw(); }, 'small ghost', 'reset', gIn);
      const gA = ctx.group('Auto run');
      const autoTog = ctx.toggle({ label: 'auto run', value: false, group: gA, onChange: (v) => setAuto(v) });
      const srcSeg = ctx.segmented({ label: 'bits', options: [['random', 'random'], ['typed', 'typed']], value: source, group: gA, onChange: (v) => { source = v; if (v === 'typed') loadTyped(); } });
      const tIn = h('input', { type: 'text', value: typed, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Typed input sequence', placeholder: 'e.g. 0101001010' });
      const tWrap = h('label.fsm-typed', 'typed sequence', tIn);
      gA.appendChild(tWrap);
      tIn.addEventListener('input', () => {
        const ok = /^[01\s]*$/.test(tIn.value);
        tIn.classList.toggle('bad', !ok);
        if (ok) typed = tIn.value.replace(/\s/g, '');
      });
      tIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { source = 'typed'; srcSeg.set('typed'); loadTyped(); setAuto(true); } });
      function loadTyped() {
        queue = typed.split('').map(Number);
        finished = false;
      }
      function setAuto(v) {
        auto = !!v;
        autoTog.input.checked = auto;
        if (auto) {
          if (source === 'typed' && !queue.length) loadTyped();
          finished = false;
          if (!loop.running) loop.play();
        }
      }

      reset();
      return {
        state,
        set(p) {
          if (p.pattern && PATTERNS.includes(String(p.pattern))) { pattern = String(p.pattern); patSel.input.value = pattern; reset(); }
          if (p.reset) { setAuto(false); reset(); xSeg.set('0'); }
          if (p.typed != null) { typed = String(p.typed).replace(/[^01]/g, ''); tIn.value = typed; }
          if (p.source) { source = p.source === 'typed' ? 'typed' : 'random'; srcSeg.set(source); if (source === 'typed') loadTyped(); }
          if (p.feed != null) { setAuto(false); feed(p.feed); xSeg.set(String(x)); }
          if (p.x != null) { setAuto(false); manualX(p.x ? 1 : 0); xSeg.set(String(x)); }
          if (p.clock) { setAuto(false); for (let k = 0; k < p.clock; k++) manualClock(); }
          if (p.auto != null) setAuto(p.auto);
          loop.redraw();
        },
      };
    },
  });
})();
