/* Electronics Online — content manifest.
 *
 * Every file listed here is loaded in order when the site starts. A "pack" file may load more
 * files itself with EL.include([...], 'its/folder/'). To add new material, create a .js file
 * (see docs/ADDING-CONTENT.md) and add its path here or to the pack of the area it belongs to.
 */
EL.manifest = [
  // course structure and reference data
  'content/books.js',
  'content/curriculum.js',
  'content/roadmap.js',
  'content/glossary.js',
  'content/sims/note-room.js',   // written by tools/note-room.js: the room each sim's note needs
  'content/sims/core.js',

  // Analog track
  'content/analog/basics/pack.js',
  'content/analog/dc/pack.js',
  'content/analog/ac/pack.js',
  'content/analog/semiconductors/pack.js',
  // Analog, stage 2
  'content/analog/basics2/pack.js',
  'content/analog/networks/pack.js',
  'content/analog/magnetism/pack.js',
  'content/analog/ac2/pack.js',
  'content/analog/devices2/pack.js',
  'content/analog/amplifiers/pack.js',
  // Analog, stage 3
  'content/analog/opamps2/pack.js',
  'content/analog/opamps3/pack.js',
  'content/analog/diffamps/pack.js',
  'content/analog/conversion/pack.js',
  // Analog, stage 8 (more from the books: practical skills, power, signals and sensors)
  'content/analog/practical/pack.js',
  'content/analog/breadboard/pack.js',       // How to use a breadboard: lesson, bench (#breadboard), lab
  'content/analog/batteries/pack.js',        // Connecting batteries: chains, ground, series and parallel, wiring packs
  'content/analog/power/pack.js',
  'content/analog/signals/pack.js',
  // Analog, stage 9 (the analog circuit builder)
  'content/analog/builder/pack.js',

  // Digital track
  'content/digital/logic/pack.js',
  'content/digital/blocks/pack.js',
  // Digital, stage 2
  'content/digital/logic2/pack.js',
  'content/digital/blocks2/pack.js',
  // Digital, stage 4
  'content/digital/arith/pack.js',
  'content/digital/optimise/pack.js',
  'content/digital/fsm/pack.js',
  'content/digital/memory/pack.js',
  'content/digital/builder/pack.js',
  // Digital, stage 5
  'content/digital/computer/pack.js',
  'content/digital/cpu/pack.js',
  'content/digital/architecture/pack.js',
  'content/digital/hdl/pack.js',
  'content/digital/hdlsim/pack.js',
  'content/digital/fpga/pack.js',
  // Digital, stage 8 (more from the books: arithmetic and codes, logic families, timing circuits, microcontrollers)
  'content/digital/numbers2/pack.js',
  'content/digital/families/pack.js',
  'content/digital/timing/pack.js',
  'content/digital/mcu/pack.js',

  // Extra Materials: reference tools (the Ohm's law wheel), and calculator skills for the
  // site's engineering calculator (stage 7)
  'content/extra/pack.js',
  'content/extra/sim-multimeter-bench.js',   // Tools: the multimeter bench (#multimeter)
  'content/extra/components/pack.js',        // Tools: the component gallery (#components)
  'content/calculator/pack.js',

  // Tests (draw questions from the lessons above)
  'content/tests/tests.js',
];
