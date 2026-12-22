/* Glossary terms for network analysis (DC): series-parallel circuits, Thevenin and Norton,
 * superposition and Millman, the Wheatstone bridge (content/analog/networks). */
(function () {
  'use strict';
  const EL = window.EL;
  const terms = [
    { term: 'Series-parallel circuit', see: 'series-parallel', aliases: ['series-parallel circuits', 'series-parallel network', 'compound circuit'],
      def: 'A circuit in which some parts are in series and others in parallel, often with groups nested inside groups. It is solved by reducing it step by step to one equivalent resistance and then working back out.' },
    { term: 'Ladder network', see: 'series-parallel', aliases: ['ladder networks', 'resistor ladder', 'ladder circuit'],
      def: 'A chain of sections, each a series “rail” resistor followed by a shunt “rung” resistor to the common line. It is reduced starting from the far end. A ladder with rails $R$ and rungs $2R$ halves the voltage at every node.' },
    { term: 'Node voltage', see: 'series-parallel', aliases: ['node voltages'],
      def: 'The voltage of a node measured from the chosen reference node (ground). The voltage across any component is the difference between the node voltages at its two ends.' },
    { term: 'Thevenin’s theorem', see: 'thevenin-norton', aliases: ['Thevenin\'s theorem', 'Thevenin theorem', 'Thévenin’s theorem', 'thevenizing', 'thevenize'],
      def: 'Any linear network, seen from two terminals, behaves exactly like one ideal voltage source $V_{TH}$ in series with one resistance $R_{TH}$. Every load connected to the terminals gets the same voltage and current from either.' },
    { term: 'Thevenin equivalent', see: 'thevenin-norton', aliases: ['Thevenin equivalent circuit', 'Thevenin voltage', 'Thevenin resistance', 'V_TH', 'R_TH'],
      def: 'The source $V_{TH}$ and series resistance $R_{TH}$ that replace a network. $V_{TH}$ is the open-circuit voltage at the terminals; $R_{TH}$ is the resistance looking in with all sources killed (voltage sources shorted, current sources opened), or $V_{oc}/I_{sc}$.' },
    { term: 'Norton’s theorem', see: 'thevenin-norton', aliases: ['Norton\'s theorem', 'Norton theorem'],
      def: 'Any linear network, seen from two terminals, behaves like one ideal current source $I_N$ in parallel with one resistance $R_N$. It is the Thevenin equivalent seen from the other end: $I_N = V_{TH}/R_{TH}$ and $R_N = R_{TH}$.' },
    { term: 'Norton equivalent', see: 'thevenin-norton', aliases: ['Norton equivalent circuit', 'Norton current', 'I_N'],
      def: 'The current source $I_N$ (equal to the short-circuit current) with the resistance $R_N$ (equal to $R_{TH}$) in parallel that replace a network at two terminals.' },
    { term: 'Open-circuit voltage', see: 'thevenin-norton', aliases: ['open circuit voltage', 'V_oc', 'no-load voltage'],
      def: 'The voltage between two terminals when nothing is connected to them, so no current is drawn. It equals the Thevenin voltage $V_{TH}$.' },
    { term: 'Short-circuit current', see: 'thevenin-norton', aliases: ['short circuit current', 'I_sc'],
      def: 'The current that flows through a zero-resistance connection placed across two terminals. It equals the Norton current, and $V_{oc}/I_{sc} = R_{TH}$. Never measure it by shorting a battery or a line-powered supply.' },
    { term: 'Source conversion', see: 'thevenin-norton', aliases: ['source transformation', 'Thevenin-Norton conversion', 'source conversions'],
      def: 'Replacing a voltage source $V$ with series resistance $R$ by a current source $V/R$ with the same $R$ in parallel, or the reverse. The two are identical at their terminals.' },
    { term: 'Superposition theorem', see: 'superposition', aliases: ['superposition', 'superposition principle', 'principle of superposition'],
      def: 'In a linear circuit with several sources, any current or voltage is the algebraic sum of the values each source produces acting alone, with the other voltage sources replaced by shorts and current sources by opens. It does not apply to power.' },
    { term: 'Linear circuit', see: 'superposition', aliases: ['linear circuits', 'linear network', 'linear networks'],
      def: 'A circuit in which every current and voltage is proportional to the sources driving it — doubling a source doubles its effect. Fixed resistors and ideal sources give linear circuits; diodes, lamps and saturated transistors do not.' },
    { term: 'Millman’s theorem', see: 'superposition', aliases: ['Millman\'s theorem', 'Millman theorem'],
      def: 'For branches connected in parallel between two nodes, each a source in series with a resistance, the common voltage is $V_M = \\sum(V_k/R_k) / \\sum(1/R_k)$: a conductance-weighted average of the branch voltages.' },
    { term: 'Wheatstone bridge', see: 'wheatstone-bridge', aliases: ['Wheatstone bridges', 'resistance bridge', 'bridge circuit'],
      def: 'Four resistors forming two voltage dividers across one source, with a detector between the two midpoints. At balance the detector reads zero and an unknown arm follows from the other three: $R_x = R_3 R_1/R_2$.' },
    { term: 'Balanced bridge', see: 'wheatstone-bridge', aliases: ['bridge balance', 'balance condition', 'null method', 'null measurement'],
      def: 'A bridge whose two midpoints are at the same voltage, so no current flows in the detector. The products of opposite arms are then equal. Measuring by adjusting for zero (a null method) makes the result independent of the supply and of the detector’s calibration.' },
    { term: 'Gauge factor', see: 'sensors-and-measurement', aliases: ['GF', 'gage factor'],
      def: 'The sensitivity of a strain gauge: the fractional change in resistance divided by the strain, $GF = (\\Delta R/R)/\\varepsilon$. Metal-foil gauges have a gauge factor of about 2.' },
    { term: 'Decade box', see: 'wheatstone-bridge', aliases: ['decade resistance box', 'resistance box', 'decade resistor'],
      def: 'An adjustable precision resistor made of switched decades (×1000, ×100, ×10, ×1 Ω…), so that the resistance can be set and read digit by digit. Used as the adjustable arm of a bridge.' },
  ];
  /* Terms another area may also define: added only if nobody has defined them yet. (Maximum power transfer
   and Ideal current source come from content/analog/basics2 and are linked from the lessons.) */
  const shared = [
    { term: 'Galvanometer', see: 'wheatstone-bridge', aliases: ['galvanometers', 'null detector'],
      def: 'A very sensitive current meter, often with the zero in the middle of the scale so it can show current in either direction. In a bridge it detects balance; a shunt across it reduces its sensitivity while the bridge is far from balance.' },
    { term: 'Strain gauge', see: 'sensors-and-measurement', aliases: ['strain gauges', 'strain gage', 'quarter bridge', 'microstrain'],
      def: 'A fine metal-foil or wire pattern bonded to a part. When the part stretches or compresses, the gauge’s resistance changes in proportion to the strain ($\\Delta R/R = GF \\cdot \\varepsilon$). The changes are tiny, so gauges are read with a bridge and an amplifier.' },
    { term: 'Thermistor', see: 'sensors-and-measurement', aliases: ['thermistors', 'NTC thermistor', 'PTC thermistor', 'NTC'],
      def: 'A resistor made to change strongly with temperature. An NTC thermistor’s resistance falls as it warms (roughly exponentially); a PTC rises. Used for temperature measurement, in bridges and dividers, and for inrush and overcurrent protection.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  // never take over a name (term or alias) that another area registered first
  const own = (t) => Object.assign({ category: 'analog' }, t, { aliases: (t.aliases || []).filter((a) => !G[a.toLowerCase()]) });
  EL.glossary(terms.map(own));
  EL.glossary(shared.filter((t) => { const g = G[t.term.toLowerCase()]; return !g || g.alias; }).map(own));
})();
