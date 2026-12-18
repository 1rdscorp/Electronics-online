/* Lesson: Analog and digital multimeters */
(function () {
  'use strict';

  const FONT = 'font-family="system-ui,sans-serif"';
  const txt = (x, y, s, o) => {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 13) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.bold ? ' font-weight="600"' : '') + ' fill="' + (o.color || 'var(--c-ink)') + '" ' + FONT + '>' + s + '</text>';
  };
  const ln = (pts, o) => '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="' + ((o && o.color) || 'var(--c-wire)') + '" stroke-width="' + ((o && o.w) || 2.2) + '" stroke-linejoin="round" stroke-linecap="round"' + (o && o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + (o && o.op ? ' opacity="' + o.op + '"' : '') + '/>';
  const dot = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="var(--c-wire)"/>';
  const meter = (x, y, letter, col) => '<circle cx="' + x + '" cy="' + y + '" r="16" fill="var(--c-bg)" stroke="' + col + '" stroke-width="2.4"/>' + txt(x, y + 5, letter, { anchor: 'middle', bold: true, size: 15, color: col });
  const resistor = (x, y1, y2) => ln([[x, y1], [x, y1 + 30], [x - 8, y1 + 35], [x + 8, y1 + 43], [x - 8, y1 + 51], [x + 8, y1 + 59], [x - 8, y1 + 67], [x + 8, y1 + 75], [x, y1 + 80], [x, y2]]);
  const battery = (x, y, op) => ln([[x - 15, y], [x + 15, y]], { w: 2.4, op }) + ln([[x - 8, y + 9], [x + 8, y + 9]], { w: 5, op }) + txt(x - 22, y - 2, '+', { size: 13, bold: true, color: 'var(--c-pos)' });

  /* How to connect a meter for V, I and R. */
  function connectSvg(narrow) {
    const W = narrow ? 250 : 690;
    const H = narrow ? 690 : 240;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + (narrow ? 340 : 690) + 'px" role="img" aria-label="A voltmeter connects across a component, an ammeter is inserted in series by breaking the circuit, and an ohmmeter measures a component with the power off">';
    const panels = [
      { title: 'Voltage: across (in parallel)', note: ['circuit on, red lead to the', 'more positive point'], kind: 'V' },
      { title: 'Current: in series', note: ['break the circuit and let the', 'current flow through the meter'], kind: 'A' },
      { title: 'Resistance: power off', note: ['no supply connected; lift one', 'end if other parts are in parallel'], kind: 'R' },
    ];
    panels.forEach((p, i) => {
      const ox = narrow ? 10 : 10 + i * 228;
      const oy = narrow ? i * 230 : 0;
      const xb = ox + 40;
      const xr = ox + 150;
      const yT = oy + 62;
      const yB = oy + 172;
      s += txt(ox + 110, oy + 24, p.title, { anchor: 'middle', bold: true, size: 13.5 });
      // battery branch
      if (p.kind === 'R') {
        s += battery(xb, oy + 112, 0.3);
        s += ln([[xb, yT], [xb, oy + 112]], { op: 0.3 }) + ln([[xb, oy + 121], [xb, yB]], { op: 0.3 });
        s += ln([[xb, yT], [xb + 30, yT]], { op: 0.3 }) + ln([[xb, yB], [xr, yB]]);
        s += ln([[xb + 50, yT], [xr, yT]]);
        s += txt(xb + 4, oy + 92, 'off', { size: 11, color: 'var(--c-muted)' });
      } else {
        s += battery(xb, oy + 112);
        s += ln([[xb, yT], [xb, oy + 112]]) + ln([[xb, oy + 121], [xb, yB]]) + ln([[xb, yB], [xr, yB]]);
        if (p.kind === 'A') s += ln([[xb, yT], [ox + 79, yT]]) + ln([[ox + 111, yT], [xr, yT]]) + meter(ox + 95, yT, 'A', 'var(--c-trace2)');
        else s += ln([[xb, yT], [xr, yT]]);
      }
      s += resistor(xr, yT, yB);
      s += txt(xr - 14, oy + 120, 'R', { anchor: 'end', bold: true, size: 13 });
      if (p.kind !== 'A') {
        const col = p.kind === 'V' ? 'var(--c-trace1)' : 'var(--c-accent)';
        s += ln([[xr, oy + 78], [xr + 45, oy + 78], [xr + 45, oy + 101]]) + ln([[xr + 45, oy + 133], [xr + 45, oy + 156], [xr, oy + 156]]);
        s += dot(xr, oy + 78) + dot(xr, oy + 156);
        s += meter(xr + 45, oy + 117, p.kind === 'V' ? 'V' : 'Ω', col);
      }
      p.note.forEach((t, k) => (s += txt(ox + 110, oy + 198 + k * 16, t, { anchor: 'middle', size: 11.5, color: 'var(--c-muted)' })));
    });
    s += '</svg>';
    return s;
  }

  /* Accuracy versus precision: repeated readings of the same 5.000 V source on three meters. */
  function errorsSvg(narrow) {
    const W = narrow ? 260 : 690;
    const H = narrow ? 480 : 170;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + (narrow ? 340 : 690) + 'px" role="img" aria-label="Ten readings of a 5.000 volt source on three meters: one precise and accurate, one precise but offset, one scattered but centered on the true value">';
    const panels = [
      { title: 'Accurate and precise', sub: 'tight, centered on 5.000 V', pts: [-0.004, -0.002, -0.001, 0, 0, 0.001, 0.002, 0.003, -0.003, 0.001] },
      { title: 'Precise, not accurate', sub: 'tight, but all about 0.03 V high', pts: [0.027, 0.029, 0.03, 0.031, 0.03, 0.032, 0.028, 0.03, 0.033, 0.029] },
      { title: 'Accurate on average, not precise', sub: 'centered, but widely scattered', pts: [-0.035, -0.022, -0.012, -0.004, 0.006, 0.011, 0.02, 0.031, 0.038, -0.028] },
    ];
    panels.forEach((p, i) => {
      const ox = narrow ? 10 : 10 + i * 228;
      const oy = narrow ? i * 160 : 0;
      const x0 = ox + 14, x1 = ox + 214, xm = (x0 + x1) / 2;
      const X = (d) => xm + (d / 0.05) * ((x1 - x0) / 2);
      const ya = oy + 112;
      s += txt(ox + 114, oy + 22, p.title, { anchor: 'middle', bold: true, size: 13.5 });
      s += txt(ox + 114, oy + 40, p.sub, { anchor: 'middle', size: 11.5, color: 'var(--c-muted)' });
      s += ln([[x0, ya], [x1, ya]], { w: 1.6, color: 'var(--c-muted)' });
      [-0.04, -0.02, 0, 0.02, 0.04].forEach((d) => { s += ln([[X(d), ya - 4], [X(d), ya + 4]], { w: 1.4, color: 'var(--c-muted)' }); });
      s += ln([[xm, oy + 54], [xm, ya + 6]], { w: 1.6, color: 'var(--c-good)', dash: '5 4' });
      s += txt(X(-0.04), ya + 22, '4.96', { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
      s += txt(xm, ya + 22, '5.00', { anchor: 'middle', size: 11, bold: true, color: 'var(--c-good)' });
      s += txt(X(0.04), ya + 22, '5.04 V', { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
      p.pts.forEach((d, k) => { s += '<circle cx="' + X(d).toFixed(1) + '" cy="' + (ya - 12 - (k % 4) * 11) + '" r="4.2" fill="var(--c-accent)" opacity="0.85"/>'; });
    });
    return s + '</svg>';
  }

  EL.lesson({
    id: 'multimeters',
    subcategory: 'dc-circuits',
    title: 'Analog and digital multimeters',
    summary: 'What is inside analog and digital multimeters, how to turn a movement into an ammeter or voltmeter, how a meter disturbs what it measures, and how to measure safely.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how a moving-coil (d’Arsonval) movement turns current into deflection',
      'Calculate shunt and multiplier resistors, and a voltmeter’s resistance from its ohms-per-volt rating',
      'Predict and correct for meter loading error in high-resistance circuits',
      'Describe how a DMM works — high input resistance, ADC, counts, resolution and accuracy',
      'Measure voltage, current, resistance, continuity and diodes correctly, using fused inputs and the right CAT rating',
    ],
    references: [
      { book: 'grob', where: 'Chapter 8, Analog and Digital Multimeters (8–1 Moving-Coil Meter, 8–2 Meter Shunts, 8–3 Voltmeters, 8–4 Loading Effect of a Voltmeter, 8–5 Ohmmeters, 8–6 Multimeters, 8–7 Digital Multimeter (DMM), 8–8 Meter Applications, 8–9 Checking Continuity with the Ohmmeter)' },
      { book: 'floyd', where: 'Chapter 2, 2–7 Basic Circuit Measurements (DMM and analog multimeter, measuring voltage, current and resistance); Chapter 6, 6–4 Loading Effect of a Voltmeter' },
      { book: 'scherz', where: 'Chapter 7, 7.3.4 A Note on Measurement Errors; Appendix B, Error Analysis (B.1, B.2)' },
      { book: 'maini', where: 'Chapter 16, 16.6 Digital Multimeter (16.6.1–16.6.3)' },
    ],
    tags: ['multimeter', 'DMM', 'analog meter', 'd’Arsonval', 'shunt', 'multiplier', 'ohms per volt', 'loading', 'resolution', 'continuity', 'CAT rating', 'safety'],
    blocks: [
      {
        type: 'text',
        md:
          'A [[multimeter]] is the first instrument every electronics worker buys and the one they use most: a voltmeter, an ammeter and an ohmmeter in one box, selected by a dial. ' +
          'It is easy to treat it as a magic window that shows the true value. It is not. To measure anything the meter has to become **part of the circuit**, and it changes that circuit a little — sometimes a lot.\n\n' +
          'Knowing what is inside the meter tells you when you can trust the reading, which jack and range to use, and how not to destroy the meter (or yourself).',
      },
      {
        type: 'text',
        md:
          '## The moving-coil movement\n\n' +
          'Classic analog meters are built around the **[[moving-coil meter|moving-coil]]** or **d’Arsonval** movement:\n\n' +
          '* A **permanent magnet** with curved pole pieces and a soft-iron **core** between them makes a strong, **radial** field in the narrow gap.\n' +
          '* A light **coil** of fine wire sits in that gap, free to turn on pivots or a taut metal band. The pointer is fixed to it.\n' +
          '* Current through the coil makes each of its sides feel a force ($F = BIL$), one up and one down, so the coil turns.\n' +
          '* Two spiral **hairsprings** resist the turning, harder the further it turns; they also carry the current in and out of the coil.\n\n' +
          'The pointer settles where the spring torque balances the magnetic torque. Because the field is radial, the magnetic torque depends only on the current, so the **deflection is proportional to the current** and the scale is evenly spaced. ' +
          'The coil is wound on an aluminum frame: as it moves, eddy currents in the frame brake it, so the pointer settles quickly instead of swinging back and forth.',
      },
      {
        type: 'sim',
        id: 'moving-coil-meter',
        title: 'Inside the moving-coil meter',
        caption: 'Slide the current and watch the coil turn until the two torques balance. Press **Switch on** to see the damped swing, **reverse the leads** to see why polarity matters, then build an **ammeter** or a **voltmeter** around the same movement.',
      },
      {
        type: 'text',
        md:
          'A movement is described by two numbers: its **full-scale current** $I_{fs}$, the current that sends the pointer to the end of the scale, and its **coil resistance** $R_m$. A sensitive movement might be 50 µA and 2 kΩ; a rugged one 1 mA and 100 Ω. ' +
          'At full scale the coil has only $I_{fs} R_m$ across it — 0.1 V for both of these — so on its own a movement is a very small-range meter. Resistors extend it.',
      },
      {
        type: 'text',
        md:
          '## Ammeters: the shunt\n\n' +
          'To read a larger current, put a small **[[shunt resistor]]** in **parallel** with the movement. Most of the current goes through the shunt; a fixed fraction goes through the coil. ' +
          'At full scale the coil carries $I_{fs}$ and the shunt carries the rest, and both have the same voltage $I_{fs} R_m$ across them:',
      },
      {
        type: 'formula',
        tex: 'R_{sh} = \\frac{I_{fs} R_m}{I_{range} - I_{fs}} = \\frac{R_m}{n - 1}',
        caption: 'Shunt resistance for a current range.',
        where: [
          ['R_{sh}', 'shunt resistance, in ohms'],
          ['I_{fs}', 'full-scale current of the movement'],
          ['R_m', 'resistance of the movement'],
          ['I_{range}', 'current that should give full-scale deflection'],
          ['n', 'how many times the range is to be extended, $I_{range}/I_{fs}$'],
        ],
      },
      {
        type: 'example',
        title: 'A 100 mA range',
        problem: 'A 1 mA, 100 Ω movement must read 100 mA at full scale. Find the shunt resistance and the resistance of the finished ammeter.',
        steps: [
          'Voltage across the movement at full scale: $1 \\text{ mA} \\times 100\\,\\Omega$ = 0.1 V.',
          'The shunt carries $100 - 1$ = 99 mA at that voltage: $R_{sh} = 0.1 / 0.099$ = **1.0101 Ω**.',
          'Meter resistance: $100 \\parallel 1.0101$ = **1.0 Ω** — small, so the meter barely changes the current it measures.',
        ],
        answer: 'R_sh ≈ 1.01 Ω; the ammeter is about 1 Ω.',
      },
      {
        type: 'keys',
        calc: [{ expr: '1e-3*100', label: 'Coil voltage at full scale', store: 'A', unit: 'V' }, { expr: 'A/(100e-3-1e-3)', label: 'Shunt resistance' }],
        unit: 'Ω',
        title: 'On the calculator: the shunt for the 100 mA range',
        caption: 'Subtract the coil’s 1 mA from the range before dividing. Leaving it out gives 1.000 Ω, which makes the meter read 1 % low.',
      },
      {
        type: 'text',
        md:
          'An [[ammeter]] goes **in series**, so it must have a **low** resistance. Multi-range meters use a tapped “universal” (Ayrton) shunt so that the movement is never left without a shunt while the range switch is turning — a moment unshunted on a high current would wreck it.\n\n' +
          '## Voltmeters: the multiplier\n\n' +
          'To read a larger voltage, put a large **[[multiplier resistor]]** in **series** with the movement. At full-scale voltage the total resistance must allow exactly $I_{fs}$:',
      },
      {
        type: 'formula',
        tex: 'R_{mult} = \\frac{V_{range}}{I_{fs}} - R_m',
        caption: 'Multiplier resistance for a voltage range.',
        where: [
          ['R_{mult}', 'series multiplier resistance, in ohms'],
          ['V_{range}', 'voltage that should give full-scale deflection'],
          ['I_{fs}, R_m', 'full-scale current and resistance of the movement'],
        ],
      },
      {
        type: 'example',
        title: 'A 10 V range',
        problem: 'Turn the same 1 mA, 100 Ω movement into a 10 V voltmeter.',
        steps: [
          'Total resistance needed: $10 \\text{ V} / 1 \\text{ mA}$ = 10 kΩ.',
          'Subtract the coil: $R_{mult} = 10\\,000 - 100$ = **9.9 kΩ**.',
          'The voltmeter’s resistance is 10 kΩ on this range.',
        ],
        answer: 'R_mult = 9.9 kΩ.',
      },
      {
        type: 'text',
        md:
          '### Ohms per volt\n\n' +
          'Notice that every volt of range needs $1/I_{fs}$ ohms of total resistance. That figure — the **[[ohms-per-volt rating]]** or **sensitivity** — is printed on the dial of every analog meter. The voltmeter’s resistance on any range is the sensitivity times that range:',
      },
      {
        type: 'formula',
        tex: 'S = \\frac{1}{I_{fs}}, \\qquad R_V = S \\times V_{range}',
        caption: 'Sensitivity and voltmeter resistance of an analog meter.',
        where: [
          ['S', 'sensitivity, in ohms per volt (Ω/V)'],
          ['R_V', 'resistance of the voltmeter on the selected range'],
          ['V_{range}', 'the full-scale voltage of the range in use (not the reading)'],
        ],
      },
      {
        type: 'text',
        md: 'A 50 µA movement gives 20 kΩ/V, so on its 10 V range the meter is 200 kΩ and on the 50 V range 1 MΩ. A 1 mA movement gives only 1 kΩ/V. The **higher** the sensitivity, the less the meter disturbs the circuit — and the **higher** the range you choose, the higher its resistance.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A meter has a 20 kΩ/V sensitivity. What is its resistance on the 2.5 V range?',
          answer: 50000,
          unit: 'Ω',
          tolerance: 0.01,
          calc: '20e3*2.5',
          explain: '$R_V = S \\times V_{range}$ = 20 kΩ/V × 2.5 V = **50 kΩ**.',
        },
      },
      {
        type: 'text',
        md:
          '## Meter loading\n\n' +
          'A [[voltmeter]] is connected **across** the part you measure, so its resistance goes **in parallel** with that part. In a low-resistance circuit that hardly matters. In a high-resistance circuit the meter takes a real share of the current, the voltage falls, and the meter reads low. This is the **[[loading effect]]** of a voltmeter.\n\n' +
          'The easy way to see how much: from the meter’s terminals, any circuit looks like a source in series with a resistance $R_{TH}$ (for a divider, $R_1 \\parallel R_2$). The meter and $R_{TH}$ then form a divider of their own:',
      },
      {
        type: 'formula',
        tex: 'V_{read} = V_{true}\\,\\frac{R_M}{R_M + R_{TH}}',
        caption: 'Reading of a voltmeter of resistance $R_M$. The relative error is $-R_{TH}/(R_M + R_{TH})$, close to $-R_{TH}/R_M$ when the meter is much larger.',
        where: [
          ['V_{true}', 'the voltage with no meter connected'],
          ['R_M', 'meter resistance (sensitivity × range, or about 10 MΩ for a DMM)'],
          ['R_{TH}', 'resistance of the circuit seen from the meter’s terminals'],
        ],
      },
      {
        type: 'example',
        title: 'Measuring the middle of a high-value divider',
        problem: 'A 12 V supply feeds two 100 kΩ resistors in series. What does a meter read across the lower one if it is (a) a 20 kΩ/V analog meter on its 10 V range, (b) the same meter on its 50 V range, (c) a DMM with 10 MΩ input?',
        steps: [
          'True value: 6.00 V. Seen from the meter, $R_{TH} = 100\\text{ k} \\parallel 100\\text{ k}$ = 50 kΩ.',
          '(a) $R_M$ = 20 kΩ/V × 10 V = 200 kΩ. $V = 6 \\times 200/250$ = **4.80 V** — 20 % low.',
          '(b) $R_M$ = 20 kΩ/V × 50 V = 1 MΩ. $V = 6 \\times 1000/1050$ = **5.71 V** — 4.8 % low, but the pointer is down at 11 % of the scale.',
          '(c) $R_M$ = 10 MΩ. $V = 6 \\times 10\\,000/10\\,050$ = **5.97 V** — 0.5 % low.',
        ],
        answer: '4.80 V, 5.71 V and 5.97 V against a true 6.00 V.',
      },
      {
        type: 'sim',
        id: 'meter-loading',
        title: 'Meter loading',
        caption: 'Compare the four meters on the 100 kΩ divider, then switch to 10 kΩ resistors and to 1 MΩ ones. Watch the meter resistance $R_M$ appear in parallel with $R_2$ and pull $V_{out}$ down.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Rule of thumb',
        md: 'For an error under about 10 %, the meter should have at least **10 times** the resistance of the circuit it is measuring; for about 1 %, **100 times**. A DMM easily manages this in most transistor circuits, but not in megohm circuits (high-value dividers, some sensors and old vacuum-tube gear).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A test point sits at a true 8.0 V and looks like 10 kΩ to anything connected to it ($R_{TH}$ = 10 kΩ). What does a 1 kΩ/V analog meter read there on its 10 V range?',
          answer: 4,
          unit: 'V',
          tolerance: 0.02,
          hint: 'Find the meter’s resistance on this range first; it forms a divider with $R_{TH}$.',
          calc: [{ expr: '1e3*10', label: 'Meter resistance $R_M$', store: 'A', unit: 'Ω' }, { expr: '8*A/(A+10e3)', label: 'Reading' }],
          explain: '$R_M$ = 1 kΩ/V × 10 V = 10 kΩ, the same as $R_{TH}$, so the meter gets only half: $8 \\times 10/(10 + 10)$ = **4.0 V**, which is 50 % low. A 10 MΩ DMM would read $8 \\times 10\\,000/10\\,010$ = 7.99 V.',
        },
      },
      {
        type: 'text',
        md:
          'Ammeters load circuits too: their small resistance is added **in series**. The voltage across the meter — the **[[burden voltage]]**, often around 0.1 to 0.2 V at full scale — is taken from the circuit, which matters in low-voltage circuits.\n\n' +
          '## The analog ohmmeter\n\n' +
          'An analog **[[ohmmeter]]** adds a small battery and a zero-adjust resistor to the movement. Short the probes and adjust for full scale: that is **0 Ω**. Any resistance between the probes reduces the current, so the scale runs **backward** (0 Ω on the right, ∞ on the left) and is crowded at the high end. ' +
          'Mid-scale corresponds to a resistance equal to the meter’s own internal resistance on that range. Always re-zero after changing range, and never use an ohmmeter on a powered circuit.',
      },
      {
        type: 'text',
        md:
          '## Inside a digital multimeter\n\n' +
          'A **DMM** has no moving parts. Everything is turned into a small DC voltage and measured by an **analog-to-digital converter** (ADC):\n\n' +
          '* **Voltage:** the input goes into a precision divider with a total of about **10 MΩ** on every range, so the input resistance is high and constant.\n' +
          '* **Current:** the current flows through an internal shunt and the meter measures the voltage across it.\n' +
          '* **Resistance:** the meter drives a small known current through the part and measures the voltage across it.\n\n' +
          'Most handheld meters use a **dual-slope integrating** ADC: it charges a capacitor from the input for a fixed time, then times how long a reference takes to discharge it. It is slow (a few readings per second) but very accurate, and it averages out noise and power-line hum.',
      },
      {
        type: 'text',
        md:
          '### Counts, digits and resolution\n\n' +
          'A DMM is described by its **[[display counts|counts]]**: the largest number its display can show plus one. A “3½-digit” meter shows up to 1999 (2000 counts): three full digits and a leading digit that can only be 0 or 1. Many modern meters have 4000 or 6000 counts. ' +
          'The **[[meter resolution|resolution]]**, the smallest step it can show, is the range divided by the counts.',
      },
      {
        type: 'formula',
        tex: '\\delta = \\frac{V_{range}}{N}',
        caption: 'Resolution: the smallest step the display can show on a range.',
        where: [
          ['\\delta', 'resolution: the value of one step of the last digit'],
          ['N', 'display counts (6000 for a “6000-count” meter)'],
        ],
      },
      {
        type: 'formula',
        tex: '\\Delta V = \\pm(p\\,\\% \\times V_{read} + n\\,\\delta)',
        caption: 'The usual accuracy specification, written ±(p % of reading + n digits).',
        where: [
          ['\\Delta V', 'largest possible error of the reading'],
          ['p', 'percentage of the reading, from the datasheet'],
          ['n', 'number of least-significant digits (steps of the resolution) of extra uncertainty'],
        ],
      },
      {
        type: 'example',
        title: 'How good is the reading?',
        problem: 'A 6000-count meter on its 6 V range shows 5.000 V. Its specification is ±(0.5 % + 2 digits). What are the resolution and the possible error?',
        steps: [
          'Resolution: $6 \\text{ V} / 6000$ = **1 mV** (the last digit is millivolts).',
          'Percentage part: $0.5\\,\\% \\times 5.000$ V = 25 mV.',
          'Digit part: $2 \\times 1$ mV = 2 mV.',
          'Total: ±27 mV, so the true value lies between **4.973 V and 5.027 V**.',
        ],
        answer: '1 mV resolution; 5.000 V ± 0.027 V.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A 2000-count (3½-digit) meter is on its 20 V range. What is its resolution?',
          choices: ['1 mV', '10 mV', '100 mV', '20 mV'],
          answer: 1,
          calc: { expr: '20/2000', unit: 'V' },
          explain: '20 V ÷ 2000 counts = **0.01 V = 10 mV**. The display shows something like 12.34 V: two decimal places at most on this range. Drop to the 2 V range (if the reading fits) for 1 mV resolution.',
        },
      },
      {
        type: 'table',
        head: ['', 'Analog (moving-coil)', 'Digital (DMM)'],
        rows: [
          ['Voltmeter resistance', 'sensitivity × range: 20 kΩ/V gives 200 kΩ on 10 V', 'about 10 MΩ on every range'],
          ['Reading', 'pointer on a scale; parallax and estimation errors', 'numbers; no reading error, but a last-digit uncertainty'],
          ['Accuracy', 'typically 2–3 % of full scale', 'typically 0.05–1 % of reading'],
          ['Trends and changes', 'easy to see a slow drift or a peak', 'harder; many DMMs add a bar graph'],
          ['Wrong polarity', 'pointer slams against the stop', 'shows a minus sign'],
          ['Needs a battery for V and I?', 'no (only the ohmmeter)', 'yes'],
        ],
      },
      {
        type: 'text',
        md:
          '## Measuring V, I and R correctly',
      },
      { type: 'figure', svg: connectSvg(false), svgNarrow: connectSvg(true), caption: 'Voltmeter across, ammeter in series, ohmmeter with the power off.' },
      {
        type: 'steps',
        items: [
          { title: 'Voltage', md: 'Leads in **COM** and **V**. Connect the meter **across** the part, red lead on the more positive point. On a manual meter start on the **highest** range and come down. The circuit stays as it is.' },
          { title: 'Current', md: 'Switch off. **Break** the circuit where you want to know the current and let the current flow through the meter: it goes **in series**. Move the red lead to the **mA** or **10 A** jack, select current, then switch on. Afterward move the red lead back to V.' },
          { title: 'Resistance', md: 'Switch the power **off** and discharge any large capacitors. The meter uses its own battery. Lift one end of the part if other components are in parallel with it, and keep your fingers off both probe tips on high values.' },
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'The classic mistake',
        md: 'An ammeter is nearly a short circuit. Leave the leads in the current jacks and touch them **across** a supply — to “check the voltage” — and you short the supply through the meter. At best the meter’s fuse blows; on a battery or the AC line, with an unfused or wrongly fused meter, the meter can explode.',
      },
      {
        type: 'text',
        md:
          '### Continuity and diode test\n\n' +
          '* **[[continuity test|Continuity]]** mode beeps when the resistance between the probes is below a few tens of ohms. It is the quickest way to check a fuse, a cable, a switch or a PCB track — always with the power **off**.\n' +
          '* **Diode test** drives about 1 mA through the part and shows the voltage across it: about **0.5 to 0.7 V** for a good silicon diode in the forward direction and **OL** in reverse. An LED shows 1.8 to 3 V and may glow faintly. A reading near 0 V both ways means a shorted junction; OL both ways an open one. See [PN junctions and diodes](#lesson-pn-junction-diode).',
      },
      {
        type: 'text',
        md:
          '## Meter safety: fuses and CAT ratings\n\n' +
          'A good meter protects itself and you in two ways.\n\n' +
          '**Fused current inputs.** The mA jack is protected by a fast fuse of a few hundred milliamperes, and the 10 A jack by a high-breaking-capacity fuse rated for the meter’s full voltage. If you ever connect the current jacks across a voltage, the fuse must open the circuit cleanly without an arc. Replace these only with the exact type specified — never with an ordinary glass fuse.\n\n' +
          '**[[measurement category|Measurement categories]].** Building wiring carries short, high-voltage spikes from lightning and switching, and they are larger the closer you are to where the power enters the building. Meters and test leads are rated by category (CAT) and voltage:',
      },
      {
        type: 'table',
        head: ['Category', 'Where', 'Examples'],
        rows: [
          ['CAT I', 'electronics not connected to the AC line', 'battery equipment, protected low-voltage circuits'],
          ['CAT II', 'equipment that plugs into an outlet', 'appliances, power tools, wall outlets'],
          ['CAT III', 'the building’s fixed installation', 'breaker panels, fixed wiring, motors, lighting circuits'],
          ['CAT IV', 'the origin of the supply', 'service entrance, electric meter, overhead and underground lines'],
        ],
        caption: 'Use a meter and leads rated for the highest category and voltage you will measure. CAT III 600 V is a sensible minimum for household line-voltage work.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Working on live circuits',
        md:
          '* Inspect the leads before use: cracked insulation or exposed metal means replace them.\n' +
          '* Keep your fingers behind the finger guards on the probes.\n' +
          '* Check the meter on a known live source before and after testing for “dead” — a broken lead or blown fuse can make a live circuit look dead.\n' +
          '* Never measure resistance or continuity on a powered circuit.\n' +
          '* If you are not trained for line-voltage work, do not open line-powered equipment.',
      },
      {
        type: 'text',
        md:
          '## Accuracy, precision and combining errors\n\n' +
          'Three words describe the quality of a reading, and they are easy to mix up. **[[Accuracy]]** is how close it is to the true value. **[[Precision]]** is how closely repeated readings agree with each other. **Resolution** is just the smallest step the display can show. A meter with a fine resolution can still be inaccurate: it shows plenty of digits, and some of them are wrong.\n\n' +
          'The **[[absolute error]]** is the difference between the reading and the true value, in volts, amperes or ohms. The **[[relative error]]** divides it by the true value, and is usually given in percent: 30 mV in 5 V is 0.6 %. A ± specification such as ±(0.5 % + 2 digits) is an uncertainty: the largest error the maker promises.',
      },
      { type: 'figure', svg: errorsSvg(false), svgNarrow: errorsSvg(true), caption: 'Ten readings of a 5.000 V reference on three meters. Averaging many readings helps the scattered meter; nothing but calibration helps the offset one.' },
      {
        type: 'text',
        md:
          'Often you calculate a result from several readings, and each brings its own uncertainty. In the worst case they all err in the same direction, which gives simple rules. For a sum or a difference the **absolute** uncertainties add. For a product or a quotient the **relative** uncertainties add, and a squared quantity counts twice. If the errors are independent, they are unlikely all to be at their limits together, and adding them in quadrature, $\\sqrt{a^2 + b^2}$, gives a more realistic figure.',
      },
      {
        type: 'formula',
        tex: '\\frac{\\Delta Q}{Q} \\le \\frac{\\Delta a}{a} + \\frac{\\Delta b}{b} \\quad\\text{for } Q = ab \\text{ or } Q = a/b',
        caption: 'Worst-case uncertainty of a product or a quotient: the relative uncertainties add. For $Q = a^n$, the relative uncertainty is $n\\,\\Delta a/a$.',
        where: [
          ['\\Delta Q / Q', 'relative uncertainty of the calculated result'],
          ['\\Delta a / a,\\ \\Delta b / b', 'relative uncertainties of the measured or known quantities'],
        ],
      },
      {
        type: 'example',
        title: 'Power from a voltage reading',
        problem: 'The meter above reads 5.000 V ± 27 mV across a 100 Ω, ±1 % resistor. What power does the resistor dissipate, and how uncertain is it?',
        steps: [
          '$P = V^2/R$ = 5.000² / 100 = **0.250 W**.',
          'Relative uncertainty of V: 27 mV / 5.000 V = 0.54 %.',
          '$V^2$ doubles it to 1.08 %; dividing by R adds 1 %: 2.08 % in the worst case.',
          '2.08 % of 0.250 W is about 5 mW.',
        ],
        answer: '0.250 W ± 5 mW (about ±2 %). The meter and the resistor contribute about equally, because squaring the voltage doubles the meter’s share.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'You read 3.30 V (±1 %) across a 1.00 kΩ resistor of ±2 % tolerance and calculate the current as 3.30 mA. What is the worst-case absolute uncertainty of that current?',
          answer: 9.9e-5,
          unit: 'A',
          tolerance: 0.02,
          calc: '3.30/1000*(0.01+0.02)',
          explain: 'A quotient, so the relative uncertainties add: 1 % + 2 % = 3 %. 3 % of 3.30 mA is **0.099 mA**, so $I$ = 3.30 ± 0.10 mA. A [frequency counter](#lesson-bench-instruments) is specified the same way: ±1 count plus a timebase error in parts per million.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'A moving-coil movement turns current into proportional deflection: magnetic torque on the coil balanced by hairspring torque, with eddy-current damping.',
          'Ammeter: a low shunt in parallel, $R_{sh} = I_{fs}R_m/(I - I_{fs})$; it goes in series and should have low resistance.',
          'Voltmeter: a high multiplier in series, $R_{mult} = V/I_{fs} - R_m$; it goes in parallel and should have high resistance.',
          'Analog voltmeter resistance = ohms-per-volt × range; a DMM is about 10 MΩ on every range.',
          'Loading: the reading is $V_{true} R_M/(R_M + R_{TH})$. Aim for $R_M$ at least 10× (better 100×) the circuit resistance.',
          'A DMM uses an ADC; resolution = range ÷ counts; accuracy is ±(% of reading + digits).',
          'V across, I in series with the circuit broken, R and continuity with the power off.',
          'Use fused inputs with the right fuses, move the lead back after current measurements, and match the CAT rating to the job.',
          'Accuracy is closeness to the true value, precision is agreement between repeated readings, resolution is the smallest step. In the worst case absolute uncertainties add for sums and differences, relative ones for products and quotients.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In a moving-coil movement, what sets where the pointer comes to rest?',
        choices: [
          'The balance between the magnetic torque on the coil and the torque of the hairsprings',
          'The weight of the pointer',
          'The eddy-current damping alone',
          'The voltage of the internal battery',
        ],
        answer: 0,
        explain: 'Current makes a magnetic torque proportional to $I$; the hairsprings twist back in proportion to the angle. The pointer stops where they are equal. Damping only stops it swinging.',
      },
      {
        type: 'numeric',
        q: 'A 50 µA, 2 kΩ movement is to read 10 mA at full scale. What shunt resistance is needed?',
        answer: 10.05,
        unit: 'Ω',
        tolerance: 0.01,
        calc: [{ expr: '50e-6*2e3', label: 'Coil voltage', store: 'A', unit: 'V' }, { expr: '10e-3-50e-6', label: 'Shunt current', unit: 'A' }, { expr: 'A/Ans', label: 'Shunt resistance' }],
        explain: 'Full-scale coil voltage: 50 µA × 2 kΩ = 0.1 V. The shunt carries 10 mA − 0.05 mA = 9.95 mA, so $R_{sh} = 0.1/0.00995$ = **10.05 Ω**.',
      },
      {
        type: 'numeric',
        q: 'The same 50 µA, 2 kΩ movement is to read 50 V at full scale. What multiplier resistance is needed?',
        answer: 998000,
        unit: 'Ω',
        tolerance: 0.005,
        calc: [{ expr: '50/50e-6', label: 'Total resistance', unit: 'Ω' }, { expr: 'Ans-2e3', label: 'Subtract the coil' }],
        explain: 'Total resistance: 50 V ÷ 50 µA = 1 MΩ. Subtract the coil: $R_{mult}$ = 1,000,000 − 2000 = **998 kΩ**.',
      },
      {
        type: 'numeric',
        q: 'An analog meter is marked 10 kΩ/V. What is its resistance when switched to the 25 V range and reading 12 V?',
        answer: 250000,
        unit: 'Ω',
        tolerance: 0.01,
        calc: '10e3*25',
        explain: 'The resistance depends on the **range**, not the reading: 10 kΩ/V × 25 V = **250 kΩ**.',
      },
      {
        type: 'mcq',
        q: 'Two 1 MΩ resistors divide 20 V. A DMM with 10 MΩ input is connected across the lower one. What does it read?',
        choices: ['10.0 V', 'about 9.5 V', 'about 9.1 V', 'about 5 V'],
        answer: 1,
        calc: [{ expr: 'par(1e6,10e6)', label: '1 MΩ ∥ 10 MΩ', store: 'A', unit: 'Ω' }, { expr: '20*A/(A+1e6)', label: 'Divider output', unit: 'V' }],
        explain: '1 MΩ ∥ 10 MΩ = 0.909 MΩ, so $V = 20 \\times 0.909/1.909$ = **9.52 V**, about 5 % low. Even a DMM loads megohm circuits.',
      },
      {
        type: 'tf',
        q: 'To measure the current through a resistor, connect the meter in parallel with the resistor.',
        answer: false,
        explain: 'Current is measured **in series**: break the circuit and let the current flow through the meter. An ammeter in parallel is nearly a short circuit across the part.',
      },
      {
        type: 'multi',
        q: 'You want to measure a resistor that is soldered into a board. Which steps are correct? (choose all that apply)',
        choices: [
          'Switch off the power to the board',
          'Discharge any large capacitors',
          'Lift one end of the resistor if other parts are in parallel with it',
          'Hold both probe tips firmly against the leads with your fingers',
          'Use the 10 A jack for best accuracy',
        ],
        answer: [0, 1, 2],
        explain: 'Ohmmeters must never see an outside voltage, and parallel paths change the reading. Your body in parallel spoils high-value readings, and the 10 A jack is for current.',
      },
      {
        type: 'mcq',
        q: 'A 6000-count DMM reads 12.00 V on its 60 V range. What is its resolution on this range?',
        choices: ['1 mV', '10 mV', '100 mV', '6 mV'],
        answer: 1,
        calc: { expr: '60/6000', unit: 'V' },
        explain: '60 V ÷ 6000 counts = **10 mV**, which is why the display shows two decimal places.',
      },
      {
        type: 'match',
        q: 'Match each place with its measurement category.',
        pairs: [
          ['A battery-powered circuit board', 'CAT I'],
          ['A wall outlet or a plug-in appliance', 'CAT II'],
          ['A breaker panel in a building', 'CAT III'],
          ['The electric meter at the service entrance', 'CAT IV'],
        ],
        explain: 'The closer to the origin of the supply, the larger the transient spikes the meter must survive, so the higher the category needed.',
      },
      { type: 'gen', exercise: 'meter-loading-reading' },
      { type: 'gen', exercise: 'measurement-uncertainty' },
    ],
  });
})();
