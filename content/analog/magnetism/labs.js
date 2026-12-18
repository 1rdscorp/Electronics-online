/* Magnetism & transformers — guided labs. */
(function () {
  'use strict';
  const near = (a, b, tol) => Math.abs(Number(a) - b) <= (tol == null ? Math.abs(b) * 0.005 + 1e-9 : tol);

  /** A finished push of the magnet with the given settings (the sim reports the last completed movement). */
  const pushed = (kind, N, v, pole) => (s) =>
    s.done && s.lastKind === kind && (N == null || s.lastN === N) && (v == null || near(s.lastV, v, 0.01)) && (pole == null || s.lastPole === pole);

  /* ------------------------------------------------------------------ Faraday's law */
  EL.lab({
    id: 'induction-lab',
    subcategory: 'magnetism',
    lesson: 'electromagnetic-induction',
    title: 'Faraday’s law with a magnet and a coil',
    level: 'intermediate',
    minutes: 25,
    intro:
      'A bar magnet is pushed into a coil connected to a center-zero galvanometer. You will measure the peak induced voltage while changing **one thing at a time** — the speed of the magnet, then the number of turns — plot each set of readings, and use the straight lines to predict a reading before you take it. Along the way you will check the direction of the voltage against **Lenz’s law**.',
    objectives: [
      'Show that a voltage is induced only while the flux through the coil is changing',
      'Measure how the peak induced voltage depends on the speed of the magnet',
      'Measure how it depends on the number of turns, and combine the two results',
      'Use Lenz’s law to predict the direction of the needle for in, out and reversed-pole movements',
    ],
    equipment: [
      'Coil, 4 cm long, with 100, 200, 400 or 800 turns',
      'Ferrite bar magnet, 5 cm long, on a motorized slide (0.1–1 m/s)',
      'Center-zero galvanometer (millivolt scale, auto-ranging)',
      'Recorder showing the flux linkage NΦ and the induced voltage against time',
    ],
    sim: { id: 'faraday-induction', params: { N: 200, v: 0.2, pole: 'N' } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Select **200 turns**, set the slide speed to **0.2 m/s** and point the magnet **N end first** toward the coil.',
        check: (s) => s.N === 200 && near(s.v, 0.2, 0.01) && s.pole === 'N',
        apply: { N: 200, v: 0.2, pole: 'N' },
        hint: 'Use the **Turns N** buttons, the **Speed v** slider and the **Magnet** buttons under the picture.',
      },
      {
        title: 'Push the magnet in',
        md:
          'Press **Push in** and watch both graphs. The flux linkage (top) rises as the magnet enters; the induced voltage (bottom) is a single pulse that is largest where the flux is changing fastest. When the magnet stops, the voltage is zero again even though the flux is at its maximum.\n\n' +
          'Record the speed and the **Peak (last movement)** reading.',
        check: pushed('in', 200, 0.2, 'N'),
        apply: { push: 'in' },
        record: [
          { key: 'v1', label: 'Speed v', unit: 'm/s', expect: (s) => s.lastV, tolerance: 0.02 },
          { key: 'p1', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
        question: {
          type: 'mcq',
          q: 'Look at the letters on the coil while the magnet was moving in. What did the near end of the coil become?',
          choices: ['A north pole, pushing the incoming N end away', 'A south pole, pulling the magnet in', 'Nothing — the coil is not magnetized', 'A north pole, but only after the magnet stopped'],
          answer: 0,
          explain: 'The induced current makes the coil an electromagnet whose near end matches the incoming pole, so it **opposes** the motion (Lenz’s law). You have to do work to push the magnet in, and that work is where the electrical energy comes from.',
        },
        hint: 'If the needle has already settled, the peak readout still holds the largest value from the movement.',
      },
      {
        title: 'Pull it out',
        md: 'Now press **Pull out** at the same speed and watch the needle.',
        check: pushed('out', 200, 0.2, 'N'),
        apply: { push: 'out' },
        question: {
          type: 'mcq',
          q: 'Compared with pushing the magnet in, which way did the needle kick when you pulled it out?',
          choices: ['The opposite way', 'The same way', 'It did not move', 'Both ways equally at once'],
          answer: 0,
          explain: 'Pulling out makes the flux **fall** instead of rise, so the induced voltage has the opposite sign. The coil’s near end now becomes a south pole that tries to hold the N end back — it still opposes the motion.',
        },
      },
      {
        title: 'Faster: 0.4 m/s',
        md: 'Keep 200 turns and the N end first. Set the speed to **0.4 m/s** and push the magnet in again. Record the speed and the peak.',
        check: pushed('in', 200, 0.4, 'N'),
        apply: { v: 0.4, push: 'in' },
        record: [
          { key: 'v2', label: 'Speed v', unit: 'm/s', expect: (s) => s.lastV, tolerance: 0.02 },
          { key: 'p2', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'Faster: 0.6 m/s',
        md: 'Set **0.6 m/s**, push in, and record.',
        check: pushed('in', 200, 0.6, 'N'),
        apply: { v: 0.6, push: 'in' },
        record: [
          { key: 'v3', label: 'Speed v', unit: 'm/s', expect: (s) => s.lastV, tolerance: 0.02 },
          { key: 'p3', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'Faster: 0.8 m/s',
        md: 'Set **0.8 m/s**, push in, and record. Notice the pulse on the recorder is now narrower as well as taller: the same change of flux happens in less time.',
        check: pushed('in', 200, 0.8, 'N'),
        apply: { v: 0.8, push: 'in' },
        record: [
          { key: 'v4', label: 'Speed v', unit: 'm/s', expect: (s) => s.lastV, tolerance: 0.02 },
          { key: 'p4', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'Plot peak voltage against speed',
        md: 'Each point is one push. The dashed line is the best straight line through the origin.',
        plot: { x: ['v1', 'v2', 'v3', 'v4'], y: ['p1', 'p2', 'p3', 'p4'], xLabel: 'speed v (m/s)', yLabel: 'peak e (mV)', slopeUnit: 'mV per m/s' },
        question: {
          type: 'mcq',
          q: 'The points lie on a straight line through the origin. What does that show?',
          choices: [
            'The peak voltage is proportional to the speed: twice as fast gives twice the voltage',
            'The peak voltage is the same at every speed',
            'The peak voltage rises with the square of the speed',
            'The total flux in the coil depends on the speed',
          ],
          answer: 0,
          explain: 'The magnet and coil are the same each time, so the total change of flux is the same. Moving faster makes it happen in less time, so $\\Delta\\Phi/\\Delta t$ — and with it $e = N\\,\\Delta\\Phi/\\Delta t$ — goes up in proportion to the speed.',
        },
      },
      {
        title: 'Fewer turns: 100',
        md: 'Now hold the speed at **0.4 m/s** and change the coil. Select **100 turns**, push in, and record the number of turns and the peak.',
        check: pushed('in', 100, 0.4, 'N'),
        apply: { N: 100, v: 0.4, push: 'in' },
        record: [
          { key: 'n1', label: 'Turns N', unit: '', expect: (s) => s.lastN, tolerance: 0.001 },
          { key: 'q1', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'More turns: 400',
        md: 'Select **400 turns**, push in at 0.4 m/s, and record.',
        check: pushed('in', 400, 0.4, 'N'),
        apply: { N: 400, v: 0.4, push: 'in' },
        record: [
          { key: 'n2', label: 'Turns N', unit: '', expect: (s) => s.lastN, tolerance: 0.001 },
          { key: 'q2', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'More turns: 800',
        md: 'Select **800 turns**, push in at 0.4 m/s, and record.',
        check: pushed('in', 800, 0.4, 'N'),
        apply: { N: 800, v: 0.4, push: 'in' },
        record: [
          { key: 'n3', label: 'Turns N', unit: '', expect: (s) => s.lastN, tolerance: 0.001 },
          { key: 'q3', label: 'Peak induced voltage', unit: 'mV', expect: (s) => s.peak },
        ],
      },
      {
        title: 'Plot peak voltage against turns',
        md: 'Same speed, same magnet — only the number of turns changed. Your 200-turn reading at 0.4 m/s from earlier would sit on this line too.',
        plot: { x: ['n1', 'n2', 'n3'], y: ['q1', 'q2', 'q3'], xLabel: 'turns N', yLabel: 'peak e (mV)', slopeUnit: 'mV per turn' },
        question: {
          type: 'mcq',
          q: 'Why does doubling the number of turns double the induced voltage?',
          choices: [
            'Every turn has the same voltage induced in it, and the turns are in series, so their voltages add',
            'More turns make the magnet stronger',
            'More turns make the magnet move faster',
            'The resistance of the coil doubles',
          ],
          answer: 0,
          explain: 'The same flux change cuts every turn, so each turn produces the same small voltage. The turns are connected end to end, so the coil’s voltage is that amount multiplied by N.',
        },
      },
      {
        title: 'Predict before you measure',
        md: 'Use your results to predict the peak for **800 turns at 0.8 m/s** — twice the speed of your last reading with the same coil. Write your prediction down.',
        record: [{ key: 'pred', label: 'Predicted peak for 800 turns at 0.8 m/s', unit: 'mV', expect: (s, d) => 2 * d.q3, tolerance: 0.06 }],
        hint: 'Your 800-turn reading was taken at 0.4 m/s. The peak voltage is proportional to the speed.',
      },
      {
        title: 'Test the prediction',
        md: 'Set **800 turns** and **0.8 m/s**, push in, and record the actual peak. It should agree with your prediction to within a few percent.',
        check: pushed('in', 800, 0.8, 'N'),
        apply: { N: 800, v: 0.8, push: 'in' },
        record: [{ key: 'pk', label: 'Measured peak, 800 turns at 0.8 m/s', unit: 'mV', expect: (s) => s.peak }],
      },
      {
        title: 'Reverse the magnet',
        md: 'Turn the magnet around so the **S end** goes in first, and push it in at any speed. Watch the coil’s end letters and the needle.',
        check: (s) => s.done && s.lastKind === 'in' && s.lastPole === 'S',
        apply: { pole: 'S', push: 'in' },
        question: {
          type: 'mcq',
          q: 'Compared with pushing the N end in, which way does the needle kick when the S end goes in?',
          choices: ['The opposite way, and the near end of the coil becomes S', 'The same way, and the coil end becomes N', 'It does not move: the S end has no flux', 'The opposite way, and the near end of the coil becomes N'],
          answer: 0,
          explain: 'Reversing the magnet reverses the flux, so the change of flux — and the induced voltage — reverses too. The coil’s near end becomes S to repel the incoming S end: Lenz’s law again.',
        },
      },
    ],
    conclusion:
      'The induced voltage appeared only while the magnet was moving, and its peak was **proportional to the speed** and **proportional to the number of turns** — exactly what $e = N\\,\\Delta\\Phi/\\Delta t$ says, because a faster movement makes the same flux change in less time, and every extra turn adds its own share. Combining the two let you predict a reading before you took it. The direction always made the coil oppose the movement (Lenz’s law): reversing the motion or the magnet reversed the needle.',
  });

  /* ------------------------------------------------------------------ Transformer */
  EL.lab({
    id: 'transformer-lab',
    subcategory: 'ac-circuits',
    lesson: 'transformers',
    title: 'Turns ratio, currents and power in a transformer',
    level: 'intermediate',
    minutes: 25,
    intro:
      'You will feed a transformer from 120 V, 60 Hz and change the number of secondary turns to find how the output voltage depends on the turns ratio. Then you will load the secondary and measure both currents, compare the power in and out, find the resistance the supply “sees”, and finally switch to a real transformer to measure its efficiency and see what happens when the primary has too few turns.',
    objectives: [
      'Measure the secondary voltage for several turns ratios and show that $V_s/V_p = N_s/N_p$',
      'Show that the currents change in the inverse ratio, so power in equals power out in an ideal transformer',
      'Calculate and measure the load resistance reflected into the primary',
      'Measure the efficiency of a real transformer and recognize core saturation',
    ],
    equipment: [
      'AC supply, 120 V, 60 Hz (through a fused, isolated bench supply)',
      'Laminated-core transformer with a 1000-turn primary and tapped secondary (10–4000 turns)',
      'Load resistors: 10 Ω and 8 Ω, plus open circuit',
      'Two AC ammeters (A1, A2) and two AC voltmeters (V1, V2) reading rms values',
    ],
    sim: { id: 'transformer-inside', params: { V: 120, f: 60, Np: 1000, Ns: 100, RL: 'open', model: 'ideal' } },
    steps: [
      {
        title: 'Set up the bench',
        md: 'Set the supply to **120 V, 60 Hz**, the primary to **1000 turns** and the secondary to **100 turns**. Leave the secondary **open** (no load) and select the **ideal** model.',
        check: (s) => s.V === 120 && s.f === 60 && s.Np === 1000 && s.Ns === 100 && s.RL === 'open' && s.model === 'ideal',
        apply: { V: 120, f: 60, Np: 1000, Ns: 100, RL: 'open', model: 'ideal' },
        hint: 'The supply, turns, load and model controls are under the drawing.',
      },
      {
        title: 'Measure V2 with 100 secondary turns',
        md: 'Read **V2** on the secondary voltmeter. Record the turns ratio $N_s/N_p$ as a number (100/1000) and the voltage.',
        check: (s) => s.Np === 1000 && s.Ns === 100 && s.model === 'ideal',
        apply: { Np: 1000, Ns: 100 },
        record: [
          { key: 'r1', label: '$N_s/N_p$', unit: '', expect: (s) => s.Ns / s.Np, tolerance: 0.01 },
          { key: 'u1', label: 'Secondary voltage V2', unit: 'V', expect: (s) => s.V2, tolerance: 0.02 },
        ],
      },
      {
        title: '200 secondary turns',
        md: 'Change the secondary to **200 turns** and record again.',
        check: (s) => s.Np === 1000 && s.Ns === 200 && s.model === 'ideal',
        apply: { Ns: 200 },
        record: [
          { key: 'r2', label: '$N_s/N_p$', unit: '', expect: (s) => s.Ns / s.Np, tolerance: 0.01 },
          { key: 'u2', label: 'Secondary voltage V2', unit: 'V', expect: (s) => s.V2, tolerance: 0.02 },
        ],
      },
      {
        title: '50 secondary turns',
        md: 'Change the secondary to **50 turns** and record.',
        check: (s) => s.Np === 1000 && s.Ns === 50 && s.model === 'ideal',
        apply: { Ns: 50 },
        record: [
          { key: 'r3', label: '$N_s/N_p$', unit: '', expect: (s) => s.Ns / s.Np, tolerance: 0.01 },
          { key: 'u3', label: 'Secondary voltage V2', unit: 'V', expect: (s) => s.V2, tolerance: 0.02 },
        ],
      },
      {
        title: 'Step up: 2000 secondary turns',
        md: 'Now give the secondary **more** turns than the primary: select **2000 turns** and record. This is a step-up transformer.',
        check: (s) => s.Np === 1000 && s.Ns === 2000 && s.model === 'ideal',
        apply: { Ns: 2000 },
        record: [
          { key: 'r4', label: '$N_s/N_p$', unit: '', expect: (s) => s.Ns / s.Np, tolerance: 0.01 },
          { key: 'u4', label: 'Secondary voltage V2', unit: 'V', expect: (s) => s.V2, tolerance: 0.02 },
        ],
        hint: 'This is a simulated bench. On a real one both windings are dangerous here, the 120 V primary as much as the 240 V secondary: you would switch off and unplug the supply before touching any terminal.',
      },
      {
        title: 'Plot V2 against the turns ratio',
        md: 'Each point is one secondary. The dashed line is the best straight line through the origin.',
        plot: { x: ['r1', 'r2', 'r3', 'r4'], y: ['u1', 'u2', 'u3', 'u4'], xLabel: 'Ns / Np', yLabel: 'V2 (V)', slopeUnit: 'V' },
        question: {
          type: 'mcq',
          q: 'The slope of the line is 120 V. What does that tell you?',
          choices: [
            '$V_2 = V_1 \\times N_s/N_p$: the slope is the primary voltage',
            'Every transformer gives 120 V out',
            'The secondary voltage does not depend on the turns',
            'The slope is the current in the primary',
          ],
          answer: 0,
          explain: 'A straight line through the origin with slope 120 V means $V_2 = 120 \\times N_s/N_p$. Each turn of either winding has the same voltage induced in it, 0.12 V per turn here, so the secondary voltage is simply that multiplied by its own number of turns.',
        },
      },
      {
        title: 'Add a load',
        md: 'Go back to **100 secondary turns** and connect the **10 Ω** load. Current now flows in the secondary — and the primary current rises to match. Record both currents.',
        check: (s) => s.Np === 1000 && s.Ns === 100 && s.RL === 10 && s.model === 'ideal',
        apply: { Ns: 100, RL: 10 },
        record: [
          { key: 'i2', label: 'Secondary current I2', unit: 'A', expect: (s) => s.I2, tolerance: 0.02 },
          { key: 'i1', label: 'Primary current I1', unit: 'mA', expect: (s) => s.I1 * 1000, tolerance: 0.02 },
        ],
        hint: 'A1 is in the primary circuit, A2 in the secondary. A1 reads in milliamps.',
      },
      {
        title: 'Power in and power out',
        md: 'Use your readings to work out the power taken from the supply, $P_{in} = V_1 I_1$, and the power delivered to the load, $P_{out} = V_2 I_2$ (V2 is still 12 V). Then compare with the power readouts.',
        record: [
          { key: 'pin', label: 'Power in $V_1 I_1$', unit: 'W', expect: (s, d) => 120 * (d.i1 / 1000), tolerance: 0.03 },
          { key: 'pout', label: 'Power out $V_2 I_2$', unit: 'W', expect: (s, d) => 12 * d.i2, tolerance: 0.03 },
        ],
        question: {
          type: 'mcq',
          q: 'The voltage went down by a factor of 10. What happened to the current?',
          choices: ['It went up by a factor of 10, so the power is the same on both sides', 'It went down by a factor of 10 as well', 'It stayed the same', 'It went up by a factor of 100'],
          answer: 0,
          explain: 'An ideal transformer has no losses, so $V_1 I_1 = V_2 I_2$. If the voltage is stepped down by 10, the current is stepped up by 10: 0.12 A in the primary becomes 1.2 A in the secondary.',
        },
      },
      {
        title: 'What does the supply see?',
        md: 'The supply only “knows” that 120 V drives 120 mA into the primary — as if a single resistor were connected there.',
        question: {
          type: 'numeric',
          q: 'With $N_p/N_s = 10$ and an **8 Ω** load on the secondary, what resistance does the supply see?',
          answer: 800,
          unit: 'Ω',
          calc: '10^2*8',
          explain: 'The reflected resistance is $(N_p/N_s)^2 \\times R_L = 10^2 \\times 8 = 800$ Ω. Check it with the 10 Ω load you already have: $100 \\times 10 = 1000$ Ω, and indeed 120 V ÷ 0.12 A = 1000 Ω.',
        },
      },
      {
        title: 'Check the reflected load',
        md: 'Change the load to **8 Ω** and read **Load seen by the source**. It should match your calculation.',
        check: (s) => s.Np === 1000 && s.Ns === 100 && s.RL === 8 && s.model === 'ideal',
        apply: { RL: 8 },
        record: [{ key: 'zin', label: 'Load seen by the source', unit: 'Ω', expect: (s) => s.Zin, tolerance: 0.02 }],
      },
      {
        title: 'A real transformer',
        md: 'Put the **10 Ω** load back and switch to the **real** model, which adds winding resistance, core losses and a magnetizing current. Record the power in, the power out and the efficiency.',
        check: (s) => s.Np === 1000 && s.Ns === 100 && s.RL === 10 && s.model === 'real',
        apply: { RL: 10, model: 'real' },
        record: [
          { key: 'pinR', label: 'Power in', unit: 'W', expect: (s) => s.Pin, tolerance: 0.03 },
          { key: 'poutR', label: 'Power out', unit: 'W', expect: (s) => s.Pout, tolerance: 0.03 },
          { key: 'eff', label: 'Efficiency', unit: '%', expect: (s) => s.eff, tolerance: 0.01 },
        ],
        question: {
          type: 'mcq',
          q: 'Where does the missing power go?',
          choices: [
            'It heats the copper windings ($I^2R$) and the iron core (eddy currents and hysteresis)',
            'It is stored in the core and given back later',
            'It is reflected back into the supply',
            'Nowhere: a real transformer is 100 % efficient',
          ],
          answer: 0,
          explain: 'Copper loss is the $I^2R$ heating of both windings and grows with the load current. Core loss — eddy currents and hysteresis — depends on the flux and is present even with no load. Both end up as heat, which is why transformers get warm.',
        },
      },
      {
        title: 'Too few primary turns',
        md: 'Keep the real model and change the primary to **500 turns** (and the secondary to 50, so the ratio is still 10:1). Watch the **core flux density** and the primary current.',
        check: (s) => s.Np === 500 && s.Ns === 50 && s.model === 'real',
        apply: { Np: 500, Ns: 50 },
        record: [{ key: 'bpk', label: 'Peak core flux density', unit: 'T', expect: (s) => s.Bpk, tolerance: 0.03 }],
        question: {
          type: 'mcq',
          q: 'Halving the primary turns doubled the flux density and the core saturated. Why?',
          choices: [
            'Each turn must now support twice the voltage, so the flux has to change twice as much each cycle',
            'Fewer turns means less flux',
            'The load current magnetizes the core',
            'The frequency doubled',
          ],
          answer: 0,
          explain: 'The primary’s induced voltage must balance the supply, and $V = 4.44\\,f N_p \\Phi_{max}$. With half the turns, $\\Phi_{max}$ — and the flux density — must double. Above about 1.5 T the iron saturates, its permeability collapses and the magnetizing current shoots up: the transformer overheats. That is why a transformer’s voltage and frequency ratings matter.',
        },
      },
    ],
    conclusion:
      'The secondary voltage was proportional to the turns ratio, $V_2 = V_1 N_s/N_p$, with a slope equal to the supply voltage. Loading the secondary drew a primary current in the **inverse** ratio, so in the ideal transformer power in equaled power out, and the supply saw the load multiplied by $(N_p/N_s)^2$. The real transformer lost a few percent as heat in the copper and the core, and with too few primary turns for the supply its core saturated — the turns, voltage and frequency of a transformer are designed together.',
  });
})();
