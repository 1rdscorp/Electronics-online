/* Practice generators for the logic families (Stage 8): TTL loading and speed–power, sizing pull-up
 * and LED resistors on logic outputs, and troubleshooting with a logic probe. */
(function () {
  'use strict';
  const EL = window.EL;
  const F = EL.famKit;
  const r3 = (v) => String(Math.round(v * 1000) / 1000);
  const flo = (v) => Math.floor(v + 1e-9);

  /* ================================================================ ttl-logic */

  // driver and load data in mA (LOW) and µA (HIGH), from the family table
  const TTL = F.TTL_ORDER.map((id) => {
    const f = F.FAM[id];
    return { id, short: f.short, IOL: f.IOL * 1e3, IOHu: f.IOH * 1e6, IIL: f.IIL * 1e3, IIHu: f.IIH * 1e6 };
  });

  EL.exercise({
    id: 'mixed-load-budget',
    subcategory: 'logic-families',
    lesson: 'ttl-logic',
    title: 'How many more inputs? A mixed TTL load',
    description: 'An output already drives some inputs of one family; find how many inputs of another family it can still drive in both logic states.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 50; tries++) {
        const d = rng.pick(TTL);
        const x = rng.pick(TTL);
        const y = rng.pick(TTL.filter((t) => t.id !== x.id));
        const n1 = rng.int(1, 4);
        const lowLeft = d.IOL - n1 * x.IIL;
        const highLeft = d.IOHu - n1 * x.IIHu;
        if (lowLeft <= 1e-9 || highLeft <= 1e-9) continue;
        const lo = lowLeft / y.IIL, hi = highLeft / y.IIHu;
        const ans = flo(Math.min(lo, hi));
        if (ans < 1 || ans > 200) continue;
        const lowSteps = [{ expr: d.IOL + '-' + n1 + '*' + x.IIL, label: 'LOW: current left (mA)', eng: false }, { expr: 'Ans/' + y.IIL, label: 'LOW: inputs it covers' }];
        const highSteps = [{ expr: d.IOHu + '-' + n1 + '*' + x.IIHu, label: 'HIGH: current left (µA)', eng: false }, { expr: 'Ans/' + y.IIHu, label: 'HIGH: inputs it covers' }];
        const calc = lo <= hi ? highSteps.concat(lowSteps) : lowSteps.concat(highSteps);
        calc[3] = Object.assign({}, calc[3], { round: 'down' });
        return {
          type: 'numeric',
          q: 'A **' + d.short + '** output ($I_{OH}$ = ' + d.IOHu + ' µA, $I_{OL}$ = ' + d.IOL + ' mA) already drives ' + n1 + ' **' + x.short + '** input' + (n1 > 1 ? 's' : '') + ' ($I_{IH}$ = ' + x.IIHu + ' µA, $I_{IL}$ = ' + x.IIL + ' mA). How many **' + y.short + '** inputs ($I_{IH}$ = ' + y.IIHu + ' µA, $I_{IL}$ = ' + y.IIL + ' mA) can be added to the same output?',
          answer: ans,
          tolerance: 0,
          calc,
          hint: 'Subtract what the existing inputs take from $I_{OL}$ and from $I_{OH}$, divide each remainder by the new input’s current, and keep the smaller whole number.',
          solution: [
            'LOW state: ' + d.IOL + ' − ' + n1 + ' × ' + x.IIL + ' = ' + r3(lowLeft) + ' mA left; ' + r3(lowLeft) + ' / ' + y.IIL + ' = ' + r3(lo) + '.',
            'HIGH state: ' + d.IOHu + ' − ' + n1 + ' × ' + x.IIHu + ' = ' + r3(highLeft) + ' µA left; ' + r3(highLeft) + ' / ' + y.IIHu + ' = ' + r3(hi) + '.',
            'The ' + (lo <= hi ? 'LOW' : 'HIGH') + ' state is the limit: **' + ans + '** more ' + y.short + ' input' + (ans > 1 ? 's' : '') + '.',
          ],
        };
      }
      // fallback: 74LS driving two standard inputs, adding 74LS inputs
      return {
        type: 'numeric',
        q: 'A **74LS** output ($I_{OH}$ = 400 µA, $I_{OL}$ = 8 mA) already drives 2 **74** inputs ($I_{IH}$ = 40 µA, $I_{IL}$ = 1.6 mA). How many **74LS** inputs ($I_{IH}$ = 20 µA, $I_{IL}$ = 0.4 mA) can be added?',
        answer: 12,
        tolerance: 0,
        calc: [{ expr: '400-2*40', eng: false }, 'Ans/20', { expr: '8-2*1.6', eng: false }, { expr: 'Ans/0.4', round: 'down' }],
        solution: ['LOW: 8 − 3.2 = 4.8 mA; 4.8 / 0.4 = 12.', 'HIGH: 400 − 80 = 320 µA; 320 / 20 = 16.', '**12**.'],
      };
    },
  });

  EL.exercise({
    id: 'ttl-power-spp',
    subcategory: 'logic-families',
    lesson: 'ttl-logic',
    title: 'Power per gate and speed–power product from supply currents',
    description: 'From a TTL chip’s HIGH and LOW supply currents and its delay, find the power of one gate and the speed–power product.',
    difficulty: 2,
    generate(rng) {
      const pkg = rng.pick([
        { g: 4, what: 'quad 2-input NAND' },
        { g: 4, what: 'quad 2-input NOR' },
        { g: 6, what: 'hex inverter' },
        { g: 3, what: 'triple 3-input NAND' },
      ]);
      const ICCH = rng.pick([0.8, 1.2, 1.6, 2, 3, 4, 6, 8]);
      // a TTL gate draws more supply current with its output LOW (Q2 and Q4 on) than HIGH
      const ICCL = rng.pick([2.4, 3, 4.4, 6, 8, 12, 16, 20].filter((v) => v > ICCH));
      const tpd = rng.pick([3, 4, 5, 6, 8, 9.5, 10, 12]);
      const Pg = (5 * (ICCH + ICCL)) / 2 / pkg.g; // mW
      const spp = Pg * tpd; // mW × ns = pJ
      return {
        type: 'numeric',
        q: 'A TTL ' + pkg.what + ' (' + pkg.g + ' gates) runs from 5 V. With all outputs HIGH it draws ' + ICCH + ' mA; with all outputs LOW, ' + ICCL + ' mA. Each gate has a propagation delay of ' + tpd + ' ns. Assuming the outputs spend half the time in each state, what is the speed–power product of one gate?',
        answer: spp,
        unit: 'pJ',
        tolerance: 0.02,
        calc: [{ expr: '5*(' + ICCH + '+' + ICCL + ')/2/' + pkg.g, label: 'power per gate (in mW)', eng: false }, { expr: 'Ans*' + tpd, label: 'mW × ns = pJ' }],
        hint: 'Average the two supply currents, multiply by 5 V for the package power, divide by the number of gates, then multiply by the delay.',
        solution: [
          'Average current: (' + ICCH + ' + ' + ICCL + ') / 2 = ' + r3((ICCH + ICCL) / 2) + ' mA; package power ' + r3((5 * (ICCH + ICCL)) / 2) + ' mW.',
          'Per gate: ' + r3((5 * (ICCH + ICCL)) / 2) + ' / ' + pkg.g + ' = ' + r3(Pg) + ' mW.',
          '$SPP = ' + tpd + '\\text{ ns} \\times ' + r3(Pg) + '\\text{ mW}$ = **' + r3(spp) + ' pJ**.',
        ],
      };
    },
  });

  /* ================================================================ gate-outputs-interfacing */

  const OC = [
    { part: '74LS03 (open collector)', VOL: 0.5, IOL: 8 },
    { part: '74LS05 (open collector)', VOL: 0.5, IOL: 8 },
    { part: '7406 (open-collector buffer)', VOL: 0.7, IOL: 40 },
    { part: '74HC03 (open drain)', VOL: 0.33, IOL: 4 },
    { part: '74LVC1G07 (open drain)', VOL: 0.55, IOL: 24 },
  ];
  const LOADS = [
    { name: '74LS', IIL: 0.4 },
    { name: '74ALS', IIL: 0.1 },
    { name: 'standard 74', IIL: 1.6 },
    { name: '74HC', IIL: 0.001 },
  ];

  EL.exercise({
    id: 'pullup-rmin',
    subcategory: 'logic-families',
    lesson: 'gate-outputs-interfacing',
    title: 'Smallest pull-up resistor for an open-collector output',
    description: 'One output must sink the pull-up current and every load input’s $I_{IL}$ while staying at $V_{OL}$: find $R_{min}$.',
    difficulty: 2,
    generate(rng) {
      for (let tries = 0; tries < 50; tries++) {
        const d = rng.pick(OC);
        const l = rng.pick(LOADS);
        const n = rng.int(1, 8);
        const V = d.part.indexOf('LVC') >= 0 ? 3.3 : 5;
        const left = d.IOL - n * l.IIL;
        if (left < 1) continue;
        const R = (V - d.VOL) / (left * 1e-3);
        return {
          type: 'numeric',
          q: 'A ' + d.part + ' output, pulled up to ' + V + ' V, drives ' + n + ' **' + l.name + '** input' + (n > 1 ? 's' : '') + ' ($I_{IL}$ = ' + (l.IIL >= 0.01 ? l.IIL + ' mA' : '1 µA') + ' each). The output is guaranteed $V_{OL}$ = ' + d.VOL + ' V while sinking up to ' + d.IOL + ' mA. What is the smallest pull-up resistor you may use?',
          answer: R,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '(' + V + '-' + d.VOL + ')/(' + d.IOL + 'e-3-' + n + '*' + (l.IIL >= 0.01 ? l.IIL + 'e-3' : '1e-6') + ')',
          hint: 'In the LOW state the output sinks the resistor current $(V - V_{OL})/R$ plus every input’s $I_{IL}$; the total may not exceed $I_{OL}$.',
          solution: [
            'Current left for the resistor: ' + d.IOL + ' mA − ' + n + ' × ' + (l.IIL >= 0.01 ? l.IIL + ' mA' : '0.001 mA') + ' = ' + r3(left) + ' mA.',
            '$R_{min} = (' + V + ' - ' + d.VOL + ')\\text{ V} / ' + r3(left) + '\\text{ mA}$ = **' + F.eng(R, 'Ω') + '**. Choose the next standard value above it.',
          ],
        };
      }
      return { type: 'numeric', q: 'A 74LS03 output pulled up to 5 V drives four 74LS inputs (0.4 mA each) and sinks up to 8 mA at 0.5 V. Smallest pull-up?', answer: 703.125, unit: 'Ω', tolerance: 0.01, calc: '(5-0.5)/(8e-3-4*0.4e-3)', solution: ['4.5 V / 6.4 mA = **703 Ω**.'] };
    },
  });

  EL.exercise({
    id: 'pullup-rise-rmax',
    subcategory: 'logic-families',
    lesson: 'gate-outputs-interfacing',
    title: 'Largest pull-up resistor for a given rise time',
    description: 'Only the pull-up charges the line capacitance, so $t_r \\approx 2.2\\,RC$ sets an upper limit on $R$.',
    difficulty: 1,
    generate(rng) {
      const C = rng.pick([30, 50, 80, 100, 150, 200, 250, 300, 400]);
      const tr = rng.pick([100, 200, 300, 500, 1000, 2000]);
      const R = (tr * 1e-9) / (2.2 * C * 1e-12);
      const trTxt = tr >= 1000 ? tr / 1000 + ' µs' : tr + ' ns';
      return {
        type: 'numeric',
        q: 'An open-drain line has a total capacitance of ' + C + ' pF. Its rising edge (10 % to 90 %) may take at most ' + trTxt + '. What is the largest pull-up resistor that meets this?',
        answer: R / 1000,
        unit: 'kΩ',
        tolerance: 0.01,
        calc: (tr >= 1000 ? tr / 1000 + 'e-6' : tr + 'e-9') + '/(2.2*' + C + 'e-12)',
        hint: 'A first-order RC edge takes $2.2\\,RC$ to go from 10 % to 90 %. Solve for $R$.',
        solution: ['$t_r = 2.2\\,R C$, so $R_{max} = t_r / (2.2\\,C)$.', '$R_{max} = ' + trTxt.replace(' ', '\\text{ ') + '} / (2.2 \\times ' + C + '\\text{ pF})$ = **' + F.eng(R, 'Ω') + '**.'],
      };
    },
  });

  EL.exercise({
    id: 'led-sink-resistor',
    subcategory: 'logic-families',
    lesson: 'gate-outputs-interfacing',
    title: 'LED resistor on a sinking logic output',
    description: 'An LED from the supply to a logic output lights when the output goes LOW: find the series resistor.',
    difficulty: 1,
    generate(rng) {
      for (let tries = 0; tries < 50; tries++) {
        const led = rng.pick([
          { c: 'red', VF: 1.8 },
          { c: 'yellow', VF: 2.0 },
          { c: 'green', VF: 2.1 },
          { c: 'blue', VF: 3.0 },
        ]);
        const sys = rng.pick([
          { V: 5, part: '74HC04', VOL: 0.4, IOL: 8 },
          { V: 5, part: '74AC04', VOL: 0.5, IOL: 24 },
          { V: 5, part: '74LS04', VOL: 0.5, IOL: 8 },
          { V: 3.3, part: '74LVC04', VOL: 0.4, IOL: 24 },
        ]);
        const I = rng.pick([2, 4, 5, 8, 10, 15, 20]);
        if (I > sys.IOL) continue;
        const drop = sys.V - led.VF - sys.VOL;
        if (drop < 0.3) continue;
        const R = drop / (I * 1e-3);
        return {
          type: 'numeric',
          q: 'A ' + led.c + ' LED ($V_F$ = ' + led.VF + ' V) and a resistor are connected in series from the ' + sys.V + ' V supply to the output of a ' + sys.part + ', so the LED lights when the output is LOW. At ' + I + ' mA the output’s LOW level is ' + sys.VOL + ' V. What resistor gives ' + I + ' mA?',
          answer: R,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '(' + sys.V + '-' + led.VF + '-' + sys.VOL + ')/' + I + 'e-3',
          hint: 'The resistor takes what is left of the supply after the LED’s forward voltage and the output’s LOW level.',
          solution: [
            'Voltage across the resistor: ' + sys.V + ' − ' + led.VF + ' − ' + sys.VOL + ' = ' + r3(drop) + ' V.',
            '$R = ' + r3(drop) + '\\text{ V} / ' + I + '\\text{ mA}$ = **' + F.eng(R, 'Ω') + '** (then pick the nearest standard value at or above it).',
          ],
        };
      }
      return { type: 'numeric', q: 'A red LED (1.8 V) and a resistor run from 5 V to a 74HC04 output whose LOW level is 0.4 V at 5 mA. Resistor for 5 mA?', answer: 560, unit: 'Ω', tolerance: 0.01, calc: '(5-1.8-0.4)/5e-3', solution: ['2.8 V / 5 mA = **560 Ω**.'] };
    },
  });

  /* ================================================================ digital-troubleshooting */

  const FAULT_TEXT = {
    outGnd: 'U3 output pin 3 shorted to ground inside U3',
    inGnd: 'U4 input pin 5 shorted to ground inside U4',
    outOpen: 'U3 output pin 3 open inside U3',
    trace: 'An open trace between U3 pin 3 and U4 pin 5',
    inOpen: 'U3 input pin 1 open inside U3',
    bridge: 'A solder bridge between the traces from U3 pin 3 and U3 pin 6',
    noVcc: 'No +5 V on U3 pin 14 (open supply trace)',
    outVcc: 'U3 output pin 3 shorted to +5 V inside U3',
  };
  const SCEN = [
    {
      ans: 'outGnd',
      md: 'Pins 1 and 2 of U3 read LOW and HIGH, so pin 3 should be HIGH, but the probe shows a steady **LOW** on pin 3 and on U4 pin 5. With the pulser on pin 3 the probe still shows a steady LOW. The current tracer picks up strong pulses at **U3 pin 3** and none at U4 pin 5.',
    },
    {
      ans: 'inGnd',
      md: 'Pins 1 and 2 of U3 read LOW and HIGH, so pin 3 should be HIGH, but the probe shows a steady **LOW** on pin 3 and on U4 pin 5. With the pulser on pin 3 the probe still shows a steady LOW. The current tracer finds no pulses at U3 pin 3 but strong pulses at **U4 pin 5**.',
    },
    {
      ans: 'outOpen',
      md: 'Both inputs of U3 read HIGH, so pin 3 should be LOW. The probe lights **no LED** on pin 3 or on U4 pin 5, and the meter reads about 1.5 V there; U4 behaves as if its pin 5 were HIGH. U3’s inputs and supply pins read correctly.',
    },
    {
      ans: 'trace',
      md: 'U3 pin 3 follows its inputs correctly — the probe shows HIGH, LOW or PULSE exactly as the truth table predicts. At **U4 pin 5**, however, the probe lights no LED at all (about 1.5 V), whatever U3 does.',
    },
    {
      ans: 'inOpen',
      md: 'Pin 2 of U3 is HIGH and the probe shows **PULSE** on pin 1, so pin 3 should pulse too, but it stays a steady **LOW**. When the pulser drives pin 3 directly, the probe on U4 pin 5 shows PULSE.',
    },
    {
      ans: 'bridge',
      md: 'Outputs 3 and 6 of U3 read correctly whenever the truth table says they should be equal. Whenever one should be HIGH and the other LOW, the probe lights **no LED on either pin** and the meter reads about 0.9 V on both.',
    },
    {
      ans: 'noVcc',
      md: 'All four gates of U3 give wrong outputs. U3 pin 7 reads 0 V as it should, but the meter shows only about 0.7 V on **U3 pin 14**, while pin 14 of the neighboring chips reads 5.0 V.',
    },
    {
      ans: 'outVcc',
      md: 'Both inputs of U3 read HIGH, so pin 3 should be LOW, but the probe shows a steady **HIGH** of 5.0 V on pin 3 and U4 pin 5. The pulser on pin 3 cannot make it pulse, and the tracer finds strong pulses at **U3 pin 3**.',
    },
  ];

  EL.exercise({
    id: 'probe-fault-diagnosis',
    subcategory: 'logic-families',
    lesson: 'digital-troubleshooting',
    title: 'Name the fault from the probe readings',
    description: 'NAND gate U3a (74LS00, inputs on pins 1 and 2, output on pin 3) drives input pin 5 of U4. Read the logic-probe, pulser and current-tracer results and name the fault.',
    difficulty: 2,
    generate(rng) {
      const sc = rng.pick(SCEN);
      const others = rng.shuffle(Object.keys(FAULT_TEXT).filter((k) => k !== sc.ans)).slice(0, 4);
      const keys = rng.shuffle([sc.ans].concat(others));
      return {
        type: 'mcq',
        q: 'Gate U3a of a 74LS00 (inputs on pins 1 and 2, output on pin 3) drives input pin 5 of U4. ' + sc.md + ' What is the most likely fault?',
        choices: keys.map((k) => FAULT_TEXT[k]),
        answer: keys.indexOf(sc.ans),
        fixedOrder: true,
        solution: [
          'Answer: **' + FAULT_TEXT[sc.ans] + '**.',
          WHY[sc.ans],
        ],
        explain: WHY[sc.ans],
      };
    },
  });
  const WHY = {
    outGnd: 'A node that stays LOW even when pulsed is shorted to a rail. The tracer shows where the pulse current goes: into pin 3 of U3, so the short is in U3’s output.',
    inGnd: 'A node that stays LOW even when pulsed is shorted to a rail. The pulse current flows into U4 pin 5, not into U3: the short is inside U4, at its input.',
    outOpen: 'A floating node of TTL inputs reads about 1.5 V — a bad level — and the inputs act as HIGH. With U3’s inputs correct, its output pin must be disconnected inside the chip.',
    trace: 'The signal is right at the source pin and missing at the destination pin, which floats at a bad level: the connection between them is broken.',
    inOpen: 'The output ignores a pulsing input but can be driven by the pulser, so the output stage and the connection to U4 are fine. An input that is open inside the chip acts as a permanent HIGH, which with pin 2 HIGH holds the NAND output LOW.',
    bridge: 'Two outputs that read correctly when they agree but sit at a bad level when they disagree are fighting each other through a short between them.',
    noVcc: 'Every gate on the chip is wrong and the supply pin is not at +5 V: the chip has no power. Always check power and ground first.',
    outVcc: 'A node stuck HIGH that the pulser cannot move is shorted to +5 V; the tracer shows the pulse current entering U3 pin 3.',
  };

  EL.exercise({
    id: 'half-split-steps',
    subcategory: 'logic-families',
    lesson: 'digital-troubleshooting',
    title: 'How many measurements does half-splitting need?',
    description: 'Each measurement in the middle of the suspect part of a chain halves it: $\\lceil \\log_2 N \\rceil$ measurements find one bad stage among $N$.',
    difficulty: 1,
    generate(rng) {
      if (rng.bool(0.65)) {
        const N = rng.pick([6, 8, 10, 12, 16, 20, 24, 32, 40, 50, 64, 100, 128]);
        const k = Math.ceil(Math.log2(N) - 1e-9);
        return {
          type: 'numeric',
          q: 'A signal passes through a chain of **' + N + '** stages. The input is good and the output is bad, and exactly one stage is faulty. Using half-splitting, what is the largest number of measurements you may need to find the faulty stage?',
          answer: k,
          tolerance: 0,
          calc: { expr: 'log(' + N + ')/log(2)', round: 'up' },
          hint: 'Each measurement at the middle of the suspect stages halves their number. How many halvings take ' + N + ' down to 1?',
          solution: [
            'After $m$ measurements at most $N / 2^m$ stages remain suspect.',
            'We need $2^m \\ge ' + N + '$: $m = \\lceil \\log_2 ' + N + ' \\rceil$ = **' + k + '** (checking stage by stage from the input could take ' + (N - 1) + ').',
          ],
        };
      }
      const m = rng.int(3, 8);
      return {
        type: 'numeric',
        q: 'With half-splitting, what is the longest chain of stages in which you can always find a single faulty stage with at most **' + m + '** measurements?',
        answer: 2 ** m,
        tolerance: 0,
        calc: '2^' + m,
        hint: 'Each measurement halves the number of suspect stages.',
        solution: ['Each measurement halves the suspects, so $m$ measurements handle $2^m$ stages.', '$2^{' + m + '}$ = **' + 2 ** m + '** stages.'],
      };
    },
  });
})();
