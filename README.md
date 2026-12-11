# Electronics Online

An interactive course in **analog and digital electronics**, organised into categories and subcategories, with:

- **Lessons** written in plain language, with formulas, worked examples you reveal step by step, quick checks and an end-of-lesson quiz
- **Animations of what happens inside components**: electrons drifting in a wire, a capacitor charging, a PN junction forming its depletion region, a MOSFET channel opening, a flip-flop catching a clock edge, and more
- **Interactive simulators** you can play with: a bench supply and meters, an oscilloscope, gate playgrounds, Karnaugh maps
- **A logic circuit builder** (on the *Tools* page, or `#builder`): drag gates, switches, clocks, flip-flops and displays onto a grid, wire them up and watch the circuit simulate live, with a truth table, the minimal sum of products and a timing view; circuits are saved in the browser and can be exported as JSON
- **A CPU simulator** (on the *Tools* page, or `#cpu`): EO-8, an original 8-bit teaching processor. Write assembly, assemble it and watch every clock cycle move through the datapath, with registers, memory, switches, LEDs, a display, breakpoints, interrupts and example programs
- **An HDL simulator** (on the *Tools* page, or `#hdl`): write a design and a testbench in VHDL or Verilog and run them in the browser, with a waveform viewer, a console and examples in both languages
- **Code in VHDL and Verilog side by side**: every HDL listing has both languages, and the site remembers which one you prefer
- **Guided labs**: step-by-step experiments on a virtual bench, with readings to record, plots and questions
- **Practice sets** that make new problems with fresh numbers every time
- **Timed tests** drawn from the lessons and practice sets, with a score breakdown and history
- **A glossary**, global search, progress tracking (streaks, activity, completion) and a backup / restore of your progress
- **Settings**: light / dark theme, text size, line spacing, an easy-to-read font, reduced motion, animation speed, conventional vs electron current flow, number notation, quiz feedback style, test timer, and more
- **A Content Studio** for adding your own lessons, quizzes, practice sets and tests in the browser, without writing code

Lesson text is original and written for this site. Each lesson points to the chapters of the reference textbooks (Grob, Floyd, Mano, Brown & Vranesic, and others) where the topic is covered in more depth.

## Running it

The site is plain HTML, CSS and JavaScript with no build step and no dependencies.

- **Locally:** open `index.html` in a browser (double-click works), or serve the folder with any static server, for example `python3 -m http.server`, and go to `http://localhost:8000`.
- **GitHub Pages:** in the repository settings choose *Pages → Deploy from a branch*, pick the branch and the root folder. The site works from any sub-path.

Progress, settings and Studio content are saved in the browser's local storage.

## Project layout

```
index.html              page shell; loads the scripts in order
css/main.css            all styles (light and dark themes)
js/core/                namespace and utilities, markdown/formula renderer, settings, UI kit, progress
js/engines/             canvas drawing kit, simulation framework, quiz, lesson and lab engines
js/pages/               the pages: home, courses, lessons, labs, practice, tests, simulators,
                        glossary, progress, settings, about, Content Studio
js/app.js, js/boot.js   router, header and sidebar, search; script loader
content/manifest.js     the list of content files to load
content/curriculum.js   categories, subcategories and planned topics
content/<area>/...      lessons, labs, simulations, exercises and glossary terms, by subject
content/tests/          test definitions
docs/ADDING-CONTENT.md  how to add new material
tools/smoke-test.js     headless browser test of every page
```

## Adding new material

There are two ways:

1. **In the browser — Content Studio** (the **+** button in the header). Write lessons with text, formulas, worked examples, quick checks, key points, tables, figures and any of the simulators; add quiz questions; make practice sets from a problem template; build tests. Your work appears in the course immediately. *Export* turns it into a `.js` file; put that file in `content/custom/` and add its path to `content/manifest.js` to publish it for every visitor.
2. **As files**, for anything, including new simulations, animations and guided labs. Read [docs/ADDING-CONTENT.md](docs/ADDING-CONTENT.md): it describes every lesson block, question type, practice template, the simulation framework and drawing kit, and lab steps.

After changing content, run the check:

```bash
node tools/smoke-test.js
```

It opens every page in headless Chromium (needs Playwright) and reports script errors, broken references and content warnings.

## Stages

The course is being built in stages. The live roadmap is on the site's *About & roadmap* page and in `content/roadmap.js`.

| Stage | Content |
| --- | --- |
| 1 (done) | The whole platform and Content Studio, plus the core lessons. Analog: electricity fundamentals, DC circuits, capacitors and the RC time constant, inductors, AC sine waves, semiconductors, diodes and rectifiers, BJTs, MOSFETs, first op-amp lessons. Digital: number systems, logic gates, Boolean algebra, Karnaugh maps, CMOS gates, multiplexers, decoders, adders, latches, flip-flops, counters |
| 2 (done) | The rest of the analog foundation (sources and meters, network theorems, magnetism, impedance, resonance, filters, transformers, the oscilloscope, special diodes, biasing, JFETs, thyristors, transistor amplifiers) and more digital basics (codes, NAND/NOR logic, gate timing, programmable logic, comparators, shift registers, sequential timing) |
| 3 (done) | Op-amp circuits (summing and difference amplifiers, comparators and Schmitt triggers, integrators, active filters, oscillators, linear and switching regulators), real op-amp limits, differential and instrumentation amplifiers, DACs, ADCs, sensors and measurement |
| 4 (done) | Advanced digital design: Moore and Mealy state machines, the design procedure, ASM charts, state minimisation and assignment, asynchronous circuits and hazards, multilevel synthesis, fast adders and multipliers, fixed and floating point, ROM, SRAM and DRAM, and a drag-and-drop logic circuit builder |
| 5 (done) | Computer design: register transfers, datapaths and ALUs, hardwired and microprogrammed control, a simple processor (EO-8) with a CPU simulator, instruction sets, pipelining, I/O and interrupts, caches and virtual memory. HDL and FPGAs: VHDL and Verilog side by side, testbenches with an in-browser HDL simulator, FPGA architecture, synthesis and timing, clock-domain crossing |
| 6 | Offline install, spaced-repetition review, certificates, more languages, optional accounts |
