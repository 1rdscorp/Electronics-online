# Electronics Online

An interactive course in **analog and digital electronics**, organized into categories and subcategories, with a third track, **Extra Materials**, that holds an interactive Ohm’s law wheel, a resistor color code chart and the site’s own programmable **engineering calculator** with lessons on using it for electronics, and:

- **Lessons** written in plain language, with formulas, worked examples you reveal step by step, quick checks and an end-of-lesson quiz
- **Animations of what happens inside components**: electrons drifting in a wire, a capacitor charging, a PN junction forming its depletion region, a MOSFET channel opening, a flip-flop catching a clock edge, and more
- **Interactive simulators** you can play with: a bench supply and meters, an oscilloscope, gate playgrounds, Karnaugh maps. Circuit diagrams can show schematic symbols or real components (color-banded resistors, disc and electrolytic capacitors, small power sources with a voltage display, bulbs, meters): switch with *Symbols | Real* at the top of a diagram or in Settings. In real mode, double-click a resistor to change its value with a color-code picker, or a power source to change its voltage or current. Press *Meter* to bring a multimeter to any circuit: drag its red and black probes onto parts or wires, and double-click it to turn the dial between DC and AC volts, ohms and DC and AC amps (in series)
- **A logic circuit builder** (on the *Tools* page, or `#builder`): drag gates, switches, clocks, flip-flops and displays onto a grid, wire them up and watch the circuit simulate live, with a truth table, the minimal sum of products and a timing view; circuits are saved in the browser and can be exported as JSON
- **A CPU simulator** (on the *Tools* page, or `#cpu`): EO-8, an original 8-bit teaching processor. Write assembly, assemble it and watch every clock cycle move through the datapath, with registers, memory, switches, LEDs, a display, breakpoints, interrupts and example programs
- **A multimeter bench** (on the *Tools* page, or `#multimeter`): a digital handheld and an analog multimeter to practice on. Turn the dial, put the red lead in the right jack, touch the probes to a battery, an outlet, a resistor, an LED, a Zener diode, a transistor, a MOSFET, a capacitor or a thermocouple, and read the display or the needle. *Explain the parts* turns the drawing into a labeled diagram of the meter.
- **A breadboard bench** (on the *Tools* page, or `#breadboard`; its lesson *How to use a breadboard* is in the Analog track): a virtual breadboard that runs what is built on it. Push in parts and jumpers, switch on the power, measure any hole, follow guided builds or repair faulty boards.
- **A component gallery** (on the *Tools* page, or `#components`): electronic components as real parts and as circuit symbols, sorted into categories; click one to read what it does, where it is used and how to recognize it.
- **An HDL simulator** (on the *Tools* page, or `#hdl`): write a design and a testbench in VHDL or Verilog and run them in the browser, with a waveform viewer, a console and examples in both languages
- **Code in VHDL and Verilog side by side**: every HDL listing has both languages, and the site remembers which one you prefer
- **Guided labs**: step-by-step experiments on a virtual bench, with readings to record, plots and questions
- **A battery lesson built around two classroom worksheets** (*Connecting batteries*, in Electricity Fundamentals): drag a meter’s leads along a chain of batteries, fill in self-checking tables, move the ground, sort allowed from dangerous connections, and wire packs on a battery bench (`#sim-battery-wiring`) that finds circulating currents.
- **Bench and hardware skills**: electrical safety and grounding, breadboards, soldering and PCBs, bench supplies, function generators and frequency counters, protection from transients, heat sinks, the 555 timer, logic families and interfacing, fault-finding with a logic probe, pulser and current tracer, and microcontrollers with their timers, serial buses, keypads and displays
- **Practice sets** that make new problems with fresh numbers every time
- **Calculator keystrokes for the engineering calculator**: practice problems, quiz and test questions show how to key each calculation on the site’s own calculator, with every value entered with its metric prefix (4.7 SHIFT k, 100 SHIFT n), what the screen shows, and the reading with its unit; *Play the keys* steps through them on an animated screen, and *Open the calculator* opens the real calculator with the calculation typed in. Lessons that have calculations show a small calculator icon in the lesson lists and a **Calculator** button under their title, which opens the calculator in a window that floats over the lesson. The calculator lessons in *Extra Materials* teach it for electronics: the screen and keys, entering calculations, prefixes with engineering and scientific notation, memory, variables and programs, logs and angles, complex impedance, equations, number bases, and statistics, sums and calculus
- **An Ohm’s law wheel** (in *Extra Materials*, and on the *Tools* page): the twelve formulas that link voltage, current, resistance and power. Type any two values to get the other two, or click a slice for its formula, a plain explanation and a worked example you can change
- **A resistor color code chart** (in *Extra Materials*, on the *Tools* page, and in *Electricity Fundamentals* where the first color-code calculator was): a color code calculator for 3 to 6 bands with the whole chart in view. Double-clicking a resistor in a diagram drawn with real components opens a simple form of it; it shows the tolerance range, E-series and RKM code, and sets the bands from a typed value
- **An engineering calculator** (in *Extra Materials*, and on the *Tools* page): a programmable calculator for electronics. Enter values with their prefix (a number, then SHIFT and the digit key under the prefix; on a keyboard, tap Shift and press the digit, or type the letter: `4.7k`, `100n`), read results with a prefix or in engineering, scientific or plain notation, and step between prefixes with ENG. The keys cover trig, logs, complex numbers (`3+4j`, `10∠30`), the parallel operator and decibels, with letter keys A to F for stored values (SHIFT STO) and hex digits. Only the calculator is on screen; two small buttons on it switch between light and dark (it starts light, whatever the site theme) and open *Menu*: a history tape, variables, constants, the function list (E-series values, bit logic, simultaneous equations and quadratics, statistics, sums, integrals, a solver), help, and programs, which are your own named formulas of one or more steps, such as `divider(vin, r1, r2)`
- **Timed tests** drawn from the lessons and practice sets, with a score breakdown and history; select the date of any of your last five attempts to see its questions again with your answers and the right ones
- **A review deck**: questions you miss in quizzes, tests and practice come back after 1, 3, 7, 14 and 30 days until you know them, with fresh numbers for calculated problems
- **Certificates** for passed tests, with your name, score and the topics covered, to print on US Letter paper or save as an image (a record of self-study, not an accredited qualification)
- **Offline use**: served from a web address, the course can be installed as an app and keeps working without a connection
- **A glossary**, global search, progress tracking (streaks, activity, completion) and a backup / restore of your progress
- **Settings**: light, dark or sepia theme, text size, line spacing, page width (fit big screens, with lesson contents in a side rail; a reading column; or full width), an easy-to-read font, reduced motion, animation speed, conventional vs electron current flow, number notation, calculator keystrokes (shown or hidden), schematic symbols or real components in circuit diagrams, quiz feedback style, test timer, and more
- **A Content Studio** for adding your own lessons, quizzes, practice sets and tests in the browser, without writing code

Lesson text is original and written for this site. Each lesson points to the chapters of the reference textbooks (Grob, Floyd, Mano, Brown & Vranesic, Kleitz, Maini, Scherz and others) where the topic is covered in more depth.

## Running it

The site is plain HTML, CSS and JavaScript with no build step and no dependencies.

- **Locally:** open `index.html` in a browser (double-click works), or serve the folder with any static server, for example `python3 -m http.server`, and go to `http://localhost:8000`.
- **GitHub Pages:** in the repository settings choose *Pages → Deploy from a branch*, pick the branch and the root folder. The site works from any sub-path.

Progress, settings, the review deck and Studio content are saved in the browser's local storage. To use them on another device:

- **Sync with your Claude account.** When the course is opened at its claude.ai link by a signed-in learner, *Settings → Sync with your Claude account* stores progress privately in that account and keeps every device in step. People the course is shared with need Contributor access for this; with view-only access the course still works, without sync.
- **Transfer code.** Anywhere else (GitHub Pages, a local copy), *Settings → Move progress to another device* makes a code to paste on the other device, with a QR code when the progress is small enough to fit.
- **Backup file.** *My progress → Backup and restore* saves everything as a file.

Entering a code, importing a file or syncing adds progress to what the device already has; nothing is removed. Display settings (theme, text size, spacing, page width, sidebar, motion) stay on each device, and saved circuits and programs in the Tools page simulators do not travel.

**Offline and install.** Served over http(s) (GitHub Pages, or `python3 -m http.server` on your own computer), the course saves its files for offline use and the browser can install it as an app: see *Settings → Offline and install*. This is not available when `index.html` is opened directly from disk, or inside the Claude artifact viewer.

## Project layout

```
index.html              page shell; loads the scripts in order
css/main.css            styles (light, dark and sepia themes); review.css, offline.css, sync.css, calc.css and extra.css for those features
js/core/                namespace and utilities, markdown/formula renderer, settings, UI kit, progress,
                        review deck, saved test answers, offline install, QR codes, Claude account sync,
                        transfer codes
js/engines/             canvas drawing kit, simulation framework, quiz, lesson and lab engines, multimeter,
                        calculator keystrokes for the site's engineering calculator (calc.js)
js/pages/               the pages: home, courses, lessons, labs, practice, tests, simulators,
                        glossary, progress, settings, about, Content Studio, review, certificates
js/app.js, js/boot.js   router, header and sidebar, search; script loader
content/manifest.js     the list of content files to load
content/curriculum.js   categories, subcategories and planned topics
content/<area>/...      lessons, labs, simulations, exercises and glossary terms, by subject
content/tests/          test definitions
docs/ADDING-CONTENT.md  how to add new material
sw.js                   service worker: the offline copy of the course
manifest.webmanifest    app name, colors and icons (assets/icons/) for installing
tools/smoke-test.js     headless browser test of every page
tools/calc-check.js     lists numeric questions without calculator keys and any keys that give the wrong answer
tools/meter-check.js    checks that a circuit sim's multimeter readings agree with Kirchhoff's laws
tools/note-room.js      records the room each sim's note needs, so the page under it never jumps
tools/us-check.js       lists British spellings and 230 V / 50 Hz examples (the course uses US English, 120 V / 60 Hz)
tools/analog-sim-check.js  checks the analog circuit builder's solver and presets against known results
tools/gen-hdl-examples.js  builds the HDL simulator's example list from tools/hdl-examples/
tools/gen-sw.js         writes the offline file list into sw.js
tools/build-dist.js     builds dist/, a copy of the site with each content pack in one file, for hosts that limit files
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

Before deploying new or removed files, refresh the offline file list too:

```bash
node tools/gen-sw.js
```

New content shows online without it; it only makes sure installed copies get the new files offline.

Some hosts limit how many files a site may have (the claude.ai artifact that hosts the course allows 512, and the course has more). For those, build a copy in which each content pack is one file, check it, and publish the `dist/` folder instead of the repository:

```bash
node tools/build-dist.js
```

```bash
SITE_ROOT=dist node tools/smoke-test.js
```

The copy runs the same files in the same order; keep editing the separate files in the repository and build again before each publish.

## Stages

The course was built in stages. The live roadmap is on the site's *About & roadmap* page and in `content/roadmap.js`.

| Stage | Content |
| --- | --- |
| 1 (done) | The whole platform and Content Studio, plus the core lessons. Analog: electricity fundamentals, DC circuits, capacitors and the RC time constant, inductors, AC sine waves, semiconductors, diodes and rectifiers, BJTs, MOSFETs, first op-amp lessons. Digital: number systems, logic gates, Boolean algebra, Karnaugh maps, CMOS gates, multiplexers, decoders, adders, latches, flip-flops, counters |
| 2 (done) | The rest of the analog foundation (sources and meters, network theorems, magnetism, impedance, resonance, filters, transformers, the oscilloscope, special diodes, biasing, JFETs, thyristors, transistor amplifiers) and more digital basics (codes, NAND/NOR logic, gate timing, programmable logic, comparators, shift registers, sequential timing) |
| 3 (done) | Op-amp circuits (summing and difference amplifiers, comparators and Schmitt triggers, integrators, active filters, oscillators, linear and switching regulators), real op-amp limits, differential and instrumentation amplifiers, DACs, ADCs, sensors and measurement |
| 4 (done) | Advanced digital design: Moore and Mealy state machines, the design procedure, ASM charts, state minimization and assignment, asynchronous circuits and hazards, multilevel synthesis, fast adders and multipliers, fixed and floating point, ROM, SRAM and DRAM, and a drag-and-drop logic circuit builder |
| 5 (done) | Computer design: register transfers, datapaths and ALUs, hardwired and microprogrammed control, a simple processor (EO-8) with a CPU simulator, instruction sets, pipelining, I/O and interrupts, caches and virtual memory. HDL and FPGAs: VHDL and Verilog side by side, testbenches with an in-browser HDL simulator, FPGA architecture, synthesis and timing, clock-domain crossing |
| 6 (done) | Install as an app and use offline, a spaced-repetition review deck of missed questions, printable certificates for passed tests, progress synced to your Claude account, transfer codes with QR codes, engine polish (tables, number entry, labels without ligatures, lab and sim options) |
| 7 (done) | Calculator skills: a Calculator Skills track (now part of *Extra Materials*, with the Ohm’s law wheel) for the site’s own engineering calculator (the screen and keys, entering calculations, scientific and engineering notation, memory and formulas, logs, exponentials and angles, complex numbers for AC, simultaneous equations, number bases, statistics and tables), and calculator keystrokes on practice, quiz and test questions across the course |
| 8 (done) | More from the books: four more books (Kleitz, Maini, Sarkar, Scherz) compared with the course and cited in its lessons. Digital: binary multiplication and division, error-correcting codes, Quine–McCluskey, TTL and the other logic families, gate outputs and interfacing, digital troubleshooting, the 555 timer, one-shots and clocks, counter ICs, displays, and a new *Microprocessors & Microcontrollers* subcategory. Analog: a new *Practical Electronics* subcategory (safety and grounding, building circuits, bench instruments, protection from transients, thermal design), optoelectronics, IGBTs and UJTs, motor drivers, Fourier series and harmonics, audio electronics and more sensors |
| 9 (done) | A full review and the analog circuit builder: every lesson, lab, practice set, test, simulator and tool read again and checked in the browser, errors fixed and explanations improved, US spelling with 120 V / 60 Hz examples throughout; an analog circuit builder (parts on a grid, meters, an oscilloscope and a Bode plot) with presets opened from the lessons |
