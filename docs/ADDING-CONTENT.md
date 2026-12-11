# Adding content to Electronics Online

Everything a learner sees — lessons, quizzes, labs, practice problems, tests, animations and glossary
terms — is plain JavaScript data registered with a few functions. There is no build step.

You can add material in two ways:

* **Content Studio (no code).** Open the site, click **+** in the top bar (or *Content Studio* in the
  menu). Write lessons with text, formulas, callouts, worked examples, quick checks, tables, SVG
  figures, any existing simulator, and quizzes; add template-based practice sets; build tests from
  any subcategories. To change a built-in lesson, open it and choose *Edit a copy in the Studio*:
  your copy replaces it in your browser until you delete the copy. Work is saved in your browser.
  **Export** gives you a `.js` file you can drop into `content/custom/` and list in
  `content/manifest.js` to make it part of the site for everyone; **Import** loads such a file (or
  a Studio export from another browser) back into the Studio.
* **Files (full power).** Create a `.js` file under `content/`, and list it either in
  `content/manifest.js` or in the `pack.js` of the area it belongs to. Files can also register
  animations and guided labs, which need code.

After adding files, run the smoke test: `node tools/smoke-test.js` (needs Playwright). It visits
every route and reports errors, missing simulations and malformed questions.

---

## 1. Where things live

```
content/
  manifest.js            list of files loaded at start-up (in order)
  curriculum.js          categories → subcategories → topics (the course map)
  books.js               source books (ids used in lesson references)
  glossary.js            core glossary terms
  roadmap.js             the stages shown on the About page
  sims/core.js           site-level animations
  analog/<area>/pack.js  each area's pack lists its own files with EL.include([...], 'folder/')
  digital/<area>/pack.js
  tests/tests.js         test definitions
```

A pack file looks like this:

```js
EL.include([
  'sims.js',        // animations/interactives first, so lessons can use them
  'ohms-law.js',
  'labs.js',
  'exercises.js',
  'glossary.js',
], 'content/analog/basics/');
```

## 2. The course map

Categories (`analog`, `digital`) contain subcategories (e.g. `basics`, `dc-circuits`, `logic`).
Each subcategory has **topics**. A topic whose `id` matches a registered lesson becomes clickable;
topics without a lesson are shown as *planned* with their stage number.

To add a topic, either add `{ id, title, stage }` to the subcategory in `curriculum.js`, or just
register a lesson with a new id and an existing `subcategory` — it is appended automatically.

New subcategory: `EL.subcategory('analog', { id: 'rf', title: 'Radio frequency', blurb: '...', topics: [] })`.

## 3. Lessons

```js
EL.lesson({
  id: 'ohms-law',                 // unique, lowercase-with-hyphens (used in the URL #lesson-ohms-law)
  subcategory: 'basics',
  title: 'Ohm’s law',
  summary: 'One line shown on cards and under the title.',
  level: 'beginner',              // beginner | intermediate | advanced
  minutes: 20,
  objectives: ['Calculate current from voltage and resistance', '...'],
  references: [
    { book: 'grob', where: 'Chapter 3, Ohm’s Law' },
    { book: 'floyd', where: 'Chapter 3, sections 3-1 to 3-3' },
  ],
  tags: ['resistance', 'current'],
  blocks: [ /* see below */ ],
  quiz: [ /* see section 4 — 6 to 10 questions is a good size */ ],
});
```

Book ids: `grob`, `floyd`, `terrell`, `brown`, `hwang`, `mano`, `merrick`.

### Block types

| type | fields | what it shows |
|---|---|---|
| `text` | `md` | Markdown text (see below) |
| `formula` | `tex`, `caption`, `where: [['V','voltage in volts'], ...]` | A highlighted display formula with a legend |
| `callout` | `kind` (`tip` `note` `warning` `key` `book` `safety`), `title`, `md` | A coloured box |
| `sim` | `id`, `params`, `caption`, `title` | An animation or interactive (section 6) |
| `example` | `title`, `problem`, `steps: [md...]`, `answer` | Worked example revealed one step at a time |
| `check` | `question: {...}` | One inline quick-check question with instant feedback |
| `figure` | `svg` (inline SVG string), `caption`, optional `svgNarrow` | A static drawing; `svgNarrow` replaces it on screens under 600 px |
| `steps` | `title`, `items: [{title, md}]` | A numbered process |
| `reveal` | `title`, `md` | Collapsible "dig deeper" section |
| `compare` | `items: [{title, md}, {title, md}]` | Side-by-side comparison |
| `keypoints` | `title`, `items: [md...]` | Summary list (end every lesson with one) |
| `code` | `lang`, `code`, `caption` | Code listing with a Copy button (VHDL, Verilog…) |
| `table` | `head: [...]`, `rows: [[...]]`, `caption` | Data table; cells accept inline markdown |

### Markdown and formulas

Markdown supports `## headings`, `**bold**`, `*italic*`, `` `code` ``, lists, `> quotes`,
tables (`| a | b |` with a `|---|---|` line), fenced code, `[links](https://…)` and:

* `$...$` inline formula, `$$...$$` display formula.
* `[[term]]` or `[[term|label]]` — links to the glossary and shows a pop-up definition.
* `==highlight==`.
* HTML is shown as text, never interpreted: write subscripts as `$C_{in}$`, not `<sub>`.
* `\$` for a literal dollar sign (a plain `$` always starts a formula). Inside a JavaScript string write `'\\$'`.
* Inline markup (formulas, bold, italic) also works in titles of blocks and steps, lesson summaries,
  sim / exercise / test descriptions, subcategory blurbs, and segmented-control labels. Text inside a
  card that is itself a link shows glossary and other links as plain words.

Formula syntax is a small LaTeX subset: `V_{CE}`, `10^{-3}`, `\frac{a}{b}`, `\sqrt{x}`,
`\overline{A+B}` (logic complement), `\text{mA}`, Greek letters (`\Omega \mu \pi \tau \theta \omega \Delta \beta`),
`\times \cdot \approx \neq \le \ge \pm \to \angle \infty \parallel \oplus \gg \ll \equiv \dots \quad \qquad`, and
`\color{analog}{...}` / `\color{digital}{...}` / `good` / `bad` / `accent` / `warn` for colour,
upright function names `\sin \cos \tan \ln \log \exp \arctan \max \min`, `\lceil \rceil \lfloor \rfloor`, script capitals `\mathcal{R}`,
and `\\` for a line break inside a long display formula (useful on phones).
In a display formula, equations separated by `\quad` or `\qquad` (outside any `{...}`) sit side
by side on wide screens and wrap onto separate lines on phones; a piece with no `=`, `\approx`,
`\le` … in it (such as `\text{for}`) stays with the equation after it.
Single letters are set in italic as variables; a run of letters (`IR`) is read as one upright word,
so write products as `I \cdot R` or `I R`. Write units with `\text{ V}`. An unknown command shows in
red and the smoke test reports it.

## 4. Questions (quizzes, quick checks, tests)

Every question has `q` (markdown), and should have `explain` (markdown shown after answering).
Optional: `hint`, `figure` (inline SVG).

```js
{ type: 'mcq',     q: '...', choices: ['A', 'B', 'C', 'D'], answer: 2, explain: '...' }
{ type: 'multi',   q: '...', choices: [...], answer: [0, 3], explain: '...' }
{ type: 'tf',      q: '...', answer: false, explain: '...' }
{ type: 'numeric', q: '...', answer: 0.0025, unit: 'A', tolerance: 0.02, explain: '...' }
{ type: 'text',    q: '...', answer: ['ohm', 'ohms'], explain: '...' }
{ type: 'order',   q: 'Put in order', items: ['first', 'second', 'third'], explain: '...' }
{ type: 'match',   q: 'Match', pairs: [['V', 'volt'], ['I', 'ampere']], explain: '...' }
{ type: 'gen',     exercise: 'ohms-law-current' }   // a fresh generated problem
```

* Choices are shuffled automatically (add `fixedOrder: true` to keep them, e.g. for "all of the above").
* `numeric` answers are in the given `unit`. With a base unit (`answer: 0.0025, unit: 'A'`) learners may type
  `2.5m`, `2.5 mA` or `0.0025`. With a prefixed unit (`answer: 2.5, unit: 'mA'`) a bare number is read in mA,
  and anything with its own prefix or unit is converted (`2.5m`, `0.0025 A` and `2500 µA` all count).
  The same rules apply to readings recorded in labs.
  `tolerance` is relative (0.02 = 2 %), default 2 %; `tolerance: 0` asks for the exact value.
* In `match` questions the right-hand side is shown in a drop-down, so formulas there appear as plain text.
* Tests draw from lesson quizzes automatically, so good quizzes make good tests.

## 5. Practice generators

A generator returns a fresh problem every time. Two styles:

**Template (no code, also what the Studio writes):**

```js
EL.exercise({
  id: 'ohms-law-current',
  subcategory: 'basics',
  lesson: 'ohms-law',
  title: 'Find the current (I = V/R)',
  description: 'Given a voltage and a resistance, find the current.',
  difficulty: 1,                                   // 1–3
  template: {
    vars: { V: [5, 9, 12, 24], R: { eseries: 'E12', min: 100, max: 10000 } },   // list | {min,max,step} | {eseries,min,max}
    derived: { I: 'V/R' },                         // safe expressions: + - * / ^ ( ) sqrt log ln exp sin cos pi ...
    q: 'A {V} V supply is connected across a {R|fmt:Ω} resistor. What current flows?',
    answer: 'V/R', unit: 'A', tolerance: 0.02,
    solution: ['$I = V/R$', 'I = {V} V / {R|fmt:Ω} = **{I|fmt:A}**'],
    hint: 'Divide the voltage by the resistance.',
  },
});
```

Placeholders: `{name}` (4 significant figures), `{name|fmt:Ω}` (engineering prefix + unit), `{name|sig:3}`.

**Code (full control):**

```js
EL.exercise({
  id: 'binary-to-decimal', subcategory: 'numbers', lesson: 'binary-numbers',
  title: 'Binary to decimal', difficulty: 1,
  generate(rng, { fmt }) {
    const n = rng.int(5, 255);
    return {
      type: 'numeric',
      q: 'Convert `' + n.toString(2) + '`₂ to decimal.',
      answer: n,
      tolerance: 0,
      solution: ['Add the place values of the 1 bits.', '= **' + n + '**'],
    };
  },
});
```

`rng` offers `next()`, `int(a,b)`, `pick(arr)`, `bool(p)`, `range(a,b,step)`, `shuffle(arr)` and
`resistor(min, max, 'E12')`. Return any question shape from section 4 plus an optional `solution: [md]`.

## 6. Animations and interactives (sims)

```js
EL.sim('capacitor-charging', {
  title: 'Inside a charging capacitor',
  kind: 'animation',          // animation (process inside a part) | interactive | tool | bench (used by labs)
  category: 'analog', subcategory: 'ac-circuits',
  description: 'One sentence for the Simulators gallery.',
  howto: 'Optional markdown shown under the sim on its own page.',
  defaults: { R: 1000 },      // params can be overridden per use: {type:'sim', id, params:{...}}
  create(root, params, ctx) {
    const c = ctx.canvas({ aspect: 16 / 9, maxHeight: 420 });   // or { height: 300 }, or { height: (w) => w < 500 ? 380 : 300 }
                                                                // minHeightNarrow: taller minimum when narrower than 560 px
    const g = c.g;
    let R = params.R;
    ctx.slider({ label: 'Resistance', min: 100, max: 10000, step: 100, value: R, unit: 'Ω', onInput: (v) => { R = v; loop.redraw(); } });
    const ro = ctx.readout('Current');
    const loop = ctx.loop((dt, t) => {          // dt is already scaled by the speed settings
      const T = ctx.theme();                    // colours: ink, muted, line, grid, wire, analog, digital, electron, hole,
      c.clear();                                //   pos, neg, field, copper, metal, silicon, ntype, ptype, oxide, glow,
      // draw with g (Canvas 2D) and EL.draw.*  //   trace1-4, high, low, scopeBg, simBg, good, bad, warn, accent, dark (bool)
      ro.set(ctx.fmt(5 / R, 'A'));
      ctx.emit({ R, I: 5 / R });               // tell guided labs the state changed
    });
    ctx.playbar(loop, { reset: () => {} });    // play/pause/step/reset/speed
    ctx.note('Narration text (markdown) shown under the stage.');
    return {
      state: () => ({ R, I: 5 / R }),           // read by labs
      set: (p) => { if (p.R != null) R = p.R; loop.redraw(); },   // used by labs' "Do it for me"
      destroy: () => {},
    };
  },
});
```

Rules of thumb:

* Coordinates are CSS pixels; use `c.W` and `c.H` (they change when the window resizes).
* Re-read `ctx.theme()` inside the draw function so light/dark switches work.
* Respect `ctx.flow()` (+1 conventional current, −1 electron flow) or use `EL.draw.flow`, which does it for you.
  `EL.draw.flow` moves along the path; when the current can reverse, pass `dir: Math.sign(I)`.
* Animations start paused for learners who chose reduced motion; always draw a meaningful first frame.
* Pointer input: `c.cv.addEventListener('pointerdown', e => { const p = c.pos(e); ... })` (`c.pos` returns drawing coordinates).
* Tools that only change when the learner does something can use `ctx.loop(fn, { autoplay: false })` and call
  `loop.redraw()` after each change.
* Control and readout labels may contain a formula: `label: '$V_{CE}$'`.
* `const g = ctx.group('Channel 1')` makes a labelled group; pass `group: g` to `ctx.slider` / `toggle` /
  `select` / `segmented` (or as the fifth argument of `ctx.button`) to put the control in it.
  `readout.label('$V_{pp}$')` changes a readout's label later. Segmented-control buttons carry
  `data-value` (the option's value), so scripts can click `button[data-value="lp"]`.
* A lab's bench keeps running when it is scrolled off screen; other sims pause until they are visible.

Drawing kit (`EL.draw`): `grid`, `label` (supports `V_{CE}` and `10^{3}` / `10^−4`; `_x` subscripts one character only, so write `V_{out}`), `wire`, `dot`, `flow` (moving charges along a
path), `arrow`, `resistor`, `capacitor`, `inductor`, `diode` (`led`, `zener`), `switch`, `battery`, `acSource`, `currentSource`,
`opamp` (op-amp or comparator triangle: `D.opamp(g, x, y, {w, h, flip, vcc, label, supplies})`, where (x, y) is
the middle of the left edge; returns `{inM, inP, out, vPos, vNeg}`),
`ground`, `lamp`, `meterSymbol`, `lcd`, `scope` (oscilloscope screen), `gate` (AND/OR/NOT/NAND/NOR/XOR/XNOR,
returns pin positions), `led`, `levelColor`, `timing` (timing diagrams),
`state` and `transition` (state diagrams: `const A = D.state(g, x, y, {label: 'S_0', sub: 'z = 1', active,
initial: true, double})` returns the bubble; `D.transition(g, A, B, {label: '1/0', bend: 0.2, active})` draws an
arrow between two bubbles, curved when `bend` is set, a self-loop when both are the same bubble, with
`loop` giving its direction in radians), `axes` + `plot`, `roundRect`,
`pathLength`, `pointAt`.

## 7. Guided labs

```js
EL.lab({
  id: 'ohms-law-lab', subcategory: 'basics', lesson: 'ohms-law',
  title: 'Verifying Ohm’s law', level: 'beginner', minutes: 15,
  intro: 'Markdown shown at the top.',
  objectives: ['...'], equipment: ['Variable DC supply 0–12 V', '1 kΩ resistor', 'Digital multimeter'],
  sim: { id: 'dc-bench', params: { R: 1000 } },
  steps: [
    { title: 'Set the supply', md: 'Turn the supply to **5 V**.',
      check: (s) => Math.abs(s.V - 5) < 0.05,      // or {key:'V', op:'approx', value:5, tol:0.05}
      apply: { V: 5 }, hint: 'Drag the supply slider.' },
    { title: 'Record the current', md: 'Read the ammeter.',
      record: [{ key: 'I5', label: 'Current at 5 V', unit: 'mA', expect: (s) => s.I * 1000, tolerance: 0.03 }] },
    { title: 'Think about it', md: '', question: { type: 'mcq', q: '...', choices: [...], answer: 0, explain: '...' } },
    { title: 'Plot', md: 'Your readings:', plot: { x: ['V2', 'V5'], y: ['I2', 'I5'], xLabel: 'V (V)', yLabel: 'I (mA)' } },
  ],
  conclusion: 'Markdown shown when the lab is finished.',
});
```

A step may combine `check`, `record` and `question`; *Next* unlocks only when all of them are done.

A check is live: if the sim leaves the required state, the tick goes away again. For a state that
flickers (a count that changes every sweep, a value that ripples) give the step `latch: true` so the
tick stays once it has been reached. The smoke test reads each `expect` as soon as the check passes,
so a check should require a settled state.

A reading's `tolerance` is relative (0.05 = ±5 %); for a reading that can be zero or near it, add
`tolAbs` (an absolute tolerance in the reading's unit).

Readings in one `record` list are checked in order, so an `expect` may use a reading recorded
earlier in the same list (it is in `d`). A `plot` draws the readings as points with a
least-squares line through the origin (`fit: false` hides it, which suits readings that are not
proportional); each axis starts at 0 unless a value is negative, and then covers the data in round
1-2-5 steps. `xLog: true` puts x on a logarithmic scale (decades, for frequency sweeps) and joins the
points in order (`line: false` leaves them unjoined).

Declarative checks (plain data, no functions needed): `{key, op, value, tol}` with `op` one of
`eq approx gt gte lt lte between truthy`, and `{all:[...]}` / `{any:[...]}`. `expect` can also be a
string expression over the sim state and recorded data, e.g. `'V/R*1000'`.

## 8. Tests

```js
EL.test({
  id: 'dc-circuits-test', title: 'DC circuits', category: 'analog', subcategory: 'dc-circuits',
  description: '...', count: 15, minutes: 25, pass: 70,
  sources: { subcategories: ['dc-circuits'], lessons: [], exercises: [], perExercise: 1 },
  questions: [ /* optional extra fixed questions */ ],
});
```

The pool is every quiz question of the lessons in `sources` plus `perExercise` generated problems
from each practice generator of those subcategories. Each sitting draws `count` at random.

## 9. Glossary

```js
EL.glossary([
  { term: 'Depletion region', category: 'analog', see: 'pn-junction-diode',
    def: 'The thin zone at a PN junction that has been emptied of free carriers…', aliases: ['depletion layer'] },
]);
```

## 10. Writing style

* Write original explanations. Reference the books for depth (`references`), do not copy their text.
* Short paragraphs, one idea each. Lead with intuition, then the formula, then a worked example.
* Use the learner's settings: say "current" and let animations show the chosen direction.
* Every lesson: objectives → explanation with at least one animation/interactive → worked example →
  quick check → key points → quiz (6–10 questions with explanations).
