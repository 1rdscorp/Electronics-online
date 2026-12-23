/* Extra Materials — entry: The component gallery (component-gallery), around the gallery tool (page.js).
 * It has checks but no quiz: the Calculator skills test draws its questions from the quizzes of this subcategory. */
EL.lesson({
  id: 'component-gallery',
  subcategory: 'reference-tools',
  title: 'The component gallery',
  summary: EL.components.all.length + ' electronic components as real parts and as circuit symbols, sorted into ' + EL.components.cats.length + ' categories. Click one to see what it does and how to recognize it.',
  level: 'beginner',
  minutes: 15,
  objectives: [
    'Recognize a component by its shape and markings',
    'Match a real part to its symbol on a schematic',
    'Look up what a component does, where it is used and what to watch for',
  ],
  tags: ['components', 'parts', 'symbols', 'schematic symbols', 'resistor', 'capacitor', 'inductor', 'diode', 'transistor', 'integrated circuit', 'sensor', 'switch', 'relay', 'connector', 'identify', 'reference designator'],
  blocks: [
    { type: 'text', md: 'Use this when you find a part you don’t know, or a symbol you can’t name. **Real** shows the parts as they look on the bench; **Symbols** shows how they are drawn on a schematic. Click a component for its explanation, then use the arrow keys to go to the next one.' },
    { type: 'sim', id: 'component-gallery', caption: 'Scroll inside the frame, or choose a category. To use the whole page, [open the gallery by itself](#components).' },
    { type: 'steps', title: 'Identify an unknown part', items: [
      { title: 'Count the leads', md: 'Two leads: often a resistor, capacitor, inductor or diode. Three in a row: often a transistor or a regulator. Two rows of pins: a chip.' },
      { title: 'Read the letter on the board', md: 'The board says what kind of part belongs there: **R** resistor, **C** capacitor, **L** inductor, **D** diode, **Q** transistor, **U** chip, **F** fuse, **K** relay, **Y** crystal.' },
      { title: 'Read the marking', md: 'Color bands, a three-digit code or a part number. Look a part number up in its data sheet before you replace the part.' },
      { title: 'Measure it', md: 'With the power off, an ohmmeter or diode test tells a resistor from an inductor or a diode that looks the same.' },
    ] },
    { type: 'check', question: { type: 'mcq', q: 'A small part looks like a resistor with color bands, but it measures almost 0 Ω. What is it most likely to be?', choices: ['An axial inductor', 'A ceramic capacitor', 'A Zener diode', 'A quartz crystal'], answer: 0, explain: 'An axial inductor is a coil in a resistor-shaped body. Its bands give microhenries, and the wire itself has very little resistance.' } },
    { type: 'check', question: { type: 'mcq', q: 'On a circuit board, the letter **Q** beside an empty place means that a … belongs there.', choices: ['transistor', 'quartz crystal', 'fuse', 'chip'], answer: 0, explain: 'Q marks transistors. Crystals are Y, fuses are F and chips are U.' } },
    { type: 'callout', kind: 'tip', title: 'Related', md: 'To read resistor bands, use the [resistor color code chart](#lesson-resistor-colour-chart). To try many of these parts in a working circuit, use the [breadboard bench](#lesson-breadboard-bench).' },
  ],
});
