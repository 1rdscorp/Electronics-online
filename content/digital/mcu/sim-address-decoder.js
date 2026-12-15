/* Sim: address-decoder-designer (bench) — a '138-style 3-to-8 decoder dividing a 16-bit address space
 * among four chips: two RAMs, an I/O port and a ROM. The learner chooses which three address lines drive
 * the decoder's C B A inputs, what drives its three enables (a fixed level or a higher address line),
 * each chip's size and which decoder output selects it. The memory map shows where every chip answers:
 * solid for its first image, hatched where it answers again (aliases from ignored lines), red where two
 * chips are selected at once. A probe address — typed, or clicked on the map — is followed through
 * the decoder.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.blocksKit;
  const M = EL.memKit;
  const MK = EL.mcuKit;

  const SIZES = [4, 16, 256, 1024, 2048, 4096, 8192, 16384];
  const KS = [
    [13, 'A15 A14 A13 (8K blocks)'],
    [12, 'A14 A13 A12 (4K blocks)'],
    [11, 'A13 A12 A11 (2K blocks)'],
    [10, 'A12 A11 A10 (1K blocks)'],
  ];
  const sizeName = (n) => (n >= 1024 ? n / 1024 + 'K' : n + ' B');
  const lineRange = (n) => (n <= 0 ? 'none' : n === 1 ? 'A0' : 'A' + (n - 1) + '–A0');
  const SH = 236; // schematic height

  EL.sim('address-decoder-designer', {
    title: 'Address-decoder designer',
    kind: 'bench',
    category: 'digital',
    subcategory: 'microcontrollers',
    description:
      'Wire a 3-to-8 decoder to the address bus and give two RAMs, an I/O port and a ROM their places in a 64K address space. The memory map shows where each chip answers — including the extra copies (aliases) that partial decoding creates.',
    howto:
      '* **C B A from** chooses the three address lines the decoder reads; they split the space into eight equal blocks. Lines above them can drive the **enables** (G1 must be 1, $\\overline{G2A}$ and $\\overline{G2B}$ must be 0) — or be left unconnected, which means they are **ignored**.\n' +
      '* Pick a chip under **Chip**, then its **size** and the decoder output that drives its $\\overline{CS}$. Clicking a chip in the drawing picks it too.\n' +
      '* Type a **probe address** (hex) or click the memory map: the drawing follows it through the decoder — which output goes low, which chip answers, and at which offset inside it.\n' +
      '* On the map, solid = the chip’s first image, **hatched = the same chip again** (an alias), red = two chips at once (bus contention), empty = free.',
    defaults: { preset: 'full', probe: 'E123' },
    create(root, params, ctx) {
      let presetId = MK.presets[params.preset] ? params.preset : 'full';
      let cfg = MK.preset(presetId);
      let edit = 3;
      let probe = MK.parseAddr(params.probe);
      if (probe == null) probe = 0xe123;
      let A = MK.analyse(cfg);
      let hits = [];
      let geo = null;
      const say = K.narrator(ctx);

      /* ---------------------------------------------------------------- controls */
      const srcVal = (v) => (v === 'hi' || v === 'lo' ? v : Number(v));
      const enOpts = (fixed) => {
        const o = [[fixed, fixed === 'hi' ? '+V (always 1)' : 'GND (always 0)']];
        for (let L = 15; L > cfg.k + 2; L--) o.push([String(L), 'A' + L]);
        return o;
      };
      function setOptions(wrap, opts, value) {
        const sel = wrap.input;
        while (sel.firstChild) sel.removeChild(sel.firstChild);
        opts.forEach(([v, l]) => {
          const op = document.createElement('option');
          op.value = String(v);
          op.textContent = l;
          if (String(v) === String(value)) op.selected = true;
          sel.appendChild(op);
        });
      }
      const presetSel = ctx.select({
        label: 'Design',
        options: [['full', 'Memory fully decoded, 8K blocks'], ['partial', 'Partial: A15 ignored'], ['small', '2K blocks, A15 A14 on enables'], ['custom', 'Your own design']],
        value: presetId,
        onChange: (v) => v !== 'custom' && loadPreset(v),
      });
      const gDec = ctx.group('Decoder');
      const kSel = ctx.select({ label: 'C B A from', options: KS, value: cfg.k, group: gDec, onChange: (v) => setK(Number(v)) });
      const g1Sel = ctx.select({ label: 'G1', options: enOpts('hi'), value: cfg.g1, group: gDec, onChange: (v) => ((cfg.g1 = srcVal(v)), changed()) });
      const g2aSel = ctx.select({ label: '$\\overline{G2A}$', options: enOpts('lo'), value: cfg.g2a, group: gDec, onChange: (v) => ((cfg.g2a = srcVal(v)), changed()) });
      const g2bSel = ctx.select({ label: '$\\overline{G2B}$', options: enOpts('lo'), value: cfg.g2b, group: gDec, onChange: (v) => ((cfg.g2b = srcVal(v)), changed()) });
      const gChip = ctx.group('Chip');
      const chipSel = ctx.select({
        label: 'Which chip',
        options: cfg.chips.map((c, i) => [i, c.name]),
        value: edit,
        group: gChip,
        onChange: (v) => {
          edit = Number(v);
          syncChip();
          draw();
          emit();
        },
      });
      const sizeSel = ctx.select({ label: 'Size', options: SIZES.map((n) => [n, sizeName(n)]), value: cfg.chips[edit].size, group: gChip, onChange: (v) => ((cfg.chips[edit].size = Number(v)), changed()) });
      const outSel = ctx.select({
        label: '$\\overline{CS}$ from',
        options: [['none', 'not connected']].concat([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i, 'output Y' + i])),
        value: cfg.chips[edit].out == null ? 'none' : cfg.chips[edit].out,
        group: gChip,
        onChange: (v) => ((cfg.chips[edit].out = v === 'none' ? null : Number(v)), changed()),
      });
      const probeField = MK.field(ctx, {
        label: 'Probe address (hex)',
        value: MK.hex(probe, 4),
        placeholder: 'e.g. E123',
        maxlength: 7,
        width: 96,
        check: (s) => MK.parseAddr(s) != null,
        onCommit: (s) => setProbe(MK.parseAddr(s)),
      });
      const roSel = ctx.readout('Probe selects');
      const roFree = ctx.readout('Free space');
      const roKind = ctx.readout('Decoding');

      function syncChip() {
        const c = cfg.chips[edit];
        chipSel.input.value = String(edit);
        sizeSel.input.value = String(c.size);
        outSel.input.value = c.out == null ? 'none' : String(c.out);
      }
      function syncDecoder() {
        kSel.input.value = String(cfg.k);
        setOptions(g1Sel, enOpts('hi'), cfg.g1);
        setOptions(g2aSel, enOpts('lo'), cfg.g2a);
        setOptions(g2bSel, enOpts('lo'), cfg.g2b);
      }
      function setK(k) {
        if (!KS.some((x) => x[0] === k)) return;
        cfg.k = k;
        // an enable wired to a line that is now a decoder input (or below) falls back to its fixed level
        if (typeof cfg.g1 === 'number' && cfg.g1 <= k + 2) cfg.g1 = 'hi';
        if (typeof cfg.g2a === 'number' && cfg.g2a <= k + 2) cfg.g2a = 'lo';
        if (typeof cfg.g2b === 'number' && cfg.g2b <= k + 2) cfg.g2b = 'lo';
        syncDecoder();
        changed();
      }
      function loadPreset(id) {
        presetId = MK.presets[id] ? id : 'full';
        cfg = MK.preset(presetId);
        presetSel.input.value = presetId;
        syncDecoder();
        syncChip();
        A = MK.analyse(cfg);
        draw();
        emit();
      }
      function changed() {
        presetId = 'custom';
        presetSel.input.value = 'custom';
        A = MK.analyse(cfg);
        draw();
        emit();
      }
      function setProbe(a) {
        if (a == null || isNaN(a)) return;
        probe = a & 0xffff;
        probeField.set(MK.hex(probe, 4));
        draw();
        emit();
      }

      /* ---------------------------------------------------------------- model helpers */
      function roleOf(L) {
        if (L >= cfg.k && L <= cfg.k + 2) return { r: 'dec', tag: 'ABC'[L - cfg.k] };
        const tags = [];
        if (cfg.g1 === L) tags.push('G1');
        if (cfg.g2a === L) tags.push('~G2A');
        if (cfg.g2b === L) tags.push('~G2B');
        if (tags.length) return { r: 'en', tag: tags[0], more: tags.length > 1 };
        if (L > cfg.k + 2) return { r: 'ign', tag: '×' };
        return { r: 'chip', tag: '' };
      }
      const bit = (L) => (probe >> L) & 1;
      function srcLevel(src) {
        return src === 'hi' ? 1 : src === 'lo' ? 0 : bit(src);
      }
      function chipNote(c) {
        if (!c.connected) return 'not connected — never selected';
        if (A.never) return 'enables can never all be true';
        if (c.conflict) {
          const other = A.chips.filter((x) => x !== c && x.out === c.out).map((x) => x.name);
          return 'clash with ' + other.join(', ') + ' on Y' + c.out;
        }
        const bits = [];
        if (c.unreachable) bits.push('only ' + sizeName(A.block) + ' of ' + sizeName(c.size) + ' reachable');
        if (c.fold > 1) bits.push('repeats ×' + c.fold + ' in its block');
        if (A.ignoredHigh.length) bits.push(A.ignoredHigh.map((L) => 'A' + L).join(', ') + ' ignored');
        return bits.length ? bits.join('; ') : 'one image: fully decoded';
      }

      /* ---------------------------------------------------------------- drawing */
      const heightFor = () => 84 + SH + 106 + 5 * 22 + 12;
      const c = K.canvas(ctx, root, heightFor);
      const g = c.g;
      c.cv.style.touchAction = 'pan-y';

      function draw() {
        const t = ctx.theme();
        c.clear();
        const W = c.W;
        hits = [];
        const sel = MK.select(cfg, probe);
        drawBits(t, W);
        drawSchematic(t, W, sel);
        drawMap(t, W);
        drawTable(t, W);
        // readouts
        roSel.set(!sel.en ? 'nothing (decoder off)' : !sel.chips.length ? 'nothing (Y' + sel.y + ' free)' : sel.chips.length > 1 ? 'clash!' : cfg.chips[sel.chips[0]].name + ' @ ' + MK.hex(sel.offset, sel.offset > 0xff ? 4 : 2));
        roFree.set(sizeName(A.free));
        const rep = A.chips.filter((x) => x.connected && x.images > 1).map((x) => x.name);
        roKind.set(A.never ? 'never enabled' : !rep.length ? 'full' : A.ignoredHigh.length ? 'partial (' + A.ignoredHigh.map((L) => 'A' + L).join(' ') + ' ignored)' : 'partial (' + rep.join(', ') + ')');
        narrate(sel);
      }

      function drawBits(t, W) {
        const cw = Math.min(30, (W - 130) / 16);
        const bx0 = W - 12 - cw * 16;
        const y = 22;
        D.label(g, 'Probe address', 12, 14, { size: 11.5, bold: true, color: t.muted });
        D.label(g, MK.hex(probe, 4) + 'h', 12, 40, { size: 20, bold: true, mono: true, color: t.ink });
        for (let L = 15; L >= 0; L--) {
          const x = bx0 + (15 - L) * cw;
          const ro = roleOf(L);
          const col = ro.r === 'dec' ? t.digital : ro.r === 'en' ? t.warn : ro.r === 'ign' ? t.muted : t.ink;
          D.label(g, String(L), x + cw / 2, y - 7, { align: 'center', size: 9.5, mono: true, color: t.muted });
          g.save();
          D.roundRect(g, x + 1.5, y, cw - 3, 24, 4);
          g.fillStyle = ro.r === 'chip' ? K.rgba(t.panel, 0.9) : K.rgba(col, t.dark ? 0.2 : 0.12);
          g.fill();
          g.strokeStyle = ro.r === 'chip' ? t.line : K.rgba(col, 0.8);
          if (ro.r === 'ign') g.setLineDash([3, 2]);
          g.lineWidth = 1.2;
          g.stroke();
          g.restore();
          D.label(g, String(bit(L)), x + cw / 2, y + 12.5, { align: 'center', size: 13, bold: true, mono: true, color: ro.r === 'ign' ? t.muted : bit(L) ? t.high : t.ink });
          if (ro.tag) K.lbl(g, ro.tag, x + cw / 2, y + 36, { align: 'center', size: ro.tag.length > 2 ? 9 : 10.5, bold: true, color: col });
        }
        // bracket under the lines that go to the chips
        const xa = bx0 + (15 - (cfg.k - 1)) * cw + 3, xb = bx0 + 16 * cw - 3;
        g.save();
        g.strokeStyle = t.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(xa, y + 30);
        g.lineTo(xa, y + 35);
        g.lineTo(xb, y + 35);
        g.lineTo(xb, y + 30);
        g.stroke();
        g.restore();
        D.label(g, lineRange(cfg.k) + ' → every chip', (xa + xb) / 2, y + 46, { align: 'center', size: 10.5, color: t.muted, bg: t.simBg, pad: 2 });
      }

      function drawSchematic(t, W, sel) {
        const yS = 84;
        const DW = Math.min(W - 16, 800);
        const ox = 8 + (W - 16 - DW) / 2;
        const padX = ox + 44;
        const nH = 16 - cfg.k;
        const padY = (L) => yS + 16 + (15 - L) * 26;
        const narrow = W < 640;
        const chX = (L) => padX + (narrow ? 22 + (15 - L) * 10 : 24 + (15 - L) * 12);
        const decX = padX + (narrow ? 100 : 132), decW = narrow ? 76 : 92, decY = yS + 2, decH = 210;
        const decR = decX + decW;
        const inY = { A: decY + 22, B: decY + 45, C: decY + 68, G1: decY + 118, G2A: decY + 141, G2B: decY + 164 };
        const outY = (i) => decY + 22 + i * 24;
        const chipL = decR + (narrow ? 74 : 92);
        const chipR = Math.max(chipL + 60, Math.min(ox + DW - (narrow ? 26 : 36), chipL + 320));
        const busX = chipR + (narrow ? 18 : 20);
        const yc = (j) => yS + 4 + j * 54;
        const yLow = yS + SH - 10;
        const en = sel.en;
        const decCol = en ? t.digital : t.muted;

        // the low address bus to every chip
        M.bus(g, [[padX - 16, yLow], [busX, yLow], [busX, yc(0) + 32]], { color: K.rgba(t.ink, 0.55), width: 3.5 });
        D.label(g, lineRange(cfg.k) + ' (' + cfg.k + ' lines)', padX - 16, yLow - 11, { size: 10.5, bold: true, mono: true, color: t.muted });
        cfg.chips.forEach((ch, j) => {
          const y = yc(j) + 32;
          M.bus(g, [[busX, y], [chipR, y]], { color: K.rgba(t.ink, 0.55), width: 2.5 });
        });

        // high address lines as pads
        for (let L = 15; L >= cfg.k; L--) {
          const ro = roleOf(L);
          const y = padY(L);
          const col = ro.r === 'dec' ? t.digital : ro.r === 'en' ? t.warn : t.muted;
          if (ro.r !== 'ign') {
            const targets = [];
            if (ro.r === 'dec') targets.push(inY['ABC'[L - cfg.k]]);
            if (cfg.g1 === L) targets.push(inY.G1);
            if (cfg.g2a === L) targets.push(inY.G2A);
            if (cfg.g2b === L) targets.push(inY.G2B);
            const wc = bit(L) ? t.high : col;
            targets.forEach((ty) => D.wire(g, [[padX + 10, y], [chX(L), y], [chX(L), ty], [decX, ty]], { color: wc, width: 2 }));
            if (targets.length > 1) {
              g.save();
              g.fillStyle = wc;
              g.beginPath();
              g.arc(chX(L), y, 3, 0, Math.PI * 2);
              g.fill();
              g.restore();
            }
          } else {
            g.save();
            g.strokeStyle = t.muted;
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(padX + 14, y - 4);
            g.lineTo(padX + 22, y + 4);
            g.moveTo(padX + 22, y - 4);
            g.lineTo(padX + 14, y + 4);
            g.stroke();
            g.restore();
          }
          K.pad(g, padX, y, 'A' + L, bit(L), { size: 20, fs: 11, labelSize: 11.5, labelColor: ro.r === 'ign' ? t.muted : t.ink });
        }

        // fixed-level enables
        const fixed = (y, lvl) => {
          const stub = narrow ? 12 : 20;
          D.wire(g, [[decX - stub, y], [decX, y]], { color: lvl ? t.high : t.ink, width: 2 });
          D.label(g, lvl ? '+V' : '0 V', decX - stub - 3, y, { align: 'right', size: 10.5, bold: true, color: t.muted });
        };
        if (cfg.g1 === 'hi') fixed(inY.G1, 1);
        if (cfg.g2a === 'lo') fixed(inY.G2A, 0);
        if (cfg.g2b === 'lo') fixed(inY.G2B, 0);

        // the decoder
        K.panel(g, decX, decY, decW, decH, { r: 6, fill: K.rgba(t.panel, 0.95), stroke: en ? t.digital : t.line, lw: en ? 1.8 : 1.2 });
        [['A', 'A'], ['B', 'B'], ['C', 'C'], ['G1', 'G1'], ['G2A', '~G2A'], ['G2B', '~G2B']].forEach(([key, txt]) => {
          const lvl = key === 'G1' ? srcLevel(cfg.g1) : key === 'G2A' ? srcLevel(cfg.g2a) : key === 'G2B' ? srcLevel(cfg.g2b) : bit(cfg.k + 'ABC'.indexOf(key));
          const ok = key === 'G1' ? lvl === 1 : key[0] === 'G' ? lvl === 0 : true;
          K.lbl(g, txt, decX + 7, inY[key], { size: 11, bold: true, mono: true, color: key[0] === 'G' ? (ok ? t.good : t.bad) : t.ink });
          if (key[0] === 'G' && key !== 'G1') {
            g.save();
            g.strokeStyle = t.ink;
            g.lineWidth = 1.4;
            g.beginPath();
            g.arc(decX - 4, inY[key], 3.5, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }
        });
        D.label(g, "3-to-8", decX + decW / 2 - 2, decY + decH - 26, { align: 'center', size: 10.5, bold: true, color: t.muted });
        D.label(g, "decoder", decX + decW / 2 - 2, decY + decH - 13, { align: 'center', size: 10.5, bold: true, color: t.muted });
        for (let i = 0; i < 8; i++) {
          const y = outY(i);
          const act = en && sel.y === i;
          K.lbl(g, '~Y' + i, decR - 7, y, { align: 'right', size: 11, bold: true, mono: true, color: act ? t.digital : t.ink });
          g.save();
          g.strokeStyle = act ? t.digital : t.ink;
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(decR + 4, y, 3.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          D.wire(g, [[decR + 8, y], [decR + 16, y]], { color: act ? t.digital : t.wire, width: 1.6 });
          D.label(g, act ? '0' : '1', decR + 12, y - 8, { align: 'center', size: 9, bold: true, mono: true, color: act ? t.digital : t.muted });
        }

        // chips and their chip-select wires
        cfg.chips.forEach((ch, j) => {
          const info = A.chips[j];
          const col = MK.chipCol(t, ch);
          const y0 = yc(j), yCS = y0 + 16;
          const selected = sel.chips.indexOf(j) >= 0;
          const clash = selected && sel.chips.length > 1;
          if (ch.out != null) {
            const rx = decR + (narrow ? 22 + j * 12 : 26 + j * 13);
            D.wire(g, [[decR + 16, outY(ch.out)], [rx, outY(ch.out)], [rx, yCS], [chipL - 8, yCS]], { color: selected ? (clash ? t.bad : t.digital) : K.rgba(col, 0.7), width: selected ? 2.6 : 1.6 });
          }
          K.panel(g, chipL, y0, chipR - chipL, 44, {
            r: 6,
            fill: selected ? K.rgba(clash ? t.bad : col, t.dark ? 0.26 : 0.15) : K.rgba(t.panel, 0.95),
            stroke: clash ? t.bad : edit === j ? col : selected ? col : t.line,
            lw: edit === j || selected ? 2.2 : 1.1,
            dash: edit === j && !selected ? [5, 3] : null,
          });
          g.save();
          g.strokeStyle = t.ink;
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(chipL - 4, yCS, 3.5, 0, Math.PI * 2);
          g.stroke();
          g.restore();
          K.lbl(g, '~CS', chipL + 7, yCS, { size: 9.5, bold: true, mono: true, color: t.muted });
          const range = info.first ? MK.range(info.first[0], info.first[1]) : '—';
          const cop = !info.connected ? (narrow ? 'no CS' : 'not connected') : info.conflict ? 'clash!' : info.images > 1 ? '×' + info.images + (narrow ? '' : ' images') : '1 image';
          const copStyle = { align: 'right', size: 10.5, bold: info.conflict || info.images > 1, color: info.conflict ? t.bad : info.images > 1 ? t.warn : t.muted };
          if (narrow) {
            D.label(g, ch.name, chipL + 34, y0 + 14, { size: 12, bold: true, color: col });
            D.label(g, cop, chipR - 8, y0 + 14, copStyle);
            D.label(g, range, chipL + 34, y0 + 31, { size: 11, bold: true, mono: true, color: info.first ? col : t.muted });
            D.label(g, sizeName(ch.size) + ' × 8', chipR - 8, y0 + 31, { align: 'right', size: 10, mono: true, color: t.muted });
          } else {
            D.label(g, ch.name, chipL + 38, y0 + 14, { size: 12.5, bold: true, color: col });
            D.label(g, sizeName(ch.size) + ' × 8 · ' + lineRange(info.lines), chipL + 38, y0 + 31, { size: 10.5, mono: true, color: t.muted });
            D.label(g, range, chipR - 8, y0 + 14, { align: 'right', size: 12, bold: true, mono: true, color: info.first ? col : t.muted });
            D.label(g, cop, chipR - 8, y0 + 31, copStyle);
          }
          D.label(g, String(info.lines), chipR + 9, y0 + 25, { align: 'center', size: 9, bold: true, mono: true, color: t.muted });
          hits.push({ x: chipL, y: y0, w: chipR - chipL, h: 44, kind: 'chip', j });
        });
        geo = { yS };
      }

      function drawMap(t, W) {
        const yM = 84 + SH + 6;
        const mx0 = 12, mx1 = W - 12;
        const bt = yM + 24, bh = 30;
        const X = (a) => mx0 + (a / 65536) * (mx1 - mx0);
        D.label(g, 'Memory map  (click to probe)', mx0, yM + 7, { size: 11.5, bold: true, color: t.muted });
        // background
        g.save();
        g.fillStyle = K.rgba(t.panel, 0.9);
        g.fillRect(mx0, bt, mx1 - mx0, bh);
        g.restore();
        // runs of pages
        let p = 0;
        while (p < 256) {
          const own = A.pages[p], pri = A.primary[p];
          let q = p + 1;
          while (q < 256 && A.pages[q] === own && A.primary[q] === pri) q++;
          if (own !== -1) {
            const xa = X(p << 8), xb = X(q << 8);
            if (own === -2) {
              g.save();
              g.fillStyle = K.rgba(t.bad, t.dark ? 0.35 : 0.22);
              g.fillRect(xa, bt, xb - xa, bh);
              g.restore();
              M.hatch(g, xa, bt, xb - xa, bh, t.bad, { step: 5 });
            } else {
              const col = MK.chipCol(t, cfg.chips[own]);
              g.save();
              g.fillStyle = K.rgba(col, pri ? (t.dark ? 0.7 : 0.78) : t.dark ? 0.16 : 0.12);
              g.fillRect(xa, bt, xb - xa, bh);
              g.restore();
              if (!pri) M.hatch(g, xa, bt, xb - xa, bh, col, { step: 6, alpha: 0.7 });
            }
          }
          p = q;
        }
        // block lines
        g.save();
        g.strokeStyle = K.rgba(t.ink, 0.25);
        g.lineWidth = 1;
        g.beginPath();
        for (let a = A.block; a < 65536; a += A.block) {
          const x = Math.round(X(a)) + 0.5;
          g.moveTo(x, bt);
          g.lineTo(x, bt + bh);
        }
        g.stroke();
        g.strokeStyle = t.line;
        g.strokeRect(mx0 + 0.5, bt + 0.5, mx1 - mx0 - 1, bh - 1);
        g.restore();
        // names in the first images
        A.chips.forEach((ch) => {
          if (!ch.first || ch.conflict) return;
          const xa = X(ch.first[0]), xb = X(ch.first[1] + 1);
          g.save();
          g.font = '600 11px ' + t.font;
          const tw = g.measureText(ch.name).width;
          g.restore();
          if (xb - xa > tw + 8) D.label(g, ch.name, (xa + xb) / 2, bt + bh / 2 + 0.5, { align: 'center', size: 11, bold: true, color: t.simBg });
        });
        // address labels
        const step = 0x2000;
        for (let a = 0; a <= 65536; a += step) {
          const txt = a === 65536 ? 'FFFF' : MK.hex(a, 4);
          D.label(g, txt, X(a), bt + bh + 10, { align: a === 0 ? 'left' : a === 65536 ? 'right' : 'center', size: 10, mono: true, color: t.muted });
        }
        // probe marker
        const xp = X(probe + 0.5);
        g.save();
        g.strokeStyle = t.ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(xp, bt - 2);
        g.lineTo(xp, bt + bh + 2);
        g.stroke();
        g.fillStyle = t.ink;
        g.beginPath();
        g.moveTo(xp - 6, bt - 10);
        g.lineTo(xp + 6, bt - 10);
        g.lineTo(xp, bt - 2);
        g.closePath();
        g.fill();
        g.restore();
        const lx = Math.max(mx0 + 210, Math.min(mx1 - 24, xp));
        D.label(g, MK.hex(probe, 4), lx, bt - 16, { align: 'center', size: 10.5, bold: true, mono: true, color: t.ink, bg: t.simBg, pad: 2 });
        // legend
        const ly = bt + bh + 28;
        let x = mx0;
        const sw = (txt, draw1) => {
          draw1(x, ly - 6);
          x += 18;
          x += D.label(g, txt, x, ly, { size: 10.5, color: t.muted }) + 16;
        };
        sw('first image', (x0, y0) => {
          g.fillStyle = K.rgba(t.ink, 0.6);
          g.fillRect(x0, y0, 13, 12);
        });
        sw('alias (same chip again)', (x0, y0) => M.hatch(g, x0, y0, 13, 12, t.ink, { step: 4, alpha: 0.6 }));
        sw('two chips at once', (x0, y0) => {
          g.fillStyle = K.rgba(t.bad, 0.3);
          g.fillRect(x0, y0, 13, 12);
          M.hatch(g, x0, y0, 13, 12, t.bad, { step: 4 });
        });
        sw('free', (x0, y0) => {
          g.strokeStyle = t.line;
          g.strokeRect(x0 + 0.5, y0 + 0.5, 12, 11);
        });
        hits.push({ x: mx0, y: bt - 12, w: mx1 - mx0, h: bh + 14, kind: 'map', X0: mx0, X1: mx1 });
      }

      function drawTable(t, W) {
        const y0 = 84 + SH + 106;
        const x0 = 12, x1 = W - 12;
        const narrow = W < 640;
        const cols = narrow
          ? [['Chip', 66], ['Size, lines', 96], ['Output', 52], ['First image', 92], ['Copies', 50], ['Note', 0]]
          : [['Chip', 78], ['Size, lines', 122], ['Output', 64], ['First image', 108], ['Copies', 60], ['Note', 0]];
        const fixedW = cols.reduce((s, c) => s + c[1], 0);
        cols[5][1] = Math.max(narrow ? 0 : 120, x1 - x0 - fixedW - 8);
        const showNote = cols[5][1] >= 70;
        const rh = 22;
        K.panel(g, x0 - 4, y0 - 2, x1 - x0 + 8, rh * 5 + 4, { r: 7, fill: K.rgba(t.panel, t.dark ? 0.6 : 0.7) });
        let x = x0 + 4;
        const cx = cols.map((cc) => {
          const v = x;
          x += cc[1];
          return v;
        });
        cols.forEach((cc, i) => (i < 5 || showNote) && D.label(g, cc[0], cx[i], y0 + rh / 2, { size: 10.5, bold: true, color: t.muted }));
        g.save();
        g.strokeStyle = t.line;
        g.beginPath();
        g.moveTo(x0, Math.round(y0 + rh) + 0.5);
        g.lineTo(x1, Math.round(y0 + rh) + 0.5);
        g.stroke();
        g.restore();
        A.chips.forEach((ch, j) => {
          const y = y0 + rh * (j + 1) + rh / 2 + 0.5;
          const col = MK.chipCol(t, ch);
          if (edit === j) {
            g.save();
            g.fillStyle = K.rgba(col, t.dark ? 0.18 : 0.1);
            D.roundRect(g, x0 - 2, y - rh / 2 + 1, x1 - x0 + 4, rh - 2, 5);
            g.fill();
            g.restore();
          }
          D.label(g, ch.name, cx[0], y, { size: 11.5, bold: true, color: col });
          D.label(g, sizeName(ch.size) + ', ' + lineRange(ch.lines), cx[1], y, { size: 11, mono: true, color: t.ink });
          K.lbl(g, ch.out == null ? '—' : '~Y' + ch.out, cx[2], y, { size: 11, mono: true, color: t.ink });
          D.label(g, ch.first ? MK.range(ch.first[0], ch.first[1]) : '—', cx[3], y, { size: 11, mono: true, bold: true, color: ch.first ? col : t.muted });
          D.label(g, ch.connected && !A.never ? String(ch.images) : '0', cx[4], y, { size: 11, mono: true, color: ch.images > 1 ? t.warn : t.ink });
          let note = showNote ? chipNote(ch) : '';
          g.save();
          g.font = '11px ' + t.font;
          while (note.length > 4 && g.measureText(note).width > cols[5][1] - 6) note = note.slice(0, -2);
          g.restore();
          if (showNote && note !== chipNote(ch)) note = note.replace(/\s*\S?$/, '') + '…';
          D.label(g, note, cx[5], y, { size: 11, color: ch.conflict || !ch.connected ? t.bad : t.muted });
          hits.push({ x: x0, y: y - rh / 2, w: x1 - x0, h: rh, kind: 'chip', j });
        });
      }

      function narrate(sel) {
        const h = MK.hex(probe, 4) + 'h';
        const lines = 'A' + (cfg.k + 2) + ' A' + (cfg.k + 1) + ' A' + cfg.k;
        const cba = String(bit(cfg.k + 2)) + bit(cfg.k + 1) + bit(cfg.k);
        let s;
        if (A.never) s = 'The enables ask for the same address line to be 1 and 0 at once, so the decoder can **never** be enabled and no chip is ever selected.';
        else if (!sel.en) {
          const bad = [];
          if (srcLevel(cfg.g1) !== 1) bad.push('G1 = 0 (needs 1)');
          if (srcLevel(cfg.g2a) !== 0) bad.push('$\\overline{G2A}$ = 1 (needs 0)');
          if (srcLevel(cfg.g2b) !== 0) bad.push('$\\overline{G2B}$ = 1 (needs 0)');
          s = '**' + h + '**: ' + bad.join(', ') + ' — the decoder is **disabled**, all eight outputs stay high and no chip answers. A read here gets whatever floats on the data bus.';
        } else if (!sel.chips.length) {
          s = '**' + h + '**: the decoder reads C B A = ' + lines + ' = ' + cba + ' and pulls $\\overline{Y' + sel.y + '}$ low — but nothing is wired to it. This block is **free** for another chip.';
        } else if (sel.chips.length > 1) {
          s = '**' + h + '**: $\\overline{Y' + sel.y + '}$ selects **' + sel.chips.map((i) => cfg.chips[i].name).join(' and ') + '** together. On a read both would drive the data bus at once — **bus contention**. Give each chip its own output.';
        } else {
          const ch = A.chips[sel.chips[0]];
          const isFirst = ch.first && probe >= ch.first[0] && probe <= ch.first[1];
          s = '**' + h + '**: C B A = ' + lines + ' = ' + cba + ', so $\\overline{Y' + sel.y + '}$ goes low and selects **' + ch.name + '**, which sees offset **' + MK.hex(sel.offset, ch.size > 256 ? 4 : 2) + 'h** on ' + lineRange(Math.min(ch.lines, cfg.k)) + '.';
          if (!isFirst) s += ' This is an **alias**: the same cells also answer at ' + MK.range(ch.first[0], ch.first[1]) + ', because the decoding ignores ' + ch.ignored.map((L) => 'A' + L).join(', ') + '.';
        }
        say(s);
      }

      /* ---------------------------------------------------------------- input */
      let dragMap = false;
      function mapProbe(p, r) {
        const f = Math.max(0, Math.min(0.99999, (p.x - r.X0) / (r.X1 - r.X0)));
        setProbe(Math.floor(f * 65536));
      }
      c.cv.addEventListener('pointerdown', (e) => {
        const p = c.pos(e);
        const r = MK.hit(hits, p);
        if (!r) return;
        if (r.kind === 'chip') {
          edit = r.j;
          syncChip();
          draw();
          emit();
        } else if (r.kind === 'map') {
          dragMap = true;
          try {
            c.cv.setPointerCapture(e.pointerId);
          } catch (err) { /* not supported */ }
          mapProbe(p, r);
        }
      });
      c.cv.addEventListener('pointermove', (e) => {
        if (!dragMap) return;
        const r = hits.find((x) => x.kind === 'map');
        if (r) mapProbe(c.pos(e), r);
      });
      const stop = () => (dragMap = false);
      c.cv.addEventListener('pointerup', stop);
      c.cv.addEventListener('pointercancel', stop);
      MK.hover(c, () => hits);
      c.onResize(() => draw());
      ctx.onSettings(() => draw());

      /* ---------------------------------------------------------------- state */
      function state() {
        const sel = MK.select(cfg, probe);
        const chips = A.chips.map((ch) => ({
          id: ch.id, name: ch.name, size: ch.size, out: ch.out, lines: ch.lines,
          first: ch.first ? MK.range(ch.first[0], ch.first[1]) : null,
          images: ch.connected && !A.never ? ch.images : 0, fold: ch.fold, conflict: ch.conflict, unreachable: ch.unreachable,
        }));
        const s = {
          preset: presetId, k: cfg.k, block: A.block, g1: cfg.g1, g2a: cfg.g2a, g2b: cfg.g2b,
          ignored: A.ignoredHigh.map((L) => 'A' + L).join(' '),
          chips, edit,
          probe: MK.hex(probe, 4), probeValue: probe, enabled: sel.en, probeOut: sel.en ? sel.y : null,
          probeChip: sel.chips.length === 1 ? cfg.chips[sel.chips[0]].name : sel.chips.length > 1 ? 'clash' : null,
          probeOffset: sel.offset == null ? null : MK.hex(sel.offset, 4),
          free: A.free, full: A.full, conflicts: A.conflicts, never: A.never,
        };
        chips.forEach((ch) => {
          s[ch.id + 'First'] = ch.first;
          s[ch.id + 'Images'] = ch.images;
          s[ch.id + 'Out'] = ch.out;
          s[ch.id + 'Size'] = ch.size;
        });
        return s;
      }
      const emit = () => ctx.emit(state());

      syncDecoder();
      syncChip();
      draw();
      emit();

      return {
        state,
        set(patch) {
          if (!patch) return;
          if (patch.preset) loadPreset(patch.preset);
          let touched = false;
          if (patch.k != null) {
            setK(Number(patch.k));
            touched = true;
          }
          ['g1', 'g2a', 'g2b'].forEach((key) => {
            if (patch[key] == null) return;
            const v = srcVal(String(patch[key]));
            if (typeof v === 'number' && (v > 15 || v <= cfg.k + 2)) return;
            cfg[key] = v;
            touched = true;
          });
          if (Array.isArray(patch.chips)) {
            patch.chips.forEach((pc, i) => {
              if (!pc || !cfg.chips[i]) return;
              if (pc.size != null && SIZES.includes(Number(pc.size))) cfg.chips[i].size = Number(pc.size);
              if (pc.out !== undefined) cfg.chips[i].out = pc.out == null || pc.out === 'none' ? null : Math.max(0, Math.min(7, Number(pc.out)));
            });
            touched = true;
          }
          if (patch.edit != null) edit = Math.max(0, Math.min(cfg.chips.length - 1, Number(patch.edit)));
          if (touched) {
            syncDecoder();
            syncChip();
            changed();
          }
          if (patch.probe != null) setProbe(typeof patch.probe === 'number' ? patch.probe : MK.parseAddr(patch.probe));
          if (!touched && patch.probe == null) {
            syncChip();
            draw();
            emit();
          }
        },
        destroy() {},
      };
    },
  });
})();
