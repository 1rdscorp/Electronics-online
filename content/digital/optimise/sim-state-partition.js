/* Sim: state-partition (animation) — the partitioning method of state minimisation.
 * A state table and a state diagram, with every state coloured by the block it belongs to.
 * P1 puts all states in one block; P2 splits them by output; every further pass colours each
 * next-state entry by the block of that successor, and a block whose rows show different colour
 * patterns splits. When a pass changes nothing the blocks are the equivalent states, and the
 * animation merges each block into one state.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const O = EL.optKit;

  const PHASE = 3.2; // seconds per step
  const HOLD = 1.4; // pause after a step

  EL.sim('state-partition', {
    title: 'State minimisation by partitioning',
    kind: 'animation',
    category: 'digital',
    subcategory: 'state-machines',
    description: 'Watch the partitioning method at work: states coloured by block in a state table and a state diagram, split pass by pass ($P_1 \\to P_2 \\to \\dots$) until nothing changes, then merged into the minimal machine.',
    howto:
      '* Each colour is one **block** of the current partition: states that might still be equivalent.\n' +
      '* **P₂** splits the states by their output. From then on, every next-state entry in the table takes the colour of the block its state is in. Rows of one block with **different colour patterns** cannot be equivalent, so the block splits.\n' +
      '* When a pass splits nothing, each block is a set of equivalent states; the last step merges them.\n' +
      '* Use **Next** and **Back** to go step by step, or let it play. **Machine** chooses the example.',
    defaults: { preset: 'm7', step: 0 },
    create(root, params, ctx) {
      O.css();
      let preset = O.MACHINES[params.preset] ? params.preset : 'm7';
      let M = O.MACHINES[preset];
      let steps = O.partition(M);
      let merged = O.merge(M, steps[steps.length - 1].blocks);
      const mName = (st) => {
        const b = merged.blocks.find((q) => q.includes(st));
        return b ? b.join('') : st;
      };
      let s = Math.max(0, Math.min(steps.length, Number(params.step) || 0)); // steps.length = the merged view
      let u = s === 0 ? 1 : 0; // progress inside the step (0..1)
      let hold = 0;
      const say = K.narrator(ctx);

      const nSteps = () => steps.length + 1;
      const narrowW = 640;
      const tableW = () => (M.moore ? 214 : 262);
      const histH = () => steps.length * 19 + 22;
      const heightFor = (w) => (w < narrowW ? 30 + 24 + M.states.length * 25 + 14 + histH() + Math.min(400, w * 1.0) : Math.max(24 + M.states.length * 25 + 30 + histH(), 360) + 16);
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;

      /* ---------------------------------------------------------- helpers */
      const blockOf = (step, st) => {
        const P = steps[Math.min(step, steps.length - 1)];
        for (let i = 0; i < P.blocks.length; i++) if (P.blocks[i].includes(st)) return { i, id: P.ids[i] };
        return { i: 0, id: 0 };
      };
      const colorOf = (t, id) => O.blockColors(t)[id % 8];
      const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      // which partition colours the states, and which one colours the successors
      const stateStep = () => (s >= steps.length ? steps.length - 1 : u >= 0.72 ? s : Math.max(0, s - 1));
      const succStep = () => (s >= 2 && s < steps.length ? s - 1 : -1);
      const rowOrder = (step) => {
        const P = steps[step];
        return [].concat(...P.blocks);
      };

      /* ---------------------------------------------------------- narration */
      function narrate() {
        const k = s;
        if (k >= steps.length) {
          const fin = steps[steps.length - 1].blocks;
          const groups = fin.filter((b) => b.length > 1).map((b) => b.join(' ≡ '));
          return say('**Merge.** Each block becomes one state, named after its first member: ' + groups.join(', ') + '. Every transition into a removed state now goes to its partner. The machine needs **' + fin.length + ' states instead of ' + M.states.length + '**' + (Math.ceil(Math.log2(fin.length)) < Math.ceil(Math.log2(M.states.length)) ? ' — and ' + Math.ceil(Math.log2(fin.length)) + ' flip-flops instead of ' + Math.ceil(Math.log2(M.states.length)) + '.' : ' (the same number of flip-flops in binary, but less next-state logic).'));
        }
        const P = steps[k];
        const name = 'P' + (k + 1);
        if (k === 0) return say('**' + name + ' = ' + O.partText(P.blocks) + '.** Start by assuming that any state might be equivalent to any other: all states in one block.');
        if (k === 1) {
          const by = P.blocks.map((b) => '(' + b.join('') + ')' + (M.moore ? ' with z = ' + M.out[b[0]] : ' with outputs ' + O.outText(M, b[0]))).join(', ');
          return say('**' + name + ' = ' + O.partText(P.blocks) + '.** States with different outputs can never be equivalent, so split by ' + (M.moore ? 'the output z' : 'the output row (z for w = 0 and for w = 1)') + ': ' + by + '.');
        }
        const prev = steps[k - 1];
        const pName = 'P' + k;
        if (!P.split.length) return say('**' + name + ' = ' + pName + '.** Every block passes the test: within each block, all states have successors in the same blocks for both inputs. Nothing splits, so the procedure stops — the states in each block are **equivalent**.');
        const parts = [];
        prev.blocks.forEach((b) => {
          if (b.length < 2) return;
          const sp = P.split.find((x) => x.from.join() === b.join());
          const cols = M.cols
            .map((cv, ci) => {
              const succ = b.map((st) => M.next[st][ci]);
              const same = new Set(succ.map((q) => blockOf(k - 1, q).i)).size === 1;
              return { cv, succ, same };
            })
            .filter((x) => sp || x);
          if (sp) {
            const bad = cols.find((x) => !x.same);
            parts.push('in (' + b.join('') + ') the ' + bad.cv + '-successors ' + bad.succ.join(', ') + ' lie in different blocks of ' + pName + ', so it splits into ' + sp.into.map((q) => '(' + q.join('') + ')').join(''));
          } else parts.push('(' + b.join('') + ') stays together');
        });
        return say('**' + name + ' = ' + O.partText(P.blocks) + '.** Colour each next state by its block in ' + pName + '. ' + parts.join('; ') + '.');
      }

      /* ---------------------------------------------------------- drawing */
      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        const H = c.H;
        const narrow = W < narrowW;
        const tw = tableW();
        const rowH = 25;
        const tx = narrow ? Math.max(8, (W - tw) / 2) : 10;
        const ty = 8;
        const tableH = 24 + M.states.length * rowH;
        drawTable(t, tx, ty, tw, rowH);
        const hx = narrow ? tx : 10;
        const hy = ty + tableH + 14;
        drawHistory(t, hx, hy, narrow ? W - 2 * hx : tw + 40);
        const dr = narrow ? { x: 8, y: hy + histH(), w: W - 16, h: H - (hy + histH()) - 6 } : { x: tw + 40, y: 6, w: W - tw - 50, h: H - 12 };
        drawDiagram(t, dr);
      }

      function drawTable(t, x, y, w, rowH) {
        const merging = s >= steps.length;
        const MM = merging ? merged : M;
        const cols = M.moore ? [52, 54, 54, 46] : [52, 50, 50, 54, 54];
        const head = M.moore ? ['state', 'w = 0', 'w = 1', 'z'] : ['state', 'w = 0', 'w = 1', 'z (0)', 'z (1)'];
        const cx = [];
        let acc = x;
        cols.forEach((cw) => {
          cx.push(acc);
          acc += cw;
        });
        K.panel(g, x - 4, y - 2, w + 8, 24 + MM.states.length * rowH + 6, { r: 8, fill: O.rgba(t.panel, t.dark ? 0.6 : 0.75) });
        head.forEach((hd, i) => D.label(g, hd, cx[i] + cols[i] / 2, y + 11, { align: 'center', size: 11.5, bold: true, color: t.muted }));
        g.strokeStyle = t.line;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, y + 22.5);
        g.lineTo(x + w, y + 22.5);
        g.stroke();
        // row positions (animated reordering)
        const curOrder = merging ? MM.states : rowOrder(stateStep());
        const oldOrder = merging ? MM.states : rowOrder(Math.max(0, s - 1));
        const k = merging ? 1 : ease((u - 0.72) / 0.28);
        const rowY = (st) => {
          const a = oldOrder.indexOf(st);
          const b = curOrder.indexOf(st);
          const f = s >= 1 && !merging ? k : 1;
          return y + 24 + (a + (b - a) * f) * rowH;
        };
        const sStep = stateStep();
        const sucS = succStep();
        const tint = sucS >= 0 ? ease(u / 0.3) : 0;
        // which states are being split off (shown during the middle of a step)
        const splitting = new Set();
        if (s >= 1 && s < steps.length && u > 0.35 && u < 0.95) {
          steps[s].split.forEach((sp) => sp.into.slice(1).forEach((q) => q.forEach((st) => splitting.add(st))));
        }
        MM.states.forEach((st) => {
          const ry = rowY(st);
          const bid = merging ? blockOf(steps.length - 1, st).id : blockOf(sStep, st).id;
          const col = colorOf(t, bid);
          // row band
          g.save();
          g.fillStyle = O.rgba(col, t.dark ? 0.2 : 0.12);
          D.roundRect(g, x - 1, ry + 2, w + 2, rowH - 4, 5);
          g.fill();
          g.fillStyle = col;
          D.roundRect(g, x - 1, ry + 2, 5, rowH - 4, 2);
          g.fill();
          if (splitting.has(st)) {
            g.strokeStyle = t.bad;
            g.lineWidth = 1.6;
            g.setLineDash([4, 3]);
            D.roundRect(g, x - 1, ry + 2, w + 2, rowH - 4, 5);
            g.stroke();
          }
          g.restore();
          D.label(g, merging ? mName(st) : st, cx[0] + cols[0] / 2, ry + rowH / 2, { align: 'center', size: 13, bold: true, mono: true, color: col });
          MM.next[st].forEach((nq, ci) => {
            const ccx = cx[1 + ci] + cols[1 + ci] / 2;
            if (tint > 0 && !merging) {
              const nc = colorOf(t, blockOf(sucS, nq).id);
              g.save();
              g.globalAlpha = tint;
              g.fillStyle = O.rgba(nc, t.dark ? 0.42 : 0.26);
              D.roundRect(g, ccx - 14, ry + 4, 28, rowH - 8, 5);
              g.fill();
              g.strokeStyle = nc;
              g.lineWidth = 1.3;
              g.stroke();
              g.restore();
            }
            D.label(g, merging ? mName(nq) : nq, ccx, ry + rowH / 2, { align: 'center', size: 13, bold: true, mono: true, color: tint > 0.5 && !merging ? colorOf(t, blockOf(sucS, nq).id) : merging ? colorOf(t, blockOf(steps.length - 1, nq).id) : t.ink });
          });
          const outs = M.moore ? [MM.out[st]] : MM.out[st];
          const zHi = s === 1 && !merging ? ease(u / 0.4) : 0;
          outs.forEach((ov, oi) => {
            const ci = 1 + M.cols.length + oi;
            const ccx = cx[ci] + cols[ci] / 2;
            if (zHi > 0) {
              g.save();
              g.globalAlpha = zHi;
              g.strokeStyle = t.accent;
              g.lineWidth = 1.6;
              D.roundRect(g, ccx - 13, ry + 4, 26, rowH - 8, 5);
              g.stroke();
              g.restore();
            }
            D.label(g, String(ov), ccx, ry + rowH / 2, { align: 'center', size: 13, bold: true, mono: true, color: String(ov) === '1' ? t.high : t.muted });
          });
        });
      }

      function drawHistory(t, x, y, w) {
        const upto = Math.min(steps.length - 1, s >= steps.length ? steps.length - 1 : u >= 0.72 ? s : s - 1);
        D.label(g, 'Partitions', x, y + 4, { size: 11.5, bold: true, color: t.muted });
        for (let k = 0; k <= upto; k++) {
          const yy = y + 22 + k * 19;
          const P = steps[k];
          let xx = x;
          xx += D.label(g, 'P_{' + (k + 1) + '} = ', xx, yy, { size: 13, mono: true, bold: k === upto, color: t.ink });
          P.blocks.forEach((b, bi) => {
            const col = colorOf(t, P.ids[bi]);
            xx += D.label(g, '(' + b.join('') + ')', xx, yy, { size: 13, mono: true, bold: true, color: col }) + 1;
          });
          if (k > 0 && k === steps.length - 1) D.label(g, ' = P_{' + k + '} ✓', xx + 4, yy, { size: 12, bold: true, color: t.good });
        }
      }

      function drawDiagram(t, r) {
        const merging = s >= steps.length;
        const R = Math.max(15, Math.min(22, Math.min(r.w, r.h) / 11));
        const mx = R + 26;
        const my = R + 22;
        const map = (p) => [r.x + mx + p[0] * (r.w - 2 * mx), r.y + my + p[1] * (r.h - 2 * my)];
        const P = (st) => map(M.pos[st]);
        const PM = (rep) => map((M.minPos && M.minPos[rep]) || M.pos[rep]);
        const centre = [r.x + r.w / 2, r.y + r.h / 2];
        const sStep = stateStep();
        const mf = merging ? ease(u / 0.6) : 0;
        const showMerged = merging && u >= 0.6;
        const MM = showMerged ? merged : M;
        // node positions (during the merge, absorbed states slide into their representative)
        const pos = {};
        M.states.forEach((st) => {
          const rep = merged.rep[st];
          const a = P(st);
          const b = PM(rep);
          pos[st] = [a[0] + (b[0] - a[0]) * mf, a[1] + (b[1] - a[1]) * mf];
        });
        const bub = {};
        MM.states.forEach((st) => (bub[st] = { x: pos[st][0], y: pos[st][1], r: R }));
        // edges: merge parallel ones, curve two-way pairs
        const edges = {};
        MM.states.forEach((a) =>
          MM.next[a].forEach((b, ci) => {
            const key = a + '>' + b;
            const lab = M.moore ? M.cols[ci] : M.cols[ci] + '/' + MM.out[a][ci];
            if (!edges[key]) edges[key] = { a, b, labels: [] };
            edges[key].labels.push(lab);
          })
        );
        g.save();
        if (merging && !showMerged) g.globalAlpha = Math.max(0.12, 1 - mf * 1.4);
        Object.values(edges).forEach((e) => {
          const A = bub[e.a];
          const B = bub[e.b];
          if (!A || !B) return;
          const label = e.labels.join(',');
          if (e.a === e.b) {
            const ang = Math.atan2(A.y - centre[1], A.x - centre[0]);
            D.transition(g, A, A, { label, loop: ang, size: 11 });
            return;
          }
          const two = edges[e.b + '>' + e.a];
          const hint = ((showMerged ? M.minHints : M.hints) || {})[e.a + '>' + e.b] || {};
          D.transition(g, A, B, { label, bend: hint.bend != null ? hint.bend : two ? 0.17 : 0, size: 11, labelSide: hint.side || 1 });
        });
        g.restore();
        MM.states.forEach((st) => {
          const bid = merging ? blockOf(steps.length - 1, st).id : blockOf(sStep, st).id;
          const col = colorOf(t, bid);
          const sub = M.moore ? 'z=' + M.out[st] : null;
          let fade = 1;
          if (merging && !showMerged && merged.rep[st] !== st) fade = 1 - mf * 0.85;
          g.save();
          g.globalAlpha = fade;
          const nm = showMerged ? mName(st) : st;
          D.state(g, bub[st].x, bub[st].y, { r: R, label: nm, sub, color: col, fill: O.rgba(col, t.dark ? 0.24 : 0.13), initial: st === M.states[0] ? Math.PI : false, size: nm.length > 1 ? 11.5 : undefined });
          g.restore();
        });
        if (showMerged) D.label(g, 'minimised: ' + merged.states.length + ' states', r.x + r.w - 4, r.y + r.h - 8, { align: 'right', size: 12, bold: true, color: t.good });
      }

      /* ---------------------------------------------------------- loop */
      const loop = ctx.loop((dt) => {
        if (dt > 0) {
          if (u < 1) u = Math.min(1, u + dt / PHASE);
          else {
            hold += dt;
            if (hold > (s >= steps.length ? HOLD * 3 : HOLD)) {
              hold = 0;
              if (s >= steps.length) {
                s = 0;
                u = 1;
              } else {
                s++;
                u = 0;
              }
            }
          }
        }
        draw();
        narrate();
        ro.set(s >= steps.length ? 'merged' : 'P' + (stateStep() + 1));
        roB.set(String(s >= steps.length ? merged.states.length : steps[stateStep()].blocks.length));
        roM.set(stateStep() >= steps.length - 1 ? steps[steps.length - 1].blocks.length + ' of ' + M.states.length : '? of ' + M.states.length);
        ctx.emit(api.state());
      });
      ctx.playbar(loop, { reset: () => go(0) });
      function go(k) {
        s = Math.max(0, Math.min(steps.length, k));
        u = s === 0 ? 1 : 0;
        hold = 0;
        loop.redraw();
        if (!loop.running && EL.settings.get('motion') === 'reduced') {
          u = 1;
          loop.redraw();
        }
      }
      const nav = ctx.group('Step');
      ctx.button('◀ Back', () => {
        loop.pause();
        const k = u < 1 && s > 0 ? s - 1 : s - 1;
        s = Math.max(0, k);
        u = 1;
        hold = 0;
        loop.redraw();
      }, 'small', null, nav);
      ctx.button('Next ▶', () => {
        loop.pause();
        if (u < 1) u = 1;
        else if (s < steps.length) {
          s++;
          u = 1;
        }
        hold = 0;
        loop.redraw();
      }, 'small', null, nav);
      const sel = ctx.select({
        label: 'Machine',
        options: Object.keys(O.MACHINES).map((k) => [k, O.MACHINES[k].name]),
        value: preset,
        onChange: (v) => api.set({ preset: v, step: 0 }),
      });
      const ro = ctx.readout('Partition');
      const roB = ctx.readout('Blocks');
      const roM = ctx.readout('Minimal states', { color: 'var(--good)' });

      const api = {
        state: () => ({
          preset,
          step: s,
          steps: nSteps(),
          partition: s >= steps.length ? 'merged' : 'P' + (stateStep() + 1),
          blocks: s >= steps.length ? merged.states.length : steps[stateStep()].blocks.length,
          text: O.partText(steps[stateStep()].blocks),
          merged: s >= steps.length,
          done: s >= steps.length - 1 && (s > steps.length - 1 || u >= 0.72),
          minimal: steps[steps.length - 1].blocks.length,
          original: M.states.length,
        }),
        set(p) {
          if (p.preset && O.MACHINES[p.preset] && p.preset !== preset) {
            preset = p.preset;
            M = O.MACHINES[preset];
            steps = O.partition(M);
            merged = O.merge(M, steps[steps.length - 1].blocks);
            if (sel.input) sel.input.value = preset;
            if (c.fit) c.fit();
            s = 0;
            u = 1;
          }
          if (p.step != null) {
            s = Math.max(0, Math.min(steps.length, Math.round(p.step)));
            u = s === 0 ? 1 : p.complete === false ? 0 : 1;
            hold = 0;
          }
          loop.redraw();
          ctx.emit(api.state());
        },
        destroy() {},
      };
      return api;
    },
  });
})();
