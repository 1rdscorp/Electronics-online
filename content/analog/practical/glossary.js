/* Glossary terms for practical electronics (content/analog/practical): electrical safety, building circuits,
 * bench instruments and measurement error. Terms that already exist (Residual-current device, Electrostatic
 * discharge, Isolation transformer, Function generator, Time base, Resolution, …) are linked, not redefined. */
(function () {
  const terms = [
    // electrical safety
    { term: 'Let-go current', see: 'electrical-safety', aliases: ['let-go threshold', 'let go current', 'let-go limit'],
      def: 'The largest current through the hand at which a person can still open their grip and release a conductor. For 50/60 Hz AC it is around 5–10 mA for most adults (lower for some); above it the forearm muscles clamp onto the conductor and the shock goes on.' },
    { term: 'Ventricular fibrillation', see: 'electrical-safety', aliases: ['fibrillation', 'cardiac fibrillation'],
      def: 'A disorganised quivering of the heart’s lower chambers, so that it stops pumping blood. A shock current of a few tens of milliamperes through the chest for a second or so can start it. It is fatal within minutes unless a defibrillator restores a normal rhythm.' },
    { term: 'Protective earth', see: 'electrical-safety', aliases: ['PE', 'safety earth', 'protective earth conductor', 'protective ground', 'equipment ground', 'earthing'],
      def: 'The green-and-yellow (green or bare in North America) conductor that bonds exposed metal parts of equipment to earth. It carries no current normally; if a live wire touches the case, it carries a large fault current that blows the fuse or trips the breaker, instead of leaving the case live.' },
    { term: 'Earth ground', see: 'electrical-safety', aliases: ['earth', 'ground (earth)', 'earth connection'],
      def: 'A connection to the mass of the earth, made at the building’s supply through rods, pipes or the supply cable sheath. The mains neutral is tied to it at the source, so anything earthed is at about 0 V relative to the ground you stand on.' },
    { term: 'Chassis ground', see: 'electrical-safety', aliases: ['chassis', 'frame ground', 'chassis earth'],
      def: 'The metal case or frame of a piece of equipment used as a common connection. In mains-powered equipment it is normally bonded to the protective earth; its symbol is a line with short slanted strokes.' },
    { term: 'Signal ground', see: 'electrical-safety', aliases: ['signal common', 'circuit common', 'common', 'reference ground', '0 V rail'],
      def: 'The circuit’s own 0 V reference: the node all its voltages are measured from. It need not be connected to earth; a battery gadget’s signal ground floats, and an oscilloscope’s probe ground is tied to earth through its mains lead.' },
    { term: 'Double insulation', see: 'electrical-safety', aliases: ['double insulated', 'double-insulated', 'Class II', 'class II equipment', 'reinforced insulation'],
      def: 'Protection against shock by two independent layers of insulation (or one reinforced layer) between live parts and anything you can touch, so no earth wire is needed. Such equipment has a two-pin plug and the square-in-a-square symbol.' },
    { term: 'Bleeder resistor', see: 'electrical-safety', aliases: ['bleeder', 'bleeder resistors', 'bleed resistor', 'discharge resistor'],
      def: 'A high-value resistor permanently connected across a filter capacitor so that the stored charge drains away within a set time after the power is switched off. It wastes a little power in normal use; never rely on one without measuring first, because it can fail open.' },

    // building circuits
    { term: 'Breadboard', see: 'building-circuits', aliases: ['breadboards', 'solderless breadboard', 'protoboard', 'plugboard'],
      def: 'A reusable board of spring contacts for building circuits without solder. Rows of five holes are joined inside; long rails along the edges carry the supplies. Convenient for low-frequency, low-current experiments, but its contacts add resistance and a few picofarads between rows.' },
    { term: 'Stripboard', see: 'building-circuits', aliases: ['stripboards', 'Veroboard', 'strip board'],
      def: 'A board drilled on a 2.54 mm (0.1 in) grid with parallel copper strips underneath. Components are soldered in and the strips are cut where a connection must stop, giving a permanent prototype without designing a PCB.' },
    { term: 'Printed circuit board', see: 'building-circuits', aliases: ['PCB', 'PCBs', 'printed circuit boards', 'printed wiring board', 'circuit board'],
      def: 'An insulating board, usually glass-fibre epoxy (FR-4), carrying copper traces etched from foil on one or more layers. Plated holes (vias) join the layers, a solder mask covers the copper, and the silkscreen marks where parts go.' },
    { term: 'Surface-mount device', see: 'building-circuits', aliases: ['SMD', 'SMDs', 'surface mount', 'surface-mount', 'SMT', 'surface-mount technology'],
      def: 'A component whose terminals are soldered onto pads on the surface of a board instead of passing through holes. SMD parts are small, cheap to place by machine and have low stray inductance; the smallest are hard to solder by hand.' },
    { term: 'Through-hole', see: 'building-circuits', aliases: ['through hole', 'through-hole technology', 'THT', 'leaded component'],
      def: 'Mounting a component by pushing its wire leads through drilled holes in a board and soldering them on the far side. Bigger than surface mount but easy to handle by hand, strong mechanically and friendly to breadboards.' },
    { term: 'Solder', see: 'building-circuits', aliases: ['solders', 'solder wire', 'solder alloy'],
      def: 'A low-melting alloy that wets and bonds to hot copper to make an electrical joint. The classic tin–lead 63/37 melts at 183 °C; lead-free alloys such as tin–silver–copper (SAC305) melt at about 217–220 °C. Wire solder has flux in its core.' },
    { term: 'Soldering flux', see: 'building-circuits', aliases: ['solder flux', 'flux (soldering)', 'rosin flux', 'no-clean flux'],
      def: 'A chemical that removes the thin oxide on metal surfaces when heated and keeps air off while solder flows, so the solder can wet the copper. It is in the core of most solder wire; extra flux helps with rework and surface-mount parts.' },
    { term: 'Cold joint', see: 'building-circuits', aliases: ['cold joints', 'cold solder joint', 'dry joint', 'dry joints'],
      def: 'A bad solder joint where the solder melted but never properly wetted the pad or lead, usually because one of them was not hot enough. It looks dull, lumpy or balled up and can be an intermittent, high-resistance contact.' },
    { term: 'Desoldering braid', see: 'building-circuits', aliases: ['solder wick', 'desoldering wick', 'solder braid', 'desolder braid'],
      def: 'Fine, fluxed copper braid that soaks up molten solder by capillary action when it is pressed onto a joint with a hot iron. Used to clear holes, remove bridges and clean pads.' },
    { term: 'Gerber file', see: 'building-circuits', aliases: ['Gerber files', 'Gerbers', 'Gerber', 'RS-274X'],
      def: 'The standard file format a PCB maker works from: one file per layer (copper, solder mask, silkscreen, outline) describing its shapes, plus a drill file for the holes. Design software exports them from the finished layout.' },

    // bench instruments
    { term: 'Bench power supply', see: 'bench-instruments', aliases: ['bench supply', 'bench power supplies', 'lab power supply', 'laboratory power supply', 'bench PSU', 'regulated power supply'],
      def: 'A mains-powered, adjustable DC source for testing circuits. You set an output voltage and a current limit; it holds the voltage until the load tries to draw more than the limit, then holds the current instead. The outputs usually float from earth.' },
    { term: 'Constant-voltage mode', see: 'bench-instruments', aliases: ['CV mode', 'constant voltage mode', 'CV', 'constant-voltage'],
      def: 'The normal state of a bench supply: the output voltage equals the setting and the load decides the current, which is below the limit. It applies whenever the load resistance is above $V_{set}/I_{lim}$.' },
    { term: 'Constant-current mode', see: 'bench-instruments', aliases: ['CC mode', 'constant current mode', 'CC', 'constant-current', 'current-limit mode'],
      def: 'The state a bench supply enters when the load would draw more than the current limit: it holds the current at the limit and lets the voltage fall to $I_{lim}R_L$. A lit CC lamp on a circuit that should draw little current usually means a fault.' },
    { term: 'Direct digital synthesis', see: 'bench-instruments', aliases: ['DDS', 'direct-digital synthesis', 'NCO', 'numerically controlled oscillator'],
      def: 'Making a waveform from a fixed clock: a phase accumulator adds a tuning word $M$ every clock cycle, its top bits address a table of samples, and a DAC and filter turn them into a voltage. The output frequency is $f = Mf_{clk}/2^N$, adjustable in very fine steps.' },
    { term: 'Frequency counter', see: 'bench-instruments', aliases: ['frequency counters', 'universal counter', 'frequency meter', 'reciprocal counter'],
      def: 'An instrument that measures frequency by counting signal cycles during an accurately known time (a gated counter) or by timing whole cycles against a fast clock (a reciprocal counter). Its accuracy rests on its timebase.' },
    { term: 'Gate time', see: 'bench-instruments', aliases: ['gate period', 'gating time', 'measurement gate', 'gate interval'],
      def: 'The interval during which a counter counts. In a gated counter the reading is the count divided by the gate time, so the ±1 count uncertainty is $1/T_{gate}$ hertz: a 1 s gate resolves 1 Hz, a 10 s gate 0.1 Hz.' },
    { term: 'Counter timebase', see: 'bench-instruments', aliases: ['reference oscillator', 'timebase oscillator', 'frequency reference', 'TCXO', 'OCXO'],
      def: 'The crystal oscillator that a counter or generator measures time against, typically 10 MHz. Any fractional error in it (a few ppm for a plain crystal, less for a temperature-compensated TCXO or an oven-controlled OCXO) appears as the same fractional error in every reading.' },

    // measurement error
    { term: 'Absolute error', see: 'multimeters', aliases: ['absolute uncertainty', 'error (absolute)'],
      def: 'How far a measurement is from the true value, in the quantity’s own units: $\\Delta x = x_{meas} - x_{true}$. A reading of 5.06 V for a 5.00 V source has an absolute error of +0.06 V. An uncertainty is the same idea as a ± range.' },
    { term: 'Relative error', see: 'multimeters', aliases: ['relative uncertainty', 'fractional error', 'percent error', 'percentage error', 'per cent error'],
      def: 'The absolute error divided by the true value, $\\Delta x/x$, often given in per cent or ppm. It lets you compare errors of different sizes: 0.06 V in 5 V is 1.2 %. When values are multiplied or divided, their relative errors add.' },
    { term: 'Accuracy', see: 'multimeters', aliases: ['measurement accuracy', 'instrument accuracy'],
      def: 'How close a measurement is to the true value. An instrument’s accuracy specification, such as ±(0.5 % + 2 digits), is the largest error it promises when calibrated and used within its conditions.' },
    { term: 'Precision', see: 'multimeters', aliases: ['repeatability', 'measurement precision'],
      def: 'How closely repeated measurements of the same thing agree with each other, whatever the true value. A meter can be precise but inaccurate: steady readings that are all wrong by the same amount.' },
  ];
  const G = (EL.registry && EL.registry.glossary) || {};
  EL.glossary(terms.filter((t) => !G[t.term.toLowerCase()]).map((t) => Object.assign({ category: 'analog' }, t)));
})();
