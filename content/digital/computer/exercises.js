/* Practice generators for Digital → Computer design (register-transfers, datapath-alu, control-unit). */
(function () {
  'use strict';
  const EL = window.EL;
  const X = EL.rtlKit;
  const SQ = X.sq;
  const bin = X.bin;
  const nib = (n) => X.bin8(n);
  const code = (s) => '`' + s + '`';

  /* ================================================================ register transfers */
  /* One microoperation: dest ← expression of registers. Values stay within 0..255 (no wrap-around). */
  const OPS = [
    { k: 'copy', n: 1, tex: (a) => a, f: (x) => x },
    { k: 'add', n: 2, tex: (a, b) => a + ' + ' + b, f: (x, y) => x + y },
    { k: 'sub', n: 2, tex: (a, b) => a + ' - ' + b, f: (x, y) => x - y },
    { k: 'inc', n: 1, tex: (a) => a + ' + 1', f: (x) => x + 1 },
    { k: 'sl', n: 1, tex: (a) => R('\\text{sl}\\ ') + a, f: (x) => 2 * x },
    { k: 'sr', n: 1, tex: (a) => R('\\text{sr}\\ ') + a, f: (x) => Math.floor(x / 2) },
  ];
  function R(s) {
    return s;
  }
  const RN = ['R1', 'R2', 'R3'];

  EL.exercise({
    id: 'rtl-sequence-result',
    subcategory: 'computer',
    lesson: 'register-transfers',
    title: 'Follow a sequence of register transfers',
    description: 'Three registers, three clock edges, simultaneous and conditional transfers: find the value a register holds at the end.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 500; tries++) {
        const init = [rng.int(2, 30), rng.int(2, 30), rng.int(2, 30)];
        let regs = init.slice();
        const edges = [];
        let ok = true, trap = false;
        for (let e = 0; e < 3; e++) {
          const nT = e === 1 || rng.bool(0.4) ? 2 : 1;
          const dests = rng.shuffle([0, 1, 2]).slice(0, nT);
          const ts = dests.map((d) => {
            const op = rng.pick(OPS);
            const src = [rng.int(0, 2), rng.int(0, 2)];
            if (op.k === 'inc') src[0] = d;
            if (op.k === 'copy' && src[0] === d) src[0] = (d + 1) % 3;
            if (op.k === 'sub' && src[0] === src[1]) src[1] = (src[0] + 1) % 3;
            return { d, op, src };
          });
          if (nT === 2 && ts.some((t, i) => t.src.slice(0, t.op.n).includes(ts[1 - i].d))) trap = true;
          const guard = e > 0 && rng.bool(0.45) ? { name: rng.pick(['K_1', 'K_2']), v: rng.int(0, 1) } : null;
          const next = regs.slice();
          if (!guard || guard.v) ts.forEach((t) => (next[t.d] = t.op.f(regs[t.src[0]], regs[t.src[1]])));
          if (next.some((v) => v < 0 || v > 255)) {
            ok = false;
            break;
          }
          edges.push({ ts, guard, before: regs, after: next });
          regs = next;
        }
        if (!ok || !trap) continue;
        const changed = [0, 1, 2].filter((i) => regs[i] !== init[i]);
        if (!changed.length) continue;
        const ask = rng.pick(changed);
        const rtl = (ed) => (ed.guard ? ed.guard.name + R('\\!:\\ ') : '') + ed.ts.map((t) => RN[t.d] + R(' \\leftarrow ') + t.op.tex(RN[t.src[0]], RN[t.src[1]])).join(R(',\\ '));
        const table =
          '| Edge | Transfers | Control |\n|---|---|---|\n' +
          edges.map((ed, i) => '| ' + (i + 1) + ' | $' + rtl(ed) + '$ | ' + (ed.guard ? '$' + ed.guard.name + ' = ' + ed.guard.v + '$' : '—') + ' |').join('\n');
        const steps = edges.map((ed, i) => {
          const did = !ed.guard || ed.guard.v;
          const vals = RN.map((r, k) => r + ' = ' + ed.after[k]).join(', ');
          if (!did) return 'Edge ' + (i + 1) + ': $' + ed.guard.name + ' = 0$, so nothing is loaded: ' + vals + '.';
          const how = ed.ts.map((t) => RN[t.d] + ' gets ' + (t.op.k === 'copy' ? ed.after[t.d] : '$' + t.op.tex(String(ed.before[t.src[0]]), String(ed.before[t.src[1]])) + ' = ' + ed.after[t.d] + '$')).join('; ');
          return 'Edge ' + (i + 1) + ' (values from before the edge): ' + how + '. Now ' + vals + '.';
        });
        // Calculator keys: only the arithmetic the asked register depends on, in clock order.
        const origin = [null, null, null]; // for each register: the arithmetic step its present value came from
        const arith = [];
        edges.forEach((ed, i) => {
          if (ed.guard && !ed.guard.v) return;
          const now = origin.slice();
          ed.ts.forEach((t) => {
            if (t.op.k === 'copy') {
              now[t.d] = origin[t.src[0]];
              return;
            }
            const x = ed.before[t.src[0]], y = ed.before[t.src[1]];
            const step = { expr: { add: x + '+' + y, sub: x + '-' + y, inc: x + '+1', sl: '2*' + x, sr: x + '/2' }[t.op.k], label: 'Edge ' + (i + 1) + ': the new ' + RN[t.d] };
            if (t.op.k === 'sr') step.round = 'down';
            arith.push({ step, needs: t.src.slice(0, t.op.n).map((r) => origin[r]) });
            now[t.d] = arith.length - 1;
          });
          now.forEach((o, r) => (origin[r] = o));
        });
        const need = new Set();
        (function mark(o) {
          if (o == null || need.has(o)) return;
          need.add(o);
          arith[o].needs.forEach(mark);
        })(origin[ask]);
        const calc = arith.filter((a, i) => need.has(i)).map((a) => a.step);
        if (!calc.length) calc.push({ expr: String(regs[ask]), label: RN[ask] + ' holds a copy of a starting value: nothing to work out' });
        return {
          type: 'numeric',
          calc,
          q:
            'Three 8-bit registers start with R1 = ' + init[0] + ', R2 = ' + init[1] + ', R3 = ' + init[2] + '. At the next three clock edges these transfers are carried out (transfers in one row happen together, at the same edge):\n\n' +
            table + '\n\nWhat is in **' + RN[ask] + '** after the third edge? (Give a decimal number.)',
          answer: regs[ask],
          tolerance: 0,
          hint: 'All the transfers of one edge use the values from **before** that edge. A transfer with a control condition happens only if the condition is 1.',
          solution: steps.concat(['So ' + RN[ask] + ' = **' + regs[ask] + '**.']),
        };
      }
      return { type: 'numeric', q: 'R1 = 5. After $R1 \\leftarrow R1 + 1$, what is R1?', answer: 6, tolerance: 0, solution: ['5 + 1 = 6.'] };
    },
  });

  EL.exercise({
    id: 'rtl-control-signals',
    subcategory: 'computer',
    lesson: 'register-transfers',
    title: 'Control signals for a bus transfer',
    description: 'Four registers share one bus. Work out the select or output-enable bits and the load enables for a transfer.',
    difficulty: 1,
    generate(rng) {
      const src = rng.int(0, 3);
      const others = [0, 1, 2, 3].filter((i) => i !== src);
      const dst = rng.shuffle(others).slice(0, rng.pick([1, 1, 2, 2, 3])).sort();
      let ld = 0;
      dst.forEach((d) => (ld |= 1 << d));
      const rtl = dst.map((d) => 'R' + d + R(' \\leftarrow ') + 'R' + src).join(R(',\\ '));
      const ldBits = bin(ld, 4);
      if (rng.bool()) {
        const ans = bin(src, 2) + ldBits;
        return {
          type: 'text',
          q:
            'Registers R0–R3 share a **multiplexer bus**: the select inputs $S_1S_0$ put register $R_{S}$ on the bus, and every register whose load enable is 1 loads the bus at the clock edge.\n\n' +
            'Which six control bits $S_1\\,S_0\\,LD_3\\,LD_2\\,LD_1\\,LD_0$ carry out $' + rtl + '$ in one clock?',
          answer: X.bitAnswers(ans),
          hint: 'The source decides the select bits; every destination gets its own load enable.',
          solution: [
            'The source is R' + src + ', so $S_1S_0 = ' + bin(src, 2) + '$.',
            'The destination' + (dst.length > 1 ? 's are ' : ' is ') + dst.map((d) => 'R' + d).join(' and ') + ', so $LD_3LD_2LD_1LD_0 = ' + ldBits + '$' + (dst.length > 1 ? ' — one source can feed several registers at the same edge.' : '.'),
            'Answer: ' + code(bin(src, 2) + ' ' + ldBits) + '.',
          ],
        };
      }
      const oe = 1 << src;
      const ans = bin(oe, 4) + ldBits;
      return {
        type: 'text',
        q:
          'Registers R0–R3 share a **tri-state bus**: register $R_i$ drives the bus when its output enable $OE_i = 1$, and every register whose load enable is 1 loads the bus at the clock edge.\n\n' +
          'Which eight control bits $OE_3\\,OE_2\\,OE_1\\,OE_0\\,LD_3\\,LD_2\\,LD_1\\,LD_0$ carry out $' + rtl + '$ in one clock?',
        answer: X.bitAnswers(ans),
        hint: 'Exactly one output enable may be 1, or two drivers fight over the bus.',
        solution: [
          'Only the source R' + src + ' may drive the bus: $OE_3OE_2OE_1OE_0 = ' + bin(oe, 4) + '$.',
          'The load enables pick the destination' + (dst.length > 1 ? 's' : '') + ': $LD_3LD_2LD_1LD_0 = ' + ldBits + '$.',
          'Answer: ' + code(bin(oe, 4) + ' ' + ldBits) + '.',
        ],
      };
    },
  });

  /* ================================================================ ALU and shifter */
  const fnTable =
    '| FN | Result | FN | Result |\n|---|---|---|---|\n' +
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => '| ' + code(X.fnBits(i)) + ' | $' + X.FN[i].tex + '$ | ' + code(X.fnBits(i + 8)) + ' | $' + X.FN[i + 8].tex + '$ |').join('\n');

  EL.exercise({
    id: 'alu-result-flags',
    subcategory: 'computer',
    lesson: 'datapath-alu',
    title: 'ALU result and flags',
    description: 'Our 8-bit ALU gets two operands and a function code. Work out the result F or the flags Z N C V.',
    difficulty: 2,
    generate(rng) {
      const fn = rng.pick([4, 4, 7, 7, 7, 5, 6, 1, 2, 9, 10, 11, 14]);
      let a = rng.int(0, 255), b = rng.int(0, 255);
      const t = rng.int(0, 5);
      if (fn === 7 && t === 0) b = a; // zero result
      if (fn === 4 && t === 1) {
        a = rng.int(64, 127);
        b = rng.int(128 - a, 127); // positive overflow
      }
      if (fn === 7 && t === 2) {
        a = rng.int(0, 100);
        b = rng.int(a + 1, 200); // borrow
      }
      if (fn === 2 && t < 2) a = rng.int(0, 1) ? 0 : 128;
      const r = X.alu(fn, a, b);
      const op = r.op;
      const askFlags = rng.bool(0.55);
      const intro =
        'Our ALU has the function codes below. Inputs: A = ' + code(nib(a)) + ' and B = ' + code(nib(b)) + ', function FN = ' + code(X.fnBits(fn)) + ' ($' + op.tex + '$).\n\n' + fnTable + '\n\n';
      const sol = [];
      if (op.group === 'arith') {
        sol.push('Arithmetic: the B-input logic gives Y = ' + code(nib(r.y)) + ' (' + (op.E ? (op.I ? 'B inverted' : 'B itself') : op.I ? 'all ones: E = 0 replaces B with 0 and I = 1 inverts it' : 'all zeros: E = 0 switches B off') + ') and $C_{in} = ' + r.cin + '$.');
        sol.push('$F = A + Y + C_{in}$: ' + code(nib(a)) + ' + ' + code(nib(r.y)) + ' + ' + r.cin + ' = ' + code(nib(r.f)) + ' with carry out $c_8 = ' + r.c + '$ and carry into bit 7 $c_7 = ' + r.carries[7] + '$.');
        sol.push('Z = ' + r.z + ' (' + (r.z ? 'result is zero' : 'result not zero') + '), N = bit 7 = ' + r.n + ', C = $c_8$ = ' + r.c + ', V = $c_8 \\oplus c_7$ = ' + r.v + '.');
      } else {
        sol.push('Logic, bit by bit: $F = ' + op.tex + '$ = ' + code(nib(r.f)) + '.');
        sol.push('Z = ' + r.z + ', N = bit 7 = ' + r.n + '; a logic operation clears C and V: C = 0, V = 0.');
      }
      if (askFlags) {
        sol.push('Flags Z N C V = ' + code(X.flagStr(r)) + '.');
        return {
          type: 'text',
          q: intro + 'Give the four flags as **Z N C V** (four bits, e.g. 0110).',
          answer: X.bitAnswers(X.flagStr(r)),
          hint: 'Z: result all zeros. N: bit 7 of the result. C: carry out of bit 7. V: carry into bit 7 differs from carry out. Logic operations give C = V = 0.',
          solution: sol,
        };
      }
      sol.push('F = ' + code(nib(r.f)) + '.');
      return {
        type: 'text',
        q: intro + 'Give the 8-bit result **F**.',
        answer: X.bitAnswers(bin(r.f, 8)),
        hint: op.group === 'arith' ? 'Form Y from B first (pass, invert or 0), then add A + Y + Cin and keep 8 bits.' : 'Work bit by bit.',
        solution: sol,
      };
    },
  });

  const MODES = { lsl: 'shift left logical', lsr: 'shift right logical', asr: 'shift right arithmetic', rol: 'rotate left', ror: 'rotate right' };
  EL.exercise({
    id: 'rtl-shift-result',
    subcategory: 'computer',
    lesson: 'datapath-alu',
    title: 'Shifts and rotates',
    description: 'Shift or rotate an 8-bit word, or find the signed value after an arithmetic shift right.',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.3)) {
        let v;
        do v = rng.int(-120, -3);
        while (v % 2 === 0 && rng.bool(0.7));
        const n = rng.int(1, 2);
        const out = X.s8(X.shiftRef(X.u8(v), n, 'asr'));
        return {
          type: 'numeric',
          q: 'An 8-bit register holds $' + v + '$ in two’s complement (' + code(nib(X.u8(v))) + '). It is shifted **arithmetically right** by ' + n + ' place' + (n > 1 ? 's' : '') + '. What signed value does it hold now?',
          answer: out,
          tolerance: 0,
          calc: { expr: v + '/2^' + n, label: 'Divide by $2^' + n + '$ and round down (toward minus infinity)', round: 'down' },
          hint: 'Arithmetic right shift copies the sign bit. Each place divides by 2 and rounds **down** (toward minus infinity).',
          solution: [
            'Shift right ' + n + ' place' + (n > 1 ? 's' : '') + ', copying the sign bit 1 into the top: ' + code(nib(X.u8(v))) + ' → ' + code(nib(X.u8(out))) + '.',
            v % (1 << n) === 0 ? 'That is $' + v + ' / ' + (1 << n) + ' = ' + out + '$ exactly.' : 'That is $' + v + ' / ' + (1 << n) + ' = ' + v / (1 << n) + '$, rounded down to $' + out + '$.',
          ],
        };
      }
      const mode = rng.pick(['lsl', 'lsr', 'asr', 'asr', 'rol', 'ror']);
      let x = rng.int(1, 254);
      if (mode === 'asr' && rng.bool(0.7)) x |= 128;
      const n = rng.int(1, 3);
      const out = X.shiftRef(x, n, mode);
      const fill = { lsl: 'zeros enter at the right', lsr: 'zeros enter at the left', asr: 'copies of the sign bit (' + ((x >> 7) & 1) + ') enter at the left', rol: 'the bits that leave on the left come back in on the right', ror: 'the bits that leave on the right come back in on the left' }[mode];
      return {
        type: 'text',
        q: 'Apply **' + MODES[mode] + '** by ' + n + ' place' + (n > 1 ? 's' : '') + ' to the 8-bit word ' + code(nib(x)) + '. Give the 8-bit result.',
        answer: X.bitAnswers(bin(out, 8)),
        hint: 'Move every bit ' + n + ' place' + (n > 1 ? 's' : '') + (mode === 'lsl' || mode === 'rol' ? ' to the left' : ' to the right') + '; ' + fill + '.',
        solution: ['Every bit moves ' + n + ' place' + (n > 1 ? 's' : '') + (mode === 'lsl' || mode === 'rol' ? ' left' : ' right') + ' and ' + fill + ': ' + code(nib(x)) + ' → ' + code(nib(out)) + '.'],
      };
    },
  });

  /* ---------------------------------------------------------------- control words */
  /** Every 16-bit word with the same effect as f on the registers and memory (k fixed when given, else random). */
  function equivalents(f, kGiven, rng) {
    const states = [];
    for (let i = 0; i < 8; i++) {
      states.push({
        regs: [0, 1, 2, 3].map(() => rng.int(0, 255)),
        mem: Array.from({ length: 16 }, () => rng.int(0, 255)),
        k: kGiven != null ? kGiven : rng.int(0, 255),
      });
    }
    // Two fixed states with awkward values (every register at 128 or above, then small odd and even ones), so that a
    // word that only looks the same on lucky values — sr for asr when every sample is below 128 — is never accepted.
    [[200, 129, 254, 131], [77, 3, 150, 8]].forEach((regs, i) => {
      states.push({ regs, mem: Array.from({ length: 16 }, (_, a) => (a * 37 + 11 + 90 * i) % 256), k: kGiven != null ? kGiven : 173 - 80 * i });
    });
    const key = (st, w) => {
      const r = X.cwExec(st, Object.assign({}, w, { k: st.k }));
      return r.regs.join(',') + '|' + r.mem.join(',');
    };
    const want = states.map((st) => key(st, f));
    const out = [];
    for (let sa = 0; sa < 4; sa++) for (let sb = 0; sb < 4; sb++) for (let bk = 0; bk < 2; bk++) for (let sh = 0; sh < 4; sh++)
      for (let fn = 0; fn < 16; fn++) for (let mr = 0; mr < 2; mr++) for (let dst = 0; dst < 4; dst++) {
        const w = { sa, sb, bk, sh, fn, mr, mw: f.mw, dst, we: f.we };
        if (states.every((st, i) => key(st, w) === want[i])) out.push(X.cwBits(w).replace(/ /g, ''));
      }
    return out;
  }

  EL.exercise({
    id: 'control-word-encode',
    subcategory: 'computer',
    lesson: 'datapath-alu',
    title: 'Write the control word',
    description: 'Encode a register transfer as the 16-bit control word of our datapath: SA SB BK SH FN MR MW DST WE.',
    difficulty: 3,
    generate(rng) {
      const kind = rng.pick(['op', 'op', 'shift', 'konst', 'loadk', 'incdec', 'sr', 'load', 'store']);
      const r3 = () => rng.int(0, 3);
      const f = Object.assign(X.cwZero(), { we: 1, dst: r3() });
      let kGiven = null, rtl;
      if (kind === 'op') {
        Object.assign(f, { sa: r3(), sb: r3(), fn: rng.pick([4, 7, 9, 10, 11]) });
        if (f.sa === f.sb) f.sb = (f.sa + 1) % 4;
      } else if (kind === 'shift') {
        Object.assign(f, { sa: r3(), sb: r3(), fn: rng.pick([4, 7]), sh: 1 });
      } else if (kind === 'konst') {
        kGiven = rng.int(2, 99);
        Object.assign(f, { sa: r3(), bk: 1, fn: rng.pick([4, 7, 9]), k: kGiven });
      } else if (kind === 'loadk') {
        kGiven = rng.int(2, 250);
        Object.assign(f, { bk: 1, fn: 8, k: kGiven });
      } else if (kind === 'incdec') {
        Object.assign(f, { sa: r3(), fn: rng.pick([1, 2]) });
      } else if (kind === 'sr') {
        Object.assign(f, { sb: r3(), fn: 8, sh: rng.pick([2, 3]) });
      } else if (kind === 'load') {
        Object.assign(f, { sa: r3(), mr: 1 });
      } else {
        Object.assign(f, { sa: r3(), sb: r3(), we: 0, mw: 1, dst: 0 });
        if (f.sa === f.sb) f.sb = (f.sa + 1) % 4;
      }
      rtl = X.cwRTL(f);
      const canon = X.cwBits(f);
      const all = equivalents(f, kGiven, rng);
      const flat = canon.replace(/ /g, '');
      const answers = [flat].concat(all.filter((w) => w !== flat));
      const fields = X.CW.map((fd) => fd.name + ' = ' + X.bin(f[fd.key], fd.bits)).join(', ');
      const why = [];
      if (f.we) why.push('The result goes to R' + f.dst + ': WE = 1, DST = ' + bin(f.dst, 2) + (f.mr ? ', and MR = 1 picks the memory data.' : ', MR = 0 picks the ALU result.'));
      else why.push('No register is written: WE = 0 (DST does not matter; write 00).');
      if (f.mw) why.push('MW = 1 writes the B operand into M[R' + f.sa + ']: SA = ' + bin(f.sa, 2) + ' puts the address on bus A, SB = ' + bin(f.sb, 2) + ' selects the data.');
      else if (f.mr) why.push('The address comes from bus A: SA = ' + bin(f.sa, 2) + '.');
      else {
        const use = f.fn === 8 ? 'B' : f.fn < 4 ? 'A' : 'AB';
        if (use !== 'B') why.push('Operand A is R' + f.sa + ': SA = ' + bin(f.sa, 2) + '.');
        if (use !== 'A') why.push(f.bk ? 'Operand B is the constant K = ' + f.k + ': BK = 1.' : 'Operand B is R' + f.sb + ': SB = ' + bin(f.sb, 2) + ', BK = 0.');
        why.push('Shifter: SH = ' + bin(f.sh, 2) + ' (' + (f.sh ? X.SH[f.sh].mn : 'no shift') + '); ALU: FN = ' + X.fnBits(f.fn) + ' ($' + X.FN[f.fn].tex + '$).');
      }
      why.push('Control word: ' + code(canon) + (answers.length > 1 ? ' — fields that do not matter may hold any value, and every equivalent word is accepted.' : '.'));
      return {
        type: 'text',
        q:
          'Our datapath is controlled by the 16-bit word\n\n' + code('SA(2) SB(2) BK SH(2) FN(4) MR MW DST(2) WE') + '\n\n' +
          '(SH: 00 none, 01 sl, 10 sr, 11 asr. FN: 0001 $A+1$, 0010 $A-1$, 0100 $A+B$, 0111 $A-B$, 1000 $B$, 1001 AND, 1010 OR, 1011 XOR. MR = 1 writes the memory data M[bus A] back instead of F. MW = 1 stores the B operand in M[bus A].)\n\n' +
          'Write the control word for **' + rtl + '**' + (kGiven != null ? ' (the constant field holds K = ' + kGiven + ')' : '') + '. Give 16 bits; write 0 in fields that do not matter.',
        answer: answers,
        hint: 'Work field by field: which registers are read (SA, SB), is B a register or K, which shift and which ALU function, where does the result go?',
        solution: why.concat(['In full: ' + fields + '.']),
      };
    },
  });

  /* ================================================================ control units */
  EL.exercise({
    id: 'sqrt-processor-cycles',
    subcategory: 'computer',
    lesson: 'control-unit',
    title: 'Run the square-root processor',
    description: 'The dedicated processor finds ⌊√N⌋ by subtracting 1, 3, 5, … Find its clock cycles or the final register contents.',
    difficulty: 2,
    generate(rng) {
      const nin = rng.bool(0.25) ? Math.pow(rng.int(2, 15), 2) - rng.int(0, 1) : rng.int(5, 255);
      const variant = rng.pick([4, 2]);
      const res = SQ.run(nin, variant);
      const r = res.R;
      const what = rng.pick(['cycles', 'cycles', 'N', 'D']);
      const proc =
        'The square-root processor has registers N, D and R. INIT: $N \\leftarrow N_{in},\\ D \\leftarrow 1,\\ R \\leftarrow 0$. STEP: $N \\leftarrow N - D,\\ D \\leftarrow D + 2,\\ R \\leftarrow R + 1$, repeated while $N \\ge D$. ' +
        (variant === 4
          ? 'It has the **four-state** controller WAIT → INIT → TEST ⇄ STEP (TEST goes back to WAIT when $N < D$).'
          : 'It has the **two-state** controller WAIT/LOOP, where STEP is a conditional output of LOOP.');
      const rootStep = { expr: 'sqrt(' + nin + ')', label: 'R = ⌊√N⌋', round: 'down' };
      const sol = ['$\\lfloor\\sqrt{' + nin + '}\\rfloor = ' + r + '$ (' + r + '² = ' + r * r + (r < 15 ? ', ' + (r + 1) + '² = ' + (r + 1) * (r + 1) : '') + '), so ' + r + ' odd numbers are subtracted: R = ' + r + '.'];
      if (what === 'cycles') {
        sol.push(variant === 4 ? 'Four states: 2 cycles to start (WAIT, INIT), 2 per step (TEST, STEP), 1 final TEST: $2R + 3 = ' + res.cycles + '$.' : 'Two states: 1 cycle to start, 1 per step, 1 final test: $R + 2 = ' + res.cycles + '$.');
        return {
          type: 'numeric',
          q: proc + '\n\nFor $N_{in} = ' + nin + '$, how many clock cycles pass from the edge that samples Start = 1 until the controller is back in WAIT?',
          answer: res.cycles,
          tolerance: 0,
          calc: [rootStep, { expr: variant === 4 ? '2*' + r + '+3' : r + '+2', label: variant === 4 ? 'Cycles: $2R + 3$' : 'Cycles: $R + 2$' }],
          hint: 'Find R = ⌊√N⌋ first, then count the cycles per step.',
          solution: sol,
        };
      }
      if (what === 'N') {
        sol.push('The odd numbers subtracted add up to $' + r + '^2 = ' + r * r + '$, so N ends at $' + nin + ' - ' + r * r + ' = ' + res.N + '$ — the remainder of the square root.');
        return {
          type: 'numeric',
          q: proc + '\n\nFor $N_{in} = ' + nin + '$, what is left in register **N** when the processor has finished?',
          answer: res.N,
          tolerance: 0,
          calc: [rootStep, { expr: nin + '-' + r + '^2', label: 'N ends at $N_{in} - R^2$' }],
          hint: 'The first k odd numbers add up to k².',
          solution: sol,
        };
      }
      sol.push('D always holds the next odd number, $2R + 1 = ' + res.D + '$ — the first one that no longer fitted into N.');
      return {
        type: 'numeric',
        q: proc + '\n\nFor $N_{in} = ' + nin + '$, what is in register **D** when the processor has finished?',
        answer: res.D,
        tolerance: 0,
        calc: [rootStep, { expr: '2*' + r + '+1', label: 'D ends at $2R + 1$' }],
        hint: 'D starts at 1 and grows by 2 with every step.',
        solution: sol,
      };
    },
  });

  const clog2 = (n) => Math.ceil(Math.log2(n));
  /** A whole number for the text: US thousands commas from five digits (15,872); four digits stay plain. */
  const big = (n) => (n >= 10000 ? n.toLocaleString('en-US') : String(n));
  EL.exercise({
    id: 'microprogram-size',
    subcategory: 'computer',
    lesson: 'control-unit',
    title: 'Size of a control memory',
    description: 'Work out the width of a microinstruction and the number of bits in the control memory.',
    difficulty: 2,
    generate(rng) {
      const words = Math.pow(2, rng.int(4, 10));
      const a = clog2(words);
      const c = rng.int(10, 48);
      const m = rng.int(3, 14);
      const cf = clog2(m);
      const fmt = rng.pick(['two', 'inc']);
      const addr = fmt === 'two' ? 2 * a : a;
      const w = c + cf + addr;
      const askTotal = rng.bool(0.6);
      const sol = [
        'The control memory holds ' + words + ' microinstructions, so CAR and every address field have $\\log_2 ' + words + ' = ' + a + '$ bits.',
        'The condition field chooses one of ' + m + ' conditions: $\\lceil \\log_2 ' + m + ' \\rceil = ' + cf + '$ bits.',
        (fmt === 'two' ? 'Two address fields: $2 \\times ' + a + ' = ' + addr + '$ bits.' : 'One address field (the other choice is CAR + 1): ' + a + ' bits.') +
          ' Width $w = ' + c + ' + ' + cf + ' + ' + addr + ' = ' + w + '$ bits.',
      ];
      if (askTotal) sol.push('Memory: $' + words + ' \\times ' + w + ' = ' + big(words * w) + '$ bits.');
      return {
        type: 'numeric',
        q:
          'A microprogrammed controller stores **' + words + '** microinstructions. Each has a horizontal control field with one bit for each of **' + c + '** control signals, a condition field that selects one of **' + m + '** conditions (including “always”), and ' +
          (fmt === 'two' ? '**two** address fields (two-address format).' : '**one** address field (increment-or-branch format).') +
          '\n\n' + (askTotal ? 'How many bits does the control memory hold in total?' : 'How many bits wide is one microinstruction?'),
        answer: askTotal ? words * w : w,
        tolerance: 0,
        calc: [
          { expr: 'log(' + m + ')/log(2)', label: 'Condition field: $\\lceil \\log_2 ' + m + ' \\rceil$ bits', round: 'up' },
          { expr: c + '+' + cf + '+' + (fmt === 'two' ? '2*' + a : a), label: 'Width $w$ in bits' },
        ].concat(askTotal ? [{ expr: words + '*Ans', label: 'Control memory in bits' }] : []),
        hint: 'Address fields are as wide as CAR; a field that chooses one of m things needs ⌈log₂ m⌉ bits.',
        solution: sol,
      };
    },
  });

  EL.exercise({
    id: 'microprogram-next-address',
    subcategory: 'computer',
    lesson: 'control-unit',
    title: 'Follow a microprogram',
    description: 'A small microprogram and the status inputs are given. Find the address in CAR after a few clock edges.',
    difficulty: 2,
    generate(rng) {
      const fmt = rng.pick(['two', 'inc']);
      let x, y, W, n, path;
      const conds = fmt === 'two' ? ['0', 'X', 'Y', '1'] : ['never', 'X', 'Y', 'always'];
      const cv = (c) => [0, x, y, 1][c];
      const next = (car) => {
        const w = W[car];
        if (fmt === 'two') return cv(w.cond) ? w.a1 : w.a0;
        return cv(w.cond) ? w.addr : (car + 1) & 7;
      };
      // a path that visits new addresses (no early self-loops) and uses a status input at least once
      for (let tries = 0; tries < 300; tries++) {
        x = rng.int(0, 1);
        y = rng.int(0, 1);
        W = [];
        for (let i = 0; i < 8; i++) {
        const cond = rng.pick([0, 1, 1, 2, 2, 3]);
          W.push(fmt === 'two' ? { cond, a1: rng.int(0, 7), a0: rng.int(0, 7) } : { cond, addr: rng.int(0, 7) });
        }
        n = rng.int(3, 4);
        path = [0];
        for (let i = 0; i < n; i++) path.push(next(path[i]));
        const usesStatus = path.slice(0, n).some((c) => W[c].cond === 1 || W[c].cond === 2);
        if (new Set(path).size === n + 1 && usesStatus) break;
      }
      const head = fmt === 'two' ? '| Address | COND | A1 | A0 |\n|---|---|---|---|\n' : '| Address | COND | ADDR |\n|---|---|---|\n';
      const rows = W.map((w, i) => '| ' + bin(i, 3) + ' | ' + bin(w.cond, 2) + ' | ' + (fmt === 'two' ? bin(w.a1, 3) + ' | ' + bin(w.a0, 3) : bin(w.addr, 3)) + ' |').join('\n');
      const rule = fmt === 'two'
        ? 'COND selects a condition: 00 = 0, 01 = X, 10 = Y, 11 = 1. If the condition is 1, the next address is A1, otherwise A0.'
        : 'COND selects a condition: 00 = never, 01 = X, 10 = Y, 11 = always. If the condition is true, CAR loads ADDR, otherwise CAR ← CAR + 1 (from 111 it wraps to 000).';
      const steps = path.slice(1).map((p, i) => {
        const car = path[i], w = W[car];
        const t = cv(w.cond);
        const why = fmt === 'two' ? (t ? 'A1' : 'A0') : t ? 'ADDR' : 'CAR + 1';
        return 'Edge ' + (i + 1) + ': at ' + bin(car, 3) + ', COND = ' + bin(w.cond, 2) + ' (' + conds[w.cond] + ') is ' + (t ? 'true' : 'false') + ', so the next address is ' + why + ' = ' + bin(p, 3) + '.';
      });
      return {
        type: 'text',
        q:
          'A microprogrammed controller has a 3-bit CAR and this ' + (fmt === 'two' ? 'two-address' : 'increment-or-branch') + ' microprogram (control fields not shown). ' + rule + '\n\n' + head + rows +
          '\n\nCAR starts at 000. The status inputs stay at **X = ' + x + '** and **Y = ' + y + '**. What is in CAR after **' + n + '** clock edges? (3 bits)',
        answer: X.bitAnswers(bin(path[n], 3)),
        hint: 'Take one row per edge: read COND, look up the condition, choose the next address.',
        solution: steps.concat(['CAR = **' + bin(path[n], 3) + '**.']),
      };
    },
  });
})();
