/* Practice generators for Digital → Finite state machines (fsm-intro, fsm-design, asm-charts). */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.fsmKit;
  const DL = EL.dlogic;
  const S = F.svg;
  const sub = F.sub;
  const bin = F.bin;
  const code = (s) => '`' + s + '`';
  const LET = 'ABCD';
  /** Calculator step for the flip-flops N states need: log₂ N, rounded up. */
  const log2Step = (N) => ({ expr: 'log(' + N + ')/log(2)', label: 'Flip-flops: log₂ ' + N + ', rounded up', round: 'up' });

  /* ------------------------------------------------------------ tracing a state table */
  EL.exercise({
    id: 'fsm-trace-table',
    subcategory: 'state-machines',
    lesson: 'fsm-intro',
    title: 'Follow a state table',
    description: 'A state table and an input sequence are given. Find the state the machine ends in.',
    difficulty: 1,
    generate(rng) {
      let N, T, reach;
      for (let tries = 0; tries < 200; tries++) {
        N = rng.pick([3, 4, 4]);
        T = Array.from({ length: N }, () => [rng.int(0, N - 1), rng.int(0, N - 1)]);
        // every state reachable from A, and not every arrow a self-loop
        reach = new Set([0]);
        for (let k = 0; k < N; k++) reach.forEach((s) => T[s].forEach((n) => reach.add(n)));
        const loops = T.reduce((a, r, s) => a + (r[0] === s) + (r[1] === s), 0);
        if (reach.size === N && loops <= N) break;
      }
      const L = 6;
      const xs = Array.from({ length: L }, () => rng.int(0, 1));
      const path = [0];
      xs.forEach((x) => path.push(T[path[path.length - 1]][x]));
      const fin = path[L];
      const table = '| Present state | next, x = 0 | next, x = 1 |\n|---|---|---|\n' + T.map((r, s) => '| ' + LET[s] + ' | ' + LET[r[0]] + ' | ' + LET[r[1]] + ' |').join('\n');
      return {
        type: 'mcq',
        q: 'A state machine has this state table:\n\n' + table + '\n\nIt starts in state **A**. At the next ' + L + ' clock edges the input is x = ' + code(xs.join('')) + ' (first value first). In which state is it after the last edge?',
        choices: LET.slice(0, N).split(''),
        answer: fin,
        hint: 'Take one row per edge: find the present state’s row and read the column of that edge’s input.',
        solution: [
          'Follow the table one edge at a time: ' + path.map((s, k) => (k ? ' —' + xs[k - 1] + '→ ' : '') + LET[s]).join('') + '.',
          'After the last edge the machine is in **' + LET[fin] + '**.',
        ],
      };
    },
  });

  /* ------------------------------------------------------------ next state from flip-flop equations */
  const V = (q1, q0, x) => ({ q1, q0, x });
  const POOL_D = [
    ['Q_0', (v) => v.q0], ['x', (v) => v.x], [R('\\overline{Q_1}'), (v) => 1 - v.q1], [R('\\overline{Q_0}'), (v) => 1 - v.q0],
    [R('Q_1 \\oplus x'), (v) => v.q1 ^ v.x], [R('Q_0 \\oplus x'), (v) => v.q0 ^ v.x], ['Q_0x', (v) => v.q0 & v.x], ['Q_1 + x', (v) => v.q1 | v.x],
    [R('\\overline{Q_0}\\,x'), (v) => (1 - v.q0) & v.x], [R('Q_1\\overline{x}'), (v) => v.q1 & (1 - v.x)], [R('Q_1Q_0 + x'), (v) => (v.q1 & v.q0) | v.x], [R('Q_1 \\oplus Q_0'), (v) => v.q1 ^ v.q0],
  ];
  const POOL_JK = [
    ['1', () => 1], ['0', () => 0], ['x', (v) => v.x], [R('\\overline{x}'), (v) => 1 - v.x], ['Q_0', (v) => v.q0], ['Q_1', (v) => v.q1],
    [R('\\overline{Q_0}'), (v) => 1 - v.q0], ['Q_0x', (v) => v.q0 & v.x], [R('\\overline{Q_1}\\,x'), (v) => (1 - v.q1) & v.x],
  ];
  function R(s) {
    return s;
  }
  EL.exercise({
    id: 'fsm-next-state-equations',
    subcategory: 'state-machines',
    lesson: 'fsm-intro',
    title: 'Next state from the flip-flop equations',
    description: 'Two flip-flops (D, JK or T) with given input equations: find the next state for a given present state and input.',
    difficulty: 2,
    generate(rng) {
      const type = rng.pick(['D', 'D', 'JK', 'T']);
      const q1 = rng.int(0, 1), q0 = rng.int(0, 1), x = rng.int(0, 1);
      const v = V(q1, q0, x);
      const pick = (pool) => pool[rng.int(0, pool.length - 1)];
      let eqs, nq1, nq0;
      const steps = [];
      if (type === 'D') {
        const d1 = pick(POOL_D);
        let d0 = pick(POOL_D);
        while (d0 === d1) d0 = pick(POOL_D);
        eqs = '$D_1 = ' + d1[0] + '$ and $D_0 = ' + d0[0] + '$';
        nq1 = d1[1](v);
        nq0 = d0[1](v);
        steps.push('For D flip-flops $Q^{+} = D$.', '$D_1 = ' + d1[0] + ' = ' + nq1 + '$ and $D_0 = ' + d0[0] + ' = ' + nq0 + '$ (with $Q_1 = ' + q1 + '$, $Q_0 = ' + q0 + '$, $x = ' + x + '$).');
      } else if (type === 'T') {
        const t1 = pick(POOL_D.concat(POOL_JK.slice(0, 1)));
        let t0 = pick(POOL_D);
        while (t0 === t1) t0 = pick(POOL_D);
        eqs = '$T_1 = ' + t1[0] + '$ and $T_0 = ' + t0[0] + '$';
        const a = t1[1](v), b = t0[1](v);
        nq1 = q1 ^ a;
        nq0 = q0 ^ b;
        steps.push('For T flip-flops $Q^{+} = T \\oplus Q$: a flip-flop toggles when its T input is 1.', '$T_1 = ' + a + '$, so $Q_1$ goes ' + q1 + ' → ' + nq1 + '; $T_0 = ' + b + '$, so $Q_0$ goes ' + q0 + ' → ' + nq0 + '.');
      } else {
        const f = () => pick(POOL_JK);
        const j1 = f(), k1 = f(), j0 = f(), k0 = f();
        eqs = '$J_1 = ' + j1[0] + '$, $K_1 = ' + k1[0] + '$, $J_0 = ' + j0[0] + '$, $K_0 = ' + k0[0] + '$';
        const jk = (J, K, q) => (J && K ? 1 - q : J ? 1 : K ? 0 : q);
        const word = (J, K) => (J && K ? 'toggle' : J ? 'set' : K ? 'reset' : 'hold');
        const J1 = j1[1](v), K1 = k1[1](v), J0 = j0[1](v), K0 = k0[1](v);
        nq1 = jk(J1, K1, q1);
        nq0 = jk(J0, K0, q0);
        steps.push('Evaluate the inputs with $Q_1 = ' + q1 + '$, $Q_0 = ' + q0 + '$, $x = ' + x + '$: $J_1K_1 = ' + J1 + K1 + '$, $J_0K_0 = ' + J0 + K0 + '$.',
          'JK rule: 00 hold, 01 reset, 10 set, 11 toggle. $Q_1$: ' + word(J1, K1) + ' → ' + nq1 + '; $Q_0$: ' + word(J0, K0) + ' → ' + nq0 + '.');
      }
      const ans = '' + nq1 + nq0;
      steps.push('Next state $Q_1Q_0$ = **' + ans + '**.');
      return {
        type: 'text',
        q: 'A state machine has two ' + type + ' flip-flops with ' + eqs + '. The present state is $Q_1Q_0 = ' + q1 + q0 + '$ and the input is $x = ' + x + '$. What is the state $Q_1Q_0$ after the next clock edge? Answer with two bits, for example 01.',
        answer: F.bitAnswers(ans),
        hint: type === 'D' ? 'A D flip-flop simply takes the value of D.' : type === 'T' ? 'T = 1 toggles, T = 0 holds.' : 'JK: 00 hold, 01 reset to 0, 10 set to 1, 11 toggle.',
        solution: steps,
      };
    },
  });

  /* ------------------------------------------------------------ Moore and Mealy output strings */
  const PATTERNS = ['010', '101', '110', '011', '100', '001', '0110', '1001', '111', '1011'];
  EL.exercise({
    id: 'moore-mealy-output-string',
    subcategory: 'state-machines',
    lesson: 'fsm-intro',
    title: 'Output of a Moore or a Mealy detector',
    description: 'An input bit string is fed into a pattern detector built as a Moore or as a Mealy machine. Write the output during each clock cycle.',
    difficulty: 2,
    generate(rng) {
      const kind = rng.pick(['moore', 'mealy']);
      const edge = rng.bool(0.25);
      const m = edge ? (kind === 'moore' ? F.presets.edgeMoore() : F.presets.edgeMealy()) : F.detector(rng.pick(PATTERNS), kind);
      const n = 9;
      let xs, zs, states;
      for (let tries = 0; tries < 100; tries++) {
        xs = Array.from({ length: n }, () => rng.int(0, 1));
        states = [0];
        zs = [];
        xs.forEach((x) => {
          const s = states[states.length - 1];
          const st = m.step(s, x);
          zs.push(kind === 'moore' ? m.states[s].out[0] : st.o[0]);
          states.push(st.n);
        });
        if (zs.includes(1) && zs.indexOf(1) < n - 1) break;
      }
      const z = zs.join('');
      const what = edge
        ? 'a rising-edge detector (it starts in state Low, as if x had been 0)'
        : 'an overlapping detector for the pattern ' + code(m.pattern);
      const rule = kind === 'moore'
        ? 'As a **Moore** machine its output is 1 during the clock cycle **after** the edge that completes the ' + (edge ? '0 → 1 change' : 'pattern') + '.'
        : 'As a **Mealy** machine its output is 1 during the clock cycle in which the input bit that completes the ' + (edge ? '0 → 1 change' : 'pattern') + ' is applied, before that bit is clocked in.';
      const names = states.slice(0, n).map((s) => m.name(s));
      return {
        type: 'text',
        q: 'The machine is ' + what + '. ' + rule + ' One input bit is applied per clock cycle and sampled at the edge that ends the cycle: x = ' + code(xs.join('')) + ' (cycle 1 first). Write the output z during cycles 1 to ' + n + ' as a ' + n + '-bit string.',
        answer: F.bitAnswers(z),
        hint: kind === 'moore' ? 'A Moore output only depends on the state the machine is in during that cycle — the state entered at the edge before it.' : 'A Mealy output depends on the state during the cycle and on that cycle’s input bit.',
        solution: [
          'State during each cycle: ' + names.join(', ') + '.',
          kind === 'moore'
            ? 'z is 1 in the cycles spent in the state that means “' + (edge ? 'just rose' : 'pattern found') + '”.'
            : 'z is 1 in the cycles where the present state and that cycle’s input complete the ' + (edge ? 'change' : 'pattern') + '.',
          'z = **' + z + '**' + (kind === 'moore' ? ' — each 1 comes one cycle after the Mealy version would give it.' : ' — one cycle earlier than a Moore machine would.'),
        ],
      };
    },
  });

  /* ------------------------------------------------------------ counting flip-flops */
  EL.exercise({
    id: 'fsm-flipflop-count',
    subcategory: 'state-machines',
    lesson: 'fsm-intro',
    title: 'States and flip-flops',
    description: 'How many flip-flops does a machine need, how many states can n flip-flops hold, and how many codes stay unused?',
    difficulty: 1,
    generate(rng) {
      const v = rng.int(0, 3);
      if (v === 1) {
        const n = rng.int(2, 8);
        return {
          type: 'numeric',
          q: 'What is the largest number of states a state register of **' + n + '** flip-flops can hold?',
          answer: 1 << n, tolerance: 0,
          calc: EL.calc.expr`2^${n}`,
          hint: 'Each flip-flop doubles the number of codes.',
          solution: ['n flip-flops give $2^{n}$ different codes.', '$2^{' + n + '}$ = **' + (1 << n) + '** states.'],
        };
      }
      let N;
      do N = rng.int(3, 40); while ((N & (N - 1)) === 0 && rng.bool(0.7));
      const n = F.log2c(N);
      if (v === 0) {
        return {
          type: 'numeric',
          q: 'A controller has **' + N + '** states and uses a binary state code. How many flip-flops does it need at least?',
          answer: n, tolerance: 0,
          calc: log2Step(N),
          hint: 'Find the smallest n with 2ⁿ ≥ N.',
          solution: ['$2^{' + (n - 1) + '} = ' + (1 << (n - 1)) + '$ is too small' + ', $2^{' + n + '} = ' + (1 << n) + ' \\ge ' + N + '$.', 'So **' + n + '** flip-flops.'],
        };
      }
      if (v === 2) {
        return {
          type: 'numeric',
          q: 'A machine with **' + N + '** states uses the smallest possible number of flip-flops. How many state codes are left unused?',
          answer: (1 << n) - N, tolerance: 0,
          calc: [log2Step(N), EL.calc.expr`2^${n}-${N}`],
          hint: 'First find the number of flip-flops, then count all their codes.',
          solution: ['It needs ' + n + ' flip-flops, which have $2^{' + n + '} = ' + (1 << n) + '$ codes.', (1 << n) + ' − ' + N + ' = **' + ((1 << n) - N) + '** unused codes. They can be don’t-cares in the next-state logic.'],
        };
      }
      return {
        type: 'numeric',
        q: 'A designer gives a **' + N + '**-state controller one flip-flop per state. How many flip-flops is that **more** than the minimum with a binary code?',
        answer: N - n, tolerance: 0,
        calc: [log2Step(N), EL.calc.expr`${N}-${n}`],
        hint: 'One per state is N flip-flops; the binary minimum is the smallest n with 2ⁿ ≥ N.',
        solution: ['One flip-flop per state: ' + N + ' flip-flops. Binary: ' + n + ' flip-flops.', N + ' − ' + n + ' = **' + (N - n) + '** more. In return the next-state and output logic becomes very simple.'],
      };
    },
  });

  /* ------------------------------------------------------------ excitation */
  const JKX = (q, qn) => (q ? 'X' + (qn ? 0 : 1) : (qn ? 1 : 0) + 'X');
  EL.exercise({
    id: 'ff-excitation',
    subcategory: 'state-machines',
    lesson: 'fsm-design',
    title: 'Flip-flop inputs for a state change',
    description: 'Use the excitation table of JK or T flip-flops to find the inputs that move a 2-bit state register from one code to another.',
    difficulty: 2,
    generate(rng) {
      const p = rng.int(0, 3);
      let n = rng.int(0, 3);
      if (n === p && rng.bool(0.7)) n = (p + rng.int(1, 3)) & 3;
      const pb = [(p >> 1) & 1, p & 1], nb = [(n >> 1) & 1, n & 1];
      if (rng.bool(0.6)) {
        const pat = (a, b) => 'J₁K₁ = ' + a + ', J₀K₀ = ' + b;
        const right = [JKX(pb[0], nb[0]), JKX(pb[1], nb[1])];
        const all = [];
        ['0X', '1X', 'X1', 'X0'].forEach((a) => ['0X', '1X', 'X1', 'X0'].forEach((b) => all.push([a, b])));
        const wrong = rng.shuffle(all.filter((c) => c[0] !== right[0] || c[1] !== right[1])).slice(0, 3);
        return {
          type: 'mcq',
          q: 'A state register made of two JK flip-flops must go from $Q_1Q_0 = ' + bin(p, 2) + '$ to $Q_1Q_0 = ' + bin(n, 2) + '$ at the next clock edge. Which inputs are needed? (X = don’t care)',
          choices: [pat(right[0], right[1])].concat(wrong.map((c) => pat(c[0], c[1]))),
          answer: 0,
          hint: 'JK excitation: 0→0 needs 0X, 0→1 needs 1X, 1→0 needs X1, 1→1 needs X0.',
          solution: [
            '$Q_1$: ' + pb[0] + ' → ' + nb[0] + ' needs $J_1K_1$ = ' + right[0] + '.',
            '$Q_0$: ' + pb[1] + ' → ' + nb[1] + ' needs $J_0K_0$ = ' + right[1] + '.',
            'Answer: **' + pat(right[0], right[1]) + '**. The X entries are free, which is why JK designs often have simpler logic.',
          ],
        };
      }
      const t = bin(p ^ n, 2);
      return {
        type: 'text',
        q: 'A state register made of two T flip-flops must go from $Q_1Q_0 = ' + bin(p, 2) + '$ to $Q_1Q_0 = ' + bin(n, 2) + '$ at the next clock edge. What must $T_1T_0$ be? Answer with two bits.',
        answer: F.bitAnswers(t),
        hint: 'A T flip-flop toggles when T = 1 and holds when T = 0.',
        solution: ['T = 1 exactly for the bits that change: $T = Q \\oplus Q^{+}$.', bin(p, 2) + ' ⊕ ' + bin(n, 2) + ' = **' + t + '**.'],
      };
    },
  });

  /* ------------------------------------------------------------ D equation from a state table */
  EL.exercise({
    id: 'fsm-d-equation',
    subcategory: 'state-machines',
    lesson: 'fsm-design',
    title: 'Flip-flop input equation from a state table',
    description: 'A small Moore machine with a binary state assignment and D flip-flops: pick the minimal equation for one flip-flop input.',
    difficulty: 3,
    generate(rng) {
      const nv = 3, names = ['Q_1', 'Q_0', 'x'];
      for (let tries = 0; tries < 300; tries++) {
        const N = rng.pick([3, 4, 4]);
        const T = Array.from({ length: N }, () => [rng.int(0, N - 1), rng.int(0, N - 1)]);
        // every state must be reachable from A, as in a real design
        const reach = new Set([0]);
        for (let k = 0; k < N; k++) reach.forEach((s) => T[s].forEach((n) => reach.add(n)));
        if (reach.size < N) continue;
        const m = F.machine({
          id: 'gen', title: 'gen', kind: 'moore', inputs: ['x'], outputs: ['z'],
          states: Array.from({ length: N }, (_, s) => ({ name: LET[s], out: [s === N - 1 ? 1 : 0] })),
          next: (s, i) => T[s][i],
        });
        const sy = F.synth(m, { assign: 'binary', ff: 'D' });
        const b = rng.int(0, 1);
        const f = sy.funcs.find((g) => g.kind === 'next' && g.ff === b);
        if (f.res.constant != null || f.lits < 2) continue;
        const care = [];
        f.values.forEach((v, x) => v !== 'X' && care.push(x));
        const valOf = (terms) => (x) => (terms.some((p) => DL.covers(p, x)) ? 1 : 0);
        const same = (terms) => care.every((x) => valOf(terms)(x) === f.values[x]);
        // distractors: the other flip-flop's equation and random small sums of products
        const cands = [];
        const other = sy.funcs.find((g) => g.kind === 'next' && g.ff !== b);
        if (other.res.constant == null) cands.push(other.terms);
        // cube q lies inside cube p (then "p + q" is just p: a distractor that gives itself away)
        const inside = (q, p) => (q.m & ~p.m) === 0 && ((p.v ^ q.v) & ~p.m) === 0;
        for (let k = 0; k < 40 && cands.length < 8; k++) {
          const nt = rng.int(1, 2);
          const terms = Array.from({ length: nt }, () => {
            const m2 = rng.pick([1, 2, 4, 0, 3, 5, 6].filter((mm) => mm !== 7));
            return { v: rng.int(0, 7) & ~m2, m: m2 };
          });
          if (nt === 2 && (inside(terms[0], terms[1]) || inside(terms[1], terms[0]))) continue;
          cands.push(terms);
        }
        const tex = (terms) => terms.map((p) => DL.termTex(p, nv, 'sop', names)).join(' + ');
        const right = tex(f.terms);
        const seen = new Set([right]);
        const wrong = [];
        cands.forEach((t) => {
          const s = tex(t);
          if (wrong.length < 3 && !seen.has(s) && !same(t)) {
            seen.add(s);
            wrong.push(s);
          }
        });
        if (wrong.length < 3) continue;
        const rows = [];
        for (let s = 0; s < N; s++) rows.push('| ' + LET[s] + ' = ' + bin(s, 2) + ' | ' + LET[T[s][0]] + ' = ' + bin(T[s][0], 2) + ' | ' + LET[T[s][1]] + ' = ' + bin(T[s][1], 2) + ' |');
        const unused = N < 4 ? ' Code 11 is unused, so its entries are don’t-cares.' : '';
        const ones = f.ones.map((x) => bin(x, 3));
        return {
          type: 'mcq',
          q: 'A Moore machine uses two D flip-flops $Q_1Q_0$ with this state table (codes shown):\n\n| Present state | next, x = 0 | next, x = 1 |\n|---|---|---|\n' + rows.join('\n') + '\n\nWhich is a minimal sum of products for $D_' + b + '$?' + unused,
          choices: ['$D_' + b + ' = ' + right + '$'].concat(wrong.map((w) => '$D_' + b + ' = ' + w + '$')),
          answer: 0,
          hint: 'D' + sub(b) + ' must equal bit Q' + sub(b) + ' of the next state. List the rows (Q₁Q₀x) where that bit is 1 and simplify with a Karnaugh map.',
          solution: [
            '$D_' + b + ' = Q_' + b + '^{+}$: take bit ' + b + ' of every next-state code.',
            'It is 1 for $Q_1Q_0x$ = ' + ones.join(', ') + (f.dcs.length ? ' (don’t-cares: ' + f.dcs.map((x) => bin(x, 3)).join(', ') + ')' : '') + '.',
            'A Karnaugh map gives $D_' + b + ' = ' + right + '$.',
          ],
        };
      }
      // fallback: the 010 Moore detector
      return {
        type: 'mcq',
        q: 'For the Moore 010 detector with codes S0 = 00, S1 = 01, S2 = 10, S3 = 11, which is the minimal equation for $D_0$?',
        choices: ['$D_0 = \\overline{x}$', '$D_0 = x$', '$D_0 = Q_0x$', '$D_0 = Q_1\\overline{x}$'],
        answer: 0,
        solution: ['The next state is S1 or S3 (codes ending in 1) exactly when x = 0.', '$D_0 = \\overline{x}$.'],
      };
    },
  });

  /* ------------------------------------------------------------ ASM chart trace */
  function asmFigure(c) {
    let s = S.open(380, 400, 'ASM chart with states S0, S1 and S2');
    const cx = 130, mut = 'var(--c-muted)';
    const lab = (x, y, t) => S.text(x, y, t, { anchor: 'middle', size: 12, w: 700, col: mut });
    const s0 = S.asmState(cx, 34, 112, 36, 'S0', c.out[0] ? [c.out[0]] : []);
    const d0 = S.asmDecision(cx, 112, 92, 44, 'a');
    const c0 = S.asmCond(cx, 170, 84, 28, [c.cond]);
    const s1 = S.asmState(cx, 214, 112, 36, 'S1', c.out[1] ? [c.out[1]] : []);
    const d1 = S.asmDecision(cx, 292, 92, 44, 'b');
    const s2 = S.asmState(300, 318, 100, 36, 'S2', c.out[2] ? [c.out[2]] : []);
    s += S.arrow([[cx, 14], [cx, 34]]);
    s += S.line([[cx, 70], d0.top]);
    s += S.arrow([d0.bot, [cx, 156]]);
    s += S.arrow([[cx, 184], [cx, 214]]);
    s += S.line([[cx, 250], d1.top]);
    s += S.line([d0.l, [40, 112], [40, 14], [cx, 14]]);
    s += S.line([d1.r, [300, 292]]) + S.arrow([[300, 292], [300, 318]]);
    s += S.line([d1.bot, [cx, 384], [22, 384], [22, 14], [40, 14]]);
    s += S.line([[300, 354], [300, 372], [362, 372], [362, 14], [cx, 14]]);
    s += S.dot(40, 14) + S.dot(cx, 14);
    s += lab(cx + 12, 146, String(c.pa)) + lab(cx - 54, 104, String(1 - c.pa));
    s += lab(cx + 56, 284, String(c.pb)) + lab(cx + 12, 326, String(1 - c.pb));
    return s + s0.svg + d0.svg + c0.svg + s1.svg + d1.svg + s2.svg + '</svg>';
  }
  EL.exercise({
    id: 'asm-chart-trace',
    subcategory: 'state-machines',
    lesson: 'asm-charts',
    title: 'Run an ASM chart',
    description: 'Follow an ASM chart for a few clock cycles and write down when an output is 1 — including conditional outputs.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 200; tries++) {
        const c = {
          pa: rng.int(0, 1), pb: rng.int(0, 1),
          out: [rng.pick(['', 'Z']), rng.pick(['Y', 'Z', '']), rng.pick(['Y', 'Z'])],
          cond: rng.pick(['Y', 'Z']),
        };
        if (c.cond === c.out[0]) c.cond = 'Y'; // an output already listed in the state box would make the conditional box pointless
        const n = 6;
        const a = Array.from({ length: n }, () => rng.int(0, 1)), b = Array.from({ length: n }, () => rng.int(0, 1));
        let st = 0;
        const seq = [], Y = [], Z = [], why = [];
        for (let k = 0; k < n; k++) {
          seq.push(st);
          const on = new Set();
          if (c.out[st]) on.add(c.out[st]);
          let nx;
          if (st === 0) {
            if (a[k] === c.pa) { on.add(c.cond); nx = 1; } else nx = 0;
          } else if (st === 1) nx = b[k] === c.pb ? 2 : 0;
          else nx = 0;
          Y.push(on.has('Y') ? 1 : 0);
          Z.push(on.has('Z') ? 1 : 0);
          why.push('cycle ' + (k + 1) + ': S' + st + (on.size ? ' (' + Array.from(on).sort().join(', ') + ')' : ''));
          st = nx;
        }
        const name = rng.pick(['Y', 'Z']);
        const arr = name === 'Y' ? Y : Z;
        const sum = arr.reduce((p, q) => p + q, 0);
        if (sum === 0 || sum === n) continue;
        if (!seq.includes(2)) continue;
        const ans = arr.join('');
        const tbl = '| cycle | ' + a.map((_, k) => k + 1).join(' | ') + ' |\n|---|' + a.map(() => '---').join('|') + '|\n| a | ' + a.join(' | ') + ' |\n| b | ' + b.join(' | ') + ' |';
        return {
          type: 'text',
          q: 'The ASM chart below starts in state S0. Outputs not listed in a box are 0. The inputs during the first six clock cycles are:\n\n' + tbl + '\n\nWrite output **' + name + '** during cycles 1 to 6 as a 6-bit string.',
          figure: asmFigure(c),
          answer: F.bitAnswers(ans),
          hint: 'Each cycle: start at the state box of the present state, follow the decision boxes with that cycle’s inputs, and collect the outputs in every box you pass. The exit you reach is the state for the next cycle.',
          solution: [
            'Walk one ASM block per cycle: ' + why.join('; ') + '.',
            'A conditional output box only counts in the cycles when its path is taken.',
            name + ' = **' + ans + '**.',
          ],
        };
      }
      return { type: 'numeric', q: 'How many clock cycles does one ASM block take?', answer: 1, tolerance: 0, solution: ['One ASM block = **1** clock cycle.'] };
    },
  });

  /* ------------------------------------------------------------ GCD ASMD */
  function gcdRun(a, b) {
    const trace = [];
    let A = a, B = b;
    for (let k = 0; k < 100; k++) {
      trace.push([A, B]);
      if (A === B) break;
      if (A > B) A -= B;
      else B -= A;
    }
    return trace;
  }
  EL.exercise({
    id: 'asm-gcd-cycles',
    subcategory: 'state-machines',
    lesson: 'asm-charts',
    title: 'Clock cycles of the GCD controller',
    description: 'The subtractive GCD machine of the ASM chart lesson: count its clock cycles in state Test, or find a register value part-way through.',
    difficulty: 2,
    generate(rng) {
      let a, b, tr;
      do {
        a = rng.int(2, 36);
        b = rng.int(2, 36);
        tr = gcdRun(a, b);
      } while (tr.length > 9 || tr.length < 2);
      const rows = tr.map(([A, B], k) => 'Test cycle ' + (k + 1) + ': A = ' + A + ', B = ' + B + (A === B ? ' → equal, go to Done' : A > B ? ' → A ← A − B' : ' → B ← B − A'));
      if (rng.bool(0.55)) {
        return {
          type: 'numeric',
          q: 'The GCD controller of the lesson (Idle → Test → Done; in Test: if A = B go to Done, else subtract the smaller register from the larger) loads A = ' + a + ' and B = ' + b + '. How many clock cycles does it spend in state **Test**?',
          answer: tr.length, tolerance: 0,
          hint: 'Each Test cycle does one subtraction; the last Test cycle finds A = B.',
          solution: rows.concat(['That is **' + tr.length + '** cycles in Test; the result is ' + tr[tr.length - 1][0] + '.']),
        };
      }
      const k = rng.int(2, tr.length);
      const reg = rng.pick(['A', 'B']);
      const col = reg === 'A' ? 0 : 1;
      const val = tr[k - 1][col];
      // calculator keys: the subtractions up to the last one that wrote the asked register (none if it still holds the loaded value)
      let last = 0;
      for (let c = 1; c < k; c++) if (tr[c][col] !== tr[c - 1][col]) last = c;
      const calc = tr.slice(0, last).map(([A, B], c) => ({
        expr: A > B ? EL.calc.expr`${A}-${B}` : EL.calc.expr`${B}-${A}`,
        label: 'Test cycle ' + (c + 1) + ': ' + (A > B ? 'A ← A − B' : 'B ← B − A') + (c + 1 === last && last < k - 1 ? ' (' + reg + ' then keeps this value)' : ''),
      }));
      return {
        type: 'numeric',
        q: 'The GCD controller of the lesson loads A = ' + a + ' and B = ' + b + '. What value does register **' + reg + '** hold during Test cycle ' + k + '?',
        answer: val, tolerance: 0,
        calc: calc.length ? calc : undefined,
        hint: 'The register transfer chosen in one Test cycle takes effect at the clock edge that ends it.',
        solution: rows.slice(0, k).concat(['During Test cycle ' + k + ', ' + reg + ' = **' + val + '**.']),
      };
    },
  });
})();
