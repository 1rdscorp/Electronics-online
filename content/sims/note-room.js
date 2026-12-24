/* Electronics Online — the room each simulator's note needs. Written by tools/note-room.js: do not edit.
 * For each sim, the texts that made its note tallest when its controls were tried. The sim host
 * (js/engines/sim.js) measures them once, unseen, and gives the note that height from the start, so the
 * controls under it do not jump. Run node tools/note-room.js again after changing a sim's notes. */
EL.noteRoom = window.__noNoteRoom ? {} : {
  "active-filter-bench": [
    "**In the notch:** the band-pass output equals the input here, so the difference is (almost) zero — −50.5 dB. (Real parts never match perfectly, so a real notch is 40–60 dB deep, not infinitely deep.) Set $f_0$ to 60 Hz and this removes power-line hum (50 Hz where the line frequency is 50 Hz).",
    "**Butterworth:** as flat as possible in the passband, then a clean bend into the roll-off. To see the step response of each edge, set the test frequency about ten times below the cutoff."
  ],
  "address-decoder-designer": [
    "**E123h**: C B A = A13 A12 A11 = 100, so $\\overline{Y4}$ goes low and selects **I/O port**, which sees offset **03h** on A1–A0. This is an **alias**: the same cells also answer at 2000–2003, because the decoding ignores A15, A14, A10, A9, A8, A7, A6, A5, A4, A3, A2.",
    "**0000h**: $\\overline{Y0}$ selects **RAM 0 and ROM** together. On a read both would drive the data bus at once — **bus contention**. Give each chip its own output."
  ],
  "addressing-modes": [
    "**Indexed**: good for element i of an array that starts at address A. The operand is **1B**, found at EA = 24; 1 memory access after the fetch. Not in EO-8, which needs three instructions: MOV R3, R2, then ADD R3, #A, then LD R1, [R3].",
    "**Indexed**: good for element i of an array that starts at address A. The operand is **34**, found at EA = 11; 1 memory access after the fetch. Not in EO-8, which needs three instructions: MOV R3, R2, then ADD R3, #A, then LD R1, [R3].",
    "**Indirect**: good for a pointer that is itself kept in memory. The operand is **0E**, found at EA = 33; 2 memory accesses after the fetch. Not in EO-8, which needs two instructions: LD R2, a then LD R1, [R2]."
  ],
  "alu-explorer": [
    "**FN = 0111**: $F = A - B$ — subtract: A + B̄ + 1. Subtraction is addition: the B-input logic inverts every bit of B (I = 1) and, for $A - B$, the carry in adds the 1 that completes the two’s complement. C = 0 here means a **borrow**: as unsigned numbers A < B. V = 0, so read as signed numbers the result is right: C and V answer different questions."
  ],
  "amp-classes": [
    "**Class C** (120°). Biased *below* the threshold, the transistor only conducts in short pulses at the input peaks — very efficient (90 % at best), but useless for audio. A tuned LC tank in the collector rings at the signal frequency and restores a sine: radio transmitters use class C. (Class D, the switching amplifier, is a different idea altogether: see the lesson.)"
  ],
  "amp-configurations": [
    "**Common base, poor match.** Its input impedance is only 24.4 Ω (about $r'_e$), so most of $v_s$ is lost across $R_s$ = 600 Ω. The stage itself has a gain of 3.92, but overall only 0.153. Common-base stages suit **low-impedance sources** (try $R_s$ = 0 or 50 Ω).",
    "**Common base, poor match.** Its input impedance is only 24.4 Ω (about $r'_e$), so most of $v_s$ is lost across $R_s$ = 600 Ω. The stage itself has a gain of 33, but overall only 1.29. Common-base stages suit **low-impedance sources** (try $R_s$ = 0 or 50 Ω)."
  ],
  "array-multiplier": [
    "At $t = 4\\,τ$ the outputs read **113** (correct: 117). Each adder row waits for the sums from the row above and for the carries along its own row, so the left part of the product settles last."
  ],
  "async-race": [
    "Inputs ab = **10**: the excitation is Y₁Y₂ = **11** but y₁y₂ = **00** — both variables must change. **A race:** y₁ has the shorter loop and will change first."
  ],
  "barrel-shifter": [
    "**Rotate right by 3** = 1 + 2. Nothing is lost: the bits leaving one end come back in at the other (labels like b₆ show where a wrapped bit comes from). Rotating by 8 would give the input back.",
    "**Rotate left by 3** = 1 + 2. Nothing is lost: the bits leaving one end come back in at the other (labels like b₆ show where a wrapped bit comes from). Rotating by 8 would give the input back."
  ],
  "bcd-cascade": [
    "**Asynchronous clear.** The gate decodes 60 **itself**, and the 74HC160’s $\\overline{\\text{CLR}}$ acts at once, without a clock edge. So the counter really does reach 60, for the few nanoseconds the gate and the clear take: a glitch that anything decoding the outputs can see. If one flip-flop clears faster than the others, $\\overline{\\text{CLR}}$ may be released too early and the counter can end in a wrong state. Prefer a synchronous clear.",
    "**Synchronous clear.** The NAND gate decodes 11, the **last** state, and holds $\\overline{\\text{CLR}}$ low for a whole clock period; the 74HC162 clears only on the next clock edge. The display runs 00 to 11: 12 states, so the clear line pulses at $f_{CLK}/12$. Clean and glitch-free.",
    "**Synchronous clear.** The NAND gate decodes 5, the **last** state, and holds $\\overline{\\text{CLR}}$ low for a whole clock period; the 74HC162 clears only on the next clock edge. The display runs 00 to 05: 6 states, so the clear line pulses at $f_{CLK}/6$. Clean and glitch-free."
  ],
  "bench-supply": [
    "With the output shorted the supply can only hold the current: it delivers its limit, **500 mA**, at almost 0 V and the **CC** lamp lights. This is a safe way to set the limit before connecting a circuit.",
    "$R_L$ = 47 Ω would draw 638 mA at 30 V, more than the limit. The supply holds the current at **500 mA** (CC) and the voltage falls to $I_{lim}R_L$ = 23.5 V."
  ],
  "bh-hysteresis": [
    "**Soft iron**: a tall, narrow loop. It magnetizes easily, and although this closed ring keeps a good deal of flux at H = 0, a very small reverse H (the coercivity) wipes it out — ideal for electromagnets, relays and transformer cores, where the loop area is energy lost as heat on every cycle."
  ],
  "binary-adder-visual": [
    "**Column 0** (weight 1): 0 + 0 + carry 1 = 1 = `01`₂ → write **1** and carry **0** into the next column. (For A − B the hardware inverts B and starts with a carry of 1: A + B̄ + 1.)",
    "**Column 0** (weight 1): 1 + 0 + carry 1 = 2 = `10`₂ → write **0** and carry **1** into the next column. (For A − B the hardware inverts B and starts with a carry of 1: A + B̄ + 1.)",
    "Unsigned: 12 − 15 would be negative; C = 0 means a borrow — the unsigned result 13 is wrong. Signed: −4 − (−1) = −3 fits, so V = 0 and the bits `1101` read correctly as −3."
  ],
  "binary-divider": [
    "**Load.** A ← 0, Q ← the dividend 11 = `00001011`, M ← the divisor 3. A has one bit more than Q so that it can hold a negative partial remainder.",
    "**Load.** A ← 0, Q ← the dividend 13 = `00001101`, M ← the divisor 3. A has one bit more than Q so that it can hold a negative partial remainder."
  ],
  "bjt-bench": [
    "**Saturation.** $R_C$ now has almost all of $V_{CC}$ across it, so $V_{CE}$ has dropped to about 0.1 V and $I_C$ cannot rise any further — extra base current is wasted. Here $I_C < \\beta I_B$."
  ],
  "block-ram-port": [
    "Edge 1: port A wrote **41** into address 2, port B read address 0. The words appear on DOUT **after** the edge — the address had to be there before it: one clock of read latency. In **write-first** mode DOUT A shows the new word. "
  ],
  "blocking-nonblocking": [
    "Rising edge of clk: the always block wakes up. Its statements now run **one after another**, all at the same simulation time."
  ],
  "body-current": [
    "$Z$ = 496 Ω + 650 Ω + 496 Ω = 1.64 kΩ, so $I = V/Z$ = 120 V / 1.64 kΩ = **73.1 mA**: cannot let go. **120 V is the voltage of an ordinary US outlet, and it can kill.** Hand to hand between hot and neutral, the current goes out on one conductor and comes back on the other, so a GFCI sees no imbalance and **cannot** help. A small current here does not make this voltage safe: sweat, a cut in the skin or a firmer grip can raise the current many times. ",
    "$Z$ = 198 Ω + 650 Ω + 198 Ω = 1.05 kΩ, so $I = V/Z$ = 120 V / 1.05 kΩ = **115 mA**: fibrillation risk. **120 V is the voltage of an ordinary US outlet, and it can kill.** Hand to hand between hot and neutral, the current goes out on one conductor and comes back on the other, so a GFCI sees no imbalance and **cannot** help. Water fills the pores of the skin and its resistance collapses. "
  ],
  "booth-multiplier": [
    "**Cycle 4, shift.** A, Q and $Q_{-1}$ move one place right as one long register. The sign bit of A (1) is copied, $Q_0$ drops into $Q_{-1}$ and count becomes 0. **Done:** A:Q = `1110 0010` = **−30** = +6 × −5. Booth used 3 additions/subtractions.",
    "**Cycle 4, shift.** A, Q and $Q_{-1}$ move one place right as one long register. The sign bit of A (1) is copied, $Q_0$ drops into $Q_{-1}$ and count becomes 0. **Done:** A:Q = `1110 1011` = **−21** = +7 × −3. Booth used 3 additions/subtractions.",
    "**Cycle 4, shift.** A, Q and $Q_{-1}$ move one place right as one long register. The sign bit of A (1) is copied, $Q_0$ drops into $Q_{-1}$ and count becomes 0. **Done:** A:Q = `1111 0001` = **−15** = +5 × −3. Booth used 3 additions/subtractions."
  ],
  "breadboard-explorer": [
    "Click any hole to see what it is joined to. The LED is on: about 9.09 mA flows.\n\nNothing is wrong: the current runs + rail → red jumper → strip 5 → resistor → strip 10 → LED → strip 13 → black jumper → − rail."
  ],
  "breadboard-limits": [
    "The strip has about **6 pF** to its two neighbors and your fingers add more. With 3.2 MΩ driving it, everything above 8.29 kHz fades."
  ],
  "bus-cycle": [
    "The decoder pulls $\\overline{Y4}$ low: **I/O port** is selected and starts looking up offset 0001h. Every other chip ignores the bus."
  ],
  "cache-sim": [
    "**Read 0x0100.** The low 4 bits are the **offset** (0: the byte inside a 16-byte block), the next 2 the **index** (0), and the top 10 bits the **tag** (0x004).",
    "**Read 0x0200.** The low 4 bits are the **offset** (0: the byte inside a 16-byte block), the next 2 the **index** (0), and the top 10 bits the **tag** (0x008).",
    "**Read 0x0400.** The low 4 bits are the **offset** (0: the byte inside a 16-byte block), the next 2 the **index** (0), and the top 10 bits the **tag** (0x010)."
  ],
  "capacitive-touch": [
    "**No finger nearby.** The count is the baseline the program remembers (and slowly re-learns, to follow temperature and humidity). With a large $R$ the counts are bigger and the reading finer, but a high-resistance node picks up more noise."
  ],
  "capacitor-inside": [
    "**Fully charged.** $v_C = V_S$ and the current has stopped. The capacitor now stores energy $W = \\frac{1}{2}{C}{V}^2$ = **3.99 mJ** in the electric field across the stretched, lined-up molecules of the dielectric. Try **Open**, then **Discharge**."
  ],
  "carry-race": [
    "At $t = 5\\,τ$ the ripple adder outputs **65528** and the lookahead adder **131040**; the correct sum is 65536. The lookahead units are computing all carries in parallel. In the ripple adder the carry is still traveling stage by stage — until it arrives, the upper sum bits can be wrong.",
    "At $t = 2\\,τ$ the ripple adder outputs **254** and the lookahead adder **254**; the correct sum is 256. The lookahead units are computing all carries in parallel. In the ripple adder the carry is still traveling stage by stage — until it arrives, the upper sum bits can be wrong.",
    "At $t = 0\\,τ$ the ripple adder outputs **0** and the lookahead adder **0**; the correct sum is 65536. The lookahead units are computing all carries in parallel. In the ripple adder the carry is still traveling stage by stage — until it arrives, the upper sum bits can be wrong."
  ],
  "cdc-synchronizer": [
    "Example: the data changed **0.050 ns** before a clock-B edge — inside FF1’s window of 1 ns — so FF1 hung between 0 and 1 for **2.3 ns**. The circuit leaves **3 ns**, so it had decided in time. Counted so far: **10** failures in 700 µs of simulated time; the formula predicts one every **40 µs**. (With one flip-flop the 6 ns of logic eats most of the period.)",
    "Example: the data changed **0.050 ns** before a clock-B edge — inside FF1’s window of 1 ns — so FF1 hung between 0 and 1 for **2.3 ns**. The circuit leaves **3 ns**, so it had decided in time. Counted so far: **11** failures in 730 µs of simulated time; the formula predicts one every **40 µs**. (With one flip-flop the 6 ns of logic eats most of the period.)",
    "The **toggle flip-flop** turns each pulse into a lasting level change; B synchronizes that level and an XOR of two flops turns each change back into a one-cycle pulse. ⚠ Pulses only **2** A-periods apart: two toggles can cancel between B edges and both pulses vanish. Keep pulses more than one B period (plus margin) apart — or use a handshake."
  ],
  "ce-amplifier": [
    "**Emitter bypassed.** $C_E$ makes the emitter an AC ground, so the input appears across $r'_e$ alone and the gain is large: about $r_c/r'_e$ ≈ 88.6. Note the output is **inverted** — CH2 is at its lowest when CH1 is at its highest."
  ],
  "cmos-gate": [
    "A = 0, B = 1: only one series NMOS is on, so the pull-down path is broken; one parallel PMOS is on, connecting Y to $V_{DD}$: **Y = 1**. The output has settled: no path joins $V_{DD}$ to ground, so **no current flows**.",
    "A = 1, B = 0: only one series NMOS is on, so the pull-down path is broken; one parallel PMOS is on, connecting Y to $V_{DD}$: **Y = 1**. The output has settled: no path joins $V_{DD}$ to ground, so **no current flows**.",
    "A = 0: the PMOS P1 is **on** (a PMOS conducts when its gate is 0) and the NMOS N1 is **off**. Y is connected to $V_{DD}$, so **Y = 1**. The output has settled: no path joins $V_{DD}$ to ground, so **no current flows**."
  ],
  "cmrr-explorer": [
    "**Resistor tail, single-ended output.** The hum moves the emitter node, changing the voltage across $R_E$ and so the tail current: both collectors swing with it. $A_{cm} \\approx R_C/(2R_E)$ ≈ 0.29, CMRR ≈ 47 dB. On CH2 the 20 mV pp signal comes out amplified, but the hum is still visible on top of it."
  ],
  "code-explorer": [
    "A BCD adder works digit by digit. A 4-bit adder counts to 15, decimal digits only to 9, so whenever the binary sum Z of a digit exceeds 9 the circuit adds **6** (the six unused codes) to skip past 1010…1111 and passes a carry on. Here: units: 7 + 8 = 15, more than 9 → add 6 → digit **5**, carry 1; tens: 8 ≤ 9, no correction."
  ],
  "code-to-hardware": [
    "Each condition becomes a multiplexer in front of the flip-flop: **en** chooses d or the old q (feedback, so the value holds), **rst** forces 0. The reset is checked first, so it wins. Reset and enable are only looked at on the rising edge: this is a **synchronous** reset. Edges: **0**.",
    "Here a missing else is right: between clock edges q **should** hold, and that is exactly what a flip-flop does. rising_edge(clk) makes it edge-triggered — no latch. Rising edges so far: **0**.",
    "Here a missing else is right: between clock edges q **should** hold, and that is exactly what a flip-flop does. posedge clk makes it edge-triggered — no latch. Rising edges so far: **0**.",
    "With the else branch q is defined for every input: q <= d when en = '1', else '0'. That is just an **AND gate**. A combinational description must give every output a value on every path."
  ],
  "counter-gate": [
    "The reciprocal counter starts and stops on input edges and counts its 10 MHz clock in between, about $f_{clock}T_{gate}$ = 10000000 ticks. Its ±1 count is on the clock, so it gives about **7 digits** whatever the input frequency."
  ],
  "counter-sim": [
    "**Ripple counter:** only FF₀ sees the clock. Each later flip-flop is clocked by the output before it ($\\overline{Q}$, so it toggles when the previous bit falls from 1 to 0 — counting **up**). A change ripples down the chain: look at the staggered edges in the trace. Right now the count shows an in-between value while the ripple finishes. **Mod 10:** when the count reaches 10 (1010) the detector clears all flip-flops at once, so 10 appears only as a brief glitch.",
    "**Ripple counter:** only FF₀ sees the clock. Each later flip-flop is clocked by the output before it ($\\overline{Q}$, so it toggles when the previous bit falls from 1 to 0 — counting **up**). A change ripples down the chain: look at the staggered edges in the trace. Right now the count shows an in-between value while the ripple finishes. Each stage halves the frequency: Q₀ = f/2 … Q₃ = f/16.",
    "**Synchronous counter:** every flip-flop gets the same clock edge. The AND gates decide which ones toggle: a bit toggles only when all lower bits are 1 (counting up). All outputs change together, one flip-flop delay after the edge. **Mod 15:** when the count is 14 the detector asks for a synchronous reset to 0 on the next edge, so every state lasts a full clock period — no glitch."
  ],
  "cpi-timing": [
    "The single-cycle clock has to fit the slowest instruction of the whole set (**PUSH R0**, 40 ns), so every instruction takes that long. The multi-cycle clock only fits the slowest step (memory access, 10 ns), and this program needs **2.93** of them per instruction. Here the **multi-cycle** design is faster by a factor of **1.36**."
  ],
  "crc-lfsr": [
    "**Clock 4.** Bit 0 enters; the bit leaving the top stage is **1**, so the generator is XORed in (that is one subtraction step of the long division). Register = `101`.",
    "**Clock 5.** Bit 0 enters; the bit leaving the top stage is **1**, so the generator is XORed in (that is one subtraction step of the long division). Register = `001`."
  ],
  "cs-amplifier": [
    "**Square-law distortion.** The curve gets steeper as $V_{GS}$ rises, so the positive half of $v_{gs}$ produces a bigger current change than the negative half (asymmetry 30 %). Keep $v_{gs}$ small compared with $V_{GS} - V_T$ for a clean output."
  ],
  "d-flip-flop": [
    "**Timing violation!** D changed inside the setup/hold window of the last rising edge (red band). Which value got trapped now depends on tiny gate delays — a real flip-flop could even go *metastable*. That is why datasheets give setup and hold times.",
    "**Rising edge!** The master has just closed, trapping the value D had a moment before the edge (**0**), and the slave opened to pass it to Q. Until the next rising edge, Q cannot change.",
    "CLK = 0: the master is **transparent** and follows D; the slave **holds**, so Q keeps its value. Whatever D is just before the next rising edge is what will be captured."
  ],
  "dac-bench": [
    "**Glitches** appear where several bits change at once (0111 → 1000 is the worst): the switches do not all move at the same instant, so for a few nanoseconds the DAC passes through a wrong code. Deglitching sample-and-holds or careful switch timing keep them small.",
    "The DAC **holds** each value until the next update — a *zero-order hold* — so the output is a staircase. Each new level is reached after the **settling time**. With only 4 bits the steps are coarse; add bits to make them finer."
  ],
  "datapath-control-word": [
    "**SA = 01** puts R1 (45) on bus A. **SB = 10** puts R2 (30) on bus B and **SH = 01** shifts it (shift left: 0 enters bit 0, × 2) to 60. **FN = 0100**: $F = A + B$ = **105**, flags Z0 N0 C0 V0. **MR = 0** routes F to the write port, and with **WE = 1, DST = 11** the clock edge loads R3 ← 105. **MW = 1**: M[13] ← 30 (the B operand from R2 (30)) at the clock edge. "
  ],
  "dc-bench": [
    "**24.0 V** across **100 Ω** gives $I = V/R$ = **240 mA**, and the resistor turns $P = V \\cdot I$ = **5.76 W** into heat. ⚠ That is **more than its ¼ W rating** — it is running too hot. Lower the voltage or fit a resistor with a higher power rating. Moving markers show conventional current (arrows, + to −).",
    "**24.0 V** across **1 kΩ** gives $I = V/R$ = **24 mA**, and the resistor turns $P = V \\cdot I$ = **576 mW** into heat. ⚠ That is **more than its ¼ W rating** — it is running too hot. Lower the voltage or fit a resistor with a higher power rating. Moving markers show conventional current (arrows, + to −).",
    "**24.0 V** across **1 kΩ** gives $I = V/R$ = **24 mA**, and the resistor turns $P = V \\cdot I$ = **576 mW** into heat. ⚠ That is **more than its ½ W rating** — it is running too hot. Lower the voltage or fit a resistor with a higher power rating. Moving markers show conventional current (arrows, + to −)."
  ],
  "dc-motor": [
    "**Running at 1830 rpm.** The spinning loop is also a generator: its **back-emf** opposes the supply, leaving only V − E to drive current through 2 Ω. The motor speeds up until the current just supplies the torque the load needs. More load → lower speed → less back-emf → more current."
  ],
  "decoder-7seg": [
    "Input $B_3B_2B_1B_0 = 0101$ is the BCD code for **5**. To draw it the decoder switches on segments **a, c, d, f, g** and leaves the rest dark. Each segment output is its own Boolean function of the four inputs — read it down a column of the table. *The decoder is still working out the new pattern…*",
    "Input $B_3B_2B_1B_0 = 0101$ is the BCD code for **5**. To draw it the decoder switches on segments **a, c, d, f, g** and leaves the rest dark. Each segment output is its own Boolean function of the four inputs — read it down a column of the table.",
    "EN = 1 and $A_1A_0 = 10$: exactly one gate has all three inputs at 1, so only output **Y₂** is active. A decoder turns a binary number into a *one-hot* signal — one line per code. *Signals are still on their way…*"
  ],
  "decoding-spikes": [
    "**Synchronous counter.** All three flip-flops share the clock and change together, $t_{pd}$ after each edge, so the count jumps straight from one value to the next and the decoder never sees a wrong state. (Real flip-flops differ by a nanosecond or two, so fast decoders can still show tiny slivers; that is one reason designers strobe anyway.)"
  ],
  "delta-cycles": [
    "The design is settled at x = 3. Press **x + 1** to change x and follow the simulator one action at a time. (s is **not** in the sensitivity list now.)"
  ],
  "diff-pair-inside": [
    "**Bending.** Beyond about $\\pm V_T$ (25 mV) the split stops following $V_d$ in proportion: the curve flattens because the total cannot exceed $I_T$. Large inputs are distorted. **Common-mode:** $V_{cm}$ = −4 V moves the emitter node with it, so the voltage across $R_E$ — and the tail current — changes. Both collectors move together: that is common-mode gain.",
    "**Linear steering.** A few millivolts of $V_d$ moves current from one side to the other. The emitter node hardly moves, so half of $V_d$ appears across each base–emitter junction: one collector current rises by as much as the other falls, and $V_{out}$ is proportional to $V_d$."
  ],
  "difference-amp-bench": [
    "A 5.0 % error in $R_4$ lets a fraction 0.048 of the common-mode voltage through: the output is off by −240 mV and carries 190 mV p-p of hum. CMRR = 46 dB. That is more than four 1 % resistors can give (about 4 % in the worst case), but 5 % parts would do it easily — precision difference amplifiers use laser-trimmed resistor networks.",
    "A 5.0 % error in $R_4$ lets a fraction 0.048 of the common-mode voltage through: the output is off by −2.38 mV and carries 0 V p-p of hum. CMRR = 46 dB. That is more than four 1 % resistors can give (about 4 % in the worst case), but 5 % parts would do it easily — precision difference amplifiers use laser-trimmed resistor networks."
  ],
  "diode-iv-tracer": [
    "**Reverse bias — the diode blocks.** Nearly all the supply voltage appears across the diode and the meter shows only leakage — germanium leaks about a microamp here, thousands of times more than silicon.",
    "**Zener breakdown.** The reverse voltage stops rising at about **5.1 V** — any extra supply voltage now drops across R. Holding a steady voltage like this is exactly how a Zener regulator works.",
    "**Reverse bias — the diode blocks.** Nearly all the supply voltage appears across the diode and the meter shows only leakage — far too small for this meter to show."
  ],
  "display-multiplex": [
    "At 1.1 refreshes per second each digit stays on for 237 ms — you see them **take turns**: only one digit is ever lit, its pattern on the shared segment lines and its own transistor switched on."
  ],
  "dram-cell-inside": [
    "**1 cell reads wrong.** The refresh interval (64 ms) is longer than the retention time of the weakest cells, so by the time refresh reads them they have already fallen below the threshold — and refresh then writes back a 0. Press *Write the word again* to start over."
  ],
  "dual-slope-adc": [
    "**Done:** $N_2$ = 1248 counts, so the reading is **1.248 V**. Error: +14 mV. The run-up is **not** a whole number of 60 Hz cycles, so part of a hum cycle is left over and the reading moves from conversion to conversion (worst case ±33 mV). R·C is +30 % off, so both ramps are shallower — by the same factor, so it cancels.",
    "**Done:** $N_2$ = 1234 counts, so the reading is **1.234 V**. That is the input to within the 1 mV resolution. The run-up lasts a **whole number of 60 Hz line cycles**, so the hum averages to zero."
  ],
  "electron-drift": [
    "**1.5 V applied.** The electric field nudges every free electron toward the **+ end** between collisions, so each zig-zag path bends slightly that way. The slow net **drift** is the current. In a real wire the drift is tiny — about 0.07 mm per second for 1 A in a 1 mm² (about 17 AWG) copper wire, while the random motion is around a thousand kilometers per second — yet a lamp lights at once, because the push travels along the wire almost at the speed of light and starts every electron moving together. The arrow shows **conventional current**, + to − through the wire: the opposite way to the electrons. **Hot wire:** the ions vibrate harder, collisions are more frequent and the drift is smaller for the same voltage — a metal’s resistance rises as it heats up.",
    "**3 V applied.** The electric field nudges every free electron toward the **+ end** between collisions, so each zig-zag path bends slightly that way. The slow net **drift** is the current. In a real wire the drift is tiny — about 0.07 mm per second for 1 A in a 1 mm² (about 17 AWG) copper wire, while the random motion is around a thousand kilometers per second — yet a lamp lights at once, because the push travels along the wire almost at the speed of light and starts every electron moving together. The arrow shows **conventional current**, + to − through the wire: the opposite way to the electrons. **Hot wire:** the ions vibrate harder, collisions are more frequent and the drift is smaller for the same voltage — a metal’s resistance rises as it heats up."
  ],
  "faraday-induction": [
    "**Moving in.** The flux through the coil is rising, so a voltage is induced: $e = N\\,\\Delta\\Phi/\\Delta t$. Current flows around the coil, turning it into an electromagnet whose near end matches the incoming pole — it pushes back (**Lenz’s law**)."
  ],
  "fgen-load": [
    "The source inside makes 20.000 Vpp; the load gets $V_{emf}R_L/(R_L + 50\\ \\Omega)$ = **19.999 Vpp**, 2 times what the display says. A scope input is not 50 Ω: tell the generator its load is *High Z*, or put a 50 Ω terminator at the scope."
  ],
  "filter-bode": [
    "**Stopband.** Every tenfold step down in frequency now cuts the output by another factor of ten — **20 dB per decade**. At 50 Hz the gain is −30.1 dB and the phase is close to +90°.",
    "Away from the notch the LC branch has a large reactance and barely loads the output, so the signal passes almost unchanged. The notch is 15.9 kHz wide between its −3 dB points."
  ],
  "fourier-synthesis": [
    "**Square wave: odd harmonics only, amplitudes $4/(n\\pi)$.** The 1st harmonic alone is a sine 27 % taller than the square. Each odd harmonic you add squares the shoulders a little more; with this many the ripple is fine, yet a spike of about 9 % of the jump stays beside each edge — the **Gibbs phenomenon**."
  ],
  "fpga-lut": [
    "Inputs $DCBA$ = 0101 form the address **5**, so the multiplexers pass cell 5 through: $Y$ = **1**. The cells hold the truth table of $Y = AB + AC + BC$ (D is ignored). Change a cell and the LUT computes a different function — no gates are rewired, only memory changes. With the flip-flop on, $Q$ only takes the value of $Y$ at a clock edge (click the flip-flop or **Clock edge**).",
    "Inputs $DCBA$ = 0101 form the address **5**, so the multiplexers pass cell 5 through: $Y$ = **0**. The cells hold the truth table of $Y = A \\cdot B \\cdot C \\cdot D$. Change a cell and the LUT computes a different function — no gates are rewired, only memory changes. With the flip-flop on, $Q$ only takes the value of $Y$ at a clock edge (click the flip-flop or **Clock edge**)."
  ],
  "full-adder": [
    "**Subtracting:** SUB = 1 inverts every B bit and sets $C_0 = 1$, so the adder computes $A + \\overline{B} + 1 = A - B$. Each full adder must wait for the carry from the stage on its right, so carries **ripple** from FA₀ to FA₃. Change a bit of A or B (or pick a preset) and watch the new carries ripple. Unsigned: 8 − 1 gives 7. Signed (two’s complement): −8 − 1 → 7. **Overflow (V = 1):** the signed answer −9 is outside −8…+7, so the 4-bit result is wrong as a signed number. $V = C_4 \\oplus C_3$.",
    "Each full adder must wait for the carry from the stage on its right, so carries **ripple** from FA₀ to FA₃. Change a bit of A or B (or pick a preset) and watch the new carries ripple. Unsigned: 7 + 1 gives 8. Signed (two’s complement): 7 + 1 → −8. **Overflow (V = 1):** the signed answer 8 is outside −8…+7, so the 4-bit result is wrong as a signed number. $V = C_4 \\oplus C_3$."
  ],
  "gate-playground": [
    "**NOT**: A = 0, so Y = 1. The switch sits **across** the lamp: pressing it **shorts the lamp out**, so the lamp is lit only while the switch is released. The resistor R keeps the battery from being shorted.",
    "**NOT**: A = 1, so Y = 0. The switch sits **across** the lamp: pressing it **shorts the lamp out**, so the lamp is lit only while the switch is released. The resistor R keeps the battery from being shorted."
  ],
  "gray-encoder": [
    "**Binary misread!** The head is at the boundary between positions 9 and 10. Several binary bits change here, and the crooked sensors do not switch together, so for a moment the binary disc reads `1000` = **8**. The Gray disc reads 9 — at worst one step out."
  ],
  "hamming-74": [
    "Data `1010` is sent as `1011010`. Checks $c_1$, $c_2$ fail, so the syndrome is 011 = **3**: the decoder flips position 3. But 2 bits were flipped, so this “correction” is wrong — a (7,4) code can only correct one error. Switch on **SEC-DED** to catch this.",
    "Data `1011` is sent as `0110011`. Checks $c_2$, $c_4$ fail, so the syndrome is 110 = **6**: the decoder flips position 6. But 2 bits were flipped, so this “correction” is wrong — a (7,4) code can only correct one error. Switch on **SEC-DED** to catch this.",
    "Data `0101` is sent as `0100101`. Checks $c_1$ fail, so the syndrome is 001 = **1**: the decoder flips position 1. But 2 bits were flipped, so this “correction” is wrong — a (7,4) code can only correct one error. Switch on **SEC-DED** to catch this."
  ],
  "hazard-scope": [
    "Hazard condition: A = B = D = 1. When C **falls**, the term that is about to hold F changes 1.0 ns too late, so F flips to 0 for about 1.0 ns: a **static-1 hazard**. Measured so far: 2 glitches, last 0.0 ns.",
    "Hazard condition: A = B = D = 1. When C **falls**, the term that is about to hold F changes 1.0 ns too late, so F flips to 0 for about 1.0 ns: a **static-1 hazard**. Measured so far: 2 glitches, last 1.0 ns."
  ],
  "inamp-bench": [
    "**$R_G$ open: gain 1.** The in-amp is just a difference amplifier now: the output carries the bare 1.25 mV bridge signal plus 4.98 mV of hum (CMRR only 46 dB). Add gain with $R_G$ — the signal grows, the hum does not."
  ],
  "inductive-spike-bench": [
    "The diode carries the coil current around in a loop, so $V_{DS}$ stops one diode drop above the supply. Safe, but the current decays slowly (time constant $L/R$ = 500 µs), so a relay releases late."
  ],
  "instruction-cycle": [
    "**Cycle 5 · Decode**: the control unit looks at the opcode in IR and works out which steps this instruction needs. This instruction is two bytes long, so its second byte is read into MDR in the same cycle.\n\n`decode ADD; MDR ← M[PC], PC ← PC + 1`  —  ADD has an operand byte: MDR ← M[03] = 03, PC ← 04"
  ],
  "integrator-differentiator-scope": [
    "The integral of a sine is a cosine: the same shape, shifted by a quarter period. After the inversion the output **leads** the input by 90°, and it shrinks as the frequency rises."
  ],
  "internal-resistance": [
    "$I = E/(R_L + r)$ = 5.53 A. The drop inside is $I r$ = 9.39 V, so the terminals give 5.53 mV to the load (0 % efficient). This load is below $r$: more current, but less power and most of it wasted inside.",
    "With $R_L$ = 47 Ω the box delivers 96.77 mA at 4.548 V. The missing volts are lost inside: $r = (E - V)/I$. Log several loads and find the one that gives the most power."
  ],
  "interrupt-sequence": [
    "**ISR: PUSH R1** — The hardware saved only PC and the flags. The ISR will use R1, so it saves R1 first: the main program must find all its registers unchanged. Latency: **6 cycles** from IRQ to the first ISR cycle."
  ],
  "io-transfer-modes": [
    "Cycle 63. **Polling:** the CPU reads the status flag again and again (busy-waiting). **Interrupts:** the CPU enters the interrupt: saves PC and flags, fetches the vector. **DMA:** the CPU is stalled: the DMA controller holds the bus for the whole burst.",
    "Cycle 0. **Polling:** the CPU reads the status flag again and again (busy-waiting). **Interrupts:** the CPU runs the program. **DMA:** the CPU programs the DMA controller (address, count, start)."
  ],
  "jfet-inside": [
    "**Constant-current region.** The channel has **pinched off** at the drain end (where the gate–channel junction has the most reverse bias). Raising $V_{DS}$ further only widens the pinched zone, so $I_D$ stays at about $I_{DSS}(1 - V_{GS}/V_{GS(off)})^2$. In self-bias the gate sits at 0 V and the source rises to $I_D R_S$, so $V_{GS} = -I_D R_S$: the Q-point is where the bias line crosses the transfer curve."
  ],
  "kmap": [
    "Each loop is a rectangle of 1, 2, 4 or 8 neighboring 1s (edges wrap around). Inside a loop, the variables that change drop out; the ones that stay fixed form a product term. **F = AB'CD + A'B'C' + A'B'D' + BC'D + BCD' + AC'D'**. Press **Step** to see why these loops were chosen.",
    "Each loop is a rectangle of 1, 2, 4 or 8 neighboring 1s (edges wrap around). Inside a loop, the variables that change drop out; the ones that stay fixed form a product term. **F = B'C' + A'B'D + A'C'D + AB'D' + A'BCD'**. Press **Step** to see why these loops were chosen.",
    "Each loop is a rectangle of 1, 2, 4 or 8 neighboring 1s (edges wrap around). Inside a loop, the variables that change drop out; the ones that stay fixed form a product term. **F = A'D + BC + AD' + B'C'D**. Press **Step** to see why these loops were chosen."
  ],
  "kvl-loop": [
    "**KCL at node A.** Charge cannot pile up at a junction, so whatever flows in must flow out. Here $I_1 + I_3 = I_2$: 3.6 mA + 600 µA flow in, and 4.2 mA flows out."
  ],
  "lcd-cell": [
    "Only 5.00 V rms — below the threshold of about 1.5 V. The molecules lie flat and twist through 90°; the light’s polarization follows the twist and passes the crossed front polarizer. The segment looks **clear** (the same as the background)."
  ],
  "led-colour-explorer": [
    "**Indium gallium nitride (InGaN): green, blue, violet.** These need about 3 V or more — so a 3 V coin cell barely lights them, and a 2-cell supply cannot. **The supply is too low** for this LED: it stays dark. A **white LED** is usually a blue InGaN chip coated with a yellow phosphor, so it needs a blue LED’s 3 V or so.",
    "**Indium gallium nitride (InGaN): green, blue, violet.** These need about 3 V or more — so a 3 V coin cell barely lights them, and a 2-cell supply cannot. A **white LED** is usually a blue InGaN chip coated with a yellow phosphor, so it needs a blue LED’s 3 V or so."
  ],
  "led-inside": [
    "**Amber LED (AlGaInP).** Each recombination releases about 2.10 eV — the band gap — as one photon of about 590 nm. A wider gap gives bluer light and needs a higher forward voltage (here about 2.1 V at 20 mA). More current means more recombinations per second, so more light."
  ],
  "lfsr": [
    "Period **15 = 2⁴ − 1**: these taps give a **maximal-length** sequence — every non-zero state appears once per cycle. The output bit stream has almost exactly as many 1s as 0s and is used for test patterns, scramblers and noise generators."
  ],
  "log-amp-explorer": [
    "**Log amp.** 100 mV drives 10 µA through $R$ into the junction, which needs only 588 mV to carry it. Each tenfold rise in input adds just 54.2 mV to the output: four decades of input fit into about a quarter of a volt. At 0 °C the same input gives −588 mV instead of −532 mV — a drift of −55.5 mV that a practical log amp must cancel."
  ],
  "logic-fanout-calc": [
    "Both noise margins are positive (0.70 V HIGH, 0.30 V LOW). Each 74HCT input takes at most 1 µA of leakage current in either state. The **HIGH** state sets the fan-out: **400**. CMOS inputs take almost no DC current, so the real limit is their capacitance (3.5 pF each), which slows the edges as you add inputs."
  ],
  "logic-fault-bench": [
    "Inputs S = 0, B = 0, A = 0: F should be **0** and the LED shows **0** — correct for this row.",
    "Inputs S = 0, B = 0, A = 1: F should be **1** and the LED shows **1** — correct for this row."
  ],
  "loudspeaker-inside": [
    "**Treble.** The cone barely moves; the wavelength is only a few centimeters. The voice coil’s inductance starts to cut the current, and a real cone also beams its sound forward: that is why speakers hand the treble to a small **tweeter**. At the listener: **71 dB SPL**, loud music, a busy street."
  ],
  "lut-mapping": [
    "The mapped netlist. Each LUT is a small memory that stores the truth table of its region — $2^m$ bits for the $m$ inputs it uses. As hex INIT values (entry for all inputs 1 on the left): L1 `80`, L2 `8000`, L3 `8000`, L4 `8000`. The number of **logic levels** — LUTs in series on the longest path — matters more for speed than the number of LUTs, because every level adds a LUT delay and a routing delay."
  ],
  "magnitude-comparator": [
    "All eight bit pairs are equal. The low comparator finds no difference and passes on its own cascade inputs, which are tied to “equal”; the high comparator finds no difference either and copies that verdict: **A = B**. Tie the lowest stage any other way and equal numbers would be reported as different.",
    "The high nibbles are equal, so the high comparator copies its cascade inputs — the verdict of the **low** comparator. That is how comparators chain into wider words: the more significant stage always has priority."
  ],
  "max-power-transfer": [
    "$R_L$ is **larger** than $R_{TH}$: the load takes most of the voltage and the efficiency is high (99.45 %), but the current is small, so the load power is below the maximum.",
    "$R_L$ is **larger** than $R_{TH}$: the load takes most of the voltage and the efficiency is high (99.90 %), but the current is small, so the load power is below the maximum."
  ],
  "mcu-timer-pwm": [
    "The counter rolled over, **TOV** is set and the interrupt is enabled: the CPU finishes its current instruction, **saves its place** (the return address goes on the stack) and jumps to the handler."
  ],
  "memory-array": [
    "$\\overline{CS} = 1$: the chip is **not selected**. The decoder is disabled, so no word line rises, and the output buffers stay off — the data pins float in the high-impedance state **Z**, leaving the bus free for another chip."
  ],
  "memory-timing": [
    "The data is valid from max($t_{AA}$, 10 ns + $t_{OE}$) = max(10, 30) = **30 ns** — here the **output-enable path** is the slow one. Sampling at 40 ns leaves 5 ns of margin after the 5 ns setup time: the processor reads 5Eh every time.",
    "The data is valid from max($t_{AA}$, 10 ns + $t_{OE}$) = max(55, 30) = **55 ns**. The output drivers are switching on but their levels are not yet valid. Clock 50 MHz ⇒ $T$ = 20 ns; it needs at least **2** wait states."
  ],
  "mems-accelerometer": [
    "**Tilt sensing with gravity.** The reading along x is $\\sin\\theta$ in g, so $\\theta = \\arcsin(a_x)$. Near ±90° the sine flattens and a small error in $a_x$ gives a big error in angle — combine two axes with atan2 to fix that. The **push** adds straight onto the gravity reading: the sensor cannot tell a tilted chip from an accelerating one. Phones and drones add a gyroscope to sort out which is which."
  ],
  "metastability": [
    "An asynchronous input changes whenever it likes, so now and then it changes inside FF₁’s setup/hold window and FF₁ goes **metastable** (orange). Logic that uses Q₁ in the same cycle sometimes sees an undecided value (red ✕ on Q₁). A second flip-flop gives Q₁ almost a **whole extra clock period** to settle, and because the chance of still being undecided falls *exponentially* with that time, the MTBF jumps from 3.3 × 10¹⁰ years to 6.4 × 10²¹ years. The price: the signal arrives one clock later. (In the traces the metastable time is hugely exaggerated so that you can see it.)",
    "An asynchronous input changes whenever it likes, so now and then it changes inside FF₁’s setup/hold window and FF₁ goes **metastable** (orange). Logic that uses Q₁ in the same cycle sometimes sees an undecided value (red ✕ on Q₁). A second flip-flop gives Q₁ almost a **whole extra clock period** to settle, and because the chance of still being undecided falls *exponentially* with that time, the MTBF jumps from 2.2 s to 1.4 × 10⁴ years. The price: the signal arrives one clock later. (In the traces the metastable time is hugely exaggerated so that you can see it.)"
  ],
  "meter-loading": [
    "**Heavy loading.** $R_M$ (10 kΩ) is only 0.2× the divider’s own resistance $R_{TH}$ (50 kΩ), so the meter drags the voltage down by 83 %. Try a higher range, a 20 kΩ/V meter or a DMM."
  ],
  "microprogram-sequencer": [
    "**CAR = 00** (WAIT) selects the word **1 0 0 01 00**. It drives READY = 1. COND = 01 selects not Start = 1, so the next address is ADDR = 00. Press **Start**. "
  ],
  "moore-mealy-detector": [
    "x = 1 between edges. The **Mealy** output responds at once: z = 0. The Moore output keeps z = 0 until the state changes."
  ],
  "mosfet-inside": [
    "**Ohmic region.** $V_{GS}$ > $V_{T}$ has pulled a thin sheet of electrons up to the surface — an **inversion layer** that joins source to drain. With a small $V_{DS}$ the channel behaves like a resistor whose value $V_{GS}$ controls: more gate voltage, thicker channel, lower resistance."
  ],
  "mux-demux": [
    "You changed $D_3$, but it is not selected — AND gate 3 is blocked, so $Y$ cannot change. $S_1S_0 = 10$: only **AND gate 2** has both select inputs at 1, so it is *enabled*. Its data bit $D_2 = 1$ passes through the OR gate to $Y$. The other three AND gates output 0 whatever their data is. *The change is still traveling through the gates…*",
    "$S_1S_0 = 10$: only **AND gate 2** has both select inputs at 1, so it is *enabled*. Its data bit $D_2 = 1$ passes through the OR gate to $Y$. The other three AND gates output 0 whatever their data is."
  ],
  "nand-builder": [
    "Build **XNOR** from **NAND** gates only. Tip: a NAND with both inputs tied together is an inverter: $\\overline{A \\cdot A} = \\overline{A}$."
  ],
  "network-reducer": [
    "Each merge replaces two resistors by one that draws the **same current** from the rest of the circuit. Watch the source current: it never changes during the reduction."
  ],
  "noise-margin": [
    "**Danger:** a 5 V TTL HIGH reaches about 3.4 V, above the 2.3 V absolute maximum of a 1.8 V CMOS input. Current flows through the input protection diode into the receiver supply and can damage the part. The thresholds may look fine — you still need a **level shifter** (or a series resistor and divider, or an input that is rated for the higher voltage)."
  ],
  "number-converter": [
    "Add the place values of the 1 bits: −128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = **−1**. The most significant bit carries the weight **−128**, so this pattern is negative (read as unsigned it would be 255).",
    "Add the place values of the 1 bits: 128 + 64 + 32 + 16 + 4 + 2 + 1 = **247**. Each hex digit stands for one nibble: `1111 0111` → `F7`."
  ],
  "offset-error-explorer": [
    "**Bias current dominates.** 3.75 µA through 100 kΩ gives more error than the offset voltage. Large feedback resistors make bias-current errors grow — try the compensation resistor, smaller resistors, or a JFET-input op-amp.",
    "**Compensated.** $R_{comp} = R_i \\parallel R_f$ makes the two inputs see the same resistance, so the two bias-current errors cancel. What remains is set by the **offset current** $I_{OS}$: about $I_{OS}R_f$."
  ],
  "ohm-explorer": [
    "**6 V** across **1 kΩ**: $I = V/R$ = **6 mA**. Every point on the line obeys the same rule, so doubling V doubles I. The slope of the line is $\\Delta I/\\Delta V = 1/R$ = 1 mA per volt. At the same voltage the **smaller** resistance carries more current — its line is **steeper** ($R_1$ here). $R_2$ = 2.2 kΩ carries **2.73 mA**."
  ],
  "op-amp-amplifier": [
    "**Inverting amplifier.** Feedback holds the − input at a **virtual ground** (0 V), so the input current is $v_{in}/R_i$ and all of it continues through $R_f$ — none enters the op-amp. The output must therefore be $-R_f/R_i$ times the input: $A_v$ = −100 — bigger *and* upside down (180° out of phase). **Clipping!** The gain asks for ±100 V, but on ±15 V supplies the output only reaches about ±13.5 V, so the peaks are flattened. Lower the input or the gain, or raise the supply. While the output is stuck at a rail, feedback can no longer hold $v_-$ at 0 V: watch the $v_-$ reading leave zero on the flat tops.",
    "**Inverting amplifier.** Feedback holds the − input at a **virtual ground** (0 V), so the input current is $v_{in}/R_i$ and all of it continues through $R_f$ — none enters the op-amp. The output must therefore be $-R_f/R_i$ times the input: $A_v$ = −100 — bigger *and* upside down (180° out of phase). **Clipping!** The gain asks for ±50 V, but on ±15 V supplies the output only reaches about ±13.5 V, so the peaks are flattened. Lower the input or the gain, or raise the supply. While the output is stuck at a rail, feedback can no longer hold $v_-$ at 0 V: watch the $v_-$ reading leave zero on the flat tops.",
    "**Non-inverting amplifier.** Feedback makes $v_-$ follow $v_+ = v_{in}$. $R_f$ and $R_i$ divide the output down to $v_-$, so the output must be $1 + R_f/R_i$ = 101 times the input, in phase. The input current is practically zero — a very high input impedance. **Clipping!** The gain asks for ±101 V, but on ±15 V supplies the output only reaches about ±13.5 V, so the peaks are flattened. Lower the input or the gain, or raise the supply. While the output is stuck at a rail, $v_-$ can no longer keep up with $v_+$: the two inputs are no longer equal."
  ],
  "op-amp-inside": [
    "**Open loop.** $V_+$ swings only ±1 mV, yet the op-amp multiplies the difference by about 200,000. Any $V_d$ beyond about ±68 µV asks for more than the supply can give, so the output spends almost all its time pinned at a rail. Used this way the op-amp is a **comparator**: output high when $V_+ > V_-$, low when $V_+ < V_-$."
  ],
  "open-drain-bus": [
    "Every output is off, but $R_P$ cannot hold the line HIGH: the off outputs leak 300 µA and the inputs draw 400 µA, and that current through 10 kΩ would drop **7.0 V** — too much to leave the 2.0 V the inputs need for a HIGH ($V_{IH}$). **No pull-up value works here:** the 20 inputs alone push 8 mA into a lone output, all of its 8 mA rating. Use fewer inputs on the line.",
    "Every output is off, but $R_P$ cannot hold the line HIGH: the off outputs leak 300 µA and the inputs draw 80 µA, and that current through 100 kΩ would drop **38.0 V** — too much to leave the 2.0 V the inputs need for a HIGH ($V_{IH}$). **$R_P$ is too large for the HIGH level:** the leakage and input currents drop too much voltage across it.",
    "One output is on, but the line only comes down to **1.98 V** — above the inputs’ $V_{IL}$ of 0.8 V, so it is not a valid LOW. **$R_P$ is too small:** a lone output would have to sink 31.8 mA, more than its 8 mA rating, so $V_{OL}$ is no longer guaranteed."
  ],
  "optocoupler-inside": [
    "**A small load resistor keeps the edges fast**, but the output only swings fully if $\\text{CTR} \\times I_F$ is at least $(V_{CC} - 0.2\\,\\text{V})/R_L$. Speed and gain pull against each other: phototransistor couplers manage tens of kilohertz; fast data needs a photodiode coupler with a logic output."
  ],
  "oscillator-startup": [
    "The **automatic gain control** measures the amplitude and slowly turns the gain down (a lamp or a JFET does this in real circuits) until the loop gain is exactly 1 at a 5 V peak — the cleanest sine of the three."
  ],
  "phase-control": [
    "**Full-wave phase control.** The triac blocks until the gate pulse at α, then conducts to the end of the half-cycle — in both directions. The lamp sees the shaded part of the wave; its power is the RMS of that, not the average. The pot and capacitor make $V_C$ lag the line voltage; the diac snaps on when $V_C$ reaches about ±32 V and dumps a pulse into the gate."
  ],
  "phasor-explorer": [
    "In parallel it is the **admittances** $Y = 1/Z$ that add: $Y = G + j(B_C - B_L)$. Then $Z = 1/Y$ = 95.5 Ω ∠ −17.2°. In parallel the *smaller* reactance wins: here the circuit is capacitive.",
    "In series the impedances add: $Z = R + j(X_L - X_C)$. The j part is **negative — the circuit is capacitive**, so the current leads the voltage by 43.9°."
  ],
  "pipeline-diagram": [
    "**Cycle 7.** **BEQ** (#4) takes R4 straight from the **EX/MEM** register (**SUB** (#3)’s result) — **forwarding**, no waiting for write-back. BEQ is resolved at the end of EX: **taken** — the guess was wrong. The instructions fetched behind it are on the wrong path and will be **flushed** (turned into bubbles) at the clock edge.",
    "**Cycle 3.** **ADD** (#2) needs R1, but **LOAD** (#1) is still in EX: a loaded value only exists at the **end of MEM**. This is the **load-use** case — even forwarding cannot go back in time, so ADD waits one cycle in ID and a **bubble** goes into EX."
  ],
  "pla-array": [
    "Inputs $A B C$ = 011: product P7 is 1, so $F_1$ = **0** and $F_2$ = **1**. In a PAL each output owns its own four products: a product both outputs need must be programmed twice, and an output can never use more than four products."
  ],
  "pll-lock": [
    "$f_{PFD} = f_{in}/N$ = 100 MHz, $f_{VCO} = f_{in} \\cdot M/N$ = 4000 MHz, $f_{out} = f_{VCO}/O$ = **500 MHz**. ⚠ **Not a legal setting:** VCO frequency 4000 MHz is outside 600–1200 MHz. The control voltage runs toward the end of its range and the feedback edges keep slipping past the reference — the loop does not lock."
  ],
  "power-on-reset": [
    "**Brown-out not caught.** The supply sagged to 3.5 V, below the 4.0 V the processor needs, but the capacitor was still charged and the RC circuit kept RESET high. The processor ran out of specification for 16 ms. Only a voltage supervisor (or the processor’s own brown-out detector) catches this.",
    "The **supervisor** holds RESET low whenever $V_{DD}$ is below 4.4 V and for 20 ms after it comes back, whatever the shape of the supply. Even a slow ramp is no problem: the timeout starts only when the supply is good."
  ],
  "prefix-ladder": [
    "**0.0047 A**, written in the plain unit with no prefix. Moving to a **smaller** prefix makes the number **bigger** (× 1000 per rung, point moves right). Engineering notation picks the rung that leaves a number from 1 to 999 — here **mA**.",
    "**0.0047 A**, written in the plain unit with no prefix. Moving to a **bigger** prefix makes the number **smaller** (÷ 1000 per rung, point moves left). Engineering notation picks the rung that leaves a number from 1 to 999 — here **mA**."
  ],
  "priority-interrupt": [
    "4 requests active, INT = 1. Only one device can be served at a time: the next to be served is **Disk**. Press **Acknowledge**."
  ],
  "propagation-delay": [
    "With the **consensus term** $P3 = A \\cdot B$ the OR gate always has one input at 1 while A = B = 1, whichever path is late. The glitch is gone — at the price of an extra gate that adds nothing to the logic function ($\\overline{S}A + SB + AB = \\overline{S}A + SB$).",
    "The edge is on its way. Each gate starts to switch when its input crosses **50 %**, then charges or discharges its load through a transistor — an RC curve, so every stage adds a delay. Orange rings mark gates whose output is still moving."
  ],
  "push-pull": [
    "**Over-biased.** The idle current is 133 mA, flowing through both transistors even with no signal: 3.19 W is wasted as heat. In a real amplifier this can start **thermal runaway** — hot transistors need less $V_{BE}$, so the current rises further."
  ],
  "pwm-motor": [
    "**No freewheel diode**: at every turn-off the motor’s inductance drives the drain up until the MOSFET breaks down (about 60 V). The MOSFET absorbs that energy thousands of times a second, and the radiated spikes upset nearby circuits."
  ],
  "qm-tool": [
    "**Combine column 1 into column 2.** Every term in a group is compared with every term in the next group. Two terms with their dashes in the same places that differ in **one** bit merge into one term with a dash there; both get a ✓. This gives 6 new terms. None of them can combine any further."
  ],
  "rc-scope": [
    "**Long time constant: T/2 = 0.005τ.** The input flips long before the capacitor gets far, so $v_C$ becomes a small triangle-like ripple around the average of 5 V (an *integrator*), while $v_R$ looks almost like the square input. After a change it takes about five time constants (several sweeps) for $v_C$ to settle around that average; a higher speed setting gets there sooner.",
    "**Long time constant: T/2 = 0.1τ.** The input flips long before the capacitor gets far, so $v_C$ becomes a small triangle-like ripple around the average of 5 V (an *integrator*), while $v_R$ looks almost like the square input. After a change it takes about five time constants (several sweeps) for $v_C$ to settle around that average; a higher speed setting gets there sooner."
  ],
  "rcd-trip": [
    "**The GFCI cannot help here.** 73.1 mA flows through the person from hot to neutral, and it goes out and back through the core like any load, so the residual current is zero. At 120 V that current can kill. Only insulation, isolation and keeping hands off energized parts protect against this."
  ],
  "reactance-explorer": [
    "A capacitor’s reactance $X_C = 1/(2\\pi {f}{C})$ = **1.59 kΩ** at 100 Hz. At low frequency the capacitor has plenty of time to charge, so it pushes back hard and only a small current flows. Double $f$ and $X_C$ halves; the current doubles. The current peaks a quarter-cycle **before** the voltage.",
    "A capacitor’s reactance $X_C = 1/(2\\pi {f}{C})$ = **159 Ω** at 1 kHz. At higher frequency the charge is reversed more often, so more charge moves each second — a bigger current. Double $f$ and $X_C$ halves; the current doubles. The current peaks a quarter-cycle **before** the voltage."
  ],
  "real-opamp-bench": [
    "**Slew-rate limiting.** A sine of 1 V peak at 10 MHz needs a slope of $2\\pi f V_p$ = 62.8 V/µs, but the output can change by at most 0.5 V/µs. It becomes a triangle. Full-power bandwidth here: $SR/(2\\pi V_p)$ ≈ 79.6 kHz.",
    "**Working as designed.** Well below $f_c$ ≈ 90.9 kHz and below the slew limit, the output is a clean copy of the input, inverted and 10 times larger — exactly what the ideal formulas predict.",
    "**Output current limit.** The op-amp can only deliver about 25 mA, so into 100 Ω its output cannot exceed 2.5 V. The tops are flattened even though the supply could go further."
  ],
  "rectifier-scope": [
    "**Center-tapped full-wave, between peaks.** The input has dropped below the capacitor voltage, so every diode is reverse-biased. The **capacitor alone** feeds the load and slowly discharges — that sag is the ripple.",
    "**Bridge full-wave, between peaks.** The input has dropped below the capacitor voltage, so every diode is reverse-biased. The **capacitor alone** feeds the load and slowly discharges — that sag is the ripple.",
    "**Bridge, negative half-cycle.** D2 and D3 conduct (two diodes in series, so about 1.4 V is lost); the other pair is reverse-biased. The current through $R_L$ always flows from + to −."
  ],
  "regulator-heatsink-bench": [
    "The regulator has switched itself off to protect the die. It will switch back on at about 140 °C, and keep cycling until you cool it better or ask less of it."
  ],
  "relaxation-oscillator": [
    "The Schmitt output is a constant ±13 V, so the integrator ramps at a **constant rate** $V_{sat}/RC$ — a straight line — until the triangle reaches a threshold, then the comparator flips and the ramp reverses. Amplitude ±$V_{sat}R_2/R_1$ = ±6.11 V; period 1.88 ms.",
    "The Schmitt output is a constant ±13 V, so the integrator ramps at a **constant rate** $V_{sat}/RC$ — a straight line — until the triangle reaches a threshold, then the comparator flips and the ramp reverses. Amplitude ±$V_{sat}R_2/R_1$ = ±6.11 V; period 888 µs."
  ],
  "relay-inside": [
    "**S1 has opened.** The coil current cannot stop instantly; the **flyback diode** gives it a path around the coil, so it dies away over a few milliseconds and S1 sees only about $V_s$ + 0.7 V. The armature lets go a little later than it would without the diode."
  ],
  "ring-johnson": [
    "Johnson counter: the inverted feedback fills the register with 1s, then with 0s. 5 flip-flops give **10 states**, and every state is recognized by one 2-input AND of neighboring outputs. Each Q is a square wave of 10 clocks — the clock divided by 10."
  ],
  "rl-circuit": [
    "Neither part dominates: $V_R$ and $V_L$ are at right angles and add like the sides of a triangle, so $V_R + V_L$ is **more** than the source voltage while $\\sqrt{V_R^2 + V_L^2}$ equals it. $X_L = R$ — and θ = 45° — at $f = R/(2\\pi L)$ = 1.59 kHz. With winding resistance the coil’s own phase is 70.7° instead of 90°, and $Q = X_L/r$ = 2.86.",
    "Neither part dominates: $V_R$ and $V_L$ are at right angles and add like the sides of a triangle, so $V_R + V_L$ is **more** than the source voltage while $\\sqrt{V_R^2 + V_L^2}$ equals it. $X_L = R$ — and θ = 45° — at $f = R/(2\\pi L)$ = 3.18 kHz."
  ],
  "rlc-resonance": [
    "**Below resonance** the capacitor’s reactance is the larger (15.9 kΩ vs 6.28 Ω), so the circuit is **capacitive**: the current leads the source voltage. Raise the frequency to approach the peak.",
    "**Below resonance** the capacitor’s reactance is the larger (531 Ω vs 188 Ω), so the circuit is **capacitive**: the current leads the source voltage. Raise the frequency to approach the peak."
  ],
  "rtl-stepper": [
    "**Cycle 1:** `R1 ← R2` and `R2 ← R1` at the next edge. R1 ← R2, R2 ← R1 in the same cycle. Both flip-flop banks sample their inputs at the same edge, before either has changed, so the values cross over cleanly. It needs two separate paths (R1 → R2 and R2 → R1) — a single bus could not do it."
  ],
  "sampling-scope": [
    "**Aliasing.** 900 Hz is above $f_s/2$, so the dots also fit a slower sine at $|f_{in} - 1f_s|$ = **100 Hz**. After sampling nothing can tell the two apart: the converter reports a 100 Hz signal that was never there. The anti-aliasing filter has cut the input to 4 % of its size, so the false signal is that much smaller.",
    "**Aliasing.** 200 Hz is above $f_s/2$, so the dots also fit a slower sine at $|f_{in} - 1f_s|$ = **0 Hz**. After sampling nothing can tell the two apart: the converter reports a 0 Hz signal that was never there. The cure is an **anti-aliasing filter** before the sampler — try it."
  ],
  "sar-adc": [
    "Clock 2: $V_{DAC}$ = 7.500 V > $V_{in}$, so bit $b_2$ is **cleared to 0**. The answer is now known to lie between 5.000 V and 7.500 V. Next the SAR tries $b_1$, a step half as big."
  ],
  "schmitt-clock": [
    "**Output low:** C discharges through R toward 0 V; when $V_C$ falls to $V_{T-}$ = 0.64 V the output snaps high. The hysteresis of 0.4 V is what keeps it oscillating: an ordinary inverter would settle with its input in the middle. $f$ = 1.2 kHz, duty cycle 41.8 %."
  ],
  "schmitt-trigger-scope": [
    "**Clean edges.** Once the output switches, positive feedback moves the threshold to the other trip point, 4.74 V away. The noise (800 mV p-p) is smaller than that gap, so it cannot drag the input back across: exactly two edges per cycle."
  ],
  "scope-trainer": [
    "**Not triggered — the trace rolls.** The level (−12 V) is outside the CH1 trace (−1.04 V to 6.04 V). AUTO mode sweeps anyway, but each sweep starts at a different point on the wave, so the picture slides and blurs. Turn LEVEL until the marker **T** sits inside the trace.",
    "**Not triggered — the trace rolls.** The level (0 V) is outside the CH1 trace (15.2 V to 15.6 V). AUTO mode sweeps anyway, but each sweep starts at a different point on the wave, so the picture slides and blurs. Turn LEVEL until the marker **T** sits inside the trace.",
    "**Probe setting mismatch on CH1.** The probe itself is switched to ×1 but the channel thinks it is ×10, so every voltage the scope reports is ten times too large. Make the two settings agree."
  ],
  "scr-latch": [
    "**Reset pressed.** The anode circuit is open, so the anode current is zero — below the holding current — and the SCR turns off. Closing the switch again does **not** turn it back on: it needs a new gate pulse."
  ],
  "serial-bus-explorer": [
    "SPI mode 0: the clock idles low and data is sampled on the first edge of each clock pulse. While **41h** shifts out on MOSI, the peripheral’s **A5h** shifts in on MISO — every SPI transfer is an exchange. No addresses: the chip-select wire $\\overline{CS}$ picks the peripheral."
  ],
  "serial-link": [
    "Edge 2: the receiver captured bit 0 from the wire while the transmitter put bit 1 out. Because both registers use the same edge, the receiver always samples a bit that has been steady for a whole clock period."
  ],
  "series-parallel-explorer": [
    "**Parallel:** every branch has the full 24 V across it. Each branch current is $V/R$, so the smallest resistor ($R_1$) takes the most current. At node A the branch currents add up to **42.2 mA** (KCL), and $R_T$ = 569 Ω is less than the smallest branch. **Watch the power:** $R_1$ would have to dissipate 576 mW (and $R_2$ also more than ¼ W) — too much for an ordinary ¼ W resistor, which would overheat.",
    "**Parallel:** every branch has the full 12 V across it. Each branch current is $V/R$, so the smallest resistor ($R_1$) takes the most current. At node A the branch currents add up to **21.1 mA** (KCL), and $R_T$ = 569 Ω is less than the smallest branch.",
    "**Parallel:** every branch has the full 9 V across it. Each branch current is $V/R$, so equal branches take equal currents. At node A the branch currents add up to **27 mA** (KCL), and $R_T$ = 333 Ω is less than the smallest branch."
  ],
  "series-regulator": [
    "Regulating: the error amplifier holds $V_{out} = V_Z(1 + R_2/R_3)$ = 12.01 V. The 0.047 V of input ripple shrinks to 537 µV at the output, with 17.9 V of headroom in the troughs. Q1 drops the difference and turns it into 9.37 mW of heat.",
    "Regulating: the error amplifier holds $V_{out} = V_Z(1 + R_2/R_3)$ = 16.55 V. The 0.65 V of input ripple shrinks to 10.3 mV at the output, with 2.43 V of headroom in the troughs. Q1 drops the difference and turns it into 888 mW of heat."
  ],
  "shaft-encoder": [
    "A = 1, B = 1. Turning **clockwise**: every edge of A comes a quarter-slot **before** the matching edge of B. The ×4 decoder counts every edge of both: 24 slots → **96 counts per turn**, 3.75° each. Count 11 = 41.25°. Lose power and the count is gone — the shaft has to find home again."
  ],
  "shift-add-multiplier": [
    "**Cycle 4 of 4.** $Q_0 = 1$, so the multiplexer passes the adder output: at the next edge **P ← P + M = 91 + 104 = 195**; M shifts left (×2) and Q shifts right, bringing the next multiplier bit into $Q_0$.",
    "**Cycle 2 of 4.** $Q_0 = 1$, so the multiplexer passes the adder output: at the next edge **P ← P + M = 13 + 26 = 39**; M shifts left (×2) and Q shifts right, bringing the next multiplier bit into $Q_0$.",
    "**Cycle 1 of 4.** $Q_0 = 1$, so the multiplexer passes the adder output: at the next edge **P ← P + M = 0 + 13 = 13**; M shifts left (×2) and Q shifts right, bringing the next multiplier bit into $Q_0$."
  ],
  "shift-register": [
    "**SIPO** (serial in, parallel out): shift a word in one bit per clock, then read all four Q outputs at once. After 4 clocks the first bit you sent sits in the last stage. This is how a receiver turns a serial stream into a parallel word. Next edge: **Shift right** (serial input 1, serial out 0)."
  ],
  "silicon-lattice": [
    "**Pure (intrinsic) silicon.** Heat makes the lattice vibrate, and now and then a bond breaks. Each break frees an electron **and** leaves a [[hole]] behind, so electrons and holes always come in equal numbers. Free electrons also fall back into holes (recombination). Raise the temperature to see far more pairs. **With a voltage applied**, free electrons drift toward the **+** plate while holes hop toward the **−** plate — each hop is really a bond electron jumping the opposite way. Both motions add up to current in the same direction.",
    "**N-type silicon.** Each phosphorus [[donor]] gives up its spare fifth electron and becomes a **fixed + ion**. Free electrons are now the **majority carriers**; the few holes made by heat are **minority carriers** and soon meet an electron and recombine. **With a voltage applied**, free electrons drift toward the **+** plate while holes hop toward the **−** plate — each hop is really a bond electron jumping the opposite way. Both motions add up to current in the same direction."
  ],
  "sine-generator": [
    "One full turn (360°, or $2\\pi$ radians) is one cycle. Turning at $f$ turns per second means $\\omega = 2\\pi f$ radians per second. Wave **B** is **180° out of phase** with A (in antiphase): each is at its positive peak when the other is at its negative peak, half a period (8.33 ms) apart. Neither one leads.",
    "**θ ≈ 90°.** The conductors move straight across the field — the fastest possible cutting — so the voltage is at its **positive peak, $+V_p$**. Wave **B** leads A by **90°**: it reaches each peak 4.17 ms earlier (that is 90/360 of a period)."
  ],
  "small-signal-inside": [
    "**Clipping at saturation.** On the input’s positive peaks the operating point runs up the AC load line into the steep part of the curves near $V_{CE} \\approx 0$: the transistor is saturated, $i_C$ cannot rise any further and the **bottom of $v_{CE}$ is flattened**. Lower the Q-point (less $I_{BQ}$) or the input."
  ],
  "solar-cell-iv": [
    "**Left of the knee the panel behaves like a current source.** The current stays close to $I_{sc}$ whatever the load, so a small $R_L$ gets a small voltage and little power. Raise $R_L$ toward the knee. Hot cells lose **voltage** (about −2.2 mV per °C per cell), so a panel in summer sun gives less power than the same panel on a cold bright day."
  ],
  "solder-joint": [
    "**Good: heat pad and lead, feed solder into the joint**, SAC305 lead-free (melts at 219 °C, iron at about 360 °C)."
  ],
  "sqrt-processor": [
    "**STEP**: all three transfers at the same edge — N ← 30 − 1 = 29, D ← 3, R ← 1. R counts the odd numbers removed so far."
  ],
  "square-rc-spectrum": [
    "**Cutoff well below the square-wave frequency.** Even the fundamental is cut, and every harmonic is cut more: the harmonics now fall as $1/n^2$, like a triangle wave’s. The capacitor never gets near either level of the square wave, so the output is a small, almost triangular wave — the RC is acting as an *integrator*."
  ],
  "sr-latch": [
    "Set: $\\overline{S} = 0$ forces the top gate’s output to 1 (a NAND with any input at 0 gives 1), so **Q becomes 1**. That 1 travels around the loop to the bottom gate, whose inputs are now both 1, so $\\overline{Q}$ falls to 0. Let $\\overline{S}$ go back to 1 and the loop keeps Q = 1. *Watch the change travel around the loop…*",
    "$S = R = 1$ is **not allowed**: both gates are forced to 0, so $Q = \\overline{Q}$ — the outputs are no longer complements. Use *Both active, then release together* to see what happens when both inputs go inactive at the same instant. *Watch the change travel around the loop…*"
  ],
  "sram-cell-inside": [
    "**Step 3 — word line up:** A1 and A2 turn on. On the side that stores 0, current flows from $\\overline{BL}$ through the access transistor and the NMOS to ground, so $\\overline{BL}$ falls — slowly, because the cell’s transistors are tiny and the bit line is big. The 0 node bumps up a little (read disturb) but stays below the switching point because the pull-down NMOS is stronger than the access transistor."
  ],
  "stack-call": [
    "**CALL quad** pushed the return address **06** (the instruction after the CALL) and jumped: SP ← SP − 1 = EF, M[SP] ← 06, PC ← 09. Next: `CALL double`. Stack depth 1."
  ],
  "state-partition": [
    "**P4 = (AD)(CF)(B)(EG).** Color each next state by its block in P3. (AD) stays together; (CF) stays together; in (BEG) the 1-successors F, A, A lie in different blocks of P3, so it splits into (B)(EG).",
    "**P3 = (AD)(CF)(BEG).** Color each next state by its block in P2. in (ACDF) the 0-successors D, B, A, B lie in different blocks of P2, so it splits into (AD)(CF); (BEG) stays together."
  ],
  "static-timing": [
    "Clock period **3.33 ns** (300 MHz). **1** path fails setup; the worst, **acc-r1 → acc**, arrives 3.20 ns after the launch edge but must be there by 3.13 ns (WNS = −0.07 ns; all failing paths together, TNS = −0.07 ns). The design can run at up to $F_{max}$ = **294.12 MHz** ($T_{min}$ = 3.40 ns). Pipelining has added 2 registers; each one makes its function deliver its result one clock later (see *Extra latency*)."
  ],
  "std-logic-resolution": [
    "**Bus conflict.** One driver forces 0 and another forces 1. The simulator reports **'X'**; on a board the two output transistors fight, the wire sits near half the supply and tens of milliamps flow. In an FPGA design this usually means two processes drive the same signal.",
    "A driver is **'U'**: it has never been assigned (no reset, no initial value). 'U' wins over everything, so the problem shows up wherever the signal is used — a helpful alarm in simulation."
  ],
  "strain-bridge": [
    "Strain 500 µε changes each active gauge by +0.350 Ω out of 350 Ω. The quarter bridge gives about $V_{ex} \\cdot GF \\cdot \\varepsilon / 4$ = **1.749 mV**, and the in-amp (×100) turns it into 0.175 V. The 40 °C warm-up changes the gauge too, and the bridge cannot tell that from strain: it reads **200 µε of false strain**.",
    "Strain −2000 µε changes each active gauge by −1.400 Ω out of 350 Ω. The quarter bridge gives about $V_{ex} \\cdot GF \\cdot \\varepsilon / 4$ = **−5.010 mV**, and the in-amp (×100) turns it into −0.501 V."
  ],
  "summing-amp-inside": [
    "**Clipped.** The sum would be −20.5 V, but the output cannot pass ±13.5 V. With the op-amp stuck at a rail, nothing holds the summing point at 0 V any more: it has risen to +0.54 V, so each input current now depends on the other inputs too. Reduce an input or $R_f$."
  ],
  "superposition-explorer": [
    "**Both sources on:** $I_2$ = 3.6 mA = 0 A + 3.6 mA — the sum of the two partial currents. One of the partial currents is zero here, so the partial powers happen to add up as well; with two sources really at work they do not.",
    "**$V_1$ alone:** the current source is replaced by an **open circuit** (an ideal current source has infinite internal resistance). Now it is a plain series-parallel circuit: $I_2$ = 6 mA.",
    "**Both sources on:** $I_2$ = 7.2 mA = 3.6 mA + 3.6 mA — the sum of the two partial currents. The power in $R_2$ is 51.8 mW, not the 25.9 mW you get by adding the two partial powers."
  ],
  "surge-clamp-compare": [
    "The gas tube is an open circuit until the gas ionizes, which takes time on a fast edge: it fired at about 710 V. Then the arc holds the line near 15 V. Here the line cannot supply enough current to keep the arc going, so it goes out after the surge.",
    "The varistor carries large currents, but its clamping voltage rises a long way above its 1 mA voltage. Every big surge shifts its $V_{1mA}$ a little: press Fire surge several times at 4 kV, 2 Ω."
  ],
  "switch-explorer": [
    "The classic stair-light circuit: two SPDT switches joined by two *strapper* wires. Flipping **either** switch changes the lamp. The lamp is on when both switches point the same way — an XNOR function. Right now: S1 at **A**, S2 at **A**, so the lamp is **on**.",
    "Two separate contacts moved together (the dashed line is the mechanical link). Here it breaks **both** wires to the load at once, as the power switch of line-powered equipment does, so nothing downstream stays connected to the supply."
  ],
  "switching-regulator": [
    "Continuous conduction: $V_{out} \\approx -D\\,V_{in}/(1-D)$ predicts −8.69 V and the circuit gives −8.02 V — a little less because of the switch resistance, the inductor’s winding resistance and the diode drop. Efficiency 92 %: the switch is either fully on or fully off, so it wastes very little power."
  ],
  "temp-sensors": [
    "Platinum: 109.73 Ω, rising about **0.388 Ω/°C** here (the quoted 0.385 Ω/°C is the average from 0 to 100 °C). Four wires: the current flows in one pair and the voltage is sensed on the other, so lead resistance drops out. The curve bends gently: a straight-line calibration across the whole range would read 11.7 °C high here, so precise instruments use the Callendar–Van Dusen equation.",
    "Platinum: 175.86 Ω, rising about **0.368 Ω/°C** here (the quoted 0.385 Ω/°C is the average from 0 to 100 °C). Four wires: the current flows in one pair and the voltage is sensed on the other, so lead resistance drops out. The curve bends gently: a straight-line calibration across the whole range would read 19.3 °C high here, so precise instruments use the Callendar–Van Dusen equation."
  ],
  "testbench-anatomy": [
    "Counting: the stimulus sets **en = 1** halfway between two rising edges, so the inputs are steady when the DUT samples them. From now on the checker compares the DUT with its own model on every falling edge."
  ],
  "thevenin-box": [
    "With a load connected the terminal voltage sags below $V_{oc}$, because current now flows through the network’s internal resistance. Each load adds a point to the V–I plot."
  ],
  "timer555-bench": [
    "$t_H$ = 98.1 µs, $t_L$ = 153 µs: duty cycle 39.1 %. The 0.693 formula says 4.93 kHz; the measured frequency is lower because the diode’s 0.65 V drop slows the charging, an effect that grows as $V_{CC}$ falls. ⚠ The NE555 is only specified from 4.5 V: below that, use a CMOS 555 such as the TLC555.",
    "$t_H$ = 102 µs, $t_L$ = 69.4 µs: duty cycle 59.5 %. Without the diode the duty cycle is always above 50 %: C charges through $R_A + R_B$ but discharges through $R_B$ alone. ⚠ The NE555 is only specified from 4.5 V: below that, use a CMOS 555 such as the TLC555.",
    "$t_H$ = 38.8 µs, $t_L$ = 69.4 µs: duty cycle 35.8 %. The 0.693 formula says 9.81 kHz; the measured frequency is lower because the diode’s 0.65 V drop slows the charging, an effect that grows as $V_{CC}$ falls."
  ],
  "timer555-inside": [
    "**Output low, discharge transistor on.** Pin 7 is pulled to ground, so C discharges through $R_B$ alone (and $R_A$ just passes current from $V_{CC}$ into pin 7). At ⅓$V_{CC}$ the trigger comparator sets the flip-flop again. $t_L = 0.693R_BC$ ≈ 0.326 s.",
    "**Timing.** C charges through R; the pulse ends when $V_C$ reaches ⅔$V_{CC}$, after $t = RC\\ln 3 \\approx 1.1RC$ = 0.52 s. A trigger now changes nothing: the flip-flop is already set (the 555 is not retriggerable)."
  ],
  "timing-budget": [
    "**Hold violation:** the fastest path delivers new data 0.6 ns after the launching edge, but FF₂ still needs its old input until 0.8 ns (skew + hold time). The new data overwrites the value being captured. Slowing the clock does **not** help — the hold check does not contain $T$. Add delay to the short path or reduce the skew.",
    "**Hold violation:** the fastest path delivers new data 3 ns after the launching edge, but FF₂ still needs its old input until 3.5 ns (skew + hold time). The new data overwrites the value being captured. Slowing the clock does **not** help — the hold check does not contain $T$. Add delay to the short path or reduce the skew."
  ],
  "transformer-inside": [
    "**Real transformer.** Power in 14.8 W, power out 14.2 W: copper losses 119 mW heat the windings and core losses 476 mW heat the iron. Efficiency 96 %. V2 is 11.9 V, a little below the ideal 12 V, because some voltage is dropped in the windings.",
    "**Ideal transformer.** V2 = V1 × Ns/Np = 12 V. The load draws 255 mA, so the primary must supply 25.5 mA — the currents go the **opposite** way to the voltages, and power in = power out = 3.06 W. The source sees the 47 Ω load as 4.7 kΩ (×100).",
    "**Too few primary turns for this supply.** The flux density would need to reach 3.6 T, but iron saturates at about 1.5 T. A real core would saturate and draw a huge current; switch to **Real** to see it."
  ],
  "transistor-switch": [
    "**Hard saturation.** The base gets several times more current than $I_C/\\beta$ requires, so $V_{CE}$ is only about 0.1 V whatever the exact β. Nearly all of the supply is across the load and the transistor dissipates very little — a good switch."
  ],
  "tristate-bus-fight": [
    "**Bus contention.** Driver A’s PMOS pulls the bus up while driver B’s NMOS pulls it down, so about **62.5 mA** flows straight from +5 V to ground and the bus sits at 2.19 V — between $V_{IL}$ and $V_{IH}$, so the receiver may read either value. That is far beyond the ±25 mA an output is rated for: the chips heat, the supply dips and the outputs may be damaged."
  ],
  "ttl-nand-inside": [
    "**Switching:** for a few nanoseconds both Q3 and Q4 conduct, and a spike of about (5 − 0.2 − 0.7 − 0.2) V / 130 Ω ≈ 30 mA flows straight from $V_{CC}$ to ground. $R_3$ limits it; a decoupling capacitor next to the chip supplies it. No input is pulled LOW, so the current through $R_1$ has nowhere to go but through Q1’s base–collector junction into Q2. Q2 and Q4 saturate, the output is pulled to **0.14 V** (a LOW), and Q3 stays off because its base (0.9 V) is not two junction drops above the output. An **open** input gives the same result as a HIGH one: no current can leave through it. That is why an unconnected TTL input “floats HIGH” — but it is noise-sensitive, so tie unused inputs HIGH through a resistor. Each of the 3 load inputs pushes about 1.04 mA into Q4: the output **sinks** 3.12 mA."
  ],
  "ujt-oscillator": [
    "Fired: the emitter–B1 junction conducts, holes flood the lower part of the bar and its resistance collapses. The capacitor empties through $R_1$ in about 45.7 µs, giving a pulse of 6.73 V at B1."
  ],
  "ultrasonic-ranger": [
    "**Corrected for temperature.** The program now uses $c = 331.3 + 0.606\\,T$ from a temperature sensor, so the reading matches the true distance. (Humidity matters too, but much less: about 0.1–0.6 % between dry and humid air.)"
  ],
  "virtual-memory": [
    "Physical address = frame 3 followed by the same offset: **0x2A7C → 0x3A7C**. The translation is now kept in the TLB (replacing page 7, the least recently used entry)."
  ],
  "voltage-divider": [
    "**Loaded:** $R_L$ sits in parallel with $R_2$, making the bottom of the divider 5 kΩ. The output sags from 9.9 V to **9.8 V** (1.0 % low). Here $R_L$ is less than $10\\,R_2$, yet the sag is small: what the load really works against is $R_1 \\parallel R_2$ = 99 Ω, the resistance the divider shows at its output. $R_L \\ge 10\\,R_2$ is the safe shortcut, because $R_1 \\parallel R_2$ is never more than $R_2$.",
    "**No load:** the same current flows through both parts of the track, so the input divides in proportion to resistance. The wiper is 50 % of the way up: the track below it is $R_2$ = 5 kΩ and the track above it is $R_1$ = 5 kΩ. $V_{out} = V_{in}\\,R_2/(R_1+R_2)$ = **6 V**.",
    "**Loaded:** $R_L$ sits in parallel with $R_2$, making the bottom of the divider 5 kΩ. The output sags from 5 V to **3.33 V** (33.3 % low). Here $R_L$ is less than $10\\,R_2$, so the divider is badly loaded. Aim for $R_L \\ge 10\\,R_2$."
  ],
  "wheatstone-bridge": [
    "Quarter bridge: one 350 Ω gauge (gauge factor 2.0) and three fixed 350 Ω arms. At 500 µε the gauge is 350.35 Ω and $V_{out}$ = +2.499 mV — close to $V_S \\cdot GF \\cdot \\varepsilon / 4$ = +2.500 mV. That is the **open-circuit** output: the galvanometer’s low resistance loads the bridge, so with it connected only +0.069 mV is left across A–B. Switch to the **millivoltmeter** to read $V_{out}$ itself.",
    "NTC thermistor (10 kΩ at 25 °C) against three 10 kΩ arms. At 25 °C it is 10 kΩ, so $V_{out}$ = +0.000 mV. The bridge is balanced only at 25 °C, and the output is not a straight line."
  ],
  "zener-regulator": [
    "**Dropout — the load is too heavy.** The load wants more current than $R_S$ can deliver, so nothing is left for the Zener ($I_Z \\approx 0$). Without Zener current there is no regulation: $V_{out}$ falls below $V_Z$ and follows the $R_S$–$R_L$ divider. Use a smaller $R_S$, a higher $V_{in}$ or a lighter load."
  ]
};
