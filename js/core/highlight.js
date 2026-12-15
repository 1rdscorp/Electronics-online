/* Electronics Online — syntax highlighting for code listings (EL.highlight).
 *
 *   EL.highlight(code, lang, { mark: [3, 4] })  ->  safe HTML for the inside of <pre><code>
 *
 * Languages: vhdl, verilog (also v, sv, systemverilog), asm, js (also javascript, json), c (also cpp,
 * arduino).
 * Anything else is escaped and returned unchanged. Every piece of text is escaped, so a listing
 * can never inject markup. `mark` (1-based line numbers) highlights whole lines.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const esc = EL.util.esc;

  const words = (s) => new Set(s.split(/\s+/).filter(Boolean));

  const VHDL_KW = words(`abs access after alias all and architecture array assert attribute begin block body
    buffer bus case component configuration constant context disconnect downto else elsif end entity exit
    file for force function generate generic group guarded if impure in inertial inout is label library
    linkage literal loop map mod nand new next nor not null of on open or others out package parameter port
    postponed procedure process pure range record register reject release rem report return rol ror select
    severity shared signal sla sll sra srl subtype then to transport type unaffected units until use
    variable wait when while with xnor xor`);
  const VHDL_TYPE = words(`std_logic std_logic_vector std_ulogic std_ulogic_vector unsigned signed integer
    natural positive boolean bit bit_vector time real character string line text severity_level`);
  const VHDL_FN = words(`rising_edge falling_edge to_unsigned to_signed to_integer resize shift_left
    shift_right rotate_left rotate_right to_stdlogicvector to_bitvector now std_match to_hstring to_string
    write writeline read readline finish stop`);
  const VHDL_UNIT = words('fs ps ns us ms sec min hr');

  const VLOG_KW = words(`module endmodule macromodule input output inout parameter localparam defparam assign
    always always_ff always_comb always_latch initial final begin end if else case casez casex endcase
    default for while repeat forever posedge negedge or and not nand nor xor xnor buf function endfunction
    task endtask generate endgenerate genvar wait fork join join_any join_none automatic disable deassign
    force release return break continue unique priority typedef enum struct packed import package
    endpackage interface endinterface modport`);
  const VLOG_TYPE = words(`wire reg logic integer real realtime time tri tri0 tri1 wand wor supply0 supply1
    signed unsigned bit byte shortint int longint event`);

  const ASM_REG = /^(r[0-9]|r1[0-5]|sp|pc|a|x|y|acc|fp|lr|ir|sr|psw)$/i;

  const JS_KW = words(`break case catch class const continue debugger default delete do else export extends
    finally for function if import in instanceof let new of return super switch this throw try typeof var
    void while with yield async await true false null undefined`);

  /* Each tokenizer returns [[cls|null, text], ...] covering the whole input. */

  function scan(src, rules, classify) {
    const out = [];
    let i = 0;
    let prev = null; // previous significant token {cls, text}
    while (i < src.length) {
      let hit = null;
      for (const [re, cls] of rules) {
        re.lastIndex = i;
        const m = re.exec(src);
        if (m && m.index === i && m[0].length) { hit = [cls, m[0]]; break; }
      }
      if (!hit) hit = [null, src[i]];
      let [cls, text] = hit;
      if (classify) cls = classify(cls, text, prev, src, i);
      out.push([cls, text]);
      if (!/^\s+$/.test(text)) prev = { cls, text };
      i += text.length;
    }
    return out;
  }

  const ID = /[A-Za-z_][A-Za-z0-9_]*/y;

  function vhdl(src) {
    return scan(src, [
      [/--[^\n]*/y, 'com'],
      [/\/\*[\s\S]*?(\*\/|$)/y, 'com'],
      [/[xXoObB]"[0-9A-Fa-f_]*"/y, 'str'],
      [/"(?:[^"\n]|"")*"/y, 'str'],
      [/'(?:.)'/y, 'chr'],
      [/\d+#[0-9A-Fa-f_]+#/y, 'num'],
      [/\d[\d_]*(\.\d[\d_]*)?([eE][-+]?\d+)?/y, 'num'],
      [ID, 'id'],
      [/'[A-Za-z_]+/y, 'attr'],
      [/<=|=>|:=|\/=|>=|\*\*|[-+*\/&=<>|(),;:.]/y, 'op'],
      [/\s+/y, null],
    ], (cls, text, prev) => {
      if (cls === 'chr') {
        // clk'event: an attribute, not a character literal
        if (prev && (prev.cls === 'id' || prev.cls === 'kw' || prev.cls === 'type' || prev.cls === 'fn' || prev.text === ')')) return 'attr';
        return 'str';
      }
      if (cls === 'id') {
        const w = text.toLowerCase();
        if (VHDL_KW.has(w)) return 'kw';
        if (VHDL_TYPE.has(w)) return 'type';
        if (VHDL_FN.has(w)) return 'fn';
        if (VHDL_UNIT.has(w) && prev && prev.cls === 'num') return 'num';
        return 'id';
      }
      return cls;
    });
  }

  function verilog(src) {
    return scan(src, [
      [/\/\/[^\n]*/y, 'com'],
      [/\/\*[\s\S]*?(\*\/|$)/y, 'com'],
      [/"(?:[^"\\\n]|\\.)*"/y, 'str'],
      [/`[A-Za-z_]+/y, 'dir'],
      [/\$[A-Za-z_][A-Za-z0-9_$]*/y, 'fn'],
      [/(\d[\d_]*)?'[sS]?[bBoOdDhH]\s*[0-9A-Fa-fxXzZ_?]+/y, 'num'],
      [/\d[\d_]*(\.\d[\d_]*)?([eE][-+]?\d+)?(fs|ps|ns|us|ms|s)?\b/y, 'num'],
      [/#/y, 'op'],
      [ID, 'id'],
      [/<=|>=|==|!=|===|!==|&&|\|\||<<<|>>>|<<|>>|~&|~\||~\^|\^~|[-+*\/%&|^~!?:=<>@(){}\[\],;.]/y, 'op'],
      [/\s+/y, null],
    ], (cls, text) => {
      if (cls === 'id') {
        if (VLOG_KW.has(text)) return 'kw';
        if (VLOG_TYPE.has(text)) return 'type';
        return 'id';
      }
      return cls;
    });
  }

  function asm(src) {
    // Line-oriented: [label:] [mnemonic] [operands] [; comment]
    const out = [];
    src.split('\n').forEach((line, n) => {
      if (n) out.push([null, '\n']);
      let i = 0;
      let seenMnemonic = false;
      const push = (cls, t) => { if (t) out.push([cls, t]); i += t.length; };
      const rest = () => line.slice(i);
      let m = /^\s*/.exec(rest()); push(null, m[0]);
      m = /^[A-Za-z_.][\w.]*:/.exec(rest());
      if (m) push('lbl', m[0]);
      while (i < line.length) {
        const r = rest();
        if ((m = /^\s+/.exec(r))) { push(null, m[0]); continue; }
        if ((m = /^[;]+.*/.exec(r)) || (m = /^\/\/.*/.exec(r))) { push('com', m[0]); continue; }
        if ((m = /^"(?:[^"\\]|\\.)*"?/.exec(r)) || (m = /^'(?:[^'\\]|\\.)'?/.exec(r))) { push('str', m[0]); continue; }
        if ((m = /^\.[A-Za-z_]\w*/.exec(r)) && !seenMnemonic) { push('dir', m[0]); seenMnemonic = true; continue; }
        if ((m = /^#?(0[xX][0-9A-Fa-f_]+|\$[0-9A-Fa-f_]+|%[01_]+|0[bB][01_]+|[0-9][0-9A-Fa-f_]*[hH]\b|-?\d[\d_]*)/.exec(r))) { push('num', m[0]); continue; }
        if ((m = /^#[A-Za-z_]\w*/.exec(r))) { push('num', m[0]); continue; }
        if ((m = /^[A-Za-z_.][\w.]*/.exec(r))) {
          const w = m[0];
          if (!seenMnemonic) { push('kw', w); seenMnemonic = true; }
          else push(ASM_REG.test(w) ? 'reg' : 'id', w);
          continue;
        }
        push('op', r[0]);
      }
    });
    return out;
  }

  function js(src) {
    return scan(src, [
      [/\/\/[^\n]*/y, 'com'],
      [/\/\*[\s\S]*?(\*\/|$)/y, 'com'],
      [/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y, 'str'],
      [/0[xX][0-9A-Fa-f]+|\d[\d_]*(\.\d+)?([eE][-+]?\d+)?/y, 'num'],
      [/[A-Za-z_$][\w$]*/y, 'id'],
      [/[-+*\/%&|^~!?:=<>(){}\[\],;.]/y, 'op'],
      [/\s+/y, null],
    ], (cls, text) => (cls === 'id' && JS_KW.has(text) ? 'kw' : cls));
  }

  const C_KW = words(`auto break case const continue default do else enum extern for goto if inline register
    return sizeof static struct switch typedef union volatile while true false NULL HIGH LOW INPUT OUTPUT
    INPUT_PULLUP`);
  const C_TYPE = words(`void char short int long float double signed unsigned bool byte word boolean size_t
    int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t String`);
  /** C as microcontroller programs use it (also Arduino sketches). */
  function c(src) {
    return scan(src, [
      [/\/\/[^\n]*/y, 'com'],
      [/\/\*[\s\S]*?(\*\/|$)/y, 'com'],
      [/#[ \t]*[A-Za-z_]+/y, 'dir'],
      [/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/y, 'str'],
      [/0[xX][0-9A-Fa-f]+[uUlL]*|0[bB][01]+|\d+(\.\d+)?([eE][-+]?\d+)?[uUlLfF]*/y, 'num'],
      [/[A-Za-z_]\w*/y, 'id'],
      [/[-+*\/%&|^~!?:=<>(){}\[\],;.]/y, 'op'],
      [/\s+/y, null],
    ], (cls, text) => (cls !== 'id' ? cls : C_KW.has(text) ? 'kw' : C_TYPE.has(text) ? 'type' : cls));
  }

  const LANGS = { vhdl, vhd: vhdl, verilog, v: verilog, sv: verilog, systemverilog: verilog, asm, assembly: asm, js, javascript: js, json: js,
    c, cpp: c, arduino: c, ino: c };

  EL.codeLangName = function (lang) {
    const k = String(lang || '').toLowerCase();
    return { vhdl: 'VHDL', vhd: 'VHDL', verilog: 'Verilog', v: 'Verilog', sv: 'SystemVerilog', systemverilog: 'SystemVerilog',
      asm: 'Assembly', assembly: 'Assembly', js: 'JavaScript', javascript: 'JavaScript', json: 'JSON', c: 'C', cpp: 'C++', arduino: 'Arduino (C++)', ino: 'Arduino (C++)', rtl: 'RTL', tcl: 'Tcl', sdc: 'SDC (Tcl)', xdc: 'XDC (Tcl)' }[k] || (k ? k.toUpperCase() : 'Code');
  };

  EL.highlight = function (code, lang, opts) {
    const o = opts || {};
    const src = String(code == null ? '' : code).replace(/\r/g, '').replace(/\t/g, '    ');
    const fn = LANGS[String(lang || '').toLowerCase()];
    let html = '';
    if (!fn) html = esc(src);
    else {
      let toks;
      try { toks = fn(src); } catch (e) { toks = [[null, src]]; }
      for (const [cls, text] of toks) {
        if (!cls || cls === 'id' || cls === 'op') { html += esc(text); continue; }
        // never let a span cross a line break, so lines can be wrapped below
        html += text.split('\n').map((p) => (p ? '<span class="tok-' + cls + '">' + esc(p) + '</span>' : '')).join('\n');
      }
    }
    const mark = new Set((o.mark || []).map(Number));
    if (!mark.size) return html;
    return '<span class="code-lines">' + html.split('\n').map((l, n) =>
      '<span class="ln' + (mark.has(n + 1) ? ' mark' : '') + '">' + (l || ' ') + '</span>').join('') + '</span>';
  };
})();
