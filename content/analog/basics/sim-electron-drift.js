/* Electricity Fundamentals — animation: free electrons drifting through a copper lattice. */
EL.sim('electron-drift', {
  title: 'Inside a copper wire: random motion and drift',
  kind: 'animation',
  category: 'analog',
  subcategory: 'basics',
  description: 'Free electrons dart about among the fixed copper ions. Apply a voltage and a slow drift appears on top of the random motion — that drift is the current.',
  howto:
    'Start at **0 V** and watch the dashed counting line: electrons cross both ways and the net count hovers around zero. ' +
    'Raise the voltage: every path still zig-zags, but each bends slightly toward the **+ end** between collisions, and the count climbs steadily. ' +
    'Turn on **Hot wire** to make the ions vibrate harder — collisions become more frequent and the drift slows, which is why a metal’s resistance rises with temperature. ' +
    'The drift is exaggerated enormously so you can see it; the real numbers are in the narration. ' +
    'The per-second count and the drift figure are **averages** over the last seconds, because the random motion makes any single moment jumpy: after a change, give them ten to twenty seconds to settle before you compare.',
  defaults: { V: 1.5, hot: false, trace: true },
  create(root, params, ctx) {
    const K = EL.basicsKit;
    const D = EL.draw;
    const c = ctx.canvas({ aspect: 16 / 9, minHeight: 330, maxHeight: 470 });
    const g = c.g;
    const VMAX = 3;
    let V = Math.max(0, Math.min(VMAX, Number(params.V) || 0));
    let hot = !!params.hot;
    let trace = params.trace !== false;

    /* ---------------- geometry ---------------- */
    let R = null; // region of the magnified wire
    let ions = [];
    let el = [];
    let gateLog = [];
    let netCount = 0;
    let driftAvg = 0;
    let speedAvg = 1;
    let flashes = [];
    let trail = [];
    let loopPhase = 0;
    let simT = 0;
    let tMark = 0; // simT when the voltage or the temperature last changed: the averages start again from there
    const RATE_WIN = 20; // seconds of crossings behind the "per second" figure (5 s was too jumpy to compare hot with cold)
    function mark() {
      tMark = simT;
      gateLog = [];
    }

    function region() {
      const W = c.W, H = c.H;
      const narrow = W < 560;
      const top = narrow ? 60 : 66;
      const bottom = H - (narrow ? 106 : 112);
      return { x: 18, y: top, w: W - 36, h: Math.max(110, bottom - top), narrow };
    }
    function lattice() {
      const s = Math.max(34, Math.min(58, R.h / 3.6));
      const sy = s * 0.866;
      const rows = Math.max(2, Math.floor((R.h - s * 0.3) / sy));
      const cols = Math.max(4, Math.floor(R.w / s));
      const oy = (R.h - (rows - 1) * sy) / 2;
      const ox = (R.w - (cols - 1) * s - s / 2) / 2;
      return { s, sy, rows, cols, ox, oy, ionR: s * 0.2, sc: s / 46 };
    }
    let L = null;

    function build() {
      R = region();
      L = lattice();
      ions = [];
      for (let j = 0; j < L.rows; j++) {
        for (let i = 0; i < L.cols; i++) {
          ions.push({ i, j, px: Math.random() * 6.28, py: Math.random() * 6.28, hit: 0 });
        }
      }
      const n = Math.max(28, Math.min(92, Math.round(L.rows * L.cols * 1.05)));
      el = [];
      for (let k = 0; k < n; k++) el.push(newElectron(Math.random() * R.w, Math.random() * R.h));
      el.forEach((e) => pushOut(e));
      trail = [];
      gateLog = [];
      netCount = 0;
      flashes = [];
    }
    function vth() {
      return 150 * L.sc * (hot ? 1.22 : 1);
    }
    function newElectron(x, y) {
      const a = Math.random() * Math.PI * 2;
      const sp = vth() * (0.7 + Math.random() * 0.6);
      return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp };
    }
    function ionPos(ion, t) {
      const amp = (hot ? 3.4 : 1.2) * L.sc;
      const w = hot ? 31 : 19;
      const x = L.ox + ion.i * L.s + (ion.j % 2 ? L.s / 2 : 0) + Math.sin(t * w + ion.px) * amp;
      const y = L.oy + ion.j * L.sy + Math.sin(t * w * 1.13 + ion.py) * amp;
      return [x, y];
    }
    function nearIons(x, y) {
      const out = [];
      const j0 = Math.round((y - L.oy) / L.sy);
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        if (j < 0 || j >= L.rows) continue;
        const i0 = Math.round((x - L.ox - (j % 2 ? L.s / 2 : 0)) / L.s);
        for (let i = i0 - 1; i <= i0 + 1; i++) {
          if (i < 0 || i >= L.cols) continue;
          out.push(ions[j * L.cols + i]);
        }
      }
      return out;
    }
    function pushOut(e) {
      const rc = L.ionR + 3.5 * L.sc;
      nearIons(e.x, e.y).forEach((ion) => {
        const [ix, iy] = ionPos(ion, simT);
        const dx = e.x - ix, dy = e.y - iy;
        const d = Math.hypot(dx, dy) || 1;
        if (d < rc) {
          e.x = ix + (dx / d) * (rc + 0.5);
          e.y = iy + (dy / d) * (rc + 0.5);
        }
      });
    }
    function scatter(e, nx, ny) {
      // random new direction (biased away from the ion if a normal is given), thermal speed
      let a = Math.random() * Math.PI * 2;
      let ux = Math.cos(a), uy = Math.sin(a);
      if (nx != null && ux * nx + uy * ny < 0) {
        ux = -ux;
        uy = -uy;
      }
      const sp = vth() * (0.7 + Math.random() * 0.6);
      e.vx = ux * sp;
      e.vy = uy * sp;
    }

    /* ---------------- physics step ---------------- */
    function step(dt) {
      const acc = (V / VMAX) * 125 * L.sc; // push toward the + end (−x)
      const rc = L.ionR + 3.5 * L.sc + (hot ? 1.8 * L.sc : 0);
      const pRand = (hot ? 1.5 : 0.55) * dt;
      const vmax = vth() * 2.4;
      const gx = R.w / 2;
      el.forEach((e, k) => {
        e.vx -= acc * dt;
        const ox = e.x;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        // walls (insulation)
        if (e.y < 3) { e.y = 3; e.vy = Math.abs(e.vy); }
        if (e.y > R.h - 3) { e.y = R.h - 3; e.vy = -Math.abs(e.vy); }
        // counting line
        if (ox > gx && e.x <= gx) { netCount++; gateLog.push([simT, 1]); }
        else if (ox < gx && e.x >= gx) { netCount--; gateLog.push([simT, -1]); }
        // wrap around: electrons leaving at the + end are replaced at the − end (the circuit is a loop)
        let wrapped = false;
        if (e.x < 0) { e.x += R.w; wrapped = true; }
        else if (e.x > R.w) { e.x -= R.w; wrapped = true; }
        if (wrapped && k === 0) trail.push(null);
        // collisions with the vibrating ions
        for (const ion of nearIons(e.x, e.y)) {
          const [ix, iy] = ionPos(ion, simT);
          const dx = e.x - ix, dy = e.y - iy;
          const d = Math.hypot(dx, dy);
          if (d < rc && dx * e.vx + dy * e.vy < 0) {
            const nx = dx / (d || 1), ny = dy / (d || 1);
            e.x = ix + nx * (rc + 0.3);
            e.y = iy + ny * (rc + 0.3);
            scatter(e, nx, ny);
            ion.hit = Math.min(1, ion.hit + 0.22 + (V / VMAX) * 0.5);
            if (flashes.length < 70) flashes.push({ x: ix + nx * L.ionR, y: iy + ny * L.ionR, age: 0 });
            break;
          }
        }
        if (Math.random() < pRand || Math.hypot(e.vx, e.vy) > vmax) scatter(e);
      });
      ions.forEach((ion) => (ion.hit = Math.max(0, ion.hit - dt * 3)));
      flashes.forEach((f) => (f.age += dt));
      flashes = flashes.filter((f) => f.age < 0.35);
      // averages
      let sx = 0, sp = 0;
      el.forEach((e) => { sx += e.vx; sp += Math.hypot(e.vx, e.vy); });
      // quick to follow just after a change, then slow enough to read: at any one moment the drift is as noisy as it is large
      const k = 1 - Math.exp(-dt / Math.max(0.4, Math.min(8, simT - tMark)));
      driftAvg += (-sx / el.length - driftAvg) * k;
      speedAvg += (sp / el.length - speedAvg) * k;
      while (gateLog.length && simT - gateLog[0][0] >= RATE_WIN) gateLog.shift();
      // tracked electron
      if (trace) {
        trail.push([el[0].x, el[0].y]);
        if (trail.length > 520) trail.shift();
      }
    }

    /* ---------------- drawing ---------------- */
    function draw() {
      const T = ctx.theme();
      const W = c.W, H = c.H;
      c.clear();
      const X = (x) => R.x + x;
      const Y = (y) => R.y + y;
      const flow = ctx.flow();

      // title + legend
      D.label(g, 'Copper wire, cut open and magnified', R.x, 18, { size: 13, bold: true, color: T.ink });
      D.label(g, 'atoms not to scale', R.x, 35, { size: 11, color: T.muted });
      if (!R.narrow) {
        const lx = W - 18;
        D.label(g, 'free electron', lx, 18, { align: 'right', size: 11.5, color: T.muted });
        drawElectron(T, lx - 82, 18, 3.6, false);
        D.label(g, 'copper ion (fixed)', lx, 36, { align: 'right', size: 11.5, color: T.muted });
        drawIon(T, lx - 116, 36, 7, 0);
      }

      // current direction banner
      const ay = R.y - 12;
      const cx = R.x + R.w / 2;
      if (V > 0) {
        const len = Math.min(150, R.w * 0.22);
        const col = flow > 0 ? T.analog : T.electron;
        const dir = flow > 0 ? 1 : -1; // conventional left→right, electrons right→left
        const txt = flow > 0 ? 'conventional current I' : 'electron flow';
        g.font = '600 12px ' + T.font;
        const tw = g.measureText(txt).width;
        const total = len + 10 + tw;
        const x0 = Math.max(R.x, Math.min(W - 18 - total, cx - total / 2));
        D.arrow(g, dir > 0 ? x0 : x0 + len, ay, dir > 0 ? x0 + len : x0, ay, { color: col, width: 2.5, head: 10 });
        D.label(g, txt, x0 + len + 10, ay, { size: 12, bold: true, color: col });
      } else {
        D.label(g, 'no voltage → no net current', cx, ay, { align: 'center', size: 12, color: T.muted });
      }

      // insulation and conductor
      const ins = 7;
      g.save();
      g.fillStyle = K.rgba(T.muted, T.dark ? 0.28 : 0.22);
      D.roundRect(g, R.x - 4, R.y - ins, R.w + 8, R.h + ins * 2, 10);
      g.fill();
      g.fillStyle = T.simBg;
      g.fillRect(R.x, R.y, R.w, R.h);
      g.fillStyle = K.rgba(T.copper, T.dark ? 0.13 : 0.1);
      g.fillRect(R.x, R.y, R.w, R.h);
      g.restore();

      // terminals
      g.save();
      g.fillStyle = K.rgba(T.pos, 0.18);
      g.fillRect(R.x - 4, R.y, 6, R.h);
      g.fillStyle = K.rgba(T.neg, 0.18);
      g.fillRect(R.x + R.w - 2, R.y, 6, R.h);
      g.restore();
      D.label(g, '+ end', R.x + 6, R.y + R.h + 16, { size: 11.5, bold: true, color: T.pos });
      D.label(g, '− end', R.x + R.w - 6, R.y + R.h + 16, { align: 'right', size: 11.5, bold: true, color: T.neg });

      g.save();
      g.beginPath();
      g.rect(R.x, R.y, R.w, R.h);
      g.clip();
      // ions
      ions.forEach((ion) => {
        const [x, y] = ionPos(ion, simT);
        drawIon(T, X(x), Y(y), L.ionR, ion.hit);
      });
      // collision flashes
      flashes.forEach((f) => {
        const a = 1 - f.age / 0.35;
        g.strokeStyle = K.rgba(T.glow, 0.85 * a);
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(X(f.x), Y(f.y), 2 + f.age * 26, 0, Math.PI * 2);
        g.stroke();
      });
      // counting line
      g.setLineDash([5, 5]);
      g.strokeStyle = K.rgba(T.ink, 0.45);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(X(R.w / 2) + 0.5, R.y);
      g.lineTo(X(R.w / 2) + 0.5, R.y + R.h);
      g.stroke();
      g.setLineDash([]);
      // trail of the tracked electron
      if (trace && trail.length > 1) {
        g.lineWidth = 2;
        g.lineCap = 'round';
        let prev = null;
        trail.forEach((p, i) => {
          if (!p) { prev = null; return; }
          if (prev) {
            g.strokeStyle = K.rgba(T.warn, 0.12 + 0.8 * (i / trail.length));
            g.beginPath();
            g.moveTo(X(prev[0]), Y(prev[1]));
            g.lineTo(X(p[0]), Y(p[1]));
            g.stroke();
          }
          prev = p;
        });
      }
      // electrons
      el.forEach((e, k) => {
        if (k === 0 && trace) return;
        drawElectron(T, X(e.x), Y(e.y), 3.7 * Math.max(0.85, L.sc), false);
      });
      if (trace) drawElectron(T, X(el[0].x), Y(el[0].y), 5.2 * Math.max(0.85, L.sc), true);
      g.restore();
      D.label(g, 'counting line', X(R.w / 2), R.y + R.h + 16, { align: 'center', size: 11, color: T.muted });

      drawCircuit(T, W, H);
    }

    function drawIon(T, x, y, r, hit) {
      if (hit > 0.02) {
        const gr = g.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4);
        gr.addColorStop(0, K.rgba(T.glow, 0.45 * hit));
        gr.addColorStop(1, K.rgba(T.glow, 0));
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r * 2.4, 0, Math.PI * 2);
        g.fill();
      }
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
      gr.addColorStop(0, K.mix(T.copper, '#ffffff', 0.45));
      gr.addColorStop(1, T.copper);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = T.simBg;
      g.lineWidth = Math.max(1.4, r * 0.2);
      g.beginPath();
      g.moveTo(x - r * 0.45, y);
      g.lineTo(x + r * 0.45, y);
      g.moveTo(x, y - r * 0.45);
      g.lineTo(x, y + r * 0.45);
      g.stroke();
    }
    function drawElectron(T, x, y, r, tracked) {
      if (tracked) {
        g.fillStyle = K.rgba(T.warn, 0.28);
        g.beginPath();
        g.arc(x, y, r * 2, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = tracked ? T.warn : T.electron;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = T.simBg;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x - r * 0.55, y);
      g.lineTo(x + r * 0.55, y);
      g.stroke();
    }

    function drawCircuit(T, W, H) {
      // small schematic: the magnified segment is part of a loop with a cell
      const top = R.y + R.h + 34;
      const bot = H - 16;
      const lw = Math.min(250, W * (R.narrow ? 0.62 : 0.34));
      const lx0 = W / 2 - lw / 2, lx1 = W / 2 + lw / 2;
      const ly0 = top + 4, ly1 = bot - 6;
      const bx = W / 2;
      // zoom guides
      const s0 = lx0 + lw * 0.3, s1 = lx0 + lw * 0.7;
      g.save();
      g.setLineDash([3, 4]);
      g.strokeStyle = K.rgba(T.muted, 0.6);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(s0, ly0); g.lineTo(R.x, R.y + R.h + ins());
      g.moveTo(s1, ly0); g.lineTo(R.x + R.w, R.y + R.h + ins());
      g.stroke();
      g.restore();
      const path = [[bx - 12, ly1], [lx0, ly1], [lx0, ly0], [lx1, ly0], [lx1, ly1], [bx + 12, ly1]];
      D.wire(g, [[bx - 12, ly1], [lx0, ly1], [lx0, ly0], [s0, ly0]], { width: 2 });
      D.wire(g, [[s1, ly0], [lx1, ly0], [lx1, ly1], [bx + 12, ly1]], { width: 2 });
      // the magnified sample: to the meter it is the load, so the cell's whole voltage is across it
      D.wire(g, [[s0, ly0], [s1, ly0]], { width: 5, color: T.copper, overlay: true });
      D.battery(g, bx - 12, ly1, bx + 12, ly1, {});
      D.label(g, ctx.fmt(V, 'V'), bx + 20, ly1 - 13, { size: 12, bold: true, mono: true, color: T.ink });
      if (V > 0) D.flow(g, path, loopPhase, { spacing: 18, r: 3 });
      // side gauges
      if (!R.narrow) {
        // speeds (left)
        const gx = 18, gw = Math.max(90, lx0 - 60);
        D.label(g, 'Average speeds in this animation', gx, top + 6, { size: 11.5, bold: true, color: T.muted });
        const full = gw;
        const ratio = Math.max(0, Math.min(1, driftAvg / Math.max(1, speedAvg)));
        bar(T, gx, top + 20, full, 'random', T.muted, 1);
        bar(T, gx, top + 42, full, 'drift', T.electron, ratio);
        // counter (right)
        const rx = W - 18;
        D.label(g, 'Net electrons across the line', rx, top + 6, { align: 'right', size: 11.5, bold: true, color: T.muted });
        D.label(g, (netCount > 0 ? '+' : '') + netCount, rx, top + 30, { align: 'right', size: 22, bold: true, mono: true, color: netCount > 0 ? T.electron : T.ink });
        D.label(g, 'average ' + rate().toFixed(1) + ' per second toward +', rx, top + 52, { align: 'right', size: 11, mono: true, color: T.muted });
      }
    }
    function ins() { return 7; }
    function bar(T, x, y, w, label, col, f) {
      g.fillStyle = K.rgba(T.muted, 0.16);
      D.roundRect(g, x + 46, y - 6, w - 46, 12, 6);
      g.fill();
      if (f > 0.003) {
        g.fillStyle = col;
        D.roundRect(g, x + 46, y - 6, Math.max(6, (w - 46) * f), 12, 6);
        g.fill();
      }
      D.label(g, label, x, y, { size: 11, color: T.muted });
    }
    function rate() {
      if (!gateLog.length) return 0;
      // net crossings per second since the last change, over at most the last RATE_WIN seconds
      const span = Math.min(RATE_WIN, Math.max(2, simT - tMark));
      return gateLog.reduce((a, x) => a + x[1], 0) / span;
    }

    /* ---------------- narration ---------------- */
    function narrate() {
      const flow = ctx.flow();
      let md;
      if (V <= 0) {
        md = '**No voltage.** The free electrons still race about at enormous speed, but in random directions — about as many cross the counting line to the left as to the right, so the **net current is zero**.';
      } else {
        md = '**' + ctx.fmt(V, 'V') + ' applied.** The electric field nudges every free electron toward the **+ end** between collisions, so each zig-zag path bends slightly that way. The slow net **drift** is the current. ' +
          'In a real wire the drift is tiny — about 0.07 mm per second for 1 A in a 1 mm² (about 17 AWG) copper wire, while the random motion is around a thousand kilometers per second — yet a lamp lights at once, because the push travels along the wire almost at the speed of light and starts every electron moving together.';
        md += flow > 0
          ? ' The arrow shows **conventional current**, + to − through the wire: the opposite way to the electrons.'
          : ' The arrow shows **electron flow**, − to + through the wire: the way the electrons actually drift.';
      }
      if (hot) md += ' **Hot wire:** the ions vibrate harder, collisions are more frequent and the drift is smaller for the same voltage — a metal’s resistance rises as it heats up.';
      ctx.note(md);
    }

    /* ---------------- controls ---------------- */
    const vSlider = ctx.slider({ label: 'Applied voltage', min: 0, max: VMAX, step: 0.1, value: V, unit: 'V', onInput: (v) => { V = v; mark(); narrate(); loop.redraw(); emit(); } });
    const hotTg = ctx.toggle({ label: 'Hot wire', value: hot, onChange: (v) => { hot = v; mark(); narrate(); loop.redraw(); emit(); } });
    ctx.toggle({ label: 'Follow one electron', value: trace, onChange: (v) => { trace = v; trail = []; loop.redraw(); } });
    const roNet = ctx.readout('Net crossings toward +', { color: 'var(--c-electron)' });
    const roDrift = ctx.readout('Drift ÷ random speed', { color: 'var(--c-electron)' });
    const roV = ctx.readout('Applied voltage');
    function emit() {
      ctx.emit({ V, hot, net: netCount });
    }

    build();
    c.onResize(() => {
      const old = R;
      const nr = region();
      if (!old || Math.abs(nr.w - old.w) > 1 || Math.abs(nr.h - old.h) > 1) {
        const fx = nr.w / old.w, fy = nr.h / old.h;
        R = nr;
        L = lattice();
        // keep electrons, rescale positions; rebuild the lattice for the new size
        const keepNet = netCount;
        ions = [];
        for (let j = 0; j < L.rows; j++) for (let i = 0; i < L.cols; i++) ions.push({ i, j, px: Math.random() * 6.28, py: Math.random() * 6.28, hit: 0 });
        el.forEach((e) => { e.x *= fx; e.y *= fy; });
        const want = Math.max(28, Math.min(92, Math.round(L.rows * L.cols * 1.05)));
        while (el.length < want) el.push(newElectron(Math.random() * R.w, Math.random() * R.h));
        if (el.length > want) el.length = want;
        el.forEach((e) => pushOut(e));
        trail = [];
        netCount = keepNet;
      }
    });

    // warm up so the first frame already shows a realistic spread
    for (let i = 0; i < 30; i++) { simT += 1 / 60; step(1 / 60); }
    netCount = 0;
    mark();
    trail = [];

    const loop = ctx.loop((dt) => {
      let left = dt;
      while (left > 1e-6) {
        const h = Math.min(0.012, left);
        simT += h;
        step(h);
        left -= h;
      }
      loopPhase += dt * (V / VMAX) * 46;
      draw();
      roNet.set((netCount > 0 ? '+' : '') + netCount + '  (avg ' + rate().toFixed(1) + '/s)');
      roDrift.set(V > 0 ? Math.max(0, Math.round((100 * driftAvg) / Math.max(1, speedAvg))) + ' %  (real: ~10⁻¹⁰)' : '≈ 0');
      roV.set(ctx.fmt(V, 'V') + (hot ? ', hot' : ''));
    });
    ctx.playbar(loop, {
      reset: () => {
        build();
        for (let i = 0; i < 30; i++) { simT += 1 / 60; step(1 / 60); }
        netCount = 0;
        mark();
        trail = [];
        driftAvg = 0;
      },
    });
    ctx.onSettings(narrate);
    narrate();
    emit();

    return {
      state: () => ({ V, hot, net: netCount }),
      set: (p) => {
        if (p.V != null) { V = Math.max(0, Math.min(VMAX, Number(p.V))); vSlider.set(V); }
        if (p.hot != null) { hot = !!p.hot; hotTg.input.checked = hot; }
        if (p.V != null || p.hot != null) mark();
        narrate();
        loop.redraw();
        emit();
      },
    };
  },
});
