/* Extra Materials — entry: The breadboard bench (breadboard-bench), around the bench of the breadboard lesson
 * (content/analog/breadboard/bench.js).
 * It has checks but no quiz: the Calculator skills test draws its questions from the quizzes of this subcategory. */
EL.lesson({
  id: 'breadboard-bench',
  subcategory: 'reference-tools',
  title: 'The breadboard bench',
  summary: 'A virtual breadboard that runs what you build on it. Push in parts and jumpers, switch on the power, measure any hole, follow guided builds or repair faulty boards.',
  level: 'beginner',
  minutes: 20,
  objectives: [
    'Try a circuit on a breadboard before you build it for real',
    'Measure voltage and resistance at any hole, and read the current through a part',
    'Practice finding wiring mistakes',
  ],
  tags: ['breadboard', 'protoboard', 'prototype', 'jumper', 'virtual lab', 'multimeter', 'led', '555', 'nand', 'troubleshooting'],
  blocks: [
    { type: 'text', md: 'Build a circuit here before you build it on your desk. The bench calculates the real voltages and currents, so an LED without a resistor burns out here too, and a short circuit trips the supply.\n\nChoose **Guided builds** for step-by-step circuits or **Repair a board** for boards with one mistake each. New to breadboards? Start with the lesson [How to use a breadboard](#lesson-using-a-breadboard).' },
    { type: 'sim', id: 'breadboard-bench', params: { mode: 'free', parts: EL.bb.boards.led }, caption: 'An LED circuit is ready on the board: press Power on. Clear gives you an empty board.' },
    { type: 'table', head: ['To do this', 'Do that'], rows: [
      ['Place a part', 'Choose it under the board, then click a hole for each lead. Chips, transistors and buttons need one click.'],
      ['Move a lead', 'Click the part, then drag the blue ring at its end'],
      ['Change a value', 'Click the part and choose another value'],
      ['Read a current', 'Click the part: its voltage and current are shown under the board'],
      ['Measure', 'Drag the red and black probes into holes. **V** needs the power on, **Ω** needs it off.'],
      ['See what is joined', 'Point at a hole, or switch on **X-ray**'],
      ['Find a floating or wrong node', 'Switch on **Voltages**: red is high, blue is low, no color means nothing drives it'],
    ] },
    { type: 'steps', title: 'Five things to try', items: [
      'Swap the 330 Ω resistor for 1 kΩ, then 10 kΩ. How dim can the LED get before you can’t see it?',
      'Use a potentiometer between + and −, with its middle pin feeding the resistor: a dimmer.',
      'Put two push buttons in series, then in parallel. One is AND, the other is OR.',
      'Drive the LED through a transistor, with a button and 10 kΩ at its base.',
      'Change the supply to 9 V. Which resistor keeps the LED at 9 mA now?',
    ] },
    { type: 'check', question: { type: 'numeric', q: 'For the last one: the supply is 9 V and the red LED needs 1.95 V. What resistor gives 9 mA?', answer: 783, unit: 'Ω', tolerance: 0.02, calc: '(9-1.95)/9e-3', explain: '(9 V − 1.95 V) / 9 mA = **783 Ω**. The nearest common value is 820 Ω.' } },
  ],
});
