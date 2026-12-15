/* Electronics Online — formula renderer (EL.fx) and mini-markdown (EL.md).
 * Both escape all HTML first, so content can never inject scripts.
 *
 * Formula syntax (a small LaTeX subset):
 *   X_C = \frac{1}{2\pi f C}      subscripts  _x  _{xy}   superscripts ^2 ^{-3}
 *   \sqrt{R^2 + X^2}  \overline{A+B}  \text{ mA}  \Omega \mu \pi \tau \theta ...
 *   \bmod (a \bmod n), \pmod{n} (written (mod n)), \operatorname{atan2}
 *   \times \cdot \approx \neq \le \ge \pm \to \angle \deg \infty \parallel
 */
(function () {
  'use strict';
  const EL = window.EL;
  const esc = EL.util.esc;

  const SYM = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε', eta: 'η',
    theta: 'θ', Theta: 'Θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ',
    phi: 'φ', Phi: 'Φ', omega: 'ω', Omega: 'Ω', chi: 'χ', psi: 'ψ',
    times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', approx: '≈', neq: '≠', ne: '≠', le: '≤', leq: '≤',
    ge: '≥', geq: '≥', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', leftrightarrow: '↔',
    infty: '∞', angle: '∠', deg: '°', circ: '°', parallel: '∥', propto: '∝', sum: 'Σ', int: '∫',
    oplus: '⊕', odot: '⊙', partial: '∂', cdots: '⋯', ldots: '…', quad: '\u2003', ',': ' ', ' ': ' ',
    land: '∧', lor: '∨', neg: '¬', uparrow: '↑', downarrow: '↓', star: '⋆', prime: '′', percent: '%',
    dots: '…', vdots: '⋮', qquad: '\u2003\u2003', ';': ' ', ':': ' ', '!': '', gg: '≫', ll: '≪', sim: '∼', simeq: '≃',
    equiv: '≡', cong: '≅', Pi: 'Π', prod: 'Π', Lambda: 'Λ', Psi: 'Ψ', Gamma: 'Γ', kappa: 'κ', nu: 'ν',
    xi: 'ξ', zeta: 'ζ', iota: 'ι', upsilon: 'υ', varphi: 'φ', vartheta: 'θ', ell: 'ℓ', hbar: 'ħ', nabla: '∇',
    in: '∈', notin: '∉', cup: '∪', cap: '∩', vee: '∨', wedge: '∧', lnot: '¬', Leftrightarrow: '⇔', iff: '⇔',
    implies: '⇒', mapsto: '↦', longrightarrow: '⟶', ast: '∗', bullet: '•', mid: '|', lt: '<', gt: '>',
    lvert: '|', rvert: '|', langle: '⟨', rangle: '⟩', degree: '°', ohm: 'Ω', micro: 'µ', forall: '∀', exists: '∃',
    triangle: '△', lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋', square: '□', checkmark: '✓', updownarrow: '↕', sqcap: '⊓',
  };

  // \sin, \log… are set upright like in LaTeX
  const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'lg', 'exp', 'max', 'min', 'lim', 'det', 'mod', 'arg', 'sgn']);

  /** Parse a brace group starting at s[i] === '{'. Returns [content, nextIndex]. */
  function group(s, i) {
    if (s[i] !== '{') {
      // single token
      if (s[i] === '\\') {
        const m = s.slice(i).match(/^\\([A-Za-z]+|.)/);
        return [m[0], i + m[0].length];
      }
      return [s[i] || '', i + 1];
    }
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}') {
        depth--;
        if (depth === 0) return [s.slice(i + 1, j), j + 1];
      }
    }
    return [s.slice(i + 1), s.length];
  }

  /* A run of letters is normally a name or a unit and is set upright (BW, GBW, kHz, mA). A few runs are
   * products of one-letter quantities, which are set in italics like the letters on their own:
   * τ = RC, V = IR, and Boolean products of the usual variable names (AB, ACD, WXYZ). Write a name that
   * looks like one with \\text{…}. */
  const PRODUCTS = new Set(['RC', 'LC', 'IR', 'RI', 'LI', 'CV', 'VI', 'IV', 'NI', 'jX', 'jB', 'jb', 'kT', 'hc', 'hf']);
  const NOT_BOOLEAN = new Set(['DC', 'CE', 'BE', 'EB', 'ADC', 'DAC']);
  const isProduct = (m) => PRODUCTS.has(m) || (/^(?:[A-E]{2,5}|[W-Z]{2,4})$/.test(m) && !NOT_BOOLEAN.has(m));
  let scriptLevel = 0; // > 0 while rendering a sub- or superscript
  /** One delimiter after \left or \right, at s[i]: [text ('' for the invisible "."), nextIndex]. */
  function delimiter(s, i) {
    i = skipWs(s, i);
    if (s[i] === '\\') {
      const m = s.slice(i).match(/^\\([A-Za-z]+|.)/);
      const n = m[1];
      const ch = n === '{' || n === 'lbrace' ? '{' : n === '}' || n === 'rbrace' ? '}' : n === '|' || n === 'Vert' ? '‖' : n === 'vert' ? '|' :
        n === 'langle' ? '⟨' : n === 'rangle' ? '⟩' : n === 'lfloor' ? '⌊' : n === 'rfloor' ? '⌋' : n === 'lceil' ? '⌈' : n === 'rceil' ? '⌉' : null;
      return ch === null ? null : [ch, i + m[0].length];
    }
    if (i >= s.length) return null;
    return [s[i] === '.' ? '' : s[i], i + 1];
  }
  /** s[i] is just after a \left: finds its \right. Returns {open, inner, close, next} or null. */
  function leftRight(s, i) {
    const a = delimiter(s, i);
    if (!a) return null;
    let depth = 1;
    const re = /\\(left|right)(?![A-Za-z])/g;
    re.lastIndex = a[1];
    let m;
    while ((m = re.exec(s))) {
      depth += m[1] === 'left' ? 1 : -1;
      if (depth === 0) {
        const b = delimiter(s, m.index + m[0].length);
        if (!b) return null;
        return { open: a[0], inner: s.slice(a[1], m.index), close: b[0], next: b[1] };
      }
    }
    return null;
  }
  function fxInner(s, upright) {
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const m = s.slice(i).match(/^\\([A-Za-z]+|.)/);
        const name = m[1];
        i += m[0].length;
        if (FUNCS.has(name)) {
          out += '<span class="fx-fn">' + name + '</span>';
        } else if ((name === 'frac' || name === 'tfrac' || name === 'dfrac') && scriptLevel > 0) {
          // in a sub- or superscript a stacked fraction is unreadable: write it inline as a/b
          const [a, i2] = group(s, skipWs(s, i));
          const [b, i3] = group(s, skipWs(s, i2));
          i = i3;
          const wrap = (raw) => (/[+\-−\s]|\\frac/.test(raw.trim()) ? '(' + fxInner(raw, upright) + ')' : fxInner(raw, upright));
          out += wrap(a) + '/' + wrap(b);
        } else if (name === 'frac' || name === 'tfrac' || name === 'dfrac') {
          const [a, i2] = group(s, skipWs(s, i));
          const [b, i3] = group(s, skipWs(s, i2));
          i = i3;
          out += '<span class="fx-frac"><span class="fx-num">' + fxInner(a, upright) + '</span><span class="fx-den">' + fxInner(b, upright) + '</span></span>';
        } else if (name === 'sqrt') {
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          const inner = fxInner(a, upright);
          // a root over a stacked fraction gets a taller radical sign
          out += '<span class="fx-sqrt' + (/fx-frac/.test(inner) && scriptLevel === 0 ? ' fx-tall' : '') + '"><span class="fx-rad">√</span><span class="fx-sq">' + inner + '</span></span>';
        } else if (name === 'overline' || name === 'bar' || name === 'not') {
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          // a bar over an expression that already has bars sits higher, so nesting stays readable
          const inner = fxInner(a, upright);
          const depth = /fx-ovl-3/.test(inner) ? 4 : /fx-ovl-2/.test(inner) ? 3 : /fx-ovl/.test(inner) ? 2 : 1;
          out += '<span class="fx-ovl' + (depth > 1 ? ' fx-ovl-' + Math.min(depth, 4) : '') + '">' + inner + '</span>';
        } else if (name === 'text' || name === 'mathrm' || name === 'unit') {
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          out += '<span class="fx-text">' + esc(a) + '</span>';
        } else if (name === 'mathcal') {
          // script capitals (ℛ for reluctance, ℒ ...); other characters pass through
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          const odd = { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ' };
          out += '<span class="fx-sym">' + Array.from(a).map((c) => odd[c] || (/[A-Z]/.test(c) ? String.fromCodePoint(0x1d49c + c.charCodeAt(0) - 65) : esc(c))).join('') + '</span>';
        } else if (name === 'mathbf' || name === 'bold') {
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          out += '<b>' + fxInner(a, upright) + '</b>';
        } else if (name === 'color') {
          const [col, i2] = group(s, skipWs(s, i));
          const [a, i3] = group(s, skipWs(s, i2));
          i = i3;
          const safe = /^[a-z]+$|^#[0-9a-f]{3,6}$/i.test(col) ? col : 'inherit';
          const cls = /^(analog|digital|good|bad|warn|accent)$/.test(col) ? ' class="fx-c-' + col + '"' : ' style="color:' + safe + '"';
          out += '<span' + cls + '>' + fxInner(a, upright) + '</span>';
        } else if (name === 'operatorname') {
          // \operatorname{atan2}: an upright function name, like \sin
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          out += '<span class="fx-fn">' + esc(a) + '</span>';
        } else if (name === 'bmod') {
          out += '\u2004<span class="fx-fn">mod</span>\u2004';
        } else if (name === 'pmod') {
          // \pmod{n} → (mod n)
          const [a, i2] = group(s, skipWs(s, i));
          i = i2;
          out += '\u2004(<span class="fx-fn">mod</span>\u2004' + fxInner(a, upright) + ')';
        } else if (name === 'left') {
          // \left( … \right): delimiters that grow when what they hold is tall (a stacked fraction)
          const pair = leftRight(s, i);
          if (pair) {
            const inner = fxInner(pair.inner, upright);
            const tall = /fx-frac/.test(inner) && scriptLevel === 0 ? ' fx-tall' : '';
            const d = (ch) => (ch ? '<span class="fx-delim">' + esc(ch) + '</span>' : '');
            out += '<span class="fx-lr' + tall + '">' + d(pair.open) + inner + d(pair.close) + '</span>';
            i = pair.next;
          }
          // no matching \right: the delimiter that follows is written as it is
        } else if (name === 'right') {
          // a \right with no \left before it: just the delimiter
        } else if (name in SYM) {
          out += '<span class="fx-sym">' + SYM[name] + '</span>';
        } else if (name === '\\') {
          out += '<br>'; // \\ = line break in a long display formula
        } else if (name === '{' || name === '}' || name === '_' || name === '^' || name === '$' || name === '%' || name === '&' || name === '#') {
          out += esc(name);
        } else {
          out += '<span class="fx-unknown" title="Unknown formula command">' + esc('\\' + name) + '</span>';
        }
      } else if (c === '_' || c === '^') {
        const [a, i2] = group(s, i + 1);
        i = i2;
        const tag = c === '_' ? 'sub' : 'sup';
        scriptLevel++;
        try {
          out += '<' + tag + '>' + fxInner(a, c === '_' ? true : upright) + '</' + tag + '>';
        } finally {
          scriptLevel--;
        }
      } else if (c === '{' || c === '}') {
        // bare grouping braces
        if (c === '{') {
          const [a, i2] = group(s, i);
          i = i2;
          out += fxInner(a, upright);
        } else i++;
      } else if (/[A-Za-z]/.test(c)) {
        const m = s.slice(i).match(/^[A-Za-z]+/)[0];
        i += m.length;
        if (!upright && m.length === 1) out += '<i>' + m + '</i>';
        else if (!upright && isProduct(m)) out += Array.from(m).map((ch) => '<i>' + ch + '</i>').join('');
        else out += m;
      } else if (c === '*') {
        out += '<span class="fx-sym">·</span>';
        i++;
      } else if (c === '-') {
        out += '−';
        i++;
      } else if (c === '=' || c === '+' || c === '<' || c === '>') {
        out += '<span class="fx-op">' + esc(c) + '</span>';
        i++;
      } else if (c === '~') {
        out += '&nbsp;';
        i++;
      } else {
        out += esc(c);
        i++;
      }
    }
    return out;
  }
  function skipWs(s, i) {
    while (s[i] === ' ') i++;
    return i;
  }

  /** Render a formula string to HTML. */
  /** Split a formula at \quad / \qquad spacing that is outside every {group}; returns [{tex, sep}]. */
  function splitTopLevel(tex) {
    const out = [];
    let depth = 0, start = 0, sep = '';
    for (let i = 0; i < tex.length; i++) {
      const c = tex[i];
      if (c === '\\') {
        const m = depth === 0 && tex.slice(i).match(/^\\(qquad|quad)(?![A-Za-z])/);
        if (m) {
          out.push({ tex: tex.slice(start, i), sep });
          sep = m[0];
          i += m[0].length - 1;
          start = i + 1;
        } else i++; // skip the escaped character
      } else if (c === '{') depth++;
      else if (c === '}') depth--;
    }
    out.push({ tex: tex.slice(start), sep });
    return out.filter((p) => p.tex.trim());
  }
  const RELATION = /=|<|>|\\(approx|ge|le|geq|leq|ne|neq|equiv|propto|sim|simeq|to|Rightarrow|iff|gg|ll)(?![A-Za-z])/;

  /**
   * A display-formula block. Equations set side by side with \quad or \qquad wrap onto separate
   * lines on narrow screens; a piece with no relation in it (such as "\text{for}") stays with the next.
   */
  EL.fxBlock = function (tex) {
    const raw = splitTopLevel(tex);
    const parts = [];
    let carry = '';
    raw.forEach((p, k) => {
      const t = (carry ? carry + ' ' + p.sep + ' ' : '') + p.tex.trim();
      if (!RELATION.test(p.tex) && k < raw.length - 1) { carry = t; return; }
      carry = '';
      if (!RELATION.test(p.tex) && parts.length) parts[parts.length - 1] += ' ' + p.sep + ' ' + t;
      else parts.push(t);
    });
    return parts.length > 1
      ? '<div class="fx-block fx-row">' + parts.map((p) => EL.fx(p, true)).join('') + '</div>'
      : '<div class="fx-block">' + EL.fx(tex, true) + '</div>';
  };

  EL.fx = function (tex, display) {
    return '<span class="fx' + (display ? ' fx-display' : '') + '">' + fxInner(String(tex || ''), false) + '</span>';
  };

  /* --------------------------------------------------------------- markdown */
  /**
   * The code span that starts at s[i] (a run of n backticks), CommonMark style: it ends at the next run of
   * exactly n backticks, so ``a `b` c`` can hold single backticks. Returns {code, end} or null (no closer:
   * the backticks are plain text). One leading and one trailing space are stripped when both are there
   * and the code is not all spaces, so `` `x` `` shows `x`.
   */
  function codeSpanAt(s, i) {
    let n = 0;
    while (s[i + n] === '`') n++;
    for (let j = i + n; j < s.length; j++) {
      if (s[j] !== '`') continue;
      let k = 0;
      while (s[j + k] === '`') k++;
      if (k === n) {
        let code = s.slice(i + n, j);
        if (/^ [\s\S]* $/.test(code) && /[^ ]/.test(code)) code = code.slice(1, -1);
        return { code, end: j + k };
      }
      j += k - 1;
    }
    return null;
  }
  /** Replace every code span in s by fn(code); unmatched backticks stay as they are. */
  function codeSpans(s, fn) {
    let out = '';
    let i = 0;
    while (i < s.length) {
      if (s[i] === '`') {
        const m = codeSpanAt(s, i);
        if (m) {
          out += fn(m.code);
          i = m.end;
          continue;
        }
        let n = 0;
        while (s[i + n] === '`') n++;
        out += s.slice(i, i + n);
        i += n;
        continue;
      }
      out += s[i++];
    }
    return out;
  }

  function inline(text, o) {
    // o.plain: no links (for text inside a card that is itself a link) — glossary and other links keep their label.
    const plain = !!(o && o.plain);
    // Protect formulas and code spans first.
    const stash = [];
    const keep = (html) => '\u0000' + (stash.push(html) - 1) + '\u0000';
    let t = String(text);
    t = codeSpans(t, (c) => keep('<code>' + esc(c) + '</code>'));
    t = t.replace(/\\\$/g, () => keep('$')); // \$ = a literal dollar sign
    t = t.replace(/\$([^$]+)\$/g, (_, f) => keep(EL.fx(f)));
    // calculator keys: [[key:SHIFT]], [[keys:SHIFT sin⁻¹ 0.5 =]]
    t = t.replace(/\[\[(keys?):([^\]]+)\]\]/g, (_, kind, k) => keep(EL.calc ? EL.calc.inlineKeys(k, kind === 'key') : esc(k)));
    t = esc(t);
    t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, term, label) => {
      const key = term.trim();
      if (plain) return label || key;
      return '<a class="gloss" href="#glossary" data-term="' + key + '">' + (label || key) + '</a>';
    });
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const u = url.replace(/&amp;/g, '&');
      if (plain || !/^(https?:\/\/|#|mailto:)/i.test(u)) return label;
      const ext = /^https?:/i.test(u);
      return '<a href="' + esc(u) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>';
    });
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
    t = t.replace(/==([^=]+)==/g, '<mark>$1</mark>');
    t = t.replace(/\u0000(\d+)\u0000/g, (_, n) => stash[+n]);
    return t;
  }
  EL.inline = inline;
  /** Inline markup without links, for text inside a link card. */
  EL.inlinePlain = (text) => inline(text, { plain: true });

  /**
   * Split a table row at its | separators. A | inside [[term|label]], a `code span` or a $formula$ does not
   * split the cell, and \| is a literal | anywhere in the row (also inside code, as in GitHub markdown).
   */
  function splitRow(line) {
    let s = line.trim();
    if (s[0] === '|') s = s.slice(1);
    if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
    const cells = [];
    let cur = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\' && s[i + 1] === '|') { cur += '|'; i += 2; continue; }
      if (c === '\\' && s[i + 1] === '$') { cur += '\\$'; i += 2; continue; }
      if (c === '`') {
        const m = codeSpanAt(s, i);
        const end = m ? m.end : i + s.slice(i).match(/^`+/)[0].length;
        cur += s.slice(i, end).replace(/\\\|/g, '|');
        i = end;
        continue;
      }
      if (c === '[' && s[i + 1] === '[') {
        const end = s.indexOf(']]', i + 2);
        if (end > 0) { cur += s.slice(i, end + 2); i = end + 2; continue; }
      }
      if (c === '$') {
        const end = s.indexOf('$', i + 1);
        if (end > i + 1) { cur += s.slice(i, end + 1).replace(/\\\|/g, '|'); i = end + 1; continue; }
      }
      if (c === '|') { cells.push(cur.trim()); cur = ''; i++; continue; }
      cur += c;
      i++;
    }
    cells.push(cur.trim());
    return cells;
  }

  function table(lines) {
    const split = splitRow;
    const head = split(lines[0]);
    const aligns = split(lines[1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'right' : ''));
    const body = lines.slice(2).map(split);
    const cell = (tag, c, k) => '<' + tag + (aligns[k] ? ' style="text-align:' + aligns[k] + '"' : '') + '>' + inline(c) + '</' + tag + '>';
    return (
      '<div class="table-wrap"><table class="md-table"><thead><tr>' +
      head.map((c, k) => cell('th', c, k)).join('') +
      '</tr></thead><tbody>' +
      body.map((r) => '<tr>' + r.map((c, k) => cell('td', c, k)).join('') + '</tr>').join('') +
      '</tbody></table></div>'
    );
  }

  /** Render a markdown string (subset) to HTML. */
  EL.md = function (src) {
    if (src == null) return '';
    const lines = String(src).replace(/\r/g, '').split('\n');
    let out = '';
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*$/.test(line)) { i++; continue; }
      // fenced code
      const fence = line.match(/^```\s*(\w*)/);
      if (fence) {
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        const body = EL.highlight ? EL.highlight(buf.join('\n'), fence[1]) : esc(buf.join('\n'));
        out += '<pre class="code" data-lang="' + esc(fence[1]) + '"><code>' + body + '</code></pre>';
        continue;
      }
      // display formula
      if (/^\s*\$\$/.test(line)) {
        let f = line.replace(/^\s*\$\$/, '');
        if (/\$\$\s*$/.test(f)) f = f.replace(/\$\$\s*$/, '');
        else {
          i++;
          while (i < lines.length && !/\$\$\s*$/.test(lines[i])) f += ' ' + lines[i++];
          if (i < lines.length) f += ' ' + lines[i].replace(/\$\$\s*$/, '');
        }
        i++;
        out += EL.fxBlock(f.trim());
        continue;
      }
      const hd = line.match(/^(#{2,4})\s+(.*)$/);
      if (hd) {
        const lvl = Math.min(4, hd[1].length + 1);
        out += '<h' + lvl + '>' + inline(hd[2]) + '</h' + lvl + '>';
        i++;
        continue;
      }
      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
        const buf = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) buf.push(lines[i++]);
        out += table(buf);
        continue;
      }
      if (/^\s*>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
        out += '<blockquote>' + EL.md(buf.join('\n')) + '</blockquote>';
        continue;
      }
      if (/^\s*([-*]|\d+[.)])\s+/.test(line)) {
        const ordered = /^\s*\d+[.)]\s+/.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])) {
          let item = lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, '');
          i++;
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i])) item += ' ' + lines[i++].trim();
          items.push(item);
        }
        const tag = ordered ? 'ol' : 'ul';
        out += '<' + tag + '>' + items.map((it) => '<li>' + inline(it) + '</li>').join('') + '</' + tag + '>';
        continue;
      }
      if (/^---+\s*$/.test(line)) { out += '<hr>'; i++; continue; }
      // paragraph
      const buf = [line];
      i++;
      while (
        i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{2,4})\s/.test(lines[i]) && !/^```/.test(lines[i]) &&
        !/^\s*([-*]|\d+[.)])\s+/.test(lines[i]) && !/^\s*\|/.test(lines[i]) && !/^\s*>/.test(lines[i]) && !/^\s*\$\$/.test(lines[i])
      ) buf.push(lines[i++]);
      out += '<p>' + inline(buf.join(' ')) + '</p>';
    }
    return out;
  };

  /** Remove scripts and event handlers from an SVG/HTML string written in Studio. */
  EL.sanitizeSvg = function (s) {
    return String(s || '')
      .replace(/<\s*(script|iframe|object|embed|foreignObject)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|iframe|object|embed)[^>]*>/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '');
  };
})();
