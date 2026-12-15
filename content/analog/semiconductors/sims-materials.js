/* Semiconductor devices — animations of the material itself:
 *   silicon-lattice  covalent bonds, thermal pairs, doping, drift in a field
 *   pn-junction      depletion region, barrier potential, bias and current
 */

/* ======================================================================
 * silicon-lattice
 * Lattice positions are kept in "cell units" (an atom sits at i+0.5, j+0.5)
 * so the picture rescales cleanly when the window changes size.
 * ==================================================================== */
EL.sim('silicon-lattice', {
  title: 'Inside a silicon crystal',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Covalent bonds, heat-generated electron–hole pairs, N- and P-type doping, and how electrons and holes drift when a voltage is applied.',
  howto:
    '* **Pure** silicon: raise the temperature and watch bonds break into electron–hole pairs; lower it and the pairs recombine until none are left.\n' +
    '* **N-type**: phosphorus atoms (P) bring a fifth electron that is barely held — at room temperature it wanders off and leaves a fixed **+ ion**.\n' +
    '* **P-type**: boron atoms (B) have only three electrons, so one bond has a **hole**; a neighbouring electron soon fills it and the hole wanders off, leaving a fixed **− ion**.\n' +
    '* Switch on **Apply voltage**: electrons drift toward the + plate, holes hop toward the − plate. Watch a hole move — it is really a bond electron jumping the other way.\n\n' +
    'Real silicon has about 5 × 10²² atoms per cm³; at room temperature only about one bond in 10¹³ is broken and doping is typically one impurity atom per million or so. The animation exaggerates both so you can see them.',
  defaults: { mode: 'pure', temp: 300, field: false },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 560 ? 0.92 : 1.85; },
      maxHeight: 470,
      minHeight: 300,
    });
    const g = c.g;
    let mode = params.mode || 'pure';
    let temp = params.temp || 300;
    let field = !!params.field;

    // ---------------------------------------------------------- topology
    let cols = 0;
    const rows = 5;
    let atoms = [];
    let bonds = [];
    let electrons = [];
    let holes = [];
    let flashes = [];
    const acc = {};
    let stats = { gen: 0, rec: 0 };

    function build() {
      cols = c.W < 560 ? 7 : 10;
      atoms = [];
      bonds = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) atoms.push({ i, j, u: i + 0.5, v: j + 0.5, kind: 'si', ion: false, bonds: [], orbit: Math.random() * 6.28 });
      const at = (i, j) => (i >= 0 && i < cols && j >= 0 && j < rows ? j * cols + i : -1);
      const addBond = (u, v, horiz, a1, a2) => {
        const b = { u, v, horiz, a1, a2, slots: [1, 1], stub: a1 < 0 || a2 < 0, nb: [] };
        bonds.push(b);
        const k = bonds.length - 1;
        if (a1 >= 0) atoms[a1].bonds.push(k);
        if (a2 >= 0) atoms[a2].bonds.push(k);
      };
      for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) addBond(i + 1, j + 0.5, true, at(i, j), at(i + 1, j));
      for (let i = 0; i < cols; i++) for (let j = -1; j < rows; j++) addBond(i + 0.5, j + 1, false, at(i, j), at(i, j + 1));
      bonds.forEach((b, k) => {
        const set = new Set();
        [b.a1, b.a2].forEach((a) => a >= 0 && atoms[a].bonds.forEach((x) => x !== k && set.add(x)));
        b.nb = Array.from(set);
      });
      // dopant sites spread over the crystal
      const spots = cols >= 10 ? [[1, 1], [6, 0], [3, 3], [8, 3], [5, 2]] : [[1, 1], [5, 1], [3, 3], [6, 4]];
      if (mode !== 'pure') {
        spots.forEach(([i, j]) => {
          const a = atoms[at(i, j)];
          a.kind = mode === 'n' ? 'P' : 'B';
        });
      }
      electrons = [];
      holes = [];
      flashes = [];
      stats = { gen: 0, rec: 0 };
      // acceptors start with their own (bound) hole on one bond
      atoms.forEach((a) => {
        if (a.kind === 'B') {
          const bk = a.bonds[Math.floor(Math.random() * a.bonds.length)];
          const s = Math.random() < 0.5 ? 0 : 1;
          bonds[bk].slots[s] = 0;
          holes.push({ b: bk, s, bound: a, hop: null, target: false });
        }
      });
      // start near equilibrium so the first frame already means something
      const pairs = Math.round(ni());
      for (let k = 0; k < pairs; k++) generate(false);
    }

    // ------------------------------------------------------------- physics
    const nBonds = () => Math.max(1, bonds.filter((b) => !b.stub).length);
    const kr = () => 0.25 * (85 / nBonds());
    const G = () => 997 * Math.exp(-2210 / temp) * (nBonds() / 85); // pairs per second
    const ni = () => Math.sqrt(G() / kr());
    const kIon = () => 3 * Math.exp(-300 / temp); // dopant ionisation rate
    const kCap = () => 2.2 * Math.exp(-temp / 45); // capture back onto a dopant (freeze-out)
    const vth = () => Math.max(0.25, 0.85 * Math.sqrt(temp / 300)); // cells per second

    function slotPos(b, s) {
      const B = bonds[b];
      const d = 0.085;
      return B.horiz ? [B.u, B.v + (s ? d : -d)] : [B.u + (s ? d : -d), B.v];
    }
    const nearDopant = (B) => [B.a1, B.a2].some((a) => a >= 0 && atoms[a].kind !== 'si');

    function newElectron(u, v, speed) {
      const ang = Math.random() * Math.PI * 2;
      const sp = speed == null ? vth() : speed;
      const e = { u, v, vu: Math.cos(ang) * sp, vv: Math.sin(ang) * sp, target: null, age: 0 };
      electrons.push(e);
      return e;
    }

    function generate(flash = true) {
      // break a random full bond that is not touching a dopant
      for (let tries = 0; tries < 30; tries++) {
        const bk = Math.floor(Math.random() * bonds.length);
        const B = bonds[bk];
        if (B.stub || nearDopant(B) || B.slots[0] + B.slots[1] < 2) continue;
        const s = Math.random() < 0.5 ? 0 : 1;
        B.slots[s] = 0;
        holes.push({ b: bk, s, bound: null, hop: null, target: false });
        const [u, v] = slotPos(bk, s);
        newElectron(u + (B.horiz ? 0 : (s ? 0.18 : -0.18)), v + (B.horiz ? (s ? 0.18 : -0.18) : 0), vth() * 1.3);
        if (flash) flashes.push({ u, v, t: 0, kind: 'gen' });
        stats.gen++;
        return true;
      }
      return false;
    }

    function hopHole(h, toward) {
      // a neighbouring bond electron jumps into the hole: the hole moves to that bond
      const B = bonds[h.b];
      const opts = [];
      B.nb.forEach((nb) => {
        const N = bonds[nb];
        [0, 1].forEach((s) => {
          if (N.slots[s] !== 1) return;
          if (holes.some((o) => o.hop && o.hop.fb === nb && o.hop.fs === s)) return;
          if (toward === 'away' && h.bound && h.bound.bonds.includes(nb)) return;
          const du = N.u - B.u;
          const w = Math.exp((field ? 1.7 : 0) * du * 2);
          opts.push([nb, s, w]);
        });
      });
      if (!opts.length) return false;
      let tot = opts.reduce((a, o) => a + o[2], 0) * Math.random();
      let pick = opts[0];
      for (const o of opts) {
        tot -= o[2];
        if (tot <= 0) { pick = o; break; }
      }
      const [nb, s] = pick;
      bonds[nb].slots[s] = 0;
      bonds[h.b].slots[h.s] = 1;
      h.hop = { fb: h.b, fs: h.s, t: 0 };
      h.b = nb;
      h.s = s;
      return true;
    }

    function removeHole(h) {
      bonds[h.b].slots[h.s] = 1;
      holes.splice(holes.indexOf(h), 1);
      electrons.forEach((e) => e.target === h && (e.target = null));
    }

    function step(dt) {
      if (!dt) return;
      const umin = -0.15, umax = cols + 0.15, vmin = -0.1, vmax = rows + 0.1;
      // thermal generation
      const ng = K.events(acc, 'gen', G(), dt);
      for (let k = 0; k < ng && electrons.length < 46; k++) generate(true);
      // recombination (mass action): pick a hole, send the nearest free electron to it
      const freeH = holes.filter((h) => !h.bound && !h.target);
      const freeE = electrons.filter((e) => !e.target);
      const nr = K.events(acc, 'rec', kr() * freeE.length * freeH.length, dt);
      for (let k = 0; k < nr; k++) {
        const hs = holes.filter((h) => !h.bound && !h.target);
        const es = electrons.filter((e) => !e.target);
        if (!hs.length || !es.length) break;
        const h = hs[Math.floor(Math.random() * hs.length)];
        const [hu, hv] = slotPos(h.b, h.s);
        let best = null, bd = 1e9;
        es.forEach((e) => {
          const d = Math.hypot(e.u - hu, e.v - hv);
          if (d < bd) { bd = d; best = e; }
        });
        best.target = h;
        h.target = true;
      }
      // dopants: ionise and (when cold) capture
      atoms.forEach((a) => {
        if (a.kind === 'P') {
          a.orbit += dt * 2.4;
          if (!a.ion && Math.random() < kIon() * dt) {
            a.ion = true;
            const e = newElectron(a.u + Math.cos(a.orbit) * 0.32, a.v + Math.sin(a.orbit) * 0.32, vth() * 1.2);
            e.age = 0;
            flashes.push({ u: a.u, v: a.v, t: 0, kind: 'ion' });
          } else if (a.ion) {
            const cap = kCap();
            for (const e of electrons) {
              if (e.target) continue;
              if (Math.hypot(e.u - a.u, e.v - a.v) < 0.45 && Math.random() < cap * 6 * dt) {
                electrons.splice(electrons.indexOf(e), 1);
                a.ion = false;
                break;
              }
            }
          }
        } else if (a.kind === 'B') {
          const own = holes.find((h) => h.bound === a);
          if (own && !own.hop && Math.random() < kIon() * dt) {
            if (hopHole(own, 'away')) {
              own.bound = null;
              a.ion = true;
              flashes.push({ u: a.u, v: a.v, t: 0, kind: 'ion' });
            }
          } else if (!own && a.ion) {
            const cap = kCap();
            for (const h of holes) {
              if (h.bound || h.hop || h.target) continue;
              if (a.bonds.includes(h.b) && Math.random() < cap * 6 * dt) {
                h.bound = a;
                a.ion = false;
                break;
              }
            }
          }
        }
      });
      // holes hop from bond to bond
      const hr = 1.6 * Math.sqrt(temp / 300) + (field ? 0.9 : 0);
      holes.slice().forEach((h) => {
        if (h.hop) {
          h.hop.t += dt / 0.32;
          if (h.hop.t >= 1) h.hop = null;
          return;
        }
        if (h.bound) return;
        if (Math.random() < hr * dt) {
          const B = bonds[h.b];
          if (field && B.u >= cols - 0.01 && Math.random() < 0.6) {
            // leaves through the − plate; the + plate pulls an electron out of a bond on the left
            removeHole(h);
            const lefts = bonds.map((b, k) => [b, k]).filter(([b]) => b.horiz && b.u === 0 && b.slots[0] + b.slots[1] === 2);
            if (lefts.length) {
              const [, k] = lefts[Math.floor(Math.random() * lefts.length)];
              const s = Math.random() < 0.5 ? 0 : 1;
              bonds[k].slots[s] = 0;
              holes.push({ b: k, s, bound: null, hop: null, target: false });
            }
            return;
          }
          hopHole(h);
        }
      });
      // electrons wander, drift and recombine
      const vt = vth();
      for (let k = electrons.length - 1; k >= 0; k--) {
        const e = electrons[k];
        e.age += dt;
        if (e.target) {
          const h = e.target;
          if (!holes.includes(h)) { e.target = null; continue; }
          const [hu, hv] = slotPos(h.b, h.s);
          const d = Math.hypot(hu - e.u, hv - e.v);
          const sp = 2.4 * dt;
          if (d <= sp + 0.02) {
            flashes.push({ u: hu, v: hv, t: 0, kind: 'rec' });
            removeHole(h);
            electrons.splice(k, 1);
            stats.rec++;
            continue;
          }
          e.u += ((hu - e.u) / d) * sp;
          e.v += ((hv - e.v) / d) * sp;
          continue;
        }
        if (Math.random() < 2.6 * dt) {
          const ang = Math.random() * Math.PI * 2;
          const sp = vt * (0.6 + Math.random() * 0.8);
          e.vu = Math.cos(ang) * sp;
          e.vv = Math.sin(ang) * sp;
        }
        e.u += (e.vu - (field ? 1.1 : 0)) * dt;
        e.v += e.vv * dt;
        if (e.v < vmin) { e.v = vmin; e.vv = Math.abs(e.vv); }
        if (e.v > vmax) { e.v = vmax; e.vv = -Math.abs(e.vv); }
        if (e.u > umax) { e.u = umax; e.vu = -Math.abs(e.vu); }
        if (e.u < umin) {
          if (field) {
            // collected by the + plate; the − plate supplies one on the right
            e.u = umax - 0.02;
            e.v = vmin + Math.random() * (vmax - vmin);
          } else {
            e.u = umin;
            e.vu = Math.abs(e.vu);
          }
        }
      }
      flashes.forEach((f) => (f.t += dt / 0.6));
      flashes = flashes.filter((f) => f.t < 1);
    }

    // ------------------------------------------------------------- drawing
    function legendItems(T, r) {
      const items = [
        { label: 'bond: shared electron pair', icon: (gg, x, y) => { gg.strokeStyle = K.mix(T.silicon, T.ink, 0.4); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(x - 7, y - 3); gg.lineTo(x + 7, y - 3); gg.moveTo(x - 7, y + 3); gg.lineTo(x + 7, y + 3); gg.stroke(); K.electron(gg, x, y - 3, 2.2, T); K.electron(gg, x, y + 3, 2.2, T); } },
        { label: 'free electron', icon: (gg, x, y) => K.electron(gg, x, y, 5, T, { glow: 6 }) },
        { label: 'hole (missing electron)', icon: (gg, x, y) => K.hole(gg, x, y, 5, T) },
      ];
      if (mode === 'n') items.push({ label: 'donor ion (fixed +)', icon: (gg, x, y) => K.ion(gg, x, y, 10, 1, T) });
      if (mode === 'p') items.push({ label: 'acceptor ion (fixed −)', icon: (gg, x, y) => K.ion(gg, x, y, 10, -1, T) });
      return items;
    }

    function draw(T) {
      const W = c.W, H = c.H;
      c.clear();
      const narrow = W < 560;
      const items = legendItems(T);
      const legH = K.legend(g, items, 12, 0, W - 24, T, false);
      const top = 30;
      const plate = field ? 18 : 0;
      const area = { x: 10 + plate, y: top, w: W - 20 - plate * 2, h: H - top - legH - 14 };
      const sx = area.w / (cols + 0.3);
      const sy = area.h / (rows + 0.2);
      const X = (u) => area.x + (u + 0.15) * sx;
      const Y = (v) => area.y + (v + 0.1) * sy;
      const cell = Math.min(sx, sy);
      const ar = cell * 0.25;

      // crystal background
      g.save();
      D.roundRect(g, area.x, area.y, area.w, area.h, 10);
      g.fillStyle = K.rgba(T.silicon, T.dark ? 0.35 : 0.28);
      g.fill();
      g.clip();
      // bonds: two lines each
      const bondCol = K.mix(T.silicon, T.ink, T.dark ? 0.35 : 0.45);
      const dpx = 0.085 * cell;
      g.strokeStyle = bondCol;
      g.lineWidth = 1.1;
      g.beginPath();
      bonds.forEach((B) => {
        if (B.horiz) {
          const xa = B.a1 >= 0 ? X(atoms[B.a1].u) + ar : area.x;
          const xb = B.a2 >= 0 ? X(atoms[B.a2].u) - ar : area.x + area.w;
          for (const s of [-1, 1]) { g.moveTo(xa, Y(B.v) + s * dpx); g.lineTo(xb, Y(B.v) + s * dpx); }
        } else {
          const ya = B.a1 >= 0 ? Y(atoms[B.a1].v) + ar : area.y;
          const yb = B.a2 >= 0 ? Y(atoms[B.a2].v) - ar : area.y + area.h;
          for (const s of [-1, 1]) { g.moveTo(X(B.u) + s * dpx, ya); g.lineTo(X(B.u) + s * dpx, yb); }
        }
      });
      g.stroke();
      // atoms
      atoms.forEach((a) => {
        const x = X(a.u), y = Y(a.v);
        let fill = T.silicon, ring = K.mix(T.silicon, T.ink, 0.45), lab = 'Si';
        if (a.kind === 'P') { fill = K.mix(T.ntype, T.electron, 0.25); ring = T.electron; lab = 'P'; }
        if (a.kind === 'B') { fill = K.mix(T.ptype, T.hole, 0.2); ring = T.hole; lab = 'B'; }
        const gr = g.createRadialGradient(x - ar * 0.35, y - ar * 0.35, ar * 0.1, x, y, ar);
        gr.addColorStop(0, K.mix(fill, '#ffffff', T.dark ? 0.18 : 0.6));
        gr.addColorStop(1, fill);
        g.fillStyle = gr;
        g.strokeStyle = ring;
        g.lineWidth = a.kind === 'si' ? 1.2 : 2;
        g.beginPath();
        g.arc(x, y, ar, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        D.label(g, lab, x, y + 0.5, { align: 'center', size: Math.max(9, Math.min(13, ar * 0.85)), bold: true, color: T.ink });
        if (a.ion) {
          const bx = x + ar * 0.78, by = y - ar * 0.78;
          K.ion(g, bx, by, Math.max(9, ar * 0.62), a.kind === 'P' ? 1 : -1, T);
        }
        if (a.kind === 'P' && !a.ion) {
          // the loosely held fifth electron
          g.save();
          g.strokeStyle = K.rgba(T.electron, 0.55);
          g.setLineDash([3, 3]);
          g.lineWidth = 1;
          g.beginPath();
          g.arc(x, y, cell * 0.32, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          K.electron(g, x + Math.cos(a.orbit) * cell * 0.32, y + Math.sin(a.orbit) * cell * 0.32, Math.max(3.4, cell * 0.07), T, { glow: 6 });
        }
      });
      // bond electrons (skip slots that are mid-hop)
      const er = Math.max(2.2, cell * 0.05);
      const flying = new Set(holes.filter((h) => h.hop).map((h) => h.hop.fb + ':' + h.hop.fs));
      bonds.forEach((B, k) => {
        [0, 1].forEach((s) => {
          if (!B.slots[s] || flying.has(k + ':' + s)) return;
          const [u, v] = slotPos(k, s);
          K.electron(g, X(u), Y(v), er, T, { alpha: 0.9 });
        });
      });
      // holes (with the hopping electron going the other way)
      const hr = Math.max(3.6, cell * 0.085);
      holes.forEach((h) => {
        const [u, v] = slotPos(h.b, h.s);
        if (h.hop) {
          const t = Math.min(1, h.hop.t);
          const f = t * t * (3 - 2 * t);
          const [fu, fv] = slotPos(h.hop.fb, h.hop.fs);
          K.hole(g, X(fu + (u - fu) * f), Y(fv + (v - fv) * f), hr, T, { glow: 6 });
          K.electron(g, X(u + (fu - u) * f), Y(v + (fv - v) * f), er * 1.15, T);
        } else {
          K.hole(g, X(u), Y(v), hr, T, { glow: h.bound ? 0 : 6 });
          if (h.bound) {
            g.save();
            g.strokeStyle = K.rgba(T.hole, 0.5);
            g.setLineDash([2, 3]);
            g.beginPath();
            g.arc(X(h.bound.u), Y(h.bound.v), cell * 0.34, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
        }
      });
      // free electrons
      const fr = Math.max(4, cell * 0.085);
      electrons.forEach((e) => K.electron(g, X(e.u), Y(e.v), fr, T, { glow: 9 }));
      // flashes
      flashes.forEach((f) => K.flash(g, X(f.u), Y(f.v), f.t, T, f.kind === 'rec' ? T.glow : f.kind === 'ion' ? T.accent : T.warn));
      g.restore();
      g.save();
      D.roundRect(g, area.x, area.y, area.w, area.h, 10);
      g.strokeStyle = K.mix(T.silicon, T.ink, 0.3);
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();

      // field plates
      if (field) {
        const pl = (x, sign) => {
          const col = sign > 0 ? T.pos : T.neg;
          g.save();
          D.roundRect(g, x, area.y, 12, area.h, 3);
          g.fillStyle = K.rgba(col, 0.22);
          g.fill();
          g.strokeStyle = col;
          g.lineWidth = 1.5;
          g.stroke();
          g.restore();
          for (let k = 0; k < 4; k++) D.label(g, sign > 0 ? '+' : '−', x + 6, area.y + ((k + 0.5) * area.h) / 4, { align: 'center', bold: true, size: 14, color: col });
        };
        pl(area.x - 16, 1);
        pl(area.x + area.w + 4, -1);
      }
      // header
      const name = mode === 'pure' ? (narrow ? 'Pure Si (intrinsic)' : 'Pure silicon — intrinsic') : mode === 'n' ? (narrow ? 'N-type (Si + P)' : 'N-type — silicon doped with phosphorus') : narrow ? 'P-type (Si + B)' : 'P-type — silicon doped with boron';
      D.label(g, name, 12, 15, { size: 13, bold: true, color: mode === 'n' ? T.electron : mode === 'p' ? T.hole : T.ink });
      D.label(g, Math.round(temp) + ' K (' + Math.round(temp - 273) + ' °C)', W - 12, 15, { size: 12.5, align: 'right', mono: true, color: temp > 380 ? T.bad : temp < 150 ? T.electron : T.muted });
      if (field) {
        const ex = W / 2 + (narrow ? 40 : 60);
        D.arrow(g, ex - 26, 15, ex + 26, 15, { color: T.field, width: 2, head: 8 });
        D.label(g, 'E', ex - 38, 15, { size: 13, bold: true, color: T.field, align: 'center' });
      }
      K.legend(g, items, 12, H - legH - 6, W - 24, T, true);
    }

    // ---------------------------------------------------------- narration
    let noteKey = '';
    function narrate() {
      const band = temp < 130 ? 'cold' : temp < 250 ? 'cool' : temp <= 360 ? 'room' : 'hot';
      const key = mode + band + field;
      if (key === noteKey) return;
      noteKey = key;
      let md = '';
      if (mode === 'pure') {
        if (band === 'cold') md = '**Very cold pure silicon.** Every outer electron is locked into a covalent bond with a neighbour, so there are no free carriers — at this temperature silicon behaves almost like an insulator.';
        else md = '**Pure (intrinsic) silicon.** Heat makes the lattice vibrate, and now and then a bond breaks. Each break frees an electron **and** leaves a [[hole]] behind, so electrons and holes always come in equal numbers. Free electrons also fall back into holes (recombination). ' + (band === 'hot' ? 'Hot silicon has many more pairs — its resistance falls as temperature rises.' : 'Raise the temperature to see far more pairs.');
      } else if (mode === 'n') {
        md = band === 'cold'
          ? '**N-type, very cold.** Each phosphorus atom uses four of its five outer electrons in bonds. The fifth is only loosely held (dashed orbit) — at very low temperature it stays put, so even doped silicon runs out of carriers (“freeze-out”).'
          : '**N-type silicon.** Each phosphorus [[donor]] gives up its spare fifth electron and becomes a **fixed + ion**. Free electrons are now the **majority carriers**; the few holes made by heat are **minority carriers** and soon meet an electron and recombine.';
      } else {
        md = band === 'cold'
          ? '**P-type, very cold.** Each boron atom has only three outer electrons, so one of its bonds is missing an electron — a hole held close to the atom.'
          : '**P-type silicon.** Next to each boron [[acceptor]], a neighbouring bond electron jumps into the gap. The boron becomes a **fixed − ion** and the hole wanders away. Holes are the **majority carriers**; electrons are the minority.';
      }
      if (field) md += ' **With a voltage applied**, free electrons drift toward the **+** plate while holes hop toward the **−** plate — each hop is really a bond electron jumping the opposite way. Both motions add up to current in the same direction.';
      ctx.note(md);
    }

    // ------------------------------------------------------------- controls
    const roN = ctx.readout('Free electrons', { color: 'var(--c-electron)' });
    const roP = ctx.readout('Holes', { color: 'var(--c-hole)' });
    const roI = ctx.readout('Fixed ions');
    const roG = ctx.readout('Pairs made / recombined');
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      if (c.W < 560 !== cols < 10 || !cols) build();
      step(dt);
      draw(T);
      const ions = atoms.filter((a) => a.ion).length;
      const fh = holes.filter((h) => !h.bound).length;
      roN.set(String(electrons.length));
      roP.set(String(fh) + (holes.length > fh ? ' (+' + (holes.length - fh) + ' bound)' : ''));
      roI.set(ions ? ions + (mode === 'n' ? ' × P⁺' : ' × B⁻') : '0');
      roG.set(stats.gen + ' / ' + stats.rec);
      narrate();
      ctx.emit({ mode, temp, field, n: electrons.length, p: fh, ions });
    });
    ctx.playbar(loop, { reset: () => build() });
    const seg = ctx.segmented({ label: 'Crystal', options: [['pure', 'Pure'], ['n', 'N-type'], ['p', 'P-type']], value: mode, onChange: (v) => { mode = v; build(); loop.redraw(); } });
    const sl = ctx.slider({ label: 'Temperature', min: 50, max: 500, step: 5, value: temp, fmt: (v) => v + ' K', onInput: (v) => { temp = v; loop.redraw(); } });
    const tg = ctx.toggle({ label: 'Apply voltage (electric field)', value: field, onChange: (v) => { field = v; loop.redraw(); } });
    build();
    return {
      state: () => ({ mode, temp, field, n: electrons.length, p: holes.filter((h) => !h.bound).length, ions: atoms.filter((a) => a.ion).length }),
      set(p) {
        if (p.mode != null && p.mode !== mode) { mode = p.mode; seg.set(mode); build(); }
        if (p.temp != null) { temp = p.temp; sl.set(temp); }
        if (p.field != null) { field = !!p.field; tg.input.checked = field; }
        loop.redraw();
      },
    };
  },
});

/* ======================================================================
 * pn-junction
 * Horizontal positions are normalised: −1 = anode contact, 0 = junction,
 * +1 = cathode contact. Vertical positions run 0..1 across the crystal.
 * ==================================================================== */
EL.sim('pn-junction', {
  title: 'Inside a PN junction',
  kind: 'animation',
  category: 'analog',
  subcategory: 'semiconductors',
  description: 'Watch the depletion region form, then bias the junction: the barrier grows in reverse, collapses in forward, and current starts to flow above about 0.6 V.',
  howto:
    '* Press **Restart** to watch the junction form: carriers diffuse across, recombine, and leave behind a layer of fixed ions — the **depletion region**.\n' +
    '* Drag **Bias** negative (reverse): the depletion region widens and the potential hill grows. Only a tiny leakage current flows.\n' +
    '* Drag **Bias** positive (forward): the hill shrinks. Above about 0.6 V, holes and electrons pour across the junction and recombine on the far side, and the current shoots up — watch the operating point climb the I–V curve.\n\n' +
    'Squares are fixed ions locked in the crystal; circles are mobile carriers (filled = electron, ring = hole). The graph under the crystal is the electric potential along it: the N side sits higher than the P side by the barrier voltage. A hole has to climb that hill to get from P to N; an electron, being negative, meets the same barrier going from N to P. The graph is drawn to a compressed scale so that both 0.1 V and 5 V hills fit.',
  defaults: { bias: 0 },
  create(root, params, ctx) {
    const K = EL.semiKit;
    const D = EL.draw;
    const c = ctx.canvas({
      get aspect() { return (root.clientWidth || 600) < 620 ? 0.66 : 1.75; },
      maxHeight: 480,
      minHeight: 330,
    });
    const g = c.g;
    let V = params.bias || 0;
    const dm = Object.assign({}, K.DIODES.si, { rB: 4 });
    const V0 = 0.7;
    let wCur = 0;
    let forming = true;
    let carriers = [];
    let flashes = [];
    const acc = {};
    let flowPhase = 0;
    const NR = 5; // ion rows
    let NC = 12; // ion columns per side

    function model(v) {
      const I = K.diodeI(dm, v);
      const vj = v - I * dm.rB;
      const barrier = Math.max(0.035, V0 - vj);
      return { I, vj, barrier, w: 0.15 * Math.sqrt(barrier / V0) };
    }
    // while the junction is still forming: how far the depletion region has grown, 0..1. The width
    // shown is the final width × this, the barrier the final barrier × this² (barrier ∝ width²).
    const grow = (m) => (forming ? Math.min(1, wCur / Math.max(1e-3, m.w)) : 1);
    const Imax = model(1).I;

    function spawn(kind, x, st) {
      const ang = Math.random() * 6.283;
      const p = { kind, x, y: K.rand(0.06, 0.94), vx: Math.cos(ang) * 0.1, vy: Math.sin(ang) * 0.14, st: st || 'free', tx: 0, ty: 0, mate: null };
      carriers.push(p);
      return p;
    }
    function calcNC() {
      const cw = layout(c.W, c.H).cry.w;
      return Math.max(7, Math.min(13, Math.round(cw / 2 / 22)));
    }
    function reset() {
      NC = calcNC();
      carriers = [];
      flashes = [];
      wCur = 0;
      forming = true;
      for (let k = 0; k < NC * NR; k++) {
        spawn('h', K.rand(-0.97, -0.02));
        spawn('e', K.rand(0.02, 0.97));
      }
    }
    const colX = (k, side) => side * ((k + 0.5) / NC); // |x| of ion column k
    const neutralCols = (w) => {
      let n = 0;
      for (let k = 0; k < NC; k++) if (colX(k, 1) > w) n++;
      return n;
    };
    // paused (or reduced motion): jump straight to the steady picture for this bias, since no frames
    // will run to widen the depletion region or move the carriers
    function settle() {
      wCur = model(V).w;
      forming = false;
      carriers = carriers.filter((p) => p.st === 'free');
      flashes = [];
      const want = neutralCols(wCur) * NR;
      ['h', 'e'].forEach((kind) => {
        const side = kind === 'h' ? -1 : 1;
        const list = carriers.filter((p) => p.kind === kind).sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
        while (list.length > want) carriers.splice(carriers.indexOf(list.shift()), 1);
        for (let k = list.length; k < want; k++) spawn(kind, 0);
        carriers.forEach((p) => { if (p.kind === kind && Math.abs(p.x) < wCur) p.x = side * K.rand(wCur, 0.97); });
      });
    }

    function step(dt, m) {
      if (!dt) return;
      // depletion width relaxes toward its target
      const target = m.w;
      const rate = forming ? 0.05 : 0.3;
      if (wCur < target) wCur = Math.min(target, wCur + rate * dt);
      else wCur = Math.max(target, wCur - rate * dt);
      if (forming && Math.abs(wCur - target) < 1e-3) forming = false;

      const free = (kind) => carriers.filter((p) => p.kind === kind && p.st === 'free');
      const want = neutralCols(wCur) * NR;
      // forward conduction: carriers cross the junction at this rate (per second, each kind) …
      const inj = m.I > 1e-7 && !forming ? Math.min(12, 3 * Math.sqrt(m.I / 1e-3)) : 0;
      // … so the majority carriers behind them drift toward the junction just fast enough to keep each
      // side evenly filled (without this they pile up at the contacts where the circuit supplies them)
      const vd = inj ? (inj * (1 - wCur)) / Math.max(20, want) : 0;
      ['h', 'e'].forEach((kind) => {
        const side = kind === 'h' ? -1 : 1;
        const list = free(kind);
        if (list.length < want) {
          // the external circuit supplies carriers at the contact
          const n = Math.min(want - list.length, forming ? 0 : 2);
          for (let k = 0; k < n; k++) {
            const p = spawn(kind, side * 0.99);
            p.vx = -side * 0.25;
          }
        } else if (list.length > want) {
          if (forming) {
            // diffusion across the junction: nearest hole and electron meet and recombine
            const hs = free('h').sort((a, b) => b.x - a.x);
            const es = free('e').sort((a, b) => a.x - b.x);
            if (hs.length && es.length && Math.random() < dt * 9) {
              const h = hs[0], e = es[0];
              const my = (h.y + e.y) / 2;
              h.st = e.st = 'recomb';
              h.tx = e.tx = K.rand(-0.02, 0.02);
              h.ty = e.ty = my;
              h.mate = e;
              e.mate = h;
            }
          } else {
            // pulled out through the contact
            const p = list.sort((a, b) => side * (b.x - a.x))[0];
            p.st = 'exit';
          }
        }
      });
      // forward bias: injection of carriers across the junction
      if (inj) {
        ['h', 'e'].forEach((kind) => {
          const n = K.events(acc, 'inj' + kind, inj, dt);
          for (let k = 0; k < n; k++) {
            const side = kind === 'h' ? -1 : 1;
            const list = free(kind).sort((a, b) => side * (a.x - b.x));
            if (!list.length) break;
            const p = list[0];
            p.st = 'inject';
            p.tx = -side * (wCur + K.rand(0.04, 0.3));
            p.ty = K.clamp(p.y + K.rand(-0.15, 0.15), 0.06, 0.94);
          }
        });
      }
      // reverse bias: a thermal pair is born inside the depletion region and swept apart
      if (V < -0.05 && !forming) {
        const n = K.events(acc, 'leak', 0.35, dt);
        for (let k = 0; k < n; k++) {
          const x = K.rand(-wCur * 0.8, wCur * 0.8);
          const y = K.rand(0.1, 0.9);
          const e = spawn('e', x, 'sweep');
          e.y = y; e.tx = wCur + 0.03; e.ty = y;
          const h = spawn('h', x, 'sweep');
          h.y = y; h.tx = -wCur - 0.03; h.ty = y;
          flashes.push({ x, y, t: 0, c: 'gen' });
        }
      }
      // motion
      const ux = 0.12, uy = 0.16;
      for (let k = carriers.length - 1; k >= 0; k--) {
        const p = carriers[k];
        if (!carriers.includes(p)) continue;
        const side = p.kind === 'h' ? -1 : 1;
        if (p.st === 'free') {
          if (Math.random() < 2.2 * dt) {
            const ang = Math.random() * 6.283;
            const sp = K.rand(0.6, 1.3);
            p.vx = Math.cos(ang) * ux * sp;
            p.vy = Math.sin(ang) * uy * sp;
          }
          p.x += (p.vx - side * vd) * dt;
          p.y += p.vy * dt;
          const wall = wCur * 0.82;
          if (side < 0) {
            if (p.x > -wall) { p.x = -wall; p.vx = -Math.abs(p.vx); }
            if (p.x < -0.98) { p.x = -0.98; p.vx = Math.abs(p.vx); }
          } else {
            if (p.x < wall) { p.x = wall; p.vx = Math.abs(p.vx); }
            if (p.x > 0.98) { p.x = 0.98; p.vx = -Math.abs(p.vx); }
          }
          if (p.y < 0.05) { p.y = 0.05; p.vy = Math.abs(p.vy); }
          if (p.y > 0.95) { p.y = 0.95; p.vy = -Math.abs(p.vy); }
        } else if (p.st === 'exit') {
          p.x += side * 0.45 * dt;
          if (Math.abs(p.x) >= 1) carriers.splice(k, 1);
        } else {
          const sp = p.st === 'sweep' ? 0.9 : p.st === 'recomb' ? 0.35 : p.st === 'inject' ? 0.5 : 0;
          const dx = p.tx - p.x, dy = p.ty - p.y;
          const d = Math.hypot(dx, dy);
          if (d > sp * dt) {
            p.x += (dx / d) * sp * dt;
            p.y += (dy / d) * sp * dt;
            continue;
          }
          p.x = p.tx;
          p.y = p.ty;
          if (p.st === 'sweep') p.st = 'free';
          else if (p.st === 'inject') {
            // now a minority carrier: the nearest majority carrier comes to recombine with it
            p.st = 'wait';
            const other = carriers.filter((q) => q.kind !== p.kind && q.st === 'free').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
            if (other) {
              other.st = 'recomb';
              other.tx = p.x;
              other.ty = p.y;
              other.mate = p;
              p.mate = other;
            } else {
              carriers.splice(k, 1);
            }
          } else if (p.st === 'recomb') {
            const mate = p.mate;
            if (!mate || mate.st === 'wait' || (mate.st === 'recomb' && Math.hypot(mate.x - p.x, mate.y - p.y) < 0.02)) {
              flashes.push({ x: p.x, y: p.y, t: 0, c: 'rec' });
              carriers.splice(carriers.indexOf(p), 1);
              if (mate && carriers.includes(mate)) carriers.splice(carriers.indexOf(mate), 1);
            }
          }
        }
      }
      flashes.forEach((f) => (f.t += dt / 0.6));
      flashes = flashes.filter((f) => f.t < 1);
    }

    // ------------------------------------------------------------- drawing
    function layout(W, H) {
      const wide = W >= 620;
      const L = wide ? { x: 8, w: W * 0.62 - 8 } : { x: 8, w: W - 16 };
      const circ = { y: 10, h: 50 };
      const cryH = wide ? H * 0.54 : H * 0.32;
      const cry = { x: L.x + 16, y: circ.y + circ.h + 6, w: L.w - 32, h: cryH };
      const potY = cry.y + cry.h + 36;
      const potH = wide ? H - potY - 12 : H * 0.15;
      const pot = { x: cry.x, y: potY, w: cry.w, h: potH };
      const iv = wide ? { x: W * 0.62 + 52, y: 40, w: W * 0.38 - 52 - 14, h: H - 40 - 46 } : { x: 58, y: pot.y + pot.h + 46, w: W - 58 - 16, h: H - (pot.y + pot.h + 46) - 34 };
      return { wide, L, circ, cry, pot, iv };
    }

    function draw(T, m) {
      const W = c.W, H = c.H;
      c.clear();
      const Ly = layout(W, H);
      const { cry, pot, iv, circ } = Ly;
      NC = calcNC();
      const xJ = cry.x + cry.w / 2;
      const half = cry.w / 2;
      const PX = (x) => xJ + x * half;
      const PY = (y) => cry.y + y * cry.h;
      const wpx = wCur * half;

      // --- circuit band
      const yb = circ.y + 34; // low enough for the battery's + and − to show under the bias tag
      const xPc = cry.x - 8, xNc = cry.x + cry.w + 8;
      const batL = xJ - 16, batR = xJ + 16;
      D.wire(g, [[batL, yb], [xPc, yb], [xPc, cry.y]]);
      D.wire(g, [[xNc, cry.y], [xNc, yb], [batR, yb]]);
      if (Math.abs(V) < 0.005) D.wire(g, [[batL, yb], [batR, yb]]);
      // the battery drives the junction's current out of its + terminal (i is − to + inside it)
      else {
        D.battery(g, batL, yb, batR, yb, { flip: V < 0, volts: Math.abs(V), i: -m.I });
        // the kit marks the + plate; mark the − plate too (the real-parts supply box has its own marks)
        if (!D.realParts(g)) D.label(g, '−', V < 0 ? xJ - 16 : xJ + 16, yb - 15, { align: 'center', bold: true, size: 13, color: T.neg });
      }
      if (m.I > 2e-6 && !forming) {
        D.flow(g, [[batL, yb], [xPc, yb], [xPc, cry.y]], flowPhase, { spacing: 24 });
        D.flow(g, [[xNc, cry.y], [xNc, yb], [batR, yb]], flowPhase, { spacing: 24 });
      }
      const bl = (V >= 0 ? '+' : '−') + Math.abs(V).toFixed(2) + ' V';
      const kind = Math.abs(V) < 0.005 ? 'no bias' : V > 0 ? 'forward bias' : 'reverse bias';
      K.tag(g, 'V = ' + bl + '  ·  ' + kind, xJ, circ.y + 4, T, { align: 'center', size: 12, bold: true, color: V > 0.005 ? T.good : V < -0.005 ? T.bad : T.muted });
      D.label(g, 'anode', xPc + 7, yb + 14, { size: 11, color: T.muted });
      D.label(g, 'cathode', xNc - 7, yb + 14, { size: 11, color: T.muted, align: 'right' });

      // --- crystal
      K.block(g, cry.x, cry.y, half, cry.h, T.ptype, T);
      K.block(g, xJ, cry.y, half, cry.h, T.ntype, T);
      // depletion region
      if (wpx > 0.5) {
        g.save();
        g.fillStyle = K.rgba(T.simBg, T.dark ? 0.55 : 0.62);
        g.fillRect(xJ - wpx, cry.y, wpx * 2, cry.h);
        g.strokeStyle = T.muted;
        g.setLineDash([4, 3]);
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(xJ - wpx, cry.y); g.lineTo(xJ - wpx, cry.y + cry.h);
        g.moveTo(xJ + wpx, cry.y); g.lineTo(xJ + wpx, cry.y + cry.h);
        g.stroke();
        g.restore();
      }
      // metallurgical junction
      g.save();
      g.strokeStyle = K.rgba(T.ink, 0.25);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(xJ + 0.5, cry.y);
      g.lineTo(xJ + 0.5, cry.y + cry.h);
      g.stroke();
      g.restore();
      // ions
      const is = Math.max(8, Math.min(12, (half / NC) * 0.42));
      for (let k = 0; k < NC; k++) {
        const ax = colX(k, 1);
        const inDep = ax < wCur;
        for (let j = 0; j < NR; j++) {
          const y = PY((j + 0.5) / NR);
          K.ion(g, PX(-ax), y, is, -1, T, { alpha: inDep ? 1 : 0.32 });
          K.ion(g, PX(ax), y, is, 1, T, { alpha: inDep ? 1 : 0.32 });
        }
      }
      // built-in field
      if (wpx > 14) {
        const ay = cry.y + cry.h * 0.5;
        g.save();
        g.globalAlpha = 0.9;
        D.arrow(g, xJ + wpx - 4, ay, xJ - wpx + 4, ay, { color: T.field, width: 2.4, head: 9 });
        g.restore();
        K.tag(g, 'E', xJ, ay - 12, T, { align: 'center', size: 12, bold: true, color: T.field });
      }
      // carriers
      const cr = Math.max(3.8, Math.min(5.5, cry.h / 34));
      carriers.forEach((p) => {
        const x = PX(p.x), y = PY(p.y);
        const glow = p.st === 'free' ? 0 : 8;
        if (p.kind === 'h') K.hole(g, x, y, cr, T, { glow });
        else K.electron(g, x, y, cr, T, { glow });
      });
      flashes.forEach((f) => K.flash(g, PX(f.x), PY(f.y), f.t, T, f.c === 'gen' ? T.warn : T.glow));
      // contacts
      K.metal(g, cry.x - 12, cry.y, 10, cry.h, T);
      K.metal(g, cry.x + cry.w + 2, cry.y, 10, cry.h, T);
      g.save();
      g.strokeStyle = K.mix(T.silicon, T.ink, 0.3);
      g.lineWidth = 1;
      g.strokeRect(cry.x + 0.5, cry.y + 0.5, cry.w - 1, cry.h - 1);
      g.restore();
      // region labels
      K.tag(g, 'P', cry.x + 10, cry.y + 13, T, { size: 13, bold: true, color: T.hole });
      K.tag(g, 'N', cry.x + cry.w - 10, cry.y + 13, T, { size: 13, bold: true, color: T.electron, align: 'right' });
      const depLabel = 'depletion region';
      const dw = K.textW(g, depLabel, 11, T);
      if (wpx * 2 > dw + 8) K.tag(g, depLabel, xJ, cry.y + cry.h - 11, T, { size: 11, align: 'center', color: T.muted });
      else K.tag(g, depLabel, xJ, cry.y + cry.h + 10, T, { size: 11, align: 'center', color: T.muted });

      // --- potential hill
      const vis = (b) => 0.15 + 0.85 * Math.sqrt(Math.min(1, b / 5.8));
      const hb = m.barrier * grow(m) * grow(m);
      const hp = pot.h * 0.82 * vis(hb);
      const base = pot.y + pot.h;
      const potAt = (x) => {
        const w = Math.max(wCur, 0.004);
        if (x <= -w) return 0;
        if (x >= w) return 1;
        if (x < 0) return 0.5 * Math.pow((x + w) / w, 2);
        return 1 - 0.5 * Math.pow((w - x) / w, 2);
      };
      g.save();
      g.strokeStyle = T.grid;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(pot.x, base + 0.5);
      g.lineTo(pot.x + pot.w, base + 0.5);
      g.stroke();
      g.beginPath();
      for (let k = 0; k <= 160; k++) {
        const x = -1 + (2 * k) / 160;
        const yy = base - potAt(x) * hp * grow(m);
        k ? g.lineTo(PX(x), yy) : g.moveTo(PX(x), yy);
      }
      g.lineTo(pot.x + pot.w, base);
      g.lineTo(pot.x, base);
      g.closePath();
      g.fillStyle = K.rgba(T.field, 0.14);
      g.fill();
      g.strokeStyle = T.field;
      g.lineWidth = 2.2;
      g.beginPath();
      for (let k = 0; k <= 160; k++) {
        const x = -1 + (2 * k) / 160;
        const yy = base - potAt(x) * hp * grow(m);
        k ? g.lineTo(PX(x), yy) : g.moveTo(PX(x), yy);
      }
      g.stroke();
      g.restore();
      // height marker
      const mx = PX(Math.max(wCur, 0.02)) + 16;
      if (hp > 10) {
        D.arrow(g, mx, base - 1, mx, base - hp + 2, { color: T.ink, width: 1.4, head: 6 });
        D.arrow(g, mx, base - hp + 2, mx, base - 1, { color: T.ink, width: 1.4, head: 6 });
      }
      K.tag(g, 'barrier ≈ ' + hb.toFixed(2) + ' V', mx + 8, base - Math.max(hp, 12) / 2 - 2, T, { size: 11.5, mono: true, bold: true, color: T.field });
      D.label(g, 'Potential across the junction — the barrier majority carriers must climb', pot.x, pot.y - 9, { size: 11.5, color: T.muted, bold: true });

      // --- I–V plot
      const sc = K.niceScale(Imax, 4);
      const ivTop = sc.top;
      D.label(g, 'Diode I–V curve', iv.x - 40, iv.y - 22, { size: 12, bold: true, color: T.ink });
      const ax = K.splitAxes(g, iv, { vr: 5, vf: 1, iTop: ivTop, iBot: ivTop * 0.12, split: 0.42, fTicks: 2, rTicks: 1, iTicks: sc.n }, T);
      g.save();
      g.beginPath();
      g.rect(iv.x, iv.y - 2, iv.w, iv.h + 4);
      g.clip();
      g.strokeStyle = T.accent;
      g.lineWidth = 2.2;
      g.beginPath();
      for (let k = 0; k <= 220; k++) {
        const v = -5 + (6 * k) / 220;
        const i = model(v).I;
        const px = ax.X(v), py = ax.Y(i);
        k ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.stroke();
      g.restore();
      // operating point
      const ox = ax.X(V), oy = ax.Y(Math.min(m.I, ivTop));
      g.save();
      g.strokeStyle = T.warn;
      g.setLineDash([3, 3]);
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(ox, ax.y0); g.lineTo(ox, oy); g.lineTo(ax.x0, oy);
      g.stroke();
      g.restore();
      D.dot(g, ox, oy, 6, T.warn);
      D.dot(g, ox, oy, 2.5, T.simBg);
      D.label(g, 'V (V)', iv.x + iv.w, ax.y0 + 26, { size: 11, color: T.muted, align: 'right' });
      D.label(g, 'reverse', iv.x + 4, ax.y0 - 10, { size: 10.5, color: T.muted });
      D.label(g, 'forward', iv.x + iv.w - 4, iv.y + 8, { size: 10.5, color: T.muted, align: 'right' });
      const kx = ax.X(0.62);
      D.label(g, 'knee', kx - 6, ax.Y(ivTop * 0.18) , { size: 10.5, color: T.muted, align: 'right' });
    }

    // ----------------------------------------------------------- narration
    let noteKey = '';
    function narrate(m) {
      let key, md;
      if (forming) {
        key = 'forming';
        md = '**Forming the junction.** The moment P and N meet, holes diffuse into the N side and electrons into the P side, where they meet and **recombine** (flashes). Each recombination uncovers two fixed ions — a − acceptor ion on the P side and a + donor ion on the N side. These ion layers set up an electric field (**E**) that soon stops any more diffusion: the [[depletion region]] is born.';
      } else if (Math.abs(V) < 0.05) {
        key = 'eq';
        md = '**No bias — equilibrium.** The depletion region is empty of free carriers. Its field pushes back the holes and electrons that wander in, so no net current crosses. The ions create a [[barrier potential]] of about **0.7 V** for silicon (about 0.3 V for germanium).';
      } else if (V < 0) {
        key = 'rev';
        md = '**Reverse bias.** The supply pulls holes toward the − terminal and electrons toward the + terminal — away from the junction. More ions are uncovered, the depletion region **widens**, and the hill grows to ' + m.barrier.toFixed(1) + ' V. Only a tiny **leakage** current flows: now and then heat makes an electron–hole pair inside the depletion region and the field sweeps it apart (orange flash).';
      } else if (m.I < 2e-4) {
        key = 'fwdlow';
        md = '**Forward bias, below the knee.** The supply pushes carriers toward the junction and the hill shrinks to ' + m.barrier.toFixed(2) + ' V, but only a few carriers have enough energy to get over it. The current is still very small.';
      } else {
        key = 'fwd';
        md = '**Forward bias — conducting.** The barrier is almost flattened. Holes pour into the N side and electrons into the P side, where they recombine; the supply replaces them through the contacts, so a steady current flows. A small extra voltage now gives a **large** extra current — the steep part of the curve.';
      }
      if (key !== noteKey) {
        noteKey = key;
        ctx.note(md);
      }
    }

    // ------------------------------------------------------------- controls
    const roV = ctx.readout('Bias');
    const roB = ctx.readout('Barrier height', { color: 'var(--c-field)' });
    const roW = ctx.readout('Depletion width');
    const roI = ctx.readout('Current', { color: 'var(--c-warn)' });
    let last = model(V);
    const loop = ctx.loop((dt) => {
      const T = ctx.theme();
      const m = model(V);
      last = m;
      step(dt, m);
      if (m.I > 2e-6 && !forming) flowPhase += dt * (12 + 60 * Math.min(1, Math.sqrt(m.I / Imax)));
      draw(T, m);
      roV.set((V >= 0 ? '+' : '−') + Math.abs(V).toFixed(2) + ' V');
      roB.set((m.barrier * grow(m) * grow(m)).toFixed(2) + ' V');
      roW.set(EL.util.sig(0.5 * Math.sqrt(m.barrier / V0) * grow(m), 2) + ' µm');
      roI.set(V < 0 ? '−' + K.fmtI(Math.abs(m.I)) + ' (leakage)' : K.fmtI(m.I));
      narrate(m);
      ctx.emit({ bias: V, I: m.I, barrier: m.barrier });
    });
    ctx.playbar(loop, { reset: () => reset() });
    const sl = ctx.slider({ label: 'Bias voltage', min: -5, max: 1, step: 0.01, value: V, fmt: (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + ' V', onInput: (v) => { V = v; if (!loop.running) settle(); loop.redraw(); } });
    const preset = (label, v) => ctx.button(label, () => { V = v; sl.set(v); if (!loop.running) settle(); loop.redraw(); });
    preset('Reverse −4 V', -4);
    preset('0 V', 0);
    preset('Forward +0.7 V', 0.7);
    reset();
    // reduced motion: nothing will play, so show the finished junction rather than the instant of contact
    if (ctx.settings.get('motion') === 'reduced') settle();
    return {
      state: () => ({ bias: V, I: last.I, barrier: last.barrier }),
      set(p) {
        if (p.bias != null) { V = K.clamp(p.bias, -5, 1); sl.set(V); }
        if (p.reset) reset();
        else if (p.bias != null && !loop.running) settle();
        loop.redraw();
      },
    };
  },
});
