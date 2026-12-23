/* Magnetism & Electromagnetism — field sims:
 *   magnet-field-lines  bar magnets, field lines, iron filings and a compass you can drag
 *   solenoid-field      a coil in cross-section: ampere-turns build the field, an iron core multiplies it
 *   bh-hysteresis       drive H back and forth and trace the B–H loop while the domains flip
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.magKit;
  const TAU = Math.PI * 2;
  const MU0 = 4 * Math.PI * 1e-7;

  /* ======================================================================
   * magnet-field-lines
   * Each bar magnet is modeled as two clusters of "magnetic charge" at its ends (the pole model),
   * with an inverse-square field. Good enough to give the textbook field-line pictures.
   * ==================================================================== */
  EL.sim('magnet-field-lines', {
    title: 'Magnetic field lines: bar magnets and a compass',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'Drag bar magnets and a compass around and watch the field lines, the iron-filing pattern and the flux density change. Flip a magnet to turn attraction into repulsion.',
    howto:
      '* **Drag** a magnet or the compass. **Tap** a magnet (without dragging) to flip it end for end.\n' +
      '* Choose **One magnet**, **Unlike poles** (N facing S) or **Like poles** (N facing N). In **Earth only** there are no magnets: the compass simply points north.\n' +
      '* Lines leave the N pole and enter the S pole; where they crowd together the field is strong. Inside the magnet (dashed) they run from S back to N, so every line is a closed loop.\n' +
      '* The compass needle’s red end points along the field. The readout gives the flux density **B** where the compass sits, for a typical ferrite bar magnet 6 cm long.\n' +
      '* Turn on **Earth’s field** to add the Earth’s 50 µT: it only wins far from the magnets.',
    defaults: { mode: 'one', view: 'lines', earth: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? Math.max(380, w * 1.02) : Math.min(500, Math.max(380, w * 0.52))) });
      const g = c.g;
      let mode = ['one', 'attract', 'repel', 'earth'].includes(params.mode) ? params.mode : 'one';
      let view = params.view === 'filings' ? 'filings' : params.view === 'both' ? 'both' : 'lines';
      let earth = !!params.earth || mode === 'earth';
      // magnets and compass in fractions of the canvas (so they survive resizes)
      let mags = [];
      const comp = { fx: 0.5, fy: 0.2, ang: -Math.PI / 2, vel: 0 };
      let lines = null; // cached field lines
      let filings = null;
      let drag = null;
      let lastNote = '';
      const B_EARTH = 50e-6;
      let Ccal = 1; // tesla per (pole unit / cm²)

      function placeMode() {
        if (mode === 'one') {
          mags = [{ fx: 0.5, fy: 0.55, ang: 0 }];
          comp.fx = 0.78;
          comp.fy = 0.26;
        } else if (mode === 'attract' || mode === 'repel') {
          const S = sizes();
          const d = (S.len * 0.82) / S.W; // a gap of about a third of a magnet length
          mags = [{ fx: 0.5 - d, fy: 0.55, ang: 0 }, { fx: 0.5 + d, fy: 0.55, ang: mode === 'repel' ? Math.PI : 0 }];
          comp.fx = 0.5;
          comp.fy = 0.24;
        } else {
          mags = [];
          comp.fx = 0.5;
          comp.fy = 0.5;
        }
        lines = null;
        filings = null;
      }
      placeMode();

      // ------------------------------------------------------------------ geometry
      function sizes() {
        const W = c.W;
        const H = c.H;
        const narrow = W < 560;
        const len = K.clamp((narrow ? 0.27 : 0.17) * W, 84, 150);
        return { W, H, len, wid: len * 0.24, cmPerPx: 6 / len };
      }
      function magGeo(m, S) {
        const x = m.fx * S.W;
        const y = m.fy * S.H;
        const ux = Math.cos(m.ang);
        const uy = Math.sin(m.ang);
        const vx = -uy;
        const vy = ux;
        const e = S.len / 2 - S.wid * 0.32; // pole charges sit a little inside the ends
        const pts = [];
        [-0.3, 0, 0.3].forEach((k) => {
          pts.push({ x: x + ux * e + vx * k * S.wid, y: y + uy * e + vy * k * S.wid, q: 1 / 3 });
          pts.push({ x: x - ux * e + vx * k * S.wid, y: y - uy * e + vy * k * S.wid, q: -1 / 3 });
        });
        return { x, y, ux, uy, vx, vy, pts, nx: x + ux * e, ny: y + uy * e };
      }
      function inside(m, S, px, py, pad) {
        const G = magGeo(m, S);
        const dx = px - G.x;
        const dy = py - G.y;
        const a = dx * G.ux + dy * G.uy;
        const b = dx * G.vx + dy * G.vy;
        return Math.abs(a) <= S.len / 2 + (pad || 0) && Math.abs(b) <= S.wid / 2 + (pad || 0);
      }
      /** Field in tesla at screen point (px, py); vector in screen axes (y down). */
      function field(S, px, py, withEarth) {
        let bx = 0;
        let by = 0;
        const k = S.cmPerPx;
        const eps = 0.12; // cm softening
        mags.forEach((m) => {
          magGeo(m, S).pts.forEach((p) => {
            const dx = (px - p.x) * k;
            const dy = (py - p.y) * k;
            const r2 = dx * dx + dy * dy + eps * eps;
            const f = (p.q * Ccal) / (r2 * Math.sqrt(r2));
            bx += f * dx;
            by += f * dy;
          });
        });
        if (withEarth && earth) by -= B_EARTH; // north is up the screen
        return [bx, by];
      }
      function calibrate() {
        // 60 mT just beyond the N face of a lone magnet
        const S = sizes();
        const save = mags;
        mags = [{ fx: 0.5, fy: 0.5, ang: 0 }];
        Ccal = 1;
        const x = 0.5 * S.W + S.len / 2 + 0.5 / S.cmPerPx;
        const b = field(S, x, 0.5 * S.H, false);
        Ccal = 0.06 / Math.hypot(b[0], b[1]);
        mags = save;
      }
      calibrate();

      // ------------------------------------------------------------------ field lines and filings
      function buildLines(S) {
        const out = [];
        const bounds = { x: 0, y: 0, w: S.W, h: S.H };
        const F = (x, y) => {
          for (const m of mags) if (inside(m, S, x, y, -2)) return null;
          return field(S, x, y, true);
        };
        if (!mags.length) {
          const n = Math.max(5, Math.round(S.W / 70));
          for (let k = 0; k < n; k++) {
            const x = ((k + 0.5) / n) * S.W;
            out.push({ pts: [[x, S.H + 4], [x, -4]], earthOnly: true });
          }
          return out;
        }
        const nLines = S.W < 560 ? 12 : 16;
        mags.forEach((m) => {
          const G = magGeo(m, S);
          // seeds spread around the N end of the magnet: along its end face and a little way down each side
          const side = S.len * 0.2;
          const per = S.wid + 2 * side;
          for (let k = 0; k < nLines; k++) {
            const sPos = ((k + 0.5) / nLines) * per;
            let a;
            let b;
            if (sPos < side) {
              a = S.len / 2 - side + sPos;
              b = -(S.wid / 2 + 3);
            } else if (sPos < side + S.wid) {
              a = S.len / 2 + 3;
              b = -S.wid / 2 + (sPos - side);
            } else {
              a = S.len / 2 - (sPos - side - S.wid);
              b = S.wid / 2 + 3;
            }
            const stop = (x, y) => mags.some((mm) => inside(mm, S, x, y, 0));
            const sx = G.x + G.ux * a + G.vx * b;
            const sy = G.y + G.uy * a + G.vy * b;
            out.push({ pts: K.traceLine(F, sx, sy, { dir: 1, step: 4, maxSteps: 900, bounds, stop }) });
            // the mirror seed at the S end, traced backward: keep it only if it leaves the screen
            // (lines that end on a magnet were already drawn from an N end)
            const tx = G.x - G.ux * a + G.vx * b;
            const ty = G.y - G.uy * a + G.vy * b;
            const back = K.traceLine(F, tx, ty, { dir: -1, step: 4, maxSteps: 900, bounds, stop });
            const e = back[back.length - 1];
            if (!stop(e[0], e[1]) && (e[0] < -10 || e[0] > S.W + 10 || e[1] < -10 || e[1] > S.H + 10)) out.push({ pts: back.slice().reverse() });
          }
        });
        return out;
      }
      function buildFilings(S) {
        const out = [];
        const step = S.W < 560 ? 15 : 17;
        for (let y = step / 2; y < S.H; y += step) {
          for (let x = step / 2; x < S.W; x += step) {
            const jx = x + (((x * 7.13 + y * 3.71) % 1) - 0.5) * 6;
            const jy = y + (((x * 2.37 + y * 5.11) % 1) - 0.5) * 6;
            if (mags.some((m) => inside(m, S, jx, jy, 3))) continue;
            const b = field(S, jx, jy, true);
            const mag = Math.hypot(b[0], b[1]);
            if (mag < 1e-9) continue;
            out.push([jx, jy, Math.atan2(b[1], b[0]), mag]);
          }
        }
        return out;
      }

      // ------------------------------------------------------------------ drawing
      function draw(dt) {
        const T = ctx.theme();
        const S = sizes();
        c.clear();
        if (!lines) lines = buildLines(S);
        if ((view === 'filings' || view === 'both') && !filings) filings = buildFilings(S);

        if (view === 'filings' || view === 'both') {
          g.save();
          g.strokeStyle = T.dark ? '#aab4c6' : '#4b5466';
          g.lineCap = 'round';
          filings.forEach(([x, y, a, m]) => {
            const s = K.clamp(Math.log10(m / 2e-5) / 3.2, 0.12, 1);
            g.globalAlpha = 0.25 + 0.7 * s;
            g.lineWidth = 1.2 + 0.9 * s;
            const l = 3 + 4 * s;
            g.beginPath();
            g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
            g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
            g.stroke();
          });
          g.restore();
        }
        if (view === 'lines' || view === 'both') {
          const col = K.alpha(T.field, view === 'both' ? 0.75 : 0.9);
          lines.forEach((ln) => {
            K.poly(g, ln.pts, col, 1.7);
            if (ln.earthOnly) {
              K.arrowAlong(g, ln.pts, 0.3, col, 8);
              K.arrowAlong(g, ln.pts, 0.75, col, 8);
            } else if (ln.pts.length > 12) {
              const L = D.pathLength(ln.pts);
              if (L > 60) K.arrowAlong(g, ln.pts, 0.5, col, 8);
              if (L > 260) {
                K.arrowAlong(g, ln.pts, 0.18, col, 8);
                K.arrowAlong(g, ln.pts, 0.82, col, 8);
              }
            }
          });
        }
        // magnets (with their internal S→N lines)
        mags.forEach((m, k) => {
          const G = magGeo(m, S);
          K.barMagnet(g, G.x, G.y, S.len, S.wid, m.ang, { glow: drag && drag.kind === 'mag' && drag.k === k });
          const a = [G.x - G.ux * S.len * 0.36, G.y - G.uy * S.len * 0.36];
          const b = [G.x + G.ux * S.len * 0.36, G.y + G.uy * S.len * 0.36];
          K.poly(g, [[a[0] + G.vx * S.wid * 0.32, a[1] + G.vy * S.wid * 0.32], [b[0] + G.vx * S.wid * 0.32, b[1] + G.vy * S.wid * 0.32]], 'rgba(255,255,255,0.55)', 1.2, [3, 3]);
        });
        // compass
        const cx = comp.fx * S.W;
        const cy = comp.fy * S.H;
        const bc = field(S, cx, cy, true);
        const target = Math.atan2(bc[1], bc[0]);
        if (dt > 0) {
          // a lightly damped needle
          let d = target - comp.ang;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          comp.vel += (d * 90 - comp.vel * 11) * Math.min(dt, 0.05);
          comp.ang += comp.vel * Math.min(dt, 0.05);
        } else comp.ang = target;
        const cr = K.clamp(S.W * 0.035, 17, 24);
        K.compass(g, cx, cy, cr, comp.ang, { ring: drag && drag.kind === 'comp' ? T.accent : T.muted });
        const bmag = Math.hypot(bc[0], bc[1]);
        const txt = 'B ≈ ' + ctx.fmt(bmag, 'T');
        const tw = K.textW(g, txt, 11.5, true);
        const tx = cx + cr + 8 + tw > S.W - 4 ? cx - cr - 8 - tw : cx + cr + 8;
        K.tag(g, txt, tx, cy, { size: 11.5, bold: true, mono: true, color: T.ink });
        if (earth) {
          D.arrow(g, S.W - 22, 46, S.W - 22, 18, { color: T.muted, width: 2, head: 8 });
          D.label(g, 'north', S.W - 22, 56, { align: 'center', size: 10, color: T.muted });
        }
        if (!mags.length) K.tag(g, 'Earth’s field ≈ 50 µT, pointing north (up the screen)', 10, S.H - 14, { size: 11, color: T.muted });
        roB.set(ctx.fmt(bmag, 'T'));
        let deg = Math.round((-target * 180) / Math.PI);
        roDir.set(deg + '°  (0° = right, 90° = up)');
        roF.set(forceText(S));
        narrate();
      }

      function forceText(S) {
        if (mags.length < 2) return '—';
        // net force on magnet 2 in the pole model: F = Σ q B(from magnet 1)
        const one = [mags[0]];
        const save = mags;
        mags = one;
        let fx = 0;
        let fy = 0;
        magGeo(save[1], S).pts.forEach((p) => {
          const b = field(S, p.x, p.y, false);
          fx += p.q * b[0];
          fy += p.q * b[1];
        });
        mags = save;
        const G1 = magGeo(mags[0], S);
        const G2 = magGeo(mags[1], S);
        const along = fx * (G1.x - G2.x) + fy * (G1.y - G2.y);
        if (Math.hypot(fx, fy) < 1e-6) return 'none';
        return along > 0 ? 'attract' : 'repel';
      }

      function narrate() {
        let n;
        if (mode === 'earth') n = 'With no magnet nearby the compass lines up with the **Earth’s field** and points north. The Earth’s field is weak — about 50 µT — so any magnet, or a wire carrying a few amps, close to a compass will overpower it.';
        else if (mode === 'one') n = 'Field lines leave the **N pole**, curve around and enter the **S pole**; inside the magnet they continue from S to N, so each line is a closed loop. They crowd together at the poles, where the field is strongest, and never cross. Drag the compass around the magnet and watch its needle follow the lines.';
        else {
          const f = forceText(sizes());
          if (f === 'attract') n = '**Unlike poles face each other** and the magnets **attract**. Lines run straight across the gap from N to S, densely packed: the field there is strong and nearly uniform — the arrangement used between the poles of motors and meters.';
          else n = '**Like poles face each other** and the magnets **repel**. Lines from the two N poles push away from each other, leaving a point between the magnets where the fields cancel (B ≈ 0). Drag the compass there and watch it wander.';
        }
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      // ------------------------------------------------------------------ pointer
      function hit(p) {
        const S = sizes();
        const cr = K.clamp(S.W * 0.035, 17, 24) + 6;
        if (Math.hypot(p.x - comp.fx * S.W, p.y - comp.fy * S.H) < cr) return { kind: 'comp' };
        for (let k = mags.length - 1; k >= 0; k--) if (inside(mags[k], S, p.x, p.y, 6)) return { kind: 'mag', k };
        return null;
      }
      c.cv.style.touchAction = 'none';
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const h = hit(p);
        if (!h) return;
        const S = sizes();
        const o = h.kind === 'comp' ? comp : mags[h.k];
        drag = Object.assign(h, { dx: p.x - o.fx * S.W, dy: p.y - o.fy * S.H, x0: p.x, y0: p.y, moved: false });
        c.cv.setPointerCapture(e.pointerId);
        loop.redraw();
      });
      c.cv.addEventListener('pointermove', (e) => {
        const p = c.pos(e);
        if (!drag) {
          c.cv.style.cursor = hit(p) ? 'grab' : 'default';
          return;
        }
        const S = sizes();
        if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 4) drag.moved = true;
        const o = drag.kind === 'comp' ? comp : mags[drag.k];
        o.fx = K.clamp((p.x - drag.dx) / S.W, 0.06, 0.94);
        o.fy = K.clamp((p.y - drag.dy) / S.H, 0.07, 0.93);
        if (drag.kind === 'mag') {
          lines = null;
          filings = null;
        }
        loop.redraw();
      });
      const end = () => {
        if (drag && drag.kind === 'mag' && !drag.moved) {
          mags[drag.k].ang += Math.PI;
          lines = null;
          filings = null;
        }
        drag = null;
        loop.redraw();
      };
      c.cv.addEventListener('pointerup', end);
      c.cv.addEventListener('pointercancel', end);
      c.onResize(() => {
        calibrate();
        lines = null;
        filings = null;
      });
      ctx.onSettings(() => {
        lines = null;
      });

      const loop = ctx.loop((dt) => {
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop, { reset: () => { placeMode(); } });
      const segM = ctx.segmented({
        label: 'Magnets',
        options: [['one', 'One magnet'], ['attract', 'Unlike poles'], ['repel', 'Like poles'], ['earth', 'Earth only']],
        value: mode,
        onChange: (v) => {
          mode = v;
          if (v === 'earth') {
            earth = true;
            tE.input.checked = true;
          }
          placeMode();
          loop.redraw();
        },
      });
      ctx.segmented({
        label: 'Show',
        options: [['lines', 'Field lines'], ['filings', 'Iron filings'], ['both', 'Both']],
        value: view,
        onChange: (v) => {
          view = v;
          loop.redraw();
        },
      });
      // in Earth only there is nothing else to show, so the Earth’s field stays on there
      const tE = ctx.toggle({ label: 'Earth’s field', value: earth, onChange: (v) => { earth = v || mode === 'earth'; tE.input.checked = earth; lines = null; filings = null; loop.redraw(); } });
      const roB = ctx.readout('B at the compass', { color: 'var(--c-field)' });
      const roDir = ctx.readout('Field direction');
      const roF = ctx.readout('Magnets');

      function state() {
        const S = sizes();
        const b = field(S, comp.fx * S.W, comp.fy * S.H, true);
        return { mode, view, earth, B: Math.hypot(b[0], b[1]), force: forceText(S) };
      }
      return {
        state,
        set(p) {
          if (p.mode) {
            mode = p.mode;
            segM.set(mode);
            placeMode();
            if (mode === 'earth') {
              earth = true;
              tE.input.checked = true;
            }
          }
          if (p.earth != null) {
            earth = !!p.earth || mode === 'earth';
            tE.input.checked = earth;
            lines = null;
            filings = null;
          }
          loop.redraw();
        },
      };
    },
  });

  /* ======================================================================
   * solenoid-field
   * Cross-section of a coil. The field pattern comes from the turns treated as long straight
   * wires (2-D Biot–Savart); the numbers use the long-coil model B = µH with a saturating core.
   * ==================================================================== */
  EL.sim('solenoid-field', {
    title: 'Inside a solenoid: ampere-turns, H and B',
    kind: 'interactive',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'A coil seen in cross-section. Turn up the current or the turns and the field lines crowd in; slide in an iron core and the flux multiplies until the iron saturates.',
    howto:
      '* Each circle is a bundle of turns cut through: **⊙** current coming toward you, **⊗** current going away. The fields of the turns add up inside the coil and largely cancel between neighboring turns.\n' +
      '* Raise the **Current** or the **Turns**: the magnetomotive force $NI$ (ampere-turns) and the field intensity $H = NI/l$ rise in proportion.\n' +
      '* Switch the **Core** to iron: the flux density jumps by about a thousand times — until the iron **saturates** and stops helping.\n' +
      '* **Reverse** the current and the poles swap. The compasses at the ends show the field direction.\n' +
      '* The number of lines drawn grows with B on a compressed scale, so both air and iron fit on screen. The readouts assume a 10 cm long coil with a 3 cm² cross-section and, with the iron core, a closed iron path of that length (as on a ring core). A short open rod would give much less, because its flux has to return through the air.',
    defaults: { I: 0.5, N: 200, core: 'air', reverse: false },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? Math.max(360, w * 0.92) : Math.min(470, Math.max(360, w * 0.5))) });
      const g = c.g;
      const NS = [50, 100, 200, 500, 1000];
      let I = Number(params.I);
      let N = Number(params.N);
      let core = params.core === 'iron' ? 'iron' : 'air';
      let rev = !!params.reverse;
      let wireFields = false;
      let lines = null;
      let flowPh = 0;
      let lastNote = '';
      const LEN = 0.1; // m
      const AREA = 3e-4; // m²
      const BS = 1.6;
      const MUI = 2000;

      const mmf = () => N * I;
      const Hf = () => mmf() / LEN;
      const Bf = () => (core === 'iron' ? BS * Math.tanh((MU0 * MUI * Hf()) / BS) + MU0 * Hf() : MU0 * Hf());
      const muR = () => (Hf() > 0 ? Bf() / (MU0 * Hf()) : core === 'iron' ? MUI : 1);
      const nLines = () => (I <= 0 ? 0 : K.clamp(Math.round((c.W < 560 ? 3.4 : 4.6) * Math.log2(1 + Bf() / 0.0015)), 2, c.W < 560 ? 14 : 22));

      function geo() {
        const W = c.W;
        const H = c.H;
        const narrow = W < 560;
        const cw = narrow ? W * 0.62 : Math.min(W * 0.42, 420);
        const ch = narrow ? H * 0.2 : Math.min(H * 0.24, 110);
        const cx = narrow ? W * 0.5 : W * 0.46;
        const cy = narrow ? H * 0.42 : H * 0.44;
        const n = narrow ? 9 : 12;
        const wr = Math.min(10, (cw / n) * 0.36);
        const wires = [];
        const sgn = rev ? -1 : 1;
        for (let k = 0; k < n; k++) {
          const x = cx - cw / 2 + ((k + 0.5) * cw) / n;
          wires.push({ x, y: cy - ch / 2, s: sgn }); // top row: current toward you (⊙)
          wires.push({ x, y: cy + ch / 2, s: -sgn }); // bottom row: away (⊗)
        }
        return { W, H, narrow, cw, ch, cx, cy, n, wr, wires };
      }
      /**
       * Field outside the coil from the "pole" picture: the coil's ends act like sheets of north and
       * south magnetism (as for a bar magnet). Screen axes; arbitrary units.
       */
      function fieldAt(Gm, x, y) {
        let bx = 0;
        let by = 0;
        const sgn = rev ? -1 : 1;
        const half = Gm.ch / 2 - Gm.wr;
        const xr = Gm.cx + Gm.cw / 2;
        const xl = Gm.cx - Gm.cw / 2;
        for (let k = 0; k < 7; k++) {
          const yy = Gm.cy - half + ((k + 0.5) / 7) * 2 * half;
          [[xr, sgn], [xl, -sgn]].forEach(([xx, q]) => {
            const dx = x - xx;
            const dy = y - yy;
            const r2 = dx * dx + dy * dy + 9;
            const f = q / (r2 * Math.sqrt(r2));
            bx += f * dx;
            by += f * dy;
          });
        }
        return [bx, by];
      }
      function buildLines(Gm) {
        const n = nLines();
        const out = [];
        if (!n) return out;
        const bounds = { x: 0, y: 0, w: Gm.W, h: Gm.H };
        const sgn = rev ? -1 : 1;
        const xr = Gm.cx + Gm.cw / 2;
        const xl = Gm.cx - Gm.cw / 2;
        const xN = sgn > 0 ? xr : xl;
        const xS = sgn > 0 ? xl : xr;
        const half = Gm.ch / 2 - Gm.wr * 1.7;
        const inCoil = (x, y) => x > xl - 2 && x < xr + 2 && Math.abs(y - Gm.cy) < Gm.ch / 2 + Gm.wr;
        const F = (x, y) => fieldAt(Gm, x, y);
        for (let k = 0; k < n; k++) {
          const y0 = Gm.cy - half + ((k + 0.5) / n) * 2 * half;
          const sx = xN + sgn * 3;
          let pts = K.traceLine(F, sx, y0, { dir: 1, step: 3.5, maxSteps: 1600, bounds, stop: (x, y) => inCoil(x, y) && Math.abs(x - xN) > 6 });
          const e = pts[pts.length - 1];
          let loopPts;
          if (inCoil(e[0], e[1])) {
            // closed: outside from the N end around to the S end, then straight back through the coil
            loopPts = [[xS, y0]].concat([[xN, y0]], pts);
            out.push({ pts: loopPts, closed: true });
          } else {
            // the line leaves the screen: draw the mirror half coming back into the S end
            const back = K.traceLine(F, xS - sgn * 3, y0, { dir: -1, step: 3.5, maxSteps: 1600, bounds, stop: (x, y) => inCoil(x, y) && Math.abs(x - xS) > 6 });
            const head = back.slice().reverse();
            out.push({ pts: head.concat([[xS, y0], [xN, y0]], pts), closed: false, inA: D.pathLength(head.concat([[xS, y0]])) });
          }
        }
        return out;
      }

      function draw(dt) {
        const T = ctx.theme();
        const Gm = geo();
        c.clear();
        if (!lines) lines = buildLines(Gm);
        flowPh += dt * 60 * K.clamp(I / 0.5, 0.2, 3);
        const left = Gm.cx - Gm.cw / 2;
        const right = Gm.cx + Gm.cw / 2;
        const top = Gm.cy - Gm.ch / 2;
        const bot = Gm.cy + Gm.ch / 2;
        // core
        if (core === 'iron') {
          g.save();
          D.roundRect(g, left - 6, top + Gm.wr + 3, Gm.cw + 12, Gm.ch - 2 * Gm.wr - 6, 4);
          const gr = g.createLinearGradient(0, top, 0, bot);
          gr.addColorStop(0, K.mix(T.metal, T.simBg, 0.2));
          gr.addColorStop(0.5, K.mix(T.metal, '#ffffff', T.dark ? 0.05 : 0.35));
          gr.addColorStop(1, K.mix(T.metal, T.simBg, 0.25));
          g.fillStyle = gr;
          g.fill();
          g.restore();
          K.tag(g, 'iron core inside the coil', left + 4, bot + Gm.wr + 16, { size: 10.5, color: T.muted });
        }
        // coil former outline
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.5);
        g.setLineDash([4, 4]);
        g.strokeRect(left - 4, top - Gm.wr - 4, Gm.cw + 8, Gm.ch + 2 * Gm.wr + 8);
        g.restore();
        // field lines
        const fcol = T.field;
        g.save();
        lines.forEach((ln) => {
          K.poly(g, ln.pts, K.alpha(fcol, 0.85), 1.7);
        });
        g.restore();
        lines.forEach((ln, k) => {
          const L = D.pathLength(ln.pts);
          // one arrow inside the coil (pointing to N, staggered so they do not stack) and some outside
          const st = 0.25 + 0.5 * ((k * 0.618) % 1);
          if (ln.closed) {
            const inside = Gm.cw / L;
            K.arrowAlong(g, ln.pts, inside * st, fcol, 8);
            K.arrowAlong(g, ln.pts, inside + (1 - inside) * 0.5, fcol, 8);
          } else {
            const a = ln.inA / L;
            const b = (ln.inA + Gm.cw) / L;
            K.arrowAlong(g, ln.pts, a + (b - a) * st, fcol, 8);
            if (k % 2 === 0) {
              K.arrowAlong(g, ln.pts, a * 0.5, fcol, 8);
              K.arrowAlong(g, ln.pts, b + (1 - b) * 0.5, fcol, 8);
            }
          }
        });
        // single-wire fields
        if (wireFields && I > 0) {
          Gm.wires.forEach((w, k) => {
            if (k % 4 > 1) return;
            [1.9, 3.0].forEach((rr) => {
              g.save();
              g.strokeStyle = K.alpha(T.accent, 0.55);
              g.lineWidth = 1.2;
              g.beginPath();
              g.arc(w.x, w.y, Gm.wr * rr, 0, TAU);
              g.stroke();
              g.restore();
              // direction: counter-clockwise on screen for current toward you
              const a0 = -Math.PI / 2;
              const ccw = w.s > 0;
              K.curvedArrow(g, w.x, w.y, Gm.wr * 3.0, a0, a0 + (ccw ? -0.9 : 0.9), K.alpha(T.accent, 0.75), 1.4);
            });
          });
        }
        // the turns
        Gm.wires.forEach((w) => {
          if (I <= 0) {
            g.save();
            g.fillStyle = T.simBg;
            g.strokeStyle = T.copper;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(w.x, w.y, Gm.wr, 0, TAU);
            g.fill();
            g.stroke();
            g.restore();
          } else if (w.s > 0) K.dotOut(g, w.x, w.y, Gm.wr, T.copper);
          else K.crossIn(g, w.x, w.y, Gm.wr, T.copper);
        });
        // poles and compasses
        const fieldRight = !rev; // with ⊙ on top the field inside points right
        if (I > 0) {
          const ly = Gm.narrow ? top - Gm.wr - 16 : Gm.cy;
          const lo = Gm.narrow ? 0 : Gm.wr + 18;
          const nX = fieldRight ? right + lo : left - lo;
          const sX = fieldRight ? left - lo : right + lo;
          K.tag(g, 'N', nX, ly, { align: 'center', bold: true, size: Gm.narrow ? 16 : 20, color: T.pos });
          K.tag(g, 'S', sX, ly, { align: 'center', bold: true, size: Gm.narrow ? 16 : 20, color: T.neg });
          const cr = Gm.narrow ? 12 : 16;
          const off = Gm.narrow ? 26 : 64;
          K.compass(g, right + Gm.wr + off, Gm.cy, cr, fieldRight ? 0 : Math.PI);
          K.compass(g, left - Gm.wr - off, Gm.cy, cr, fieldRight ? 0 : Math.PI);
        }
        // supply and leads underneath
        const yB = Math.min(Gm.H - 22, bot + Gm.wr + (Gm.narrow ? 70 : 64));
        const bx = Gm.cx;
        const lw = left - Gm.wr - 2;
        const rw = right + Gm.wr + 2;
        const pathL = [[bx - 14, yB], [lw, yB], [lw, bot]];
        const pathR = [[rw, bot], [rw, yB], [bx + 14, yB]];
        D.wire(g, pathL);
        D.wire(g, pathR);
        // the current leaves the + terminal (on the right unless reversed): i runs inside from − to +
        D.battery(g, bx - 14, yB, bx + 14, yB, { flip: !rev, i: rev ? -I : I });
        K.tag(g, ctx.fmt(I, 'A') + ' × ' + N + ' turns = ' + EL.util.sig(mmf(), 3) + ' At', bx, yB + 24, { align: 'center', size: 11.5, bold: true, mono: true });
        if (I > 0) {
          // current leaves the + terminal: with ⊙ on top it enters the coil at the right-hand end
          const dir = rev ? -1 : 1;
          D.flow(g, [[bx + 14, yB], [rw, yB], [rw, bot]], flowPh, { spacing: 20, r: 3, dir });
          D.flow(g, [[lw, bot], [lw, yB], [bx - 14, yB]], flowPh, { spacing: 20, r: 3, dir });
        }
        // grip-rule hint
        if (I > 0 && !Gm.narrow) {
          const hx = fieldRight ? right + Gm.wr + 64 : left - Gm.wr - 64;
          const hy = top - Gm.wr - 34;
          K.tag(g, 'right-hand grip: fingers follow the current,', hx, hy - 8, { align: 'center', size: 10.5, color: T.muted });
          K.tag(g, 'thumb points to N', hx, hy + 6, { align: 'center', size: 10.5, color: T.muted });
        }
        // readouts
        const B = Bf();
        roF.set(EL.util.sig(mmf(), 3) + ' At');
        roH.set(EL.util.sig(Hf(), 3) + ' At/m');
        roB.set(ctx.fmt(B, 'T'));
        roPhi.set(ctx.fmt(B * AREA, 'Wb'));
        roMu.set(core === 'iron' ? EL.util.sig(muR(), 3) : '1 (air)');
        narrate(B);
      }

      function narrate(B) {
        let n;
        if (I <= 0) n = 'No current, no field. Raise the current.';
        else if (core === 'air') n = 'Inside the coil the fields of all the turns point the same way and add up to a strong, even field; outside they spread out and return from the **N** end to the **S** end, just like a bar magnet’s. In air $B = \\mu_0 H$ — only ' + ctx.fmt(B, 'T') + ' here. Try an **iron core**.';
        else if (muR() > MUI * 0.6) n = 'The iron core lines its domains up with the coil’s field and multiplies the flux density about **' + EL.util.sig(muR(), 2) + ' times**: B = ' + ctx.fmt(B, 'T') + ' from the same ' + EL.util.sig(mmf(), 3) + ' ampere-turns. Keep raising the current…';
        else n = '**Saturation.** Nearly every domain in the iron is already aligned, so extra ampere-turns add little: the relative permeability has fallen to ' + EL.util.sig(muR(), 2) + '. B is ' + ctx.fmt(B, 'T') + ' — iron saturates at about 1.5–2 T.';
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        draw(dt);
        ctx.emit(state());
      });
      ctx.playbar(loop);
      const sI = ctx.slider({ label: 'Current I', min: 0, max: 2, step: 0.05, value: I, fmt: (v) => ctx.fmt(v, 'A'), onInput: (v) => { I = v; lines = null; loop.redraw(); } });
      const sN = ctx.slider({ label: 'Turns N', min: 0, max: NS.length - 1, step: 1, value: Math.max(0, NS.indexOf(N)), fmt: (k) => String(NS[k]), onInput: (k) => { N = NS[k]; lines = null; loop.redraw(); } });
      const segC = ctx.segmented({ label: 'Core', options: [['air', 'Air'], ['iron', 'Iron']], value: core, onChange: (v) => { core = v; lines = null; loop.redraw(); } });
      const tR = ctx.toggle({ label: 'Reverse current', value: rev, onChange: (v) => { rev = v; lines = null; loop.redraw(); } });
      ctx.toggle({ label: 'Fields of single turns', value: wireFields, onChange: (v) => { wireFields = v; loop.redraw(); } });
      const roF = ctx.readout('mmf = NI');
      const roH = ctx.readout('H = NI / l');
      const roB = ctx.readout('Flux density B', { color: 'var(--c-field)' });
      const roPhi = ctx.readout('Flux Φ = BA');
      const roMu = ctx.readout('Relative permeability');
      c.onResize(() => (lines = null));

      function state() {
        return { I, N, core, reverse: rev, mmf: mmf(), H: Hf(), B: Bf(), flux: Bf() * AREA, muR: muR() };
      }
      return {
        state,
        set(p) {
          if (p.I != null) { I = Number(p.I); sI.set(I); }
          // the slider only has the listed numbers of turns: take the nearest one
          if (p.N != null) { const want = Number(p.N); N = NS.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)); sN.set(NS.indexOf(N)); }
          if (p.core) { core = p.core; segC.set(core); }
          if (p.reverse != null) { rev = !!p.reverse; tR.input.checked = rev; }
          lines = null;
          loop.redraw();
        },
      };
    },
  });

  /* ======================================================================
   * bh-hysteresis
   * A Preisach model: the core is a population of tiny "switches" (domains) that flip up when H
   * passes their own up-threshold and down when H falls below their down-threshold.
   * ==================================================================== */
  const MATERIALS = {
    soft: { name: 'Soft iron', Hc: 80, sc: 0.75, sh: 0.4, Bs: 1.5, fIrr: 0.86, aRev: 140, Hmax: 500 },
    ferrite: { name: 'Soft ferrite', Hc: 16, sc: 0.85, sh: 0.45, Bs: 0.42, fIrr: 0.8, aRev: 30, Hmax: 100 },
    hard: { name: 'Hard steel (magnet)', Hc: 8000, sc: 0.22, sh: 0.16, Bs: 1.25, fIrr: 0.95, aRev: 9000, Hmax: 20000 },
  };
  function halton(i, b) {
    let f = 1;
    let r = 0;
    while (i > 0) {
      f /= b;
      r += f * (i % b);
      i = Math.floor(i / b);
    }
    return r;
  }
  function makeHysterons(m, n) {
    const hs = [];
    for (let k = 1; k <= n; k++) {
      const u1 = Math.max(1e-6, halton(k, 2));
      const u2 = halton(k, 3);
      const rr = Math.sqrt(-2 * Math.log(u1));
      const z0 = rr * Math.cos(TAU * u2);
      const z1 = rr * Math.sin(TAU * u2);
      const cen = z0 * m.sc * m.Hc;
      const half = m.Hc * Math.exp(z1 * m.sh);
      hs.push({ a: cen + half, b: cen - half, s: 0 });
    }
    // demagnetized start: pairs of undecided switches point opposite ways
    let flip = 1;
    hs.forEach((h) => {
      if (h.a <= 0) h.s = 1;
      else if (h.b >= 0) h.s = -1;
      else {
        h.s = flip;
        flip = -flip;
      }
    });
    return hs;
  }

  /**
   * The major loop and the initial magnetization curve of one of the materials above, from the same model as
   * the sim, for the lesson figure: {initial: [[H, B]…], loop: [[H, B]…] (rising branch, then falling), Br, Hc, m}.
   */
  K.bhMajorLoop = function (key, n) {
    const m = MATERIALS[key] || MATERIALS.soft;
    const hs = makeHysterons(m, 600);
    n = n || 80;
    const mean = () => {
      let s = 0;
      for (const h of hs) s += h.s;
      return s / hs.length;
    };
    const at = (H) => {
      for (const h of hs) {
        if (H >= h.a) h.s = 1;
        else if (H <= h.b) h.s = -1;
      }
      return [H, m.Bs * (m.fIrr * mean() + (1 - m.fIrr) * Math.tanh(H / m.aRev)) + MU0 * H];
    };
    const initial = [];
    for (let k = 0; k <= n / 2; k++) initial.push(at((m.Hmax * k * 2) / n));
    const loop = [];
    at(-m.Hmax * 1.05);
    for (let k = 0; k <= n; k++) loop.push(at(-m.Hmax + (2 * m.Hmax * k) / n));
    for (let k = 0; k <= n; k++) loop.push(at(m.Hmax - (2 * m.Hmax * k) / n));
    let Br = 0;
    let Hc = 0;
    for (let k = n + 2; k < loop.length; k++) {
      const [h0, b0] = loop[k - 1];
      const [h1, b1] = loop[k];
      if (h0 >= 0 && h1 < 0) Br = b0 + ((b1 - b0) * (0 - h0)) / (h1 - h0);
      if (b0 >= 0 && b1 < 0) Hc = -(h0 + ((h1 - h0) * (0 - b0)) / (b1 - b0));
    }
    return { initial, loop, Br, Hc, m };
  };

  EL.sim('bh-hysteresis', {
    title: 'The B–H loop: saturation, retentivity and coercivity',
    kind: 'animation',
    category: 'analog',
    subcategory: 'magnetism',
    description: 'Drive the magnetizing force H back and forth through a ring core and trace its B–H loop while the magnetic domains inside flip and line up. Compare soft iron, ferrite and hard magnet steel.',
    howto:
      '* The coil on the ring sets the **field intensity H** (proportional to its current). The plot records the **flux density B** in the core.\n' +
      '* Start from a demagnetized core: B rises along the **initial magnetization curve**, then flattens — **saturation**, when nearly every domain is aligned.\n' +
      '* Bring H back to zero: B does not return to zero. What is left is the **retentivity** (residual flux density, $B_r$). The reverse H needed to bring B to zero is the **coercivity** ($H_c$).\n' +
      '* The magnifier shows a few domains: each flips when H passes its own threshold, and near saturation they all rotate toward H.\n' +
      '* Use **Manual** to drive H yourself, and **Demagnetize** to shrink the loop to nothing with a decaying AC drive.',
    defaults: { material: 'soft', drive: 'ac', amp: 1 },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 620 ? Math.max(560, w * 1.35) : Math.min(470, Math.max(380, w * 0.47))) });
      const g = c.g;
      let matKey = MATERIALS[params.material] ? params.material : 'soft';
      let M = MATERIALS[matKey];
      let drive = params.drive === 'manual' ? 'manual' : 'ac';
      let amp = K.clamp(Number(params.amp) || 1, 0, 1);
      let ghost = true;
      let hs = [];
      let H = 0;
      let phase = 0;
      let trace = [];
      let demag = 0; // >0 while demagnetizing
      let keepPts = 520; // length of the trace kept on the plot (longer for the demagnetizing spiral)
      let major = null; // {pts, Br, Hc}
      let shown = [];
      let lastNote = '';
      let tNow = 0;
      let hist = [];
      const NH = 1400;
      const COIL_N = 200, COIL_L = 0.2; // the winding: turns, and the core's mean path length in meters

      function Mirr() {
        let s = 0;
        for (const h of hs) s += h.s;
        return s / hs.length;
      }
      function apply(Hn) {
        for (const h of hs) {
          if (Hn >= h.a) h.s = 1;
          else if (Hn <= h.b) h.s = -1;
        }
        H = Hn;
      }
      const Bof = (Hn, mi) => M.Bs * (M.fIrr * mi + (1 - M.fIrr) * Math.tanh(Hn / M.aRev)) + MU0 * Hn;
      const B = () => Bof(H, Mirr());

      function computeMajor() {
        const save = hs.map((h) => h.s);
        const pts = [];
        const n = 160;
        apply(-M.Hmax * 1.05);
        for (let k = 0; k <= n; k++) {
          const hh = -M.Hmax + (2 * M.Hmax * k) / n;
          apply(hh);
          pts.push([hh, Bof(hh, Mirr())]);
        }
        for (let k = 0; k <= n; k++) {
          const hh = M.Hmax - (2 * M.Hmax * k) / n;
          apply(hh);
          pts.push([hh, Bof(hh, Mirr())]);
        }
        // Br: B at H = 0 on the way down; Hc: where B crosses zero on the way down
        let Br = 0;
        let Hc = 0;
        for (let k = n + 2; k < pts.length; k++) {
          const [h0, b0] = pts[k - 1];
          const [h1, b1] = pts[k];
          if (h0 >= 0 && h1 < 0) Br = b0 + ((b1 - b0) * (0 - h0)) / (h1 - h0);
          if (b0 >= 0 && b1 < 0) Hc = -(h0 + ((h1 - h0) * (0 - b0)) / (b1 - b0));
        }
        hs.forEach((h, k) => (h.s = save[k]));
        return { pts, Br, Hc };
      }
      function setMaterial(k) {
        matKey = k;
        M = MATERIALS[k];
        hs = makeHysterons(M, NH);
        H = 0;
        phase = 0;
        trace = [[0, B()]];
        tNow = 0;
        hist = [];
        major = computeMajor();
        // domains shown in the magnifier: an even sample, each with its own easy axis
        shown = [];
        const cols = 7;
        const rows = 5;
        for (let k = 0; k < cols * rows; k++) {
          const idx = Math.floor(((k * 37) % (cols * rows) + 0.5) * (NH / (cols * rows)));
          shown.push({ h: hs[idx], axis: (halton(k + 3, 5) - 0.5) * 1.9 });
        }
      }
      setMaterial(matKey);

      function layout() {
        const W = c.W;
        const Hh = c.H;
        if (W >= 620) {
          const lw = Math.min(W * 0.44, 430);
          return { wide: true, left: { x: 6, y: 6, w: lw - 8, h: Hh - 12 }, plot: { x: lw + 4, y: 6, w: W - lw - 10, h: Hh - 12 } };
        }
        const th = Hh * 0.43;
        return { wide: false, left: { x: 6, y: 6, w: W - 12, h: th - 8 }, plot: { x: 6, y: th + 4, w: W - 12, h: Hh - th - 10 } };
      }

      function drawRing(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'RING CORE AND COIL' });
        const withChart = r.h > 330;
        const rh = withChart ? r.h * 0.62 : r.h;
        const cx = r.x + r.w * (r.w > 380 ? 0.33 : 0.3);
        const cy = r.y + rh * 0.55;
        const R = Math.min(r.w * 0.2, rh * 0.31);
        const t = R * 0.36;
        // ring
        g.save();
        g.lineWidth = t;
        g.strokeStyle = K.mix(T.metal, T.simBg, 0.15);
        g.beginPath();
        g.arc(cx, cy, R, 0, TAU);
        g.stroke();
        g.restore();
        // magnetization inside the ring: arrows around the ring, size ∝ B
        const b = B();
        const frac = K.clamp(Math.abs(b) / M.Bs, 0, 1);
        if (frac > 0.03) {
          const col = K.alpha(T.field, 0.35 + 0.6 * frac);
          const n = 6;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * TAU + 0.3;
            const da = 0.28 * (b > 0 ? 1 : -1);
            g.save();
            g.strokeStyle = col;
            g.lineWidth = 1.5 + 3 * frac;
            g.beginPath();
            g.arc(cx, cy, R, a - da, a + da, b < 0);
            g.stroke();
            g.restore();
            const ex = cx + R * Math.cos(a + da);
            const ey = cy + R * Math.sin(a + da);
            const tang = a + da + (b > 0 ? Math.PI / 2 : -Math.PI / 2);
            D.arrow(g, ex - Math.cos(tang) * 2, ey - Math.sin(tang) * 2, ex + Math.cos(tang) * 4, ey + Math.sin(tang) * 4, { color: col, width: 1, head: 6 + 5 * frac });
          }
        }
        // winding on the left side of the ring
        const nT = 7;
        for (let k = 0; k < nT; k++) {
          const a = Math.PI * (0.72 + (0.56 * k) / (nT - 1));
          const x = cx + R * Math.cos(a);
          const y = cy + R * Math.sin(a);
          g.save();
          g.translate(x, y);
          g.rotate(a);
          g.strokeStyle = T.copper;
          g.lineWidth = 2.6;
          g.beginPath();
          g.ellipse(0, 0, t * 0.75, t * 0.32, 0, 0, TAU);
          g.stroke();
          g.restore();
        }
        // leads and supply
        const a0 = Math.PI * 0.72;
        const a1 = Math.PI * 1.28;
        const p0 = [cx + (R + t * 0.7) * Math.cos(a0), cy + (R + t * 0.7) * Math.sin(a0)];
        const p1 = [cx + (R + t * 0.7) * Math.cos(a1), cy + (R + t * 0.7) * Math.sin(a1)];
        const xs = r.x + 22;
        D.wire(g, [p1, [xs, p1[1]], [xs, cy - 14]], { width: 2 });
        D.wire(g, [p0, [xs, p0[1]], [xs, cy + 14]], { width: 2 });
        // the coil current, for the multimeter: H = NI/l for a winding of 200 turns on a 20 cm mean path
        const Icoil = (H * COIL_L) / COIL_N;
        D.acSource(g, xs, cy - 14, xs, cy + 14, { r: 11, i: -Icoil });
        D.meterPart(g, 'inductor', p1[0], p1[1], p0[0], p0[1], { i: Icoil });
        D.label(g, 'coil: ' + COIL_N + ' turns, ' + COIL_L * 100 + ' cm path', r.x + 10, cy + R + t / 2 + 16, { size: 10, color: T.muted });
        const Ipk = H / M.Hmax;
        if (Math.abs(Ipk) > 0.03) {
          const dir = Ipk > 0 ? 1 : -1;
          D.flow(g, [[xs, cy - 14], [xs, p1[1]], p1], phase * 120, { spacing: 16, r: 2.6, dir });
          D.flow(g, [p0, [xs, p0[1]], [xs, cy + 14]], phase * 120, { spacing: 16, r: 2.6, dir });
        }
        K.tag(g, 'H = ' + EL.util.sig(H, 3).replace('-', '−') + ' At/m', cx, r.y + 30, { align: 'center', size: 11.5, bold: true, mono: true, color: T.accent });
        // magnifier with domains
        const mx = r.x + r.w * (r.w > 380 ? 0.76 : 0.75);
        const my = cy;
        const mr = Math.min(r.w * 0.21, rh * 0.36);
        const zx = cx + R;
        const zy = cy;
        g.save();
        g.strokeStyle = K.alpha(T.muted, 0.6);
        g.setLineDash([3, 3]);
        g.beginPath();
        g.moveTo(zx, zy - t / 2);
        g.lineTo(mx - mr * 0.7, my - mr * 0.7);
        g.moveTo(zx, zy + t / 2);
        g.lineTo(mx - mr * 0.7, my + mr * 0.7);
        g.stroke();
        g.setLineDash([]);
        g.beginPath();
        g.arc(zx, zy, t * 0.62, 0, TAU);
        g.stroke();
        g.restore();
        g.save();
        g.beginPath();
        g.arc(mx, my, mr, 0, TAU);
        g.fillStyle = K.mix(T.metal, T.simBg, 0.6);
        g.fill();
        g.clip();
        const cols = 7;
        const rows = 5;
        const cw = (mr * 2) / cols;
        const ch = (mr * 2) / rows;
        const rot = Math.tanh(Math.abs(H) / (M.Hmax * 0.45)); // reversible rotation toward H
        shown.forEach((d, k) => {
          const ix = k % cols;
          const iy = Math.floor(k / cols);
          const x0 = mx - mr + ix * cw;
          const y0 = my - mr + iy * ch;
          const up = d.h.s > 0;
          g.fillStyle = K.alpha(up ? T.pos : T.neg, T.dark ? 0.3 : 0.2);
          g.fillRect(x0 + 0.5, y0 + 0.5, cw - 1, ch - 1);
          // arrow along the easy axis, rotated toward H near saturation
          let a = up ? d.axis : d.axis + Math.PI;
          const target = H >= 0 ? 0 : Math.PI;
          let dd = Math.atan2(Math.sin(target - a), Math.cos(target - a));
          a += dd * rot * 0.9;
          const l = Math.min(cw, ch) * 0.34;
          const xc = x0 + cw / 2;
          const yc = y0 + ch / 2;
          D.arrow(g, xc - Math.cos(a) * l, yc + Math.sin(a) * l, xc + Math.cos(a) * l, yc - Math.sin(a) * l, { color: up ? T.pos : T.neg, width: 1.8, head: 6 });
        });
        g.restore();
        g.save();
        g.strokeStyle = T.muted;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(mx, my, mr, 0, TAU);
        g.stroke();
        g.restore();
        const nUp = shown.filter((d) => d.h.s > 0).length;
        K.tag(g, 'domains (magnified)', mx, my + mr + 12, { align: 'center', size: 10.5, color: T.muted });
        K.tag(g, nUp + ' of ' + shown.length + ' point →', mx, my - mr - 10, { align: 'center', size: 10.5, color: T.muted, mono: true });
        if (withChart) drawTime(T, { x: r.x + 8, y: r.y + rh + 4, w: r.w - 16, h: r.h - rh - 12 });
      }

      /** H and B against time: B is not a copy of H — it lags behind and flattens at the tops. */
      function drawTime(T, r) {
        const span = 9;
        const t1 = Math.max(span, tNow);
        const map = K.chart(g, r, {
          x: [t1 - span, t1], y: [-1.15, 1.15], ticksX: 3, ticksY: 2, tickLabels: false, padL: 14,
          title: 'H AND B AGAINST TIME  →',
          series: [
            { pts: hist.map((p) => [p[0], p[1]]), color: T.accent, width: 2 },
            { pts: hist.map((p) => [p[0], p[2]]), color: T.analog, width: 2.4 },
          ],
        });
        const lx = r.x + r.w - 12;
        D.label(g, 'B (core)', lx, r.y + 13, { align: 'right', size: 11, bold: true, color: T.analog });
        D.label(g, 'H (coil) ·', lx - K.textW(g, 'B (core)', 11, true) - 5, r.y + 13, { align: 'right', size: 11, bold: true, color: T.accent });
      }

      function drawPlot(T, r) {
        K.panel(g, r.x, r.y, r.w, r.h, { title: 'B–H CURVE  ·  ' + M.name.toUpperCase() });
        const pa = { x: r.x + 52, y: r.y + 34, w: r.w - 52 - 16, h: r.h - 34 - 34 };
        const yTop = Math.ceil(M.Bs * 1.15 * 10) / 10;
        const fmtH = (v) => (Math.abs(v) >= 1000 ? EL.util.sig(v / 1000, 3) + 'k' : EL.util.sig(v, 3));
        const map = D.axes(g, pa, { x: [-M.Hmax, M.Hmax], y: [-yTop, yTop], ticksX: 4, ticksY: 4, fmtX: fmtH, fmtY: (v) => EL.util.sig(v, 2) });
        D.label(g, 'B (T)', pa.x + pa.w / 2 + 6, pa.y - 6, { size: 11, color: T.muted });
        D.label(g, 'H (At/m)', pa.x + pa.w, pa.y + pa.h + 26, { align: 'right', size: 11, color: T.muted });
        g.save();
        g.beginPath();
        g.rect(pa.x, pa.y - 2, pa.w, pa.h + 4);
        g.clip();
        // air for comparison
        K.poly(g, [[map.X(-M.Hmax), map.Y(-MU0 * M.Hmax)], [map.X(M.Hmax), map.Y(MU0 * M.Hmax)]], K.alpha(T.muted, 0.8), 1.3, [6, 4]);
        // ghost of the full loop
        if (ghost && major) K.poly(g, major.pts.map((p) => [map.X(p[0]), map.Y(p[1])]), K.alpha(T.analog, 0.28), 4);
        // the trace, fading with age
        const n = trace.length;
        for (let k = 1; k < n; k++) {
          const a = k / n;
          K.poly(g, [[map.X(trace[k - 1][0]), map.Y(trace[k - 1][1])], [map.X(trace[k][0]), map.Y(trace[k][1])]], K.alpha(T.analog, 0.25 + 0.75 * a), 2.6);
        }
        g.restore();
        K.tag(g, 'air: B = µ₀H', map.X(M.Hmax * 0.97), map.Y(0) + 12, { align: 'right', size: 10, color: T.muted });
        // landmarks of the major loop
        if (major) {
          const lm = (x, y, txt, ax, ay, al) => {
            D.dot(g, map.X(x), map.Y(y), 4, T.accent);
            K.tag(g, txt, map.X(x) + ax, map.Y(y) + ay, { size: 10.5, bold: true, color: T.accent, align: al || 'left' });
          };
          lm(0, major.Br, 'B_r (retentivity)', 6, -10);
          lm(-major.Hc, 0, 'H_c (coercivity)', -6, 14, 'right');
          const bs = Bof(M.Hmax, 1);
          K.dashed(g, pa.x, map.Y(bs), pa.x + pa.w, map.Y(bs), K.alpha(T.accent, 0.5), [2, 4]);
          K.tag(g, 'saturation', pa.x + pa.w - 4, map.Y(bs) - 10, { align: 'right', size: 10.5, color: T.accent });
        }
        // operating point
        D.dot(g, map.X(H), map.Y(B()), 6, T.warn);
        D.dot(g, map.X(H), map.Y(B()), 2.5, T.simBg);
      }

      function step(dt) {
        if (!dt) return;
        if (demag > 0) {
          phase += dt * 1.1;
          const env = Math.exp(-(phase - demag) * 0.3);
          const Hn = M.Hmax * env * Math.sin(TAU * phase);
          apply(Hn);
          if (env < 0.02) {
            demag = 0;
            apply(0);
            phase = 0;
            amp = 0;
            sA.set(0);
          }
        } else if (drive === 'ac') {
          phase += dt * 0.22;
          apply(M.Hmax * amp * Math.sin(TAU * phase));
        }
        // a point is added only when it moves, so the demagnetizing spiral stays on the plot afterward
        const bNow = B();
        const lastPt = trace[trace.length - 1];
        if (!lastPt || lastPt[0] !== H || lastPt[1] !== bNow) {
          trace.push([H, bNow]);
          while (trace.length > keepPts) trace.shift();
        }
        tNow += dt;
        hist.push([tNow, H / M.Hmax, B() / (M.Bs * 1.05)]);
        while (hist.length && hist[0][0] < tNow - 9.5) hist.shift();
      }

      function draw() {
        const T = ctx.theme();
        const Lo = layout();
        c.clear();
        drawRing(T, Lo.left);
        drawPlot(T, Lo.plot);
        const b = B();
        roH.set(EL.util.sig(H, 3).replace('-', '−') + ' At/m');
        roB.set(EL.util.sig(b, 3).replace('-', '−') + ' T');
        // on the parts of the loop where B and H point opposite ways the ratio is not a permeability
        roMu.set(Math.abs(H) > M.Hmax * 0.01 && b * H > 0 ? EL.util.sig(b / (MU0 * H), 3) : '—');
        roBr.set(EL.util.sig(major.Br, 3) + ' T');
        roHc.set(EL.util.sig(major.Hc, 3) + ' At/m');
        narrate(b);
      }

      function narrate(b) {
        let n;
        const f = Math.abs(b) / M.Bs;
        if (demag > 0) n = '**Demagnetizing.** An alternating H that dies away slowly drives the core around smaller and smaller loops, until the domains are left pointing in random directions and B settles at zero. Tape heads and old TV screens were “degaussed” this way.';
        else if (Math.abs(H) < M.Hmax * 0.04 && f > 0.15) n = '**H ≈ 0 but B is not.** The aligned domains stay put: this leftover flux density is the **retentivity** (residual magnetism). To remove it you must drive H the other way — as far as the **coercivity**, ' + EL.util.sig(major.Hc, 3) + ' At/m, for this material.';
        else if (f > 0.85) n = '**Saturation.** Nearly every domain points along H; pushing H further adds only the tiny $\\mu_0 H$ of empty space, so the curve flattens.';
        else if (f < 0.1 && Math.abs(H) < M.Hmax * 0.04) n = 'The core is **demagnetized**: equal numbers of domains point each way, so B = 0. Let H rise and watch B climb steeply — the material multiplies the field many hundreds of times compared with air (the dashed line).';
        else n = matKey === 'hard' ? 'A **hard** magnetic material: a wide, square loop. It takes a huge reverse H to undo the magnetization, which is exactly what you want in a permanent magnet.' : matKey === 'ferrite' ? 'A soft **ferrite**: a narrow loop and a low saturation flux density, but it is a poor conductor, so it can be used at high frequencies without large eddy currents.' : '**Soft iron**: a tall, narrow loop. It magnetizes easily, and although this closed ring keeps a good deal of flux at H = 0, a very small reverse H (the coercivity) wipes it out — ideal for electromagnets, relays and transformer cores, where the loop area is energy lost as heat on every cycle.';
        if (n !== lastNote) {
          lastNote = n;
          ctx.note(n);
        }
      }

      const loop = ctx.loop((dt) => {
        const n = Math.max(1, Math.ceil(dt / 0.01));
        for (let k = 0; k < n; k++) step(dt / n);
        draw();
        ctx.emit(state());
      });
      ctx.playbar(loop, {
        reset: () => {
          setMaterial(matKey);
          demag = 0;
        },
      });
      const selM = ctx.select({
        label: 'Material',
        options: Object.keys(MATERIALS).map((k) => [k, MATERIALS[k].name]),
        value: matKey,
        onChange: (v) => {
          setMaterial(v);
          keepPts = 520;
          demag = 0;
          sH.set(0);
          loop.redraw();
        },
      });
      const segD = ctx.segmented({
        label: 'Drive',
        options: [['ac', 'AC sweep'], ['manual', 'Manual']],
        value: drive,
        onChange: (v) => {
          drive = v;
          keepPts = 520;
          demag = 0;
          if (v === 'manual') {
            loop.pause();
            sH.set(H / M.Hmax);
          } else if (EL.settings.get('motion') !== 'reduced') loop.play();
          loop.redraw();
        },
      });
      const sA = ctx.slider({ label: 'AC amplitude', min: 0, max: 1, step: 0.05, value: amp, fmt: (v) => Math.round(v * 100) + ' %', onInput: (v) => { amp = v; keepPts = 520; } });
      const sH = ctx.slider({
        label: 'Manual H',
        min: -1, max: 1, step: 0.01, value: 0,
        fmt: (v) => EL.util.sig(v * M.Hmax, 3) + ' At/m',
        onInput: (v) => {
          if (drive !== 'manual') {
            drive = 'manual';
            segD.set('manual');
            loop.pause();
          }
          demag = 0;
          apply(v * M.Hmax);
          trace.push([H, B()]);
          if (trace.length > 900) trace.shift();
          loop.redraw();
        },
      });
      ctx.button('Demagnetize', () => {
        drive = 'ac';
        segD.set('ac');
        phase = 0.0001;
        demag = phase;
        keepPts = 1600;
        loop.play();
      });
      ctx.toggle({ label: 'Show full loop', value: ghost, onChange: (v) => { ghost = v; loop.redraw(); } });
      const roH = ctx.readout('Field intensity H', { color: 'var(--c-accent)' });
      const roB = ctx.readout('Flux density B', { color: 'var(--c-analog)' });
      const roMu = ctx.readout('µr = B / µ₀H');
      const roBr = ctx.readout('Retentivity Br');
      const roHc = ctx.readout('Coercivity Hc');

      function state() {
        return { material: matKey, drive, H, B: B(), Br: major.Br, Hc: major.Hc, M: Mirr() };
      }
      return {
        state,
        set(p) {
          if (p.material && MATERIALS[p.material]) {
            setMaterial(p.material);
            selM.input.value = p.material;
          }
          if (p.H != null) {
            drive = 'manual';
            segD.set('manual');
            loop.pause();
            apply(Number(p.H));
            trace.push([H, B()]);
          }
          loop.redraw();
        },
      };
    },
  });
})();
