/* Lesson: Conductors, insulators, switches and fuses */
(function () {
  'use strict';

  const FONT = 'font-family="system-ui,sans-serif"';
  const txt = (x, y, s, o) => {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 13) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.bold ? ' font-weight="600"' : '') + (o.italic ? ' font-style="italic"' : '') + ' fill="' + (o.color || 'var(--c-ink)') + '" ' + FONT + '>' + s + '</text>';
  };

  /* Energy bands in a conductor, a semiconductor and an insulator. */
  function bandsSvg(narrow) {
    const W = narrow ? 360 : 640;
    const H = narrow ? 300 : 270;
    const colW = narrow ? 96 : 150;
    const x0 = narrow ? 52 : 92;
    const gap = narrow ? 8 : 34;
    const fs = narrow ? 11 : 13;
    const top = 50;
    const bot = H - 46;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + W + 'px" role="img" aria-label="Energy bands: in a metal the bands overlap; a semiconductor has a small gap; an insulator has a wide gap">';
    // energy axis
    s += '<line x1="' + (x0 - 22) + '" y1="' + bot + '" x2="' + (x0 - 22) + '" y2="' + (top + 4) + '" stroke="var(--c-muted)" stroke-width="1.4"/>';
    s += '<path d="M' + (x0 - 27) + ' ' + (top + 12) + ' L' + (x0 - 22) + ' ' + (top + 2) + ' L' + (x0 - 17) + ' ' + (top + 12) + '" fill="none" stroke="var(--c-muted)" stroke-width="1.4"/>';
    s += '<text transform="translate(' + (x0 - 32) + ' ' + ((top + bot) / 2) + ') rotate(-90)" text-anchor="middle" font-size="' + fs + '" fill="var(--c-muted)" ' + FONT + '>electron energy</text>';
    const cols = [
      { name: narrow ? 'Metal' : 'Conductor (metal)', cb: [top + 30, top + 105], vb: [top + 80, bot - 10], fill: 0.85, ce: 7, note: narrow ? ['bands overlap'] : ['bands overlap:', 'electrons move freely'] },
      { name: 'Semiconductor', cb: [top + 20, top + 70], vb: [top + 112, bot - 10], fill: 0, ce: 3, holes: 3, gapTxt: narrow ? 'small gap' : 'small gap (Si 1.1 eV)', note: narrow ? ['a few carriers'] : ['a few electrons', 'jump the gap'] },
      { name: 'Insulator', cb: [top + 4, top + 42], vb: [top + 130, bot - 10], fill: 0, ce: 0, gapTxt: narrow ? 'wide gap' : 'wide gap (5 eV or more)', note: narrow ? ['no carriers'] : ['no free electrons'] },
    ];
    cols.forEach((c, i) => {
      const x = x0 + i * (colW + gap);
      s += txt(x + colW / 2, 24, c.name, { anchor: 'middle', bold: true, size: fs + 1 });
      // valence band (full)
      s += '<rect x="' + x + '" y="' + c.vb[0] + '" width="' + colW + '" height="' + (c.vb[1] - c.vb[0]) + '" rx="4" fill="var(--c-electron)" fill-opacity="0.32" stroke="var(--c-electron)" stroke-width="1.2"/>';
      // conduction band (mostly empty)
      s += '<rect x="' + x + '" y="' + c.cb[0] + '" width="' + colW + '" height="' + (c.cb[1] - c.cb[0]) + '" rx="4" fill="var(--c-grid)" fill-opacity="0.6" stroke="var(--c-muted)" stroke-width="1.2" stroke-dasharray="' + (i === 0 ? '4 3' : '0') + '"/>';
      s += txt(x + 6, c.vb[1] - 8, narrow ? 'valence' : 'valence band', { size: fs - 1, color: 'var(--c-ink)' });
      s += txt(x + 6, c.cb[0] + 15, narrow ? 'conduction' : 'conduction band', { size: fs - 1, color: 'var(--c-muted)' });
      // electrons that can move
      for (let k = 0; k < c.ce; k++) {
        const ex = x + 14 + ((k * (colW - 28)) / Math.max(1, c.ce - 1 || 1));
        const ey = i === 0 ? c.vb[0] + 6 + (k % 2) * 9 : c.cb[1] - 10;
        s += '<circle cx="' + ex.toFixed(1) + '" cy="' + ey + '" r="' + (narrow ? 3.6 : 4.2) + '" fill="var(--c-electron)"/>';
      }
      for (let k = 0; k < (c.holes || 0); k++) {
        const hx = x + 22 + ((k * (colW - 44)) / Math.max(1, c.holes - 1));
        s += '<circle cx="' + hx.toFixed(1) + '" cy="' + (c.vb[0] + 9) + '" r="' + (narrow ? 3.6 : 4.2) + '" fill="var(--c-bg)" stroke="var(--c-electron)" stroke-width="1.5"/>';
      }
      if (c.gapTxt) {
        const g0 = c.cb[1];
        const g1 = c.vb[0];
        s += '<line x1="' + (x + colW - 12) + '" y1="' + (g0 + 3) + '" x2="' + (x + colW - 12) + '" y2="' + (g1 - 3) + '" stroke="var(--c-accent)" stroke-width="1.4"/>';
        s += '<path d="M' + (x + colW - 16) + ' ' + (g0 + 9) + ' L' + (x + colW - 12) + ' ' + (g0 + 3) + ' L' + (x + colW - 8) + ' ' + (g0 + 9) + ' M' + (x + colW - 16) + ' ' + (g1 - 9) + ' L' + (x + colW - 12) + ' ' + (g1 - 3) + ' L' + (x + colW - 8) + ' ' + (g1 - 9) + '" fill="none" stroke="var(--c-accent)" stroke-width="1.4"/>';
        s += txt(x + colW - 18, (g0 + g1) / 2 + 4, c.gapTxt, { anchor: 'end', size: fs - 1, color: 'var(--c-accent)' });
      }
      c.note.forEach((line, k) => (s += txt(x + colW / 2, bot + 18 + k * (fs + 3), line, { anchor: 'middle', size: fs - 1, color: 'var(--c-muted)' })));
    });
    s += '</svg>';
    return s;
  }

  /* Switch symbols: SPST, SPDT, DPST, DPDT and the two kinds of push button. */
  function switchesSvg(narrow) {
    const cell = narrow ? { w: 120, h: 160 } : { w: 106, h: 170 };
    const cols = narrow ? 3 : 6;
    const W = cell.w * cols;
    const H = cell.h * (narrow ? 2 : 1);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + (narrow ? 360 : 640) + 'px" role="img" aria-label="Switch symbols: SPST, SPDT, DPST, DPDT, normally-open and normally-closed push buttons">';
    const st = 'stroke="var(--c-ink)" stroke-width="2.2" fill="none" stroke-linecap="round"';
    const term = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="var(--c-bg)" stroke="var(--c-ink)" stroke-width="1.8"/>';
    const spst = (x, y) => term(x, y) + term(x + 56, y) + '<line x1="' + (x + 3) + '" y1="' + (y - 1) + '" x2="' + (x + 50) + '" y2="' + (y - 18) + '" ' + st + '/>';
    const spdt = (x, y) => term(x, y) + term(x + 56, y - 16) + term(x + 56, y + 16) + '<line x1="' + (x + 3) + '" y1="' + y + '" x2="' + (x + 51) + '" y2="' + (y - 14) + '" ' + st + '/>';
    const link = (x, y1, y2) => '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="var(--c-muted)" stroke-width="1.6" stroke-dasharray="4 3"/>';
    const items = [
      { name: 'SPST', sub: '1 pole, 1 throw', draw: (x, y) => spst(x, y) },
      { name: 'SPDT', sub: '1 pole, 2 throws', draw: (x, y) => spdt(x, y) },
      { name: 'DPST', sub: '2 poles, 1 throw', draw: (x, y) => spst(x, y - 22) + spst(x, y + 22) + link(x + 28, y - 30, y + 12) },
      { name: 'DPDT', sub: '2 poles, 2 throws', draw: (x, y) => spdt(x, y - 26) + spdt(x, y + 26) + link(x + 28, y - 33, y + 19) },
      { name: 'Push, NO', sub: 'push to make', draw: (x, y) => term(x, y) + term(x + 56, y) + '<line x1="' + (x + 2) + '" y1="' + (y - 12) + '" x2="' + (x + 54) + '" y2="' + (y - 12) + '" ' + st + '/><line x1="' + (x + 28) + '" y1="' + (y - 12) + '" x2="' + (x + 28) + '" y2="' + (y - 32) + '" ' + st + '/><line x1="' + (x + 20) + '" y1="' + (y - 32) + '" x2="' + (x + 36) + '" y2="' + (y - 32) + '" ' + st + '/>' },
      { name: 'Push, NC', sub: 'push to break', draw: (x, y) => term(x, y) + term(x + 56, y) + '<line x1="' + (x - 2) + '" y1="' + (y + 5) + '" x2="' + (x + 58) + '" y2="' + (y + 5) + '" ' + st + '/><line x1="' + (x + 28) + '" y1="' + (y + 5) + '" x2="' + (x + 28) + '" y2="' + (y - 26) + '" ' + st + '/><line x1="' + (x + 20) + '" y1="' + (y - 26) + '" x2="' + (x + 36) + '" y2="' + (y - 26) + '" ' + st + '/>' },
    ];
    items.forEach((it, i) => {
      const cx = (i % cols) * cell.w;
      const cy = Math.floor(i / cols) * cell.h;
      const x = cx + (cell.w - 56) / 2;
      const y = cy + (narrow ? 58 : 66);
      s += it.draw(x, y);
      s += txt(cx + cell.w / 2, cy + cell.h - (narrow ? 34 : 44), it.name, { anchor: 'middle', bold: true, size: 13 });
      s += txt(cx + cell.w / 2, cy + cell.h - (narrow ? 16 : 24), it.sub, { anchor: 'middle', size: 11, color: 'var(--c-muted)' });
    });
    s += '</svg>';
    return s;
  }

  EL.lesson({
    id: 'conductors-and-insulators',
    subcategory: 'basics',
    title: 'Conductors, insulators, switches and fuses',
    summary: 'Why metals conduct and insulators do not, how wire gauge sets resistance and current rating, and how switches and fuses control and protect a circuit.',
    level: 'beginner',
    minutes: 45,
    objectives: [
      'Explain conduction in metals with free electrons and a simple energy-band picture, and say why insulators break down',
      'Compare copper, aluminum and silver, and use the AWG table to find a wire’s resistance, voltage drop and current rating',
      'Name switches by poles and throws (SPST, SPDT, DPST, DPDT), and tell momentary from maintained action and AC from DC contact ratings',
      'Choose a fuse or circuit breaker (rating, fast or time-delay, voltage) and explain why it protects the wiring',
      'Find an open fuse safely with a voltmeter or an ohmmeter, and track down the cause before replacing it',
    ],
    references: [
      { book: 'grob', where: 'Chapter 11, Conductors and Insulators (11–1 to 11–3 conductors and wire gauges, 11–6 Switches, 11–7 Fuses, 11–8 Wire Resistance, 11–11 Insulators, 11–12 Troubleshooting Hints for Wires and Connectors)' },
      { book: 'floyd', where: 'Chapter 2, Voltage, Current, and Resistance (2–6 The Electric Circuit: switches, protective devices and wire gauges)' },
      { book: 'scherz', where: 'Chapter 3, 3.1 Wires, Cables, and Connectors (3.1.1 Wires, 3.1.2 Cables, 3.1.3 Connectors, 3.1.4 Wiring and Connector Symbols)' },
    ],
    tags: ['conductor', 'insulator', 'energy band', 'AWG', 'wire gauge', 'dielectric strength', 'switch', 'SPDT', 'DPDT', 'fuse', 'circuit breaker', 'troubleshooting'],
    blocks: [
      {
        type: 'text',
        md:
          'Look inside any appliance and most of what you see is not clever electronics at all: it is **wire**, **insulation**, a **switch** and a **fuse**. ' +
          'The wire has to carry current while wasting as little voltage as possible; the insulation has to keep the current exactly where it belongs; the switch decides when it flows; and the fuse stops it, on purpose, when something goes wrong.\n\n' +
          'These four humble parts cause a large share of real-world faults — loose connections, cracked insulation, worn contacts and blown fuses — so knowing how they work makes you a much better troubleshooter.',
      },
      {
        type: 'text',
        md:
          '## Why metals conduct\n\n' +
          'A **[[conductor]]** is a material with a huge supply of charges that are free to move. In a metal, each atom hands one or two of its outer [[valence electron|valence electrons]] to the crystal as a whole. ' +
          'These [[free electron|free electrons]] wander through the lattice like a gas, so the smallest voltage sets them drifting and a current flows. ' +
          'An **[[insulator]]** — glass, rubber, plastic, dry air — holds every electron tightly in its bond, so almost nothing can move.',
      },
      {
        type: 'sim',
        id: 'electron-drift',
        params: { V: 3 },
        title: 'Free electrons drifting in a copper wire',
        caption: 'The free electrons in a metal are always moving fast at random. A voltage adds a slow drift on top — that drift is the current. Change the voltage and watch the drift change.',
      },
      {
        type: 'text',
        md:
          '### The energy-band picture\n\n' +
          'Physicists explain the difference with **[[energy band|energy bands]]**. In a single atom an electron may only have certain energies. Pack billions of atoms into a solid and those levels smear into wide bands. ' +
          'Electrons fill the lower **valence band**; to carry current they need empty states just above them to move into, which the **conduction band** provides.\n\n' +
          '* In a **metal** the bands overlap, so empty states sit right next to the filled ones. Even a tiny field pushes electrons into them: excellent conduction.\n' +
          '* In an **insulator** a wide forbidden **gap** (several electron-volts) separates the bands. At room temperature practically no electron can jump it.\n' +
          '* A **[[semiconductor]]** such as silicon has a small gap (about 1.1 eV). Heat lifts a few electrons across, leaving holes behind — which is why its conductivity is modest and rises with temperature. You will meet this again in the [semiconductor lessons](#lesson-semiconductor-basics).',
      },
      { type: 'figure', svg: bandsSvg(false), svgNarrow: bandsSvg(true), caption: 'Filled band (blue), mostly empty band (gray). The size of the gap between them decides whether a solid conducts.' },
      {
        type: 'text',
        md:
          '## Copper, aluminum and silver\n\n' +
          'Three metals do almost all of the world’s conducting. Their **[[resistivity]]** (from [Resistance and resistors](#lesson-resistance-and-resistors)) tells you how good each one is, but cost, weight and how they age matter just as much.',
      },
      {
        type: 'table',
        head: ['Metal', 'Resistivity at 20 °C (Ω·m)', 'Conductivity vs copper', 'Density (g/cm³)', 'Where it is used'],
        rows: [
          ['Silver', '$1.59 \\times 10^{-8}$', '108 %', '10.5', 'contact plating, RF parts; too costly for wire'],
          ['Copper', '$1.72 \\times 10^{-8}$', '100 %', '8.96', 'almost all wire, cable and PCB tracks'],
          ['Gold', '$2.44 \\times 10^{-8}$', '70 %', '19.3', 'thin plating on connectors: it never corrodes'],
          ['Aluminum', '$2.82 \\times 10^{-8}$', '61 %', '2.70', 'overhead power lines, large feeder cables'],
          ['Tungsten', '$5.6 \\times 10^{-8}$', '31 %', '19.3', 'lamp filaments (survives white heat)'],
          ['Nichrome', '$1.1 \\times 10^{-6}$', 'under 2 %', '8.4', 'heating elements: made to resist'],
        ],
        caption: 'Silver is the best conductor, but copper is nearly as good at a fraction of the price.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Copper',
            md: 'The standard. Excellent conductivity, easy to solder, strong and flexible, does not creep under screw terminals. Used **solid** for fixed wiring and **stranded** (many fine wires) where the cable must bend. Often **tinned** to resist corrosion.',
          },
          {
            title: 'Aluminum',
            md: 'Needs about 1.6 times the cross-section of copper for the same resistance, but weighs only half as much for that resistance — ideal for long overhead lines. Its tough oxide skin and slow **creep** loosen ordinary terminals, so it needs connectors rated for it (marked AL or AL/CU).',
          },
        ],
      },
      {
        type: 'text',
        md:
          'Wire also comes in many forms: solid or stranded hook-up wire, enamel-insulated **magnet wire** for coils, shielded and coaxial cable that keeps out interference, twisted pairs for data, flat ribbon cable — and the copper tracks of a printed circuit board, which are just very flat wires.\n\n' +
          '## Wire gauge: resistance and current rating\n\n' +
          'In North America wire size is given by the **[[wire gauge|American Wire Gauge]]** (AWG) number. The scale runs backward: a **bigger number is a thinner wire**. Three easy rules cover most of it:\n\n' +
          '* **3 gauges** up halves the cross-section, so it **doubles** the resistance per meter.\n' +
          '* **6 gauges** up halves the diameter (a quarter of the area).\n' +
          '* **10 gauges** up gives ten times the resistance.\n\n' +
          'Elsewhere cables are sold by their cross-section in mm² (0.75, 1.5, 2.5 mm² …). 1.5 mm² sits between 16 and 15 AWG.',
      },
      {
        type: 'formula',
        tex: 'd = 0.127\\text{ mm} \\times 92^{(36 - n)/39}',
        caption: 'Diameter of AWG size n. The resistance of a length $L$ of it is then $R = \\rho L / A$.',
        where: [
          ['d', 'conductor diameter, in mm (36 AWG is 0.127 mm, 0000 AWG is 11.7 mm)'],
          ['n', 'AWG number'],
          ['\\rho', 'resistivity: $1.72 \\times 10^{-8}$ Ω·m for copper at 20 °C'],
          ['A', 'cross-section $\\pi d^2/4$, in m²'],
        ],
      },
      {
        type: 'keys',
        calc: [{ expr: '0.127*92^((36-22)/39)', label: 'Diameter of 22 AWG, in mm', store: 'A', eng: false }, { expr: 'pi*A^2/4', label: 'Cross-section, in mm²', eng: false }],
        title: 'On the calculator: the diameter and area of 22 AWG wire',
        caption: 'Parentheses around the whole exponent. The results, 0.644 mm and 0.326 mm², are the 22 AWG row of the table below.',
      },
      {
        type: 'table',
        head: ['AWG', 'Diameter (mm)', 'Area (mm²)', 'Copper, Ω per km', 'Typical rating (A)', 'Typical use'],
        rows: [
          ['10', '2.59', '5.26', '3.27', '30', 'heavy appliance circuits, 12 V power runs'],
          ['12', '2.05', '3.31', '5.20', '20', 'house wiring for 20 A circuits'],
          ['14', '1.63', '2.08', '8.27', '15', 'house wiring for 15 A circuits'],
          ['16', '1.29', '1.31', '13.1', '10', 'extension and appliance cords'],
          ['18', '1.02', '0.823', '20.9', '7', 'lamp cord, car accessory wiring'],
          ['20', '0.812', '0.518', '33.2', '5', 'hook-up wire in equipment'],
          ['22', '0.644', '0.326', '52.8', '3', 'breadboard jumpers, signal wiring'],
          ['24', '0.511', '0.205', '84.0', '2', 'network cable, telephone wire'],
          ['26', '0.405', '0.129', '134', '1.3', 'ribbon cable'],
          ['28', '0.321', '0.081', '212', '0.8', 'fine ribbon and USB data wires'],
          ['30', '0.255', '0.051', '338', '0.5', 'wire-wrap, small coils'],
        ],
        caption: 'Copper at 20 °C. The current ratings are a rough guide for a single PVC-insulated wire in air; bundled wires, hot places and local wiring codes call for lower values, so always check the cable maker’s data.',
      },
      {
        type: 'text',
        md:
          'Two different things limit how much current a wire may carry:\n\n' +
          '1. **Heat.** Every meter dissipates $I^2 R$. The wire warms until it loses heat as fast as it makes it, and the **insulation** is what fails first: ordinary PVC is rated for about 70 to 105 °C. That limit is the wire’s current rating (its *ampacity*).\n' +
          '2. **Voltage drop.** On a long, low-voltage run the wire may be perfectly cool yet waste too many volts. Remember that current goes out and back, so the loop is **twice** the cable length.',
      },
      {
        type: 'example',
        title: 'Voltage drop on a 12 V run',
        problem: 'A 12 V LED strip draws 4 A. It sits at the end of a 5 m two-wire cable. Compare the voltage drop and the power wasted with 18 AWG and with 14 AWG copper.',
        steps: [
          'Loop length: out and back = 2 × 5 m = **10 m**.',
          '18 AWG: 20.9 Ω/km × 0.010 km = **0.209 Ω**. Drop = 4 A × 0.209 Ω = **0.84 V** (7 % of 12 V). Loss = $I^2R$ = 16 × 0.209 = **3.3 W** of heat in the cable.',
          '14 AWG: 8.27 Ω/km × 0.010 km = **0.083 Ω**. Drop = 4 × 0.083 = **0.33 V** (under 3 %). Loss = 16 × 0.083 = **1.3 W**.',
          '18 AWG is not overheating at 4 A (it is rated about 7 A), but the strip would visibly dim at the far end. Low-voltage systems usually need **thicker** wire than the current alone suggests.',
        ],
        answer: '18 AWG drops about 0.84 V (3.3 W wasted); 14 AWG drops about 0.33 V (1.3 W).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'You replace a 16 AWG copper wire with a 10 AWG one of the same length. Its resistance becomes about…',
          choices: ['four times larger', 'the same', 'one quarter as large', 'one sixth as large'],
          answer: 2,
          explain: 'Going **down** 6 gauges doubles the diameter, which makes the area four times larger, so the resistance falls to about **one quarter** (13.1 → 3.27 Ω per km in the table).',
        },
      },
      {
        type: 'text',
        md:
          '## Wires, cables and connectors in practice\n\n' +
          '**Solid** wire holds its shape and pushes cleanly into breadboards and terminals, but it work-hardens and snaps if it is flexed again and again. **Stranded** wire is made of many fine strands: use it for test leads, cords and anything that moves. For the same copper area the two have the same resistance. Crimp a ferrule or terminal onto stranded wire before clamping it under a screw; solder-tinned ends slowly flatten under the screw and work loose. **Magnet wire** has only a thin enamel coat, which must be scraped or burned off before soldering.\n\n' +
          'Once a signal leaves the board, the cable is part of the circuit:',
      },
      {
        type: 'table',
        head: ['Cable', 'How it is built', 'Typical use'],
        rows: [
          ['Twisted pair', 'two insulated wires twisted together, so interference picked up by neighboring twists cancels', 'Ethernet, USB, RS-485, balanced audio'],
          ['Coaxial', 'a center conductor inside an insulating core and a braided or foil shield; the field stays inside', 'instrument leads (50 Ω), video and TV antennas (75 Ω), radio'],
          ['Shielded multiconductor', 'several insulated conductors inside a foil or braid shield', 'microphones, sensors, control signals'],
          ['Ribbon', 'many parallel wires in a flat strip, usually on a 1.27 mm pitch', 'board-to-board links inside equipment, with press-on (IDC) connectors'],
          ['Power cord', 'hot, neutral and ground wires in a tough jacket', 'appliance cords (black, white and green in US colors; brown, blue and green-and-yellow in IEC colors)'],
        ],
        caption: 'Common cable types. The characteristic impedance of coax (50 Ω or 75 Ω) matters once cables become a noticeable fraction of a wavelength, or carry fast edges.',
      },
      {
        type: 'text',
        md:
          'Connectors join the cables to equipment. **4 mm banana plugs** carry meter and power-supply leads; **BNC** bayonet connectors carry coax to scopes, generators and counters (see [bench instruments](#lesson-bench-instruments)); **SMA** is a small screw-on coax connector for radio frequencies; **3.5 mm jacks** and **RCA (phono)** plugs carry audio. Inside equipment you meet 2.54 mm **pin headers**, small latching wire-to-board connectors, **D-sub** connectors and screw or spring **terminal blocks** for power.\n\n' +
          'Every contact has a current and a voltage rating, and connectors are a common point of failure: oxidized or loose contacts add resistance, and wires break where they leave the plug. A crimp made with the correct tool is gas-tight and as reliable as a soldered joint (see [building circuits](#lesson-building-circuits)).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Why are the two wires of a data pair twisted together?',
          choices: ['Each twist reverses the loop, so interference picked up by neighboring twists cancels', 'Twisting lowers the resistance of the copper', 'It makes the cable stronger, with no electrical effect', 'It raises the insulation’s voltage rating'],
          answer: 0,
          explain: 'A changing magnetic field induces a voltage in the loop formed by the two wires. Twisting flips the loop’s direction every half-twist, so the induced voltages in successive half-twists are opposite and largely cancel. Capacitive pickup is also nearly equal on both wires, and a balanced receiver ignores it.',
        },
      },
      {
        type: 'text',
        md:
          '## Insulators and dielectric strength\n\n' +
          'Insulation is not perfect, and it is not unlimited. Push the voltage high enough across a thin layer and the electric field rips electrons out of their bonds; they gain enough energy to knock out more, and an avalanche of charge punches through. ' +
          'This is **breakdown**: in air you see a spark, in a solid you get a pin-hole or a black **carbon track** that conducts from then on.\n\n' +
          'The field an insulator can stand is its **[[dielectric strength]]**, given in kilovolts per millimeter (older books use volts per mil; 1 kV/mm ≈ 25 V/mil).',
      },
      {
        type: 'table',
        head: ['Material', 'Approximate dielectric strength (kV/mm)'],
        rows: [
          ['Dry air at sea level', '3'],
          ['Porcelain (ceramic)', '4 to 10'],
          ['Transformer oil', '10 to 15'],
          ['Rubber', '15 to 25'],
          ['PVC (wire insulation)', '15 to 40'],
          ['Polyethylene', '20 to 50'],
          ['PTFE (Teflon)', 'about 60'],
          ['Mica', '100 or more'],
        ],
        caption: 'Rough figures: the real value depends on thickness, temperature, moisture, dirt and how long the voltage is applied.',
      },
      {
        type: 'formula',
        tex: 'V_{breakdown} \\approx E_{max} \\times t',
        caption: 'The voltage a layer of insulation can withstand, roughly.',
        where: [
          ['V_{breakdown}', 'voltage at which the layer fails, in volts'],
          ['E_{max}', 'dielectric strength, in V/mm (or kV/mm)'],
          ['t', 'thickness of the insulation, in mm'],
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Respect the voltage rating',
        md:
          'Every wire, switch and connector carries a **voltage rating** (for example 300 V or 600 V) set well below its breakdown voltage to leave a safety margin for aging, heat and moisture. ' +
          'Never use low-voltage hook-up wire or a breadboard for line voltage, and never trust insulation that is cracked, scorched or nicked — a hairline crack in damp conditions can track and flash over.',
      },
      {
        type: 'text',
        md:
          '## Switches\n\n' +
          'A switch opens or closes a circuit — or steers the current to one of several places. Switches are described by two numbers:\n\n' +
          '* **Poles**: how many separate circuits it switches at once. The contacts of all poles move together but are insulated from each other.\n' +
          '* **Throws**: how many closed positions each pole can connect to.\n\n' +
          'So a **single-pole, single-throw** (SPST) switch is a simple on-off switch, and a **double-pole, double-throw** (DPDT) switch is two changeover switches operated by one lever. See the [[switch poles and throws]] glossary entry.',
      },
      { type: 'figure', svg: switchesSvg(false), svgNarrow: switchesSvg(true), caption: 'Common switch symbols. The dashed line means the poles are worked together. Push buttons are drawn in their rest position.' },
      {
        type: 'sim',
        id: 'switch-explorer',
        title: 'Switch explorer',
        caption: 'Pick a circuit and click the switches. Try **Two-way switching** — one lamp controlled from either end of a staircase — and the **DPDT motor reverser**, a classic use of a double-pole changeover switch.',
      },
      {
        type: 'table',
        head: ['Switch', 'Terminals', 'Typical job'],
        rows: [
          ['SPST', '2', 'plain on-off switch, light switch'],
          ['SPDT', '3', 'choose between two circuits; two-way (staircase) lighting'],
          ['DPST', '4', 'switch both supply wires at once, e.g. the power switch of line-powered equipment'],
          ['DPDT', '6', 'reverse a DC motor; swap two signals'],
          ['Rotary', 'many', 'range and function selector, like a multimeter dial'],
        ],
      },
      {
        type: 'text',
        md:
          '**Action.** A **maintained** (latching) switch stays where you put it — a toggle, rocker or slide switch. A **[[momentary switch]]** returns as soon as you let go: a push button is either **normally open** (NO, push to make) or **normally closed** (NC, push to break). Limit switches and microswitches are momentary switches worked by a machine. ' +
          'A **relay** is simply a switch worked by an electromagnet.\n\n' +
          '**Contact ratings.** A switch is marked with the most current and voltage its contacts can make and break, for example *15 A 125 V AC*. The **[[contact rating]]** for DC is usually much lower: an AC arc goes out by itself each time the current passes through zero, but a DC arc keeps burning and erodes the contacts. ' +
          'Motors, lamps and capacitive loads draw a big surge when switched on, and inductive loads spark when switched off, so these need extra margin.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Break-before-make',
        md: 'Most multi-throw switches **break** the old connection before they **make** the new one, so two circuits are never joined, even for a moment. A few special ones are make-before-break, to avoid a brief interruption. In digital circuits, remember that every mechanical contact **bounces** for a few milliseconds when it closes.',
      },
      {
        type: 'text',
        md:
          '## Fuses and circuit breakers\n\n' +
          'A **[[fuse]]** is a deliberately weak link: a short strip or wire of metal sized to melt when the current is too large for too long. Once it melts, the circuit is open and the current stops. ' +
          'Its most important job is to protect the **wiring** — and the battery or supply behind it — from overheating and setting something on fire when a fault draws too much current.\n\n' +
          'A fuse does **not** protect people from electric shock: a current through your body large enough to kill is far below what blows any household fuse or trips any breaker. That is the job of a ground-fault circuit interrupter ([[GFCI]]), the outlet or breaker with **Test** and **Reset** buttons (called an RCD outside North America).',
      },
      {
        type: 'sim',
        id: 'fuse-blow',
        title: 'Fuse versus overload',
        caption: 'Choose a fuse and a load, then switch on. The graph shows the heat in the fuse and in the wiring. A motor’s start-up surge blows a fast fuse but not a time-delay one; a fuse that is too big lets the **wire** overheat first.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Fast-acting (F)',
            md: 'A thin element that melts quickly on any overload. Used to protect sensitive electronics and meters, where even a short surge does damage.',
          },
          {
            title: 'Time-delay, slow-blow (T)',
            md: 'A heavier element, often a coil or a solder joint with a spring, that rides through short surges (motor starting, capacitor charging, cold lamp filaments) but still opens on a sustained overload or a short circuit.',
          },
        ],
      },
      {
        type: 'text',
        md:
          'Besides its **current rating**, a fuse has a **voltage rating** (the highest voltage it can safely interrupt — at least the supply voltage) and a **breaking capacity**, the largest fault current it can clear without exploding. Glass 5 × 20 mm cartridges, ceramic sand-filled cartridges, color-coded automotive blade fuses and tiny surface-mount fuses are all common. ' +
          'A **resettable PTC fuse** (polyfuse) heats up and goes high-resistance on overload, then recovers when it cools.\n\n' +
          'A **[[circuit breaker]]** does the same job as a fuse but can be reset. Inside, a bimetal strip bends and trips the contacts on a slow overload (thermal trip), and a small electromagnet trips them instantly on a short circuit (magnetic trip).',
      },
      {
        type: 'steps',
        items: [
          { title: 'Find the normal current', md: 'Measure or calculate the steady current the load draws, and note any start-up surge.' },
          { title: 'Add a margin', md: 'Pick the next standard rating about **125 %** of the steady current or more, so the fuse does not age and blow in normal use.' },
          { title: 'Check the wire', md: 'The rating must be **no higher than the current rating of the thinnest wire** it protects. If it would be, use thicker wire.' },
          { title: 'Choose the speed', md: 'Time-delay for motors, transformers and big capacitors; fast-acting for electronics and meters.' },
          { title: 'Check voltage and breaking capacity', md: 'Voltage rating at least the supply voltage; breaking capacity above the largest possible fault current (very high for car batteries and the AC line).' },
          { title: 'Put it at the source', md: 'Install the fuse as close to the supply as possible, in the **hot** or **positive** lead, so it protects the whole length of wire after it.' },
        ],
      },
      {
        type: 'example',
        title: 'Fusing a cooling fan',
        problem: 'A 12 V cooling fan in a car draws 4.0 A while running and about 15 A for a fraction of a second when it starts. It is wired with 18 AWG wire, rated about 7 A here. Which blade fuse should protect it: 3 A fast, 5 A fast, 5 A time-delay, or 10 A time-delay?',
        steps: [
          'Running current 4.0 A × 1.25 = 5.0 A, so a **5 A** fuse gives enough margin. A 3 A fuse is below the running current, so it could never last.',
          'The wire is good for about 7 A, so the fuse must not be bigger than that: **10 A is ruled out** — a fault drawing 9 A would cook the wire without blowing it.',
          'The 15 A start-up surge would blow a fast 5 A fuse within a few starts, so choose **time-delay**.',
          'Fit it near the battery end of the positive wire.',
        ],
        answer: '5 A time-delay.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A fuse keeps blowing in a circuit wired with 20 AWG wire (rated about 5 A). Someone fits a 15 A fuse "so it stops blowing". What is the real danger?',
          choices: [
            'The new fuse will blow even more often',
            'A fault can now overheat the wire and start a fire before the fuse opens',
            'The load will get too little voltage',
            'There is no danger: a bigger fuse is always safer',
          ],
          answer: 1,
          explain: 'The fuse is there to protect the **wire**. With a 15 A fuse, a fault drawing 10 A would heat 5 A wire far past its rating while the fuse stays intact. Find out **why** the original fuse blew instead.',
        },
      },
      {
        type: 'text',
        md:
          '## Troubleshooting an open fuse\n\n' +
          'A blown fuse is an **[[open circuit]]**: infinite resistance, no current. That gives two easy tests:\n\n' +
          '* **Power on, voltmeter across the fuse.** A good fuse has almost no resistance, so it drops almost **0 V**. A blown fuse has the whole supply voltage across its gap — with no current there is no drop anywhere else, so the meter reads the **full supply voltage**.\n' +
          '* **Power off, fuse removed, ohmmeter.** A good fuse reads close to 0 Ω (small fuses may read an ohm or two); a blown one reads open (**OL**).\n\n' +
          'Look at a glass fuse too: a cleanly parted wire suggests a modest overload or an aged fuse; a blackened, metal-spattered tube means a heavy short circuit.\n\n' +
          'You can try both tests in the fuse simulation above: press **Meter** there and put the two probes on the ends of the fuse, before and after it blows.',
      },
      {
        type: 'steps',
        items: [
          { title: 'Switch off and isolate', md: 'Unplug the equipment or disconnect the battery before touching fuse holders.' },
          { title: 'Confirm the fuse is open', md: 'Ohmmeter across the removed fuse: OL means blown.' },
          { title: 'Look for the cause', md: 'With the power still off, measure from the fuse’s load side to the return. A near-zero reading means a short is still there: trace it before going further.' },
          { title: 'Replace like with like', md: 'Same current rating, same speed (F or T), same voltage rating and size. Never a bigger fuse, and never a piece of wire or foil.' },
          { title: 'Test and watch', md: 'Restore power. Blows at once: a short is still present. Blows after a while: an overload, a failing motor or the wrong fuse type.' },
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Before you touch',
        md: 'Fuse holders on line-powered equipment can be live even with the switch off, and capacitors can stay charged after unplugging. Isolate the supply, use a meter rated for the job, and keep one hand away from the circuit when probing anything powered.',
      },
      {
        type: 'keypoints',
        items: [
          'Metals conduct because their bands overlap and they have free electrons; insulators have a wide band gap; semiconductors have a small one.',
          'Copper is the standard conductor; silver is slightly better but costly; aluminum is lighter but needs larger size and special terminals.',
          'AWG: bigger number = thinner wire. 3 gauges doubles the resistance, 10 gauges multiplies it by ten. Remember the loop is twice the cable length.',
          'A wire’s current rating is set by heating of its insulation; long low-voltage runs are also limited by voltage drop.',
          'Use stranded wire for anything that flexes and solid wire for breadboards and fixed runs. Twisted pairs and coax keep interference out; connectors are often a circuit’s weakest point.',
          'Insulators fail by breakdown when the field exceeds their dielectric strength (air about 3 kV/mm). Respect voltage ratings.',
          'Switches are named by poles and throws; momentary switches spring back; DC contact ratings are lower than AC ones.',
          'A fuse protects the wiring: rate it above the normal current, at or below the wire’s rating; use time-delay for surges.',
          'A blown fuse in a live circuit has the full supply voltage across it; with power off it reads OL. Find the cause before replacing it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'In the energy-band picture, why does a metal conduct so much better than glass?',
        choices: [
          'Its valence and conduction bands overlap, so electrons have empty states to move into',
          'It has a much wider band gap',
          'Its electrons are heavier',
          'Glass has no electrons at all',
        ],
        answer: 0,
        explain: 'In a metal the bands overlap, so the slightest field moves electrons. Glass has a wide gap that electrons cannot cross at room temperature, though it has plenty of (bound) electrons.',
      },
      {
        type: 'numeric',
        q: '18 AWG copper has a resistance of 20.9 Ω per kilometer. What is the resistance of a 30 m length of it?',
        answer: 0.627,
        unit: 'Ω',
        tolerance: 0.02,
        calc: '20.9*30e-3',
        explain: '30 m = 0.030 km, so R = 20.9 × 0.030 = **0.627 Ω**.',
      },
      {
        type: 'tf',
        q: 'A correctly rated household fuse protects people from electric shock.',
        answer: false,
        explain: 'A fuse protects the **wiring** from overheating. A shock current that can kill is only tens of milliamperes — far below any fuse rating. Ground-fault circuit interrupters (GFCIs) protect people: they trip at about 5 mA.',
      },
      {
        type: 'mcq',
        q: 'How many terminals does a DPDT toggle switch have?',
        choices: ['2', '3', '4', '6'],
        answer: 3,
        explain: 'Two poles, each with a common terminal and two throws: 2 × 3 = **6** terminals.',
      },
      {
        type: 'match',
        q: 'Match each switch with the job it suits best.',
        pairs: [
          ['SPST', 'Simple on-off switch for a lamp'],
          ['SPDT', 'Two-way switching from both ends of a staircase'],
          ['DPST', 'Disconnecting both supply wires at once'],
          ['DPDT', 'Reversing a DC motor'],
          ['NC push button', 'Emergency stop that breaks the circuit when pressed'],
        ],
        explain: 'One changeover (SPDT) at each end of a staircase controls one lamp from either place; a DPDT swaps the polarity to a motor; an NC button opens the circuit when it is pressed.',
      },
      {
        type: 'multi',
        q: 'A 12 V motor draws 3 A running and has a large start-up surge. Its wiring is rated 7 A. Which choices are sensible? (choose all that apply)',
        choices: [
          'A 4 A time-delay fuse',
          'A 4 A fast-acting fuse',
          'A 15 A time-delay fuse',
          'Fitting the fuse at the battery end of the positive lead',
          'Fitting the fuse at the motor end of the negative lead',
        ],
        answer: [0, 3],
        explain: '4 A is about 133 % of the running current and below the 7 A wire rating; time-delay rides through the surge. 15 A would not protect the wire. The fuse belongs near the source in the positive lead, so the whole wire run is protected.',
      },
      {
        type: 'mcq',
        q: 'A 24 V circuit is switched on but nothing works. A voltmeter placed directly across the fuse reads 24 V. What does this tell you?',
        choices: [
          'The fuse is good',
          'The fuse is open (blown)',
          'The load is shorted',
          'The supply is dead',
        ],
        answer: 1,
        explain: 'A good fuse drops almost 0 V. With the fuse open no current flows, so there is no drop across the load and the **whole supply voltage** appears across the gap in the fuse.',
      },
      {
        type: 'numeric',
        q: 'A wire’s PVC insulation is 0.4 mm thick and has a dielectric strength of about 20 kV/mm. Roughly what voltage would break it down?',
        answer: 8000,
        unit: 'V',
        tolerance: 0.02,
        calc: '20e3*0.4',
        explain: '$V \\approx E_{max} t$ = 20 kV/mm × 0.4 mm = **8 kV**. The wire’s working-voltage rating would be set far lower, perhaps 300 V, to leave a safety margin.',
      },
      {
        type: 'order',
        q: 'Put these steps for dealing with a blown fuse in the right order.',
        items: [
          'Switch off and isolate the supply',
          'Confirm the fuse is open with an ohmmeter',
          'Check the load side for a short circuit',
          'Fit a fuse of the same rating and type',
          'Restore power and watch whether it blows again',
        ],
        explain: 'Isolate first, confirm the fault, find and fix the cause, replace like with like, then test.',
      },
      { type: 'gen', exercise: 'cable-voltage-drop' },
    ],
  });
})();
