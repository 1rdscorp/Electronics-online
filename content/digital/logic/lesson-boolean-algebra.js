/* Logic gates & Boolean algebra — lesson: Boolean algebra and De Morgan's theorems */
(function () {
  'use strict';

  const OV = (s) => '\\overline{' + s + '}';
  // Minterm / maxterm table for three variables.
  const mmRows = [];
  for (let i = 0; i < 8; i++) {
    const b = [(i >> 2) & 1, (i >> 1) & 1, i & 1];
    const names = ['A', 'B', 'C'];
    const mt = b.map((v, k) => (v ? names[k] : OV(names[k]))).join('\\,');
    const Mt = b.map((v, k) => (v ? OV(names[k]) : names[k])).join(' + ');
    mmRows.push([String(i), '`' + b.join('') + '`', '$m_' + i + ' = ' + mt + '$', '$M_' + i + ' = ' + Mt + '$']);
  }

  EL.lesson({
    id: 'boolean-algebra',
    subcategory: 'logic',
    title: 'Boolean algebra and De Morgan’s theorems',
    summary: 'The rules for calculating with 0 and 1, duality, De Morgan’s theorems, step-by-step simplification, sum-of-products and product-of-sums forms, minterms and maxterms, and building everything from NAND gates.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Use the basic laws and theorems of Boolean algebra, and form the dual of a rule',
      'Apply De Morgan’s theorems to break or join inversion bars',
      'Simplify an expression step by step and check the result with a truth table',
      'Write a function in sum-of-products and product-of-sums form',
      'Write canonical forms with minterms (Σm) and maxterms (ΠM)',
      'Build NOT, AND and OR from NAND gates alone',
    ],
    references: [
      { book: 'mano', where: 'Chapter 2, sections 2-2 Boolean Algebra and 2-3 Standard Forms (minterms, maxterms, SOP, POS)' },
      { book: 'brown', where: 'Chapter 2, sections 2.5 Boolean Algebra, 2.6 Synthesis Using AND, OR and NOT Gates, 2.7 NAND and NOR Logic Networks' },
      { book: 'hwang', where: 'Chapter 2, sections 2.5 Boolean Algebra and Boolean Function, 2.6 Minterms and Maxterms, 2.7 Canonical, Standard and Non-standard Forms' },
      { book: 'merrick', where: 'Chapter 3, Boolean Algebra and the Look-Up Table' },
      { book: 'kleitz', where: 'Chapter 5, Boolean Algebra and Reduction Techniques (5-1 to 5-3, 5-5 De Morgan’s Theorem, 5-7 The Universal Capability of NAND and NOR Gates)' },
      { book: 'maini', where: 'Chapter 6, Boolean Algebra and Simplification Techniques (6.1 to 6.4)' },
      { book: 'sarkar', where: 'Chapter 1, Combinational Circuits (1.12 Boolean Algebra and Its Postulates to 1.15 Logical Expression in SSOP and SPOS Form)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.2.4 Combinational Logic)' },
    ],
    tags: ['Boolean algebra', 'De Morgan', 'duality', 'SOP', 'POS', 'minterm', 'maxterm', 'canonical form', 'NAND'],
    blocks: [
      {
        type: 'text',
        md:
          'A truth table tells you *what* a circuit does, but not *how cheaply* it can be built. Two quite different-looking expressions can have exactly the same truth table — and one of them may need half as many gates. [[Boolean algebra]] is the set of rules that lets you rewrite an expression into an equivalent one, so you can shrink a circuit, prove that two circuits are the same, or convert a design to use only one type of gate.\n\n' +
          'The variables can only be 0 or 1, and there are only three operations: AND (·), OR (+) and NOT (overbar). Many rules look like ordinary algebra; a few do not, and those are the useful surprises.',
      },
      { type: 'text', md: '## The basic rules' },
      {
        type: 'text',
        md:
          'Each rule below comes as a pair. The second of each pair is the [[Duality|dual]] of the first: swap every AND with OR and every 0 with 1 (leave the variables and their bars alone). **If a rule is true, its dual is true as well**, so you only ever need to remember half of them.',
      },
      {
        type: 'table',
        head: ['Rule', 'AND form', 'OR form (the dual)'],
        rows: [
          ['Identity', '$A \\cdot 1 = A$', '$A + 0 = A$'],
          ['Null (dominance)', '$A \\cdot 0 = 0$', '$A + 1 = 1$'],
          ['Idempotent', '$A \\cdot A = A$', '$A + A = A$'],
          ['Complement', '$A \\cdot \\overline{A} = 0$', '$A + \\overline{A} = 1$'],
          ['Involution', '$\\overline{\\overline{A}} = A$', '(its own dual)'],
          ['Commutative', '$A\\,B = B\\,A$', '$A + B = B + A$'],
          ['Associative', '$(A\\,B)\\,C = A\\,(B\\,C)$', '$(A + B) + C = A + (B + C)$'],
          ['Distributive', '$A\\,(B + C) = A\\,B + A\\,C$', '$A + B\\,C = (A + B)(A + C)$'],
          ['Absorption', '$A\\,(A + B) = A$', '$A + A\\,B = A$'],
          ['Redundant literal', '$A\\,(\\overline{A} + B) = A\\,B$', '$A + \\overline{A}\\,B = A + B$'],
        ],
        caption: 'Laws and theorems of Boolean algebra. Each row’s two forms are duals of each other.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Not quite ordinary algebra',
        md: '$A + A = A$, not $2A$; $A + 1 = 1$; and the OR form of the distributive law, $A + B\\,C = (A + B)(A + C)$, has no counterpart for ordinary numbers. Get used to these three — they do most of the work when simplifying.',
      },
      {
        type: 'text',
        md:
          'Because each variable has only two values, any rule can be **proved by perfect induction**: write the truth table of both sides and check that the columns are identical. For example, $A + \\overline{A}\\,B = A + B$:',
      },
      {
        type: 'table',
        head: ['A', 'B', '$\\overline{A}\\,B$', '$A + \\overline{A}\\,B$', '$A + B$'],
        rows: [
          ['0', '0', '0', '0', '0'],
          ['0', '1', '1', '1', '1'],
          ['1', '0', '0', '1', '1'],
          ['1', '1', '0', '1', '1'],
        ],
        caption: 'The last two columns match in every row, so the two expressions are equal.',
      },
      { type: 'text', md: '## De Morgan’s theorems' },
      {
        type: 'text',
        md:
          'The two most useful rules of all deal with a bar over a whole AND or OR. In words: *“not (A and B)” is the same as “not A or not B”*, and *“not (A or B)” is the same as “not A and not B”*. Think of a door that opens only if you have a key **and** a badge — it stays shut if you lack the key **or** lack the badge. These are [[De Morgan’s theorem|De Morgan’s theorems]].',
      },
      {
        type: 'formula',
        tex: '\\overline{A \\cdot B} = \\overline{A} + \\overline{B} \\quad \\quad \\overline{A + B} = \\overline{A}\\,\\cdot\\,\\overline{B}',
        caption: 'De Morgan’s theorems: break the bar, change the operator',
      },
      {
        type: 'text',
        md:
          'The recipe works for any number of variables and for whole sub-expressions: **break the bar into pieces over each term, and change AND to OR (or OR to AND)**. For example $\\overline{A + B + C} = \\overline{A}\\,\\overline{B}\\,\\overline{C}$, and $\\overline{A\\,B + C} = \\overline{A\\,B}\\cdot\\overline{C} = (\\overline{A} + \\overline{B})\\,\\overline{C}$.\n\n' +
          'For gates this means a NAND is the same as an OR with inverted inputs, and a NOR is the same as an AND with inverted inputs — the “bubbles” can be pushed from the output to the inputs if the gate shape is swapped.',
      },
      {
        type: 'table',
        head: ['A', 'B', '$\\overline{A \\cdot B}$', '$\\overline{A} + \\overline{B}$', '$\\overline{A + B}$', '$\\overline{A}\\,\\cdot\\,\\overline{B}$'],
        rows: [
          ['0', '0', '1', '1', '1', '1'],
          ['0', '1', '1', '1', '0', '0'],
          ['1', '0', '1', '1', '0', '0'],
          ['1', '1', '0', '0', '0', '0'],
        ],
        caption: 'Truth-table proof of both theorems.',
      },
      {
        type: 'sim',
        id: 'gate-playground',
        params: { gate: 'NAND', n: 2 },
        caption: 'The panel shows the NAND truth table. Check De Morgan yourself: the output is 1 whenever A is 0 **or** B is 0 — exactly $\\overline{A} + \\overline{B}$.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which expression equals $\\overline{A + \\overline{B}}$?',
          choices: ['$\\overline{A}\\,B$', '$\\overline{A} + B$', '$A\\,\\overline{B}$', '$\\overline{A}\\,\\overline{B}$'],
          answer: 0,
          explain: 'Break the bar and change + to ·: $\\overline{A}\\cdot\\overline{\\overline{B}} = \\overline{A}\\,B$ (the double bar cancels).',
        },
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Two common slips with bars',
        md:
          '* **A long bar is not two short bars.** $\\overline{A\\,B}$ (NAND) and $\\overline{A}\\,\\overline{B}$ (NOR, by De Morgan) are different functions: for A = 0, B = 1 the first is 1 and the second is 0. The table above shows it — compare its third and last columns.\n' +
          '* **Breaking the bar without changing the operator.** $\\overline{A + B}$ is $\\overline{A}\\cdot\\overline{B}$, never $\\overline{A} + \\overline{B}$. Every time a bar is cut, the AND or OR under the cut flips.\n\n' +
          'When in doubt, try one row of the truth table: a single row where the two sides differ proves they are not equal.',
      },
      { type: 'text', md: '## Simplifying step by step' },
      {
        type: 'text',
        md:
          'Simplification means using the rules to reach an equivalent expression with fewer terms and fewer [[Literal|literals]] (a literal is one appearance of a variable, with or without a bar). Fewer literals means fewer gate inputs; fewer terms means fewer gates. Useful moves: factor out common parts, look for $X + \\overline{X} = 1$, use absorption, and — a surprising trick — duplicate a term with $X = X + X$ so that it can be combined twice.',
      },
      {
        type: 'example',
        title: 'The majority function',
        problem: 'A 3-input majority circuit outputs 1 when at least two inputs are 1: $Y = \\overline{A}\\,B\\,C + A\\,\\overline{B}\\,C + A\\,B\\,\\overline{C} + A\\,B\\,C$. Simplify it.',
        steps: [
          'Each of the first three terms differs from $A\\,B\\,C$ in one variable. Use $A\\,B\\,C = A\\,B\\,C + A\\,B\\,C + A\\,B\\,C$ (idempotent law) so it can pair with all three.',
          '$Y = (\\overline{A}\\,B\\,C + A\\,B\\,C) + (A\\,\\overline{B}\\,C + A\\,B\\,C) + (A\\,B\\,\\overline{C} + A\\,B\\,C)$',
          'Factor each pair: $B\\,C\\,(\\overline{A} + A) + A\\,C\\,(\\overline{B} + B) + A\\,B\\,(\\overline{C} + C)$',
          'Each sum in parentheses is 1 (complement law): $Y = B\\,C + A\\,C + A\\,B$.',
          'From 4 terms with 12 literals to 3 terms with 6 literals.',
        ],
        answer: '$Y = A\\,B + A\\,C + B\\,C$',
      },
      {
        type: 'example',
        title: 'Using De Morgan first',
        problem: 'Simplify $Y = \\overline{A\\,\\overline{B}}\\cdot(A + B)$.',
        steps: [
          'De Morgan on the first factor: $\\overline{A\\,\\overline{B}} = \\overline{A} + B$.',
          '$Y = (\\overline{A} + B)(A + B)$',
          'Multiply out: $\\overline{A}\\,A + \\overline{A}\\,B + A\\,B + B\\,B$',
          '$\\overline{A}\\,A = 0$ and $B\\,B = B$, so $Y = \\overline{A}\\,B + A\\,B + B$.',
          'Absorption: any term that contains B is swallowed by the term B on its own, so $Y = B$.',
          'Check one row: A = 1, B = 0 gives $\\overline{1 \\cdot 1} \\cdot 1 = 0$ = B. ✓',
        ],
        answer: '$Y = B$ — the whole circuit is just a wire from B.',
      },
      { type: 'text', md: '## Standard forms: SOP and POS' },
      {
        type: 'text',
        md:
          'Two layouts are used so often that they have names:\n\n' +
          '* **[[Sum of products]] (SOP)** — an OR of AND terms, e.g. $A\\,B + \\overline{A}\\,C$. Built as a layer of AND gates feeding one OR gate.\n' +
          '* **[[Product of sums]] (POS)** — an AND of OR terms, e.g. $(A + B)(\\overline{A} + C)$. Built as a layer of OR gates feeding one AND gate.\n\n' +
          'Both are *two-level* circuits: every signal passes through at most two gates (plus input inverters), which keeps them fast.',
      },
      { type: 'text', md: '## Minterms and maxterms' },
      {
        type: 'text',
        md:
          'A [[Minterm|minterm]] is an AND term that contains **every** variable exactly once, either plain or barred. It is 1 for exactly **one** row of the truth table: $A\\,\\overline{B}\\,C$ is 1 only for ABC = 101. Minterms are numbered by that row: $A\\,\\overline{B}\\,C$ is $m_5$. The rule for writing one: a 1 in the row gives the plain variable, a 0 gives the barred variable.\n\n' +
          'A [[Maxterm|maxterm]] is the dual idea: an OR term containing every variable, which is **0** for exactly one row. For row 101 the maxterm is $\\overline{A} + B + \\overline{C}$ = $M_5$ — here a 1 gives the *barred* variable. Each maxterm is the complement of the minterm with the same number: $M_i = \\overline{m_i}$.',
      },
      {
        type: 'table',
        head: ['Row', 'ABC', 'Minterm', 'Maxterm'],
        rows: mmRows,
        caption: 'Minterms and maxterms of three variables.',
      },
      {
        type: 'text',
        md:
          'Any function can be written straight from its truth table in two **canonical** forms:\n\n' +
          '* **Canonical SOP** — OR together the minterms of the rows where F = 1, written $F = \\Sigma m(\\ldots)$.\n' +
          '* **Canonical POS** — AND together the maxterms of the rows where F = 0, written $F = $ ΠM(…).\n\n' +
          'The two lists of numbers are complementary: every row appears in exactly one of them. Canonical forms are easy to write but rarely minimal; they are the starting point for simplification.',
      },
      {
        type: 'formula',
        tex: 'F = \\Sigma m(1, 2, 5, 7) = \\text{Π}M(0, 3, 4, 6)',
        caption: 'One function, two canonical descriptions (three variables A, B, C)',
      },
      {
        type: 'example',
        title: 'From a minterm list to expressions',
        problem: 'Write $F(A,B,C) = \\Sigma m(1, 2, 5, 7)$ in canonical SOP and canonical POS form, then give a simplified SOP.',
        steps: [
          'Rows 1, 2, 5, 7 are 001, 010, 101, 111 → minterms $\\overline{A}\\,\\overline{B}\\,C$, $\\overline{A}\\,B\\,\\overline{C}$, $A\\,\\overline{B}\\,C$, $A\\,B\\,C$.',
          'Canonical SOP: $F = \\overline{A}\\,\\overline{B}\\,C + \\overline{A}\\,B\\,\\overline{C} + A\\,\\overline{B}\\,C + A\\,B\\,C$.',
          'The 0 rows are 0, 3, 4, 6 (000, 011, 100, 110) → maxterms $(A + B + C)$, $(A + \\overline{B} + \\overline{C})$, $(\\overline{A} + B + C)$, $(\\overline{A} + \\overline{B} + C)$.',
          'Canonical POS: $F = (A + B + C)(A + \\overline{B} + \\overline{C})(\\overline{A} + B + C)(\\overline{A} + \\overline{B} + C)$.',
          'Simplify the SOP: $\\overline{A}\\,\\overline{B}\\,C + A\\,\\overline{B}\\,C = \\overline{B}\\,C$ and $A\\,\\overline{B}\\,C + A\\,B\\,C = A\\,C$ (the term $A\\,\\overline{B}\\,C$ is used twice). $\\overline{A}\\,B\\,\\overline{C}$ has no partner.',
        ],
        answer: '$F = \\overline{B}\\,C + A\\,C + \\overline{A}\\,B\\,\\overline{C}$',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which minterm is $A\\,\\overline{B}\\,\\overline{C}$ (A is the most significant bit)?',
          choices: ['$m_4$', '$m_1$', '$m_3$', '$m_6$'],
          answer: 0,
          explain: 'Plain A → 1, barred B → 0, barred C → 0: row 100 = 4, so it is $m_4$.',
        },
      },
      { type: 'text', md: '## Everything from NAND' },
      {
        type: 'text',
        md:
          'NAND is called a [[Universal gate|universal gate]]: NOT, AND and OR — and therefore any function at all — can be built from NAND gates alone. NOR is universal too. This matters in practice because NAND and NOR are the simplest and fastest gates in CMOS, so real circuits are full of them.',
      },
      {
        type: 'steps',
        title: 'Building the basic gates from 2-input NANDs',
        items: [
          { title: 'NOT from one NAND', md: 'Tie both inputs together: $\\overline{A \\cdot A} = \\overline{A}$.' },
          { title: 'AND from two NANDs', md: 'A NAND followed by a NAND-inverter: $\\overline{\\overline{A\\,B}} = A\\,B$.' },
          { title: 'OR from three NANDs', md: 'Invert each input with a NAND, then NAND the results: $\\overline{\\overline{A}\\cdot\\overline{B}} = A + B$ by De Morgan.' },
          { title: 'Any SOP as NAND–NAND', md: 'An AND–OR circuit becomes NAND–NAND by adding two bubbles on every wire between the levels (they cancel), then reading each OR-with-input-bubbles as a NAND. So $A\\,B + C\\,D = \\overline{\\overline{A\\,B}\\cdot\\overline{C\\,D}}$: three NAND gates.' },
        ],
      },
      {
        type: 'reveal',
        title: 'Dig deeper: the consensus theorem',
        md: 'In $A\\,B + \\overline{A}\\,C + B\\,C$ the last term is redundant: $A\\,B + \\overline{A}\\,C + B\\,C = A\\,B + \\overline{A}\\,C$. Whenever $B\\,C = 1$, either A = 1 (so $A\\,B = 1$) or A = 0 (so $\\overline{A}\\,C = 1$) — the first two terms already cover it. $B\\,C$ is called the *consensus* of the other two. Its dual is $(A + B)(\\overline{A} + C)(B + C) = (A + B)(\\overline{A} + C)$. Spotting redundant terms like this by algebra is hard — the next lesson shows Karnaugh maps, which make them visible.',
      },
      {
        type: 'keypoints',
        items: [
          'Boolean algebra rewrites expressions without changing the truth table; each law has a dual (swap AND/OR and 0/1).',
          'Key non-ordinary rules: $A + A = A$, $A + 1 = 1$, $A + A\\,B = A$, $A + \\overline{A}\\,B = A + B$, $A + B\\,C = (A + B)(A + C)$.',
          'De Morgan: $\\overline{A\\,B} = \\overline{A} + \\overline{B}$ and $\\overline{A + B} = \\overline{A}\\,\\overline{B}$ — break the bar, change the operator.',
          'SOP = OR of AND terms; POS = AND of OR terms; both are two-level circuits.',
          'A minterm is 1 in one row; a maxterm is 0 in one row. $F = \\Sigma m$(rows with 1) = ΠM(rows with 0).',
          'NAND (and NOR) is universal: any circuit can be built from it alone.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Simplify $A + A\\,B$.',
        choices: ['$A$', '$A\\,B$', '$A + B$', '$B$'],
        answer: 0,
        explain: 'Absorption: $A + A\\,B = A\\,(1 + B) = A \\cdot 1 = A$. Whenever $A\\,B$ is 1, A is already 1.',
      },
      {
        type: 'tf',
        q: '$A + 1 = 1$ for both values of A.',
        answer: true,
        explain: 'An OR with any input at 1 outputs 1 (null law). Its dual is $A \\cdot 0 = 0$.',
      },
      {
        type: 'mcq',
        q: 'Which expression is equal to $\\overline{A + B + C}$?',
        choices: ['$\\overline{A}\\,\\overline{B}\\,\\overline{C}$', '$\\overline{A} + \\overline{B} + \\overline{C}$', '$\\overline{A\\,B\\,C}$', '$A\\,B\\,C$'],
        answer: 0,
        explain: 'De Morgan for three variables: break the bar into three and change every + into AND.',
      },
      {
        type: 'multi',
        q: 'Which expressions are equal to $\\overline{A\\,B}$? Select all that apply.',
        choices: ['$\\overline{A} + \\overline{B}$', '$\\overline{A}\\,\\overline{B}$', 'the output of a NAND gate with inputs A and B', 'an OR gate fed with $\\overline{A}$ and $\\overline{B}$'],
        answer: [0, 2, 3],
        explain: 'De Morgan gives $\\overline{A} + \\overline{B}$, which is also an OR of the inverted inputs, and $\\overline{A\\,B}$ is by definition a NAND. $\\overline{A}\\,\\overline{B}$ is NOR, a different function.',
      },
      {
        type: 'match',
        q: 'Match each identity with the name of the rule.',
        pairs: [
          ['$A + A\\,B = A$', 'Absorption'],
          ['$A + \\overline{A} = 1$', 'Complement'],
          ['$A + B\\,C = (A + B)(A + C)$', 'Distributive (OR form)'],
          ['$\\overline{A\\,B} = \\overline{A} + \\overline{B}$', 'De Morgan'],
        ],
        explain: 'These four do most of the work in hand simplification.',
      },
      {
        type: 'text',
        q: 'Write the **dual** of the identity $A + 0 = A$. (Use `·` or `*` for AND.)',
        answer: ['A·1 = A', 'A*1 = A', 'A · 1 = A', 'A * 1 = A', 'A.1 = A', 'A1 = A', 'A·1=A', 'A*1=A', 'A.1=A', 'A1=A', 'A 1 = A'],
        placeholder: 'an identity like X*0 = 0',
        explain: 'Swap + for · and 0 for 1, keep the variable: $A \\cdot 1 = A$ — the AND form of the identity law.',
      },
      {
        type: 'numeric',
        q: 'How many 2-input NAND gates are needed to make a 2-input **OR** gate?',
        answer: 3,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: { expr: '2+1', label: 'Two NANDs wired as inverters (one for A, one for B), plus one NAND that combines them' },
        explain: 'Two NANDs wired as inverters give $\\overline{A}$ and $\\overline{B}$; a third NAND gives $\\overline{\\overline{A}\\,\\overline{B}} = A + B$.',
      },
      {
        type: 'numeric',
        q: 'A function of four variables is $F = A$. How many minterms does its canonical SOP contain?',
        answer: 8,
        tolerance: 1e-6,
        placeholder: 'a whole number',
        calc: '2^3',
        explain: 'F = 1 in every row with A = 1. B, C and D are free, so there are $2^3 = 8$ such rows (minterms 8–15).',
      },
      { type: 'gen', exercise: 'boolean-evaluate' },
      { type: 'gen', exercise: 'minterm-list' },
    ],
  });
})();
