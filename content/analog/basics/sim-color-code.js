/* Electricity Fundamentals — tool: resistor colour code (bands ↔ value). */
EL.sim('resistor-color-code', {
  title: 'Resistor colour-code calculator',
  kind: 'tool',
  category: 'analog',
  subcategory: 'basics',
  description: 'Click the bands of a 4- or 5-band resistor to read its value and tolerance, or type a value to see which bands it needs.',
  howto:
    '**Bands → value:** click a band on the resistor (it gets a blue outline), then pick a colour from the palette. The next band is selected automatically. ' +
    'Clicking a selected band again steps it to the next colour.\n\n' +
    '**Value → bands:** type a value such as `4.7k`, `4k7`, `330` or `2.2M` and press **Show bands**.\n\n' +
    '**Practise:** press **Random**, switch on **Hide value**, read the bands yourself, then switch it off to check.',
  defaults: { bands: 4, value: 4700 },
  create(root, params, ctx) {
    const K = EL.basicsKit;
    const D = EL.draw;
    const U = EL.util;
    const c = ctx.canvas({ aspect: 3.2, minHeight: 330, maxHeight: 330 });
    const g = c.g;
    let n = params.bands === 5 ? 5 : 4;
    let bands = (K.encode(Number(params.value) || 4700, n).bands) || ['yellow', 'violet', 'red', 'gold'];
    let sel = 0;
    let hide = false;
    let hits = { bands: [], chips: [] };
    let message = '';

    const ROLE_NAMES = { digit: 'digit', mult: 'multiplier', tol: 'tolerance' };
    function roleOf(i) { return K.roles(n)[i]; }
    function chipText(col, role) {
      if (role === 'digit') return col.digit != null ? String(col.digit) : '';
      if (role === 'mult') return col.mult == null ? '' : multText(col.mult);
      return col.tol == null ? '' : '±' + col.tol + '%';
    }
    function multText(e) {
      return { '-2': '×0.01', '-1': '×0.1', 0: '×1', 1: '×10', 2: '×100', 3: '×1k', 4: '×10k', 5: '×100k', 6: '×1M', 7: '×10M', 8: '×100M', 9: '×1G' }[e];
    }
    function allowedFor(i) {
      return K.allowed(roleOf(i), i === 0);
    }
    function isAllowed(i, name) {
      return allowedFor(i).some((x) => x.name === name);
    }
    function value() {
      return K.decode(bands);
    }
    function rangeText(v) {
      const lo = v.R * (1 - v.tol / 100), hi = v.R * (1 + v.tol / 100);
      return K.ohm(lo) + ' to ' + K.ohm(hi);
    }

    /* ---------------- drawing ---------------- */
    function draw() {
      const T = ctx.theme();
      const W = c.W, H = c.H;
      c.clear();
      const narrow = W < 540;
      const v = value();
      // headline
      const head = hide ? '? Ω' : K.ohm(v.R) + '  ±' + v.tol + ' %';
      D.label(g, head, W / 2, 26, { align: 'center', size: narrow ? 22 : 26, bold: true, mono: true, color: T.ink });
      const ser = K.seriesList(v.R);
      const sub = hide ? 'read the bands, then switch off “Hide value” to check' : rangeText(v) + (ser.length ? '  ·  standard value (' + ser.join(', ') + ')' : '  ·  not a standard value');
      D.label(g, sub, W / 2, 52, { align: 'center', size: 12, color: T.muted });

      // resistor
      const len = Math.min(W * 0.62, 380);
      const dia = Math.min(len * 0.24, 70);
      const cx = W / 2;
      const cy = 96 + dia / 2;
      const geo = K.drawResistor(g, cx, cy, len, dia, bands, { body: n === 5 ? '#8fb8e0' : '#e3cc9c', leadTo: [10, W - 10], selected: sel });
      hits.bands = geo.pos.map((x) => ({ x0: x - geo.bw / 2 - 5, x1: x + geo.bw / 2 + 5, y0: cy - dia / 2 - 6, y1: cy + dia / 2 + 6 }));
      // reading direction
      const ay = cy - dia / 2 - 10;
      D.arrow(g, geo.pos[0] - 6, ay, geo.pos[n - 2] + 10, ay, { color: T.muted, width: 1.5, head: 7 });
      D.label(g, 'read this way', (geo.pos[0] + geo.pos[n - 2]) / 2, ay - 10, { align: 'center', size: 11, color: T.muted });

      // callouts under each band
      const ly = cy + dia / 2 + 16;
      geo.pos.forEach((x, i) => {
        const role = roleOf(i);
        const col = K.color(bands[i]);
        const active = i === sel;
        g.strokeStyle = active ? T.accent : K.rgba(T.muted, 0.6);
        g.lineWidth = active ? 2 : 1;
        g.beginPath();
        g.moveTo(x, cy + dia / 2 + 2);
        g.lineTo(x, ly - 4);
        g.stroke();
        const roleTxt = narrow ? { digit: (i + 1) + (i === 0 ? 'st' : i === 1 ? 'nd' : 'rd'), mult: '×', tol: '±' }[role] : ROLE_NAMES[role];
        D.label(g, roleTxt, x, ly + 4, { align: 'center', size: 10.5, color: active ? T.accent : T.muted, bold: active });
        const valTxt = hide ? '?' : chipText(col, role) || '—';
        D.label(g, valTxt, x, ly + 20, { align: 'center', size: narrow ? 11 : 12.5, mono: true, bold: true, color: T.ink });
      });

      // palette
      const role = roleOf(sel);
      const py = ly + 44;
      D.label(g, 'Colour for band ' + (sel + 1) + ' (' + ROLE_NAMES[role] + ')', 16, py, { size: 12, bold: true, color: T.ink });
      const perRow = narrow ? 7 : 13;
      const gap = 6;
      const cw = Math.min(54, (W - 32 - gap * (perRow - 1)) / perRow);
      const ch = Math.min(narrow ? 48 : 56, Math.max(30, (H - py - 20 - (narrow ? gap : 0)) / (narrow ? 2 : 1)));
      const rowW = perRow * cw + (perRow - 1) * gap;
      const x0 = (W - rowW) / 2;
      hits.chips = [];
      K.COLORS.forEach((col, k) => {
        const r = Math.floor(k / perRow), q = k % perRow;
        const x = x0 + q * (cw + gap), y = py + 12 + r * (ch + gap);
        const ok = isAllowed(sel, col.name);
        const picked = bands[sel] === col.name;
        g.save();
        g.globalAlpha = ok ? 1 : 0.22;
        D.roundRect(g, x, y, cw, ch, 7);
        if (col.hex) {
          g.fillStyle = col.hex;
          g.fill();
        } else {
          g.fillStyle = T.panel;
          g.fill();
          g.setLineDash([3, 3]);
        }
        g.strokeStyle = picked ? T.accent : K.rgba(T.ink, 0.25);
        g.lineWidth = picked ? 3 : 1;
        g.stroke();
        g.setLineDash([]);
        const txt = chipText(col, role);
        const dark = col.hex ? K.parseColor(col.hex).reduce((a, b) => a + b, 0) < 380 : T.dark;
        if (txt && ok) D.label(g, txt, x + cw / 2, y + ch / 2 - (cw > 44 ? 5 : 0), { align: 'center', size: cw > 44 ? 11.5 : 10, bold: true, mono: true, color: dark ? '#ffffff' : '#111111' });
        if (cw > 44) D.label(g, col.name, x + cw / 2, y + ch - 8, { align: 'center', size: 9, color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.7)' });
        else if (!txt || !ok) D.label(g, col.name.slice(0, 3), x + cw / 2, y + ch / 2, { align: 'center', size: 9, color: dark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)' });
        g.restore();
        hits.chips.push({ x0: x, x1: x + cw, y0: y, y1: y + ch, name: col.name, ok });
      });
    }

    /* ---------------- narration and readouts ---------------- */
    const roV = ctx.readout('Value', { big: true });
    const roT = ctx.readout('Tolerance');
    const roR = ctx.readout('Allowed range');
    const roS = ctx.readout('Standard series');
    function update() {
      const v = value();
      const names = bands.map((b) => '**' + b + '**');
      const nd = n === 5 ? 3 : 2;
      const digits = String(v.digits).padStart(nd, '0');
      let md;
      if (hide) {
        md = 'Value hidden — read the bands from the end **away from the tolerance band**: digits, then the multiplier, then the tolerance.';
      } else {
        md = 'Digits ' + names.slice(0, nd).join(', ') + ' → **' + digits + '**; multiplier ' + names[nd] + ' ' + multText(v.multExp) +
          ' → ' + digits + ' ' + multText(v.multExp).replace('×', '× ') + ' = **' + K.ohm(v.R) + '**. ' +
          'Tolerance ' + names[nd + 1] + ' = ±' + v.tol + ' %, so any part from **' + rangeText(v) + '** is within specification.';
      }
      if (message) md = message + '\n\n' + md;
      ctx.note(md);
      roV.set(hide ? '?' : K.ohm(v.R));
      roT.set(hide ? '?' : '±' + v.tol + ' %');
      roR.set(hide ? '?' : rangeText(v));
      roS.set(hide ? '?' : K.seriesList(v.R).join(', ') || 'none');
      ctx.emit({ R: v.R, tol: v.tol, bands: bands.slice(), n });
    }
    function refresh() {
      update();
      draw();
    }

    /* ---------------- input ---------------- */
    c.cv.style.cursor = 'pointer';
    c.cv.addEventListener('pointerdown', (e) => {
      const p = c.pos(e);
      const bi = hits.bands.findIndex((b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1);
      if (bi >= 0) {
        if (bi === sel) {
          const list = allowedFor(bi);
          const k = list.findIndex((x) => x.name === bands[bi]);
          bands[bi] = list[(k + 1) % list.length].name;
        }
        sel = bi;
        message = '';
        refresh();
        return;
      }
      const chip = hits.chips.find((b) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1);
      if (chip && chip.ok) {
        bands[sel] = chip.name;
        sel = (sel + 1) % n;
        message = '';
        refresh();
      }
    });

    const seg = ctx.segmented({
      label: 'Bands',
      options: [[4, '4-band'], [5, '5-band']],
      value: n,
      onChange: (v) => setBands(Number(v), value().R),
    });
    function setBands(nn, R) {
      const tolKeep = K.color(bands[bands.length - 1]).tol;
      n = nn;
      let tolName = K.tolColor(tolKeep) ? K.tolColor(tolKeep).name : null;
      if (n === 4 && !['gold', 'silver', 'none', 'brown', 'red'].includes(tolName)) tolName = 'gold';
      if (n === 5 && ['none', 'silver'].includes(tolName)) tolName = 'brown';
      if (n === 5 && tolName === 'gold') tolName = 'brown';
      const enc = K.encode(R, n, tolName);
      bands = enc.bands || (n === 5 ? ['brown', 'black', 'black', 'brown', 'brown'] : ['brown', 'black', 'red', 'gold']);
      sel = Math.min(sel, n - 1);
      message = '';
      refresh();
    }

    // value -> bands
    const { h } = U;
    const inp = h('input.q-input', { type: 'text', placeholder: 'e.g. 4.7k or 4k7', 'aria-label': 'Resistance to convert to bands', autocomplete: 'off', spellcheck: 'false' });
    inp.style.width = '11em';
    const go = EL.ui.button('Show bands', () => fromText(), 'small');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fromText(); });
    const box = h('div.ctl', h('span.ctl-label', 'Value → bands (Ω)'), h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, inp, go));
    ctx.controlsEl.appendChild(box);
    function parseOhms(s) {
      s = String(s || '').trim().replace(/\s*(ohms?|Ω)$/i, '');
      const rkm = s.match(/^(\d*)([RrKkMmGg])(\d+)$/);
      if (rkm) {
        const mult = { r: 1, k: 1e3, m: 1e6, g: 1e9 }[rkm[2].toLowerCase()];
        return Number((rkm[1] || '0') + '.' + rkm[3]) * mult;
      }
      // a lone M means mega for resistors
      const mm = s.match(/^([\d.]+)\s*M$/);
      if (mm) return Number(mm[1]) * 1e6;
      return U.parseNum(s, 'Ω');
    }
    function fromText() {
      const R = parseOhms(inp.value);
      if (!isFinite(R)) {
        message = '⚠ Could not read “' + inp.value + '” as a resistance.';
        return refresh();
      }
      const tolName = bands[n - 1];
      const enc = K.encode(R, n, tolName);
      if (enc.error) {
        message = '⚠ ' + enc.error;
        return refresh();
      }
      bands = enc.bands;
      sel = 0;
      hide = false;
      hideTg.input.checked = false;
      message = enc.exact
        ? 'Bands for **' + K.ohm(R) + '**:'
        : 'ⓘ ' + K.ohm(R) + ' needs more than ' + (n === 5 ? 3 : 2) + ' significant digits, so the nearest codable value **' + K.ohm(enc.R) + '** is shown' + (n === 4 ? ' — try the 5-band code.' : '.');
      refresh();
    }
    ctx.button('Random', () => {
      const series = n === 5 ? 'E96' : 'E12';
      const base = K.SERIES[series];
      const m = base[Math.floor(Math.random() * base.length)];
      const dec = Math.pow(10, Math.floor(Math.random() * 6));
      const tols = n === 5 ? ['brown', 'red', 'green', 'blue', 'violet'] : ['gold', 'gold', 'silver', 'gold'];
      const enc = K.encode(Number((m * dec).toPrecision(3)), n, tols[Math.floor(Math.random() * tols.length)]);
      if (enc.bands) bands = enc.bands;
      message = '';
      refresh();
    }, 'small ghost', 'reset');
    const hideTg = ctx.toggle({ label: 'Hide value', value: hide, onChange: (v) => { hide = v; refresh(); } });

    const loop = ctx.loop(() => draw());
    // a tool does not need to animate: draw on demand only
    loop.play = () => {};
    ctx.onSettings(() => draw());
    update();

    return {
      state: () => {
        const v = value();
        return { R: v.R, tol: v.tol, bands: bands.slice(), n };
      },
      set: (p) => {
        if (p.bands && Array.isArray(p.bands) && (p.bands.length === 4 || p.bands.length === 5)) {
          n = p.bands.length;
          seg.set(n);
          bands = p.bands.slice();
          message = '';
          refresh();
        } else if (p.R != null) {
          if (p.n) seg.set((n = p.n === 5 ? 5 : 4));
          setBands(n, Number(p.R));
        } else if (p.n) {
          seg.set(p.n === 5 ? 5 : 4);
          setBands(p.n === 5 ? 5 : 4, value().R);
        }
      },
    };
  },
});
