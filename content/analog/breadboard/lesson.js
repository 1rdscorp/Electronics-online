/* Lesson: How to use a breadboard (analog / practical), with its lab, practice problems and glossary terms. */
(function () {
  'use strict';
  const EL = window.EL, BB = EL.bb;
  const { W, R, L, C, at } = BB.make;
  const num = (id, t, dy, c = '#1240e0') => { const o = BB.HOLE[id]; return `<text x="${o.x}" y="${o.y + dy}" font-size="13.5" font-weight="700" text-anchor="middle" fill="${c}" stroke="#f6f5f1" stroke-width="4" paint-order="stroke" font-family="Inter,Arial,sans-serif">${t}</text>`; };
  const fig = (o) => BB.figure(o);
  const build = (id, caption) => ({ type: 'sim', id: 'breadboard-bench', params: { mode: 'build', project: id, lock: true }, title: BB.PROJECTS.find((p) => p.id === id).name, caption });
  const chip = at('nand', 6);
  const pinFig = fig({ parts: [chip], power: false, crop: [1, 18, 'all'], label: 'A 14-pin chip with its pins numbered', over: chip.p.map((id, i) => num(id, i + 1, i < 7 ? 25 : -14)).join('') });
  const N = BB.boards.night;

  EL.lesson({
    id: 'using-a-breadboard',
    subcategory: 'practical',
    title: 'How to use a breadboard',
    summary: 'A complete hands-on course in solderless breadboards: what is joined inside, which wires fit, how to turn a schematic into a layout, seven guided builds from one LED to a 555 blinker on a working virtual board, measuring as you go, eleven faulty boards to repair, and the limits you should respect.',
    level: 'beginner',
    minutes: 120,
    objectives: [
      'Say which holes of any breadboard are joined, and check it with a meter',
      'Choose wire and leads that make good contact, and prepare them properly',
      'Turn a schematic into a layout by giving every node its own strip',
      'Build and measure circuits with LEDs, buttons, sensors, transistors and chips',
      'Find faults in a fixed order, and name the most common breadboard mistakes',
      'Know what a breadboard can’t do: line voltage, high current, high frequency',
    ],
    references: [
      { book: 'scherz', where: 'Chapter 7, Hands-on Electronics (7.2 Constructing Circuits; 7.5.17 Prototyping Boards)' },
    ],
    tags: ['breadboard', 'protoboard', 'solderless', 'jumper', 'prototype', 'power rail', 'center channel', 'tie point', 'dip', 'pull-down', 'decoupling', '555', 'nand', 'debugging', 'troubleshooting', 'led', 'button', 'layout'],
    blocks: [
      { type: 'text', md:
        'A **[[breadboard]]** lets you build a real circuit in minutes, without solder. You push parts and wires into holes; metal clips inside join them. When you want to change something, you pull it out and put it somewhere else. Nothing is wasted.\n\n' +
        'The name is literal. Early radio hobbyists screwed their parts to a wooden board for cutting bread. The plastic version with spring clips came in the 1970s.\n\n' +
        'In this lesson you don’t only read about it. Every board below **works**: you can push in parts, switch on the power, measure, burn out an LED and repair faults. Do the builds here first, then on a real board.' },
      { type: 'callout', kind: 'safety', title: 'Low voltage only', md: 'Use a breadboard only with batteries, a USB supply or a bench supply, up to about 12 V. **Never connect it to a wall outlet (120 V).** Bare leads stick out everywhere, and the strips are less than 2 mm apart.' },

      { type: 'text', md: '## 1. What is joined to what\n\nThis is the one thing you must know. Everything else follows from it.' },
      { type: 'sim', id: 'breadboard-bench', params: { mode: 'map' }, title: 'Breadboard map', caption: 'Point at any hole, or tap it. Every hole that lights up is joined to it by metal. Then switch on X-ray to see the strips.' },
      { type: 'text', md:
        'You should have found three rules:\n\n' +
        '1. **Main area:** the five holes **a–e** of one column are joined, and so are the five holes **f–j**. One such group is a **strip**. Neighboring columns are *not* joined.\n' +
        '2. **Center channel:** the groove in the middle separates a–e from f–j. Column 7 is really two strips.\n' +
        '3. **Rails:** the long lines marked **+** and **−** at the edges are joined along the board. They carry the supply.' },
      { type: 'figure', svg: fig({ parts: [], power: false, net: ['c7', 'h7', 'rp8', 'rn8'], crop: [1, 16, 'all'], label: 'Four separate strips' }), caption: 'Four different nodes. Green: strip 7, rows a–e. Red: strip 7, rows f–j. Blue: the top + rail. Gold: the top − rail.' },
      { type: 'callout', kind: 'key', title: 'One strip = one node', md: 'In a schematic, a **node** is everything joined by plain wire. On a breadboard, a strip is a node with five holes. Push two leads into the same strip and you have drawn a line between them.' },
      { type: 'check', question: { type: 'multi', q: 'Which holes are joined to **g12** on an empty board? (Choose all that apply.)', choices: ['f12', 'j12', 'e12', 'g13', 'h12'], answer: [0, 1, 4], explain: 'Rows f–j of column 12 are one strip: f12, g12, h12, i12 and j12. e12 is across the channel, and g13 is in the next column.' } },
      { type: 'text', md: '### Not all boards are the same' },
      { type: 'table', head: ['Board', 'Holes', 'Columns', 'Rails', 'Good for'], rows: [
        ['Mini', '170', '17', 'none', 'one small circuit, or stuck on top of another board'],
        ['Half size', '400', '30', 'two pairs', 'most beginner projects; the boards in this lesson'],
        ['Full size', '830', '63', 'two pairs, **sometimes split**', 'several chips, microcontroller projects'],
      ], caption: 'Common sizes. Most can be snapped together at the edges for more room.' },
      { type: 'callout', kind: 'warning', title: 'Three traps in the rails', md:
        '* The **top and bottom rails are not joined** to each other. If you need both, add two jumpers.\n' +
        '* On many full-size boards each rail is **split in the middle**. A gap in the printed red and blue lines is the sign. Bridge it.\n' +
        '* The colors are only paint. The board doesn’t know what + is. **You** decide, by what you connect.' },
      { type: 'reveal', title: 'How to check an unknown board with a meter', md:
        'Set a multimeter to **continuity** (the sound symbol). Push a short piece of wire into each of two holes and touch the wires with the probes. A beep means they are joined.\n\nTest: two holes of one strip (beep), two neighboring columns (silent), across the channel (silent), the first and last hole of each rail (beep, or silent if the rail is split), and top + to bottom + (silent). Two minutes, once per board.' },

      { type: 'text', md: '## 2. Inside a hole\n\nUnder each strip sits a metal clip with pairs of springy leaves. A lead pushes them apart, and they press on it from both sides. A good connection depends on two things: the **thickness** of the lead and how much of it is **bare**.' },
      { type: 'sim', id: 'breadboard-clip', caption: 'Try 22 AWG with 3 mm, 7 mm and 12 mm stripped. Then try the stranded wire and the 18 AWG.' },
      { type: 'table', head: ['Lead', 'Fits?', 'What to do'], rows: [
        ['Solid wire, 22 AWG (0.64 mm)', 'ideal', 'strip 6–8 mm, push it in straight'],
        ['Solid wire, 24 AWG (0.51 mm)', 'yes', 'what is inside network cable; a little loose in worn boards'],
        ['Ready-made jumpers with pins', 'yes', 'handy, but they do break inside'],
        ['¼ W resistors, LEDs, small capacitors', 'yes', 'cut the leads to about 8 mm once the layout is final'],
        ['Chips in a DIP package', 'yes', 'bend the two rows parallel first'],
        ['Stranded wire', 'no', 'tin the end with solder, or crimp on a pin'],
        ['Power resistors, TO-220 parts, thick wire', 'no', 'they spread the clips for good; solder thin leads on'],
        ['Surface-mount parts', 'no', 'use a small adapter board'],
      ] },
      { type: 'steps', title: 'Make your own jumper', items: [
        { title: 'Measure', md: 'Count the columns between the two holes: each is 2.54 mm. Add 8 mm at each end.' },
        { title: 'Strip', md: 'Remove 6–8 mm of insulation from both ends without nicking the copper. A nicked wire snaps after a few bends.' },
        { title: 'Bend', md: 'Bend both ends down at a right angle, where the insulation stops.' },
        { title: 'Press flat', md: 'Push it in with pliers, so that the wire lies flat on the board and no bare metal shows.' },
      ] },
      { type: 'check', question: { type: 'mcq', q: 'A wire looks firmly plugged in, but the meter shows no connection. It has 3 mm of bare copper. Why?', choices: ['The insulation stopped on the plastic before the copper reached the clip', '3 mm of copper has too much resistance', 'The strip is burned out', 'Copper doesn’t conduct to the clip’s metal'], answer: 0, explain: 'The clip grips about 4 mm below the surface. Strip 6 to 8 mm.' } },

      { type: 'text', md: '## 3. What you need\n\n' +
        '* A **400-hole board** and a set of **solid jumpers** in several colors.\n' +
        '* A **supply**: a USB breadboard module (5 V and 3.3 V), three AA cells (4.5 V), or a bench supply with a current limit. The limit is the best protection you can have: set it to 50 mA for a first test.\n' +
        '* **Parts**: resistors from 100 Ω to 1 MΩ, LEDs, 100 nF and 10 µF capacitors, push buttons, a few 2N3904 transistors, a 555 and a 74HC00.\n' +
        '* **Tools**: a multimeter, a wire stripper, small flat pliers and side cutters.' },
      { type: 'callout', kind: 'tip', title: 'A 9 V battery is a poor choice', md: 'It costs a lot for very little energy, and its voltage sags as soon as an LED or motor draws current. For most projects, USB power or AA cells are better.' },

      { type: 'text', md: '## 4. Your first build\n\nAn LED needs a resistor in series, or it draws too much current and dies. The resistor takes the voltage that is left over:' },
      { type: 'formula', tex: 'R = \\frac{V_S - V_{LED}}{I}', caption: 'For 5 V, a red LED (about 1.95 V) and about 9 mA: 3.05 V / 9.2 mA ≈ 330 Ω.', where: [['V_S', 'supply voltage'], ['V_{LED}', 'forward voltage of the LED: red ≈ 2 V, blue and white ≈ 3 V'], ['I', 'the current you want, 5–15 mA for most LEDs']] },
      { type: 'text', md: 'Build it now. Follow the steps: press **Pick up**, then click a hole for each end. Orange circles show one way to do it, but **any hole in the same strip is just as good**.' },
      build('led', 'Your first circuit. Afterward, try turning the LED around, or replace the resistor with a jumper and see what happens.'),
      { type: 'callout', kind: 'note', title: 'Try to break it', md: 'It costs nothing here. Remove the resistor and put a **wire** in its place, then switch on. The LED burns out. That is what happens on a real board too, with a small bang and a bad smell.' },
      { type: 'compare', items: [
        { title: 'Wrong: both leads in one strip', md: 'A resistor from **c5** to **e5** does nothing. The strip already joins its two ends, so all the current goes through the metal and none through the resistor.' },
        { title: 'Right: leads in different strips', md: 'From **c5** to **c9**, the only way from strip 5 to strip 9 is **through** the resistor. Every part must bridge two different strips.' },
      ] },
      { type: 'figure', svg: fig({ parts: [R('c4', 'e4', 330), R('c9', 'c13', 330)], power: false, crop: [1, 16, 'top'], label: 'A shorted resistor and a correct one' }), caption: 'Left, the resistor in column 4 is shorted by its own strip. Right, the resistor joins strip 9 to strip 13.' },
      { type: 'steps', title: 'Before you switch on: the 20-second check', items: [
        { title: 'Look', md: 'Compare the board with the schematic, one part at a time. Is every polarized part the right way around?' },
        { title: 'Feel', md: 'Touch each part. Does anything move? A loose lead is not connected.' },
        { title: 'Measure + to −', md: 'With the power **off**, set the meter to Ω and measure between the rails. Close to 0 Ω means a short: don’t switch on.' },
        { title: 'Switch on and watch', md: 'Keep a finger on the switch. If anything gets hot, smells, or the supply’s light goes dim, switch off at once.' },
      ] },

      { type: 'text', md: '## 5. From schematic to board\n\nA schematic shows what is connected, not where things sit. So don’t copy its shape. Copy its **nodes**.' },
      { type: 'steps', title: 'The node method', items: [
        { title: 'Mark the nodes', md: 'On the schematic, color every group of points joined by plain wire. Give each a name: **+**, **−**, then A, B, C…' },
        { title: 'Give + and − the rails', md: 'These two nodes usually have the most connections.' },
        { title: 'Give every other node its own strip', md: 'Write the column number beside the name. Leave two or three free columns between them. If a node needs more than five holes, join two strips with a jumper.' },
        { title: 'Place parts between strips', md: 'Go through the parts one by one: “R1 joins + and B, so it goes from the rail to strip 14.” Tick it off on the schematic.' },
      ] },
      { type: 'example', title: 'Planning the night light',
        problem: 'A 2N3904 transistor switches an LED. R1 (47 kΩ) goes from + to the base, a light-dependent resistor from the base to −, the emitter to −, and from + through R2 (330 Ω) and the LED to the collector. How many strips do you need, and where does each part go?',
        steps: [
          'List the nodes. **+** and **−** go on the rails. That leaves: **B** (base, R1, LDR), **C** (collector, LED cathode), **D** (LED anode, R2).',
          'The transistor’s pins are in neighboring holes: E, B, C in columns **13, 14, 15**. So B is strip 14 and C is strip 15. The emitter’s strip 13 gets a jumper to −.',
          'Node D needs a strip near C: use **17**. The LED goes from 17 (anode) to 15 (cathode).',
          'R1: + rail to 14. R2 is too short to reach the rail neatly, so it goes from 17 to **22**, and a jumper takes 22 to +. The LDR goes the other way, from 14 to **9**, and a jumper takes 9 to −.',
        ],
        answer: 'three signal nodes in strips 14, 15 and 17, plus three helper strips (9, 13, 22) that only carry + or −.',
        solved: { svg: fig({ parts: N, net: ['e14', 'e15', 'e17'], light: 0.1, crop: [7, 25, 'top'], label: 'The night light laid out' }), caption: 'Node B in green, C in red, D in blue. You build exactly this in Build 5.' } },
      { type: 'text', md: '### Neat boards work sooner\n\n' +
        '* **Color code:** red for +, black for −, other colors for signals. Then a wrong wire stands out.\n' +
        '* **Short and flat:** wires that arch over the board hide mistakes and catch on your sleeve.\n' +
        '* **Around, not over:** avoid wires across a chip. If you need one, make it long enough to push aside.\n' +
        '* **Left to right:** input on the left, output on the right, as on the schematic.\n' +
        '* **Leave room:** a crowded board is twice as hard to debug.' },
      { type: 'check', question: { type: 'numeric', q: 'A node joins 7 leads. You use one strip, and a jumper to a second strip. How many free holes are left in the two strips together after all 7 leads and the jumper are in?', answer: 1, tolerance: 0, explain: 'Two strips have 10 holes. The jumper takes one in each, which leaves 8. Seven leads leave **1** free hole.' } },

      { type: 'text', md: '## 6. Measuring on a breadboard\n\nLeave one hole free in each important strip. It is your test point.' },
      { type: 'table', head: ['To measure', 'Power', 'How'], rows: [
        ['**Voltage**', 'on', 'Black probe on the − rail, red probe on the strip. Nothing has to be removed.'],
        ['**Resistance**', '**off**', 'Take one lead of the part out first. Otherwise you also measure everything connected beside it.'],
        ['**Continuity**', '**off**', 'Touch both ends of a wire. A beep means they are joined.'],
        ['**Current**', 'on', 'Open the circuit and put the meter **in** the gap: move one lead to an empty strip and bridge the two strips with the probes.'],
      ] },
      build('div', 'Two equal resistors halve the voltage. After the last step, change one of them to 4.7 kΩ and predict the new reading before you look.'),
      { type: 'callout', kind: 'warning', title: 'Never measure current across a supply', md: 'In current mode the meter is almost a plain wire. Touch + and − with it and you make a short circuit, and blow the meter’s fuse. Move the red lead back to the V jack as soon as you’re done.' },
      { type: 'reveal', title: 'Probe tips are too thick. What now?', md: 'Don’t force them into the holes: they bend the clips. Push a short piece of bare 22 AWG wire into the strip and touch or clip onto that. For longer sessions, use leads with small hook clips.' },

      { type: 'text', md: '## 7. Series and parallel\n\nParts are in **series** when the current must pass through one and then the other: they share a strip that nothing else uses. They are in **parallel** when both ends share strips. The rails make parallel circuits easy, since every branch simply runs from + to −.' },
      build('par', 'Each LED has its own resistor. Two LEDs that share one resistor in parallel don’t share the current equally, and the one with the lower voltage takes nearly all of it.'),
      { type: 'check', question: { type: 'mcq', q: 'In Build 3, the total supply current is about 17.8 mA. You remove the green LED. What happens to the red one?', choices: ['It stays the same: its branch still has the full 5 V', 'It gets twice as bright', 'It goes out', 'It burns out, because it now gets all the current'], answer: 0, explain: 'Each branch sits directly between the rails. Its current depends only on its own resistor and LED.' } },

      { type: 'text', md: '## 8. Buttons, and inputs that need a default\n\nA small push button has **four legs but only two contacts**. The legs that face each other are joined all the time. Set it **across the center channel** and it always works: columns 8 and 10 are open until you press.' },
      build('btn', 'Hold the round cap with the mouse or your finger, or use the Hold switch under the board.'),
      { type: 'callout', kind: 'key', title: 'Pull-down and pull-up resistors', md: 'When a button feeds a **chip**, think about what the input sees while the button is **open**: nothing at all. It is *floating*, and picks up noise like an antenna. A **10 kΩ [[pull-down resistor|resistor to −]]** gives it a definite 0. With the button pressed, + wins easily, and the resistor wastes only 0.5 mA. The mirror image, 10 kΩ to +, is a pull-up.' },

      { type: 'text', md: '## 9. Transistors: check the pin order\n\nA transistor in a TO-92 case has three legs in a row. **Which leg is which depends on the type.** For the 2N3904, with the flat face toward you, they are E, B, C from left to right. A BC547 is the other way around: C, B, E. Always look at the data sheet.' },
      build('night', 'The same circuit you planned above. Move the light slider slowly to find the point where it switches.'),

      { type: 'text', md: '## 10. Chips\n\nA chip in a **[[DIP]]** package is made for the center channel: one row of pins in row **e**, the other in row **f**. Each pin gets its own strip with four free holes.' },
      { type: 'figure', svg: pinFig, caption: 'Pin numbers of a 14-pin chip. With the notch on the left, pin 1 is at the bottom left. Count to the right along the bottom, then back to the left along the top.' },
      { type: 'steps', title: 'Putting a chip in and taking it out', items: [
        { title: 'Straighten the legs', md: 'New chips have legs that spread outward. Lay the chip on its side on the table and roll it gently until the two rows are parallel.' },
        { title: 'Find pin 1', md: 'It is beside the dot, or the first pin counterclockwise from the notch. All chips on the board should face the same way.' },
        { title: 'Line up, then press', md: 'Check that **every** leg is above its hole. Press evenly at both ends. A leg folded under the chip looks fine from above, and connects nothing.' },
        { title: 'Remove it evenly', md: 'Slide a small flat screwdriver under one end, lift 1 mm, then the other end. Never pull with your fingers: the legs end up in your thumb.' },
      ] },
      { type: 'callout', kind: 'key', title: 'Four rules for every chip', md:
        '1. Wire **power and ground first**. Schematics often leave these pins out.\n' +
        '2. Put a **100 nF capacitor** right beside the chip, from its + pin to −. It supplies the short bursts of current when outputs switch.\n' +
        '3. **No input may float.** Tie unused inputs of a CMOS chip to + or −.\n' +
        '4. Check the voltage **at the chip’s own pins**, not at the supply.' },
      build('nand', 'Seventeen parts, but only four small circuits side by side: power, button A, button B and the output. That is how to read any large board.'),
      { type: 'check', question: { type: 'numeric', q: 'A 16-pin chip sits across the channel with pin 1 in hole f10. In which column is pin 13?', answer: 13, tolerance: 0, explain: 'The bottom row is pins 1–8 in columns 10–17. Pin 9 is above pin 8, in column 17. Counting back: pin 13 is in column 17 − 4 = **13**, row e.' } },
      { type: 'text', md: 'The last build brings it all together: a chip, timing parts, joined rails and a jumper across the chip.' },
      build('timer', 'After it works, click the 47 kΩ resistor and try 10 kΩ and 100 kΩ, or change the 10 µF capacitor.'),
      { type: 'reveal', title: 'How the 555 makes it blink', md:
        'The capacitor charges through R1 and R2. When it reaches two thirds of the supply (3.33 V), the chip pulls pin 3 low and shorts pin 7 to ground. Now the capacitor discharges through R2 alone. At one third (1.67 V) it starts again.\n\n' +
        '* On time: $0.693\\,(R_1+R_2)\\,C$ = 0.693 × 57 kΩ × 10 µF ≈ 0.40 s\n* Off time: $0.693\\,R_2\\,C$ = 0.693 × 47 kΩ × 10 µF ≈ 0.33 s\n\nThe virtual board calculates exactly this. Put the red probe on pin 2’s strip (column 11, bottom) and watch the voltage swing between the two limits.' },

      { type: 'text', md: '## 11. When it doesn’t work\n\nIt often won’t the first time. That is normal, for experts too. What experts have is an **order**. They don’t change parts at random.' },
      { type: 'steps', title: 'The search order', items: [
        { title: 'Power', md: 'Measure at the **rails**, then at the **pins of the part**. A missing + or − is the most common cause of all.' },
        { title: 'Polarity', md: 'LEDs, diodes, electrolytic capacitors, transistors, chips: is each one the right way around?' },
        { title: 'Position', md: 'Count the columns. Off-by-one is the classic. Check that nothing sits across the channel by accident.' },
        { title: 'Values', md: 'Read the color bands again, or measure. 330 Ω and 330 kΩ differ by one band.' },
        { title: 'Contact', md: 'Wiggle each wire. Swap suspicious jumpers. Try a different strip.' },
        { title: 'Follow the signal', md: 'Start at the input and measure each node in turn. The fault is between the last good one and the first bad one.' },
      ] },
      { type: 'table', head: ['What you see', 'Most likely', 'First test'], rows: [
        ['Nothing at all', 'no power on the rail, split rail', 'measure + to − at the far end of the board'],
        ['The supply trips or gets hot', 'short between + and −', 'power off, Ω from + to −, remove jumpers one by one'],
        ['LED dark, all else fine', 'LED reversed, or one column off', 'voltage on each side of the LED'],
        ['LED very dim', 'resistor far too large', 'read the bands'],
        ['LED flashed once', 'resistor missing or shorted by its strip', 'where are the resistor’s two leads?'],
        ['Works when you press on it', 'loose lead, worn clip', 'move it to another strip'],
        ['Reacts to your hand', 'floating input', 'add a 10 kΩ pull-down or pull-up'],
        ['A chip gets hot', 'in backward, or an output shorted', 'switch off at once, check the notch'],
      ] },
      { type: 'text', md: '### Practice: repair eleven boards\n\nEach board below has one real mistake, and the power is already on. Measure, look at the X-ray, move parts. The board tells you when it truly works.' },
      { type: 'sim', id: 'breadboard-bench', params: { mode: 'fix', chooser: false }, title: 'Fix the board', caption: 'Drag a lead to move it, or click a part to turn it around or remove it. Use the hint only after you have measured something.' },

      { type: 'text', md: '## 12. Know the limits\n\nA breadboard is for low voltage, small current and moderate speed. Two hidden parts are always in your circuit: a small **capacitor** between neighboring strips, and a small **resistor** in every contact.' },
      { type: 'sim', id: 'breadboard-limits', caption: 'With 100 kΩ driving the strip, signals fade above about 265 kHz. With 1 kΩ, only above about 27 MHz.' },
      { type: 'table', head: ['Limit', 'Rule of thumb', 'Why'], rows: [
        ['Voltage', 'up to about 12 V, never line voltage', 'bare leads, tiny gaps'],
        ['Current', '0.5 A in comfort, 1 A at most', 'the clips get hot and lose their spring'],
        ['Frequency', 'up to a few MHz', '2–5 pF between strips, long wires act as coils and antennas'],
        ['Precision', 'not for microvolts or microamperes', 'contacts and dirt add errors'],
        ['Time', 'days to weeks', 'leads oxidize and work loose; solder what must last'],
      ] },
      { type: 'callout', kind: 'tip', title: 'Care for your board', md: 'Don’t push in anything thicker than 0.8 mm. Pull leads straight up. If one strip gets loose, mark it with a pen and don’t use it. Clips wear with every insertion, and cheap boards wear quickly. Replace them without regret, because a bad contact costs more time than a new board.' },
      { type: 'text', md: 'When the circuit works and you want to keep it, take a photo, note the values, and move it to stripboard or a printed board: see [Building circuits](#lesson-building-circuits).' },

      { type: 'text', md: '## 13. Your own workbench\n\nNo steps here. Build what you like. Some ideas: a potentiometer as a dimmer, two buttons in series (AND) or parallel (OR), a transistor switched by a button, the 555 driving two LEDs in turn.' },
      { type: 'sim', id: 'breadboard-bench', params: { mode: 'free', parts: BB.boards.led, on: true, chooser: false }, caption: 'Starts with the LED circuit from Build 1. Press Clear for an empty board. You also find this bench under Tools and in Extra Materials.' },
      { type: 'keypoints', items: [
        'Holes a–e of a column are one strip, f–j another. The channel separates them. The rails run along the edges.',
        'One strip is one node. Every part must bridge two **different** strips.',
        'Top and bottom rails are separate, and long rails may be split in the middle.',
        'Use solid 22 AWG wire with 6–8 mm stripped. No stranded wire, nothing thicker than 0.8 mm.',
        'Copy the nodes of a schematic, not its shape: rails for + and −, one strip for each other node.',
        'Chips straddle the channel. Power, ground and 100 nF first; no floating inputs.',
        'Check + to − with the power off before you switch on.',
        'Search for faults in order: power, polarity, position, values, contact, signal.',
        'Low voltage, under 1 A, a few megahertz. Never line voltage.',
      ] },
    ],
    quiz: [
      { type: 'mcq', q: 'Which pair of holes is joined inside an empty breadboard?', choices: ['a20 and d20', 'e20 and f20', 'a20 and a21', 'top + rail and bottom + rail'], answer: 0, explain: 'Rows a–e of one column are one strip. The channel separates e from f, columns are separate, and so are the two + rails.' },
      { type: 'mcq', q: 'The rails carry 5 V. Will this LED light?', figure: fig({ parts: BB.FAULTS[1].parts, power: false, crop: [1, 16, 'top'], label: 'An LED circuit' }), choices: ['No: the black jumper is one column away from the LED', 'Yes', 'No: the LED is backward', 'No: the resistor is shorted'], answer: 0, explain: 'The LED’s cathode is in strip 11, but the jumper leaves from strip 12.' },
      { type: 'mcq', q: 'And this one?', figure: fig({ parts: BB.FAULTS[2].parts, power: false, crop: [1, 16, 'all'], label: 'An LED circuit using both halves' }), choices: ['No: the resistor and the LED are on different sides of the channel', 'Yes: both are in column 9', 'No: the resistor value is too high', 'No: the bottom rail can’t be used for −'], answer: 0, explain: 'Column 9 is two separate strips. A jumper from e9 to f9 would join them.' },
      { type: 'numeric', q: 'You run a blue LED (3.0 V) at 10 mA from the 5 V rail. What resistor do you need?', answer: 200, unit: 'Ω', tolerance: 0.02, calc: '(5-3)/0.01', explain: '$R = (5 - 3.0)/0.010$ = **200 Ω**. The next common value is 220 Ω.' },
      { type: 'mcq', q: 'Which wire is best for breadboard jumpers?', choices: ['Solid, 22 AWG', 'Stranded, 22 AWG', 'Solid, 18 AWG', 'Solid, 30 AWG'], answer: 0, explain: 'Solid 22 AWG (0.64 mm) fits the clips. Strands fray, 18 AWG bends the clips, and 30 AWG is loose.' },
      { type: 'mcq', q: 'Both leads of a resistor are in strip 8, rows a–e. What does the resistor do?', choices: ['Nothing: the strip shorts it', 'It works normally', 'It has double the resistance', 'It joins strip 8 to the channel'], answer: 0, explain: 'The metal strip joins both ends, so no current needs to go through the resistor.' },
      { type: 'tf', q: 'To measure a resistor’s value on the board, leave the power on and touch both leads.', answer: false, explain: 'Resistance is measured with the power off, and with one lead lifted out, so that no other path is measured.' },
      { type: 'mcq', q: 'A push button on your board acts as if it were always pressed. What is the likely cause?', choices: ['It is turned a quarter turn, so permanently joined legs bridge the two strips', 'The supply voltage is too high', 'It needs a pull-up resistor', 'It is plugged across the channel'], answer: 0, explain: 'Legs that face each other are always joined. Across the channel, they can’t bridge the two columns.' },
      { type: 'mcq', q: 'A chip has its notch on the left. Where is pin 1?', choices: ['Bottom left', 'Top left', 'Top right', 'Bottom right'], answer: 0, explain: 'Pin 1 is at the bottom left; the numbers run counterclockwise.' },
      { type: 'multi', q: 'What does every logic chip on a breadboard need? (Choose all that apply.)', choices: ['A connection from its VCC pin to +', 'A connection from its GND pin to −', 'A 100 nF capacitor close to its supply pins', 'Every input at a definite level', 'A resistor in series with VCC'], answer: [0, 1, 2, 3], explain: 'A series resistor in the supply would make the chip’s voltage drop whenever it switches.' },
      { type: 'mcq', q: 'The supply shuts off the moment you switch it on. What do you do first?', choices: ['Switch off and measure the resistance from + to −', 'Turn up the current limit', 'Replace the LED', 'Press harder on all the parts'], answer: 0, explain: 'It looks like a short. Find it with the power off, by measuring and removing jumpers one at a time.' },
      { type: 'order', q: 'Put the search for a fault in a sensible order.', items: ['Measure the supply at the rails and at the part', 'Check the polarity of LEDs, transistors and chips', 'Count columns to find misplaced leads', 'Check resistor values', 'Follow the signal from node to node'], explain: 'Start with what is most often wrong and quickest to check.' },
      { type: 'match', q: 'Match the symptom to its cause.', pairs: [['LED flashes once and dies', 'its resistor is shorted'], ['Output flickers when your hand is near', 'floating input'], ['Only the left half of the board works', 'split rail'], ['LED glows very faintly', 'resistor a thousand times too large']], explain: 'You repaired all four of these in the fix-it boards.' },
      { type: 'mcq', q: 'Why should a 2 A motor not get its current through a breadboard?', choices: ['The contacts heat up, lose their spring and can melt the plastic', 'Motors need alternating current', 'The strips have too much capacitance', 'The voltage would rise'], answer: 0, explain: 'Heat grows with the square of the current. At 2 A a worn contact of 0.3 Ω makes more than 1 W.' },
      { type: 'gen', exercise: 'breadboard-joined' },
      { type: 'gen', exercise: 'breadboard-spot-fault' },
      { type: 'gen', exercise: 'breadboard-dip-pin' },
    ],
  });

  /* ================================================================= practice */
  EL.exercise({
    id: 'breadboard-joined', subcategory: 'practical', lesson: 'using-a-breadboard', title: 'Are these two holes joined?',
    description: 'Follow strips, rails and jumpers on a breadboard and decide whether two holes are the same node.', difficulty: 1,
    generate(rng) {
      const top = 'abcde', bot = 'fghij', any = top + bot, c1 = rng.int(3, 11), c2 = rng.int(15, 26), r = (s) => rng.pick(s.split(''));
      const kind = rng.int(0, 5), wires = [];
      let a, b, why, yes;
      if (kind === 0) { const s = rng.pick([top, bot]), q = rng.shuffle(s.split('')); a = q[0] + c1; b = q[1] + c1; yes = true; why = 'Both are in column ' + c1 + ', rows ' + (s === top ? 'a–e' : 'f–j') + ': one strip.'; }
      else if (kind === 1) { a = r(top) + c1; b = r(bot) + c1; yes = false; why = 'Same column, but the center channel separates rows a–e from f–j.'; }
      else if (kind === 2) { const w = r(any); a = w + c1; b = w + (c1 + 1); yes = false; why = 'Neighboring columns are separate strips, even in the same row.'; }
      else if (kind === 3) { const s1 = rng.pick([top, bot]), s2 = rng.pick([top, bot]), q1 = rng.shuffle(s1.split('')), q2 = rng.shuffle(s2.split('')); wires.push(W(q1[0] + c1, q2[0] + c2, 'blue')); a = q1[1] + c1; b = q2[1] + c2; yes = true; why = 'The blue jumper joins the two strips, so all their holes are one node.'; }
      else if (kind === 4) { const q1 = rng.shuffle(top.split('')); wires.push(W(q1[0] + c1, 'g' + c2, 'blue')); a = q1[1] + c1; b = 'c' + c2; yes = false; why = 'The jumper goes to rows f–j of column ' + c2 + '. ' + b + ' is on the other side of the channel.'; }
      else { const p = [c1, c2].map((c) => (c % 6 === 0 ? c + 1 : c)); wires.push(W('a' + p[0], 'rp' + p[0]), W('a' + p[1], 'rp' + p[1])); a = 'd' + p[0]; b = 'c' + p[1]; yes = true; why = 'Both strips have a jumper to the top + rail, and the rail joins them.'; }
      return { type: 'mcq', q: 'Are holes **' + a + '** and **' + b + '** joined?', figure: fig({ parts: wires, power: false, label: 'A breadboard with ' + wires.length + ' jumpers' }), choices: ['Yes, they are the same node', 'No, they are separate'], answer: yes ? 0 : 1, hint: 'Find the strip of each hole first, then follow the jumpers.', solution: [why] };
    },
  });
  EL.exercise({
    id: 'breadboard-spot-fault', subcategory: 'practical', lesson: 'using-a-breadboard', title: 'Spot the wiring mistake',
    description: 'Read a picture of an LED circuit on a breadboard and find what is wrong with it, if anything.', difficulty: 2,
    generate(rng) {
      let c = rng.int(3, 17);
      while ([c, c + 6, c + 7].some((x) => x % 6 === 0)) c++;
      const g = 4, k = rng.int(0, 5), col = rng.pick(['red', 'green', 'yellow']);
      const p = [W('rp' + c, 'a' + c), R('c' + c, 'c' + (c + g), 330), L('d' + (c + g), 'd' + (c + g + 2), col), W('b' + (c + g + 2), 'rn' + (c + g + 2), 'black')];
      if (k === 1) p[2] = L('d' + (c + g + 2), 'd' + (c + g), col);
      if (k === 2) p[3] = W('b' + (c + g + 3), 'rn' + (c + g + 3), 'black');
      if (k === 3) p[1] = R('b' + c, 'd' + c, 330);
      if (k === 4) { p[2] = L('g' + (c + g), 'g' + (c + g + 2), col); p[3] = W('j' + (c + g + 2), 'Rn' + (c + g + 2), 'black'); }
      if (k === 5) p[3] = W('b' + (c + g + 2), 'rp' + (c + g + 2), 'black');
      const why = ['The current has a complete path: + rail, resistor, LED from anode to cathode, − rail.', 'The + mark (anode) is on the side of the − rail, so the LED blocks.', 'The black jumper leaves from strip ' + (c + g + 3) + ', but the cathode is in strip ' + (c + g + 2) + '.', 'Both leads of the resistor are in strip ' + c + ', so nothing reaches strip ' + (c + g) + '.', 'The resistor ends in rows a–e and the LED starts in rows f–j of the same column: two different strips.', 'The black jumper goes to the + rail. Both ends of the circuit are at the same voltage, so no current flows.'][k];
      return { type: 'mcq', q: 'The + and − rails carry 5 V (top and bottom are joined off the picture). What is wrong with this circuit?', figure: fig({ parts: p, power: false, label: 'An LED circuit on a breadboard' }),
        choices: ['Nothing, the LED lights', 'The LED is in backward', 'The jumper to − is one column off', 'The resistor is shorted by its own strip', 'The resistor and the LED are on different sides of the channel', 'The return jumper goes to the wrong rail'], answer: k, hint: 'Follow the current from the + rail and name each strip as you go.', solution: [why] };
    },
  });
  EL.exercise({
    id: 'breadboard-dip-pin', subcategory: 'practical', lesson: 'using-a-breadboard', title: 'Find a chip’s pin',
    description: 'Work out which column of the breadboard a given pin of a DIP chip is in.', difficulty: 2,
    generate(rng) {
      const n = rng.pick([8, 14, 16, 20]), k = n / 2, c = rng.int(3, 28 - k), p = rng.int(2, n), low = p <= k, col = low ? c + p - 1 : c + n - p;
      return { type: 'numeric', q: 'A **' + n + '-pin** chip straddles the center channel, notch to the left, with **pin 1 in f' + c + '**. In which column is **pin ' + p + '**?', answer: col, tolerance: 0, hint: 'Pins 1 to ' + k + ' run to the right in row f. Then the count turns back to the left in row e.',
        solution: [low ? 'Pin ' + p + ' is in the bottom row: ' + c + ' + ' + (p - 1) + ' = **' + col + '** (hole f' + col + ').' : 'Pin ' + (k + 1) + ' is above pin ' + k + ', in column ' + (c + k - 1) + '. Pin ' + p + ' is ' + (p - k - 1) + ' columns to its left: **' + col + '** (hole e' + col + ').'] };
    },
  });

  /* ====================================================================== lab */
  const is = (key, value) => ({ key, value }), near = (key, value, tol) => ({ key, op: 'approx', value, tol });
  const div = BB.boards.div, LED = BB.boards.led;
  EL.lab({
    id: 'breadboard-lab', subcategory: 'practical', lesson: 'using-a-breadboard', title: 'Build and measure on a breadboard', level: 'beginner', minutes: 35,
    intro: 'You check the board before you trust it, build an LED circuit without outlines to guide you, measure its current for two resistors, and then see how a second load changes a voltage divider. At the end you make a short circuit on purpose and find it the safe way.',
    objectives: ['Test rails and strips with a multimeter', 'Build a circuit from its description alone', 'Measure voltage and current, and compare them with calculated values', 'Recognize a short circuit and find it with the power off'],
    equipment: ['400-point breadboard', '5 V supply with a current limit', 'Multimeter', 'Resistors: 330 Ω, 1 kΩ, three of 10 kΩ', 'One red LED', 'Jumper wires'],
    sim: { id: 'breadboard-bench', params: { mode: 'free', chooser: false } },
    steps: [
      { title: 'Is there power on the rails?', md: 'Switch the **power on**. Set the meter to **V**. Drag the **red probe** into the **top + rail** and the **black probe** into the **top − rail**.', check: { all: [is('on', true), is('meter', 'V'), near('V', 5, 0.05)] }, apply: { on: true, meter: 'V', probes: { r: 'rp10', b: 'rn10' } },
        record: [{ key: 'Vr', label: 'Rail voltage', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }],
        question: { type: 'mcq', q: 'What would you read between the **bottom** + and − rails now?', choices: ['0 V: they aren’t connected to anything yet', '5 V: all rails are joined', '2.5 V', '10 V'], answer: 0, explain: 'The top and bottom rails are separate until you add jumpers.' } },
      { title: 'Which holes are joined?', md: 'Switch the power **off** and set the meter to **Ω**. Put the red probe in **a7** and the black probe in **e7**. The ♪ sign stands for the beep.', check: { all: [is('on', false), is('meter', 'ohm'), is('ohms', 0)] }, apply: { on: false, meter: 'ohm', probes: { r: 'a7', b: 'e7' } },
        question: { type: 'mcq', q: 'Move the black probe to **f7**. What does the meter show, and why?', choices: ['OL (open): the center channel separates e7 from f7', '0 Ω: it is still column 7', 'About 30 mΩ', '5 V'], answer: 0, explain: 'Rows a–e and f–j of the same column are two strips.' } },
      { title: 'Build the LED circuit', md: 'Without a guide this time: from the **+ rail** through **330 Ω** and a **red LED** to the **− rail**. Use any strips you like. Then switch on.', check: { all: [is('on', true), { key: 'nLit', op: 'gte', value: 1 }, { key: 'Iled', op: 'between', min: 7, max: 12 }] }, apply: { clear: true, parts: LED, on: true, v: 5 },
        record: [{ key: 'I330', label: 'LED current with 330 Ω (click the LED)', unit: 'mA', expect: (s) => s.Iled, tolerance: 0.03 }],
        question: { type: 'numeric', q: 'Calculate the current from $I = (V_S - V_{LED})/R$, with $V_{LED}$ = 1.95 V.', answer: 9.24, unit: 'mA', tolerance: 0.02, calc: '(5-1.95)/330', explain: '3.05 V / 330 Ω = **9.24 mA**, very close to the reading.' } },
      { title: 'A larger resistor', md: 'Click the resistor and change it to **1 kΩ**. Read the LED current again.', check: { all: [is('on', true), { key: 'Iled', op: 'between', min: 2.8, max: 3.4 }] }, apply: { parts: LED.map((q) => (q.t === 'res' ? R(q.p[0], q.p[1], 1000) : q)), on: true },
        record: [{ key: 'I1k', label: 'LED current with 1 kΩ', unit: 'mA', expect: (s) => s.Iled, tolerance: 0.03 }],
        question: { type: 'mcq', q: 'The resistance is three times as large. Is the LED three times less bright to your eye?', choices: ['No: the eye is not linear, so it looks only a little dimmer', 'Yes, exactly', 'No, it looks brighter', 'It looks completely dark'], answer: 0, explain: 'Your eye responds roughly to ratios. That is why 3 mA is often plenty for an indicator, and saves battery.' } },
      { title: 'A voltage divider', md: 'Press **Clear**. Build a divider: **10 kΩ** from the **+ rail** to **strip 10**, **10 kΩ** from **strip 10** to **strip 14**, and a jumper from **strip 14** to the **− rail**. Switch on and measure strip 10 against the − rail.', check: { all: [is('on', true), is('meter', 'V'), is('onOut', true), near('V', 2.5, 0.03)] }, apply: { clear: true, parts: div, on: true, meter: 'V', probes: { r: 'e10', b: 'rn8' } },
        record: [{ key: 'Vo', label: 'Output, no load', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }] },
      { title: 'Load the divider', md: 'Add a third **10 kΩ** from **strip 10** directly to the **− rail**. Read the voltage again.', check: { all: [is('on', true), is('onOut', true), near('V', 1.667, 0.03)] }, apply: { add: [R('b10', 'rn13', 10000)], on: true, meter: 'V', probes: { r: 'e10', b: 'rn8' } },
        record: [{ key: 'Vl', label: 'Output, loaded', unit: 'V', expect: (s) => s.V, tolerance: 0.02 }],
        question: { type: 'numeric', q: 'The load is in parallel with the lower resistor. What is the resistance of the two together?', answer: 5, unit: 'kΩ', tolerance: 0.01, calc: '10e3*10e3/(10e3+10e3)', explain: '10 kΩ ∥ 10 kΩ = **5 kΩ**, so $V_{out}$ = 5 V × 5/15 = 1.67 V. A divider is only accurate if the load is much larger than its own resistors.' } },
      { title: 'Make a short circuit', md: 'On this supply it is safe. With the power on, add a jumper from the **+ rail** straight to the **− rail**.', latch: true, check: is('trip', true), apply: { add: [W('rp20', 'rn20')], on: true },
        question: { type: 'mcq', q: 'What would three AA cells without a current limit do here?', choices: ['Push several amperes through the jumper, which gets hot enough to burn you', 'Nothing: batteries can’t be shorted', 'Shut off, just like this supply', 'Light the LED'], answer: 0, explain: 'Batteries have no protection of their own. Lithium cells can even catch fire. Use a supply with a limit, or add a fuse.' } },
      { title: 'Find it the safe way', md: 'Switch the power **off**, set the meter to **Ω** and measure from the **+ rail** to the **− rail**: 0 Ω. Now **remove the jumper** and measure again.', check: { all: [is('on', false), is('meter', 'ohm'), { key: 'ohms', op: 'between', min: 1000, max: 1e6 }] }, apply: { parts: div.concat([R('b10', 'rn13', 10000)]), on: false, meter: 'ohm', probes: { r: 'rp8', b: 'rn8' } },
        record: [{ key: 'Rt', label: 'Resistance from + to −', unit: 'kΩ', expect: (s) => s.ohms / 1000, tolerance: 0.02 }],
        question: { type: 'mcq', q: 'Why is this measurement worth doing before every first power-up?', choices: ['It finds a short before any current can flow', 'It charges the capacitors', 'It proves that the circuit works', 'It measures the supply voltage'], answer: 0, explain: 'It takes five seconds and catches the one mistake that can destroy parts at once. It doesn’t prove that the rest is right.' } },
    ],
    conclusion: 'You trusted nothing until you had measured it: first the rails, then a strip. The LED current was 9.3 mA with 330 Ω and about 3.1 mA with 1 kΩ, as calculated. The unloaded divider gave 2.50 V, and a 10 kΩ load pulled it down to 1.67 V. The short tripped the supply, and an ohmmeter found it with the power off. That sequence (check, build one stage, measure, then go on) works for every circuit.',
  });

  /* ================================================================= glossary */
  const terms = [
    { term: 'Tie point', aliases: ['tie points', 'contact point'], def: 'One hole of a breadboard. Board sizes are given in tie points: a half-size board has 400.' },
    { term: 'Power rail', aliases: ['bus strip'], def: 'One of the long strips along the edge of a breadboard, marked + or −, that carries the supply. The top and bottom rails aren’t joined, and long rails may be split in the middle.' },
    { term: 'Center channel', aliases: ['center groove', 'ravine'], def: 'The groove along the middle of a breadboard. It separates rows a–e from rows f–j, so that a DIP chip can straddle it with each pin in its own strip.' },
    { term: 'Jumper wire', aliases: ['jumper wires', 'jumper'], def: 'A short insulated wire that joins two holes of a breadboard. Solid 22 AWG with 6–8 mm stripped at each end makes the best contact.' },
    { term: 'DIP', aliases: ['dual in-line package', 'DIL'], def: 'Dual in-line package: a chip with two rows of straight legs 2.54 mm apart. It fits a breadboard, across the center channel.' },
  ];
  const G = EL.registry.glossary;
  EL.glossary(terms.filter((t) => { const g = G[t.term.toLowerCase()]; return !g || g.alias; }).map((t) => Object.assign({ category: 'analog', see: 'using-a-breadboard' }, t)));
})();
