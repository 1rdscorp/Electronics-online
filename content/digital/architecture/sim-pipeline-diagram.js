/* Sim: pipeline-diagram (bench, animated) — eight instructions march through a five-stage pipeline.
 * Top: the five stages with the pipeline registers between them, showing which instruction (or bubble)
 * is in each stage during the current cycle, with forwarding paths and stalls drawn as they happen.
 * Bottom: the space-time diagram filling in cycle by cycle. The whole run is computed by
 * EL.archKit.pipeline, so stalls, forwards and flushes appear exactly where the hazard rules put them.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const A = EL.archKit;

  const LISTING = [
    'LOAD  R1, [R6]',
    'ADD   R2, R1, R3',
    'SUB   R4, R2, R5',
    'BEQ   R4, R1, skip',
    'ADD   R5, R5, #1',
    'AND   R3, R3, R4',
    'skip: STORE R4, [R6]',
    'OR    R7, R4, R2',
  ];
  const PROG = A.asm(LISTING);
  A.PIPE_BENCH = LISTING; // the lesson and the lab quote the same listing
  const MODES = [['stall', 'stall'], ['nt', 'predict not taken'], ['t', 'predict taken']];
  const MODE_TXT = { stall: 'stall until resolved', nt: 'predict not taken', t: 'predict taken' };
  const TRANS = 0.3; // fraction of a cycle used for the move to the next stage

  EL.sim('pipeline-diagram', {
    title: 'A five-stage pipeline: hazards, stalls, forwarding and flushes',
    kind: 'bench',
    category: 'digital',
    subcategory: 'computer',
    description: 'Eight instructions with a load-use case, a read-after-write dependence and a branch march through IF, ID, EX, MEM and WB. Switch forwarding on and off and choose how branches are handled; bubbles and flushes appear exactly where the hazard rules put them.',
    howto:
      '* The top row shows the **five stages** during the current clock cycle, with the **pipeline registers** (IF/ID, ID/EX, EX/MEM, MEM/WB) between them. The diagram below fills in one column per cycle: one row per instruction, one coloured cell per stage.\n' +
      '* **Hatched cells** are stalls: the instruction stays where it is because a value it needs is not ready. A stall sends a **bubble** (an empty slot) down the pipeline. **Dotted cells** mean the next instruction could not be fetched yet. **✕** marks an instruction that was fetched on the wrong side of a branch and **flushed**.\n' +
      '* **Forwarding** passes a result from the EX/MEM or MEM/WB register straight back to the ALU input. Without it, an instruction must wait in ID until the producing instruction writes the register file in WB (written in the first half of the cycle, read in the second).\n' +
      '* **Branches** are resolved at the end of EX. *Stall* stops fetching until then; *predict not taken* keeps fetching the next instructions and flushes them if the branch is taken; *predict taken* fetches from the target at once (the target comes from a branch target buffer) and flushes if the branch is not taken.\n' +
      '* **Branch outcome** stands for the data: with R4 = R1 the branch is taken and skips the two instructions after it.\n' +
      '* Rules of this model: every source register is needed at the start of EX; a loaded value exists only at the end of MEM, so a load followed at once by a user of its result costs one stall even with forwarding.',
    defaults: { forwarding: true, branch: 'nt', taken: true },
    create(root, params, ctx) {
      let fwd = params.forwarding !== false;
      let mode = ['stall', 'nt', 't'].includes(params.branch) ? params.branch : 'nt';
      let taken = params.taken !== false;
      let res = null;
      let pos = 0; // time in cycles since the start (cycle t = floor(pos) + 1)
      let finished = false;
      let ranOnce = false;
      const say = EL.blocksKit.narrator(ctx);

      function compute() {
        res = A.pipeline(PROG, { forwarding: fwd, branch: mode, taken });
      }
      compute();
      const cycleNow = () => Math.min(res.total, Math.floor(pos) + 1);
      const fracNow = () => (Math.floor(pos) + 1 > res.total ? 1 : pos - Math.floor(pos));

      /* ------------------------------------------------------------ layout */
      const narrowFor = (W) => W < 620;
      const heightFor = (W) => {
        const nar = narrowFor(W);
        const band = nar ? 150 : 158;
        const rh = nar ? 21 : 25;
        return band + 30 + 10 * rh + (nar ? 40 : 26);
      };
      const c = EL.blocksKit.canvas(ctx, root, heightFor);
      const g = c.g;

      function slotAt(t, st) {
        const s = res.snaps[t];
        return s ? s[st] : null;
      }
      function rowLabel(r, nar) {
        return nar ? A.shortText(r.ins) : r.ins.text;
      }

      function draw() {
        const t0 = ctx.theme();
        c.clear();
        const W = c.W;
        const nar = narrowFor(W);
        const t = cycleNow();
        const fr = fracNow();
        const band = nar ? 150 : 158;
        drawStages(nar, W, band, t, fr);
        drawDiagram(nar, W, band + 8, t, fr);
        // frame line between the bands
        g.strokeStyle = t0.line;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(8, band);
        g.lineTo(W - 8, band);
        g.stroke();
      }

      /* ---- the five stages during cycle t */
      function stageGeom(nar, W) {
        const pad = nar ? 6 : 12;
        const regW = nar ? 6 : 10;
        const gap = nar ? 4 : 10;
        const bw = (W - 2 * pad - 4 * (regW + 2 * gap)) / 5;
        const xs = [];
        for (let i = 0; i < 5; i++) xs.push(pad + i * (bw + regW + 2 * gap));
        return { pad, regW, gap, bw, xs };
      }
      function drawStages(nar, W, band, t, fr) {
        const T = ctx.theme();
        const G = stageGeom(nar, W);
        const by = nar ? 52 : 50;
        const bh = nar ? 54 : 58;
        const snap = res.snaps[t];
        const prev = res.snaps[t - 1];
        const ev = snap ? snap.ev : [];
        const stallEv = ev.find((e) => e.type === 'stall');
        const fwdEv = ev.filter((e) => e.type === 'forward');
        const resEv = ev.find((e) => e.type === 'resolve');
        const blocked = ev.find((e) => e.type === 'fetchBlocked');
        // title
        A.text(g, 'Cycle ' + t + (res.total ? ' of ' + res.total : ''), G.pad, 16, { size: nar ? 12 : 13, bold: true });
        const opts = nar
          ? (fwd ? 'fwd on' : 'no fwd') + ' · ' + { stall: 'stall', nt: 'pred. NT', t: 'pred. T' }[mode] + ' · ' + (taken ? 'taken' : 'not taken')
          : (fwd ? 'forwarding on' : 'no forwarding') + ' · ' + MODE_TXT[mode] + ' · branch ' + (taken ? 'taken' : 'not taken');
        A.fitText(g, opts, W - G.pad, 16, W * (nar ? 0.62 : 0.6), { size: nar ? 10.5 : 11.5, color: T.muted, align: 'right' });
        // pipeline registers
        const regNames = ['IF/ID', 'ID/EX', 'EX/MEM', 'MEM/WB'];
        for (let i = 0; i < 4; i++) {
          const x = G.xs[i] + G.bw + G.gap;
          g.save();
          g.fillStyle = A.rgba(T.ink, T.dark ? 0.35 : 0.22);
          g.fillRect(x, by - 4, G.regW, bh + 8);
          g.restore();
          if (!nar) A.text(g, regNames[i], x + G.regW / 2, by + bh + 16, { size: 9.5, color: T.muted, align: 'center', mono: true });
          // flow arrow
          D.arrow(g, x - G.gap + 1, by + bh / 2, x - 1, by + bh / 2, { color: T.muted, width: 1.2, head: 5 });
          D.arrow(g, x + G.regW + 1, by + bh / 2, x + G.regW + G.gap - 1, by + bh / 2, { color: T.muted, width: 1.2, head: 5 });
        }
        // stage boxes
        A.STAGES.forEach((st, i) => {
          const x = G.xs[i];
          const col = A.stageColor(st);
          const s = snap ? snap[st] : null;
          const realNow = s && s.r != null;
          A.box(g, x, by, G.bw, bh, col, { alpha: realNow ? (T.dark ? 0.22 : 0.12) : 0.04, lw: realNow ? 1.6 : 1 });
          A.text(g, st, x + 6, by - 9, { size: nar ? 11 : 12, bold: true, color: col });
          if (!nar) A.fitText(g, A.STAGE_NAMES[st], x + G.bw, by - 9, G.bw - 40, { size: 9.5, color: T.muted, align: 'right' });
          if (!s || s.b === 'start' || s.b === 'end') return;
          if (s.r == null) {
            // a bubble (or a slot emptied by a flush or a fetch that had to wait)
            A.hatch(g, x + 3, by + 3, G.bw - 6, bh - 6, s.b === 'flush' ? T.bad : T.muted, { alpha: 0.4 });
            const lab = s.b === 'flush' ? (nar ? 'flushed' : 'bubble (flushed)') : 'bubble';
            A.text(g, lab, x + G.bw / 2, by + bh / 2, { size: nar ? 10 : 11.5, bold: true, color: s.b === 'flush' ? T.bad : T.muted, align: 'center', bg: A.rgba(T.simBg, 0.85) });
            return;
          }
          const row = res.rows[s.r];
          // slide in from the previous stage during the first part of the cycle
          let dx = 0;
          if (fr < TRANS && prev && i > 0) {
            const ps = prev[A.STAGES[i - 1]];
            if (ps && ps.r === s.r) dx = -(G.bw + G.regW + 2 * G.gap) * (1 - A.ease(fr / TRANS));
          }
          const cx = x + G.bw / 2 + dx;
          const held = row.cells[t] && row.cells[t].kind === 'stall';
          const parts = row.ins.text.split(' ');
          if (nar) {
            A.text(g, parts[0], cx, by + bh / 2 - 9, { size: 11, bold: true, mono: true, align: 'center' });
            A.fitText(g, parts.slice(1).join('').replace(/,/g, ','), cx, by + bh / 2 + 8, G.bw - 6, { size: 9.5, mono: true, align: 'center', color: T.muted });
          } else {
            A.fitText(g, row.ins.text, cx, by + bh / 2 - 7, G.bw - 10, { size: 12, bold: true, mono: true, align: 'center' });
            A.text(g, '#' + (row.pc + 1), cx, by + bh / 2 + 12, { size: 10, color: T.muted, align: 'center' });
          }
          if (held) EL.blocksKit.tag(g, 'held', x + G.bw - (nar ? 2 : 6), by + bh + (nar ? 12 : 12), T.bad, { align: 'right', size: nar ? 9.5 : 10.5 });
        });
        // forwarding arrows (drawn above the boxes)
        fwdEv.forEach((e, k) => {
          const fromIdx = e.from === 'EX/MEM' ? 2 : 3;
          const xr = G.xs[fromIdx] + G.bw + G.gap + G.regW / 2;
          const xe = G.xs[2] + G.bw * 0.3;
          const yTop = by - (nar ? 26 : 26) - k * 6;
          const col = T.good;
          g.save();
          g.strokeStyle = col;
          g.lineWidth = 2.2;
          g.beginPath();
          g.moveTo(xr, by - 4);
          g.lineTo(xr, yTop);
          g.lineTo(xe, yTop);
          g.stroke();
          g.restore();
          D.arrow(g, xe, yTop, xe, by - 1, { color: col, width: 2.2, head: 7 });
          A.text(g, 'R' + e.reg + (nar ? '' : ' forwarded from ' + e.from), (xr + xe) / 2, yTop - 7, { size: nar ? 10 : 10.5, bold: true, color: col, align: 'center', bg: A.rgba(T.simBg, 0.9) });
        });
        // status line under the boxes
        let msg = '', mcol = T.muted;
        if (stallEv) {
          msg = (nar ? '' : 'Hazard: ') + 'R' + stallEv.reg + ' not ready → stall, bubble into EX';
          mcol = T.bad;
        } else if (resEv) {
          msg = 'BEQ resolved: ' + (resEv.taken ? 'taken' : 'not taken') + (resEv.mispredict ? ' — wrong guess, flush!' : resEv.mode === 'stall' ? ' — fetching resumes' : ' — guess was right');
          mcol = resEv.mispredict ? T.bad : T.good;
        } else if (blocked) {
          msg = blocked.why === 'control' ? 'Fetch waits: the branch is not resolved yet' : 'Fetch waits: the memory is busy (structural hazard)';
          mcol = T.warn;
        } else if (fwdEv.length) {
          msg = 'Forwarding: no need to wait for write-back';
          mcol = T.good;
        }
        if (msg) A.fitText(g, msg, G.pad, by + bh + (nar ? 32 : 36), W * (nar ? 0.95 : 0.7), { size: nar ? 10.5 : 11.5, bold: true, color: mcol });
      }

      /* ---- the space-time diagram up to cycle t */
      function drawDiagram(nar, W, y0, t, fr) {
        const T = ctx.theme();
        const lw = nar ? 86 : 158;
        const pad = nar ? 6 : 12;
        const N = Math.max(res.total, 11);
        const cw = Math.min(nar ? 26 : 44, (W - lw - pad * 2) / N);
        const rh = nar ? 21 : 25;
        const hy = y0 + 14;
        const x0 = pad + lw;
        // cycle header
        for (let k = 1; k <= res.total; k++) {
          const x = x0 + (k - 0.5) * cw;
          const cur = k === t;
          if (cw >= 12 || k % 2 === 1 || cur) A.text(g, String(k), x, hy, { size: nar ? 9 : 10.5, mono: true, bold: cur, color: cur ? T.accent : T.muted, align: 'center' });
        }
        A.text(g, nar ? 'cycle' : 'clock cycle →', pad, hy, { size: nar ? 9.5 : 10.5, color: T.muted });
        // current-cycle column
        const ry0 = hy + 10;
        g.save();
        g.fillStyle = A.rgba(T.accent, T.dark ? 0.12 : 0.07);
        g.fillRect(x0 + (t - 1) * cw, ry0 - 2, cw, res.rows.length * rh + 4);
        g.restore();
        const short = { IF: 'F', ID: 'D', EX: 'X', MEM: 'M', WB: 'W' };
        res.rows.forEach((r, i) => {
          const y = ry0 + i * rh;
          if (r.start > t) return;
          const gone = r.flushed && Object.keys(r.cells).some((k) => r.cells[k].kind === 'flush' && Number(k) <= t);
          A.fitText(g, rowLabel(r, nar), pad, y + rh / 2, lw - 6, { size: nar ? 9.5 : 11.5, mono: true, color: gone ? T.muted : T.ink });
          for (let k = r.start; k <= t; k++) {
            const cell = r.cells[k];
            if (!cell) continue;
            const x = x0 + (k - 1) * cw + 1;
            const w = cw - 2, h = rh - 4, yy = y + 2;
            const appear = k === t ? Math.min(1, fr / TRANS) : 1;
            g.save();
            g.globalAlpha = 0.25 + 0.75 * appear;
            if (cell.kind === 'run') {
              const col = A.stageColor(cell.stage);
              A.box(g, x, yy, w, h, col, { r: 3, lw: 1.2, alpha: T.dark ? 0.3 : 0.18 });
              const label = cw >= 34 ? cell.stage : short[cell.stage];
              if (cw >= 11) A.text(g, label, x + w / 2, yy + h / 2 + 0.5, { size: cw >= 34 ? 10.5 : 9.5, bold: true, align: 'center' });
            } else if (cell.kind === 'stall') {
              const col = A.stageColor(cell.stage);
              A.box(g, x, yy, w, h, col, { r: 3, lw: 1, alpha: 0.02, dash: [3, 2] });
              A.hatch(g, x + 1, yy + 1, w - 2, h - 2, col, { alpha: 0.5 });
            } else if (cell.kind === 'wait') {
              A.box(g, x, yy, w, h, T.muted, { r: 3, lw: 1, alpha: 0, dash: [2, 3] });
            } else if (cell.kind === 'flush') {
              A.box(g, x, yy, w, h, T.bad, { r: 3, lw: 1.3, alpha: 0.08 });
              A.text(g, '✕', x + w / 2, yy + h / 2 + 0.5, { size: 11, bold: true, color: T.bad, align: 'center' });
            }
            g.restore();
          }
        });
        // legend
        const ly = ry0 + res.rows.length * rh + 16;
        if (ly < c.H - 4) {
          let lx = pad;
          const items = [['stall', T.muted], ['wait to fetch', T.muted], ['flushed', T.bad]];
          items.forEach(([txt, col], k) => {
            const bx = lx, by2 = ly - 6;
            if (k === 0) {
              A.box(g, bx, by2, 16, 12, col, { r: 2, lw: 1, alpha: 0, dash: [3, 2] });
              A.hatch(g, bx + 1, by2 + 1, 14, 10, col, { alpha: 0.6 });
            } else if (k === 1) A.box(g, bx, by2, 16, 12, col, { r: 2, lw: 1, alpha: 0, dash: [2, 3] });
            else {
              A.box(g, bx, by2, 16, 12, col, { r: 2, lw: 1.2, alpha: 0.08 });
              A.text(g, '✕', bx + 8, by2 + 6.5, { size: 9, bold: true, color: col, align: 'center' });
            }
            lx += 20 + A.text(g, txt, bx + 20, ly, { size: nar ? 9.5 : 10.5, color: T.muted }) + (nar ? 10 : 18);
          });
          if (nar) A.text(g, 'F D X M W = IF ID EX MEM WB', pad, ly + 18, { size: 9.5, color: T.muted });
        }
      }

      /* ------------------------------------------------------------ narration */
      const rowName = (k) => {
        const r = res.rows[k];
        return '**' + r.ins.op + '** (#' + (r.pc + 1) + ')';
      };
      function narrate() {
        const t = cycleNow();
        const snap = res.snaps[t];
        if (!snap) return say('');
        const ev = snap.ev;
        const parts = [];
        const st = ev.find((e) => e.type === 'stall');
        if (st) {
          const prod = res.rows[st.prod];
          const cons = res.rows[st.row];
          if (st.load && fwd) parts.push(rowName(st.row) + ' needs R' + st.reg + ', but ' + rowName(st.prod) + ' is still in EX: a loaded value only exists at the **end of MEM**. This is the **load-use** case — even forwarding cannot go back in time, so ' + cons.ins.op + ' waits one cycle in ID and a **bubble** goes into EX.');
          else parts.push(rowName(st.row) + ' needs R' + st.reg + ', which ' + rowName(st.prod) + ' (now in ' + st.where + ') has not written yet. Without forwarding the value can only be read in ID in the cycle the producer is in WB, so the hazard unit **holds** ' + cons.ins.op + ' in ID and the instruction behind it in IF, and inserts a **bubble** into EX.');
          void prod;
        }
        ev.filter((e) => e.type === 'forward').forEach((e) => parts.push(rowName(e.dst) + ' takes R' + e.reg + ' straight from the **' + e.from + '** register (' + rowName(e.src) + '’s result) — **forwarding**, no waiting for write-back.'));
        const rs = ev.find((e) => e.type === 'resolve');
        if (rs) {
          if (rs.mode === 'stall') parts.push('BEQ is resolved at the end of EX: **' + (rs.taken ? 'taken' : 'not taken') + '**. Fetching was stopped until now, so nothing has to be thrown away — but the fetch slots were lost either way.');
          else if (rs.mispredict) parts.push('BEQ is resolved at the end of EX: **' + (rs.taken ? 'taken' : 'not taken') + '** — the guess was wrong. The instructions fetched behind it are on the wrong path and will be **flushed** (turned into bubbles) at the clock edge.');
          else parts.push('BEQ is resolved at the end of EX: **' + (rs.taken ? 'taken' : 'not taken') + '**, as predicted. The instructions behind it were the right ones: no time lost.');
        }
        const fl = ev.find((e) => e.type === 'flushed');
        if (fl && fl.rows.length) parts.push('Flushed: ' + fl.rows.map(rowName).join(' and ') + '. Fetching continues on the correct path.');
        if (!st) {
          const held = res.rows.filter((r) => r.cells[t] && r.cells[t].kind === 'stall');
          if (held.length) parts.push(held.map((r) => rowName(r.k) + ' waits in ' + r.cells[t].stage).join(', ') + ' (stall).');
          if (snap.EX && snap.EX.b === 'data') parts.push('The **bubble** created by the stall is in EX now: it does no work and moves on like an instruction.');
        }
        const fb = ev.find((e) => e.type === 'fetchBlocked');
        if (fb && !st) parts.push(fb.why === 'control' ? 'IF waits: a branch is in the pipeline and its outcome is not known yet.' : 'IF waits: the single memory port is busy with a data access (structural hazard).');
        if (!parts.length) {
          const inFlight = A.STAGES.filter((s) => snap[s] && snap[s].r != null).length;
          if (t === 1) parts.push(rowName(snap.IF.r) + ' is fetched. Each clock edge moves every instruction one stage to the right.');
          else if (t >= res.total) parts.push('Done: ' + res.n + ' instructions in ' + res.total + ' cycles, CPI = ' + res.cpi.toFixed(2) + '. Without any hazard they would need ' + res.ideal + ' cycles (4 to fill the pipeline + 1 per instruction).');
          else parts.push(inFlight + ' instruction' + (inFlight === 1 ? '' : 's') + ' in flight. ' + (inFlight === 5 ? 'The pipeline is full: one instruction finishes every cycle.' : 'Every clock edge moves each one stage on.'));
        }
        say('**Cycle ' + t + '.** ' + parts.join(' '));
      }

      /* ------------------------------------------------------------ controls */
      const roC = ctx.readout('Cycle');
      const roT = ctx.readout('Total cycles', { color: 'var(--accent)' });
      const roN = ctx.readout('Instructions');
      const roP = ctx.readout('CPI');
      const roS = ctx.readout('Bubbles (data / control / flushed)');
      const loop = ctx.loop((dt) => {
        if (dt >= 0.99 && !loop.running) {
          // single step from the playbar: one clock cycle
          pos = Math.min(res.total - 1 + TRANS, Math.floor(pos) + 1 + TRANS);
        } else if (loop.running) {
          if (finished) {
            pos = 0;
            finished = false;
          }
          pos += dt * 0.95;
          if (pos >= res.total - 1 + TRANS + 0.6) {
            pos = res.total - 1 + TRANS;
            finished = true;
            ranOnce = true;
            loop.pause();
          }
        }
        draw();
        narrate();
        const s = state();
        roC.set(s.cycle + ' / ' + s.total);
        roT.set(String(s.total));
        roN.set(String(s.n));
        roP.set(s.cpi.toFixed(2));
        roS.set(s.dataStalls + ' / ' + s.controlStalls + ' / ' + s.flushed);
        ctx.emit(s);
      });
      ctx.playbar(loop, { reset: () => { pos = 0; finished = false; }, stepDt: 1 });
      const gH = ctx.group('Hazard handling');
      const tgF = ctx.toggle({ label: 'Forwarding', value: fwd, group: gH, onChange: (v) => { fwd = v; changed(); } });
      const segB = ctx.segmented({ label: 'Branches', options: MODES, value: mode, group: gH, onChange: (v) => { mode = v; changed(); } });
      const gD = ctx.group('Program data');
      const segT = ctx.segmented({ label: 'Branch outcome', options: [['1', 'taken (R4 = R1)'], ['0', 'not taken']], value: taken ? '1' : '0', group: gD, onChange: (v) => { taken = v === '1' || v === 1; changed(); } });
      const gA = ctx.group('Run');
      ctx.button('Next cycle', () => { loop.pause(); stepCycle(); }, 'small primary', null, gA);
      ctx.button('Run to the end', () => { loop.pause(); toEnd(); }, 'small', null, gA);
      ctx.button('Cycle 1', () => { loop.pause(); pos = 0; finished = false; loop.redraw(); }, 'small ghost', 'reset', gA);
      function stepCycle() {
        pos = Math.min(res.total - 1 + TRANS, Math.floor(pos) + 1 + TRANS);
        if (Math.floor(pos) + 1 >= res.total) { finished = true; ranOnce = true; }
        loop.redraw();
      }
      function toEnd() {
        pos = res.total - 1 + TRANS;
        finished = true;
        ranOnce = true;
        loop.redraw();
      }
      function changed() {
        const was = cycleNow();
        compute();
        // keep the cycle the learner was looking at (within the new run)
        pos = Math.min(res.total - 1 + TRANS, Math.max(0, was - 1 + TRANS));
        if (was === 1) pos = 0;
        finished = Math.floor(pos) + 1 >= res.total;
        loop.redraw();
      }
      ctx.onSettings(() => loop.redraw());

      function state() {
        const t = cycleNow();
        return {
          forwarding: fwd, branch: mode, taken,
          cycle: t, total: res.total, n: res.n, ideal: res.ideal, cpi: res.cpi,
          done: t >= res.total, ranOnce,
          dataStalls: res.dataBubbles, controlStalls: res.controlBubbles, flushed: res.flushed,
          forwards: res.snaps.reduce((a, s) => a + (s ? s.ev.filter((e) => e.type === 'forward').length : 0), 0),
          rows: res.rows.map((r) => ({ text: r.ins.text, pc: r.pc + 1, IF: r.fetch, ID: r.first.ID || null, EX: r.first.EX || null, MEM: r.first.MEM || null, WB: r.first.WB || null, flushed: r.flushed })),
          // first EX cycle of the ADD (#2) and SUB (#3): the lab reads the stalls from these
          addEX: res.rows[1].first.EX, subEX: res.rows[2].first.EX,
          stallsAdd: res.rows[1].first.EX - res.rows[1].first.ID - 1,
          stallsSub: res.rows[2].first.EX - res.rows[2].first.ID - 1,
        };
      }
      return {
        state,
        set(p) {
          let ch = false;
          if (p.forwarding != null) { fwd = !!p.forwarding; tgF.input.checked = fwd; ch = true; }
          if (p.branch && ['stall', 'nt', 't'].includes(p.branch)) { mode = p.branch; segB.set(mode); ch = true; }
          if (p.taken != null) { taken = !!p.taken; segT.set(taken ? '1' : '0'); ch = true; }
          if (ch) changed();
          if (p.reset) { pos = 0; finished = false; }
          if (p.cycle != null) pos = Math.max(0, Math.min(res.total - 1, (p.cycle | 0) - 1) + (p.cycle > 1 ? TRANS : 0));
          if (p.run) toEnd();
          loop.pause();
          loop.redraw();
        },
        destroy() {},
      };
    },
  });
})();
