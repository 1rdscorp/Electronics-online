/* Practice generators for state minimization and assignment, asynchronous circuits and hazards,
 * and multilevel synthesis. */
(function () {
  'use strict';
  const EL = window.EL;
  const O = EL.optKit;

  const ceilLog = (n, k) => {
    let L = 0;
    let p = 1;
    while (p < n) {
      p *= k;
      L++;
    }
    return L;
  };
  const uniq = (arr) => Array.from(new Set(arr));
  /** Calculator step for the flip-flops N states need: log₂ N, rounded up. */
  const log2Step = (N) => ({ expr: 'log(' + N + ')/log(2)', label: 'Flip-flops: log₂ ' + N + ', rounded up', round: 'up' });
  /** All orderings of a short list. */
  function perms(a) {
    if (a.length <= 1) return [a.slice()];
    const out = [];
    a.forEach((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).forEach((p) => out.push([x].concat(p))));
    return out;
  }
  /** A literal: {v:'A', neg:true}. Text forms a learner may type for it. */
  const litForms = (l) => (l.neg ? [l.v + "'", l.v + '’', '~' + l.v, '!' + l.v, '/' + l.v] : [l.v]);
  const litTex = (l) => (l.neg ? '\\overline{' + l.v + '}' : l.v);
  const prodTex = (ls) => ls.map(litTex).join('\\,');
  const sumTex = (ls) => '(' + ls.map(litTex).join(' + ') + ')';
  /** Accepted answers for a product (any order, several notations and separators). */
  function productAnswers(ls) {
    const out = [];
    const seps = ['', ' ', '·', '*', '.'];
    perms(ls).forEach((p) => {
      // one notation per literal kind, applied to all complemented literals of the answer
      for (let f = 0; f < 5; f++) {
        const parts = p.map((l) => (l.neg ? litForms(l)[f] : l.v));
        seps.forEach((s) => out.push(parts.join(s)));
      }
    });
    return uniq(out);
  }
  /** Accepted answers for a sum term. */
  function sumAnswers(ls) {
    const out = [];
    perms(ls).forEach((p) => {
      for (let f = 0; f < 5; f++) {
        const parts = p.map((l) => (l.neg ? litForms(l)[f] : l.v));
        [parts.join('+'), parts.join(' + ')].forEach((x) => {
          out.push('(' + x + ')');
          out.push(x);
        });
      }
    });
    return uniq(out);
  }
  const litText = (l) => (l.neg ? l.v + "'" : l.v);

  /* ================================================================ state minimization */
  function reducible(rng) {
    for (let k = 0; k < 6; k++) {
      const r = O.randomReducible(rng, { n: rng.int(5, 7) });
      if (r) return r;
    }
    const M = O.MACHINES.m7;
    const steps = O.partition(M);
    return { M, minimal: 4, blocks: steps[steps.length - 1].blocks, steps };
  }
  function partitionSolution(M, steps) {
    const out = ['Split by output: $P_2 = \\mathrm{' + O.partText(steps[1].blocks) + '}$.'];
    for (let i = 2; i < steps.length; i++) {
      const prev = steps[i - 1];
      const sig = M.states.map((s) => s + ' → (' + prev.sig[s].map((b) => b + 1).join(', ') + ')').join('; ');
      const same = i === steps.length - 1;
      out.push('Successor blocks under $P_' + i + '$ (blocks numbered 1, 2, … in the order written): ' + sig + '. ' + (same ? 'Nothing splits: $P_' + (i + 1) + ' = P_' + i + '$.' : 'So $P_' + (i + 1) + ' = \\mathrm{' + O.partText(steps[i].blocks) + '}$.'));
    }
    return out;
  }

  EL.exercise({
    id: 'state-min-count',
    subcategory: 'state-machines',
    lesson: 'state-minimisation',
    title: 'How many states after minimization?',
    description: 'Apply the partitioning method to a random Moore state table and count the states of the minimal machine.',
    difficulty: 2,
    generate(rng) {
      const r = reducible(rng);
      const { M, steps } = r;
      const fin = steps[steps.length - 1].blocks;
      return {
        type: 'numeric',
        q: 'A Moore machine with input $w$ has this state table:\n\n' + O.tableMd(M) + '\nHow many states does the equivalent minimal machine have?',
        answer: fin.length,
        tolerance: 0,
        hint: 'Group the states by output, then keep splitting groups whose states lead into different groups.',
        solution: partitionSolution(M, steps).concat(['Each block becomes one state: ' + O.partText(fin) + ' → **' + fin.length + ' states**.']),
      };
    },
  });

  EL.exercise({
    id: 'state-equivalent-pair',
    subcategory: 'state-machines',
    lesson: 'state-minimisation',
    title: 'Find the equivalent pair',
    description: 'Pick the pair of states that are equivalent in a random state table.',
    difficulty: 2,
    generate(rng) {
      const r = reducible(rng);
      const { M, steps } = r;
      const fin = steps[steps.length - 1].blocks;
      const blockOf = {};
      fin.forEach((b, i) => b.forEach((s) => (blockOf[s] = i)));
      const eq = [];
      const neq = [];
      for (let i = 0; i < M.states.length; i++) {
        for (let j = i + 1; j < M.states.length; j++) {
          const a = M.states[i];
          const b = M.states[j];
          (blockOf[a] === blockOf[b] ? eq : neq).push(a + ' and ' + b);
        }
      }
      // prefer distractors with equal outputs (harder)
      const sameOut = neq.filter((p) => M.out[p[0]] === M.out[p[p.length - 1]]);
      const pool = rng.shuffle(sameOut.length >= 3 ? sameOut : neq);
      const right = rng.pick(eq);
      const choices = [right].concat(pool.slice(0, 3));
      return {
        type: 'mcq',
        q: 'In this Moore machine, which pair of states is **equivalent**?\n\n' + O.tableMd(M),
        choices,
        answer: 0,
        hint: 'States with different outputs are never equivalent. For the others, follow the next states.',
        solution: partitionSolution(M, steps).concat(['The final blocks are ' + O.partText(fin) + '. States in the same block are equivalent, so the answer is **' + right + '**.']),
      };
    },
  });

  EL.exercise({
    id: 'state-ff-count',
    subcategory: 'state-machines',
    lesson: 'state-minimisation',
    title: 'Flip-flops for a state assignment',
    description: 'How many flip-flops (or unused codes) does a machine with n states need in binary, Gray or one-hot encoding?',
    difficulty: 1,
    generate(rng) {
      const n = rng.int(3, 40);
      const k = Math.max(1, ceilLog(n, 2));
      const kind = rng.pick(['binary', 'gray', 'onehot', 'unused']);
      if (kind === 'unused') {
        return {
          type: 'numeric',
          q: 'A state machine with **' + n + ' states** gets a binary state assignment with the fewest possible flip-flops. How many codes are left unused?',
          answer: (1 << k) - n,
          tolerance: 0,
          calc: [log2Step(n), EL.calc.expr`2^${k}-${n}`],
          hint: 'Find the number of flip-flops first, then count the codes they can make.',
          solution: ['Flip-flops: $\\lceil \\log_2 ' + n + ' \\rceil = ' + k + '$, giving $2^{' + k + '} = ' + (1 << k) + '$ codes.', 'Unused: ' + (1 << k) + ' − ' + n + ' = **' + ((1 << k) - n) + '** (they can be don’t-cares in the next-state logic).'],
        };
      }
      const name = kind === 'binary' ? 'binary' : kind === 'gray' ? 'Gray-code' : 'one-hot';
      const ans = kind === 'onehot' ? n : k;
      return {
        type: 'numeric',
        q: 'How many flip-flops does a ' + name + ' state assignment need for a machine with **' + n + ' states**?',
        answer: ans,
        tolerance: 0,
        calc: kind !== 'onehot' ? log2Step(n) : undefined,
        hint: kind === 'onehot' ? 'One-hot: how many flip-flops are 1 at a time, and how many states are there?' : 'Find the smallest k with 2^k ≥ ' + n + '.',
        solution:
          kind === 'onehot'
            ? ['One-hot uses one flip-flop per state, exactly one of them 1.', '**' + n + ' flip-flops**.']
            : ['A ' + name + ' code with $k$ bits has $2^k$ codes; we need $2^k \\ge ' + n + '$.', '$2^{' + (k - 1) + '} = ' + (1 << (k - 1)) + '$ is too few, $2^{' + k + '} = ' + (1 << k) + '$ is enough: **' + k + ' flip-flops**.'],
      };
    },
  });

  /* ================================================================ asynchronous circuits */
  const COLS = ['00', '01', '11', '10'];
  EL.exercise({
    id: 'async-next-stable',
    subcategory: 'state-machines',
    lesson: 'asynchronous-circuits',
    title: 'Next stable state from a flow table',
    description: 'Follow a flow table from a stable state after one input change and find where the circuit settles.',
    difficulty: 2,
    generate(rng) {
      const n = rng.int(3, 4);
      const names = ['P', 'Q', 'R', 'S', 'T'].slice(0, n);
      for (let attempt = 0; attempt < 200; attempt++) {
        // per column: choose stable rows, then point every other row at a stable row (or via one other row)
        const T = {};
        names.forEach((s) => (T[s] = {}));
        COLS.forEach((c) => {
          const stable = rng.shuffle(names.slice()).slice(0, rng.int(1, Math.min(2, n - 1)));
          stable.forEach((s) => (T[s][c] = s));
          const others = names.filter((s) => !stable.includes(s));
          const first = rng.shuffle(others.slice());
          first.forEach((s, i) => {
            // the first unstable row points to a stable row; later ones may point to an earlier unstable row
            T[s][c] = i > 0 && rng.bool(0.4) ? first[rng.int(0, i - 1)] : rng.pick(stable);
          });
        });
        // every state must be stable somewhere
        if (!names.every((s) => COLS.some((c) => T[s][c] === s))) continue;
        const startCands = [];
        names.forEach((s) => COLS.forEach((c) => T[s][c] === s && startCands.push([s, c])));
        const [x, c0] = rng.pick(startCands);
        const i0 = COLS.indexOf(c0);
        const c1 = COLS[(i0 + (rng.bool() ? 1 : 3)) % 4]; // a neighboring column: one input changes
        const path = [x];
        let cur = x;
        for (let k = 0; k < 6 && T[cur][c1] !== cur; k++) {
          cur = T[cur][c1];
          path.push(cur);
        }
        if (T[cur][c1] !== cur) continue;
        if (path.length < 2 && rng.bool(0.7)) continue; // mostly ask about real moves
        const rows = names.map((s) => '| ' + s + ' | ' + COLS.map((c) => (T[s][c] === s ? '**' + s + '**' : T[s][c])).join(' | ') + ' |').join('\n');
        const table = '| State | $a\\,b = 00$ | $a\\,b = 01$ | $a\\,b = 11$ | $a\\,b = 10$ |\n|---|---|---|---|---|\n' + rows + '\n';
        const sol = ['Start in row ' + x + ', column ' + c0 + ' (stable). The input change moves you along the row to column ' + c1 + '.'];
        if (path.length === 1) sol.push('Row ' + x + ', column ' + c1 + ' is stable (bold): the circuit stays in **' + x + '**.');
        else {
          for (let k = 1; k < path.length; k++) sol.push('Row ' + path[k - 1] + ', column ' + c1 + ' says ' + path[k] + (k === path.length - 1 ? ', which is stable there.' : ', which is not stable there: move on.'));
          sol.push('The circuit settles in **' + cur + '**.');
        }
        return {
          type: 'mcq',
          q: 'An asynchronous circuit has this flow table (bold entries are stable). It rests in state **' + x + '** with inputs $a\\,b = ' + c0 + '$. Then one input changes, giving $a\\,b = ' + c1 + '$. In which state does the circuit settle?\n\n' + table,
          choices: names.slice(),
          answer: names.indexOf(cur),
          fixedOrder: true,
          hint: 'Move sideways to the new column; if the entry is not stable, move to the row it names, in the same column, until you reach a stable entry.',
          solution: sol,
        };
      }
      // fallback: the C-element
      return {
        type: 'mcq',
        q: 'The C-element has the flow table S0: 00 → **S0**, 01 → **S0**, 11 → S1, 10 → **S0**; S1: 00 → S0, 01 → **S1**, 11 → **S1**, 10 → **S1**. It rests in S0 with $a\\,b = 01$; then $a$ rises ($a\\,b = 11$). Where does it settle?',
        choices: ['S0', 'S1'],
        answer: 1,
        fixedOrder: true,
        solution: ['Row S0, column 11 says S1 (not stable): move to row S1.', 'Row S1, column 11 is stable: **S1**.'],
      };
    },
  });

  EL.exercise({
    id: 'hazard-consensus',
    subcategory: 'state-machines',
    lesson: 'asynchronous-circuits',
    title: 'The consensus term that removes a hazard',
    description: 'Find the consensus term that removes the static-1 hazard of a two-term sum of products, or the static-0 hazard of a two-term product of sums.',
    difficulty: 2,
    generate(rng) {
      const vars = rng.shuffle(['A', 'B', 'C', 'D']);
      const X = vars[0];
      const rest = vars.slice(1);
      const ny = rng.int(1, 2);
      const Yv = rest.slice(0, ny);
      const Zv = rest.slice(ny, ny + 1);
      const Y = Yv.map((v) => ({ v, neg: rng.bool(0.35) }));
      const Z = Zv.map((v) => ({ v, neg: rng.bool(0.35) }));
      const xNeg = rng.bool(0.5); // which term holds X true
      const tX = { v: X, neg: xNeg };
      const tXn = { v: X, neg: !xNeg };
      const sop = rng.bool(0.6);
      const cons = Y.concat(Z).sort((a, b) => (a.v < b.v ? -1 : 1));
      if (sop) {
        const t1 = [tX].concat(Y);
        const t2 = [tXn].concat(Z);
        const others = cons.map((l) => (l.neg ? 0 : 1));
        return {
          type: 'text',
          q: 'The two-level circuit $F = ' + prodTex(t1) + ' + ' + prodTex(t2) + '$ has a static-1 hazard when $' + X + '$ changes. Which product term must be added to remove it? (Type complements with an apostrophe, e.g. `B C\'` for $B\\,\\overline{C}$.)',
          answer: productAnswers(cons),
          hint: 'One term contains ' + X + ', the other its complement. The consensus is the AND of everything else in the two terms.',
          solution: [
            'The terms contain $' + litTex(tX) + '$ and $' + litTex(tXn) + '$; drop that variable and AND what is left: $' + prodTex(Y) + ' \\cdot ' + prodTex(Z) + '$.',
            'Consensus term: $' + prodTex(cons) + '$ (type **' + cons.map(litText).join(' ') + '**). With ' + cons.map((l, i) => l.v + ' = ' + others[i]).join(', ') + ' it stays 1 while $' + X + '$ changes, so $F$ cannot dip.',
          ],
        };
      }
      const s1 = [tX].concat(Y);
      const s2 = [tXn].concat(Z);
      const zeros = cons.map((l) => (l.neg ? 1 : 0));
      return {
        type: 'text',
        q: 'The two-level circuit $F = ' + sumTex(s1) + sumTex(s2) + '$ has a static-0 hazard when $' + X + '$ changes. Which sum term must be added to remove it? (Type complements with an apostrophe, e.g. `(B + C\')`.)',
        answer: sumAnswers(cons),
        hint: 'Use the dual consensus theorem: drop the variable that appears true in one sum and complemented in the other, and OR what is left.',
        solution: [
          'The sums contain $' + litTex(tX) + '$ and $' + litTex(tXn) + '$; drop that variable and OR what is left.',
          'Consensus term: $' + sumTex(cons) + '$ (type **(' + cons.map(litText).join(' + ') + ')**). With ' + cons.map((l, i) => l.v + ' = ' + zeros[i]).join(', ') + ' it stays 0 while $' + X + '$ changes, holding $F$ at 0.',
        ],
      };
    },
  });

  /* ================================================================ multilevel synthesis */
  EL.exercise({
    id: 'factoring-literals',
    subcategory: 'logic',
    lesson: 'multilevel-synthesis',
    title: 'Literals before and after factoring',
    description: 'Factor a sum of products into a product of sums times a common literal and count the literals.',
    difficulty: 2,
    generate(rng) {
      const letters = rng.shuffle(['A', 'B', 'C', 'D', 'E', 'G', 'H', 'K']);
      const a = rng.int(2, 3);
      const b = rng.int(1, 3);
      const c = b === 1 ? 1 : rng.int(0, 1);
      const S1 = letters.slice(0, a);
      const S2 = letters.slice(a, a + b);
      const common = letters.slice(a + b, a + b + c);
      const prods = [];
      S1.forEach((x) => S2.forEach((y) => prods.push([x, y].concat(common).sort())));
      const shown = rng.shuffle(prods).map((p) => p.join('\\,'));
      const before = prods.length * (2 + c);
      const after = a + b + c;
      const fTex = '(' + S1.join(' + ') + ')' + (b > 1 ? '(' + S2.join(' + ') + ')' : '\\,' + S2[0]) + (c ? '\\,' + common.join('\\,') : '');
      const ask = rng.pick(['after', 'saving']);
      return {
        type: 'numeric',
        q: 'Factor $F = ' + shown.join(' + ') + '$ as far as possible. ' + (ask === 'after' ? 'How many literals does the factored form have?' : 'How many literals does factoring save (literals of the sum of products minus literals of the factored form)?'),
        answer: ask === 'after' ? after : before - after,
        tolerance: 0,
        calc: ask === 'after' ? [a, b].concat(c ? [c] : []).join('+') : prods.length + '*' + (2 + c) + '-(' + [a, b].concat(c ? [c] : []).join('+') + ')',
        hint: 'Look for literals common to all products first, then for a product of two sums.',
        solution: [
          'Sum of products: ' + prods.length + ' products of ' + (2 + c) + ' literals = ' + before + ' literals.',
          'Factored: $F = ' + fTex + '$ — every product is ' + (b > 1 ? 'one letter from each group' + (c ? ' times the common ' + common[0] : '') : 'one letter from the group times the common ' + S2[0] + ' and ' + common[0]) + '.',
          'Factored literals: ' + a + ' + ' + b + (c ? ' + ' + c : '') + ' = ' + after + (ask === 'after' ? ' → **' + after + '**.' : '. Saving: ' + before + ' − ' + after + ' = **' + (before - after) + '**.'),
        ],
      };
    },
  });

  EL.exercise({
    id: 'fanin-tree',
    subcategory: 'logic',
    lesson: 'multilevel-synthesis',
    title: 'Wide gates from narrow ones',
    description: 'How many k-input gates, and how many levels, does an n-input AND, OR or XOR need?',
    difficulty: 1,
    generate(rng) {
      const k = rng.pick([2, 2, 3, 4]);
      const n = rng.int(k + 2, 32);
      const type = rng.pick(['AND', 'OR', 'XOR']);
      const gates = Math.ceil((n - 1) / (k - 1));
      const levels = ceilLog(n, k);
      const ask = rng.pick(['gates', 'levels', 'chain']);
      const art = n === 8 || n === 11 || n === 18 ? 'an' : 'a';
      const Art = art === 'an' ? 'An' : 'A';
      const qs = {
        gates: 'How many ' + k + '-input ' + type + ' gates does ' + art + ' ' + n + '-input ' + type + ' function need?',
        levels: Art + ' ' + n + '-input ' + type + ' function is built as a **balanced tree** of ' + k + '-input ' + type + ' gates. How many levels of gates does it have?',
        chain: Art + ' ' + n + '-input ' + type + ' function is built as a **chain** of ' + k + '-input ' + type + ' gates (each gate adds new inputs to the previous gate’s output). How many levels of gates does the longest path pass through?',
      };
      const ans = ask === 'levels' ? levels : gates;
      return {
        type: 'numeric',
        q: qs[ask],
        answer: ans,
        tolerance: 0,
        calc: ask === 'levels'
          ? { expr: 'log(' + n + ')/log(' + k + ')', label: 'Levels: log of ' + n + ' to base ' + k + ', rounded up', round: 'up' }
          : { expr: '(' + n + '-1)/(' + k + '-1)', label: 'Gates: (inputs − 1) / (' + k + ' − 1), rounded up', round: 'up' },
        hint: ask === 'levels' ? 'Each level divides the number of signals by up to ' + k + '.' : 'Each ' + k + '-input gate turns ' + k + ' signals into 1: it removes ' + (k - 1) + '.',
        solution:
          ask === 'levels'
            ? ['Each level combines up to ' + k + ' signals into one, so $L$ levels handle up to $' + k + '^L$ inputs.', '$' + k + '^{' + (levels - 1) + '} = ' + Math.pow(k, levels - 1) + ' < ' + n + ' \\le ' + k + '^{' + levels + '} = ' + Math.pow(k, levels) + '$, so **' + levels + ' levels**.']
            : ['We must reduce ' + n + ' signals to 1. Each ' + k + '-input gate removes ' + (k - 1) + ' signals.', 'Gates: $\\lceil (' + n + ' - 1)/(' + k + ' - 1) \\rceil = \\lceil ' + (n - 1) + '/' + (k - 1) + ' \\rceil = ' + gates + '$.'].concat(ask === 'chain' ? ['In a chain every gate is on the path of the first inputs, so the depth equals the number of gates: **' + gates + ' levels** (a balanced tree would need only ' + levels + ').'] : ['**' + gates + ' gates**.']),
      };
    },
  });
})();
