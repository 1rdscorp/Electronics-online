/* Digital → numbers, logic gates and implementation technology.
 * Shared helpers for the sims, exercises and labs of this area (namespace EL.dlogic).
 *   - a small style sheet for the HTML panels the sims put beside their canvases
 *   - DL.canvas(): a canvas whose height follows its width (and correct pointer mapping)
 *   - DL.tex(): draws a formula with overbars (\overline{..}, \oplus, \cdot) on a canvas
 *   - DL.minimize(): exact two-level minimisation for up to 4 variables (Quine–McCluskey + cover search)
 *   - number formatting helpers (binary with nibble spaces, two's complement value ...)
 */
(function () {
  'use strict';
  const EL = window.EL;
  const { h } = EL.util;
  const DL = (EL.dlogic = EL.dlogic || {});

  /* ------------------------------------------------------------ style */
  const CSS = `
.dl-row{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start}
.dl-cv{flex:1 1 360px;min-width:0;position:relative}
.dl-cv canvas{display:block;width:100%;border-radius:8px}
.dl-cv canvas:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.dl-side{flex:1 1 230px;max-width:340px;min-width:0;font-size:.9rem;display:flex;flex-direction:column;gap:10px}
.dl-side h4{margin:0;font:600 .8rem var(--font-body);color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.dl-card{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.dl-expr{font-size:1.12rem;line-height:1.5;overflow-x:auto;padding:2px 0}
.dl-expr .fx{white-space:nowrap}
.dl-expr.dl-wrap{overflow-x:visible}
.dl-expr.dl-wrap .fx{white-space:normal}
.dl-small{font-size:.82rem;color:var(--muted);margin:0}
.dl-tt{border-collapse:collapse;font:500 .9rem var(--font-mono);width:100%}
.dl-tt th{font:600 .8rem var(--font-body);color:var(--muted);padding:3px 6px;border-bottom:1px solid var(--line);text-align:center}
.dl-tt td{text-align:center;padding:2px 6px;color:var(--ink-2)}
.dl-tt.tight td{padding:0 6px;font-size:.85rem;line-height:1.35}
.dl-tt td.y{font-weight:700;border-left:1px solid var(--line)}
.dl-tt th.y{border-left:1px solid var(--line)}
.dl-tt td.y1{color:var(--good)}
.dl-tt tr.row{cursor:pointer}
.dl-tt tr.row:hover td{background:var(--panel)}
.dl-tt tr.on td{background:var(--cat-soft);color:var(--ink);font-weight:700}
.dl-tt tr:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.dl-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:2px 2px 10px}
.dl-field{display:flex;flex-direction:column;gap:3px;font-size:.8rem;font-weight:600;color:var(--ink-2)}
.dl-field .dl-in-row{display:flex;align-items:center;border:1px solid var(--line);border-radius:9px;background:var(--bg);min-height:40px;padding:0 8px}
.dl-field .dl-in-row:focus-within{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 25%,transparent)}
.dl-field .dl-in-row.bad{border-color:var(--bad)}
.dl-field input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:500 16px var(--font-mono);padding:6px 2px}
.dl-field .dl-pre{color:var(--muted);font:500 .9rem var(--font-mono)}
.dl-field .dl-suf{color:var(--muted);font:500 1rem var(--font-body);padding-left:4px}
.dl-msg{min-height:1.2em;font-size:.82rem;color:var(--bad);margin:-4px 4px 6px}
.dl-ladder{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font:500 .85rem var(--font-mono)}
.dl-ladder .st{padding:3px 8px;border-radius:7px;background:var(--panel);white-space:nowrap}
.dl-ladder .st b{color:var(--accent)}
.dl-ladder .ar{color:var(--muted)}
.dl-work{margin:10px 2px 2px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg)}
.dl-work-head{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-bottom:8px;font-size:.85rem;font-weight:600;color:var(--ink-2)}
.dl-work p{margin:8px 0 0;font-size:.88rem}
.dl-seg{display:inline-flex;gap:2px;padding:2px;background:var(--panel);border-radius:8px}
.dl-seg button{border:0;background:transparent;color:var(--ink-2);font:500 .82rem var(--font-mono);padding:4px 10px;border-radius:6px;cursor:pointer;min-height:30px}
.dl-seg button[aria-pressed=true]{background:var(--bg);color:var(--ink);font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.dl-inbtn{font-family:var(--font-mono)!important;min-width:64px}
.dl-inbtn[aria-pressed=true]{background:var(--good-soft);border-color:var(--good);color:var(--good)}
.dl-terms{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.dl-terms li{display:flex;gap:8px;align-items:flex-start;font-size:.86rem;line-height:1.35}
.dl-terms li.dim{opacity:.4}
.dl-sw{flex:none;width:14px;height:14px;border-radius:4px;margin-top:3px;border:2px solid}
.dl-terms .t{font-size:1.02rem}
.dl-terms .c{color:var(--muted);font-size:.8rem}
.dl-ess{color:var(--warn);font-weight:700;font-size:.75rem;white-space:nowrap}
.dl-load{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
.dl-load label{display:flex;flex-direction:column;gap:3px;font-size:.8rem;font-weight:600;color:var(--ink-2)}
.dl-load input{font:500 15px var(--font-mono);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:9px;min-height:38px;padding:0 8px;width:150px}
.dl-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:.86rem}
.dl-kv span{color:var(--muted)}
`;
  DL.css = function () {
    if (document.getElementById('dl-style')) return;
    const s = document.createElement('style');
    s.id = 'dl-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  /* ---------------------------------------------------- canvas helper */
  /**
   * A canvas inside `parent` whose height is heightFn(width). Also replaces c.pos with a version
   * that maps pointer coordinates into drawing coordinates even if the CSS box is scaled.
   */
  DL.canvas = function (ctx, parent, heightFn) {
    const o = { parent, height: Math.round(heightFn(parent.clientWidth || 600)) };
    const c = ctx.canvas(o);
    const adapt = () => {
      const want = Math.round(heightFn(c.W));
      if (Math.abs(want - c.H) > 1) {
        o.height = want;
        c.fit();
      }
    };
    c.onResize(adapt);
    adapt();
    c.refit = adapt;
    c.pos = (e) => {
      const r = c.cv.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      return { x: ((p.clientX - r.left) * c.W) / (r.width || c.W), y: ((p.clientY - r.top) * c.H) / (r.height || c.H) };
    };
    return c;
  };

  /** Make the canvas keyboard focusable with a label. */
  DL.focusable = function (c, label) {
    c.cv.tabIndex = 0;
    c.cv.setAttribute('role', 'application');
    c.cv.setAttribute('aria-label', label);
  };

  /* --------------------------------------------- formulas on a canvas */
  function parseTex(s) {
    let i = 0;
    function seq(inGroup) {
      const out = [];
      while (i < s.length) {
        const ch = s[i];
        if (ch === '}') {
          i++;
          if (inGroup) return out;
          continue;
        }
        if (ch === '{') {
          i++;
          out.push(...seq(true));
          continue;
        }
        if (ch === '\\') {
          const m = s.slice(i).match(/^\\([A-Za-z]+|.)/);
          i += m[0].length;
          const name = m[1];
          if (name === 'overline') {
            while (s[i] === ' ') i++;
            if (s[i] === '{') {
              i++;
              out.push({ t: 'bar', kids: seq(true) });
            } else if (i < s.length) {
              out.push({ t: 'bar', kids: [{ t: 'c', s: s[i++] }] });
            }
            continue;
          }
          const sym = { oplus: ' ⊕ ', cdot: '·', odot: ' ⊙ ', quad: '  ', ',': ' ', Sigma: 'Σ', Pi: 'Π' }[name];
          if (sym) out.push({ t: 'c', s: sym });
          continue;
        }
        if (ch === ' ') {
          i++;
          continue;
        }
        if (ch === '+' || ch === '=') out.push({ t: 'c', s: ' ' + ch + ' ' });
        else out.push({ t: 'c', s: ch });
        i++;
      }
      return out;
    }
    return seq(false);
  }
  function fontFor(ch, size, t, o) {
    const italic = /[A-Za-z]/.test(ch) && !o.upright;
    return (italic ? 'italic ' : '') + (o.bold ? '600 ' : '500 ') + size + 'px ' + (o.mono ? t.mono : t.font);
  }
  function layout(g, nodes, size, t, o) {
    // returns {w, depth}
    let w = 0;
    let depth = 0;
    nodes.forEach((n) => {
      if (n.t === 'c' && n.s.trim() === '⊕') {
        n.w = size * 1.25;
        w += n.w;
      } else if (n.t === 'c') {
        g.font = fontFor(n.s, size, t, o);
        n.w = g.measureText(n.s).width + (/[A-Za-z]/.test(n.s) && !o.upright ? size * 0.06 : 0);
        w += n.w;
      } else {
        const r = layout(g, n.kids, size, t, o);
        n.w = r.w + size * 0.08;
        n.depth = r.depth + 1;
        depth = Math.max(depth, n.depth);
        w += n.w;
      }
    });
    return { w, depth };
  }
  function paint(g, nodes, x, y, size, t, o, color) {
    nodes.forEach((n) => {
      if (n.t === 'c' && n.s.trim() === '⊕') {
        // drawn as a vector so it looks the same with any font
        const r = size * 0.3;
        const cx = x + n.w / 2;
        const cy = y - size * 0.34;
        g.strokeStyle = color;
        g.lineWidth = Math.max(1.2, size * 0.075);
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.moveTo(cx - r, cy);
        g.lineTo(cx + r, cy);
        g.moveTo(cx, cy - r);
        g.lineTo(cx, cy + r);
        g.stroke();
        x += n.w;
      } else if (n.t === 'c') {
        g.font = fontFor(n.s, size, t, o);
        g.fillStyle = color;
        g.fillText(n.s, x, y);
        x += n.w;
      } else {
        paint(g, n.kids, x + size * 0.04, y, size, t, o, color);
        const yy = y - size * 0.78 - (n.depth - 1) * Math.max(3, size * 0.2);
        g.strokeStyle = color;
        g.lineWidth = Math.max(1.2, size * 0.075);
        g.beginPath();
        g.moveTo(x + size * 0.06, yy);
        g.lineTo(x + n.w - size * 0.04, yy);
        g.stroke();
        x += n.w;
      }
    });
  }
  /** Draw a formula like "Y = \overline{A \cdot B}" at (x, y) (alphabetic baseline). Returns the width. */
  DL.tex = function (g, tex, x, y, o = {}) {
    const t = EL.theme();
    const size = o.size || 16;
    const nodes = parseTex(String(tex));
    g.save();
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    const { w } = layout(g, nodes, size, t, o);
    const sx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    paint(g, nodes, sx, y, size, t, o, o.color || t.ink);
    g.restore();
    return w;
  };
  DL.texWidth = function (g, tex, o = {}) {
    const t = EL.theme();
    g.save();
    const r = layout(g, parseTex(String(tex)), o.size || 16, t, o);
    g.restore();
    return r.w;
  };

  /* -------------------------------------------------- numbers & bits */
  DL.pad = (n, bits, base = 2) => {
    const digits = base === 2 ? bits : base === 16 ? Math.ceil(bits / 4) : Math.ceil(bits / 3);
    return (n >>> 0).toString(base).toUpperCase().padStart(digits, '0');
  };
  /** Binary string with a space between nibbles: 1011 0010 */
  DL.bin = (n, bits) => DL.pad(n, bits, 2).replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
  DL.signed = (u, bits) => (u & (1 << (bits - 1)) ? u - 2 ** bits : u);
  DL.unsigned = (v, bits) => ((v % 2 ** bits) + 2 ** bits) % 2 ** bits;
  DL.hex = (n, bits) => DL.pad(n, bits, 16);
  /** Accept a typed binary answer: remove spaces, underscores, a 0b prefix or a ₂ / (2) suffix. */
  DL.cleanBits = (s) => String(s || '').trim().replace(/^0b/i, '').replace(/[\s_]/g, '').replace(/(₂|\(2\)|b)$/i, '');
  /** List of accepted spellings of a binary answer (with/without spaces, prefix, leading zeros). */
  DL.binAnswers = (n, bits) => {
    const short = n.toString(2);
    const set = new Set();
    const lens = [short.length, Math.ceil(short.length / 4) * 4, bits || short.length];
    lens.forEach((L) => {
      if (L < short.length) return;
      const full = short.padStart(L, '0');
      const spaced = full.replace(/\B(?=(\d{4})+(?!\d))/g, ' ');
      [full, spaced, '0b' + full, full + '₂', spaced + '₂'].forEach((x) => set.add(x));
    });
    return Array.from(set);
  };
  DL.hexAnswers = (n, digits) => {
    const s = n.toString(16).toUpperCase();
    const full = s.padStart(digits || s.length, '0');
    const set = new Set([s, full, '0x' + s, '0x' + full, s + 'h', full + 'h', '$' + s, s + '₁₆', '#' + s]);
    return Array.from(set);
  };
  DL.popcount = (x) => {
    let c = 0;
    while (x) {
      c += x & 1;
      x >>>= 1;
    }
    return c;
  };

  /* --------------------------------------------------------- gates */
  DL.GATES = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];
  DL.gateEval = function (type, ins) {
    const ones = ins.filter(Boolean).length;
    switch (type) {
      case 'AND': return ones === ins.length ? 1 : 0;
      case 'OR': return ones > 0 ? 1 : 0;
      case 'NOT': return ins[0] ? 0 : 1;
      case 'BUF': return ins[0] ? 1 : 0;
      case 'NAND': return ones === ins.length ? 0 : 1;
      case 'NOR': return ones > 0 ? 0 : 1;
      case 'XOR': return ones % 2;
      case 'XNOR': return 1 - (ones % 2);
      default: return 0;
    }
  };
  DL.NAMES = ['A', 'B', 'C', 'D'];
  /** Formula (EL.fx syntax) for a gate's output. */
  DL.gateTex = function (type, n) {
    const v = DL.NAMES.slice(0, type === 'NOT' ? 1 : n);
    const join = (op) => v.join(op);
    switch (type) {
      case 'AND': return join(' \\cdot ');
      case 'OR': return join(' + ');
      case 'NOT': return '\\overline{A}';
      case 'NAND': return '\\overline{' + join(' \\cdot ') + '}';
      case 'NOR': return '\\overline{' + join(' + ') + '}';
      case 'XOR': return join(' \\oplus ');
      case 'XNOR': return '\\overline{' + join(' \\oplus ') + '}';
      default: return '';
    }
  };
  DL.gateRule = {
    AND: 'The output is 1 only when **every** input is 1.',
    OR: 'The output is 1 when **at least one** input is 1.',
    NOT: 'The output is the **opposite** of the input.',
    NAND: 'NOT-AND: the output is 0 only when **every** input is 1.',
    NOR: 'NOT-OR: the output is 1 only when **every** input is 0.',
    XOR: 'Exclusive OR: the output is 1 when an **odd number** of inputs are 1 (for two inputs: when they differ).',
    XNOR: 'Exclusive NOR: the output is 1 when an **even number** of inputs are 1 (for two inputs: when they are equal).',
  };

  /* ------------------------------------------- two-level minimisation */
  /** Implicant = {v (value bits), m (mask of eliminated variables)}. Covers minterm x when (x & ~m) === (v & ~m). */
  DL.covers = (p, x) => (x & ~p.m) === (p.v & ~p.m);
  DL.lits = (p, nv) => nv - DL.popcount(p.m);
  DL.cells = (p, nv) => {
    const out = [];
    for (let x = 0; x < 1 << nv; x++) if (DL.covers(p, x)) out.push(x);
    return out;
  };

  /** All prime implicants of the function with the given on-set and don't-care set. */
  DL.primes = function (nv, ones, dcs) {
    let cur = [];
    const seen = new Set();
    ones.concat(dcs).forEach((x) => {
      const k = x + ':0';
      if (!seen.has(k)) {
        seen.add(k);
        cur.push({ v: x, m: 0 });
      }
    });
    const primes = [];
    while (cur.length) {
      const used = new Array(cur.length).fill(false);
      const next = [];
      const nseen = new Set();
      for (let i = 0; i < cur.length; i++) {
        for (let j = i + 1; j < cur.length; j++) {
          const a = cur[i];
          const b = cur[j];
          if (a.m !== b.m) continue;
          const d = (a.v ^ b.v) & ~a.m;
          if (d && (d & (d - 1)) === 0) {
            used[i] = used[j] = true;
            const m = a.m | d;
            const v = a.v & ~m;
            const k = v + ':' + m;
            if (!nseen.has(k)) {
              nseen.add(k);
              next.push({ v, m });
            }
          }
        }
      }
      cur.forEach((p, i) => !used[i] && primes.push({ v: p.v & ~p.m, m: p.m }));
      cur = next;
    }
    return primes;
  };

  /**
   * Minimal sum-of-products cover. Returns
   * { terms:[{v,m,cells,lits,essential,reason,only}], primes, nPrimes, nEssential, cost:{terms,literals}, constant: 0|1|null }
   * Terms are chosen to minimise first the number of terms, then the number of literals.
   */
  DL.minimize = function (nv, ones, dcs = []) {
    ones = Array.from(new Set(ones)).sort((a, b) => a - b);
    dcs = Array.from(new Set(dcs)).filter((x) => !ones.includes(x)).sort((a, b) => a - b);
    const N = 1 << nv;
    if (!ones.length) return { terms: [], primes: [], nPrimes: 0, nEssential: 0, cost: { terms: 0, literals: 0 }, constant: 0 };
    if (ones.length + dcs.length === N) {
      const t = { v: 0, m: N - 1, cells: DL.cells({ v: 0, m: N - 1 }, nv), lits: 0, essential: true, only: ones.slice(), reason: 'every cell is 1 (or don’t-care)' };
      return { terms: [t], primes: [t], nPrimes: 1, nEssential: 1, cost: { terms: 1, literals: 0 }, constant: 1 };
    }
    // a loop made only of don't-care cells covers nothing that needs covering: it is not counted or listed
    const primes = DL.primes(nv, ones, dcs)
      .filter((p) => ones.some((x) => DL.covers(p, x)))
      .map((p) => Object.assign(p, { cells: DL.cells(p, nv), lits: DL.lits(p, nv) }));
    // sort: bigger groups first, then by value for a stable choice
    primes.sort((a, b) => a.lits - b.lits || a.v - b.v || a.m - b.m);
    const coverers = {};
    ones.forEach((x) => (coverers[x] = primes.filter((p) => DL.covers(p, x))));
    const chosen = [];
    primes.forEach((p) => {
      const only = ones.filter((x) => coverers[x].length === 1 && coverers[x][0] === p);
      if (only.length) {
        p.essential = true;
        p.only = only;
        chosen.push(p);
      }
    });
    const nEssential = chosen.length;
    let rest = ones.filter((x) => !chosen.some((p) => DL.covers(p, x)));
    const cands = primes.filter((p) => !p.essential);
    let best = null;
    const better = (a, b) => !b || a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    (function rec(unc, pick, cost) {
      if (!unc.length) {
        if (better(cost, best && best.cost)) best = { pick: pick.slice(), cost: cost.slice() };
        return;
      }
      // at least one more term with at least one literal is needed
      if (best && !better([cost[0] + 1, cost[1] + 1], best.cost)) return;
      // branch on the minterm with the fewest candidate coverers
      let mx = unc[0];
      let opts = null;
      unc.forEach((x) => {
        const o = cands.filter((p) => DL.covers(p, x));
        if (!opts || o.length < opts.length) {
          opts = o;
          mx = x;
        }
      });
      opts.forEach((p) => {
        pick.push(p);
        rec(unc.filter((x) => !DL.covers(p, x)), pick, [cost[0] + 1, cost[1] + p.lits]);
        pick.pop();
      });
    })(rest, [], [0, 0]);
    const extra = best ? best.pick : [];
    extra.forEach((p) => {
      p.reason = 'covers ' + ones.filter((x) => DL.covers(p, x) && rest.includes(x)).map((x) => 'm' + x).join(', ');
      chosen.push(p);
    });
    const terms = chosen;
    return {
      terms,
      primes,
      nPrimes: primes.length,
      nEssential,
      cost: { terms: terms.length, literals: terms.reduce((a, p) => a + p.lits, 0) },
      constant: null,
    };
  };

  /** Product term as a formula: {A}\overline{B}... (SOP) or a sum term (A + \overline{B}) for POS from a 0-group. */
  DL.termTex = function (p, nv, kind = 'sop', names = DL.NAMES) {
    const lits = [];
    for (let i = 0; i < nv; i++) {
      const bit = 1 << (nv - 1 - i);
      if (p.m & bit) continue;
      const one = !!(p.v & bit);
      const pos = kind === 'sop' ? one : !one;
      lits.push(pos ? '{' + names[i] + '}' : '\\overline{' + names[i] + '}');
    }
    if (kind === 'sop') {
      if (!lits.length) return '1';
      // keep the bars of neighbouring complemented letters apart (B̄ D̄ is not the bar of BD)
      return lits.map((l, i) => (i && l[0] === '\\' && lits[i - 1][0] === '\\' ? '\\,' : '') + l).join('');
    }
    if (!lits.length) return '0';
    return lits.length > 1 ? '(' + lits.join(' + ') + ')' : lits[0];
  };
  /** Same term in plain text with primes: AB'C or (A + B'). */
  DL.termText = function (p, nv, kind = 'sop', names = DL.NAMES) {
    return DL.termTex(p, nv, kind, names).replace(/\\,/g, '').replace(/\\overline\{(\w)\}/g, "$1'").replace(/[{}]/g, '');
  };
  /** Whole expression from a minimize() result. kind 'sop' (cover of 1s) or 'pos' (cover of 0s). */
  DL.exprTex = function (res, nv, kind = 'sop', names = DL.NAMES) {
    if (kind === 'sop') {
      if (res.constant === 0 || !res.terms.length) return '0';
      return res.terms.map((p) => DL.termTex(p, nv, 'sop', names)).join(' + ');
    }
    // res is the cover of the zeros (function F')
    if (res.constant === 0 || !res.terms.length) return '1';
    if (res.constant === 1) return '0';
    return res.terms.map((p) => DL.termTex(p, nv, 'pos', names)).join('');
  };
  DL.exprText = (res, nv, kind = 'sop', names = DL.NAMES) =>
    DL.exprTex(res, nv, kind, names).replace(/\\,/g, '').replace(/\\overline\{(\w)\}/g, "$1'").replace(/[{}]/g, '');

  /** Truth-table column (array of 0/1, index = minterm) of a list of SOP terms. */
  DL.evalTerms = (terms, nv) => {
    const out = [];
    for (let x = 0; x < 1 << nv; x++) out.push(terms.some((p) => DL.covers(p, x)) ? 1 : 0);
    return out;
  };

  /**
   * Static Karnaugh map as inline SVG (for quiz figures and lesson figures).
   * cell(m) returns the text of minterm m ('1', '0', 'X' or ''). Colours follow the page theme.
   * Optional loops: [{cells:[m...], color}] drawn as rounded outlines around each cell group
   * (only for groups that form one rectangle without wrap-around).
   */
  DL.kmapSvg = function (nv, cell, o = {}) {
    const rows = nv === 2 ? 2 : nv === 3 ? 2 : 4;
    const cols = nv === 2 ? 2 : 4;
    const cs = 40;
    const x0 = 58;
    const y0 = 44;
    const W = x0 + cols * cs + 14;
    const H = y0 + rows * cs + 12;
    const rowV = nv === 4 ? 'AB' : 'A';
    const colV = nv === 2 ? 'B' : nv === 3 ? 'BC' : 'CD';
    const rc = (r) => (nv === 4 ? DL.GRAY[r].toString(2).padStart(2, '0') : String(r));
    const cc = (c) => (nv === 2 ? String(c) : DL.GRAY[c].toString(2).padStart(2, '0'));
    const mt = (r, c) => (nv === 2 ? r * 2 + c : nv === 3 ? r * 4 + DL.GRAY[c] : DL.GRAY[r] * 4 + DL.GRAY[c]);
    const ink = 'fill="currentColor"';
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + (o.label || 'Karnaugh map') + '" style="color:var(--ink);font-family:var(--font-mono, monospace)">';
    s += '<line x1="' + (x0 - 40) + '" y1="' + (y0 - 34) + '" x2="' + x0 + '" y2="' + y0 + '" stroke="currentColor" stroke-opacity=".45"/>';
    s += '<text x="' + (x0 - 6) + '" y="' + (y0 - 22) + '" font-size="12" text-anchor="end" ' + ink + ' font-weight="600">' + colV + '</text>';
    s += '<text x="' + (x0 - 30) + '" y="' + (y0 - 4) + '" font-size="12" text-anchor="middle" ' + ink + ' font-weight="600">' + rowV + '</text>';
    for (let c = 0; c < cols; c++) s += '<text x="' + (x0 + c * cs + cs / 2) + '" y="' + (y0 - 8) + '" font-size="12" text-anchor="middle" style="fill:var(--muted)">' + cc(c) + '</text>';
    for (let r = 0; r < rows; r++) {
      s += '<text x="' + (x0 - 8) + '" y="' + (y0 + r * cs + cs / 2 + 4) + '" font-size="12" text-anchor="end" style="fill:var(--muted)">' + rc(r) + '</text>';
      for (let c = 0; c < cols; c++) {
        const m = mt(r, c);
        const v = String(cell(m) == null ? '' : cell(m));
        const x = x0 + c * cs;
        const y = y0 + r * cs;
        const bg = v === '1' ? 'var(--digital-soft, rgba(80,120,255,.15))' : 'transparent';
        s += '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" style="fill:' + bg + ';stroke:var(--line)" stroke-width="1.2"/>';
        if (o.showIndex !== false) s += '<text x="' + (x + 4) + '" y="' + (y + 11) + '" font-size="8.5" style="fill:var(--muted)">' + m + '</text>';
        const fs = v.length > 2 ? 12.5 : v.length > 1 ? 14 : 17;
        if (v) s += '<text x="' + (x + cs / 2) + '" y="' + (y + cs / 2 + fs * 0.35) + '" font-size="' + fs + '" text-anchor="middle" font-weight="' + (v.length > 1 ? 600 : 700) + '" style="fill:' + (v === '1' ? 'var(--digital, #1240e0)' : 'var(--muted)') + '">' + v + '</text>';
      }
    }
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + cols * cs + '" height="' + rows * cs + '" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.4"/>';
    (o.loops || []).forEach((lp, k) => {
      const pos = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (lp.cells.includes(mt(r, c))) pos.push([r, c]);
      if (!pos.length) return;
      const r0 = Math.min(...pos.map((p) => p[0]));
      const r1 = Math.max(...pos.map((p) => p[0]));
      const c0 = Math.min(...pos.map((p) => p[1]));
      const c1 = Math.max(...pos.map((p) => p[1]));
      const ins = 4 + (k % 3) * 3;
      s += '<rect x="' + (x0 + c0 * cs + ins) + '" y="' + (y0 + r0 * cs + ins) + '" width="' + ((c1 - c0 + 1) * cs - 2 * ins) + '" height="' + ((r1 - r0 + 1) * cs - 2 * ins) + '" rx="11" fill="none" stroke="' + (lp.color || 'var(--accent)') + '" stroke-width="2.4"/>';
    });
    return s + '</svg>';
  };

  /** Gray code order used on Karnaugh-map axes. */
  DL.GRAY = [0, 1, 3, 2];
})();
