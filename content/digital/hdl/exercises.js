/* Digital → HDL & FPGA design — practice generators for hdl-intro, vhdl-basics and verilog-basics. */
(function () {
  'use strict';
  const H = EL.hdlKit;

  const fence = (lang, code) => '\n\n```' + lang + '\n' + code + '\n```\n\n';
  const LANG_NAME = { vhdl: 'VHDL', verilog: 'Verilog' };

  /* ------------------------------------------------------------------ logic helpers */
  const OPS = {
    and: { f: (x, y) => x & y, vhdl: (a, b) => a + ' and ' + b, v: (a, b) => a + ' & ' + b, name: 'AND' },
    or: { f: (x, y) => x | y, vhdl: (a, b) => a + ' or ' + b, v: (a, b) => a + ' | ' + b, name: 'OR' },
    xor: { f: (x, y) => x ^ y, vhdl: (a, b) => a + ' xor ' + b, v: (a, b) => a + ' ^ ' + b, name: 'XOR' },
    nand: { f: (x, y) => 1 - (x & y), vhdl: (a, b) => a + ' nand ' + b, v: (a, b) => '~(' + a + ' & ' + b + ')', name: 'NAND' },
    nor: { f: (x, y) => 1 - (x | y), vhdl: (a, b) => a + ' nor ' + b, v: (a, b) => '~(' + a + ' | ' + b + ')', name: 'NOR' },
  };
  const OPN = Object.keys(OPS);

  /* ================================================================== hdl-intro */
  EL.exercise({
    id: 'hdl-concurrent-statements',
    subcategory: 'hdl-fpga',
    lesson: 'hdl-intro',
    title: 'Evaluate concurrent statements',
    description: 'Three concurrent assignments in a jumbled order: find the output for given inputs. The order in the file does not matter.',
    difficulty: 1,
    generate(rng) {
      const lang = rng.pick(['vhdl', 'verilog']);
      const o1 = rng.pick(OPN), o2 = rng.pick(OPN);
      const last = rng.bool(0.4) ? 'not' : rng.pick(OPN);
      const [a, b, c] = [rng.int(0, 1), rng.int(0, 1), rng.int(0, 1)];
      const u = OPS[o1].f(a, b);
      const t = OPS[o2].f(u, c);
      const y = last === 'not' ? 1 - t : OPS[last].f(t, a);
      const V = lang === 'vhdl';
      const st = [
        V ? 'u <= ' + OPS[o1].vhdl('a', 'b') + ';' : 'assign u = ' + OPS[o1].v('a', 'b') + ';',
        V ? 't <= ' + OPS[o2].vhdl('u', 'c') + ';' : 'assign t = ' + OPS[o2].v('u', 'c') + ';',
        last === 'not' ? (V ? 'y <= not t;' : 'assign y = ~t;') : V ? 'y <= ' + OPS[last].vhdl('t', 'a') + ';' : 'assign y = ' + OPS[last].v('t', 'a') + ';',
      ];
      let order = [0, 1, 2];
      while (order.join() === '0,1,2') order = rng.shuffle([0, 1, 2]);
      const code = order.map((k) => st[k]).join('\n');
      const lastTxt = last === 'not' ? 'y = NOT t = NOT ' + t + ' = **' + y + '**' : 'y = t ' + OPS[last].name + ' a = ' + t + ' ' + OPS[last].name + ' ' + a + ' = **' + y + '**';
      return {
        type: 'numeric',
        q: 'These ' + LANG_NAME[lang] + ' concurrent statements are written in this order:' + fence(lang, code) + 'The inputs are a = ' + a + ', b = ' + b + ', c = ' + c + '. What is y (0 or 1)?',
        answer: y,
        tolerance: 0,
        hint: 'Order does not matter: start from the statement that uses only inputs.',
        solution: [
          'Each line is a gate; follow the wires from the inputs, whatever the order in the file.',
          'u = a ' + OPS[o1].name + ' b = ' + a + ' ' + OPS[o1].name + ' ' + b + ' = ' + u,
          't = u ' + OPS[o2].name + ' c = ' + u + ' ' + OPS[o2].name + ' ' + c + ' = ' + t,
          lastTxt,
        ],
      };
    },
  });

  EL.exercise({
    id: 'hdl-description-style',
    subcategory: 'hdl-fpga',
    lesson: 'hdl-intro',
    title: 'Structural, dataflow or behavioral?',
    description: 'Read a short piece of VHDL or Verilog and name its description style.',
    difficulty: 1,
    generate(rng) {
      const lang = rng.pick(['vhdl', 'verilog']);
      const V = lang === 'vhdl';
      const style = rng.int(0, 2); // 0 structural, 1 dataflow, 2 behavioral
      const fn = rng.pick(['and', 'or', 'xor', 'mux']);
      const nm = rng.pick([['a', 'b', 'y'], ['x1', 'x2', 'z'], ['req', 'ack', 'go'], ['p', 'q', 'f']]);
      const [i0, i1, o] = nm;
      const s = rng.pick(['s', 'sel']);
      const inst = rng.pick(['u1', 'g0', 'u_gate']);
      let code;
      if (fn === 'mux') {
        if (style === 0) code = V ? inst + ' : entity work.mux2\n  port map (s => ' + s + ', d1 => ' + i0 + ', d0 => ' + i1 + ', y => ' + o + ');' : 'mux2 ' + inst + ' (.s(' + s + '), .d1(' + i0 + '), .d0(' + i1 + '), .y(' + o + '));';
        else if (style === 1) code = V ? o + ' <= ' + i0 + ' when ' + s + " = '1' else " + i1 + ';' : 'assign ' + o + ' = ' + s + ' ? ' + i0 + ' : ' + i1 + ';';
        else code = V
          ? 'process (all)\nbegin\n  if ' + s + " = '1' then\n    " + o + ' <= ' + i0 + ';\n  else\n    ' + o + ' <= ' + i1 + ';\n  end if;\nend process;'
          : 'always @(*) begin\n  if (' + s + ')\n    ' + o + ' = ' + i0 + ';\n  else\n    ' + o + ' = ' + i1 + ';\nend';
      } else {
        const op = OPS[fn];
        if (style === 0) code = V ? inst + ' : entity work.' + fn + '2\n  port map (i0 => ' + i0 + ', i1 => ' + i1 + ', o => ' + o + ');' : rng.bool() ? fn + ' ' + inst + ' (' + o + ', ' + i0 + ', ' + i1 + ');' : fn + '2 ' + inst + ' (.i0(' + i0 + '), .i1(' + i1 + '), .o(' + o + '));';
        else if (style === 1) code = V ? o + ' <= ' + op.vhdl(i0, i1) + ';' : 'assign ' + o + ' = ' + op.v(i0, i1) + ';';
        else {
          const cond = {
            and: V ? i0 + " = '1' and " + i1 + " = '1'" : i0 + ' && ' + i1,
            or: V ? i0 + " = '1' or " + i1 + " = '1'" : i0 + ' || ' + i1,
            xor: V ? i0 + ' /= ' + i1 : i0 + ' != ' + i1,
          }[fn];
          code = V
            ? 'process (all)\nbegin\n  if ' + cond + " then\n    " + o + " <= '1';\n  else\n    " + o + " <= '0';\n  end if;\nend process;"
            : 'always @(*) begin\n  if (' + cond + ")\n    " + o + " = 1'b1;\n  else\n    " + o + " = 1'b0;\nend";
        }
      }
      const why = [
        'It places an **instance** of a ready-made component and wires its ports to signals: a netlist in words — **structural**.',
        'It gives the output as an **expression** of the inputs in one concurrent assignment — **dataflow**.',
        'It describes what happens with **if / else** inside a ' + (V ? 'process' : 'procedural `always` block') + ' — **behavioral**.',
      ][style];
      return {
        type: 'mcq',
        q: 'Which description style is this ' + LANG_NAME[lang] + ' code?' + fence(lang, code),
        choices: ['Structural', 'Dataflow', 'Behavioral'],
        answer: style,
        solution: [why, 'All three styles of the same function synthesize to the same hardware.'],
      };
    },
  });

  /* ================================================================== vhdl-basics */
  EL.exercise({
    id: 'std-logic-resolve',
    subcategory: 'hdl-fpga',
    lesson: 'vhdl-basics',
    title: 'Resolve std_logic drivers',
    description: 'Two or three drivers on one std_logic signal: use the IEEE 1164 resolution table to find the value the signal takes.',
    difficulty: 1,
    generate(rng) {
      const common = ['0', '1', 'Z', 'Z', 'Z', 'L', 'H', 'L', 'H'];
      const rare = ['U', 'X', 'W', '-'];
      const pick = () => (rng.bool(0.86) ? rng.pick(common) : rng.pick(rare));
      const n = rng.bool(0.6) ? 2 : 3;
      const d = [];
      for (let k = 0; k < n; k++) d.push(pick());
      const r12 = H.resolve(d[0], d[1]);
      const r = H.resolveAll(d);
      const why = (a, b, res) => {
        if (a === 'U' || b === 'U') return "'U' wins over everything";
        if (res === 'X') return a === '-' || b === '-' ? "'-' as a driver gives 'X'" : a === 'X' || b === 'X' ? "an 'X' makes the result 'X'" : 'two different forcing values fight';
        if (a === 'Z' && b === 'Z') return 'neither one drives, so the wire stays undriven';
        if (a === 'Z' || b === 'Z') return "'Z' does not drive, so the other value wins";
        if ('01'.includes(a) && !'01'.includes(b)) return 'a forcing value beats a weak one';
        if ('01'.includes(b) && !'01'.includes(a)) return 'a forcing value beats a weak one';
        if (res === 'W' && a !== b) return a === 'W' || b === 'W' ? "a weak unknown stays unknown against another weak value" : 'two different weak values give a weak unknown';
        return 'both drivers agree';
      };
      const sol = ["Look up the pair in the resolution table: '" + d[0] + "' with '" + d[1] + "' gives '" + r12 + "' (" + why(d[0], d[1], r12) + ').'];
      if (n === 3) sol.push("Then '" + r12 + "' with the third driver '" + d[2] + "' gives '" + r + "' (" + why(r12, d[2], r) + ').');
      sol.push("The signal reads **'" + r + "'**.");
      return {
        type: 'text',
        q: 'A std_logic signal has ' + n + ' drivers with the values ' + d.map((v) => "`'" + v + "'`").join(', ') + '. What value does it resolve to? (Type the single character, for example 1, Z or X.)',
        answer: H.stdAnswers(r),
        hint: "Order of strength: 'U' over 'X' and forcing values, forcing over weak ('L', 'H', 'W'), weak over 'Z'.",
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'numeric-std-conversion',
    subcategory: 'hdl-fpga',
    lesson: 'vhdl-basics',
    title: 'numeric_std conversions',
    description: 'Read a std_logic_vector as unsigned or signed, convert integers to bits, and predict the bits of a wrapping sum.',
    difficulty: 2,
    generate(rng) {
      const w = rng.pick([4, 6, 8, 8, 8]);
      const kind = rng.pick(['u', 's', 's', 'tosigned', 'add']);
      const M = 1 << w;
      const toS = (n) => (n >= M / 2 ? n - M : n);
      const bitsOf = (n) => H.bin(((n % M) + M) % M, w);
      if (kind === 'u' || kind === 's') {
        let n = rng.int(1, M - 1);
        if (kind === 's' && n < M / 2) n += M / 2; // make the signed case negative
        const v = bitsOf(n);
        const val = kind === 'u' ? n : toS(n);
        const places = v.split('').map((b, i) => (b === '1' ? (kind === 's' && i === 0 ? '−' : '') + Math.pow(2, w - 1 - i) : null)).filter(Boolean);
        return {
          type: 'numeric',
          q: 'A signal `v : std_logic_vector(' + (w - 1) + ' downto 0)` holds `"' + v + '"`. What is `to_integer(' + (kind === 'u' ? 'unsigned' : 'signed') + '(v))`?',
          answer: val,
          tolerance: 0,
          calc: kind === 'u' ? { base: 'bin', value: v, to: 'dec' } : [{ base: 'bin', value: v, to: 'dec', label: 'Unsigned value of the bits' }, { expr: 'Ans-' + M, label: 'The top bit is 1, so subtract $2^{' + w + '}$ = ' + M }],
          solution: kind === 'u'
            ? ['As unsigned every 1 bit adds its place value: ' + places.join(' + ') + ' = **' + val + '**.']
            : ['As signed (two’s complement) the top bit counts −' + M / 2 + ' instead of +' + M / 2 + ': ' + places.join(' + ').replace(/\+ −/g, '− ') + ' = **' + val + '**.', 'Check: the unsigned value ' + n + ' minus 2^' + w + ' = ' + n + ' − ' + M + ' = ' + val + '.'],
        };
      }
      if (kind === 'tosigned') {
        const n = -rng.int(1, M / 2);
        const v = bitsOf(n);
        return {
          type: 'text',
          q: 'Which bits does `std_logic_vector(to_signed(' + n + ', ' + w + '))` give? (Type the ' + w + ' bits, most significant first.)',
          answer: [v, '"' + v + '"'],
          calc: [{ expr: M + '-' + -n, label: '$2^{' + w + '}$ + n' }, { base: 'dec', value: String(M + n), to: 'bin' }],
          solution: ['A negative number is stored as 2^' + w + ' + n = ' + M + ' − ' + -n + ' = ' + (M + n) + ' in ' + w + ' bits.', (M + n) + ' in binary is **' + v + '**. (Or: write ' + -n + ' in binary, invert all bits, add 1.)'],
        };
      }
      // add: unsigned(v) + k wraps around
      const a = rng.int(M / 2, M - 1), k = rng.int(Math.max(1, M - a), M - 1 > M - a ? M - 1 : M - a);
      const sum = a + k;
      const v = bitsOf(a), r = bitsOf(sum);
      return {
        type: 'text',
        q: '`v : std_logic_vector(' + (w - 1) + ' downto 0)` holds `"' + v + '"`. Which bits does `std_logic_vector(unsigned(v) + ' + k + ')` give? (Type the ' + w + ' bits.)',
        answer: [r, '"' + r + '"'],
        calc: [
          { base: 'bin', value: v, to: 'dec', label: 'unsigned(v)' },
          { expr: 'Ans+' + k + '-' + M, label: 'Add ' + k + '; the carry ($2^{' + w + '}$ = ' + M + ') is lost' },
          { base: 'dec', value: String(sum - M), to: 'bin' },
        ],
        solution: ['unsigned(v) = ' + a + '. The sum ' + a + ' + ' + k + ' = ' + sum + ' needs more than ' + w + ' bits.', 'numeric_std keeps the result as wide as v, so it wraps around: ' + sum + ' − ' + M + ' = ' + (sum - M) + ' = **' + r + '**. The carry is lost.'],
      };
    },
  });

  EL.exercise({
    id: 'vhdl-select-output',
    subcategory: 'hdl-fpga',
    lesson: 'vhdl-basics',
    title: 'with…select and when…else',
    description: 'Find the output of a selected or conditional signal assignment for given inputs — including the priority of when…else.',
    difficulty: 2,
    generate(rng) {
      const vals = [];
      while (vals.length < 4) {
        const b = H.bin(rng.int(0, 15), 4);
        if (!vals.includes(b)) vals.push(b);
      }
      if (rng.bool(0.45)) {
        // with … select, one branch with two choices
        const sel = H.bin(rng.int(0, 3), 2);
        const codes = ['00', '01', '10', '11'];
        const pair = rng.shuffle(codes).slice(0, 2).sort();
        const rest = codes.filter((c) => !pair.includes(c));
        const one = rest[0];
        // branches: one alone, the pair together, others
        const lines = [
          'with sel select',
          '  y <= "' + vals[0] + '" when "' + one + '",',
          '       "' + vals[1] + '" when "' + pair[0] + '" | "' + pair[1] + '",',
          '       "' + vals[2] + '" when others;',
        ];
        const y = sel === one ? vals[0] : pair.includes(sel) ? vals[1] : vals[2];
        const which = sel === one ? 'the first branch' : pair.includes(sel) ? 'the second branch (`|` means “or”)' : 'the `others` branch';
        return {
          type: 'text',
          q: 'What is `y` when `sel = "' + sel + '"`?' + fence('vhdl', lines.join('\n')) + '(Type the 4 bits.)',
          answer: [y, '"' + y + '"'],
          solution: ['with…select compares sel with each choice list; exactly one branch matches.', '"' + sel + '" matches ' + which + ', so y = **' + y + '**.'],
        };
      }
      // when … else with overlapping conditions
      const en = rng.int(0, 1), s = rng.int(0, 3);
      const sel = H.bin(s, 2);
      const conds = [
        { txt: "en = '0'", ok: en === 0 },
        { txt: "sel(1) = '1'", ok: (s & 2) !== 0 },
        { txt: 'sel = "01"', ok: s === 1 },
      ];
      const order = rng.bool(0.5) ? [0, 1, 2] : [1, 0, 2];
      const lines = ['y <= "' + vals[0] + '" when ' + conds[order[0]].txt + ' else', '     "' + vals[1] + '" when ' + conds[order[1]].txt + ' else', '     "' + vals[2] + '" when ' + conds[order[2]].txt + ' else', '     "' + vals[3] + '";'];
      let k = order.findIndex((i) => conds[i].ok);
      if (k < 0) k = 3;
      const y = vals[k];
      const sol = ['when…else tests the conditions from the top; the first true one wins, even if a later one is true as well.'];
      for (let i = 0; i < 3; i++) {
        const c = conds[order[i]];
        sol.push('`' + c.txt + '` is ' + (c.ok ? 'true' : 'false') + (c.ok && i === k ? ' → y = **' + y + '**.' : '.'));
        if (i === k) break;
      }
      if (k === 3) sol.push('No condition is true, so the final value applies: y = **' + y + '**.');
      return {
        type: 'text',
        q: 'What is `y` when `en = \'' + en + '\'` and `sel = "' + sel + '"`?' + fence('vhdl', lines.join('\n')) + '(Type the 4 bits.)',
        answer: [y, '"' + y + '"'],
        solution: sol,
      };
    },
  });

  /* ================================================================== verilog-basics */
  EL.exercise({
    id: 'verilog-literal-width',
    subcategory: 'hdl-fpga',
    lesson: 'verilog-basics',
    title: 'Verilog literals, widths and concatenation',
    description: 'Values and widths of sized literals, concatenations and replications, and what truncation does.',
    difficulty: 1,
    generate(rng) {
      const kind = rng.pick(['value', 'value', 'width', 'bits', 'trunc']);
      if (kind === 'value') {
        const w = rng.pick([4, 6, 8, 8, 10, 12]);
        const n = rng.int(1, (1 << w) - 1);
        const base = rng.pick(w % 4 === 0 ? ['h', 'h', 'b'] : ['b', 'o']);
        const digits = base === 'h' ? n.toString(16).toUpperCase().padStart(w / 4, '0') : base === 'o' ? n.toString(8) : H.bin(n, w);
        const lit = w + "'" + base + digits;
        const baseName = { h: 'hexadecimal', b: 'binary', o: 'octal' }[base];
        return {
          type: 'numeric',
          q: 'What is the decimal value of the Verilog literal `' + lit + '`?',
          answer: n,
          tolerance: 0,
          calc: { base: { h: 'hex', b: 'bin', o: 'oct' }[base], value: digits, to: 'dec' },
          solution: ['`' + w + "'" + base + '` means ' + w + ' bits written in ' + baseName + '.', base === 'b' ? 'Add the place values of the 1 bits: **' + n + '**.' : 'Multiply each digit by its place value (' + (base === 'h' ? '16' : '8') + '^k) and add: **' + n + '** (binary ' + H.bin(n, w) + ').'],
        };
      }
      if (kind === 'width' || kind === 'bits') {
        // {A, {n{B}}, C?}
        const wa = rng.int(1, 4), wb = rng.int(1, 3), n = rng.int(2, 4);
        const A = rng.int(0, (1 << wa) - 1), B = rng.int(0, (1 << wb) - 1);
        const withX = kind === 'width' && rng.bool(0.5);
        const wx = rng.int(2, 8);
        const parts = [wa + "'b" + H.bin(A, wa), '{' + n + '{' + wb + "'b" + H.bin(B, wb) + '}}'];
        if (withX) parts.push('x');
        const expr = '{' + (rng.bool(0.5) || withX ? parts : parts.slice().reverse()).join(', ') + '}';
        const total = wa + n * wb + (withX ? wx : 0);
        if (kind === 'width') {
          return {
            type: 'numeric',
            q: (withX ? '`x` is declared `reg [' + (wx - 1) + ':0] x;`. ' : '') + 'How many bits wide is `' + expr + '`?',
            answer: total,
            tolerance: 0,
            calc: { expr: wa + '+' + n + '*' + wb + (withX ? '+' + wx : ''), label: 'Add the widths of the parts' },
            solution: [wa + "'b… is " + wa + ' bits; the replication {' + n + '{' + wb + "'b…}} is " + n + ' × ' + wb + ' = ' + n * wb + ' bits' + (withX ? '; x is ' + wx + ' bits' : '') + '.', 'A concatenation is as wide as its parts together: **' + total + '** bits.'],
          };
        }
        const pieces = expr.slice(1, -1).startsWith('{') ? [H.bin(B, wb).repeat(n), H.bin(A, wa)] : [H.bin(A, wa), H.bin(B, wb).repeat(n)];
        const bits = pieces.join('');
        return {
          type: 'text',
          q: 'Which bits does `' + expr + '` give? (Type all ' + total + ' bits, most significant first.)',
          answer: [bits],
          solution: ['The replication repeats ' + wb + "'b" + H.bin(B, wb) + ' ' + n + ' times: ' + H.bin(B, wb).repeat(n) + '.', 'Concatenation puts the first part on the left (the high bits): ' + pieces.join(' ') + ' = **' + bits + '**.'],
        };
      }
      // truncation
      const wl = rng.pick([4, 6, 8]), ws = rng.pick([8, 10, 12].filter((x) => x > wl));
      const n = rng.int(1 << wl, (1 << ws) - 1);
      const r = n % (1 << wl);
      const lit = ws + "'h" + n.toString(16).toUpperCase().padStart(Math.ceil(ws / 4), '0');
      return {
        type: 'numeric',
        q: 'A module contains `wire [' + (wl - 1) + ':0] y = ' + lit + ';`. What decimal value does y carry?',
        answer: r,
        tolerance: 0,
        calc: [
          { base: 'hex', value: lit.split("'h")[1], to: 'dec', label: 'Value of the literal' },
          { expr: 'Ans/2^' + wl, label: 'Whole multiples of $2^{' + wl + '}$ (the bits that are cut off)', round: 'down' },
          { expr: n + '-' + Math.floor(n / (1 << wl)) + '*2^' + wl, label: 'What is left: the low ' + wl + ' bits' },
        ],
        solution: [lit + ' = ' + n + ' = binary ' + H.bin(n, ws) + ' does not fit in ' + wl + ' bits.', 'Verilog silently keeps the low ' + wl + ' bits: ' + H.bin(r, wl) + ' = **' + r + '** (most tools only warn).'],
      };
    },
  });

  EL.exercise({
    id: 'blocking-nonblocking-result',
    subcategory: 'hdl-fpga',
    lesson: 'verilog-basics',
    title: 'Blocking or non-blocking: values after a clock edge',
    description: 'A clocked always block with = or <= assignments: work out a register’s value after one clock edge.',
    difficulty: 2,
    generate(rng) {
      const nb = rng.bool(0.5);
      const op = nb ? '<=' : '=';
      const names = ['a', 'b', 'c'];
      const init = { a: rng.int(1, 9), b: rng.int(1, 9), c: rng.int(1, 9) };
      // statement forms: x op y; x op y + z; x op y + k
      for (let tries = 0; tries < 40; tries++) {
        const n = rng.int(2, 3);
        const st = [];
        const targets = rng.shuffle(names).slice(0, n);
        targets.forEach((tg) => {
          const src = rng.pick(names.filter((x) => x !== tg));
          const form = rng.int(0, 2);
          if (form === 0) st.push({ tg, txt: tg + ' ' + op + ' ' + src + ';', f: (v) => v[src], x: (e) => e[src] });
          else if (form === 1) {
            const s2 = rng.pick(names);
            st.push({ tg, txt: tg + ' ' + op + ' ' + src + ' + ' + s2 + ';', f: (v) => v[src] + v[s2], x: (e) => e[src] + '+' + e[s2] });
          } else {
            const k = rng.int(1, 5);
            st.push({ tg, txt: tg + ' ' + op + ' ' + src + ' + ' + k + ';', f: (v) => v[src] + k, x: (e) => e[src] + '+' + k });
          }
        });
        // blocking result
        const vb = Object.assign({}, init);
        st.forEach((s) => (vb[s.tg] = s.f(vb)));
        // non-blocking result
        const vn = Object.assign({}, init);
        const upd = st.map((s) => [s.tg, s.f(init)]);
        upd.forEach(([tg, v]) => (vn[tg] = v));
        const res = nb ? vn : vb;
        const other = nb ? vb : vn;
        const ask = rng.pick(targets.filter((tg) => res[tg] !== other[tg]).concat(tries > 30 ? targets : []));
        if (!ask) continue;
        const code = 'always @(posedge clk) begin\n' + st.map((s) => '  ' + s.txt).join('\n') + '\nend';
        const sol = nb
          ? ['Non-blocking: every right-hand side is read with the values from **before** the edge (a = ' + init.a + ', b = ' + init.b + ', c = ' + init.c + ').']
          : ['Blocking: the statements act one after another, and each sees the results of the lines above it.'];
        if (nb) upd.forEach(([tg, v]) => sol.push(tg + ' gets ' + v + '.'));
        else {
          const v = Object.assign({}, init);
          st.forEach((s) => {
            v[s.tg] = s.f(v);
            sol.push('`' + s.txt + '` → ' + s.tg + ' = ' + v[s.tg] + '.');
          });
        }
        // calculator keys: the starting numbers that end up added together in the asked register
        const e0 = { a: String(init.a), b: String(init.b), c: String(init.c) };
        const ex = Object.assign({}, e0);
        if (nb) st.map((s) => [s.tg, s.x(e0)]).forEach(([tg, x]) => (ex[tg] = x));
        else st.forEach((s) => (ex[s.tg] = s.x(ex)));
        sol.push('So ' + ask + ' = **' + res[ask] + '** after the edge' + (res[ask] !== other[ask] ? ' (with ' + (nb ? 'blocking' : 'non-blocking') + ' assignments it would be ' + other[ask] + ').' : '.'));
        return {
          type: 'numeric',
          q: 'The 8-bit registers hold a = ' + init.a + ', b = ' + init.b + ', c = ' + init.c + ' just before a rising clock edge. Then this block runs:' + fence('verilog', code) + 'What is **' + ask + '** after the edge?',
          answer: res[ask],
          tolerance: 0,
          hint: nb ? 'With <= every line reads the old values.' : 'With = each line sees the new values written above it.',
          calc: ex[ask].includes('+') ? { expr: ex[ask], label: 'The starting values that reach ' + ask + ', added' } : undefined,
          solution: sol,
        };
      }
      // unreachable in practice: a fixed fallback
      return { type: 'numeric', q: 'Registers a = 5 and b = 9. `always @(posedge clk) begin a = b; b = a; end` runs once. What is b?', answer: 9, tolerance: 0, solution: ['a = b makes a = 9 at once; b = a copies it: **9**.'] };
    },
  });

  EL.exercise({
    id: 'latch-inference-check',
    subcategory: 'hdl-fpga',
    lesson: 'verilog-basics',
    title: 'Latch, flip-flop or plain logic?',
    description: 'Decide what synthesis builds for y from a short always block or process: combinational logic, a latch or a flip-flop.',
    difficulty: 2,
    generate(rng) {
      const lang = rng.bool(0.6) ? 'verilog' : 'vhdl';
      const V = lang === 'vhdl';
      const kind = rng.pick(['ifelse', 'ifonly', 'default', 'casefull', 'casepart', 'casedef', 'clocked']);
      const [d0, d1, d2, d3] = rng.pick([['a', 'b', 'c', 'd'], ['p', 'q', 'r', 's'], ['in0', 'in1', 'in2', 'in3']]);
      const en = rng.pick(['en', 'load', 'go']);
      let code, ans, why;
      const head = V ? 'process (all)\nbegin\n' : 'always @(*) begin\n';
      const tail = V ? 'end process;' : 'end';
      const asg = (x) => (V ? 'y <= ' + x + ';' : 'y = ' + x + ';');
      const zero = V ? "'0'" : "1'b0";
      const cond = V ? en + " = '1'" : '(' + en + ')';
      if (kind === 'ifelse') {
        code = head + '  if ' + cond + (V ? ' then' : '') + '\n    ' + asg(d0) + '\n  else\n    ' + asg(d1) + '\n' + (V ? '  end if;\n' : '') + tail;
        ans = 0;
        why = 'y gets a value on both paths of the if, so it never has to remember anything: a 2-to-1 multiplexer.';
      } else if (kind === 'ifonly') {
        code = head + '  if ' + cond + (V ? ' then' : '') + '\n    ' + asg(d0) + '\n' + (V ? '  end if;\n' : '') + tail;
        ans = 1;
        why = 'When ' + en + ' = 0 nothing assigns y, so it must keep its old value. In a combinational block that memory is a **latch**, transparent while ' + en + ' = 1.';
      } else if (kind === 'default') {
        code = head + '  ' + asg(zero) + '   ' + (V ? '-- default' : '// default') + '\n  if ' + cond + (V ? ' then' : '') + '\n    ' + asg(d0) + '\n' + (V ? '  end if;\n' : '') + tail;
        ans = 0;
        why = 'The default at the top gives y a value every time the block runs; the if only overrides it. No path leaves y unassigned: an AND gate.';
      } else if (kind === 'clocked') {
        code = V
          ? 'process (clk)\nbegin\n  if rising_edge(clk) then\n    if ' + en + " = '1' then\n      y <= " + d0 + ';\n    end if;\n  end if;\nend process;'
          : 'always @(posedge clk) begin\n  if (' + en + ')\n    y <= ' + d0 + ';\nend';
        ans = 2;
        why = 'y changes only at the rising clock edge, so it is a **flip-flop**. The missing else is fine here: the flip-flop holds its value, which synthesis builds as a load enable.';
      } else {
        const full = kind === 'casefull', def = kind === 'casedef';
        const sel = 'sel';
        const items = full && !V ? [['00', d0], ['01', d1], ['10', d2], ['11', d3]] : [['00', d0], ['01', d1], ['10', d2]];
        if (V) {
          code = head + '  case ' + sel + ' is\n' + items.map(([c, x]) => '    when "' + c + '" => y <= ' + x + ';').join('\n') + '\n' +
            (full ? '    when others => y <= ' + d3 + ';\n' : def ? "    when others => y <= '0';\n" : '    when others => null;\n') + '  end case;\n' + tail;
        } else {
          code = head + '  case (' + sel + ')\n' + items.map(([c, x]) => "    2'b" + c + ': y = ' + x + ';').join('\n') + '\n' + (def ? "    default: y = 1'b0;\n" : '') + '  endcase\n' + tail;
        }
        if (full) {
          ans = 0;
          why = 'Every value of the 2-bit sel assigns y' + (V ? ' (`others` covers 11)' : '') + ': a 4-to-1 multiplexer, no storage.';
        } else if (def) {
          ans = 0;
          why = 'sel = 11 is caught by the ' + (V ? '`others`' : '`default`') + ' branch, so every value assigns y: a multiplexer with one input tied to 0.';
        } else {
          ans = 1;
          why = 'For sel = 11 nothing assigns y, so y must keep its old value: synthesis adds a **latch** behind the multiplexer.';
        }
      }
      return {
        type: 'mcq',
        q: 'What does synthesis build for **y** from this ' + LANG_NAME[lang] + ' code?' + fence(lang, code),
        choices: ['Combinational logic only, no storage', 'A latch on y', 'A flip-flop on y'],
        answer: ans,
        solution: [why],
      };
    },
  });
})();
