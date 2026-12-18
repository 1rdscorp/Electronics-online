/* Lesson: Rectifiers and DC power supplies (Analog → Semiconductor devices). */
(function () {
  'use strict';

  // Block diagram of a linear power supply, with a small waveform under each stage
  // (a vertical version is used on phones).
  function supplySvg() {
    const t = (x, y, s, col, size, weight, anchor) =>
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '" style="font:' + (weight || 600) + ' ' + (size || 13) + 'px var(--font-body);fill:' + col + '">' + s + '</text>';
    const box = (x, y, label, sub) =>
      '<rect x="' + x + '" y="' + y + '" width="112" height="54" rx="9" style="fill:var(--c-panel);stroke:var(--c-line);stroke-width:1.5"/>' +
      t(x + 56, y + 24, label, 'var(--c-ink)', 13, 700) + t(x + 56, y + 42, sub, 'var(--c-muted)', 11, 500);
    const load = (x, y) =>
      '<rect x="' + x + '" y="' + y + '" width="112" height="54" rx="9" style="fill:none;stroke:var(--c-line);stroke-width:1.5;stroke-dasharray:5 4"/>' +
      t(x + 56, y + 32, 'Load', 'var(--c-ink)', 13, 700);
    const arrowR = (x1, x2, y) =>
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + (x2 - 7) + '" y2="' + y + '" style="stroke:var(--c-wire);stroke-width:2"/>' +
      '<polygon points="' + (x2 - 8) + ',' + (y - 5) + ' ' + x2 + ',' + y + ' ' + (x2 - 8) + ',' + (y + 5) + '" style="fill:var(--c-wire)"/>';
    const arrowD = (x, y1, y2) =>
      '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + (y2 - 7) + '" style="stroke:var(--c-wire);stroke-width:2"/>' +
      '<polygon points="' + (x - 5) + ',' + (y2 - 8) + ' ' + x + ',' + y2 + ' ' + (x + 5) + ',' + (y2 - 8) + '" style="fill:var(--c-wire)"/>';
    // waveform f(u) in [-1, 1] for u in [0, 1], drawn w wide around baseline y0
    const wave = (x, y0, w, f, col) => {
      let d = '';
      for (let k = 0; k <= 60; k++) {
        const u = k / 60;
        d += (k ? 'L' : 'M') + (x + u * w).toFixed(1) + ',' + (y0 - f(u) * 18).toFixed(1);
      }
      return '<line x1="' + x + '" y1="' + y0 + '" x2="' + (x + w) + '" y2="' + y0 + '" style="stroke:var(--c-grid);stroke-width:1"/>' +
        '<path d="' + d + '" style="fill:none;stroke:' + col + ';stroke-width:2"/>';
    };
    const S = (u) => Math.sin(u * 4 * Math.PI);
    const full = (u) => Math.abs(S(u));
    // capacitor voltage: topped up at each rectified peak (u = 1/8, 3/8, …), sagging in between
    const filt = (u) => {
      const ph = (u * 4 + 0.5) % 1;
      return ph < 0.8 ? 0.95 - (0.23 * ph) / 0.8 : 0.72 + (0.23 * (ph - 0.8)) / 0.2;
    };
    const stages = [
      ['Transformer', 'steps 120 V down', S, 'var(--c-trace1)', 'low-voltage AC'],
      ['Rectifier', 'diodes', full, 'var(--c-trace2)', 'pulsating DC'],
      ['Filter', 'capacitor', filt, 'var(--c-trace2)', 'DC + ripple'],
      // a regulator can only take voltage away, so its output sits below the lowest point of the ripple
      ['Regulator', 'Zener or IC', () => 0.6, 'var(--c-trace2)', 'steady DC'],
    ];
    const label = 'role="img" aria-label="Block diagram of a DC power supply: transformer, rectifier, filter, regulator, load"';
    // wide: one row of blocks, waveforms underneath
    let wide = '<svg viewBox="0 0 690 175" width="690" ' + label + '>';
    stages.forEach((st, i) => {
      const x = 8 + i * 136;
      wide += box(x, 30, st[0], st[1]) + arrowR(x + 112, x + 136, 57) + wave(x + 8, 140, 96, st[2], st[3]) + t(x + 56, 170, st[4], 'var(--c-muted)', 11, 500);
    });
    wide += load(552, 30) + '</svg>';
    // narrow: one stage per row, waveform to the right
    let narrow = '<svg viewBox="0 0 330 440" width="330" ' + label + '>';
    stages.forEach((st, i) => {
      const y = 8 + i * 86;
      narrow += box(8, y, st[0], st[1]) + arrowD(64, y + 54, y + 86) + wave(150, y + 34, 170, st[2], st[3]) + t(235, y + 72, st[4], 'var(--c-muted)', 11, 500);
    });
    narrow += load(8, 8 + 4 * 86) + '</svg>';
    return EL.semiKit.figPair(wide, narrow);
  }

  EL.lesson({
    id: 'rectifiers',
    subcategory: 'semiconductors',
    title: 'Rectifiers and DC power supplies',
    summary: 'Turn AC line power into steady DC: half-wave, center-tapped and bridge rectifiers, the capacitor filter and its ripple, and a first look at regulation.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Name the stages of a linear DC power supply and what each one does',
      'Explain how half-wave, center-tapped full-wave and bridge rectifiers work',
      'Calculate peak output, average (DC) output and ripple frequency for each rectifier',
      'Find the peak inverse voltage (PIV) each diode must withstand',
      'Estimate the ripple of a capacitor-input filter with $V_r \\approx I_L / (f_r C)$',
      'Describe how a Zener diode or regulator holds the output steady',
    ],
    references: [
      { book: 'grob', where: 'Chapter 27, sections 27-6 Rectifier Circuits and 27-7 Special Diodes' },
      { book: 'floyd', where: 'Chapter 16, sections 16-4 Diode Rectifiers, 16-5 Power Supplies and 16-6 Special-Purpose Diodes' },
      { book: 'scherz', where: 'Chapter 4, Semiconductors (4.2.5 Diode/Rectifier Applications); Chapter 11, Voltage Regulators and Power Supplies (11.3 The Transformer to 11.6 Technical Points about Ripple Reduction)' },
    ],
    tags: ['rectifier', 'power supply', 'bridge rectifier', 'ripple', 'filter capacitor', 'PIV', 'Zener'],
    blocks: [
      { type: 'text', md:
        'The wall outlet supplies alternating current, but nearly every electronic circuit — from a phone charger to an amplifier — needs a steady DC voltage. Converting one into the other is the job of a **power supply**, and its heart is the [[rectifier]]: a diode circuit that lets current through the load in one direction only.' },
      { type: 'figure', svg: supplySvg(), caption: 'A classic linear power supply. Each stage cleans up the waveform a little more. Notice that the regulated output is lower than the lowest point of the ripple: a regulator can only remove voltage, never add it.' },
      { type: 'text', md:
        '1. A [transformer](#lesson-transformers) steps the 120 V line voltage down (and isolates the circuit from the AC line for safety).\n' +
        '2. The **rectifier** turns the AC into *pulsating* DC: it always has the same polarity but rises and falls.\n' +
        '3. A **filter**, usually a large capacitor, fills in the gaps between pulses. What is left of the variation is the [[ripple]].\n' +
        '4. A **regulator** removes most of the remaining ripple and holds the output constant even when the load or the line voltage changes.\n\n' +
        'In this lesson all voltages are **peak** values unless they say otherwise. Remember that a transformer labeled “12 V” means 12 V [rms](#lesson-sine-wave), so its peak is $12 \\times \\sqrt{2}$ ≈ 17 V.' },
      { type: 'callout', kind: 'safety', title: 'Line voltage is dangerous', md:
        'Experiment with low-voltage transformers or plug-in AC adapters only. The primary side of a power supply carries line voltage, and the large filter capacitors can stay charged after the plug is pulled. The lesson on [electrical safety](#lesson-electrical-safety) explains the hazards.' },

      { type: 'text', md:
        '## The half-wave rectifier\n\n' +
        'The simplest rectifier is one diode in series with the load. During the positive half-cycle the anode is positive, the diode conducts and the load sees the input minus the diode drop. During the negative half-cycle the diode is reverse-biased and blocks; the load voltage is zero. Half of every cycle is simply thrown away.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'half', filter: false }, title: 'Half-wave rectifier',
        caption: 'The yellow trace is the transformer secondary, cyan is the voltage across the load. The diode turns green while it conducts; the moving dots show the current path. Slow the playback down to follow one cycle.' },
      { type: 'formula', tex: 'V_{p(out)} = V_{p(sec)} - 0.7\\text{ V} \\quad\\quad V_{DC} = \\frac{V_{p(out)}}{\\pi} \\approx 0.318\\,V_{p(out)}', caption: 'Half-wave rectifier (silicon diode). The output frequency equals the input frequency.',
        where: [['V_{p(sec)}', 'peak voltage of the transformer secondary, V'], ['V_{p(out)}', 'peak voltage across the load, V'], ['V_{DC}', 'average (DC) value of the output — what a DC voltmeter reads, V']] },
      { type: 'text', md:
        'Why divide by π? The average height of one half-sine hump, taken over the half-cycle it fills, is $2V_p/\\pi \\approx 0.637\\,V_p$. In a half-wave output the hump is there for only half of each cycle and the other half is zero, so the average over the whole cycle is half of that: $V_p/\\pi \\approx 0.318\\,V_p$. A DC voltmeter on the output reads this average. (The simulator’s DC reading is a few percent lower still: the diode conducts only while the input is above about 0.7 V, slightly less than half the cycle, and the formula ignores that.)\n\n' +
        'Each diode must also withstand the reverse voltage while it is blocking: the [[peak inverse voltage]] (PIV). Without a filter capacitor, the half-wave diode sees the full secondary peak in reverse; with a capacitor holding the output up near the peak, it sees nearly **twice** that.' },
      { type: 'example', title: 'Half-wave from a 9 V transformer',
        problem: 'A 9 V (rms) transformer feeds a half-wave rectifier with a silicon diode and a resistive load. Find the peak output, the DC output and the diode PIV (no filter).',
        steps: [
          'Secondary peak: $V_{p(sec)} = 9 \\times 1.414$ = 12.73 V.',
          'Peak output: $V_{p(out)} = 12.73 - 0.7$ = **12.03 V**.',
          'DC output: $V_{DC} = 12.03 / \\pi$ = **3.83 V** — far below the transformer rating.',
          'PIV: on the negative peak the whole secondary voltage appears across the diode: **12.7 V**. A 1N4001 (50 V) is ample.',
        ],
        answer: '$V_{p(out)}$ ≈ 12.0 V, $V_{DC}$ ≈ 3.8 V, PIV ≈ 12.7 V.' },
      { type: 'check', question: { type: 'mcq',
        q: 'The output of an unfiltered half-wave rectifier peaks at 10 V. About what does a DC voltmeter across the load read?',
        choices: ['10 V', '7.1 V', '6.4 V', '3.2 V'], answer: 3, fixedOrder: true,
        calc: '10/pi',
        explain: 'A DC voltmeter reads the **average**, and for a half-wave output that is $V_p/\\pi = 10/\\pi$ ≈ **3.2 V**. 6.4 V would be the average of a full-wave output, 7.1 V is the rms value of a whole sine wave of 10 V peak, and 10 V is the peak, which the meter never shows without a filter capacitor.' } },

      { type: 'text', md:
        '## Full-wave rectifiers\n\n' +
        'A full-wave rectifier uses **both** half-cycles, steering each one through the load in the same direction. The output pulses come twice per input cycle, so the output frequency is **twice** the line frequency (120 Hz from the 60 Hz line; 100 Hz in countries where the line is 50 Hz), and the average is doubled.\n\n' +
        '**Center-tapped (CT).** The transformer secondary has a connection in the middle, which becomes the output ground. Each end feeds its own diode. On one half-cycle the top diode conducts using the top half of the winding; on the next, the bottom diode conducts using the bottom half. The catch: each half of the winding supplies only *half* the total secondary voltage, and the blocking diode sees about the **whole** secondary peak in reverse.\n\n' +
        '**Bridge.** Four diodes arranged in a diamond. On each half-cycle two diodes in series conduct and the other two block. The full secondary is used all the time and no center tap is needed, so for the same transformer the bridge gives about twice the output of the CT circuit. The cost is two diode drops (≈1.4 V) in the current path. Bridges are so common that all four diodes are sold in one package.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'bridge', filter: false }, title: 'Full-wave: center-tapped and bridge',
        caption: 'Switch between Center-tap and Bridge. Follow the moving dots: the current always passes through the load from top to bottom, whichever half-cycle it is. Compare the peak output of the two circuits with the same secondary voltage.' },
      { type: 'formula', tex: 'V_{DC} = \\frac{2V_{p(out)}}{\\pi} \\approx 0.637\\,V_{p(out)} \\quad\\quad f_{out} = 2 f_{in}', caption: 'Any full-wave rectifier (resistive load).',
        where: [['V_{p(out)}', 'peak output voltage, V'], ['f_{in}', 'line (input) frequency, Hz'], ['f_{out}', 'frequency of the output pulses, Hz']] },
      { type: 'table', caption: 'The three rectifiers compared (silicon diodes, $V_{p(sec)}$ = peak of the whole secondary winding, no filter).',
        head: ['', 'Half-wave', 'Center-tapped', 'Bridge'],
        rows: [
          ['Diodes', '1', '2', '4'],
          ['Peak output $V_{p(out)}$', '$V_{p(sec)} - 0.7$', '$V_{p(sec)}/2 - 0.7$', '$V_{p(sec)} - 1.4$'],
          ['DC output', '$0.318\\,V_{p(out)}$', '$0.637\\,V_{p(out)}$', '$0.637\\,V_{p(out)}$'],
          ['Output frequency', '$f_{in}$', '$2f_{in}$', '$2f_{in}$'],
          ['PIV per diode', '$V_{p(sec)}$', '$2V_{p(out)} + 0.7$ (≈ $V_{p(sec)}$)', '$V_{p(out)} + 0.7$ (≈ $V_{p(sec)}$)'],
        ] },
      { type: 'example', title: 'Bridge versus center-tap',
        problem: 'A transformer has a 24 V (rms) secondary with a center tap. Compare the peak and DC output of (a) a center-tapped rectifier and (b) a bridge rectifier, and give the PIV for each.',
        steps: [
          'Whole-secondary peak: $24 \\times 1.414$ = 33.9 V.',
          '(a) CT: each half supplies 17.0 V peak, so $V_{p(out)} = 17.0 - 0.7$ = **16.3 V**; $V_{DC} = 0.637 \\times 16.3$ = **10.4 V**; PIV = $2 \\times 16.3 + 0.7$ = **33.3 V**.',
          '(b) Bridge (center tap unused): $V_{p(out)} = 33.9 - 1.4$ = **32.5 V**; $V_{DC} = 0.637 \\times 32.5$ = **20.7 V**; PIV = $32.5 + 0.7$ = **33.2 V**.',
          'Same diode stress, but the bridge gives twice the voltage from the same winding.',
        ],
        answer: 'CT: 16.3 V peak, 10.4 V DC. Bridge: 32.5 V peak, 20.7 V DC. PIV ≈ 33 V in both.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A bridge rectifier is fed from a secondary with a peak of 20 V. Using silicon diodes, what is the peak output voltage?',
        answer: 18.6, unit: 'V', tolerance: 0.01,
        calc: '20-1.4',
        explain: 'Two diodes conduct in series in a bridge: $V_{p(out)} = 20 - 1.4$ = **18.6 V**.' } },

      { type: 'text', md:
        '## The capacitor filter and ripple\n\n' +
        'Pulsating DC is fine for charging a battery but useless for electronics. Put a large [capacitor](#lesson-capacitors) across the load and watch what happens: on each peak, the diodes conduct briefly and charge the capacitor up to the peak voltage. As the input falls away, the diodes become reverse-biased (the capacitor is now at a higher voltage than the input) and the **capacitor alone** feeds the load, its voltage sagging slowly. At the next peak the diodes top it up again.\n\n' +
        'The output becomes a nearly flat DC level with a small sawtooth on top — the **ripple**. The bigger the capacitor, or the smaller the load current, the less the voltage sags between top-ups.' },
      { type: 'sim', id: 'rectifier-scope', params: { mode: 'bridge', filter: true, C: 470e-6, RL: 470 }, title: 'Filtering with a capacitor',
        caption: 'The lower panel zooms in on the ripple. Try a bigger capacitor and a lighter load (larger RL), then switch to half-wave and see the ripple roughly double, because the capacitor must last a whole cycle between top-ups.' },
      { type: 'formula', tex: 'V_{r(pp)} \\approx \\frac{I_L}{f_r\\,C} \\quad\\quad V_{DC} \\approx V_{p(out)} - \\frac{V_{r(pp)}}{2}', caption: 'Ripple of a capacitor-input filter (valid when the ripple is small compared with the output).',
        where: [['V_{r(pp)}', 'peak-to-peak ripple voltage, V'], ['I_L', 'load current, A (≈ $V_{p(out)}/R_L$)'], ['f_r', 'ripple frequency: $f_{in}$ for half-wave, $2f_{in}$ for full-wave, Hz'], ['C', 'filter capacitance, F']] },
      { type: 'text', md:
        'Where does this come from? Between peaks the capacitor delivers the load current for about one ripple period $T = 1/f_r$. A capacitor that loses charge $Q = I_L T$ drops in voltage by $Q/C = I_L/(f_r C)$. (It is slightly pessimistic, because the diodes take over a little before the full period is up.) The quality of a filtered supply is often given as the **ripple factor**, $r = V_{r(pp)} / V_{DC}$ — smaller is better. (Some books use the rms value of the ripple instead of its peak-to-peak value, which gives a smaller number for the same supply, so check which is meant.)' },
      { type: 'example', title: 'Sizing the ripple',
        problem: 'A bridge rectifier on the 60 Hz AC line gives a peak output of 16 V into a 330 Ω load. The filter capacitor is 1000 µF. Estimate the ripple, the DC output and the ripple factor.',
        steps: [
          'Load current: $I_L \\approx 16 / 330$ = 48.5 mA.',
          'Full-wave, so $f_r = 2 \\times 60$ = 120 Hz.',
          '$V_{r(pp)} \\approx 0.0485 / (120 \\times 0.001)$ = **0.404 V**.',
          '$V_{DC} \\approx 16 - 0.404/2$ = **15.80 V**.',
          'Ripple factor $r = 0.404 / 15.80$ ≈ 0.026, about **2.6 %**. A half-wave rectifier with the same parts would give about twice the ripple.',
        ],
        answer: 'About 0.40 V peak-to-peak ripple on 15.8 V DC (ripple factor ≈ 2.6 %).' },
      { type: 'keys', calc: [{ expr: '16/330', label: '$I_L$', unit: 'A' }, { expr: 'Ans/(120*1000e-6)', label: '$V_{r(pp)}$' }], unit: 'V', title: 'On the calculator: $V_{r(pp)} = I_L/(f_r C)$',
        caption: 'Keep the load current in Ans and divide by the product $f_r C$ in parentheses. Without the parentheses the calculator divides by 120 and then *multiplies* by C.' },
      { type: 'check', question: { type: 'numeric',
        q: 'A full-wave supply on the 60 Hz AC line delivers 200 mA through a 2200 µF filter capacitor. Estimate the peak-to-peak ripple voltage.',
        answer: 0.758, unit: 'V', tolerance: 0.03,
        calc: '200e-3/(120*2200e-6)',
        explain: '$f_r$ = 120 Hz, so $V_r \\approx 0.2 / (120 \\times 0.0022)$ = **0.76 V**.' } },
      { type: 'callout', kind: 'warning', title: 'The capacitor changes the diode stresses', md:
        'With a filter, the diodes conduct only in short bursts near each peak, so the **peak** diode current is many times the average load current. When the supply is first switched on the empty capacitor looks like a short circuit and draws a large **surge** current. And in a half-wave circuit the capacitor stays charged while the input swings negative, so the diode PIV rises to about $2V_p$. You can measure all of this in the [rectifier and filter lab](#lab-rectifier-filter-lab).' },

      { type: 'text', md:
        '## Regulation: holding the output steady\n\n' +
        'Even with a good filter, the output of a rectifier still has ripple, rises and falls with the line voltage and drops as the load draws more current. A **regulator** fixes all three. The simplest regulator is a [[Zener diode]] — a diode designed to work in reverse breakdown, where its voltage stays almost constant over a wide range of current.\n\n' +
        'A resistor $R_S$ from the unregulated supply feeds the Zener and the load in parallel. If the input rises, the Zener simply draws a bit more current and $R_S$ drops the extra voltage; the output stays close to $V_Z$. Integrated regulators such as the 78xx family (7805 for +5 V, 7812 for +12 V) compare the output with an internal reference and correct it with a pass transistor and feedback; they hold the output steady to within a few tens of millivolts as the load and the input change.' },
      { type: 'formula', tex: 'R_S = \\frac{V_{in} - V_Z}{I_Z + I_L}', caption: 'Series resistor for a simple Zener regulator.',
        where: [['V_{in}', 'unregulated input voltage, V'], ['V_Z', 'Zener (breakdown) voltage, V'], ['I_Z', 'Zener current you want to keep flowing (a few mA), A'], ['I_L', 'load current, A']] },
      { type: 'example', title: 'A first Zener regulator',
        problem: 'A filtered supply of about 9 V must give 5.1 V to a load that draws 15 mA. Use a 5.1 V Zener and keep about 10 mA flowing in it. Choose $R_S$, then check what happens if the load is unplugged.',
        steps: [
          '$R_S$ carries the Zener current and the load current together: $I_Z + I_L$ = 10 + 15 = 25 mA.',
          'It must drop the difference between input and output: $V_{in} - V_Z$ = 9 − 5.1 = 3.9 V.',
          '$R_S = 3.9 / 0.025$ = 156 Ω; take the standard value **150 Ω**, which passes $3.9/150$ = 26 mA (15 mA to the load, 11 mA to the Zener).',
          'Load unplugged: the current through $R_S$ does not change, so the Zener must now take all 26 mA. Its power is $5.1 \\times 0.026$ ≈ **0.13 W** — fine for a common 0.4 W or 0.5 W part. The resistor dissipates $3.9 \\times 0.026$ ≈ 0.1 W.',
        ],
        answer: '$R_S$ = 150 Ω; worst-case Zener power ≈ 0.13 W (with no load).' },
      { type: 'text', md:
        'The no-load check matters: a Zener regulator wastes the same current whether or not the load uses it, and the Zener is stressed most when the load takes nothing. Designing one for a varying input and load, and the other special-purpose diodes, are covered in [Zener, LED and special-purpose diodes](#lesson-special-diodes); regulator circuits and ICs in [voltage regulators](#lesson-voltage-regulators).' },
      { type: 'sim', id: 'diode-iv-tracer', params: { type: 'zener', R: 470 }, title: 'A Zener in breakdown',
        caption: 'Drive the 5.1 V Zener in reverse (negative supply voltages). Once breakdown is reached the voltage across it barely changes while the current grows — exactly what a regulator needs.' },

      { type: 'text', md: '## Build it yourself\n\nThe same circuit is ready in the **analog circuit builder**, where you can change any value, move parts around and add your own.' },
      { type: 'sim', id: 'analog-builder', params: { preset: 'bridge-rectifier', height: 380 }, title: 'A bridge rectifier to experiment with',
        caption: 'The supply is a 12 V RMS, 60 Hz transformer secondary. Select the capacitor and make it ten times larger or smaller, and watch the 120 Hz ripple on the oscilloscope change in step.' },
      { type: 'keypoints', items: [
        'Power supply chain: transformer → rectifier → filter → regulator.',
        'Half-wave: one diode, $V_{p(out)} = V_{p(sec)} - 0.7$, $V_{DC} = V_{p(out)}/\\pi$, output at the line frequency.',
        'Full-wave (CT or bridge): $V_{DC} = 2V_{p(out)}/\\pi$, output at twice the line frequency.',
        'CT uses half the winding at a time; the bridge uses all of it but loses 1.4 V in two diodes.',
        'PIV: about $V_{p(sec)}$ for each circuit without a filter; about $2V_p$ for a filtered half-wave.',
        'Capacitor filter: $V_{r(pp)} \\approx I_L/(f_r C)$; bigger C or lighter load means less ripple.',
        'A Zener diode in breakdown, or an IC regulator, holds the output steady against ripple and load changes.',
      ] },
    ],
    quiz: [
      { type: 'numeric', q: 'A half-wave rectifier with a silicon diode is fed from a secondary with a 15 V peak. What is the DC (average) output voltage with a resistive load?',
        answer: 4.55, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '15-0.7', label: '$V_{p(out)}$' }, { expr: 'Ans/pi', label: '$V_{DC}$' }],
        explain: '$V_{p(out)} = 15 - 0.7$ = 14.3 V, so $V_{DC} = 14.3/\\pi$ = **4.55 V**.' },
      { type: 'mcq', q: 'A full-wave rectifier runs from the 60 Hz AC line. What is the ripple frequency?',
        choices: ['30 Hz', '60 Hz', '120 Hz', '240 Hz'], answer: 2, fixedOrder: true,
        calc: '2*60',
        explain: 'Both half-cycles produce a pulse, so there are two pulses per cycle: **120 Hz**.' },
      { type: 'numeric', q: 'A bridge rectifier (silicon diodes) is fed from a 12 V rms secondary. What is the peak output voltage?',
        answer: 15.57, unit: 'V', tolerance: 0.02,
        calc: [{ expr: '12*sqrt(2)', label: '$V_{p(sec)}$' }, { expr: 'Ans-1.4', label: '$V_{p(out)}$' }],
        explain: '$V_{p(sec)} = 12 \\times 1.414$ = 16.97 V; two diode drops: $16.97 - 1.4$ = **15.57 V**.' },
      { type: 'tf', q: 'Doubling the filter capacitance roughly halves the ripple voltage.',
        answer: true,
        explain: '$V_r \\approx I_L/(f_r C)$: ripple is inversely proportional to $C$.' },
      { type: 'multi', q: 'Which are advantages of a **bridge** rectifier over a **center-tapped** one using the same transformer? (Select all that apply.)',
        choices: ['No center tap is needed', 'About twice the output voltage', 'Fewer diodes', 'Only one diode drop in the current path'],
        answer: [0, 1],
        explain: 'The bridge uses the whole winding (≈ twice the output) without a center tap. But it needs **four** diodes and has **two** diode drops in the current path.' },
      { type: 'order', q: 'Put the stages of a linear power supply in order, from the wall plug to the load.',
        items: ['Transformer', 'Rectifier', 'Filter capacitor', 'Regulator'],
        explain: 'Step the voltage down, rectify it to pulsating DC, smooth it with the capacitor, then regulate it.' },
      { type: 'numeric', q: 'A full-wave supply on the 60 Hz AC line feeds 0.5 A into its load through a 4700 µF capacitor. Estimate the peak-to-peak ripple.',
        answer: 0.887, unit: 'V', tolerance: 0.03,
        calc: '0.5/(120*4700e-6)',
        explain: 'Full-wave on 60 Hz gives $f_r$ = 120 Hz, so $V_r \\approx 0.5/(120 \\times 0.0047)$ = **0.89 V**.' },
      { type: 'mcq', q: 'In a center-tapped full-wave rectifier, the reverse voltage across the non-conducting diode is about…',
        choices: ['the peak of the whole secondary', 'half the secondary peak', '0.7 V', 'twice the whole secondary peak'], answer: 0,
        explain: 'The blocking diode has the other half of the winding on one side and the output (≈ half the secondary peak) on the other, so it sees nearly the **whole** secondary peak: PIV = $2V_{p(out)} + 0.7$.' },
      { type: 'gen', exercise: 'ripple-voltage' },
      { type: 'gen', exercise: 'rectifier-piv' },
    ],
  });
})();
