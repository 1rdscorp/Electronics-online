/* Digital → numbers, logic gates and implementation technology.
 * Shared helpers for the sims, exercises and labs of this area (namespace EL.dlogic).
 *   - a small style sheet for the HTML panels the sims put beside their canvases
 *   - DL.canvas(): a canvas whose height follows its width (and correct pointer mapping)
 *   - DL.tex(): draws a formula with overbars (\overline{..}, \oplus, \cdot) on a canvas
 *   - DL.minimize(): exact two-level minimization for up to 4 variables (Quine–McCluskey + cover search)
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

  /* ------------------------------------------- two-level minimization */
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
   * Terms are chosen to minimize first the number of terms, then the number of literals.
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
      // keep the bars of neighboring complemented letters apart (B̄ D̄ is not the bar of BD)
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
   * cell(m) returns the text of minterm m ('1', '0', 'X' or ''). Colors follow the page theme.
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

  /* ================================================================ lesson figures (inline SVG)
   * DL.svg: small builders shared by the lesson figures of this area, so that they have one look.
   * Colors are CSS variables only (the figures follow the light, dark and sepia themes).
   *   S.open / S.close, S.text (with _x subscripts), S.fx (Boolean expressions with overbars),
   *   S.line, S.wire, S.path, S.rect, S.circle, S.dot, S.arrow, S.bracket,
   *   S.gate (distinctive-shape gate symbols), S.cells (a row of bit cells), S.wave (a logic waveform),
   *   S.mos (MOSFET switch symbol), S.kmap (Karnaugh map with loops, wrap-around loops included). */
  const S = (DL.svg = {});
  const INK = 'var(--c-ink)';
  const WIRE = 'var(--c-wire)';
  const MUTED = 'var(--c-muted)';
  const PANEL = 'var(--c-panel)';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n1 = (v) => Math.round(v * 10) / 10;
  S.INK = INK;
  S.WIRE = WIRE;
  S.MUTED = MUTED;
  S.PANEL = PANEL;
  S.esc = esc;
  S.open = (W, H, label) => '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(label) + '">';
  S.close = () => '</svg>';

  /**
   * One line of text. o: {size, weight, color, anchor: 'start'|'middle'|'end', mono, italic, raw}
   * Unless raw, "_x" and "_{xx}" give subscripts (V_{DD}, m_5).
   */
  S.text = function (x, y, t, o = {}) {
    const size = o.size || 13;
    let body = '';
    const str = String(t);
    if (o.raw) body = esc(str);
    else {
      const re = /_\{([^}]*)\}|_([A-Za-z0-9])/g;
      let last = 0;
      let m;
      const d = n1(size * 0.24);
      while ((m = re.exec(str))) {
        body += esc(str.slice(last, m.index));
        body += '<tspan dy="' + d + '" style="font-size:' + n1(size * 0.8) + 'px">' + esc(m[1] != null ? m[1] : m[2]) + '</tspan><tspan dy="' + -d + '">&#8203;</tspan>';
        last = m.index + m[0].length;
      }
      body += esc(str.slice(last));
    }
    return '<text x="' + n1(x) + '" y="' + n1(y) + '"' + (o.anchor && o.anchor !== 'start' ? ' text-anchor="' + o.anchor + '"' : '') +
      ' style="font:' + (o.italic ? 'italic ' : '') + (o.weight || 500) + ' ' + size + 'px ' + (o.mono ? 'var(--font-mono)' : 'var(--font-body)') + ';fill:' + (o.color || INK) + '">' + body + '</text>';
  };

  /* ---- Boolean expressions: every glyph is centered in a slot of known width, so the overbars (drawn as
   * lines) always sit exactly over their letters, whatever font the browser picks. */
  const FXFONT = "'Cambria Math','STIX Two Math','Latin Modern Math',Georgia,serif";
  function fxParse(str) {
    let i = 0;
    const atom = (ch) => {
      if (/[A-Z]/.test(ch)) return { t: 'g', s: ch, w: 0.7, it: true };
      if (/[a-z]/.test(ch)) return { t: 'g', s: ch, w: 0.5, it: true };
      if (/[0-9]/.test(ch)) return { t: 'g', s: ch, w: 0.52 };
      if (ch === '+' || ch === '=') return { t: 'g', s: ch, w: 1.12 };
      if (ch === '·' || ch === '*') return { t: 'g', s: '·', w: 0.42 };
      if (ch === '⊕') return { t: 'g', s: '⊕', w: 1.14 };
      if (ch === '(' || ch === ')') return { t: 'g', s: ch, w: 0.36 };
      if (ch === ',') return { t: 'g', s: ',', w: 0.42 };
      if (ch === ' ') return { t: 'sp', w: 0.16 };
      if (ch === 'Σ' || ch === 'Π') return { t: 'g', s: ch, w: 0.72 };
      return { t: 'g', s: ch, w: 0.6 };
    };
    function seq(inGroup) {
      const out = [];
      while (i < str.length) {
        const ch = str[i];
        if (ch === '}') {
          i++;
          if (inGroup) return out;
          continue;
        }
        if (ch === '~' || ch === '_') {
          i++;
          let kids;
          if (str[i] === '{') {
            i++;
            kids = seq(true);
          } else kids = [atom(str[i++])];
          out.push({ t: ch === '~' ? 'bar' : 'sub', kids });
          continue;
        }
        out.push(atom(ch));
        i++;
      }
      return out;
    }
    return seq(false);
  }
  function fxMeasure(nodes, scale) {
    let w = 0;
    let lvl = 0;
    nodes.forEach((n, k) => {
      if (n.t === 'bar') {
        const r = fxMeasure(n.kids, scale);
        n.lvl = r.lvl + 1;
        n.w = r.w + 0.12 * scale;
        lvl = Math.max(lvl, n.lvl);
      } else if (n.t === 'sub') {
        const r = fxMeasure(n.kids, scale * 0.72);
        n.w = r.w + 0.04 * scale;
      } else n.w *= scale;
      // a hair of space between two letters of a product, so that they do not touch
      if (k && n.t !== 'sp' && nodes[k - 1].t !== 'sp' && (n.t === 'bar' || n.it) && (nodes[k - 1].t === 'bar' || nodes[k - 1].it || nodes[k - 1].t === 'sub')) {
        n.pre = 0.07 * scale;
        w += n.pre;
      }
      w += n.w;
    });
    return { w, lvl };
  }
  function fxPaint(nodes, x, y, size, scale, col, dy) {
    let s = '';
    nodes.forEach((n) => {
      if (n.pre) x += n.pre * size;
      const w = n.w * size;
      if (n.t === 'g' && n.s === '⊕') {
        // drawn as a vector, so it has the same size in every font
        const r = size * scale * 0.31;
        const cx = x + w / 2;
        const cy = y + dy - size * scale * 0.3;
        const lw = n1(Math.max(1.1, size * scale * 0.07));
        s += '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(r) + '" style="fill:none;stroke:' + col + ';stroke-width:' + lw + '"/>' +
          '<path d="M' + n1(cx - r) + ',' + n1(cy) + ' H' + n1(cx + r) + ' M' + n1(cx) + ',' + n1(cy - r) + ' V' + n1(cy + r) + '" style="fill:none;stroke:' + col + ';stroke-width:' + lw + '"/>';
      } else if (n.t === 'g') {
        const fs = n1(size * scale * (n.sz || 1));
        s += '<text x="' + n1(x + w / 2) + '" y="' + n1(y + dy - (n.sz ? size * scale * 0.06 : 0)) + '" text-anchor="middle" style="font:' + (n.it ? 'italic ' : '') + fs + 'px ' + FXFONT + ';fill:' + col + '">' + esc(n.s) + '</text>';
      } else if (n.t === 'bar') {
        s += fxPaint(n.kids, x + 0.06 * scale * size, y, size, scale, col, dy);
        const yy = n1(y + dy - size * scale * (0.82 + 0.2 * (n.lvl - 1)));
        s += '<line x1="' + n1(x + 0.05 * scale * size) + '" y1="' + yy + '" x2="' + n1(x + w - 0.05 * scale * size) + '" y2="' + yy + '" style="stroke:' + col + ';stroke-width:' + n1(Math.max(1.1, size * 0.075)) + '"/>';
      } else if (n.t === 'sub') {
        s += fxPaint(n.kids, x, y, size, scale * 0.72, col, dy + size * 0.22);
      }
      x += w;
    });
    return s;
  }
  /** Width in px of an expression drawn by S.fx at the given size. */
  S.fxW = (expr, size = 15) => fxMeasure(fxParse(String(expr)), 1).w * size;
  /**
   * A Boolean expression set like the formulas in the text. Syntax: letters are variables, "~A" or "~{A·B}"
   * puts a bar over a letter or a group (bars nest), "_5" or "_{10}" is a subscript, "·" (or "*"), "+", "⊕", "=".
   * o: {size (15), color, anchor}. (x, y) is the baseline.
   */
  S.fx = function (x, y, expr, o = {}) {
    const size = o.size || 15;
    const nodes = fxParse(String(expr));
    const w = fxMeasure(nodes, 1).w * size;
    const x0 = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
    return fxPaint(nodes, x0, y, size, 1, o.color || INK, 0);
  };

  /* ---- primitives */
  const stroke = (o, dflt) => 'stroke:' + (o.color || dflt) + ';stroke-width:' + (o.width || 2) + (o.dash ? ';stroke-dasharray:' + o.dash : '') + (o.opacity != null ? ';opacity:' + o.opacity : '');
  S.line = (x1, y1, x2, y2, o = {}) =>
    '<line x1="' + n1(x1) + '" y1="' + n1(y1) + '" x2="' + n1(x2) + '" y2="' + n1(y2) + '" style="' + stroke(o, INK) + ';stroke-linecap:' + (o.cap || 'round') + '"/>';
  /** A wire through the given points (wire color, 2 px). */
  S.wire = (pts, o = {}) =>
    '<polyline points="' + pts.map((p) => n1(p[0]) + ',' + n1(p[1])).join(' ') + '" style="fill:none;' + stroke(o, WIRE) + ';stroke-linejoin:round;stroke-linecap:round"/>';
  S.path = (d, o = {}) => '<path d="' + d + '" style="fill:' + (o.fill || 'none') + ';' + stroke(o, INK) + ';stroke-linejoin:round;stroke-linecap:round' + (o.fillOpacity != null ? ';fill-opacity:' + o.fillOpacity : '') + '"/>';
  S.rect = (x, y, w, h, o = {}) =>
    '<rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + (o.rx == null ? 6 : o.rx) + '" style="fill:' + (o.fill || PANEL) + ';' + stroke({ color: o.color || 'var(--c-line)', width: o.width || 1.4, dash: o.dash, opacity: o.opacity }, INK) + (o.fillOpacity != null ? ';fill-opacity:' + o.fillOpacity : '') + '"/>';
  S.circle = (x, y, r, o = {}) =>
    '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" style="fill:' + (o.fill || PANEL) + ';' + stroke(o, INK) + '"/>';
  /** Junction dot on a wire. */
  S.dot = (x, y, o = {}) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + (o.r || 3.6) + '" style="fill:' + (o.color || WIRE) + '"/>';
  /** Straight arrow. o: {color, width, head, both, dash} */
  S.arrow = function (x1, y1, x2, y2, o = {}) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const hd = o.head || 8;
    const col = o.color || INK;
    const tip = (x, y, d) =>
      '<polygon points="' + n1(x) + ',' + n1(y) + ' ' + n1(x - d * hd * Math.cos(a - 0.42)) + ',' + n1(y - d * hd * Math.sin(a - 0.42)) + ' ' + n1(x - d * hd * Math.cos(a + 0.42)) + ',' + n1(y - d * hd * Math.sin(a + 0.42)) + '" style="fill:' + col + '"/>';
    const back = hd * 0.7;
    let s = S.line(x1 + (o.both ? back * Math.cos(a) : 0), y1 + (o.both ? back * Math.sin(a) : 0), x2 - back * Math.cos(a), y2 - back * Math.sin(a), { color: col, width: o.width || 1.8, dash: o.dash, cap: 'butt' });
    s += tip(x2, y2, 1);
    if (o.both) s += tip(x1, y1, -1);
    return s;
  };
  /** Arrow head only, at (x, y), pointing along the angle a (radians). */
  S.head = function (x, y, a, o = {}) {
    const hd = o.head || 8;
    return '<polygon points="' + n1(x) + ',' + n1(y) + ' ' + n1(x - hd * Math.cos(a - 0.42)) + ',' + n1(y - hd * Math.sin(a - 0.42)) + ' ' + n1(x - hd * Math.cos(a + 0.42)) + ',' + n1(y - hd * Math.sin(a + 0.42)) + '" style="fill:' + (o.color || INK) + '"/>';
  };
  /** Square bracket under (or over, with up: true) a span x1…x2 at height y. */
  S.bracket = (x1, x2, y, o = {}) => {
    const d = (o.up ? -1 : 1) * (o.depth || 6);
    return S.path('M' + n1(x1) + ',' + n1(y) + ' V' + n1(y + d) + ' H' + n1(x2) + ' V' + n1(y), { color: o.color || MUTED, width: o.width || 1.6 });
  };

  /**
   * Distinctive-shape gate symbol pointing right. type: and, or, xor, nand, nor, xnor, not, buf.
   * (x, y) is the middle of the input side (the back of the body); o.h is the body height (40).
   * o: {h, n (inputs), inBubbles: true | [indices], color, fill, lw}
   * Returns {svg, ins: [[x, y]…] (where the input wires end), out: [x, y], w (body width), top, bot}.
   * Shapes: AND = flat back and a half circle; OR = pointed shield whose back and sides are circular arcs;
   * XOR = OR with a second back arc; NOT = triangle. A small circle marks inversion.
   */
  S.gate = function (type, x, y, o = {}) {
    const t = String(type).toLowerCase();
    const col = o.color || INK;
    const fill = o.fill || PANEL;
    const lw = o.lw || 2.2;
    const one = t === 'not' || t === 'buf';
    const h = o.h || (one ? 32 : 40);
    const n = o.n || (one ? 1 : 2);
    const neg = /^(nand|nor|xnor|not)$/.test(t);
    const top = y - h / 2;
    const bot = y + h / 2;
    const st = 'style="fill:' + fill + ';stroke:' + col + ';stroke-width:' + lw + ';stroke-linejoin:round"';
    const rb = Math.max(4, h * 0.11);
    let svg = '';
    let w;
    let backX = () => x; // x of the back edge at height yy
    if (t === 'and' || t === 'nand') {
      const r = h / 2;
      w = h * 1.1;
      svg += '<path d="M' + n1(x) + ',' + n1(top) + ' H' + n1(x + w - r) + ' A' + r + ',' + r + ' 0 0 1 ' + n1(x + w - r) + ',' + n1(bot) + ' H' + n1(x) + ' Z" ' + st + '/>';
    } else if (/^x?n?or$/.test(t)) {
      const rB = h * 0.85; // radius of the back arc
      const cx = x - Math.sqrt(rB * rB - (h * h) / 4);
      const s = h * 0.28; // straight start of the top and bottom edges
      w = s + h * Math.sqrt(3) / 2;
      svg += '<path d="M' + n1(x) + ',' + n1(top) + ' H' + n1(x + s) + ' A' + h + ',' + h + ' 0 0 1 ' + n1(x + w) + ',' + n1(y) + ' A' + h + ',' + h + ' 0 0 1 ' + n1(x + s) + ',' + n1(bot) + ' H' + n1(x) +
        ' A' + n1(rB) + ',' + n1(rB) + ' 0 0 0 ' + n1(x) + ',' + n1(top) + ' Z" ' + st + '/>';
      const gap = t[0] === 'x' ? h * 0.17 : 0;
      if (gap) svg += '<path d="M' + n1(x - gap) + ',' + n1(bot) + ' A' + n1(rB) + ',' + n1(rB) + ' 0 0 0 ' + n1(x - gap) + ',' + n1(top) + '" style="fill:none;stroke:' + col + ';stroke-width:' + lw + ';stroke-linecap:round"/>';
      backX = (yy) => cx + Math.sqrt(Math.max(0, rB * rB - (yy - y) * (yy - y))) - gap;
    } else {
      w = h * 0.9;
      svg += '<path d="M' + n1(x) + ',' + n1(top) + ' L' + n1(x + w) + ',' + n1(y) + ' L' + n1(x) + ',' + n1(bot) + ' Z" ' + st + '/>';
    }
    let out = [x + w, y];
    if (neg) {
      svg += '<circle cx="' + n1(x + w + rb) + '" cy="' + n1(y) + '" r="' + n1(rb) + '" style="fill:' + fill + ';stroke:' + (o.bubbleColor || col) + ';stroke-width:' + (o.bubbleColor ? lw + 0.2 : lw - 0.2) + '"/>';
      out = [x + w + 2 * rb, y];
    }
    const step = n === 2 ? h * 0.5 : n === 3 ? h * 0.3 : h * 0.24;
    const ins = [];
    for (let i = 0; i < n; i++) {
      const yy = y + (i - (n - 1) / 2) * step;
      let xx = backX(yy);
      if (o.inBubbles === true || (Array.isArray(o.inBubbles) && o.inBubbles.includes(i))) {
        svg += '<circle cx="' + n1(xx - rb) + '" cy="' + n1(yy) + '" r="' + n1(rb) + '" style="fill:' + fill + ';stroke:' + (o.bubbleColor || col) + ';stroke-width:' + (o.bubbleColor ? lw + 0.2 : lw - 0.2) + '"/>';
        xx -= 2 * rb;
      }
      ins.push([xx, yy]);
    }
    return { svg, ins, out, w, top, bot, x, y };
  };

  /**
   * A gate with its input and output stubs and their labels. o as for S.gate, plus
   * {ins: [label…] (S.fx syntax; null = no stub), lead (stub length, 24), out (label), outLead (24), size (label size, 15)}.
   * Returns what S.gate returns, with ins/out moved to the free ends of the stubs that were drawn.
   */
  S.gateIO = function (type, x, y, o = {}) {
    const G = S.gate(type, x, y, o);
    const lead = o.lead == null ? 24 : o.lead;
    const size = o.size || 15;
    let svg = '';
    const xs = Math.min(...G.ins.map((p) => p[0])) - lead;
    G.ins = G.ins.map((p, i) => {
      const lab = o.ins ? o.ins[i] : undefined;
      if (o.ins && lab === null) return p;
      svg += S.wire([[xs, p[1]], [p[0], p[1]]]);
      if (lab) svg += S.fx(xs - 6, p[1] + size * 0.33, lab, { size, anchor: 'end' });
      return [xs, p[1]];
    });
    if (o.out !== null) {
      const ol = o.outLead == null ? 24 : o.outLead;
      svg += S.wire([G.out, [G.out[0] + ol, G.out[1]]]);
      if (o.out) svg += S.fx(G.out[0] + ol + 6, G.out[1] + size * 0.33, o.out, { size });
      G.out = [G.out[0] + ol, G.out[1]];
    }
    G.svg = svg + G.svg;
    return G;
  };

  /**
   * A row of bit cells. vals: array of strings (index 0 = leftmost). (x, y) = top-left corner.
   * o: {w (30), h (34), group (extra gap after every `group` cells, counted from the right), gap (8),
   *     fill(i, v), color(i, v), stroke(i, v), size (17), weight}
   * Returns {svg, cx: [center x of each cell], x0, x1, w, y, h}.
   */
  S.cells = function (x, y, vals, o = {}) {
    const w = o.w || 30;
    const h = o.h || 34;
    const gap = o.gap == null ? 8 : o.gap;
    const n = vals.length;
    let svg = '';
    const cx = [];
    let xx = x;
    vals.forEach((v, i) => {
      if (i && o.group && (n - i) % o.group === 0) xx += gap;
      const f = o.fill ? o.fill(i, v) : PANEL;
      svg += '<rect x="' + n1(xx) + '" y="' + n1(y) + '" width="' + w + '" height="' + h + '" rx="5" style="fill:' + (f || 'none') + ';stroke:' + ((o.stroke && o.stroke(i, v)) || 'var(--c-line)') + ';stroke-width:1.4' + (o.dash && o.dash(i, v) ? ';stroke-dasharray:4 3' : '') + '"/>';
      svg += S.text(xx + w / 2, y + h / 2 + (o.size || 17) * 0.36, v, { size: o.size || 17, weight: o.weight || 700, mono: true, anchor: 'middle', color: (o.color && o.color(i, v)) || INK, raw: true });
      cx.push(xx + w / 2);
      xx += w;
    });
    return { svg, cx, x0: x, x1: xx, w: xx - x, y, h, cw: w };
  };

  /**
   * A logic waveform. vals: 0/1 per slot of width sw, starting at x; y0 = level of 0, y1 = level of 1 (y1 < y0).
   * o: {color, width, slope (px of each edge, 0 = vertical)}
   */
  S.wave = function (x, sw, y0, y1, vals, o = {}) {
    const sl = o.slope || 0;
    let d = 'M' + n1(x) + ',' + n1(vals[0] ? y1 : y0);
    for (let i = 1; i < vals.length; i++) {
      if (vals[i] !== vals[i - 1]) d += ' H' + n1(x + i * sw - sl / 2) + ' L' + n1(x + i * sw + sl / 2) + ',' + n1(vals[i] ? y1 : y0);
    }
    d += ' H' + n1(x + vals.length * sw);
    return S.path(d, { color: o.color || 'var(--c-digital)', width: o.width || 2.2 });
  };

  /**
   * MOSFET drawn as a switch, the way CMOS schematics show it: a gate plate beside a channel bar; a PMOS has a
   * circle at its gate. The source-drain line runs vertically through (x, y - 26) … (x, y + 26).
   * o: {on: true | false | undefined (conducting channel in the "good" color, blocked one dashed), name, state (text under the name),
   *     lead (length of the gate lead, 22), labelDx (distance of the name from the source-drain line, 8)}
   * Returns {svg, top: [x, y - 26], bot: [x, y + 26], g: [x of the free end of the gate lead, y]}.
   */
  S.mos = function (type, x, y, o = {}) {
    const p = String(type).toLowerCase()[0] === 'p';
    const half = 13;
    const chX = x - 14;
    const plateX = chX - 8;
    let s = S.wire([[x, y - 26], [x, y - half], [chX, y - half]], { width: 2.2 });
    s += S.wire([[chX, y + half], [x, y + half], [x, y + 26]], { width: 2.2 });
    if (o.on === true) s += S.line(chX, y - half - 3, chX, y + half + 3, { color: 'var(--c-good)', width: 4.5 });
    else if (o.on === false) s += S.line(chX, y - half - 3, chX, y + half + 3, { color: MUTED, width: 2.2, dash: '4 4', cap: 'butt' });
    else s += S.line(chX, y - half - 3, chX, y + half + 3, { color: INK, width: 2.6 });
    s += S.line(plateX, y - half + 2, plateX, y + half - 2, { color: INK, width: 2.6 });
    let leadEnd = plateX;
    if (p) {
      s += S.circle(plateX - 5, y, 4.2, { width: 2 });
      leadEnd = plateX - 9.2;
    }
    const gx = plateX - (o.lead == null ? 22 : o.lead);
    s += S.wire([[gx, y], [leadEnd, y]], { width: 2.2 });
    if (o.name) {
      const lx = x + (o.labelDx == null ? 8 : o.labelDx);
      s += S.text(lx, y - (o.state ? 3 : -4), o.name, { size: 13, weight: 700, color: p ? 'var(--c-analog)' : 'var(--c-digital)' });
      if (o.state) s += S.text(lx, y + 13, o.state, { size: 11.5, weight: 700, color: o.on ? 'var(--c-good)' : MUTED });
    }
    return { svg: s, top: [x, y - 26], bot: [x, y + 26], g: [gx, y] };
  };
  /** Supply rail (a short bar with its name above) and ground symbol, for transistor-level drawings. */
  S.vdd = (x, y, o = {}) => S.line(x - (o.w || 16), y, x + (o.w || 16), y, { color: 'var(--c-pos)', width: 2.6 }) + (o.label === false ? '' : S.text(x, y - 7, o.label || 'V_{DD}', { size: 13, weight: 700, anchor: 'middle', color: 'var(--c-pos)' }));
  S.gnd = (x, y) => S.line(x - 12, y, x + 12, y, { width: 2.2, color: WIRE }) + S.line(x - 7.5, y + 5, x + 7.5, y + 5, { width: 2.2, color: WIRE }) + S.line(x - 3, y + 10, x + 3, y + 10, { width: 2.2, color: WIRE });

  /**
   * Karnaugh map for a lesson figure, drawn at (o.x, o.y) inside a larger SVG (S.kmap returns a fragment, not a
   * whole <svg>). nv = 2, 3 or 4 variables. cell(m) gives the text of minterm m: a string, or {text, color, fill}.
   * o: {x, y, cs (cell size, 46), names (['A','B','C','D']), index (show minterm numbers, false), base (added to the
   *     minterm numbers shown, for the maps of a 5- or 6-variable function), title, fill1 (shade cells holding '1', true),
   *     loops: [{cells: [m…], color, ins (inset px), dash, width}], axis (false hides the variable names and Gray labels)}
   * A loop whose cells sit at opposite edges (a wrap-around group, the four corners included) is drawn as open
   * pieces that run off the edges of the map. With index: true use cs 60: the loops are then inset by 18 px
   * (give a one-row loop that overlaps another loop ins: 14.5), which keeps every line clear of the minterm numbers.
   * Returns {svg, x0, y0, w, h, W, H (outer size from (o.x, o.y)), cx(m), cy(m), cs, rc(m) → [row, col]}.
   */
  S.kmap = function (nv, cell, o = {}) {
    const rows = nv === 4 ? 4 : 2;
    const cols = nv === 2 ? 2 : 4;
    const cs = o.cs || 46;
    const names = o.names || DL.NAMES;
    const left = o.axis === false ? 8 : nv === 4 ? 58 : 50;
    const topPad = (o.title ? 26 : 0) + (o.axis === false ? 8 : 44);
    const x0 = (o.x || 0) + left;
    const y0 = (o.y || 0) + topPad;
    const rowV = nv === 4 ? names[0] + names[1] : names[0];
    const colV = nv === 2 ? names[1] : nv === 3 ? names[1] + names[2] : names[2] + names[3];
    const rcode = (r) => (nv === 4 ? DL.GRAY[r].toString(2).padStart(2, '0') : String(r));
    const ccode = (c) => (nv === 2 ? String(c) : DL.GRAY[c].toString(2).padStart(2, '0'));
    const mt = (r, c) => (nv === 2 ? r * 2 + c : nv === 3 ? r * 4 + DL.GRAY[c] : DL.GRAY[r] * 4 + DL.GRAY[c]);
    const where = {};
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) where[mt(r, c)] = [r, c];
    let s = '';
    if (o.title) s += S.text(x0 + (cols * cs) / 2, (o.y || 0) + 16, o.title, { size: 14, weight: 700, anchor: 'middle', color: 'var(--c-accent)' });
    if (o.axis !== false) {
      s += S.line(x0 - 34, y0 - 30, x0, y0, { color: MUTED, width: 1.2 });
      s += S.text(x0 - 5, y0 - 24, colV, { size: 13, weight: 700, anchor: 'end', mono: true, raw: true });
      s += S.text(x0 - 30, y0 - 4, rowV, { size: 13, weight: 700, anchor: 'middle', mono: true, raw: true });
      for (let c = 0; c < cols; c++) s += S.text(x0 + c * cs + cs / 2, y0 - 8, ccode(c), { size: 13, anchor: 'middle', mono: true, color: MUTED, raw: true });
      for (let r = 0; r < rows; r++) s += S.text(x0 - 8, y0 + r * cs + cs / 2 + 4.5, rcode(r), { size: 13, anchor: 'end', mono: true, color: MUTED, raw: true });
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const m = mt(r, c);
        let k = cell(m);
        if (k == null) k = '';
        if (typeof k !== 'object') k = { text: String(k) };
        const x = x0 + c * cs;
        const y = y0 + r * cs;
        const fill = k.fill || (k.text === '1' && o.fill1 !== false ? 'var(--c-panel)' : 'none');
        s += '<rect x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '" style="fill:' + fill + ';stroke:var(--c-line);stroke-width:1.2"/>';
        if (o.index) s += S.text(x + 3, y + 11.5, String(m + (o.base || 0)), { size: 11.5, color: MUTED, raw: true });
        if (k.text) {
          const fs = k.size || (k.text.length > 2 ? 13 : k.text.length > 1 ? 14.5 : 19);
          const col = k.color || (k.text === '1' ? 'var(--c-digital)' : k.text === 'X' ? 'var(--c-warn)' : MUTED);
          s += S.text(x + cs / 2, y + cs / 2 + fs * 0.36 + (o.index ? 2 : 0), k.text, { size: fs, weight: k.text.length > 1 ? 600 : 700, mono: true, anchor: 'middle', color: col, raw: true });
        }
      }
    }
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + cols * cs + '" height="' + rows * cs + '" style="fill:none;stroke:var(--c-ink);stroke-opacity:.6;stroke-width:1.5"/>';
    // loops
    const segs = (set, size) => {
      const a = Array.from(set).sort((p, q) => p - q);
      if (size === 4 && a.length === 2 && a[0] === 0 && a[1] === 3) return [{ a: 0, b: 0, openLo: true }, { a: 3, b: 3, openHi: true }];
      return [{ a: a[0], b: a[a.length - 1] }];
    };
    (o.loops || []).forEach((lp) => {
      const pos = lp.cells.map((m) => where[m]).filter(Boolean);
      if (!pos.length) return;
      const ins = lp.ins == null ? (o.index ? 18 : 6) : lp.ins;
      const rad = Math.min(lp.rx || 13, (cs - 2 * ins) / 2);
      const over = 6; // how far an open piece runs past the edge of the map
      const style = { color: lp.color || 'var(--c-accent)', width: lp.width || 2.6, dash: lp.dash };
      segs(new Set(pos.map((p) => p[0])), rows).forEach((R) => {
        segs(new Set(pos.map((p) => p[1])), cols).forEach((C) => {
          const xa = x0 + C.a * cs + (C.openLo ? -over : ins);
          const xb = x0 + (C.b + 1) * cs + (C.openHi ? over : -ins);
          const ya = y0 + R.a * cs + (R.openLo ? -over : ins);
          const yb = y0 + (R.b + 1) * cs + (R.openHi ? over : -ins);
          const oL = !!C.openLo;
          const oR = !!C.openHi;
          const oT = !!R.openLo;
          const oB = !!R.openHi;
          if (!oL && !oR && !oT && !oB) {
            s += '<rect x="' + n1(xa) + '" y="' + n1(ya) + '" width="' + n1(xb - xa) + '" height="' + n1(yb - ya) + '" rx="' + rad + '" style="fill:none;' + stroke(style, INK) + '"/>';
            return;
          }
          // walk the four sides clockwise from the top-left corner; an open side breaks the path
          const corner = [[xa, ya], [xb, ya], [xb, yb], [xa, yb]];
          const open = [oT, oR, oB, oL]; // side k runs from corner k to corner k + 1
          let d = '';
          let pen = false;
          for (let k = 0; k < 4; k++) {
            const [ax, ay] = corner[k];
            const [bx, by] = corner[(k + 1) % 4];
            const prevOpen = open[(k + 3) % 4];
            const nextOpen = open[(k + 1) % 4];
            if (open[k]) {
              pen = false;
              continue;
            }
            const ux = Math.sign(bx - ax);
            const uy = Math.sign(by - ay);
            const sx = ax + (prevOpen ? 0 : ux * rad);
            const sy = ay + (prevOpen ? 0 : uy * rad);
            const ex = bx - (nextOpen ? 0 : ux * rad);
            const ey = by - (nextOpen ? 0 : uy * rad);
            if (!pen) d += 'M' + n1(sx) + ',' + n1(sy);
            d += ' L' + n1(ex) + ',' + n1(ey);
            pen = true;
            if (!nextOpen) {
              // rounded corner into the next side
              const [cx2, cy2] = corner[(k + 1) % 4];
              const [dx2, dy2] = corner[(k + 2) % 4];
              const vx = Math.sign(dx2 - cx2);
              const vy = Math.sign(dy2 - cy2);
              d += ' A' + rad + ',' + rad + ' 0 0 1 ' + n1(cx2 + vx * rad) + ',' + n1(cy2 + vy * rad);
            }
          }
          // close a path that started on side 0 and came all the way around (only when the left side is drawn and the top is too)
          s += S.path(d, style);
        });
      });
    });
    return {
      svg: s, x0, y0, w: cols * cs, h: rows * cs, cs,
      W: left + cols * cs + 10, H: topPad + rows * cs + 10,
      rc: (m) => where[m],
      cx: (m) => x0 + where[m][1] * cs + cs / 2,
      cy: (m) => y0 + where[m][0] * cs + cs / 2,
    };
  };
})();
