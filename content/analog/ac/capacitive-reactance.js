/* AC & Reactive Circuits — lesson: Capacitive reactance */
(function () {
  'use strict';

  /* Impedance triangle for a series RC circuit. */
  function triangleSvg() {
    const t = (x, y, s, col, anchor, size, w) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (w || 600) + ' ' + (size || 14) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    /** "X" with subscript "C", followed by the rest of the text on the normal baseline. */
    const xc = (rest) => 'X<tspan dy="4" style="font-size:11px">C</tspan><tspan dy="-4">' + (rest || '​') + '</tspan>';
    const O = [40, 42];
    const A = [290, 42];
    const B = [290, 182];
    const ang = Math.atan2(B[1] - O[1], B[0] - O[0]);
    const rA = 62;
    const arc = 'M' + (O[0] + rA) + ' ' + O[1] + ' A' + rA + ' ' + rA + ' 0 0 1 ' + (O[0] + rA * Math.cos(ang)).toFixed(1) + ' ' + (O[1] + rA * Math.sin(ang)).toFixed(1);
    return (
      '<svg viewBox="0 0 440 288" width="500" role="img" aria-label="Impedance triangle of a series RC circuit">' +
      '<path d="M' + O + ' L' + A + ' L' + B + ' Z" style="fill:var(--c-accent);opacity:.08"/>' +
      '<line x1="' + O[0] + '" y1="' + O[1] + '" x2="' + A[0] + '" y2="' + A[1] + '" style="stroke:var(--c-analog);stroke-width:4"/>' +
      '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" style="stroke:var(--c-field);stroke-width:4"/>' +
      '<line x1="' + O[0] + '" y1="' + O[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" style="stroke:var(--c-accent);stroke-width:4"/>' +
      '<path d="M' + (A[0] - 16) + ' ' + A[1] + ' v16 h16" style="fill:none;stroke:var(--c-muted);stroke-width:1.4"/>' +
      '<path d="' + arc + '" style="fill:none;stroke:var(--c-ink);stroke-width:1.4"/>' +
      t(O[0] + 82, O[1] + 26, 'θ', 'var(--c-ink)', 'middle', 16) +
      t((O[0] + A[0]) / 2, O[1] - 12, 'R  (resistance)', 'var(--c-analog)', 'middle', 15) +
      t(A[0] + 12, (A[1] + B[1]) / 2 - 2, xc(), 'var(--c-field)', 'start', 16) +
      t(A[0] + 12, (A[1] + B[1]) / 2 + 17, '(reactance)', 'var(--c-field)', 'start', 13.5) +
      t((O[0] + B[0]) / 2 - 16, (O[1] + B[1]) / 2 + 26, 'Z  (impedance)', 'var(--c-accent)', 'end', 15) +
      '<line x1="20" y1="212" x2="420" y2="212" style="stroke:var(--c-line);stroke-width:1"/>' +
      t(40, 240, 'Z = √(R² + ' + xc('²)'), 'var(--c-ink)', 'start', 15) +
      t(250, 240, 'tan θ = ' + xc(' / R'), 'var(--c-ink)', 'start', 15) +
      t(40, 268, 'θ is the angle by which the current leads the source voltage', 'var(--c-muted)', 'start', 13, 500) +
      '</svg>'
    );
  }

  EL.lesson({
    id: 'capacitive-reactance',
    subcategory: 'ac-circuits',
    title: 'Capacitive reactance',
    summary: 'Why AC seems to flow through a capacitor, how its opposition XC = 1/(2πfC) falls as frequency rises, why the current leads the voltage by 90°, and how R and C combine into impedance.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'Explain why a capacitor passes alternating current but blocks steady DC',
      'Calculate capacitive reactance $X_C = 1/(2\\pi f C)$ and use it in Ohm’s law',
      'Explain why the current in a capacitor leads the voltage by 90°',
      'Find the impedance and phase angle of a simple series RC circuit',
      'Choose coupling and bypass capacitors using reactance',
    ],
    references: [
      { book: 'grob', where: 'Chapter 17, Capacitive Reactance, and Chapter 18, Capacitive Circuits' },
      { book: 'floyd', where: 'Chapter 9, section 9-6 (Capacitors in AC circuits), and Chapter 10, RC Circuits (sections 10-1 to 10-3)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.23.12 Alternating Current in a Capacitor to 2.23.14 Capacitive Divider); Chapter 3, Basic Electronic Circuit Components (3.6.9 Capacitor Applications)' },
    ],
    tags: ['reactance', 'capacitive reactance', 'impedance', 'phase', 'coupling', 'bypass', 'ac'],
    blocks: [
      {
        type: 'text',
        md:
          'Connect a capacitor to a battery and a pulse of current flows while it charges — then nothing. Connect it to an AC source instead and the source keeps reversing, so the capacitor is charged one way, discharged, charged the other way, discharged… Current surges back and forth in the wires all the time. An ammeter in series reads a steady AC current, exactly as if the capacitor were a resistor.\n\n' +
          'The opposition a capacitor offers to AC is called [[capacitive reactance]], $X_C$. It is measured in ohms, but it behaves very differently from resistance: it depends on frequency, and it does not turn energy into heat.',
      },
      { type: 'text', md: '## Current depends on how fast the voltage changes' },
      {
        type: 'text',
        md:
          'Since $Q = {C}{V}$, changing the capacitor’s voltage means moving charge — and moving charge is current. The faster the voltage changes, the more charge must move each second:',
      },
      {
        type: 'formula',
        tex: 'i = C\\,\\frac{\\Delta v}{\\Delta t}',
        caption: 'Capacitor current is set by the rate of change of its voltage',
        where: [
          ['i', 'current into the capacitor (A)'],
          ['\\Delta v / \\Delta t', 'how fast the capacitor voltage is changing (V/s)'],
        ],
      },
      {
        type: 'text',
        md:
          'Two things make the current larger for the same applied voltage. A **higher frequency** makes the voltage change faster, because the wave goes through its cycle in less time. A **larger capacitance** needs more charge for every volt of change. Either way more current flows — the opposition is *smaller*. Both $f$ and $C$ therefore appear on the bottom of the reactance formula.',
      },
      {
        type: 'formula',
        tex: 'X_C = \\frac{1}{2\\pi f C} \\quad\\quad I = \\frac{V}{X_C}',
        caption: 'Capacitive reactance, and Ohm’s law with reactance',
        where: [
          ['X_C', 'capacitive reactance, in ohms (Ω)'],
          ['f', 'frequency (Hz)'],
          ['C', 'capacitance (F)'],
          ['V, I', 'voltage and current — both rms, or both peak values'],
        ],
      },
      {
        type: 'sim',
        id: 'reactance-explorer',
        params: { comp: 'C', C: 1e-6, f: 1000, range: 5000 },
        caption: 'Sweep the frequency and watch the operating point slide along the $X_C$ curve. At low frequency the capacitor barely conducts; at high frequency it is almost a short. The scope shows the current peak arriving a quarter-cycle before the voltage peak. The dashed line is the reactance of an inductor, which rises instead; [Inductors and inductance](#lesson-inductors) comes to it.',
      },
      {
        type: 'table',
        head: ['Frequency', '$X_C$ of a 1 µF capacitor', 'Behaves like…'],
        rows: [
          ['0 Hz (DC)', '∞', 'an open circuit (after charging)'],
          ['60 Hz', '2.65 kΩ', 'a fairly large opposition'],
          ['1 kHz', '159 Ω', 'a modest resistance'],
          ['100 kHz', '1.59 Ω', 'nearly a short circuit'],
          ['10 MHz', '0.016 Ω', 'a piece of wire'],
        ],
        caption: '$X_C$ is inversely proportional to frequency: ten times the frequency, one tenth of the reactance.',
      },
      {
        type: 'example',
        title: 'Current through a capacitor',
        problem: 'A 0.47 µF capacitor is connected to a 12 V rms, 400 Hz source. Find its reactance and the current.',
        steps: [
          '$X_C = \\frac{1}{2\\pi f C} = \\frac{1}{2\\pi \\times 400 \\times 0.47 \\times 10^{-6}} = \\frac{1}{1.181 \\times 10^{-3}} = 847$ Ω.',
          '$I = V/X_C = 12/847 = 14.2$ mA rms.',
          'At 800 Hz the reactance would halve to 423 Ω and the current would double to 28.4 mA.',
        ],
        answer: '$X_C \\approx 847$ Ω, $I \\approx 14.2$ mA',
      },
      {
        type: 'keys',
        title: 'On the calculator: $X_C$ and the current',
        unit: 'A',
        caption: 'Keep the whole of $2\\pi f C$ inside parentheses. Without them the calculator divides 1 by 2 and then multiplies by everything else. [Entering calculations correctly](#lesson-calc-entering) explains why.',
        calc: [
          { expr: '1/(2*pi*400*0.47e-6)', label: '$X_C = \\frac{1}{2\\pi f C}$ (Ω)', unit: 'Ω' },
          { expr: '12/Ans', label: '$I = V/X_C$' },
        ],
      },
      {
        type: 'example',
        title: 'Choosing a capacitor for a given reactance',
        problem: 'What capacitance has a reactance of 1 kΩ at 1 kHz?',
        steps: [
          'Rearrange: $C = \\frac{1}{2\\pi f X_C}$.',
          '$C = \\frac{1}{2\\pi \\times 1000 \\times 1000} = 1.59 \\times 10^{-7}$ F = 159 nF.',
          'The nearest common value is 150 nF (slightly higher reactance) or 180 nF (slightly lower).',
        ],
        answer: 'C ≈ 159 nF',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'What is the reactance of a 10 nF capacitor at 20 kHz?',
          answer: 795.8,
          unit: 'Ω',
          calc: '1/(2*pi*20e3*10e-9)',
          explain: '$X_C = \\frac{1}{2\\pi \\times 20\\,000 \\times 10 \\times 10^{-9}} = \\frac{1}{1.257 \\times 10^{-3}} \\approx 796$ Ω.',
        },
      },
      { type: 'text', md: '## The current leads the voltage by 90°' },
      {
        type: 'text',
        md:
          'Look at the sine wave of voltage and ask *when is it changing fastest?* Not at the peaks — there the wave is momentarily flat — but at the zero crossings, where it is at its steepest. Since $i = C\\,\\Delta v/\\Delta t$:\n\n' +
          '- at the voltage **peaks**, $v$ is not changing, so the current is **zero**;\n' +
          '- at the voltage **zero crossings**, $v$ changes fastest, so the current is at its **peak**.\n\n' +
          'The current wave therefore reaches each peak a quarter-cycle *before* the voltage does: in a capacitor, **current leads voltage by 90°**. That makes sense physically — current has to flow onto the plates first before the voltage can build up.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'ELI the ICE man',
        md: 'A memory aid, with E for voltage: in an inductor (**L**) the voltage **E** comes before the current **I** — **ELI**. In a capacitor (**C**) the current **I** comes before **E** — **ICE**.',
      },
      {
        type: 'reveal',
        title: 'Where does the energy go?',
        md: 'During one quarter-cycle the capacitor charges and takes energy from the source; during the next it discharges and gives it all back. Averaged over a cycle an ideal capacitor uses **no power**, even though current flows. That is the real difference between reactance and resistance: a resistor turns energy into heat, a reactance only borrows it and returns it.',
      },
      { type: 'text', md: '## Resistance and reactance together: impedance' },
      {
        type: 'text',
        md:
          'Put a resistor in series with the capacitor. The same current flows through both, but the resistor’s voltage is **in phase** with that current while the capacitor’s voltage **lags** it by 90°. Their peaks happen at different moments, so the two voltages cannot simply be added: they combine at right angles, like the sides of a right-angled triangle.\n\n' +
          'The same is true of the oppositions. The total opposition of the circuit is its [[impedance]] $Z$, found with Pythagoras.',
      },
      { type: 'figure', svg: triangleSvg(), caption: 'The impedance triangle: $R$ and $X_C$ at right angles, Z along the hypotenuse.' },
      {
        type: 'formula',
        tex: 'Z = \\sqrt{R^2 + X_C^2} \\quad\\quad \\theta = \\text{tan}^{-1}\\frac{X_C}{R} \\quad\\quad I = \\frac{V}{Z}',
        caption: 'Impedance and phase angle of a series RC circuit',
        where: [
          ['Z', 'impedance, in ohms'],
          ['\\theta', 'phase angle: the current leads the source voltage by θ (between 0° and 90°)'],
        ],
      },
      {
        type: 'example',
        title: 'A series RC circuit',
        problem: 'A 1.5 kΩ resistor and a 0.1 µF capacitor are in series across a 10 V rms, 1 kHz source. Find $X_C$, $Z$, the current, both component voltages and the phase angle.',
        steps: [
          '$X_C = \\frac{1}{2\\pi \\times 1000 \\times 0.1 \\times 10^{-6}} = 1592$ Ω.',
          '$Z = \\sqrt{1500^2 + 1592^2} = \\sqrt{4.78 \\times 10^6} = 2187$ Ω.',
          '$I = V/Z = 10/2187 = 4.57$ mA.',
          '$V_R = {I}{R} = 6.86$ V and $V_C = I X_C = 7.28$ V.',
          'They add to 14.1 V, more than the 10 V supply! But they are 90° apart: $\\sqrt{6.86^2 + 7.28^2} = 10.0$ V. ✓',
          '$\\theta = \\text{tan}^{-1}(1592/1500) = 46.7°$ — the current leads the source voltage by 46.7°.',
        ],
        answer: '$X_C \\approx 1.59$ kΩ, $Z \\approx 2.19$ kΩ, $I \\approx 4.57$ mA, $V_R \\approx 6.86$ V, $V_C \\approx 7.28$ V, $\\theta \\approx 46.7°$',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Phasors and filters come later',
        md: 'This is just a first look. [Phasors, complex numbers and impedance](#lesson-phasors-impedance) draws these right-angle sums as phasor diagrams and brings inductors and capacitors together, and [Passive filters and decibels](#lesson-passive-filters) uses this voltage-sharing to pick out frequencies.',
      },
      { type: 'text', md: '## Coupling and bypass capacitors' },
      {
        type: 'compare',
        items: [
          {
            title: 'Coupling capacitor',
            md: 'Sits **in series** between two stages. It blocks the DC level of one stage from upsetting the next, while passing the AC signal. Choose C so that $X_C$ is small — about a tenth of the resistance it feeds — at the **lowest** frequency that must pass.',
          },
          {
            title: 'Bypass (decoupling) capacitor',
            md: 'Sits **in parallel** with a resistor or across a supply rail. Its low reactance gives AC an easy path to ground while the DC stays where it is. A 100 nF ceramic beside every chip’s supply pins soaks up the switching spikes.',
          },
        ],
      },
      {
        type: 'example',
        title: 'Sizing an audio coupling capacitor',
        problem: 'An amplifier input has a resistance of 10 kΩ. Choose a coupling capacitor whose reactance is no more than a tenth of that at 20 Hz, the bottom of the audio range.',
        steps: [
          'Target: $X_C \\le 1$ kΩ at 20 Hz.',
          '$C \\ge \\frac{1}{2\\pi \\times 20 \\times 1000} = 7.96 \\times 10^{-6}$ F.',
          'Pick the next standard value up: **10 µF**. At higher frequencies its reactance only gets smaller, so the whole audio band passes.',
        ],
        answer: 'At least 7.96 µF — use 10 µF',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'In a capacitor connected to an AC source, when is the current at its positive peak?',
          choices: ['When the voltage is at its positive peak', 'When the voltage crosses zero going positive', 'When the voltage is at its negative peak', 'The current is always zero'],
          answer: 1,
          explain: 'The voltage is rising fastest as it crosses zero going upward, so $C\\,\\Delta v/\\Delta t$ — the current — is at its positive peak then. That is the 90° lead.',
        },
      },
      {
        type: 'keypoints',
        items: [
          'A capacitor passes AC because it is charged and discharged every half-cycle; steady DC is blocked once it has charged.',
          '$i = C\\,\\Delta v/\\Delta t$: current depends on how fast the voltage changes.',
          '$X_C = 1/(2\\pi {f}{C})$ ohms: it halves when the frequency or the capacitance doubles. Use $I = V/X_C$.',
          'Current leads voltage by 90° in a capacitor (ICE). An ideal capacitor dissipates no power.',
          'In series RC: $Z = \\sqrt{R^2 + X_C^2}$, $\\theta = \\text{tan}^{-1}(X_C/R)$; component voltages add at right angles, not arithmetically.',
          'Coupling capacitors pass signals and block DC; bypass capacitors short AC to ground. Size both so $X_C$ is small at the lowest frequency of interest.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'The frequency applied to a capacitor is doubled. What happens to its reactance?',
        choices: ['It doubles', 'It halves', 'It stays the same', 'It falls to a quarter'],
        answer: 1,
        explain: '$X_C = 1/(2\\pi f C)$ is inversely proportional to $f$: twice the frequency, half the reactance (and twice the current).',
      },
      {
        type: 'numeric',
        q: 'A 2.2 µF capacitor is connected to 120 V rms at 60 Hz. What current flows?',
        answer: 0.0995,
        unit: 'A',
        calc: [{ expr: '1/(2*pi*60*2.2e-6)', label: 'Reactance $X_C$ (Ω)', unit: 'Ω' }, { expr: '120/Ans', label: 'Current $I = V/X_C$' }],
        explain: '$X_C = \\frac{1}{2\\pi \\times 60 \\times 2.2 \\times 10^{-6}} = 1206$ Ω, so $I = 120/1206 = 0.0995$ A = 99.5 mA.',
      },
      {
        type: 'tf',
        q: 'An ideal capacitor in an AC circuit gets warm because its reactance dissipates power, just like a resistor.',
        answer: false,
        explain: 'Energy taken while charging is returned while discharging; the average power is zero. Real capacitors warm slightly only because of their small internal resistance.',
      },
      {
        type: 'multi',
        q: 'Which of these would **reduce** the reactance of a capacitor in a circuit? Select all that apply.',
        choices: ['Raise the frequency', 'Use a larger capacitance', 'Put a second equal capacitor in parallel', 'Put a second equal capacitor in series'],
        answer: [0, 1, 2],
        explain: 'Higher $f$ or higher $C$ lowers $X_C$. Parallel capacitors add their capacitance (lower $X_C$); series capacitors give less capacitance (higher $X_C$).',
      },
      {
        type: 'match',
        q: 'A 100 nF capacitor is used at several frequencies. Match each frequency with its reactance.',
        pairs: [
          ['100 Hz', '15.9 kΩ'],
          ['1 kHz', '1.59 kΩ'],
          ['10 kHz', '159 Ω'],
          ['1 MHz', '1.59 Ω'],
        ],
        explain: '$X_C = 1/(2\\pi f \\times 10^{-7})$. Each tenfold rise in frequency divides the reactance by ten.',
      },
      {
        type: 'mcq',
        q: 'In a capacitor, the current…',
        choices: ['lags the voltage by 90°', 'is in phase with the voltage', 'leads the voltage by 90°', 'leads the voltage by 180°'],
        answer: 2,
        explain: 'The current is greatest where the voltage changes fastest (the zero crossings), a quarter-cycle ahead of the voltage peak: it **leads by 90°**.',
      },
      {
        type: 'numeric',
        q: 'A 3 kΩ resistor is in series with a capacitor whose reactance is 4 kΩ. What is the impedance?',
        answer: 5000,
        unit: 'Ω',
        calc: 'sqrt(sq(3e3)+sq(4e3))',
        explain: '$Z = \\sqrt{3^2 + 4^2}$ kΩ = 5 kΩ. Not 7 kΩ — resistance and reactance add at right angles.',
      },
      {
        type: 'order',
        q: 'At 1 kHz, put these capacitors in order from **highest** to **lowest** reactance.',
        items: ['1 nF', '22 nF', '470 nF', '10 µF'],
        explain: 'Reactance is inversely proportional to capacitance, so the smallest capacitor has the largest reactance: 159 kΩ, 7.2 kΩ, 339 Ω and 15.9 Ω.',
      },
      { type: 'gen', exercise: 'cap-reactance' },
    ],
  });
})();
