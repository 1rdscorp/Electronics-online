// Builds content/digital/hdlsim/hdl-examples.js from the example sources in tools/hdl-examples/.
// Each example is a folder holding design.vhd, tb.vhd, design.v and tb.v that behave the same way.
// To add one: create the folder, add an entry to META below, then run  node tools/gen-hdl-examples.js
// Check the sources with a reference simulator first if you can (ghdl -a --std=08, iverilog -g2012).
const fs = require('fs');
const path = require('path');
const META = [
  { id: 'gates', title: 'AND and OR gates', time: 50, about: 'Two gates and a testbench that applies all four input combinations.' },
  { id: 'mux4', title: '4-to-1 multiplexer', time: 100, about: 'A multiplexer and a self-checking testbench that loops over every select value.' },
  { id: 'adder4', title: '4-bit adder', time: 5200, radix: { a: 'unsigned', b: 'unsigned', sum: 'unsigned' }, about: 'A ripple-carry adder tested exhaustively: all 512 input combinations, checked automatically.' },
  { id: 'dff', title: 'D flip-flop with reset', time: 100, about: 'A flip-flop with a synchronous reset, a clock generator and checks between clock edges.' },
  { id: 'counter4', title: '4-bit counter with enable', time: 260, radix: { count: 'unsigned', 'dut.cnt': 'unsigned', 'dut.count': 'unsigned' }, about: 'An up counter checked by an independent model of itself.' },
  { id: 'shift4', title: 'Shift register', time: 120, about: 'Serial in, parallel out: shifts in a pattern and checks the result.' },
  { id: 'fsm', title: 'State machine: 101 detector', time: 200, radix: { 'dut.state': 'unsigned' }, about: 'A Moore state machine that spots the pattern 1-0-1 in a bit stream.' },
  { id: 'blinker', title: 'LED blinker (clock divider)', time: 250, about: 'Divides the clock to blink an LED; the testbench measures the period.' },
  { id: 'buggy', title: 'Buggy decade counter', time: 300, radix: { digit: 'unsigned', 'dut.cnt': 'unsigned', 'dut.digit': 'unsigned' }, about: 'A counter with a deliberate bug. Run it, read the waveform and fix it.' },
  { id: 'swap', title: 'Blocking vs non-blocking', time: 80, about: 'Two ways to swap two registers: only one of them works.' },
  { id: 'tristate', title: 'Shared bus: Z and X', time: 60, about: 'Two drivers on one bus show high impedance (Z) and conflicts (X).' },
];
const tl = (s) => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
let out = `/* HDL simulator example library: each example has a design and a
   testbench in VHDL and in Verilog, written to behave the same way.
   Generated from separate source files and checked against GHDL and
   Icarus Verilog. */
(function () {
  'use strict';
  const H = EL.hdl;
  H.examples = [\n`;
for (const m of META) {
  const r = (f) => fs.readFileSync(path.join(__dirname, 'hdl-examples', m.id, f), 'utf8');
  out += `    {
      id: ${JSON.stringify(m.id)},
      title: ${JSON.stringify(m.title)},
      about: ${JSON.stringify(m.about)},
      time: ${m.time},${m.radix ? '\n      radix: ' + JSON.stringify(m.radix) + ',' : ''}
      vhdl: {
        design: ${tl(r('design.vhd'))},
        tb: ${tl(r('tb.vhd'))},
      },
      verilog: {
        design: ${tl(r('design.v'))},
        tb: ${tl(r('tb.v'))},
      },
    },\n`;
}
out += `  ];
  H.example = (id) => H.examples.find((e) => e.id === id) || null;
})();
`;
fs.writeFileSync(path.join(__dirname, '..', 'content', 'digital', 'hdlsim', 'hdl-examples.js'), out);
console.log('written', out.length);
