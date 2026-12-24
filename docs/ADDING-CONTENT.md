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
every route and reports errors, missing simulations and malformed questions. Name routes to check
only those (`node tools/smoke-test.js lesson-ohms-law lab-ohms-law-lab`); the quiz, formula and
glossary-link checks then cover only the lessons, labs, practice sets and sims you named (add
`glossary` to check the glossary), so "All good." means those routes are clean.

Before committing or deploying new or removed files, also run `node tools/gen-sw.js`. It refreshes the
list of files the site saves for offline use (in `sw.js`), so learners who installed the course get
the new files in their offline copy and are offered an update. Changes show online without it: the
site always asks the server first, and a file missing from the list is saved the first time it loads.

The claude.ai artifact that hosts the course holds at most 512 files, fewer than the repository has.
`node tools/build-dist.js` writes `dist/`, a copy in which each pack is a single file holding its
folder's files in load order (each still runs in its own function, so one file's error does not stop
the rest), with its own `sw.js`. Check it with `SITE_ROOT=dist node tools/smoke-test.js` and publish
`dist/`. Packs must list their files with `EL.include([...], 'folder/')` and may not nest. `dist/` is
not committed: always edit the separate files and build again.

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
  sims/note-room.js      written by tools/note-room.js: the tallest note texts of each sim (do not edit)
  analog/<area>/pack.js  each area's pack lists its own files with EL.include([...], 'folder/')
  digital/<area>/pack.js
  extra/pack.js          Extra Materials: reference tools (the Ohm's law wheel, the resistor color code chart,
                         the engineering calculator) and the entry for the breadboard bench
  extra/sim-multimeter-bench.js   Tools: the multimeter bench (#multimeter), one file listed in the manifest
  extra/components/pack.js        Tools: the component gallery (#components): drawing kit, four parts files
                         (pictures and texts by category), its page and its Extra Materials entry
  analog/breadboard/pack.js       How to use a breadboard: board and solver (EL.bb), guided builds, the bench
                         (#breadboard), the lesson's sims, the lesson with its lab (styles: css/breadboard.css)
  analog/batteries/pack.js       Connecting batteries: drawings and pack solver (EL.batt), five sims, the lesson
                         with its two labs (styles: css/batteries.css)
  calculator/pack.js     Extra Materials: the calculator lessons (the site's engineering calculator)
  tests/tests.js         test definitions
tools/
  smoke-test.js          headless browser check of every route (node tools/smoke-test.js [routes])
  meter-check.js         lists what the multimeter sees in each circuit sim and warns of inconsistent values
  note-room.js           records the room each sim's note needs (writes content/sims/note-room.js);
                         --check lists the sims whose note still grows when their controls are used
  calc-check.js          lists numeric questions without calculator keys and every calc that gives the wrong answer
  us-check.js            lists British spellings and 230 V / 50 Hz examples in learner-facing text (--fix for the safe ones)
  gen-hdl-examples.js    rebuilds the HDL simulator's examples from tools/hdl-examples/
  gen-sw.js              writes the offline file list and version into sw.js
  build-dist.js          builds dist/: the site with each pack in one file, for hosts that limit the file count
  gen-icons.js           redraws the app icons in assets/icons/ from the logo
sw.js                    service worker: the offline copy (used only when served over http(s))
manifest.webmanifest     app name, colors and icons for installing the course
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

Categories (`analog`, `digital`, and `calculator`, which is titled *Extra Materials*) contain subcategories
(e.g. `basics`, `dc-circuits`, `logic`, `reference-tools`). Extra Materials is the place for material that
supports the whole course; its reference tools live in `content/extra/`, its calculator lessons in `content/calculator/`.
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
  objectives: ['Calculate current from voltage and resistance', '...'],   // optional; kept with the lesson but not shown on its page
  references: [
    { book: 'grob', where: 'Chapter 3, Ohm’s Law' },
    { book: 'floyd', where: 'Chapter 3, sections 3-1 to 3-3' },
  ],
  tags: ['resistance', 'current'],
  blocks: [ /* see below */ ],
  quiz: [ /* see section 4 — 6 to 10 questions is a good size */ ],
});
```

Book ids: `grob`, `floyd`, `terrell`, `brown`, `hwang`, `mano`, `merrick`, `kleitz`, `maini`, `sarkar`, `scherz`.

### Block types

| type | fields | what it shows |
|---|---|---|
| `text` | `md` | Markdown text (see below) |
| `formula` | `tex`, `caption`, `where: [['V','voltage in volts'], ...]` | A highlighted display formula with a legend |
| `callout` | `kind` (`tip` `note` `warning` `key` `book` `safety`), `title`, `md` | A colored box |
| `sim` | `id`, `params`, `caption`, `title` | An animation or interactive (section 6) |
| `example` | `title`, `problem`, `steps: [md...]`, `answer`, optional `figure: {svg, caption}`, `solved: {svg, caption}` | Worked example revealed one step at a time; `figure` is drawn with the problem (the circuit as given), `solved` appears with the answer (the circuit with its results), so it does not give the answer away |
| `check` | `question: {...}` | One inline quick-check question with instant feedback |
| `figure` | `svg` (inline SVG string), `caption`, optional `svgNarrow` | A static drawing; `svgNarrow` replaces it on screens under 600 px |
| `steps` | `title`, `items: [{title, md}]` (an item may also be a plain md string) | A numbered process |
| `reveal` | `title`, `md` | Collapsible "dig deeper" section |
| `compare` | `items: [{title, md}, {title, md}]` | Side-by-side comparison |
| `keypoints` | `title`, `items: [md...]` | Summary list (end every lesson with one) |
| `code` | `lang`, `code`, `mark`, `caption` — or `variants`, `caption` | Code listing with syntax highlighting and a Copy button; `variants` puts the same design in several languages behind tabs (see *Code listings* below) |
| `table` | `head: [...]`, `rows: [[...]]`, `caption` | Data table; cells accept inline markdown |
| `keys` | `calc`, `title`, `caption`, `unit` | Calculator keys for the site's engineering calculator, with its screen, a Play button and *Open the calculator* (see *Calculator keys* in section 4) |

### Figures

A `figure` block is an inline SVG string built by a small function at the top of the lesson file or in the
folder's kit. Give a lesson a figure wherever it describes something visual in words: a circuit, a curve
with its regions, a process in stages, a comparison, the circuit of a worked example. A simulator block at
that spot already is the picture.

* Colors only through the theme's CSS variables (`var(--c-ink)`, `var(--c-wire)`, `var(--c-muted)`,
  `var(--c-accent)`, `var(--c-analog)`, `var(--c-digital)`, `var(--c-good)`, `var(--c-bad)` … at the top of
  `css/main.css`), fonts `var(--font-body)` and `var(--font-mono)`, so that the figure follows the light, dark
  and sepia themes. The scope-trace colors belong on a dark scope background only.
* A `viewBox` with a natural `width` of 480–760 px, text of at least 11.5 px, `role="img"` and an `aria-label`.
* Plots are computed from the formula in the function, not sketched. The caption says what to notice.
* Builders that give a folder's figures one look: `EL.dcFigs` (`content/analog/dc/figs.js`: schematics, op-amp,
  panels, plots), `EL.semiKit.fig(width, height,
  ariaLabel)` (`content/analog/semiconductors/kit.js`), `EL.dlogic.svg` (`content/digital/logic/common.js`: gate
  symbols, expressions with overbars, bit cells, waveforms, Karnaugh maps with wrap-around loops),
  `EL.calcFigs`, `EL.extraFigs` and `EL.basics2Figs` (each folder's `figs.js`, built on `EL.dcFigs`),
  `EL.num2Kit.fig`, `EL.mcuKit.fig`, `EL.memKit.fig`, `EL.logic2Kit.fig`, `EL.timingKit.fig`, `EL.dev2Kit.fig`,
  `EL.signalsKit.fig`, `EL.practicalKit.fig`, `EL.basicsFigs`, `EL.acFigs`, `EL.blocksFigs`, `EL.magKit.fig`,
  `EL.convKit.fig`, `EL.arithKit.fig`, `EL.optKit.fig`, `EL.famKit.fig`, `EL.regKit.fig`, `EL.ampKit.fig`,
  `EL.diffKit.fig`, `EL.hdlKit.svg` and `EL.hdlKit.fig`, `EL.archKit.fig` and `EL.archKit.pipeFig` (pipeline
  space-time diagrams from the pipeline model), `EL.rtlKit.fig`, `EL.cpuFigs` (EO-8 figures computed from the
  engine), `EL.oa2Kit.fig`, `EL.oa3Kit.fig`, `EL.powerKit.fig`, `EL.ac2Figs`, `EL.netSvg.fig`, `EL.fsmKit.fig`,
  `EL.hdlsimFigs` (testbench figures drawn from the HDL simulator's own runs), the `.svg` set of `EL.fpgaKit`,
  and the `.svg` helpers of the other kits. Other folders may use a kit through an alias (`content/digital/timing/kit.js` takes
  its helpers from `EL.oa3Kit`): search for the kit's name alone before removing anything from it.
  Use the one of your folder, or add helpers to its kit; a kit may build on one that loads before it
  (`content/manifest.js` gives the pack order).
* A drawing that shows a worked example's results goes in the example's `solved` field, not in a `figure`
  block after it: a block below the example is on the page before the learner has revealed the steps.
* Adding or changing `figure` blocks never touches a learner's review cards; adding a `figure` to an existing
  question does (see below).

### Code listings

```js
{ type: 'code', lang: 'asm', code: 'loop:  ADD R0, R1   ; total\n        JNZ loop', mark: [1] }
{ type: 'code', caption: 'A 4-bit counter.', variants: [
    { lang: 'vhdl', code: '…', mark: [12, 13] },
    { lang: 'verilog', code: '…', mark: [7] },
] }
```

* Syntax highlighting for `vhdl`, `verilog` (also `v`, `sv`), `asm`, `c` (also `cpp`, `arduino`) and `js`;
  other languages are shown plain. Fenced code in markdown (```` ```vhdl ````) is highlighted the same way.
* `mark` highlights whole lines (1-based) — use it to point at the lines the text is talking about.
* `variants` shows one design in several languages behind tabs (put VHDL first). The learner's choice
  is remembered across the site, and every tabbed listing on the page switches with it. An optional
  `label` on a variant overrides the tab text.
* `defaultLang: 'verilog'` on a `variants` block picks the tab shown until the learner has chosen a
  language (without it, the first variant). Once the learner clicks a tab anywhere, their choice wins.
* Assembly highlighting expects: `;` comments, `label:` at the start of a line, mnemonic then
  operands, registers `R0`–`R15`/`SP`/`PC`, immediates `#5`, numbers `12`, `0x1F`, `$1F`, `%1010`,
  directives starting with `.`.
* `EL.highlight(code, lang, {mark})` returns the safe HTML, for sims that show code themselves.
* Code fonts never use ligatures on this site (`<=` must read as `<=`, not `≤`).

### Markdown and formulas

Markdown supports `## headings`, `**bold**`, `*italic*`, `` `code` ``, lists, `> quotes`,
tables (`| a | b |` with a `|---|---|` line), fenced code, `[links](https://…)` and:

* Code that contains a backtick: wrap it in two backticks, ``` ``a `b` c`` ```. One space just inside
  each end is dropped, so ``` `` `default_nettype `` ``` shows `` `default_nettype ``.
* In a table, a `|` inside `[[term|label]]`, inside a code span or inside `$…$` does not start a new
  cell. Write `\|` for a literal `|` anywhere in a row (inside a JavaScript string: `'\\|'`).

* `$...$` inline formula, `$$...$$` display formula.
* `[[key:SHIFT]]` draws one calculator key; `[[keys:SHIFT sin⁻¹ 0.5 =]]` draws a row of keys (a key after
  `SHIFT` or `ALPHA` is drawn as the label printed above its key; numbers are typed digits).
* `[[term]]` or `[[term|label]]` — links to the glossary and shows a pop-up definition.
* `==highlight==`.
* HTML is shown as text, never interpreted: write subscripts as `$C_{in}$`, not `<sub>`.
* `\$` for a literal dollar sign (a plain `$` always starts a formula). Inside a JavaScript string write `'\\$'`.
* Inline markup (formulas, bold, italic) also works in titles of blocks and steps, lesson summaries,
  sim / exercise / test descriptions, subcategory blurbs, and segmented-control labels. Text inside a
  card that is itself a link shows glossary and other links as plain words.

Formula syntax is a small LaTeX subset: `V_{CE}`, `10^{-3}`, `\frac{a}{b}`, `\sqrt{x}`,
`\overline{A+B}` (logic complement), `\text{mA}`, `\operatorname{atan2}`, `a \bmod n`, `\pmod{n}`, Greek letters (`\Omega \mu \pi \tau \theta \omega \Delta \beta`),
`\times \cdot \approx \neq \le \ge \pm \to \angle \infty \parallel \oplus \gg \ll \equiv \dots \quad \qquad`, and
`\color{analog}{...}` / `\color{digital}{...}` / `good` / `bad` / `accent` / `warn` for color,
upright function names `\sin \cos \tan \ln \log \exp \arctan \max \min`, `\lceil \rceil \lfloor \rfloor`, script capitals `\mathcal{R}`,
and `\\` for a line break inside a long display formula (useful on phones).
In a display formula, equations separated by `\quad` or `\qquad` (outside any `{...}`) sit side
by side on wide screens and wrap onto separate lines on phones; a piece with no `=`, `\approx`,
`\le` … in it (such as `\text{for}`) stays with the equation after it.
Single letters are set in italic as variables; a run of letters (`BW`, `GBW`, `kHz`) is read as one upright
word. A few runs are known products of one-letter quantities and are set in italic letter by letter: `RC`,
`LC`, `IR`, `VI`, `CV`, `LI`, `NI`, `jX`, `kT`, and Boolean products of the variable names A–E or W–Z (`AB`,
`ACD`, `WXYZ`). Write any other product as `I \cdot R` or `I R`, and a name that looks like a product as
`\text{AB}`. Write units with `\text{ V}`. `\left( … \right)` (also `[ ]`, `\{ \}`, `| |`, and `.` for no
delimiter) and `\sqrt{…}` grow when they hold a stacked fraction. An unknown command shows in
red and the smoke test reports it.

## 4. Questions (quizzes, quick checks, tests)

Every question has `q` (markdown), and should have `explain` (markdown shown after answering).
Optional: `hint`, `figure` (inline SVG), and for `numeric` and `text` questions `placeholder`, the gray
example in the empty answer box, e.g. `placeholder: '1011 0010'`; a leading "e.g." is dropped. Without
one a text box shows "Type your answer" and a numeric box shows "4.7k or 0.0047", or "number in mA" when
the answer is asked for in a prefixed or non-SI unit (mA, kΩ, dB, %), or "whole number" for a count (no
unit, `tolerance: 0`, an integer answer). Typed answers may use prefixes and the shorthand on parts
("4.7k", "4k7", "2.5 mA", "3e-3"). Text after the number must be a unit (the question's own, another known
unit, a unit spelled out such as "12 volts", or one with rms, pp or dc); anything else ("4.7 kΩzz") is not
read as a number. Plain words are allowed only after a count with no unit ("3 flip-flops"). Numeric answer boxes are half the width of
text ones, so keep a numeric placeholder to about 14 characters. Template exercises take
`placeholder` in `template` too.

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
  Powers of ten and other powers are understood: `1.5e-3`, `1.5 × 10^-3`, `1.5 × 10⁻³`, `2^-23`, `2⁻²³`,
  `10^6`. Hex `0x1F`, binary `0b1010` and octal `0o17` are read as numbers too (any case, `_` allowed
  between digits: `0b1010_0101`, `1_000_000`; commas or spaces between groups of three: `86,400`, `86 400`; a comma anywhere else is read as a decimal comma: `1,5`), so a numeric answer of 31 also accepts `0x1F`. To insist
  on the hex or binary *form*, ask a `text` question. Exact integer answers are shown in full in the
  feedback (65536, not 65540).
* Times in seconds never get a prefix above 1: the feedback and `{x|fmt:s}` show `86,400 s` or
  `6.3 × 10⁹ s`, never `86.4 ks` or `6.3 Gs`; `ms`, `µs`, `ns` and `ps` are kept.
* `text` answers ignore case (unless `caseSensitive: true`) and extra spaces. Answers made only of digits,
  hex letters, x and z (bit strings, codes, hex) also ignore inner spaces, commas and underscores, so
  `1011 0101`, `1011,0101` and `10110101` all match.
* In `match` questions the right-hand side is shown in a drop-down, so formulas there appear as plain text.
* Tests draw from lesson quizzes automatically, so good quizzes make good tests.

### Calculator keys (`calc`)

Any question, generated problem or `keys` lesson block can carry `calc`: the calculation behind its
answer. The site then shows how to key it on its own **engineering calculator**
(`content/extra/sim-eng-calculator.js`), what the screen shows, and, for values with units, the reading
with its prefix. Values are keyed with their metric prefix: `4.7e3` becomes 4.7 SHIFT k. The box has
*Play the keys* and *Open the calculator*, which opens the real calculator with the first step typed in
(a window that floats over the page and is dragged by its bar; its *Menu* panel opens at the right of the
keys, as it does in the embedded calculator wherever the calculator is at least 600 px wide).
*Settings → Calculator keystrokes* hides the boxes on questions. In lesson quizzes, quick checks and
practice the learner can open the keys before answering; in tests they appear only in the review.
The engine is `js/engines/calc.js`.

```js
{ type: 'numeric', q: 'A 12 V supply drives a 4.7 kΩ resistor. What current flows?', answer: 2.553, unit: 'mA',
  calc: '12/4.7e3', explain: '…' }
```

* **One calculation:** a string such as `'12/4.7e3'` or `'1/(2*pi*1e3*100e-9)'`. Write a value with a prefix
  as a power of ten that is a multiple of three (`4.7e3`, `100e-9`): it is keyed 4.7 SHIFT k, 100 SHIFT n.
  Any other power (`1.6e-19`) is keyed with EXP; `4700` is typed as it stands.
* **Steps:** an array, `['2.2e3+4.7e3', '12/Ans']`; `Ans` is the previous result.
* **Options:** `{ steps: [...], angle: 'rad' }`, or a step object
  `{ expr, label, angle: 'deg'|'rad', store: 'A', eng: true|false, unit, round }`.
  The question's unit (the "= 2.553 mA" reading) belongs to the **last** calculated step; give a middle
  step its own `unit: 'Ω'` if its reading helps. `eng: false` hides the reading. Units that take no prefix
  (`%`, `dB`, `°`, bits) get none. `store: 'A'` ends the entry with SHIFT STO A (letters A to F have keys).
* **Whole-number answers** (bits needed, filter order, counter stages): `{ expr: 'log(1000)/log(2)', round: 'up' }`
  (`'up'`, `'down'` or `'nearest'`). The box shows "round up → 10" and the check uses the rounded value;
  `Ans` keeps the unrounded result, as on the calculator.
* **Counts and plain numbers:** the calculator writes every result with a prefix, so 62,464 is `62.464 k` on
  its screen. The box keeps the screen text and adds the plain reading beside it (`62.464 k = 62,464`,
  `990 m = 0.99`) when the answer has no unit or a unit that takes no prefix. Numbers from five digits take
  commas, in "round up →" values too.
* **An answer that stops at a limit** (a saturated op-amp output): work out the ideal value, then end with a
  `run` step, `{ run: 'min(Ans, 13.5)' }` or `{ run: 'max(Ans, -13.5)' }`.
* **A step that begins with a minus sign** (`'-2*Ans'` after another step) is keyed with AC first: right after
  a result the calculator would read `−` as `Ans −`. `Ans` survives AC.
* **Syntax:** `+ - * / ^ ( )`, `pi`, `e`, `i` (complex, keyed j; `3+4i` is fine), `Ans`, variables `A`–`F X Y M`,
  `sqrt cbrt root(n,x) ln log exp pow10 sin cos tan asin acos atan inv sq cube fact abs arg`,
  `par(a,b,…)` (parallel parts, keyed with ∥), `polar(r,θ)` (r∠θ). `x^2`, `x^3`, `x^-1` use the x², x³, x⁻¹
  keys. Angles are in degrees unless `angle: 'rad'`. A complex result shows a + jb with r ∠ θ under it.
* **Anything else the calculator can do:** `{ run: 'sd(9.8k, 10.1k, 10.3k)', label, unit, under: true }`. The
  text is what appears in the calculator's entry line (`10k∥15k`, `4.7k→A`, `divider(12, 10k, 4.7k)`,
  `tau(r, c) = r × c`), and the calculator's own engine works it out, so variables, programs and Ans carry
  on from one `run` step to the next. Functions without a key are shown as *Menu ▸ Functions ▸ name(*.
  `under: true` also shows the small line under the result.
* **Equations:** `{ eqn: [[a1,b1,c1],[a2,b2,c2]], find: 'y' }` (aₙx + bₙy = cₙ; up to 4 unknowns, keyed with
  `simul(`), `{ poly: [a,b,c] }` (quadratic, `quad(`; four values for a cubic; `root: 2` picks x2).
* **Number bases:** `{ base: 'hex', value: '3F', to: 'bin' }` (bin, dec, hex; 0 to FFFFFFFF; `base: 'oct'` to decimal is keyed digit by digit as powers of 8). The number is
  entered with 0x or 0B and read on the result line or in HEX / BIN under it. `{ hex: '7A3+1C9' }` adds or
  subtracts hex numbers. Both work for `text` questions too: the result must match the answer.
* **Keys written out:** `{ keys: '[SHIFT][←ENG]', shows: '0.47 m', label: 'The next larger prefix' }`. `[KEY]`
  is a key (`[SHIFT][π]` is SHIFT then π), `{text}` something to press on the screen or in the Menu,
  anything else typed digits; `shows` is the screen afterward.
* **From code:** ``EL.calc.expr`${V}/${R}` `` writes numbers in a good form for keying (`4.7e-3`, `2.2e6`, `100e3`);
  `EL.calc.n(x)` formats one number. Template exercises need nothing: their `answer` expression is used,
  with the drawn numbers (`calc` in the template overrides it).
* **Checked:** the smoke test fails when a `calc` does not give the question's answer (in the question's
  unit, or in its base unit: `answer: 2.553, unit: 'mA'` accepts a calc giving 0.002553). For complex
  results it also accepts the real or imaginary part, the magnitude or the angle. `node tools/calc-check.js
  [subcategory…]` lists numeric questions and generators that still have no keys (and generators whose
  variants only sometimes have keys). Numeric questions inside guided labs are checked too and counted on
  their own "labs:" line.
* `calc` is commentary for the review deck: adding or changing it never drops a learner's cards.

Keys are written with the label printed on the calculator: a SHIFT function is SHIFT followed by the copper
legend above its key (SHIFT k is the 4 key), so the learner finds it on the keypad. Inline keys in text are
`[[key:SHIFT]]` and `[[keys:4.7 SHIFT k × 2.2 SHIFT m =]]`. Check the result with *Play the keys* in the browser.

**The calculator button on lessons.** A lesson that has a `keys` block, or a quiz or quick-check question that
is numeric or carries `calc`, gets a small calculator icon on its card and a **Calculator** button under its
title (`EL.calc.needed(lesson)`); the button opens the calculator in a floating window (`EL.engcalc.open()`).

### Questions in the review deck

A question a learner gets wrong goes into their review deck (`#review`) and comes back after 1, 3, 7,
14 and then 30 days. The deck stores only where the question came from, and rebuilds it from the
current content each time, so generated questions get fresh numbers. Cards are keyed like this:

* `L:<lessonId>:<i>`: question `i` of a lesson's quiz. Tests draw from lesson quizzes, so a miss in a
  test and a miss in the lesson share one card.
* `T:<testId>:<n>`: a test's own extra question `n`.
* `X:<exerciseId>`: a practice set, or a generated test question with no lesson behind it.

So that learners keep their cards when you edit content:

* Keep lesson, test and exercise ids. A renamed id drops its cards.
* Changing what the learner answers (`q`, `type`, `choices`, `answer`, `items`, `pairs`, `unit`,
  `tolerance`, `exercise`, `figure`) makes it a new question: the old card is dropped, and the review
  page says so in one line. `explain`, `hint`, `solution` and `placeholder` can change freely.
* Adding, removing or reordering other questions in the same list is fine: a card follows its question.

Quick checks inside lessons don't feed the deck.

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

Placeholders: `{name}` (4 significant figures), `{name|fmt:Ω}` (engineering prefix + unit; with `s`,
times of a second or more get no prefix: `86,400 s`, `6.3 × 10⁹ s`), `{name|sig:3}`.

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
      const T = ctx.theme();                    // colors: ink, muted, line, grid, wire, analog, digital, electron, hole,
      c.clear();                                //   pos, neg, field, copper, metal, silicon, ntype, ptype, oxide, glow,
      // draw with g (Canvas 2D) and EL.draw.*  //   trace1-4, high, low, scopeBg, simBg, good, bad, warn, accent, dark (bool)
      ro.set(ctx.fmt(5 / R, 'A'));
      ctx.emit({ R, I: 5 / R });               // tell guided labs the state changed
    });
    ctx.playbar(loop, { reset: () => {} });    // play/pause/step/restart/speed (options below)
    ctx.note('Narration text (markdown) shown under the stage.');
    // The note's box never gets shorter, so the controls under it do not jump: it has the height of the
    // tallest text it has shown, of the texts passed as ctx.note(md, [otherMd]) (a switch's other position)
    // and of the texts recorded by `node tools/note-room.js`, which tries every sim's controls and writes
    // content/sims/note-room.js. Run that tool after adding a sim or changing a sim's note texts.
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
* Re-read `ctx.theme()` inside the draw function so theme switches work. There are three themes: light,
  dark and sepia (warm paper). `T.dark` is true only for dark; sepia counts as light, so take colors from
  the palette (`T.ink`, `T.panel`, `T.simBg` …) rather than writing white or black in, and the drawing
  fits all three. A new `--c-*` color in `css/main.css` needs a value in each theme block.
* Respect `ctx.flow()` (+1 conventional current, −1 electron flow) or use `EL.draw.flow`, which does it for you.
  `EL.draw.flow` moves along the path; when the current can reverse, pass `dir: Math.sign(I)`.
* Animations start paused for learners who chose reduced motion; always draw a meaningful first frame.
* Pointer input: `c.cv.addEventListener('pointerdown', e => { const p = c.pos(e); ... })` (`c.pos` returns drawing coordinates).
* Tools that only change when the learner does something can use `ctx.loop(fn, { autoplay: false })` and call
  `loop.redraw()` after each change.
* `loop.redraw()` runs your draw function at once, before it returns (the loop's own first frame comes
  just after `create` returns). So if the draw function uses the object you return, as in
  `ctx.emit(api.state())`, declare `const api = {…}` before anything in `create` that can call
  `loop.redraw()` (a `set()` or control callback you call during set-up, or a second `ctx.canvas()`
  made after `ctx.loop()`, which redraws paused loops), or you get "Cannot access 'api' before
  initialization".
* `ctx.playbar(loop, {reset, stepDt, restartPauses})`: Restart calls `reset()`, sets `loop.t` to 0 and
  redraws. A running animation keeps running, which suits "press Restart to watch it again". Give
  `restartPauses: true` when Restart should also pause, for a sim whose steps start from a known state
  ("cycle 0, paused"). `stepDt` is the time one Step advances (default 1/15 s).
* `ctx.emit(state)` replaces the state that labs see, so keys from an earlier mode do not linger: emit
  the whole state each time (usually `ctx.emit(api.state())`). A sim that reports only what changed can
  pass `ctx.emit({V}, { merge: true })`. What labs read is the last emitted state with the sim's own
  `state()` on top.
* Control and readout labels may contain a formula: `label: '$V_{CE}$'`.
* `const g = ctx.group('Channel 1')` makes a labeled group; pass `group: g` to `ctx.slider` / `toggle` /
  `select` / `segmented` (or as the fifth argument of `ctx.button`) to put the control in it.
  `readout.label('$V_{pp}$')` changes a readout's label later. Segmented-control buttons carry
  `data-value` (the option's value), so scripts can click `button[data-value="lp"]`.
* Every control returned by `ctx.slider` / `toggle` / `select` / `segmented` has `.set(v)`, which shows
  a value chosen in code (for example from the sim's own `set()`) without calling `onInput` / `onChange`.
* A lab's bench keeps running when it is scrolled off screen; other sims pause until they are visible.

Drawing kit (`EL.draw`): `grid`, `label` (see *Canvas text* below), `fillMono`, `wire`, `dot`, `flow` (moving charges along a
path), `arrow` (`D.arrow(g, x1, y1, x2, y2, {color, width, head, dash})`: four numbers, not two points),
`resistor` (its symbol is four sharp peaks above the line and three valleys below, with rounded corners;
`D.zigzag(g, b, amp)` makes that path for a sim that draws a resistor of its own, so all look alike),
`capacitor`, `inductor`, `diode` (`led`, `zener`), `switch`, `battery`, `acSource`, `currentSource`,
`pot` (a potentiometer: `D.pot(g, x1, y1, x2, y2, {pos, side, ohms, label})`, `pos` 0…1 from the first
terminal; returns the part with `wiper`, the end of its wiper lead; not editable by double-click,
the `voltage-divider` sim adds that itself),
`transistor` (`D.transistor(g, x, y, {type, u, swap, flip, rot, label, on, i, v})`: `type` is `'npn'`, `'pnp'`,
`'nmos'`, `'pmos'`, `'njf'` or `'pjf'`; (x, y) is the end of the base or gate lead and the other two leads end
at (x + 2u, y ∓ 2u) with `u` 20 px unless given, collector or drain on top unless `swap`; returns the lead
ends `{b, c, e}` or `{g, d, s}`; `i: {c, b, e}` gives the amps flowing into each lead, for the multimeter),
`opamp` (op-amp or comparator triangle: `D.opamp(g, x, y, {w, h, flip, vcc, label, supplies})`, where (x, y) is
the middle of the left edge; returns `{inM, inP, out, vPos, vNeg}`),
`ground`, `lamp`, `meterSymbol`, `lcd`, `scope` (oscilloscope screen), `gate` (AND/OR/NOT/NAND/NOR/XOR/XNOR,
returns pin positions), `led`, `levelColor`, `timing` (timing diagrams),
`state` and `transition` (state diagrams: `const A = D.state(g, x, y, {label: 'S_0', sub: 'z = 1', active,
initial: true, double})` returns the bubble; `D.transition(g, A, B, {label: '1/0', bend: 0.2, active})` draws an
arrow between two bubbles, curved when `bend` is set, a self-loop when both are the same bubble, with
`loop` giving its direction in radians), `axes` + `plot`, `roundRect`,
`pathLength`, `pointAt`.

**Symbols or real components.** The learner chooses how circuit diagrams draw their parts: schematic
symbols (the default) or pictures of the real parts (setting `parts`: `'schematic'` or `'real'`). The choice is in
Settings and in a *Symbols | Real* switch in the header of every sim that draws a part. `resistor`, `capacitor`,
`inductor`, `diode` (with `led` and `zener`), `switch`, `battery`, `acSource`, `lamp`, `meterSymbol`, `opamp`,
`pot` (a trimmer) and `transistor` (a small three-legged package seen from above) switch by themselves, between the same terminals, with the same labels and options. Ground, current sources,
gates and `led` stay as they are. Your sim needs no code for this:

* The header switch appears once the sim draws one of those parts, and a paused sim redraws when it changes.
* The pictures of a resistor, capacitor, inductor, diode and switch are drawn 30 % larger than the symbol
  where the terminals leave room, and a `D.label` drawn after a part is moved clear of its picture.
* A real resistor shows the color code of its value. The kit reads the value from `o.ohms` (a number), or else
  from `o.value` or the label ("R1 = 4.7 kΩ", "4k7"). A label with no value gives a plain resistor. A ceramic
  capacitor prints its code ("104") when `o.value` holds a capacitance.
* In real mode a battery becomes a small power source: an upright box with a display that shows the voltage
  (read from `o.volts`, `o.value` or the label, "DC" when there is none) and red + and black − terminals. It needs
  about 50 px along a horizontal wire and 42 px along a vertical one; when the span you give is shorter, the box
  reaches over the wire on each side, so leave room next to it. `flip` swaps the terminals as it swaps the plates.
* A part you draw yourself can follow the choice too: `D.realParts(g)` returns true when real parts are wanted,
  and it also tells the header to show the switch. `D.resistorBands(ohms)` gives `[digit, digit, power of ten]`,
  `D.partValue(text, 'Ω')` reads a value from a label ("4k7", "R1 = 2.2 kΩ"), `D.bandColors` holds the band
  colors, and `D.paintResistor(g, {x1, y1, x2, y2, len}, {bands, tolColor})` paints a banded body.

**Changing a part's value by double-clicking.** In either drawing mode the learner can double-click (or
double-tap) a resistor, a capacitor, an inductor, a power source, an AC source or a current source. It opens
the part's value: a slider over the values the diagram offers, a box to type one ("4.7k", "100n", "9") and,
for a short list, the values as buttons. In real mode a resistor opens the simple form of the resistor
color code chart from Extra Materials instead: the drawing, the value, one column of colors for each band
and a box for a typed value such as "4k7" (a value that needs three digits switches it to five bands).
The chart tool builds both forms: `EL.resistorChart.mount(root, {simple, value, onChange})` in
`content/extra/sim-resistor-colour-chart.js`; the same tool is registered a second time as
`resistor-color-code`, where the first color-code calculator was (Electricity Fundamentals), with
`aliasOf: 'resistor-colour-chart'`. A sim with `aliasOf` is listed under its own category on the Simulators
page but left out of the Tools page, the search and the home page's count. *Apply* moves the sim's own
control, so the sim redraws and its readouts update as if the learner had moved it. The pointer turns into a
hand over a part that can be changed; the first such diagram a learner meets shows a one-time tip. The editor
(`js/engines/parts.js`, `EL.partEditor`) works this out from what your sim draws and the controls it makes:

* Each part the kit draws records where it is (in both drawing modes; the multimeter uses it too). The labels you draw with `D.label` near a part give
  it a name (`R_1`, `C_1`, `L`, `V_S`, `I`) and maybe a value. A capacitor's or inductor's name needs a subscript
  or digits, or is the bare letter (`C_1`, `L2`, `C`); resistor and source names may run on in letters (`Rf`, `Vin`).
* A part is linked to a control whose label names it (`'$R_1$'`, "Resistance R", "Supply V_S"), else to the
  control whose current value matches the part's value, else, when the sim has one part of that kind and one
  control in its unit, to that control. Sliders, selects and segmented controls all work; the picker offers only
  the values the control offers and sets the nearest one.
* A control whose label names two parts ("Ratio R_1/R_2") is never linked to either.
* A part with no control opens a short message that its value is fixed in this diagram.

So that your parts can be edited: make controls with `ctx.slider` / `ctx.select` / `ctx.segmented` (not your own
inputs), put the part's name in the control's label, and label the part on the canvas with the same name or its
value. A slider's `fmt` should show the unit ("4.7 kΩ", "9 V"), as the editor reads it.

**The multimeter bench** (`content/extra/sim-multimeter-bench.js`, sim id `multimeter-bench`, route
`#multimeter`, a card on `#tools`) is a separate tool for learning the instrument itself: a digital and an
analog meter drawn on one canvas inside a shadow root, with its own measurement model. The bench has the
site's colors and starts clear: a part appears beside the meter (and the panel's Display section with it) only
once it is picked under *On the bench*; the meter is dragged about by its case. Its twelve parts are
entries of `PARTS` in that file (a source, a resistance, a capacitance, a junction…) with a branch in
`drawTile`. A three-lead part (the transistor, the MOSFET) lists its `leads`, the `pairs` of leads the
probes can be put on and its conducting junctions `j`; the panel then shows *Probes on* to choose the
pair, and `junctionTest` says what either meter finds across it. It is one
self-contained file listed in `content/manifest.js` after the Extra Materials pack, and does not use the
site meter described next. Params and `set()`: `{meter: 'w60' | 'a20', guide, part, dial}`.

**The multimeter.** Every sim that draws a circuit part also shows a **Meter** button in its header.
It puts a multimeter over the diagram (`js/engines/meter.js`, `EL.multimeter`). Using it:

* **Probes.** The learner drags the red and black probes onto the circuit; they snap to the ends of
  parts and onto wires.
* **Big view.** Double-clicking the meter (double-tap, or Enter) enlarges it, with a dial: OFF, DC
  volts, AC volts, ohms, DC amps, AC amps. A *Probes on* list puts both probes on a part without
  dragging.
* **Moving it.** The meter is dragged by its body, small or enlarged, and can leave the drawing: anywhere
  in the window sideways and up to the top of the page, so that it need not cover the circuit. It stays
  with its sim when the page scrolls. A probe that is not touching the circuit travels with the meter; one
  that is on the circuit stays there and its lead stretches. A probe is dragged by itself wherever the
  meter can go. The sim's frame gets the class `sim-has-meter` (no clipping) while
  the meter is out. The meter stays on the drawing only where a box between the drawing and the sim's
  frame clips its content (`overflow` other than `visible`), and inside a maximized sim it stays in the frame.
* **Jacks and leads.** The meter has three jacks: A, COM and VΩ. Each lead is drawn plugged into its
  jack and lies over the meter; a lead whose probe is higher than the meter's bottom edge goes around
  the meter's side, not across its face. The black lead stays in COM. The red lead is in VΩ, and moves
  to A by itself when the dial is turned to an amps range.
* **Volts** are read between any two points.
* **Amps** need the meter in series. Dropping a probe on one end of a part opens the circuit there and
  puts the other probe on the part's side. Probes across a part in amps mode give a short-circuit
  warning.
* **Clicking a switch.** A switch in a diagram opens and closes at a click when its sim says how:
  `D.switch(g, …, { closed, toggle: () => myToggle.flip() })`. `toggle` should operate the sim's own
  control, so the control and the drawing never disagree: a toggle control has `flip()`, a segmented one
  `pick(value)`; a momentary push button calls what its button calls. Leave `toggle` out for a switch the
  learner does not operate (a transistor drawn as a switch, a relay contact). The pointer turns into a hand
  over a switch that can be clicked.
* **Amps across an open switch.** Dropping a probe on an open switch in amps mode puts one probe on each
  of its ends: the meter bridges the switch and reads the current that flows with the switch closed (the
  drawing itself stays as it is: the lamp in it does not light). Across a closed switch it reads zero and
  says to open the switch. Where the value comes from, in this order:
  1. your sim: `D.switch(g, …, { closed, v, i, iClosed })`, `iClosed` in amps with the sign `i` would have
     (`iacClosed` for AC). Give it whenever the circuit holds a diode, transistor, capacitor, inductor or
     anything the kit does not draw; a settling circuit gives its final value (`V_s / R`).
  2. the meter itself, for a circuit it sees whole that is linear and steady: resistors, lamps, switches,
     fuses, meters and sources of known value. It solves that circuit with the switch closed. It gives no
     reading where its own answer for the open circuit disagrees with a voltage your sim gave (the
     switch's `v`, a wire's `v`), since that shows a part hidden from it.
  The analog circuit builder gives `iClosed` from its own solver (the operating point with that switch
  closed).
* **Ohms** read the resistance of the part between the probes, as if it were lifted out of the circuit
  with the power off.

The meter reads only what the drawing kit records in the latest drawing pass:

* every part drawn with `D.resistor`, `capacitor`, `inductor`, `diode`, `switch`, `battery`,
  `acSource` or `currentSource` (its terminals are the first and second points of the call);
* `D.lamp` and `D.meterSymbol` (their terminals are where their wires meet the circle);
* every `D.wire`, every `D.ground` (0 V), and every `D.label` (to name parts and read printed values).

Wires and part ends are joined into nodes. A part cuts any wire drawn straight through it between its
terminals, so drawing a loop as one wire and painting the parts over it works. A part end that meets no
wire joins the nearest wire up to 8 pixels away, so a lead drawn a little short still connects. For readings, give the
parts the values your sim computes (all optional):

| option | meaning |
|---|---|
| `v` | volts across the part, first point minus second: V(x1, y1) − V(x2, y2) |
| `i` | amps through the part, flowing from the first point to the second |
| `vac`, `iac` | rms volts and amps of an AC part (`v`, `i` are then its DC part; left out, 0) |
| `ohms` | a resistor's or lamp's resistance (also shows its color code in real mode); `Infinity` for an open part. On `D.meterSymbol`, the coil resistance of a movement (`'M'`, `'G'`) |

`D.wire(g, pts, {v})` (and `vac`) gives a wire's potential above 0 V: the ground symbol, or else the
negative terminal of the main supply. Give it only on a wire that is one node. It matters most around
transistors, op-amps and anything the sim draws itself, which the meter cannot see. Where no wire of
yours reaches a node (an op-amp's supply pins, a terminal you paint yourself), `D.meterWire(g, pts, {v})`
records a wire for the meter without drawing anything. A canvas has one 0 V, so if it draws two separate
circuits, give potentials to one of them only.

Anything you paint yourself instead of drawing with the kit is invisible to the meter: it sees a gap
where it sits, and the current through it goes missing. Three helpers record such things without
drawing anything:

* `D.meterPart(g, kind, x1, y1, x2, y2, o)`: a two-terminal part you paint yourself (an ideal EMF drawn
  as a circle, a relay coil, a bulb in a picture). `kind` is `'resistor'`, `'capacitor'`, `'inductor'`,
  `'diode'`, `'switch'`, `'lamp'`, `'fuse'` (`blown: true` opens it; `ohms` if it is not 0 Ω) or `'source'`
  (with `type: 'dc'`, `'ac'` or `'current'`); the options
  are those of the part functions (`v`, `i`, `vac`, `iac`, `ohms`, `closed`, `flip`, `label`).
* `D.meterFace(g, x, y, 'mA', {r, i})` (or `'V'` with `{r, v, i: 0}`): a meter face you paint yourself,
  at its center, with its radius. Its terminals are where its wires meet the circle.
* `D.meterPin(g, x, y, {i})`: a lead of something the meter does not model, such as a transistor, an
  op-amp, a logic chip or a supply rail drawn as a terminal (`+V_CC`), at the point where its wire
  meets it. `i` is the current flowing out of the lead into the wire (negative when it flows into the
  device): for an NPN transistor, `-I_C` at the collector, `-I_B` at the base and `I_E` at the emitter;
  for a `+V_CC` rail, the whole supply current. The meter does not show pins; `tools/meter-check.js`
  adds their currents at the node, so the check covers circuits built round transistors and op-amps.

A stroke that is only for show, such as a glow along the conducting path or a highlight drawn over
parts, would short whatever it crosses. Draw it with `D.wire(g, pts, {overlay: true})`: it looks the
same, but the meter ignores it. A part drawn twice in the same place (a colored copy clipped over it)
counts once.

Some values are filled in for you:

* A battery gives v = `volts` (negative with `flip`). A battery delivering current I out of its + terminal
  (the first point) has i = −I, because inside it the current flows from − to +.
* A current source gives i = `amps`.
* A closed switch is 0 V and an open one 0 A.
* A resistor with a known value gets v from i, or i from v.

A diode's first point is its anode. A time-varying sim gives the present values.

Check a sim with `node tools/meter-check.js <sim-id> [--params '{"key": value}'] [--set '{"key": value}']`
(`--set` calls the sim's `set(patch)` after it starts, for states its params cannot reach, such as a
switch). A sim that paints all its parts itself reports "no probe-able parts (custom drawing)". It lists every part,
the nodes it joins and the values the meter sees, and warns when:

* a part's voltage disagrees with another path between its ends (**KVL**, usually a sign or direction
  mistake);
* a resistor breaks Ohm's law (**OHM**);
* the currents at a node do not add up (**KCL**; give what you paint yourself with `D.meterPart` or
  `D.meterPin`, as above, so its current counts);
* no wire meets an end of a part, or a `D.meterPin` (**LOOSE**);
* a part carries no values (**NODATA**).

#### Canvas text

`D.label(g, text, x, y, {size, color, align, baseline, bold, mono, raw, bg, pad})` draws one line and
returns its width. On the light and sepia themes a color too pale to read on the page (a scope-trace yellow or
cyan) is written darker in the same hue, unless the text stands on something dark such as a scope screen;
text drawn with raw `g.fillText` does not get this, so use `D.label` for colored text. In real-components
mode a label drawn after a battery or AC source is moved clear of its picture. `ctx.fmt` writes values below
femto and from 10¹⁵ up as `1.6 × 10⁻¹⁹ J`. The label reads a small markup:

| you write | you get |
|---|---|
| `V_{CE}`, `V_{out}` | subscript of everything inside the braces |
| `I_C`, `R_1` | subscript of the **one** character after `_` (`V_out` gives V with a subscript o, then "ut") |
| `10^{3}`, `2^{n}` | superscript of everything inside the braces |
| `10^3`, `10^−4` | superscript of the digits (and sign) after `^`; a letter needs braces, `2^{n}` |

* `raw: true` draws the text exactly as written, for names that contain `_` or `^`: `state_idle`,
  `y_reg`, `count_next`, a file name. `D.state`, `D.transition` and timing-diagram signals
  (`{name, values, raw: true}`) pass `raw` on to their labels.
* `D.label` has no overline markup. On the canvas write the bar into the text with a combining
  macron, `'Q\u0304'` (or the character itself, `'Q̄'`), as the digital sims do.
* `mono: true` sets the text in the code font, never with programming ligatures (`<=` stays two
  characters; JetBrains Mono would otherwise draw `<=`, `=>`, `->`, `!=`, `==`, `//` as single symbols).
  Raw `g.fillText` cannot switch ligatures off, so for monospace text drawn without `D.label` use
  `D.fillMono(g, text, x, y)`: it draws like `g.fillText` with the current font, alignment and color,
  and returns the width. For colored text you draw yourself, `D.ink(g, color, x0, x1, y)` gives the color to
  use between (x0, y) and (x1, y): the pale-color rule of `D.label`.
* The digital kit's `K.lbl` draws its `~` overbar over the name only, up to the first space or `_`, so
  `'~PRE = 0'` bars PRE.
* SVG figures built with `EL.fsmKit.svg.text(x, y, text, o)` (also `EL.hdlKit.svg`) read `_x`, `_{…}`
  for subscripts and `~X` or `~{…}` for an overbar (`'~Q_1'` is Q̄₁). Pass `raw: true` to switch that
  off, and `pre: true` to keep runs of spaces (code lines); `EL.hdlKit.svg.mono(x, y, text, o)` does
  both. Any element whose inline style uses `var(--font-mono)` gets no ligatures.

### The logic circuit builder (`logic-builder`)

A drag-and-drop editor and gate-level simulator for digital circuits (folder `content/digital/builder/`,
namespace `EL.builder`). It opens full-width at `#sim-logic-builder` and can be embedded in any lesson
or lab like other sims. The parts palette follows the builder's width: two named columns from 1100 px,
three columns of compact tiles from 640 px (lesson embeds), a wrapping strip above the drawing from 460 px.
A guided lab whose bench is a circuit builder (logic or analog) gets a wider bench column on desktop.

#### Embedding in a lesson

```js
{ type: 'sim', id: 'logic-builder', params: { preset: 'sr-latch-nor', height: 380 }, caption: 'Set and reset the latch.' }
```

| param | default | meaning |
|---|---|---|
| `preset` | `''` | id of a preset to load (`'empty'` = blank grid). See *Presets* below. |
| `circuit` | `null` | a circuit (object or JSON string, format below) to load instead of a preset. Invalid input falls back to the starter circuit with a note; it never throws. |
| `palette` | all parts | restrict the parts palette, e.g. `['AND', 'OR', 'NOT', 'SWITCH', 'LED']` (an array or a comma-separated string; aliases such as `INPUT`, `D`, `JK`, `T`, `7SEG` work). |
| `readOnly` | `false` | no palette, inspector or editing; switches, buttons and the clock controls still work. |
| `height` | auto | canvas height in px (min 220). Auto: 400–560 depending on width. |
| `panels` | `['truth', 'timing']` | analysis panels to show; `[]` or `false` hides them. |
| `speed` | `'normal'` | `'slow'` (4 gate delays/s, wave fronts visible), `'normal'` (24/s) or `'fast'` (240/s). |

Only the full-page builder (`#sim-logic-builder` with no `preset`/`circuit` param) keeps an autosave
(`localStorage` key `el-builder-autosave`) and named saves (`el-builder-saves`). Embedded copies work
in memory only; their *Open this circuit in the full builder page* button hands the current circuit to the full page
(`el-builder-handoff`), where Undo brings back the user's previous work.

#### state() — what labs can check

| key | example | notes |
|---|---|---|
| `parts`, `wires`, `gates`, `flipflops` | `6`, `6`, `2`, `0` | counts |
| `types` | `{SWITCH: 2, XOR: 1, AND: 1, LED: 2}` | part count per type |
| `inputs` | `{A: 1, B: 0}` | switches and buttons by label (0/1) |
| `outputs` | `{S: 1, C: 0}` | LEDs by label (0, 1 or `null` = unknown) |
| `clocks`, `hex` | `{CLK: 0}`, `{count: 'A'}` | clock levels; hex displays (digit or `null`) |
| `inputOrder`, `outputOrder` | `['A', 'B', 'Cin']` | labels sorted as in the truth table: alphabetical, numbered names high to low (D3 D2 D1 D0); first = MSB |
| `truth` | `{S: '01101001', Cout: '00010111'}` | combinational circuits with ≤ 6 inputs: one character per row 0 … 2ⁿ−1 (`X` = unknown, `~` = never settles); `{}` for sequential circuits |
| `sop` | `{C: 'AB', Cout: 'B·Cin + A·Cin + A·B'}` | minimal sum of products (≤ 4 inputs) as text; `'` marks a complement, `·` separates names longer than one letter |
| `sequential` | `true` | has a flip-flop, a clock or a feedback loop |
| `trace` | `{Q1: '01100110', Q0: '10101010'}` | sequential circuits with a clock: every LED (and hex display, one hex digit) after each of the next 8 rising edges of the first clock, starting from reset (all flip-flops 0) with the switches as they are now. Computed on a copy, so it does not disturb the live circuit. |
| `drivers` | `{Q0: {id, type, pin, label}}` | what each LED's input is wired to, by LED label (`null` = nothing) |
| `clocked` | `2` | flip-flops whose CLK input is wired to a clock |
| `oscillating`, `settled` | `false`, `true` | some gate output keeps changing with no input change / no events pending |
| `running`, `edges` | `true`, `12` | clock running; rising edges of the first clock since the last reset |
| `preset`, `speed`, `t` | `'half-adder'`, `'normal'`, `523` | current preset id (or `null`), speed, simulated time in gate delays |

#### set(patch)

`{preset: 'full-adder'}`, `{circuit: {...}}` (undoable), `{inputs: {A: 1, Cin: 0}}` (settles at once),
`{reset: true}` (flip-flops to 0, clock low, `edges` to 0), `{running: false}`, `{step: true}` or
`{step: 3}` (that many clock pulses, at most 64, settled; pauses the clock), `{speed: 'slow'}`, `{fit: true}`.
Several keys may be combined; they apply in the order preset → circuit → speed → reset → inputs →
running → step.

#### Checking a circuit in a lab

```js
sim: { id: 'logic-builder', params: { preset: 'empty' } },
steps: [
  { title: 'Wire the half adder', md: '…',
    check: (s) => !!s.truth && s.truth.S === '0110' && s.truth.C === '0001',
    apply: { circuit: HALF_ADDER } },                        // "Do it for me" loads a finished circuit
  { title: 'Bit 0 toggles', md: '…',
    check: (s) => !!s.trace && s.trace.Q0 === '10101010',
    apply: { circuit: COUNTER_BIT0 } },
  { title: 'Reset and three pulses', md: '…',
    check: (s) => s.edges === 3 && s.outputs.Q1 === 1 && s.outputs.Q0 === 1,
    apply: { reset: true, step: 3 } },
]
```

Check behavior, not wiring: compare `truth` (combinational) or `trace` (sequential) strings, and
tell the student which labels to use — the checks find signals by label. Switch labels default to
A, B, C …, LEDs to Y, Z, X …, clocks to CLK; students rename them in the inspector's *Signal name* field.
A step that is checked while inputs are still open cannot compare values, because they are unknown:
check the wiring there instead, with `drivers` and `clocked`.
See `content/digital/builder/labs.js` (`build-full-adder-lab`, `build-counter-lab`) for complete
examples.

#### Circuit JSON (version 1)

```json
{ "v": 1, "name": "Half adder",
  "parts": [
    {"id": "A",  "type": "SWITCH", "x": 4,  "y": 4,  "label": "A", "value": 0},
    {"id": "B",  "type": "SWITCH", "x": 4,  "y": 15, "label": "B"},
    {"id": "x1", "type": "XOR",    "x": 16, "y": 4},
    {"id": "a1", "type": "AND",    "x": 16, "y": 13, "inputs": 2},
    {"id": "S",  "type": "LED",    "x": 30, "y": 5,  "label": "S"},
    {"id": "C",  "type": "LED",    "x": 30, "y": 14, "label": "C"}
  ],
  "wires": [
    {"from": "A", "to": "x1.in0"}, {"from": "B", "to": "x1.in1"},
    {"from": "A", "to": "a1.in0"}, {"from": "B", "to": "a1.in1"},
    {"from": "x1.out", "to": "S.in"}, {"from": "a1.out", "to": "C.in"}
  ] }
```

- `x`, `y`: grid units of 10 px (top-left of the part); optional `rot` 0–3 (90° steps clockwise).
- Part types and pins (inputs → outputs):
  `SWITCH`, `BUTTON` (momentary), `CONST` (`value` 0/1) → `out`;
  `CLOCK` (`period` in gate delays, even, default 24 = 1 Hz at normal speed) → `out`;
  `AND OR NAND NOR XOR XNOR` (`inputs` 2–4) `in0 … in3` → `out`; `NOT`, `BUF` `in0` → `out`;
  `DFF` `D, CLK`; `JKFF` `J, CLK, K`; `TFF` `T, CLK` → `Q, nQ` (add `"reset": true` for an
  asynchronous, active-high `R` input); `LED` `in`; `HEX` `b3 b2 b1 b0`; `SEG7` `a … g`;
  `NOTE` (`text`, no pins).
- A wire goes from an output to an input, written `"partId.pin"`; a bare `"partId"` means the part's
  first output. An output may feed many inputs; an input takes one wire.
- Labels (≤ 12 characters, no spaces; `__proto__` is refused as an id or label) name the signals. Display formatting is automatic: one to three letters
  followed by a number, or a capital followed by `in`/`out`, get a subscript (D0 → D₀, Cin → C_in), and a
  leading `~` draws an overbar (`~Q`). Keep labels plain so that `state()` keys stay simple.
- Inside a feedback loop the gate listed first is evaluated first at power-up, which fixes the state
  a latch wakes up in.
- `EL.builder.validate(input)` returns `{ok, circuit, errors, warnings}`: unknown types, bad ids and
  dangling wires are dropped with a warning; only unreadable input fails.

#### Public API

- `EL.builder.addPreset(id, {title, description, group, circuit})` — adds (or replaces) a preset; it
  appears in the builder's *Presets* menu under `group` and can be loaded with `params.preset`.
  A pack that loads **before** the builder pack can queue presets instead:
  `(EL.builderQueue = EL.builderQueue || []).push([id, def])`.
- `EL.builder.presets` — read-only list `[{id, title, description, group}]`;
  `EL.builder.getPreset(id)` — a copy including the circuit.
- `EL.builder.validate`, `analyze(circuit)` (inputs, outputs, truth, sop; `analyse` is kept as an alias), `trace(circuit, n)`,
  `createSim(circuit)` — usable without the UI, e.g. to check a circuit in an exercise.

Built-in presets: `half-adder`, `full-adder`, `mux-2to1`, `decoder-2to4`, `majority-voter`,
`sr-latch-nor`, `gated-d-latch`, `counter-2bit`, `ring-oscillator`, `moore-110-detector`,
`ripple-counter-hex` (plus `empty`).

#### Simulation model (for writing text about it)

Every gate and flip-flop has a delay of one gate delay τ; values are 0, 1 or unknown (an unconnected
input and whatever it feeds). Flip-flops act on the rising clock edge, sampling their inputs as they
were just before it. A flip-flop that holds unknown (it was clocked with an input open) restarts at 0
after an edit once all its inputs are wired. A gate output that keeps changing long after the last input change is flagged as
oscillating (warning color), and the simulator caps the work per frame so a runaway circuit never
freezes the page.

### The analog circuit builder (`analog-builder`)

A drag-and-drop schematic editor with a live circuit simulator, an oscilloscope and a Bode plot (folder
`content/analog/builder/`, namespace `EL.analogBuilder`). It opens full-width at `#circuits` (and
`#sim-analog-builder`) and can be embedded in any lesson or lab like other sims. The site's multimeter
works on it in Symbols and Real modes. Source values typed in the inspector are limited (a part's param may
carry `max`: 1 kV and 10 A for sources); circuit files and `set()` patches are not.

Files, in load order (`pack.js`): `engine.js` (the solver, `EL.analogSim`; no DOM), `circuit.js` (format,
part library, netlist, presets API; no DOM), `edit.js` (editing operations; no DOM), `runner.js` (the
simulation driver; no DOM), `presets.js` (34 examples), `parts-draw.js`, `scope.js`,
`sim-analog-builder.js` (the UI), `labs.js`. The first five also load in node, which is how
`node tools/analog-sim-check.js` tests them.

#### Embedding in a lesson

```js
{ type: 'sim', id: 'analog-builder', params: { preset: 'rc-low-pass', height: 400 }, caption: 'Change the frequency and compare the traces.' }
```

In a lesson use `height: 400` (430 for an example with three scope probes): anything shorter cuts off the
oscilloscope's read-out rows at lesson width. One builder block per lesson is plenty, under a short
"Build it yourself" heading just before the key points.

| param | default | meaning |
|---|---|---|
| `preset` | `''` | id of an example to load (`'empty'` = blank grid). See *Presets* below. An unknown id loads the starter circuit (`led-resistor`) with a note. |
| `circuit` | `null` | a circuit (object or JSON string, format below) to load instead of a preset. Invalid input falls back to the starter circuit with a note; it never throws. |
| `palette` | all parts | restrict the parts palette, e.g. `['VDC', 'R', 'LED', 'GND', 'VM']` (an array or a comma-separated string of part types). |
| `readOnly` | `false` | no palette, inspector or editing; switches, push buttons, pot sliders, the run controls and the instruments still work. |
| `height` | auto | canvas height in px (min 240). |
| `panels` | `['scope', 'bode']` | instruments to show beside the canvas; `[]` or `false` hides them. |
| `speed` | `''` (auto) | circuit seconds shown per second of real time, e.g. `0.001`; `'auto'` picks one from the circuit (real time for slow circuits, about two periods per second for fast ones). |

Only the full-page builder (`#circuits` with no `preset`/`circuit` param) keeps an autosave
(`localStorage` key `el-circuits-autosave`) and named saves (`el-circuits-saves`). Embedded copies work
in memory only; their *Open in builder* button hands the current circuit to the full page
(`el-circuits-handoff`), where Undo brings back the user's previous work.

#### state() — what labs can check

| key | example | notes |
|---|---|---|
| `parts`, `wires` | `5`, `4` | counts |
| `types` | `{VDC: 1, R: 2, VM: 1, GND: 1}` | part count per type |
| `kinds` | `{V1: 'VDC', R1: 'R'}` | type of each part by id |
| `values` | `{V1: 12, R1: 10000, C1: 1e-7}` | main value of each part in SI units (Ω, F, H, V, A) |
| `freq` | `{V1: 1000}` | frequency of each AC source or signal generator, Hz |
| `v`, `i`, `p` | `{R2: 3.837}`, `{R2: 0.000816}`, `{R2: 0.00313}` | voltage across, current through and power in each part right now (V, A, W) |
| `nodes` | `{'0': 0, n1: 12, n2: 3.837}` | node voltages |
| `meters` | `{VM1: {value: 3.837, mean: 3.837, rms: 3.837, steady: true, unit: 'V'}}` | voltmeter and ammeter parts by id; `mean` and `rms` are taken over the last periods, `steady` is false while the reading still moves |
| `scope` | `{out: {vpp: 1.693, mean: 0, rms: 0.599, freq: 1000, last: 0.21}}` | one entry per trace, keyed by probe label (or part id for *Show on scope*); `freq` is `null` when no period is found |
| `bode` | `{ok: true, source: 'V1', probe: 'out', f3db: [1591], peakDb: 0, peakF: 10}` | the small-signal sweep from the first source to the chosen probe; `f3db` lists the −3 dB frequencies; `null` when there is no probe or source |
| `switches`, `pots` | `{S1: true, S2: 0}`, `{P1: 0.5}` | switch and push button closed (changeover: 0 or 1); wiper position 0–1 |
| `info` | `{Q1: {region: 'active', vbe: 0.66, vce: 5.6, ic: 0.0013}}` | operating point of transistors, diodes, op-amps (`state: 'linear'` or saturated), comparators and the 555 |
| `ok` | `true` | the circuit solved; `false` when it is empty or cannot be solved |
| `errors`, `warnings` | `[]`, `['over-limit']` | problem codes: `empty`, `singular`, `no-convergence`, `runaway` (errors); `no-dc-path`, `over-limit`, `breakdown`, `loose-wire`, `shorted-source`, `lag` (warnings), among others. A missing ground symbol is only a note in the status line, not a warning |
| `open` | `0` | pins connected to nothing |
| `running`, `t`, `speed` | `true`, `0.0124`, `'auto'` | run state, simulated time in seconds, speed setting |
| `tab`, `tdiv` | `'scope'`, `'auto'` | instrument tab (`'scope'` or `'bode'`) and the scope's time per division (seconds or `'auto'`) |
| `preset`, `selected` | `'voltage-divider'`, `['R1']` | current example id (or `null` once edited from a file) and the selected part ids |

#### set(patch)

`{preset: 'ce-amplifier'}`, `{circuit: {...}}` (undoable), `{values: {R1: 22000}}` or
`{values: {V1: {value: 2, freq: 5000}, LED1: {color: 'blue'}}}` (any inspector field; bad values are
ignored), `{switches: {S1: true}}` (changeover: `0`/`1`; push button: pressed while `true`),
`{pots: {P1: 0.25}}`, `{speed: 0.001}` or `{speed: 'auto'}`, `{tdiv: 0.0005}` or `{tdiv: 'auto'}`,
`{reset: true}` (time back to 0, capacitors discharged), `{running: false}`, `{tab: 'bode'}`,
`{select: ['R1']}`, `{fit: true}`. Several keys may be combined; they apply in the order preset →
circuit → values → switches → pots → speed → tdiv → reset → running → tab → select → fit.

#### Checking a circuit in a lab

```js
sim: { id: 'analog-builder', params: { preset: 'empty' } },
steps: [
  { title: 'Build the divider', md: '…',
    check: (s) => s.ok && s.types.R === 2 && s.types.VM === 1 && Math.abs(s.meters.VM1.value - 3.84) < 0.1,
    apply: { circuit: DIVIDER } },                              // "Do it for me" loads a finished circuit
  { title: 'Too much current', md: '…', latch: true,
    check: (s) => s.warnings.includes('over-limit'),
    apply: { values: { R1: 100 } } },
  { title: 'Read the cut-off', md: '…',
    check: (s) => s.tab === 'bode' && !!s.bode && s.bode.ok,
    apply: [{ values: { R2: 100000 } }, { tab: 'bode' }],
    record: [{ key: 'f3', label: '−3 dB frequency', unit: 'kHz', expect: 90, tolerance: 0.15 }] },
]
```

Check what the circuit does (meter readings, `scope` figures, `bode.f3db`, warnings), not how it is
wired, and tell the student which names to use: parts are numbered as they are placed (R1, R2, V1, VM1 …)
and probes are named by their label. Readings settle over a few periods, so compare with a tolerance.
See `content/analog/builder/labs.js` (`build-divider-lab`, `scope-rc-lab`, `led-resistor-lab`,
`inverting-amp-lab`) for complete examples.

#### Circuit JSON (version 1)

```json
{ "v": 1, "name": "Voltage divider",
  "parts": [
    {"id": "V1",  "type": "VDC", "x": 6,  "y": 6,  "rot": 1, "value": 12},
    {"id": "R1",  "type": "R",   "x": 14, "y": 4,  "rot": 1, "value": 10000},
    {"id": "R2",  "type": "R",   "x": 14, "y": 8,  "rot": 1, "value": 4700},
    {"id": "VM1", "type": "VM",  "x": 20, "y": 8,  "rot": 1},
    {"id": "G1",  "type": "GND", "x": 6,  "y": 12}
  ],
  "wires": [
    [[6, 6], [6, 4], [14, 4]],
    [[6, 10], [6, 12], [14, 12]],
    [[14, 8], [20, 8]],
    [[14, 12], [20, 12]]
  ] }
```

- `x`, `y`: the grid point (20 px squares) of the part's **first pin** (for `NE555`, `XFMR` and `NOTE`:
  its top-left corner); `rot` 0–3 quarter turns clockwise (0 = the part runs to the right from its first
  pin); `flip: true` mirrors it before turning (for op-amps and comparators the two inputs swap).
  A two-pin part is 4 squares long.
- Optional per part: `scope: 'v'` or `'i'` (show its voltage or current on the oscilloscope),
  `labelFlip: true` (name and value on the other side). Optional per circuit: `speed` (circuit seconds
  per second) and `tdiv` (scope time per division, seconds).
- `id`: letters, digits or `_`, at most 12 characters, unique. Display formatting is automatic
  (R1 → R₁).
- Wires are paths of horizontal and vertical pieces through grid points. **Connection rule:** things
  that share a point are joined (pin on pin, wire end on pin, corner on corner); a pin, corner or wire
  end that lies on the middle of a wire joins it (the editor draws a dot there); two wires that merely
  cross are not joined. Every `GND` is the same node, 0 V.
- Values are plain SI numbers (ohms, farads, henries, volts, amperes, hertz). Anything left out or
  unreadable takes its default. Limits: 300 parts, 800 wires.
- Part types, pins and values (defaults in brackets):
  - Sources: `VDC` battery `p, n` (`value` 9 V); `VAC` sine source `p, n` (`value` 10 V peak, `freq`
    60 Hz, `offset`, `phase`); `VSIG` signal generator `p, n` (`wave` sine/square/triangle/saw, `value`
    1 V peak, `freq` 1000 Hz, `offset`, `duty`, `phase`); `IDC` current source `a, b` (`value` 1 mA,
    leaves by `b`); `RAIL` supply flag `p` (`value` 9 V, a source from that point to ground); `GND` `p`.
  - Passive: `R` `a, b` (`value` 1 kΩ, `rating` 0.25 W); `POT` `a, w, b` (`value` 10 kΩ, `pos` 0–1);
    `C` `a, b` (`value` 1 µF); `L` `a, b` (`value` 10 mH, `rs` winding resistance); `SW` `a, b`
    (`closed`); `SW2` changeover `com, a, b` (`pos` 0/1); `PB` push button `a, b`; `LAMP` `a, b`
    (`volts` 6, `watts` 0.6); `XFMR` transformer `p1, p2, s1, s2` (`ratio` 10, `lp` 1 H).
  - Semiconductors: `D` `a, k` (`model` silicon/rectifier/germanium); `SCHOTTKY` `a, k`; `ZENER` `a, k`
    (`value` 5.1 V); `LED` `a, k` (`color` red/yellow/green/blue/white); `NPN`, `PNP` `c, b, e` (`bf`
    100); `NMOS`, `PMOS` `d, g, s` (`vt` 2 V, `k` 0.1 A/V²); `NJF`, `PJF` `d, g, s` (`idss` 8 mA, `vp`
    4 V).
  - ICs: `OPAMP` `inp, inn, out` (`vpos` 15, `vneg` −15, `model` general/rail/ideal; the supplies are
    values, not pins); `COMP` comparator `inp, inn, out` (`vpos` 5, `vneg` 0); `NE555` `gnd, trig, out,
    reset, ctrl, thr, dis, vcc`.
  - Instruments: `VM` voltmeter `p, n` (in parallel); `AM` ammeter `p, n` (in series); `PROBE` scope
    probe `p` (`label`, up to four traces); `NOTE` (`text`, no pins).
- `EL.analogBuilder.validate(input)` returns `{ok, circuit, errors, warnings}`: unknown types, bad ids,
  bad numbers and broken wires are dropped or repaired with a warning; only input that cannot be read
  as a circuit fails. It never throws. Imported files go through it field by field; no learner text is
  ever run as code or inserted as HTML.

#### Public API

- `EL.analogBuilder.addPreset(id, {title, description, group, circuit})` — adds (or replaces) an
  example; it appears in the builder's *Examples* menu under `group` and can be loaded with
  `params.preset`. A pack that loads **before** the builder pack can queue examples instead:
  `(EL.analogBuilderQueue = EL.analogBuilderQueue || []).push([id, def])`.
- `EL.analogBuilder.presets` — read-only list `[{id, title, description, group}]`;
  `EL.analogBuilder.getPreset(id)` — a copy including the circuit.
- `EL.analogBuilder.presetHelpers` — short constructors (`R`, `C`, `VDC`, `GND`, `OPAMP`, `w` …) used by
  `presets.js` to write a circuit compactly.
- `EL.analogBuilder.validate`, `netlist(circuit)` (→ `{elements, ground, pinNode, wireNode, nodes,
  probes, open, dangling, junctions}`), `TYPES`, `pins(part)`, `bbox(part)`, `valueText(part)`,
  `createRunner()` (the simulation driver the UI uses), `timing(circuit)`, `bode(circuit, …)` — usable
  without the UI, e.g. to check a circuit in an exercise. The solver itself is `EL.analogSim`
  (`create({elements}, {ground})`, `dc()`, `advance(dt)`, `ac(…)`; see the header of `engine.js`).

Built-in presets (34, plus `empty`):
*Basics* `ohms-law`, `voltage-divider`, `loaded-divider`, `series-parallel`, `wheatstone`,
`current-divider`; *Capacitors and inductors* `rc-charge`, `rc-low-pass`, `rc-high-pass`, `rl-rise`,
`rlc-ringing`, `parallel-resonance`; *Diodes* `led-resistor`, `half-wave`, `bridge-rectifier`,
`zener-regulator`, `clipper`; *Transistors* `bjt-switch`, `ce-amplifier`, `emitter-follower`,
`mosfet-switch`, `astable`; *Op-amps* `inverting-amp`, `non-inverting-amp`, `follower`, `summing-amp`,
`integrator`, `comparator`, `schmitt-trigger`, `relaxation-osc`, `wien-bridge`, `sallen-key`; *Timers*
`555-astable`, `555-monostable`.

#### Simulation model (for writing text about it)

The builder solves the circuit by modified nodal analysis: a DC operating point first, then a transient
simulation in small time steps (trapezoidal, with the step shortened around fast edges), so capacitors
charge, inductors ring and oscillators start up as on a bench. Diodes, LEDs and Zeners follow the
exponential diode law (a red LED drops about 1.8 V, a silicon diode about 0.65 V); BJTs use the
Ebers–Moll model with a fixed β; MOSFETs and JFETs the square-law model. The op-amp has a large but
finite gain, a 1 MHz gain-bandwidth product and an output that saturates about 1.5 V inside its supplies
(±13.5 V on ±15 V); its supplies are values of the part, not pins. The comparator has a push-pull
output; the 555 is modeled by its two comparators, latch and discharge transistor. Wires and switches
are ideal, a battery has no internal resistance, and parts have no tolerance, noise or temperature
drift. The Bode plot is a small-signal sweep around the operating point from the first source to the
chosen probe, so it shows the linear response and not clipping. Parts never burn out: the builder
warns instead (`over-limit` when a resistor passes its power rating, an LED 30 mA or a lamp far more than
its rated power; `breakdown` for a diode reversed across too much voltage). The simulator caps the work per
frame, so a large or fast circuit slows down (`lag`) instead of freezing the page. With the
*current flow* setting on *electron*, the moving charges are drawn the other way; with reduced motion
they are not animated, and readings still update.

### The CPU simulator (`cpu-sim`) and the EO-8 processor

Folder: `content/digital/cpu/`. Namespace: `EL.cpu`.

The pack loads in this order: engine, programs, sim-cpu, sims-concepts, the two lessons, labs, exercises, glossary.

- `engine.js` holds the ISA, the two-pass assembler, the disassembler and the machine model. It has no DOM, so it also runs in node.
- `programs.js` holds the 11 example programs.
- `sim-cpu.js` is the tool (UI only; it calls the engine).

EO-8 is an original teaching processor. It is not Mano's, Hwang's or Brown's.

#### Machine

- **Data and memory:** 8-bit data and 8-bit addresses, with 256 bytes of von Neumann memory (code and data share it).
- **Registers:**
  - R0–R3, PC, IR (the first byte), MDR (the second byte or the data);
  - SP starts at F0, grows down and points at the last item pushed;
  - flags N, Z, C, V, plus IE (interrupt enable).
- **Memory-mapped I/O:**
  - F0 `SW`: read the 8 switches (a write to F0 is ignored);
  - F1 `LEDS`: 8 LEDs;
  - F2 `DISP`: 2-digit hex display;
  - FF `VEC`: interrupt vector, holding the handler address.
- **Reset** sets PC = 00, SP = F0 and clears the registers, flags and IE. Memory is kept.
- **Multi-cycle control.** Every instruction starts with the same fetch: `IR ← M[PC], PC ← PC+1`. Decode then reads the second byte into MDR if there is one. Execute takes 0–2 more steps.

#### Instruction set (36 mnemonics; aliases BZ/BNZ/BLO/BHS = BEQ/BNE/BCS/BCC)

Fields: `dd` = destination, `ss` = source, `aa` = address register, `rr` = register, `n` = constant, `a` = address, `r` = signed branch offset.

| Form | Encoding | Bytes | Cycles | RTL |
|---|---|---|---|---|
| `op Rd, Rs` (MOV ADD ADC SUB CMP AND OR XOR, ooo = 0–7) | `1ooo ddss` | 1 | 3 | Rd ← Rd op Rs |
| `LD Rd, #n` / `op Rd, #n` (ooo = 000 is LD #) | `011o oodd`, n | 2 | 3 | Rd ← n / Rd op n |
| `INC DEC NOT SHL SHR ASR ROL ROR Rd` (uuu = 0–7) | `010u uudd` | 1 | 3 | Rd ← f(Rd); ROL and ROR rotate the 8 bits of Rd, not through carry (C gets the bit that moved around) |
| `LD Rd, [Ra]` | `0010 ddaa` | 1 | 3 | Rd ← M[Ra] |
| `ST Rs, [Ra]` | `0011 ssaa` | 1 | 3 | M[Ra] ← Rs |
| `LD Rd, a` | `0001 00dd`, a | 2 | 3 | Rd ← M[a] |
| `ST Rs, a` | `0001 01ss`, a | 2 | 3 | M[a] ← Rs |
| `PUSH Rs` | `0001 10ss` | 1 | 4 | SP ← SP−1; M[SP] ← Rs |
| `POP Rd` | `0001 11dd` | 1 | 3 | Rd ← M[SP]; SP ← SP+1 |
| `HLT` / `NOP` | `00` / `01` | 1 | 2 | stop / nothing |
| `RET` | `02` | 1 | 3 | PC ← M[SP]; SP ← SP+1 |
| `RETI` | `03` | 1 | 4 | F ← M[SP]; SP+1; PC ← M[SP]; SP+1 |
| `EI` / `DI` | `04` / `05` | 1 | 3 | IE ← 1 / 0 |
| `JMP a` | `06`, a | 2 | 3 | PC ← a |
| `CALL a` | `07`, a | 2 | 4 | SP ← SP−1; M[SP] ← PC; PC ← a |
| `Bcc r` | `0000 1ffc`, r | 2 | 3 taken / 2 not | if cc: PC ← PC + r |

**Branches:**
- Codes: 08 BEQ (Z=1), 09 BNE, 0A BCS (C=1), 0B BCC, 0C BMI (N=1), 0D BPL, 0E BVS (V=1), 0F BVC.
- Offset r = target − (address of the branch + 2), modulo 256. The range is −128..+127.

**Flags:**

| Operations | Flags changed | Notes |
|---|---|---|
| ADD, ADC | N Z C V | C = carry out |
| SUB, CMP | N Z C V | C = borrow (1 when Rd < operand, unsigned) |
| AND, OR, XOR, NOT | N Z | C and V are cleared |
| INC, DEC | N Z V | C is unchanged |
| Shifts and rotates | N Z C | C = the bit shifted out; V is cleared |
| Data transfers | none | |

**Interrupts (optional, implemented).**
- **Request:** the IRQ button or `set({irq:true})` raises a request. It is taken at an instruction boundary when IE = 1, even after HLT; `RETI` then continues with the instruction after the HLT.
- **Entry sequence**, 4 cycles:
  1. SP−1;
  2. M[SP] ← PC, then SP−1;
  3. M[SP] ← F, where the flag byte is `000 IE N Z C V`, and IE ← 0;
  4. PC ← M[FF].
- **Return:** the handler ends with `RETI`, which pops F and then PC.
- **Example:** the `interrupt` example program.

**Verified encodings.** ADD R2,#20 = 66 14 · SUB R1,R3 = B7 · LD R3,[R1] = 2D · ST R0,0x80 = 14 80 · PUSH R2 = 1A · POP R2 = 1E · CALL 0x40 = 07 40 · RET = 02 · INC R1 = 41 · CMP R0,#10 = 70 0A · MOV R1,R0 = 84 · BNE back 4 = 09 FC.

#### Assembler syntax

- **Lines:** `label:` optional, then a mnemonic and operands separated by commas; `;` starts a comment. Case-insensitive.
- **Registers:** `R0`–`R3`.
- **Constants:** `#5`, `#0x1F`, `#$1F`, `#1Fh`, `#%1010`, `#0b1010`, `#'A'` (any printable character, a space included). `MOV Rd, #n` is accepted for `LD Rd, #n`. Labels and built-in names can be used as constants (`#list`).
- **Addresses:** a number or a label without `#`. `[R1]` is register-indirect. There is no indexed form: `[R1+2]` is reported with a suggestion.
- **Directives:**
  - `.org a`
  - `.byte v, v, …` (also `.db`; a quoted string gives one byte per character: `.byte "Hi"`)
  - `.fill n, v` (also `.space n`)
  - `.equ NAME, v` (also `NAME = v`)
- **Built-in names:** `SW`, `LEDS`, `DISP`, `VEC`.
- **Two passes.** Pass 1 builds the symbol table; pass 2 encodes. Branch offsets wrap modulo 256, so every address is in reach of a branch.
- **Errors** carry a line number and a reason, for example:
  - unknown mnemonic (with a "did you mean"),
  - undefined label,
  - value out of range,
  - wrong operand kind,
  - overlapping `.org`,
  - a label that is a register or mnemonic name.
- **Engine API:**
  - `C.assemble(src)` returns `{ok, errors[{line,msg}], bytes[256], used, listing[{line,addr,bytes,src,label}], symbols, lineAddr, addrLine, size}`.
  - `C.disasm(mem, addr)` returns `{addr,size,bytes,mn,ops,text}`.
  - `C.machine()` returns a machine with `peek / clock / step / reset / load / atBoundary`.
  - `C.run(srcOrAsm, {maxCycles, switches, irqAt})` returns the machine.

The tool never runs learner text as JavaScript. It is parsed by the assembler, and all displayed text is escaped.

#### The tool (kind `tool`, category digital, subcategory computer)

Routes: `#cpu` opens the full page; `#sim-cpu-sim` also works.

**Params** (defaults in parentheses):
- `program`: an example id, or assembly text. ['', which restores the last browser autosave or uses `count`]
- `source`: assembly text; it takes precedence over `program`.
- `panels`: any of `code`, `datapath`, `registers`, `memory`, `io`, in any order. [all] Aliases: `editor` / `listing` → code, `regs`, `mem`.
- `height`: datapath canvas height in px. [auto]
- `mode`: `'cycle'` | `'instruction'`. This is what Run advances per tick. ['cycle']
- `speed`: Hz, snapped to 0.5 1 2 4 10 30 100 500 2000. [2]
- `autorun` [false]
- `examples`: true/false shows the Examples menu. [shown with code, or on the full page]
- `breakpoints`: an array of addresses.

**Example programs** (11):
- count, add, sum-array, multiply, shift-multiply, find-max, copy-block, subroutine, switches, fibonacci, interrupt.

**Saving:** the program autosaves in localStorage. The *Programs* dialog on the full page has named saves, open, and .asm download.

**`state()` keys:**
- **Registers and flags:** `pc, ir, mdr, sp, regs{R0..R3}, flags{N,Z,C,V}, ie`.
- **Counters:** `cycles, instructions, cpi`.
- **Next micro-step:**
  - `phase` is the next micro-step's phase: fetch, decode, execute, memory, interrupt, or halted.
  - `step` is that step's label and `rtl` its RTL.
  - `lastRtl` and `lastPhase` describe the step just done.
  - `atBoundary, insAddr, mnemonic` locate the current instruction.
- **Run state:** `halted, running, irq`.
- **I/O:** `out` (LEDs), `display`, `switches`.
- **Memory:** `mem` (256-byte copy), `lastRead, lastWrite`.
- **Program:** `errors` (count), `assembled, dirty, size`, and `program` (an example id or `'custom'`).
- **Settings:** `breakpoints, mode, speed`.

**`set()` keys**, applied in this order:
1. `program` (an example id or source text) and `source`;
2. `mode`, `speed`, `breakpoints`, `switches` (a 0–255 byte);
3. `reset`;
4. `regs{R0..}`, `pc`, `mem{addr: byte}`;
5. `irq`;
6. `clock` (n cycles), `step` (n instructions), `finish` (true, or a cycle limit; it stops at breakpoints);
7. `pause`, `run`, `running`.

Every change calls `ctx.emit`.

**Keyboard:**
- Ctrl+Enter assembles; Tab in the editor indents.
- Buttons, tabs and selects are native controls.
- Listing rows can be focused: Enter or Space toggles a breakpoint.
- Memory bytes can be changed with the Address/value form.

**Theme:** colors come from `ctx.theme()` and CSS variables, and the tool redraws when settings change.

**Width:** checked at 1360 and 1024 px. Below about 640 px it uses a vertical datapath layout.

#### Embedding in a lesson

```js
{ type: 'sim', id: 'cpu-sim', params: { program: 'add', panels: ['datapath', 'registers'], mode: 'cycle' } }
{ type: 'sim', id: 'cpu-sim', params: { program: 'subroutine', panels: ['code', 'registers', 'memory'], mode: 'instruction' } }
```

A compact embed hides the file dialog and shows an "Open in simulator" button. That button hands the current program to `#cpu`.

#### Concept sims (sims-concepts.js)

| id | kind | state() keys | set() |
|---|---|---|---|
| `instruction-cycle` | animation | program, phase, rtl, pc, ir, mdr, regs{R0,R1}, cycles, instructions, halted | program ('load-add-store', 'countdown', 'registers'), reset, step:n (cycles) |
| `cpi-timing` | interactive | program, tMem, tAlu, tDec, n, cycles, cpi, tSingle, tMulti, slowest, timeSingle, timeMulti, speedup | program (add, sum-array, multiply, shift-multiply, fibonacci, subroutine), tMem, tAlu, tDec |
| `addressing-modes` | interactive | mode, a, r2, ea, operand, accesses, r2After, pointer | mode (immediate, register, direct, indirect, regind, autoinc, indexed, relative), a (0–63), r2 (0–63) |
| `stack-call` | animation | program, pc, sp, regs{R0,R1}, depth, stack[], instructions, halted, next, display, leds | program ('nested', 'recursion'), reset, step:n (instructions) |

### The HDL simulator (`hdl-sim`)

Folder: `content/digital/hdlsim/` · namespace `EL.hdl` · sim id **`hdl-sim`** (kind `tool`, category
`digital`, subcategory `hdl-fpga`). The `#hdl` route opens it as a full page.

A VHDL / Verilog editor and simulator that runs entirely in the browser. Learner code is lexed and
parsed by hand-written recursive-descent parsers, elaborated into one common model and run by an
event-driven kernel with delta cycles. **Learner text is never evaluated as JavaScript** and is
always escaped (`EL.highlight`, `textContent`) when shown.

#### Files (load order in `pack.js`)

| File | What it holds |
|---|---|
| `hdl-core.js` | `HdlError`, 4-state values `{a,b,u}` (up to 32 bits), the kernel `H.simulate`, waveform history and formatting (`H.textAt`, `H.numAt`, `H.valueAt`, `H.defaultRadix`), `H.verilogRandom` (IEEE 1364 `$random`) |
| `hdl-elab.js` | elaborator: hierarchy, types, expressions, processes → kernel instructions; `H.build(files, lang)`, `H.run(files, lang, {limit})` |
| `hdl-verilog.js` | Verilog lexer + parser (and the shared `TokenStream`) |
| `hdl-vhdl.js` | VHDL lexer + parser |
| `hdl-examples.js` | example library, **generated** by `node tools/gen-hdl-examples.js` from `tools/hdl-examples/<id>/{design.vhd,tb.vhd,design.v,tb.v}`: edit the sources and regenerate; never edit this file by hand |
| `sim-hdl-sim.js` | the tool UI (editor, waveform canvas, console) |
| `sim-testbench-anatomy.js` | animation `testbench-anatomy` for the lesson |
| `lesson-testbenches.js`, `labs.js`, `exercises.js`, `glossary.js` | course content |

Node use (tests): load the first five files with `vm.runInThisContext` after defining a global `EL = {}`;
`H.run([{name:'design', text}, {name:'tb', text}], 'vhdl'|'verilog', {limit: ps})` returns
`{ok, errors[], warnings[], model, run:{endTime(ps), reason, messages[{t,text,sev,fail}], failures, error}}`.

#### Embedding

Lesson block:

```js
{ type: 'sim', id: 'hdl-sim', params: { example: 'counter4', lang: 'vhdl', panels: ['wave', 'console'] },
  caption: '…' }
```

Lab (state is read on every emit and every 400 ms):

```js
sim: { id: 'hdl-sim', params: { example: 'buggy', lang: 'vhdl', autorun: false } },
steps: [{ check: (s) => s.ran && s.ok && !s.stale && s.failures === 0,
          apply: { code: { vhdl: FIXED_VHDL, verilog: FIXED_V }, run: true }, … }]
```

Give `code` / `tb` as `{vhdl, verilog}` so “Do it for me” works in whichever language the learner
picked. Inside a lab and whenever `code`/`tb` params are given, nothing is saved to localStorage.

#### Params

| Param | Default | Meaning |
|---|---|---|
| `example` | `null` | example id (list below); with none given, an embed shows `counter4` and the full page shows the example used last |
| `lang` | `'vhdl'` | `'vhdl'`, `'verilog'` or `'both'` (side-by-side read-only view of both, waveform of one) |
| `code`, `tb` | `null` | replace the design / testbench: a string (for `lang`) or `{vhdl, verilog}` |
| `time` | example’s | run length in ns (max 1,000,000) |
| `panels` | `['editor','wave','console']` | any subset, as array or `'wave console'` |
| `height` | `0` | editor height in px (0 = automatic) |
| `autorun` | `true` | run once on load |
| `signals` | `null` | list of signal names to show (default: all top-level signals + a `dut` group) |

Full page (`#hdl` / `#sim-hdl-sim`) with no params restores the last example, language and the
learner’s edited code per `example|lang` (localStorage key `el-hdlsim-v1`); *Reset example* (click twice
when edited) brings back the original.

#### `state()` keys

`example, lang, layout ('edit'|'both'), edited, designEdited, tbEdited, stale` (editor differs from the
last run), `code, tb` (current language), `time` (ns), `ran, ok` (built and ran without a run-time
error), `errors` (count), `errorList` (“Design line 7: …”), `errorLines`, `messages` (“120 ns: text”),
`messageText`, `failures`, `failTimes` (ns), `simTime` (ns at the end), `reason`
(`finish|stop|failure|limit|idle|error`), `signals` (full names, e.g. `count`, `dut.cnt`), `values`
(name → text at the end), `cursor` (ns or null), `cursorValues`, `radix` (name → radix set by the
learner), `open` (expanded group paths), `zoom` ([t0, t1] ns or null) and functions
`value(name, tNs?, radix?)` → text, `num(name, tNs?, signed?)` → number or NaN if any bit is unknown,
`changes(name, radix?)` → `[{t, v, n}]`, one per time step at which the shown value changed.
Signal names are case-insensitive for VHDL.

#### `set()` keys

`example`, `lang` (`vhdl|verilog|both`), `layout` (`edit|both`), `tab` (`design|tb`), `code`, `tb`
(string or `{vhdl, verilog}`), `reset` (original code of the current language), `time` (ns),
`signals`, `open` (group path or list, e.g. `'dut'`), `run` (true), `radix` (string for all vectors,
or `{name: 'bin'|'hex'|'unsigned'|'signed'}`), `cursor` (ns), `zoom` ([a, b] ns). Changing code, time,
example or language re-runs. Every change calls `ctx.emit(state())`.

#### Examples (each in VHDL and Verilog, same signal names)

`gates` (AND and OR, 50 ns) · `mux4` (self-checking, 100) · `adder4` (exhaustive, 512 vectors,
5200) · `dff` (sync reset, 100) · `counter4` (enable, wrap, checker, 260) · `shift4` (120) · `fsm`
(101 detector, enum states, 200) · `blinker` (generic/parameter HALF, 250) · `buggy` (decade counter that
compares with 10 — fix: 9; 300) · `swap` (signals vs variables / blocking vs non-blocking, 80) ·
`tristate` (shared bus, Z and X, 60).

#### Language subset

**VHDL (2008 flavor):** `library/use` (ieee.std_logic_1164, numeric_std, std.env), entity with
generics and ports (`in/out/inout/buffer`), architectures, signals, constants, variables, enum types,
subtypes, integer ranges; types `std_logic/std_ulogic(_vector)`, `unsigned/signed`, `bit(_vector)`,
`boolean`, `integer/natural/positive`, `character`, `string` (constants/messages), `time`.
Concurrent: assignments with `after`, `when … else`, `with … select`, processes (sensitivity list,
`all`, or `wait`), component and `entity work.x` instances with port/generic maps (`entity work.x(arch)` picks one of several architectures; without a name the last one written is used), concurrent assert.
Sequential: `if/elsif`, `case` (with `|`, ranges, `others`), `for`/`while`/plain loops with
`exit`/`next`, `wait for/until/on`, `wait`, `null`, `report`, `assert … report … severity`,
`std.env.stop/finish`, `transport` delays. Operators: logic, relational, `+ - * / mod
rem abs **`, `&`, shifts `sll srl sla sra rol ror` (`sla`/`sra` not on `std_logic_vector`), aggregates (`others =>`, ranges such as `(7 downto 4 => '1', others => '0')`), qualified expressions (`unsigned'("1010")`), slices. Functions:
`rising_edge/falling_edge`, `to_unsigned/to_signed/to_integer/resize/shift_left/right/rotate_*`,
`std_logic_vector()`, `unsigned()`, `to_string`, `to_hstring`; attributes `'event 'last_value
'length 'range 'reverse_range 'high 'low 'left 'right 'image 'pos 'val 'succ 'pred`.
Not supported (friendly error with line): `generate`, functions, procedures, packages, records,
array types/memories, files, access types, aliases, shared variables, block, configuration, real,
user physical types, `reject`, `'value`, character literals in string concatenation (write `" "`, not `' '`), the weak values `'L' 'H' 'W'` and the don't-care `'-'` (an error, never silently remapped). A unit that uses `std_logic` without `library ieee; use ieee.std_logic_1164.all;` above it is an error, as in a real tool.

**Verilog (2001 + a little SystemVerilog):** `` `timescale ``, modules with ANSI or non-ANSI ports,
`parameter/localparam`, `#(.N(…))` overrides, `wire/reg/integer` (scalar or `[m:n]` up to 32 bits,
`signed`), `logic`, declaration initializers, `assign` (with delay), `wire #d` net delays, `always` (`@(…)`, `@*`, posedge/
negedge, `always_comb/always_ff`), `initial`, `begin/end`, `if`, `case/casez/casex`, `for`, `while`,
`repeat`, `forever`, `#delay`, `@event`, `wait(…)`, blocking and non-blocking (with intra-assignment
delay on `<=`), gate primitives (`and or not nand nor xor xnor buf`), named or
ordered instance connections, all operators incl. reduction, `=== !==`, shifts, `?:`, concatenation
and replication. System tasks: `$display $write $strobe $monitor $monitoroff $finish $stop $time
$stime $realtime $random [(seed)] $urandom $urandom_range $signed $unsigned $error $warning $info
$fatal $timeformat $printtimescale $bits`; `$dump*` are accepted and ignored (the waveform is always
recorded). Not supported: `generate/genvar`, functions, tasks, memories (`reg [7:0] m [0:15]`),
`real/time` variables, `fork/join`, `disable`, named events, `defparam`, UDPs, `specify`, gate delays,
`wand/wor`, `bufif/notif` primitives, vectors wider than 32 bits.

#### Limits

1000 delta cycles per time step (then “oscillation” error with the signals involved), 200,000
activations per step, 1,000,000 instructions per activation without a wait (“loop without a wait”),
30 M instructions per run, 400,000 waveform changes, ~2 s wall clock, 5000 console lines.

#### Known, intentional differences from ghdl / iverilog

* Verilog `%t` prints in ns; VHDL `time'image` prints `5 ns` (ghdl prints fs). Enum `'image` is lower case.
* ghdl’s numeric_std “metavalue detected” warnings are not printed.
* Same-time messages can print in a different order, and `%t` / `$time` are padded differently.
* Otherwise every example in both languages (22 runs), the lesson listings and several thousand
  generated expression and statement cases give the same values and console output as ghdl 4.1 and
  iverilog 12 (rechecked in the Stage 9 review); `$random` / `$random(seed)` give the same numbers as
  iverilog 12.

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
A plot's fitted slope takes its unit from the "(unit)" at the end of the two axis labels ("mA/V");
`slopeUnit` in `plot` overrides it.

`apply` is the patch that *Do it for me* passes to the sim's `set()` (the smoke test uses it too). When
the order of changes matters, give an array of patches; they are applied one after another:
`apply: [{ en: 1, d: 1 }, { en: 0 }, { d: 0 }]` closes a latch before d falls.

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

A learner who reaches the `pass` mark (in %) can open a certificate for the test
(`#certificate-<testId>`): their name, the test `title`, their best passing score and its date, and
the topics covered (the titles of the subcategories or lessons in `sources`). It is shaped like a US Letter
landscape page on screen, prints on one such page or saves as a PNG of the same shape, and says that it records self-study and is not an accredited
qualification. Each attempt stores whether it passed, so raising `pass` later does not take away a
certificate already earned.

When a test is submitted, its questions and the learner's answers are saved (`js/core/answers.js`),
and the date of the attempt on the test's page opens them again (`#attempt-<testId>-<time>`). Only
the newest five attempts of each test are kept. Like review cards (§4), a saved question is stored
as where it came from (`L:`, `T:` or `X:` key) with its signature, and generated questions with the
seed that rebuilds the same numbers, so the same rules apply when you edit content: keep ids, and
expect a question you change to show as "changed since you took the test" in older attempts.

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
* **US English and US wall power.** Spell the American way (color, behavior, analyze, center, meter,
  math) and use American terms: ground (not earth), outlet (not socket), hot / neutral / ground,
  GFCI, flashlight, counterclockwise, "line voltage" or "the power line" (not "the mains"). Household
  examples use **120 V RMS at 60 Hz** (peak about 170 V, period 16.7 ms, full-wave ripple at 120 Hz;
  240 V only for large appliances), and large numbers take commas (10,000 Ω). Mention 230 V / 50 Hz
  only as what is used elsewhere. `node tools/us-check.js <files or folders>` lists British spellings
  and 230 V / 50 Hz examples in the text a learner reads; `--fix` rewrites the safe spellings and
  leaves the rest for you. It never touches ids, routes or file names: those keep their original
  spelling (`resistor-colour-chart`, `state-minimisation`) because progress and links use them. A
  glossary term respelled the US way keeps the old spelling in `aliases`.
* Every lesson: a one-line summary → explanation with at least one animation/interactive → worked example →
  quick check → key points → quiz (6–10 questions with explanations).

## 11. Extending the app

New features can plug into the shared pages without editing them.

* **Hooks.** `EL.ext.add(name, fn)` adds a hook; hooks run in the order added, and one that throws is
  logged and skipped.

  | hook | called with | where |
  |---|---|---|
  | `home` | `(view)` | home page, after the stats row |
  | `progress` | `(view)` | My progress page, after the stats row |
  | `prefs` | `(form, {sec, tog, seg})` | the settings form (Settings page and gear drawer); `sec(title, ...elements)` adds a section |
  | `testResult` | `(box, {test, score, total, pct, pass, time})` | test results page |
  | `menu` | `(items)`: `[route, label, icon]` entries, change the array in place | sidebar and phone menu |
  | `drawerLinks` | `(footer, close)` | footer of the gear settings drawer |
  | `progressExport` / `progressImport` | `(backup)` | add or restore your own field in the progress backup; on import, `backup.merged` is true when the built-in stores were merged rather than replaced, so merge your field too |
  | `progressReset` | `()` | "Reset all progress" |

* **Pages and routes.** `EL.pages.name = (view, arg) => { … }` serves `#name`. For `#name-<arg>`, push
  `'name'` onto `EL.router.prefixes`. `EL.router.titles.name` sets the tab title, and
  `EL.router.groups.name = 'tests'` highlights a header item.
* **Icons.** `EL.icons.name = '<path …/>'` (24 × 24, stroked) makes `EL.icon('name')` available.
* **Settings.** Add a default with `EL.settings.DEFAULTS.key = value` (and `EL.settings.OPTIONS.key`
  for a segmented control); read it with `EL.settings.get(key)`.
* **Question results.** Every graded question emits
  `EL.on('question', ({q, correct, source}) => …)`. `source` says where it came from:
  `{kind: 'lesson-quiz', lesson, i}`, `{kind: 'test', test, lesson, i}`, `{kind: 'test', test, tq}`,
  `{kind: 'practice', exercise}`; generated questions also carry `exercise`. The review deck
  (`js/core/review.js`) is built on this.
* **Files.** `EL.ui.download(filename, textOrBlob, mime)` saves a file. Inside the Claude artifact
  viewer it goes through the viewer, which asks the learner to confirm. There, only common types
  (png, jpg, svg, txt, json, md, csv, html, pdf, zip) can be saved.
* **Learner data on several devices** (`js/core/sync.js`, `js/core/transfer.js`). Progress, the
  review deck, settings and Content Studio work move between devices in three ways, all built on
  one merge:
  * `EL.sync.snapshot()` returns a plain-JSON copy of what this browser has learned;
    `EL.sync.mergeIn(snapshot)` merges a copy from elsewhere and returns
    `{changed, stores, news, before, after}`. The merge never removes anything that is newer than a
    deletion or reset, gives the same result in either direction, and changes nothing when run
    twice. The rules for each store are listed at the top of `js/core/sync.js`;
    `EL.sync.merge.progress(a, b)` and its siblings are the pure functions.
  * **Claude account sync.** Inside the claude.ai artifact viewer, a signed-in learner can turn on
    sync (*Settings → Sync with your Claude account*). Each store is one private document under
    `data/users/<id>/` (`progress`, `review`, `settings`, `studio`, `answers`, `meta`), at most
    200 KiB each. Saved test answers keep themselves under 150 KB.
    `EL.sync.isOn()`, `EL.sync.state()` and `EL.sync.syncNow()` are there for other modules. Sync
    needs the artifact's `db` and `user` capabilities; learners with view-only access can't write,
    so the course tells them to ask for Contributor access or use a transfer code.
  * **Transfer codes** leave saved test answers out, to stay short (backup files keep them).
    `await EL.transfer.encode(snapshot)` gives a code (`EO1-…`, compressed,
    with a CRC-32), `await EL.transfer.decode(text)` reads one back, and `EL.transfer.makeDialog()` /
    `enterDialog()` open the two dialogs. When the course is served from a web address, the QR code
    links to `#transfer-<code>`, which offers to add the progress on the device that scans it.
    `EL.qr.svg(text, opts)` (`js/core/qr.js`) draws any QR code.
  * **Settings.** Keys listed in `EL.settings.DEVICE` (theme, text size, spacing, sidebar, motion)
    stay on each device. For the others, `EL.settings.times()` records when each was changed, and
    the newer change wins; `EL.settings.take(values, times)` takes merged values in.
  * **Studio.** Saving or deleting Studio work emits `EL.on('studio', store)`; deletions are kept as
    tombstones for 60 days so they also reach other devices.

  A new feature that stores learner data has two choices: make it mergeable (each item carries the
  time it changed, and deletions leave a dated tombstone), add it to the snapshot and merge in
  `js/core/sync.js` and add tests; or keep it on the device. Saved circuits and programs in the
  Tools page simulators stay on the device for this reason: without tombstones, a deleted save
  would come back from another device.

