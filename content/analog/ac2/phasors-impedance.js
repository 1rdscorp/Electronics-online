/* AC networks — lesson: Phasors, complex numbers and impedance */
(function () {
  'use strict';
  const S = EL.ac2Svg;
  const C = S.c;
  const DEG = Math.PI / 180;

  /** A rotating phasor and the sine wave its vertical projection traces. */
  function rotatingSvg(nw) {
    const cx = nw ? 72 : 100, cy = 122, r = nw ? 58 : 76;
    const gx0 = nw ? 150 : 210, gx1 = nw ? 340 : 590; // graph x range for 0…360°
    const ang = 50;
    let b = '';
    b += S.circle(cx, cy, r, C.line, 1.2);
    b += S.line(cx - r - 10, cy, cx + r + 10, cy, C.line, 1.2) + S.line(cx, cy - r - 10, cx, cy + r + 10, C.line, 1.2);
    const tx = cx + r * Math.cos(ang * DEG), ty = cy - r * Math.sin(ang * DEG);
    b += S.arrow(cx, cy, tx, ty, C.accent, 3.2);
    b += S.path('M' + (cx + 24) + ' ' + cy + ' A24 24 0 0 0 ' + (cx + 24 * Math.cos(ang * DEG)).toFixed(1) + ' ' + (cy - 24 * Math.sin(ang * DEG)).toFixed(1), C.ink, 1.4);
    b += S.t(cx + 30, cy - 8, 'ωt', C.ink, 'start', 13, 700);
    b += S.path('M' + (cx + r + 4) + ' ' + (cy - 30) + ' a' + (r + 4) + ' ' + (r + 4) + ' 0 0 0 -14 -30', C.muted, 1.4);
    b += nw ? S.t(cx, cy - r - 18, 'rotates at ω', C.muted, 'middle', 11.5, 600) : S.t(cx + r - 2, cy - r - 2, 'rotates at ω', C.muted, 'start', 11.5, 600);
    b += S.t((cx + tx) / 2 - 6, (cy + ty) / 2 - 8, S.sub('V', 'p'), C.accent, 'end', 14);
    // graph
    b += S.line(gx0, cy, gx1 + 6, cy, C.line, 1.2);
    const X = (deg) => gx0 + (deg / 360) * (gx1 - gx0);
    const pts = [];
    for (let d = 0; d <= 360; d += 4) pts.push([X(d), cy - r * Math.sin(d * DEG)]);
    b += S.poly(pts, C.analog, 3);
    b += S.line(tx, ty, X(ang), ty, C.muted, 1.3, '5 4');
    b += S.line(X(ang), ty, X(ang), cy, C.muted, 1.3, '5 4');
    b += S.dot(tx, ty, C.accent, 4.5) + S.dot(X(ang), ty, C.analog, 4.5);
    b += S.t(X(ang) + 8, (ty + cy) / 2 + 4, 'v', C.analog, 'start', 14, 700);
    // 90° and 270° sit below the axis; 180° and 360° sit above it, on the side of the zero crossing where the curve is below
    [90, 270].forEach((d) => (b += S.t(X(d), cy + 16, d + '°', C.muted, 'middle', 11, 500)));
    b += S.t(X(180) + 5, cy - 6, '180°', C.muted, 'start', 11, 500);
    b += S.t(X(360) - 5, cy - 6, '360°', C.muted, 'end', 11, 500);
    b += S.t(nw ? 175 : (gx0 + gx1) / 2, cy + r + 34, 'v = ' + S.sub('V', 'p', ' sin(ωt)') + ' — the height of the arrow tip', C.ink, 'middle', nw ? 11.5 : 13, 600);
    return S.svg(nw ? 350 : 610, 250, 'A phasor rotating counterclockwise; the height of its tip traces a sine wave', b);
  }

  /** The complex plane with 3 + j4, and j as a 90° rotation. */
  function planeSvg(nw) {
    let b = '';
    // left: the point 3 + j4
    const ox = 50, oy = 200, u = 34;
    b += S.arrow(ox - 20, oy, ox + 6 * u, oy, C.muted, 1.4, 9) + S.arrow(ox, oy + 20, ox, oy - 5.4 * u, C.muted, 1.4, 9);
    b += S.t(ox + 6 * u + 2, oy + 18, 'real', C.muted, 'end', 12, 600);
    b += S.t(ox + 8, oy - 5.4 * u + 4, 'j (imaginary)', C.muted, 'start', 12, 600);
    for (let k = 1; k <= 5; k++) {
      b += S.line(ox + k * u, oy - 3, ox + k * u, oy + 3, C.muted, 1) + S.t(ox + k * u, oy + 16, String(k), C.muted, 'middle', 10.5, 500);
      if (k <= 4) b += S.line(ox - 3, oy - k * u, ox + 3, oy - k * u, C.muted, 1) + S.t(ox - 8, oy - k * u + 4, 'j' + k, C.muted, 'end', 10.5, 500);
    }
    const px = ox + 3 * u, py = oy - 4 * u;
    b += S.line(px, py, px, oy, C.field, 1.6, '5 4') + S.line(ox, py, px, py, C.analog, 1.6, '5 4');
    b += S.arrow(ox, oy, px, py, C.accent, 3.2);
    b += S.path('M' + (ox + 30) + ' ' + oy + ' A30 30 0 0 0 ' + (ox + 30 * Math.cos(53.13 * DEG)).toFixed(1) + ' ' + (oy - 30 * Math.sin(53.13 * DEG)).toFixed(1), C.ink, 1.4);
    b += S.t(ox + 36, oy - 12, '53.1°', C.ink, 'start', 12, 700);
    b += S.dot(px, py, C.accent, 4);
    b += S.t(px + 8, py - 8, '3 + j4  =  5 ∠ 53.1°', C.accent, 'start', 13.5, 700);
    b += S.t((ox + px) / 2 - 10, (oy + py) / 2 - 6, 'M = 5', C.accent, 'end', 13, 700);
    // right (or below): j rotates by 90°
    const qx = nw ? 160 : 470, qy = nw ? 375 : 140, L = 70;
    b += S.line(qx - L - 14, qy, qx + L + 14, qy, C.line, 1.2) + S.line(qx, qy - L - 14, qx, qy + L + 14, C.line, 1.2);
    b += S.arrow(qx, qy, qx + L, qy, C.analog, 3);
    b += S.arrow(qx, qy, qx, qy - L, C.field, 3);
    b += S.arrow(qx, qy, qx - L, qy, C.good, 3);
    b += S.arrow(qx, qy, qx, qy + L, C.warn, 3);
    b += S.t(qx + L + 4, qy - 8, 'A', C.analog, 'start', 13, 700);
    b += S.t(qx + 8, qy - L + 6, 'jA', C.field, 'start', 13, 700);
    b += S.t(qx - L - 4, qy - 8, 'j²A = −A', C.good, 'end', 13, 700);
    b += S.t(qx + 8, qy + L, 'j³A = −jA', C.warn, 'start', 13, 700);
    b += S.path('M' + (qx + 36) + ' ' + (qy - 8) + ' A36 36 0 0 0 ' + (qx + 8) + ' ' + (qy - 36), C.ink, 1.4);
    b += S.t(qx + 34, qy - 32, '×j', C.ink, 'start', 12, 700);
    b += S.t(qx, qy + L + 34, 'each × j turns a phasor 90° counterclockwise', C.muted, 'middle', 12, 600);
    return nw ? S.svg(330, 500, 'The complex plane: 3 + j4 has magnitude 5 at 53.1°; multiplying by j rotates a phasor by 90°', b) : S.svg(640, 260, 'The complex plane: 3 + j4 has magnitude 5 at 53.1°; multiplying by j rotates a phasor by 90°', b);
  }

  /** The power triangle for an inductive load. */
  function powerSvg() {
    const ox = 60, oy = 190, w = 240, h = 180;
    let b = '';
    b += S.path('M' + ox + ' ' + oy + ' L' + (ox + w) + ' ' + oy + ' L' + (ox + w) + ' ' + (oy - h) + ' Z', 'none', 0, 'var(--c-accent)').replace('fill:var(--c-accent)', 'fill:var(--c-accent);opacity:.08');
    b += S.arrow(ox, oy, ox + w, oy, C.analog, 3.4);
    b += S.arrow(ox + w, oy, ox + w, oy - h, C.field, 3.4);
    b += S.arrow(ox, oy, ox + w, oy - h, C.accent, 3.4);
    b += S.path('M' + (ox + w - 13) + ' ' + oy + ' v-13 h13', C.muted, 1.2);
    const a = Math.atan2(h, w);
    b += S.path('M' + (ox + 46) + ' ' + oy + ' A46 46 0 0 0 ' + (ox + 46 * Math.cos(a)).toFixed(1) + ' ' + (oy - 46 * Math.sin(a)).toFixed(1), C.ink, 1.4);
    b += S.t(ox + 54, oy - 10, 'θ', C.ink, 'start', 15, 700);
    b += S.t(ox + w / 2, oy + 24, 'True power P (W)', C.analog, 'middle', 13.5, 700);
    b += S.t(ox + w + 10, oy - h / 2, 'Reactive', C.field, 'start', 13.5, 700) + S.t(ox + w + 10, oy - h / 2 + 18, 'power Q (VAR)', C.field, 'start', 13.5, 700);
    b += S.t(ox + w / 2 - 18, oy - h / 2 - 10, 'Apparent power S (VA)', C.accent, 'end', 13.5, 700);
    b += S.t(ox + w / 2 + 50, oy + 52, 'power factor = cos θ = P / S', C.ink, 'middle', 13.5, 600);
    return S.svg(440, 255, 'The power triangle: true power P, reactive power Q and apparent power S, with the phase angle θ between P and S', b);
  }

  EL.lesson({
    id: 'phasors-impedance',
    subcategory: 'ac-circuits',
    title: 'Phasors, complex numbers and impedance',
    summary: 'Represent sine waves as rotating phasors and phasors as complex numbers. Use the j operator, convert between rectangular and polar form, write impedances as R + jX, combine them in series and parallel, and split AC power into true, reactive and apparent power.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Explain how a rotating phasor represents a sine wave and why same-frequency waves add as phasors',
      'Use the j operator and convert between rectangular and polar form',
      'Write the impedance of R, L and C as complex numbers and combine them in series and parallel',
      'Use admittance to combine parallel branches',
      'Calculate true, reactive and apparent power and the power factor',
    ],
    references: [
      { book: 'grob', where: 'Chapter 23, Alternating Current Circuits (23-4 to 23-6, 23-8, 23-12); Chapter 24, Complex Numbers for AC Circuits (24-1 to 24-11)' },
      { book: 'floyd', where: 'Chapter 10, section 10-7 and Chapter 12, section 12-7 (power and power factor); Chapter 13, sections 13-1 and 13-2 (series RLC impedance and phase)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.26 Complex Numbers, 2.27 Circuit with Sinusoidal Sources, 2.28 Power in AC Circuits)' },
    ],
    tags: ['phasor', 'complex numbers', 'j operator', 'polar form', 'rectangular form', 'impedance', 'admittance', 'power factor'],
    blocks: [
      {
        type: 'text',
        md:
          'Right-angled triangles solved the RL and RC circuits, because there were only two kinds of quantity at 90° to each other. Add a capacitor to a coil and a resistor, or put a series branch inside a parallel one, and the triangles quickly become a tangle. This lesson builds the tool that handles any AC network with the same rules you already use for DC: **complex numbers**.\n\n' +
          'The idea starts with a picture. A sine wave is the shadow of something going around in a circle.',
      },
      { type: 'figure', svg: rotatingSvg(false), svgNarrow: rotatingSvg(true), caption: 'A [[phasor]] is an arrow of length $V_p$ turning counterclockwise at ω radians per second. The height of its tip at each moment is the instantaneous voltage, so as it turns, the tip traces a sine wave.' },
      {
        type: 'text',
        md:
          'Every voltage and current in a circuit driven by one source turns at the **same** ω, so the arrows keep their angles to each other. We can freeze the picture at any instant and work with still arrows: their lengths are the amplitudes (in practice we draw them with rms lengths) and the angles between them are the [[phase angle|phase differences]].\n\n' +
          'The payoff is addition. Adding two sine waves of the same frequency, point by point, gives another sine wave of that frequency — and its phasor is simply the two phasors placed tip to tail.',
      },
      {
        type: 'sim',
        id: 'phasor-explorer',
        params: { mode: 'add' },
        caption: 'Two rotating phasors A and B and their sum. Change the magnitudes and angles: the sum wave (bottom) is always the projection of the summed arrow. Try B at 90°, at 0° and at 180° to A.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Phasors add like vectors',
        md: 'Two 5 V waves add to 10 V only if they are in phase. At 90° apart they add to $\\sqrt{5^2 + 5^2} = 7.07$ V; at 180° they cancel. That is why the voltages around a series RL circuit seemed to add up to more than the supply — they are not in phase, so their arithmetic sum means nothing.',
      },
      { type: 'text', md: '## The j operator' },
      {
        type: 'text',
        md:
          'To calculate with arrows we label the vertical direction with a marker, the [[j operator]]. A number with j in front of it points straight up: $j4$ is an arrow of length 4 at +90°. Multiplying any phasor by j turns it 90° counterclockwise; doing that twice turns it around to point backward, so $j \\times j = j^2 = -1$. (Mathematicians call j the imaginary unit and write i; in electronics i is already the current.)',
      },
      { type: 'figure', svg: planeSvg(false), svgNarrow: planeSvg(true), caption: 'Left: the point 3 + j4 is 3 units along the real axis and 4 up the j axis — an arrow of length 5 at 53.1°. Right: every multiplication by j turns a phasor a further 90°.' },
      {
        type: 'table',
        head: ['Multiply by', 'Effect on a phasor', 'Where it shows up'],
        rows: [
          ['$j$', 'turn +90° (counterclockwise)', 'an inductor: $V_L$ leads $I$ by 90°'],
          ['$j^2 = -1$', 'turn 180° (reverse)', '$V_L$ against $V_C$ in a series circuit: 180° apart, so they subtract'],
          ['$j^3 = -j$', 'turn −90° (clockwise)', 'a capacitor: $V_C$ lags $I$ by 90°'],
          ['$j^4 = 1$', 'turn 360° (back where it started)', '—'],
        ],
      },
      { type: 'text', md: '## Rectangular and polar form' },
      {
        type: 'text',
        md:
          'A phasor can be written two ways. [[Rectangular form]] gives its two components, $a + jb$: how far it reaches along the real axis and how far up (or down) the j axis. [[Polar form]] gives its length and direction, $M \\angle \\theta$. The two are linked by the same right-angled triangle you have been drawing all along:',
      },
      {
        type: 'formula',
        tex: 'M = \\sqrt{a^2 + b^2} \\qquad \\theta = \\arctan\\frac{b}{a} \\qquad a = M\\cos\\theta \\qquad b = M\\sin\\theta',
        caption: 'Converting between rectangular $a + jb$ and polar $M \\angle \\theta$',
        where: [
          ['a', 'real (resistive) part'],
          ['b', 'j (reactive) part, positive upward'],
          ['M', 'magnitude — the length of the phasor'],
          ['\\theta', 'angle measured counterclockwise from the positive real axis'],
        ],
      },
      {
        type: 'example',
        title: 'Converting both ways',
        problem: 'Convert $3 + j4$ to polar form, and $10 \\angle -30°$ to rectangular form.',
        steps: [
          '$M = \\sqrt{3^2 + 4^2} = 5$ and $\\theta = \\arctan(4/3) = 53.1°$, so $3 + j4 = 5 \\angle 53.1°$.',
          '$a = 10\\cos(-30°) = 8.66$ and $b = 10\\sin(-30°) = -5.00$.',
          'So $10 \\angle -30° = 8.66 - j5.00$: a phasor pointing below the real axis has a negative j part.',
        ],
        answer: '$5 \\angle 53.1°$ and $8.66 - j5.00$',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Check the quadrant',
        md: 'A calculator’s $\\arctan$ only returns angles between −90° and +90°. For $-4 + j3$ it gives $\\arctan(3/-4) = -36.9°$, which points into the wrong quadrant. A sketch shows the arrow up and to the **left**, so the true angle is $180° - 36.9° = 143.1°$. Whenever the real part is negative, add or subtract 180°.',
      },
      {
        type: 'keys',
        title: 'The same conversion in complex mode: −4 + j3',
        caption: 'In complex mode the calculator’s i is your j, and asking for polar form gives 5 ∠ 143.13°: the angle is already in the right quadrant, with no 180° to add. The calculator lesson [Complex numbers for AC circuits](#lesson-calc-complex) shows how to get into this mode and how to type a phasor such as $10 \\angle -30°$ with the ∠ key.',
        calc: { expr: '-4+3i', show: 'polar', label: '$-4 + j3$, shown as r∠θ' },
      },
      {
        type: 'table',
        head: ['Operation', 'Easiest form', 'Rule'],
        rows: [
          ['Add, subtract', 'rectangular', 'add the real parts and the j parts separately: $(6 + j8) + (4 - j3) = 10 + j5$'],
          ['Multiply', 'polar', 'multiply the magnitudes, **add** the angles: $20\\angle 30° \\times 4\\angle -50° = 80\\angle -20°$'],
          ['Divide', 'polar', 'divide the magnitudes, **subtract** the angles: $20\\angle 30° \\div 4\\angle -50° = 5\\angle 80°$'],
          ['Reciprocal', 'polar', '$1/(M\\angle\\theta) = (1/M)\\angle -\\theta$'],
        ],
        caption: 'Most AC problems swap back and forth: rectangular for sums, polar for products and quotients.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which is $6 - j8$ in polar form?',
          choices: ['$10 \\angle 53.1°$', '$10 \\angle -53.1°$', '$14 \\angle -53.1°$', '$10 \\angle -36.9°$'],
          answer: 1,
          calc: { expr: '6-8i', show: 'polar' },
          explain: '$M = \\sqrt{6^2 + 8^2} = 10$. The j part is negative, so the arrow points below the axis: $\\theta = \\arctan(-8/6) = -53.1°$.',
        },
      },
      { type: 'text', md: '## Impedance as a complex number' },
      {
        type: 'text',
        md:
          'Now the trick that makes AC look like DC. Write each component’s opposition as a complex number that carries its phase shift with it. A resistor’s voltage is in phase with its current, so its impedance is just R. A coil’s voltage leads by 90°, so its impedance is $+jX_L$. A capacitor’s voltage lags by 90°, so its impedance is $-jX_C$. Then Ohm’s law, $V = I Z$, gives both the size and the phase of every voltage and current.',
      },
      {
        type: 'table',
        head: ['Component', 'Impedance (rectangular)', 'Polar', 'Voltage relative to current'],
        rows: [
          ['Resistor', '$R$', '$R \\angle 0°$', 'in phase'],
          ['Inductor', '$+jX_L$, $X_L = 2\\pi f L$', '$X_L \\angle 90°$', 'leads by 90°'],
          ['Capacitor', '$-jX_C$, $X_C = 1/(2\\pi f C)$', '$X_C \\angle -90°$', 'lags by 90°'],
        ],
      },
      {
        type: 'formula',
        tex: 'Z_{series} = R + j(X_L - X_C) \\qquad Z_{parallel} = \\frac{Z_1 \\cdot Z_2}{Z_1 + Z_2}',
        caption: 'Series impedances add like resistors; two in parallel combine by product over sum',
        where: [
          ['Z', '[[impedance]], a complex number in ohms'],
          ['X_L - X_C', 'net reactance: positive means the circuit is inductive, negative capacitive'],
        ],
      },
      {
        type: 'sim',
        id: 'phasor-explorer',
        params: { mode: 'impedance', circuit: 'series', R: 100, L: 0.05, C: 1e-6, f: 1000 },
        caption: 'Impedance mode: R, $+jX_L$ and $-jX_C$ placed tip to tail. Change the frequency and watch the inductive arrow grow while the capacitive one shrinks; switch to parallel to add admittances instead.',
      },
      {
        type: 'example',
        title: 'A series RLC circuit with complex numbers',
        problem: 'A 100 Ω resistor, a coil with $X_L = 300$ Ω and a capacitor with $X_C = 200$ Ω are in series across a 10 V rms source (take the source as $10\\angle 0°$ V). Find Z, the current and each voltage.',
        steps: [
          '$Z = 100 + j300 - j200 = 100 + j100$ Ω $= 141.4 \\angle 45°$ Ω. The net reactance is +100 Ω, so the circuit is inductive.',
          '$I = V/Z = 10\\angle 0° \\div 141.4\\angle 45° = 70.7\\angle -45°$ mA: the current lags the source by 45°.',
          '$V_R = I \\cdot R = 7.07\\angle -45°$ V; $V_L = I \\cdot (j300) = 21.2\\angle 45°$ V; $V_C = I \\cdot (-j200) = 14.1\\angle -135°$ V.',
          'The coil alone has **21.2 V** across it — more than twice the supply. $V_L$ and $V_C$ point in opposite directions and mostly cancel; added as complex numbers the three voltages give back exactly $10\\angle 0°$ V.',
        ],
        answer: '$Z = 141.4\\angle 45°$ Ω, $I = 70.7\\angle -45°$ mA, $V_R = 7.07$ V, $V_L = 21.2$ V, $V_C = 14.1$ V',
      },
      {
        type: 'example',
        title: 'A parallel pair: resistor and coil',
        problem: 'A 50 Ω resistor is in parallel with a coil of reactance 100 Ω. Find the combined impedance.',
        steps: [
          'Product: $50 \\times j100 = j5000 = 5000\\angle 90°$.',
          'Sum: $50 + j100 = 111.8\\angle 63.4°$.',
          'Divide: $Z = 5000\\angle 90° \\div 111.8\\angle 63.4° = 44.7\\angle 26.6°$ Ω.',
          'In rectangular form that is $40 + j20$ Ω: the parallel pair behaves, at this frequency, like 40 Ω in series with 20 Ω of inductive reactance.',
        ],
        answer: '$Z = 44.7\\angle 26.6°$ Ω $= 40 + j20$ Ω',
      },
      {
        type: 'text',
        md:
          '### Admittance\n\nFor parallel branches it is often easier to flip every impedance over. The reciprocal of impedance is [[admittance]], $Y = 1/Z$, measured in siemens, and admittances in parallel simply **add** — just as conductances do in DC. A resistor contributes conductance $G = 1/R$; a reactance contributes [[susceptance]] $B = 1/X$ (an inductor’s is $-jB_L$, a capacitor’s $+jB_C$). For the pair above: $Y = 1/50 - j/100 = 0.02 - j0.01$ S $= 22.4\\angle -26.6°$ mS, and $Z = 1/Y = 44.7\\angle 26.6°$ Ω — the same answer by a shorter road.',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A series circuit has R = 60 Ω, $X_L$ = 150 Ω and $X_C$ = 70 Ω. What is the magnitude of its impedance?',
          answer: 100,
          unit: 'Ω',
          tolerance: 0.01,
          calc: { expr: 'abs(60+(150-70)*i)', label: '$Z = 60 + j(150 - 70)$, shown in polar form' },
          explain: '$Z = 60 + j(150 - 70) = 60 + j80$, so $|Z| = \\sqrt{60^2 + 80^2} = 100$ Ω at an angle of 53.1°.',
        },
      },
      { type: 'text', md: '## Power in AC circuits' },
      {
        type: 'text',
        md:
          'The instantaneous power is $p = v \\cdot i$. In a resistor v and i always have the same sign, so the power is always positive: energy flows one way and turns into heat. In a pure reactance they are 90° apart, so for half of each cycle p is positive (the coil or capacitor stores energy) and for the other half it is negative (it gives the energy back). Over a cycle the average is zero.\n\n' +
          'A real load does both, and that splits its power into three quantities that form a right-angled triangle.',
      },
      { type: 'figure', svg: powerSvg(), caption: 'The [[power triangle]] has the same shape as the impedance triangle. True power does the work; reactive power sloshes back and forth; apparent power is what the wiring has to carry.' },
      {
        type: 'formula',
        tex: 'P = V I \\cos\\theta \\qquad Q = V I \\sin\\theta \\qquad S = V I = \\sqrt{P^2 + Q^2} \\qquad PF = \\frac{P}{S} = \\cos\\theta',
        caption: 'True, reactive and apparent power (V and I in rms)',
        where: [
          ['P', '[[true power]] in watts (W) — the average power, all of it taken by resistance'],
          ['Q', '[[reactive power]] in volt-amperes reactive (VAR)'],
          ['S', '[[apparent power]] in volt-amperes (VA)'],
          ['PF', '[[power factor]], from 0 to 1; lagging for inductive loads, leading for capacitive'],
        ],
      },
      {
        type: 'example',
        title: 'A motor on the power line',
        problem: 'A motor draws 10 A from a 120 V, 60 Hz supply at a power factor of 0.8 lagging. Find S, P and Q. What capacitor across the motor would bring the power factor to 1, and what would the supply current become?',
        steps: [
          '$S = V I = 120 \\times 10 = 1200$ VA.',
          '$P = S \\cdot PF = 1200 \\times 0.8 = 960$ W.',
          '$Q = \\sqrt{1200^2 - 960^2} = 720$ VAR (inductive).',
          'A capacitor must supply 720 VAR of the opposite kind. Its reactance is $X_C = V^2/Q = 120^2/720 = 20$ Ω, so $C = 1/(2\\pi \\times 60 \\times 20) = 133$ µF.',
          'With PF = 1 the supply delivers only the true power: $I = 960/120 = 8.0$ A instead of 10 A. The motor does exactly the same work.',
        ],
        answer: 'S = 1200 VA, P = 960 W, Q = 720 VAR; about 133 µF; the current falls to 8.0 A',
      },
      {
        type: 'text',
        md:
          'That last step is **power-factor correction**. Electric utilities care because the cables, transformers and generators must carry the full apparent power: a factory full of motors at PF 0.7 needs 43 % more current than the work requires. Capacitors (or, in modern equipment, active electronic circuits) supply the reactive power locally instead.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Power-factor capacitors hold a charge',
        md: 'Correction capacitors are connected straight across the power line and can store a lethal charge after the supply is switched off. They should have bleeder resistors fitted, and must be checked as discharged with a meter before anyone touches them. Only qualified people should work on line-voltage installations.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'In the books',
        md: 'Grob’s Chapter 24 is devoted to complex numbers in AC circuits: the j operator (24-2), impedance in complex form (24-5), operations (24-6), polar form and conversions (24-8, 24-9) and series and parallel circuits (24-10, 24-11). Real power and phasors are in Chapter 23. Floyd treats power, the power triangle and power factor in sections 10-7 and 12-7.',
      },
      {
        type: 'keypoints',
        items: [
          'A phasor is a rotating arrow whose projection is the sine wave. Same-frequency waves add by adding their phasors tip to tail.',
          'Multiplying by j turns a phasor +90°; $j^2 = -1$.',
          'Rectangular form $a + jb$ is best for adding; polar form $M\\angle\\theta$ for multiplying and dividing. Watch the quadrant when the real part is negative.',
          'Impedances: R, $+jX_L$, $-jX_C$. Series impedances add; for parallel branches use product over sum or add admittances $Y = 1/Z$.',
          'True power $P = V I\\cos\\theta$ (W), reactive power $Q = V I\\sin\\theta$ (VAR), apparent power $S = V I$ (VA); power factor $= \\cos\\theta = P/S$.',
        ],
      },
    ],
    quiz: [
      { type: 'numeric', q: 'What is the magnitude of $5 + j12$?', answer: 13, tolerance: 0.01, calc: { expr: 'abs(5+12i)', label: 'Enter $5 + j12$ and convert to polar' }, explain: '$\\sqrt{5^2 + 12^2} = \\sqrt{169} = 13$. Its angle is $\\arctan(12/5) = 67.4°$.' },
      { type: 'tf', q: '$j^2 = -1$, so multiplying a phasor by j twice reverses its direction.', answer: true, explain: 'Each j turns the phasor 90°; two turns make 180°, which is the same as multiplying by −1.' },
      {
        type: 'mcq',
        q: 'What is $(20\\angle 30°) \\times (4\\angle -50°)$?',
        choices: ['$80\\angle -20°$', '$24\\angle -20°$', '$80\\angle 80°$', '$5\\angle 80°$'],
        answer: 0,
        calc: { expr: 'polar(20,30)*polar(4,-50)', show: 'polar', label: 'Multiply in polar form' },
        explain: 'Multiply the magnitudes ($20 \\times 4 = 80$) and add the angles ($30° + (-50°) = -20°$).',
      },
      {
        type: 'multi',
        q: 'Which of these are correct complex impedances?',
        choices: ['Resistor: $R$', 'Inductor: $+jX_L$', 'Capacitor: $+jX_C$', 'Capacitor: $-jX_C$'],
        answer: [0, 1, 3],
        explain: 'A capacitor’s voltage lags its current by 90°, which is a turn of −90°, so its impedance is $-jX_C$. An inductor’s is $+jX_L$.',
      },
      { type: 'numeric', q: 'A load takes 600 W of true power and 1000 VA of apparent power. What is its power factor?', answer: 0.6, tolerance: 0.01, calc: '600/1000', explain: '$PF = P/S = 600/1000 = 0.6$. The reactive power is $\\sqrt{1000^2 - 600^2} = 800$ VAR.' },
      {
        type: 'match',
        q: 'Match each kind of power with its unit.',
        pairs: [
          ['True power', 'watt (W)'],
          ['Reactive power', 'volt-ampere reactive (VAR)'],
          ['Apparent power', 'volt-ampere (VA)'],
          ['Power factor', 'no unit'],
        ],
        explain: 'Different units keep the three apart: only watts do work; VAR and VA describe the current the wiring must carry.',
      },
      {
        type: 'order',
        q: 'Put these steps for finding the current in a series RLC circuit in order.',
        items: ['Work out $X_L$ and $X_C$ at the given frequency', 'Write $Z = R + j(X_L - X_C)$', 'Convert Z to polar form', 'Divide: $I = V/Z$ (magnitudes divide, angles subtract)'],
        explain: 'Reactances first, then sum the impedance in rectangular form, convert to polar, and divide in polar form.',
      },
      { type: 'text', q: 'What is the name of the reciprocal of impedance?', answer: ['admittance', 'admitance'], explain: 'Admittance, $Y = 1/Z$, in siemens. Admittances of parallel branches add.' },
      { type: 'gen', exercise: 'rect-polar-convert' },
      { type: 'gen', exercise: 'ac-power-triangle' },
    ],
  });
})();
