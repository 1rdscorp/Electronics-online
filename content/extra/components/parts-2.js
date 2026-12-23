/* Component gallery: diodes, transistors, thyristors and isolators, integrated circuits, logic gates */
{
const { S, K, M, P, F, L, Q, R, C, E, T, N, B, D, V, G, axial, legs, to92, to220, to247, to3, can, sot, dip, qfp, led, flag, s, dash, sf, sc, dot, st, ah, arr, res, cap, coil, dio, out, inn, npn, pnp, mos, amp, ic, gate, cat, add } = ATLAS;
const glassD = (c, band, t = '') => axial(B(58, 54, 84, 42, c, 16, R(74, 66, 46, 18, '#c98f57', 3) + R(118, 54, 13, 42, band)) + (t ? T(96, 80, t, 12, '#2b2118') : ''), 4);

cat('diodes', 'Diodes', 'One-way valves for current. Special types regulate voltage, give off light or sense it.');
add('rectifier-diode', 'Rectifier diode', 'D', () => axial(B(50, 50, 100, 50, M.dark, 6, R(124, 50, 12, 50, '#dfe3ea')) + T(88, 81, '1N4007', 15), 6), () => dio() + st(60, 48, 'A') + st(142, 48, 'K'),
  'Lets current flow from anode to cathode and blocks it the other way. A silicon diode drops about 0.7 V while it conducts.',
  'Turning AC into DC, reverse-polarity protection, and across relay coils to absorb the voltage kick.',
  'Black cylinder with a silver band. The band marks the cathode, the same side as the bar in the symbol.',
  'In diode-test mode a good one shows about 0.5–0.7 V one way and OL the other way.');
add('signal-diode', 'Signal diode', 'D', () => glassD('#f0b27a', '#2c3140'), () => dio(),
  'A small, fast diode for weak signals and light currents.',
  'Logic circuits, radio detectors, clamping and protecting inputs.',
  'Tiny orange glass body with a black band at the cathode. The 1N4148 is the classic one.',
  'It handles only about 0.2 A, so don’t use it as a power supply rectifier.');
add('zener-diode', 'Zener diode', 'DZ', () => glassD('#e78a5b', '#2c3140', '5V1'), () => dio('M134 42L122 50V100L110 108'),
  'Conducts in reverse at one exact voltage, so it can hold a voltage steady.',
  'Simple voltage references, over-voltage clamps and level shifting.',
  'Looks the same as a signal diode, so read the print: 5V1 means 5.1 V.',
  'It is used backward, with the cathode to the positive side, and always needs a series resistor to limit the current.');
add('schottky-diode', 'Schottky diode', 'D', () => axial(B(46, 46, 108, 58, M.black, 6, R(128, 46, 13, 58, '#dfe3ea')) + T(86, 81, '1N5822', 16), 7), () => dio('M136 62V49H122V101H108V88'),
  'Uses a metal-to-silicon junction. It drops only about 0.2–0.4 V and switches very fast.',
  'Switching power supplies, solar panels and reverse-polarity protection.',
  'Looks like a rectifier diode; the part number, such as 1N58xx or SS34, gives it away.',
  'It leaks more in reverse than an ordinary diode, especially when hot.');
add('bridge-rectifier', 'Bridge rectifier', 'BR', () => legs([50, 83, 117, 150], 92, 143, 5) + P('M30 34L42 22H170V96H30Z', M.dark) + F('M30 76H170V96H30Z', '#000', .17) + P('M30 34L42 22H170V96H30Z') + T(100, 52, 'KBL406', 17) + T(52, 84, '+', 22) + T(84, 82, '~', 24) + T(117, 82, '~', 24) + T(150, 84, '−', 22), () => {
  const d = (x, y, a) => G(`translate(${x} ${y}) rotate(${a})`, sf('M-9 -10V10L8 0Z') + s('M9 -11V11'));
  return s('M100 20L155 75L100 130L45 75ZM100 20V8M100 130V142M155 75H185M45 75H15') + d(72, 48, -45) + d(128, 48, 45) + d(72, 102, 45) + d(128, 102, -45) + st(174, 66, '+', 20) + st(26, 66, '−', 20) + st(116, 24, '~', 20) + st(114, 146, '~', 20); },
  'Four diodes in one case. Whichever way the AC swings, the output always has the same polarity.',
  'The input of almost every AC-powered supply and charger.',
  'Four leads marked ~ ~ for AC and + − for DC. The + corner is often cut off.',
  'Two diodes conduct at a time, so it drops about 1.4 V. Larger ones need a heat sink.');
add('led', 'Light-emitting diode (LED)', 'LED', () => led('#e9594d', '#8f241d'), () => dio() + out(),
  'Gives off light when current flows through it in the forward direction. The material decides the color.',
  'Indicator lights, displays, lamps, backlights and remote controls.',
  'Clear or tinted dome. The longer lead is the anode (+); the flat side of the rim is the cathode (−).',
  'Always use a series resistor. Red needs about 2 V; blue and white need about 3 V, typically at 5–20 mA.');
add('rgb-led', 'RGB LED', 'LED', () => N('M76 88V130M92 88V143M108 88V134M124 88V130') + F('M68 84V52a32 32 0 0 1 64 0V84Z', '#eef3f7') + F('M78 62a9 9 0 1 0 .1 0', M.red) + F('M100 44a9 9 0 1 0 .1 0', '#5fb562') + F('M122 62a9 9 0 1 0 .1 0', '#4a7fd6') + P('M68 84V52a32 32 0 0 1 64 0V84Z') + Q(62, 82, 76, 12, '#e3e9ee', 3), () => {
  const d = (y, t) => s(`M20 ${y}H80M104 ${y}H150`) + sf(`M80 ${y - 11}V${y + 11}L102 ${y}Z`) + s(`M104 ${y - 12}V${y + 12}`) + st(12, y + 6, t, 16);
  return d(30, 'R') + d(75, 'G') + d(120, 'B') + s('M150 30V120M150 75H185') + dot(150, 75) + arr(112, 18, 124, 5, 10) + arr(112, 63, 124, 50, 10) + arr(112, 108, 124, 95, 10); },
  'Three LEDs, red, green and blue, in one package. Mixing their brightness makes almost any color.',
  'Decorative lighting, status lights, video walls and LED strips.',
  'Four leads. The longest is the shared one: common cathode (−) or common anode (+).',
  'Each color needs its own resistor, because each has a different voltage.');
add('infrared-led', 'Infrared LED', 'LED', () => led('#6a7fa8', '#2c3550'), () => dio() + out() + st(100, 134, 'IR', 18),
  'Gives off light just beyond red, which your eyes can’t see.',
  'TV remotes, night-vision cameras, object sensors and optocouplers.',
  'Clear, blue-tinted or dark plastic dome that never seems to light up.',
  'Look at it through a phone camera: most cameras show it glowing purple-white.');
add('photodiode', 'Photodiode', 'PD', () => N('M86 100V143M114 100V136') + B(54, 26, 92, 76, '#39404f', 8) + B(74, 42, 52, 44, '#6f7fb0', 3) + L('M80 52H104', 'rgba(255,255,255,.5)', 3), () => dio() + inn(-2, 2),
  'Lets through a small reverse current that rises in exact proportion to the light on it. It reacts very fast.',
  'Fiber-optic receivers, light meters, pulse oximeters and remote control receivers.',
  'Clear or dark flat window with a visible square chip, or an LED-like dome.',
  'It is normally connected in reverse. With no supply it works like a tiny solar cell.');
add('laser-diode', 'Laser diode', 'LD', () => legs([82, 100, 118], 96) + V(68, 42, 64, 44, M.gold, '#ecd188', '') + P('M54 84Q54 80 60 80H140Q146 80 146 84V94Q100 108 54 94Z', '#c79a34') + E(100, 42, 12, 5, '#c4332a') + L('M100 38V8', '#e2483c', 5), () => dio() + arr(108, 42, 126, 16) + arr(120, 46, 138, 20) + st(146, 44, 'laser', 14, 'start'),
  'Gives off a narrow, single-color beam of light.',
  'DVD and Blu-ray drives, barcode scanners, laser pointers, fiber optics and range finders.',
  'Small gold or silver metal can with a round window and three pins.',
  'Never look into the beam. Laser diodes are damaged very easily by static and by even short current spikes.');
add('tvs-diode', 'TVS diode', 'D', () => Q(20, 62, 26, 30, M.metal, 2) + Q(154, 62, 26, 30, M.metal, 2) + B(38, 36, 124, 72, M.dark, 5) + T(100, 70, 'SMBJ', 18) + T(100, 91, '24CA', 18), () => s('M15 75H56M144 75H185') + sf('M56 52V98L98 75Z') + sf('M144 52V98L102 75Z') + s('M110 44L100 52V98L90 106'),
  'Catches fast voltage spikes and clamps them in less than a nanosecond.',
  'USB, network and data ports, car electronics and power inputs.',
  'Black surface-mount block or a fat axial diode. A at the end means one-way; CA means it works both ways.',
  'After a big surge it usually fails as a short. If a board’s supply is shorted, check this part first.');
add('varactor-diode', 'Varactor diode', 'D', () => glassD('#7fa7c9', '#2c3140', 'BB'), () => dio('M122 48V102M134 48V102', 134),
  'A diode used as a capacitor. Its capacitance falls as the reverse voltage rises, so a voltage can tune a circuit.',
  'TV and radio tuners, frequency synthesizers and voltage-controlled oscillators.',
  'Small glass or surface-mount diode; you need the part number to recognize it.',
  'Typical values are only a few to a few hundred picofarads.');
add('tunnel-diode', 'Tunnel diode', 'D', () => N('M12 75H60', 5) + N('M140 75H188', 5) + B(56, 46, 88, 58, M.gold, 6) + B(76, 40, 22, 70, '#c99a34', 4), () => dio('M110 50H122V100H110'),
  'Over part of its range the current falls as the voltage rises, which is called negative resistance. That lets it oscillate at microwave frequencies.',
  'Microwave oscillators and amplifiers, early high-speed circuits. Rare today.',
  'Small gold-plated metal capsule, usually in vintage or military equipment.',
  'Don’t test it with an ordinary ohmmeter: it is easily destroyed.');
add('stud-diode', 'Stud power diode', 'D', () => N('M100 26V8', 6) + P('M88 58L94 22H106L112 58Z', M.cream) + P('M62 58H138L148 74L138 92H62L52 74Z', M.steel) + F('M62 76H147L138 92H62L53 76Z', '#000', .15) + P('M84 58V92M116 58V92') + P('M86 92H114V142H86Z', M.metal) + L('M87 102L113 98M87 112L113 108M87 122L113 118M87 132L113 128', '#7d8594', 3), () => dio(),
  'A rectifier for tens or hundreds of amps, built to be bolted into a heat sink.',
  'Welders, battery chargers, alternators and industrial drives.',
  'Hexagonal metal base with a threaded stud and a ceramic or glass top.',
  'The metal body is one of the terminals, so it may need insulating from the heat sink.');

cat('transistors', 'Transistors', 'A small signal controls a larger current. They amplify and they switch, and billions of them make up a processor.');
add('npn-transistor', 'NPN transistor', 'Q', () => to92('2N|3904'), () => npn(),
  'A small current into the base lets a much larger current flow from collector to emitter.',
  'Switching LEDs and relays, amplifying audio, building logic.',
  'Three leads, often in a half-round black case called TO-92. The part number tells you the pin order.',
  'In the symbol, the arrow on the emitter points out: “Not Pointing iN”. Always use a base resistor.');
add('pnp-transistor', 'PNP transistor', 'Q', () => to92('2N|3906'), () => pnp(),
  'The opposite of an NPN: it turns on when the base is pulled lower than the emitter.',
  'Switching the positive side of a load, and paired with an NPN in audio amplifiers.',
  'Looks exactly like an NPN. Only the part number, or a transistor tester, tells them apart.',
  'In the symbol the arrow points in toward the base: “Pointing iN Proudly”.');
add('power-transistor', 'Power transistor', 'Q', () => to220('TIP31C|NPN'), () => npn(),
  'Works like a small transistor but handles several amps, with a metal tab to carry the heat away.',
  'Audio amplifiers, motor control, linear power supplies.',
  'TO-220 case: black plastic with a metal tab and a mounting hole.',
  'The tab is usually joined to the collector. Use an insulating pad if the heat sink is grounded.');
add('to3-transistor', 'Metal-can power transistor', 'Q', () => to3('2N3055'), () => npn(),
  'A rugged high-power transistor. The whole metal case is the collector.',
  'Older amplifiers, bench power supplies and vintage equipment.',
  'Diamond-shaped steel case (TO-3) with two mounting holes and two pins underneath.',
  'There are many fakes of popular numbers. A very light case or a tiny chip inside is a warning sign.');
add('darlington-transistor', 'Darlington transistor', 'Q', () => to220('TIP120|DARL.'), () => s('M10 52H46M46 32V72M46 44L74 26H134M46 60L74 80H98M98 58V102M98 70L134 46V10M98 90L134 112V140') + dot(134, 26) + ah(66, 74.4, 35.5, 12) + ah(124, 106, 31.4, 13) + st(18, 42, 'B') + st(150, 20, 'C') + st(150, 140, 'E'),
  'Two transistors in one case. The first drives the second, giving a gain of a thousand or more.',
  'Driving motors, solenoids and lamps from weak logic signals.',
  'Looks like any power transistor. TIP120 is a common number.',
  'It drops 1–2 V when it is on, so it runs hotter than a MOSFET doing the same job.');
add('smd-transistor', 'Surface-mount transistor', 'Q', () => sot('1AM'), () => npn(),
  'The same transistor in a tiny case, soldered flat onto the board.',
  'Phones, laptops, watches and nearly every modern board.',
  'SOT-23 case: two pins on one side and one on the other, about 3 mm long, with a short code.',
  'The code isn’t the full part number, and diodes and regulators share this case. Look up the SMD code.');
add('n-mosfet', 'N-channel MOSFET', 'Q', () => to220('IRLZ44N'), () => mos(false),
  'A voltage on the gate opens a channel from drain to source. The gate takes almost no steady current.',
  'Motor speed control, LED dimming, switching power supplies and robots.',
  'Often a TO-220 case with IRF, IRL or similar numbers. Pin order is usually gate, drain, source.',
  'For 5 V logic choose a “logic-level” type. Static from your fingers can destroy the gate.');
add('p-mosfet', 'P-channel MOSFET', 'Q', () => to220('IRF9540N'), () => mos(true),
  'Turns on when the gate is pulled below the source, so it can switch the positive supply line.',
  'High-side switches, battery protection and power path selection in laptops.',
  'The same cases as the N-channel type, so check the part number.',
  'It has more on-resistance than an N-channel of the same size, so it gets warmer.');
add('jfet', 'JFET', 'J', () => to92('J|201'), () => sc(104, 75, 46) + s('M91 46V104M91 58H124V10M91 92H124V140M15 92H80') + ah(90, 92, 0, 15) + st(22, 82, 'G') + st(140, 22, 'D') + st(140, 140, 'S'),
  'It conducts with zero gate voltage and turns off as the gate goes negative. Its input takes almost no current.',
  'Guitar preamps, microphone circuits, analog switches and sensitive instruments.',
  'Usually a TO-92 case. In the symbol the arrow is on the gate: pointing in for N-channel.',
  'Two JFETs with the same number can differ a lot. Match them if the circuit needs a pair.');
add('igbt', 'IGBT', 'Q', () => to247('IGBT|40N60'), () => sc(104, 75, 48) + s('M15 75H78M78 52V98M88 48V102M88 64L122 42V10M88 86L122 108V140') + ah(115, 103.5, 32.9, 14) + st(24, 66, 'G') + st(140, 24, 'C') + st(140, 138, 'E'),
  'Combines the easy voltage control of a MOSFET with the high-current strength of a bipolar transistor.',
  'Electric cars, induction cooktops, solar inverters and welders.',
  'Large TO-247 case, or a brick-sized module with screw terminals.',
  'It suits high voltage, 600 V and up. Capacitors around it stay charged after power-off: discharge them first.');
add('phototransistor', 'Phototransistor', 'Q', () => led('#dfe9f2', '#5b6a85'), () => npn({ nobase: 1 }) + arr(28, 38, 54, 56) + arr(18, 60, 44, 78),
  'Light takes the place of the base current. More light lets more current through.',
  'Line-following robots, object counters, optocouplers and slot sensors.',
  'Looks like a clear or black LED and usually has just two leads.',
  'More sensitive than a photodiode, but slower. On many types the shorter lead is the collector.');
add('unijunction-transistor', 'Unijunction transistor (UJT)', 'Q', () => can('2N2646'), () => sc(104, 75, 46) + s('M91 46V104M91 56H124V10M91 94H124V140M15 48H58L80 67') + ah(90, 76, 40.8, 15) + st(22, 38, 'E') + st(144, 24, 'B2') + st(144, 140, 'B1'),
  'Stays off until the emitter reaches a set voltage, then switches on suddenly. Good for making pulses.',
  'Timers and oscillators, and trigger circuits for SCRs in older equipment.',
  'Small metal can with three leads and a number such as 2N2646.',
  'Mostly replaced by timer chips, but still useful to understand relaxation oscillators.');

cat('thyristors', 'Thyristors and isolators', 'Switches with no moving parts for high power, and parts that pass a signal across a safety gap.');
const scrS = () => dio() + s('M122 90L144 116V138') + st(60, 48, 'A') + st(142, 48, 'K') + st(160, 138, 'G');
add('scr', 'SCR (thyristor)', 'SCR', () => to220('BT151|SCR'), scrS,
  'A short pulse on the gate switches it on, and it stays on by itself until the current drops to nearly zero.',
  'Battery chargers, motor control, over-voltage “crowbar” protection and capacitor-discharge ignition.',
  'Often a TO-220 case with three pins: cathode, anode, gate.',
  'On AC it turns off every time the current crosses zero. On DC you must interrupt the current yourself.');
add('stud-scr', 'Stud-mount SCR', 'SCR', () => N('M88 30V8', 6) + N('M116 40V20', 3) + P('M74 62L80 30H120L126 62Z', M.cream) + P('M56 62H144L156 78L144 96H56L44 78Z', M.steel) + F('M56 80H155L144 96H56L45 80Z', '#000', .15) + P('M82 62V96M118 62V96') + P('M86 96H114V143H86Z', M.metal) + L('M87 106L113 102M87 116L113 112M87 126L113 122M87 136L113 132', '#7d8594', 3), scrS,
  'A high-current SCR that bolts into a heat sink.',
  'Welding machines, industrial heaters and large DC motor drives.',
  'Like a stud diode, but with an extra thin lead for the gate.',
  'Tighten the stud to the specified torque and use thermal paste.');
add('triac', 'TRIAC', 'TR', () => to220('BT136|600E'), () => s('M15 75H78M122 75H185M78 30V120M122 30V120') + sf('M79 34V72L120 53Z') + sf('M121 78V116L80 97Z') + s('M122 106L146 124V140') + st(160, 142, 'G') + st(38, 64, 'MT2', 15) + st(160, 64, 'MT1', 15),
  'Works like two SCRs back to back, so it switches both halves of an AC wave.',
  'Lamp dimmers, washing machines, fan speed controls and coffee makers.',
  'TO-220 or small case with numbers such as BT136 or BTA16. Pins are MT1, MT2 and gate.',
  'It is connected straight to the power line, and its tab may be live. Unplug before you measure.');
add('diac', 'DIAC', 'D', () => glassD('#5f8fbf', '#5f8fbf', 'DB3'), () => s('M15 75H78M122 75H185M78 30V120M122 30V120') + sf('M79 34V72L120 53Z') + sf('M121 78V116L80 97Z'),
  'Blocks in both directions until about 30 V, then suddenly conducts. It gives a TRIAC a clean trigger pulse.',
  'Lamp dimmers and the start circuit of compact fluorescent lamps.',
  'Small blue glass body with no polarity band. DB3 is the usual one.',
  'An ohmmeter shows it open both ways, even when it is good.');
add('optocoupler', 'Optocoupler', 'U', () => dip(4, 'PC817', { w: 92, h: 66 }), () => s('M34 18H166V132H34ZM12 38H64V60M12 112H64V88') + sf('M50 60H78L64 84Z') + s('M50 87H78') + arr(82, 66, 102, 66, 11) + arr(82, 82, 102, 82, 11) + s('M112 50V100M112 66L138 46V34H188M112 84L138 104V116H188') + ah(130, 97.8, 37.6, 13),
  'An LED and a light sensor face each other in one case. The signal crosses as light, so the two sides are never electrically connected.',
  'Phone chargers, industrial inputs, MIDI ports, motor drives.',
  'Small four- or six-pin DIP. It straddles the gap between the line-voltage side and the safe side of a board.',
  'It is part of the safety barrier in a power supply. Replace it only with the same isolation rating.');
add('solid-state-relay', 'Solid-state relay', 'K', () => B(28, 18, 144, 114, '#e9ebef', 6) + B(44, 48, 112, 52, M.dark, 3) + T(100, 72, 'SSR-25', 17) + T(100, 90, '3–32 V DC', 13) + [[48, 34], [152, 34], [48, 116], [152, 116]].map(([x, y]) => D(x, y, 11, M.gold) + L(`M${x - 6} ${y + 3}L${x + 6} ${y - 3}`, '#5b430d', 3)).join('') + C(100, 28, 6, M.steel, 2.5) + C(100, 122, 6, M.steel, 2.5), () => s('M34 18H166V132H34ZM12 45H60V58M12 105H60V90') + sf('M46 58H74L60 84Z') + s('M46 87H74') + arr(78, 64, 96, 64, 11) + arr(78, 80, 96, 80, 11) + s('M188 34H128V52M188 116H128V98M106 52H150M106 98H150') + sf('M108 54H126L117 96Z') + sf('M130 96H148L139 54Z'),
  'A relay with no moving parts. A small DC input lights an LED inside, which triggers a TRIAC for the load.',
  'Ovens, 3D-printer heated beds, coffee machines and industrial heating.',
  'Block with four screw terminals, two marked input and two marked load, often with a status LED.',
  'It leaks a little current even when off, and it usually fails switched on. Never rely on it as a safety switch.');

cat('chips', 'Integrated circuits', 'Whole circuits, from a few transistors to billions, on one piece of silicon. The symbol is usually a box with named pins.');
add('op-amp', 'Operational amplifier', 'U', () => dip(8, 'LM358'), () => amp(),
  'Amplifies the difference between its two inputs by a huge amount. A few resistors then set the exact gain.',
  'Audio preamps, sensor amplifiers, filters and comparators.',
  '8-pin chip with numbers such as LM358, TL072 or NE5532. Pin 1 is by the dot, left of the notch.',
  'With feedback, it does whatever it can to keep both inputs at the same voltage.');
add('comparator', 'Voltage comparator', 'U', () => dip(8, 'LM393'), () => amp(s('M84 88H96V62H108', 3)),
  'Compares two voltages and gives a high or low output that says which one is larger.',
  'Battery-low warnings, zero-crossing detectors and light-activated switches.',
  'Looks like an op-amp. LM393 and LM339 are the common ones.',
  'Many have an open-collector output and need a pull-up resistor before you see a high level.');
add('timer-555', '555 timer', 'U', () => dip(8, 'NE555'), () => ic(['VCC', 'DIS', 'THR', 'TRG'], ['RST', 'OUT', 'CV', 'GND'], '555', 13),
  'Makes a single timed pulse or a continuous square wave. Two resistors and a capacitor set the time.',
  'Flashers, tone generators, PWM dimmers and delay timers.',
  '8-pin chip marked NE555, LM555 or TLC555.',
  'As an oscillator its frequency is about 1.44 ÷ ((R1 + 2·R2) × C).');
add('voltage-regulator', 'Linear voltage regulator', 'U', () => to220('7805'), () => s('M50 38H150V92H50ZM15 58H50M150 58H185M100 92V130M78 130H122M87 137H113M95 144H105') + st(100, 60, '7805', 17) + st(56, 82, 'IN', 13, 'start') + st(144, 82, 'OUT', 13, 'end'),
  'Takes a higher, unsteady voltage and gives out a fixed, clean one. The extra voltage becomes heat.',
  'Powering logic and microcontrollers, bench supplies.',
  'Three-pin TO-220. 78 means positive and 79 means negative; the last two digits are the voltage, so 7805 is +5 V.',
  'The input must be about 2 V above the output. Put a capacitor on each side to keep it stable.');
add('adjustable-regulator', 'Adjustable regulator', 'U', () => to220('LM317T'), () => s('M50 38H150V92H50ZM15 58H50M150 58H185M100 92V140') + st(100, 60, 'LM317', 16) + st(56, 82, 'IN', 12, 'start') + st(144, 82, 'OUT', 12, 'end') + st(116, 118, 'ADJ', 13, 'start'),
  'Like a fixed regulator, but two resistors set the output anywhere from 1.25 V up to about 37 V.',
  'Adjustable bench power supplies and constant-current LED drivers.',
  'TO-220 case. The pin order is ADJ, OUT, IN, which is not the same as a 78xx.',
  'Vout ≈ 1.25 V × (1 + R2 ÷ R1), with R1 usually 240 Ω.');
add('voltage-reference', 'Voltage reference', 'U', () => to92('TL|431'), () => dio('M134 42L122 50V100L110 108') + s('M100 40V60') + st(100, 32, 'REF', 15) + st(58, 48, 'A') + st(148, 48, 'K'),
  'Acts like a very exact Zener diode whose voltage you can set with two resistors.',
  'The feedback circuit of most switching power supplies; accurate meters.',
  'TO-92 or SOT-23 case marked TL431 or 431.',
  'In a charger that gives the wrong voltage, the TL431 and the optocoupler next to it are worth checking.');
add('buck-converter', 'Switching regulator', 'U', () => { let q = ''; for (const x of [64, 82, 100, 118, 136]) q += N(`M${x} 98V143`, 4); return q + B(56, 6, 88, 46, M.metal, 4) + C(100, 24, 8.5, M.white) + B(50, 46, 100, 54, M.dark, 4) + T(100, 72, 'LM2596', 16) + T(100, 90, '5.0', 14); }, () => ic(['VIN', 'EN', 'GND'], ['SW', 'FB'], 'buck converter', 14),
  'Switches the input on and off thousands of times a second and smooths it with a coil. It wastes far less power than a linear regulator.',
  'Car chargers, laptops, battery devices and drones.',
  'Five-pin power case or small surface-mount chip, always beside an inductor and a diode or second transistor.',
  'Keep the wires between the chip, coil and capacitors short, or it will radiate noise.');
add('audio-amplifier-ic', 'Audio amplifier chip', 'U', () => dip(8, 'LM386'), () => s('M50 18V132L150 75ZM15 48H50M15 102H50M150 75H185') + st(66, 55, '−', 22) + st(66, 109, '+', 22) + st(100, 81, 'AMP', 14),
  'Boosts a weak audio signal until it can drive a speaker.',
  'Radios, toys, intercoms, computer speakers and car stereos.',
  '8-pin chip for small power, or a wide package with a metal tab for more.',
  'Humming usually comes from the supply. A larger smoothing capacitor often cures it.');
add('microcontroller', 'Microcontroller', 'U', () => dip(28, 'ATmega328P', { w: 184, h: 50, z: 15 }), () => ic(['VCC', 'GND', 'RST', 'XT1', 'XT2'], ['PB0', 'PB1', 'PC0', 'PD0', 'PD1'], 'MCU', 13),
  'A complete small computer on one chip: processor, memory and input/output pins. It runs the program you load into it.',
  'Arduino boards, appliances, toys, cars, remotes and thermostats.',
  'Many pins and a crystal nearby. Common families are AVR, PIC, STM32 and ESP32.',
  'Put a 100 nF capacitor next to each supply pin, or it may reset at random.');
add('processor', 'Microprocessor', 'U', () => B(26, 6, 148, 138, '#4b9468', 4, Array.from({ length: 11 }, (_, i) => R(35 + i * 12, 12, 7, 5, M.gold) + R(35 + i * 12, 133, 7, 5, M.gold)).join('') + Array.from({ length: 8 }, (_, i) => R(31, 26 + i * 13, 5, 7, M.gold) + R(164, 26 + i * 13, 5, 7, M.gold)).join('')) + B(48, 26, 104, 98, M.metal, 8) + T(100, 74, 'CPU', 24, '#4d525e') + T(100, 94, '64-bit', 14, '#4d525e') + F('M32 138L42 138L32 128Z', M.gold), () => ic(['CLK', 'RST', 'INT', 'VCC'], ['ADDR', 'DATA', 'R/W', 'GND'], 'CPU', 13),
  'Reads instructions from memory and carries them out, billions per second. Unlike a microcontroller, it needs outside memory.',
  'Computers, phones, servers and game consoles.',
  'Large square package with a metal lid and hundreds of contacts underneath.',
  'A gold triangle in one corner shows which way it goes in the socket. It always needs a heat sink.');
add('memory-chip', 'Memory chip', 'U', () => dip(8, 'W25Q64', { w: 116, h: 78, z: 16 }), () => ic(['CS', 'CLK', 'DI', 'GND'], ['VCC', 'DO', 'WP', 'HOLD'], 'flash memory', 13),
  'Stores data. Flash and EEPROM keep it with the power off; RAM forgets it.',
  'BIOS chips, USB sticks, SSDs, settings memory in TVs and cars.',
  'Common 8-pin types start with 24C (EEPROM) or 25Q (flash).',
  'Before you replace a BIOS or settings chip, read out its contents and save a copy.');
add('surface-mount-chip', 'Surface-mount chip (QFP)', 'U', () => qfp('STM32|F103'), () => ic(['VDD', 'VSS', 'NRST', 'OSC'], ['PA0', 'PA1', 'PB0', 'PB1'], 'IC', 13),
  'The usual package for complex chips, with thin legs on all four sides.',
  'Controllers, audio and network chips on nearly every modern board.',
  'Square black body. A dot or dimple marks pin 1; the pins count counterclockwise from it.',
  'To solder one, use plenty of flux and drag the solder along the pins.');
add('bga-chip', 'Ball grid array chip', 'U', () => B(26, 12, 148, 126, '#3f7d5c', 4, Array.from({ length: 63 }, (_, i) => `<circle cx="${40 + (i % 9) * 15}" cy="${26 + Math.floor(i / 9) * 16.5}" r="5" fill="#dfe3e8" stroke="#24513a" stroke-width="1.5"/>`).join('')) + F('M30 134L42 134L30 122Z', M.gold), () => ic(['A1', 'A2', 'B1', 'B2'], ['Y1', 'Y2', 'Z1', 'Z2'], 'IC', 14),
  'Connects through solder balls underneath the chip instead of legs, so hundreds of connections fit in a small area.',
  'Graphics chips, phone processors, memory and game consoles.',
  'No visible pins. The picture shows the underside with its grid of balls.',
  'It can’t be soldered with an iron: it takes hot air or a rework station, a stencil and flux.');
add('adc-dac', 'Data converter (ADC, DAC)', 'U', () => dip(16, 'MCP3008'), () => s('M48 28H126L160 75L126 122H48ZM15 75H48M160 75H188') + st(96, 72, 'ADC', 20) + st(96, 94, 'A → D', 14),
  'An ADC turns a voltage into a number; a DAC turns a number back into a voltage.',
  'Digital meters, sound cards, sensors and music players.',
  '8 to 16 pins or more. The data sheet gives its resolution in bits.',
  'A 10-bit converter with a 5 V reference has steps of about 5 mV.');
add('motor-driver', 'Motor driver', 'U', () => dip(16, 'L293D'), () => ic(['IN1', 'IN2', 'EN', 'GND'], ['VM', 'OUT1', 'OUT2', 'VCC'], 'H-bridge', 13),
  'Lets weak logic signals control a motor, including its direction, by means of four switches called an H-bridge.',
  'Robots, printers, camera gimbals and RC cars.',
  'Often 16 pins; the middle pins are joined to ground and carry heat into the board.',
  'Give the motor its own supply, and join its ground to the logic ground.');
add('shift-register', 'Shift register', 'U', () => dip(16, '74HC595'), () => ic(['SER', 'CLK', 'LAT', 'OE'], ['Q0', 'Q1', 'Q6', 'Q7'], '74HC595', 14),
  'Takes data in one bit at a time and puts it out on eight pins at once, so a few pins control many outputs.',
  'LED displays, seven-segment clocks and adding outputs to a microcontroller.',
  '16-pin logic chip, 74HC595 for outputs or 74HC165 for inputs.',
  'They can be chained: connect the serial output of one to the input of the next.');

cat('logic', 'Logic gates', 'They work with just two levels, high (1) and low (0). A common 14-pin chip holds four gates or six inverters.');
const G4 = (n) => () => dip(14, n);
add('and-gate', 'AND gate', 'U', G4('74HC08'), () => gate('and'), 'The output is 1 only when both inputs are 1.', 'Safety interlocks, enabling a signal, address decoding.', 'The 7408 holds four 2-input AND gates.', 'Truth table (A B → Y): 00→0, 01→0, 10→0, 11→1.');
add('or-gate', 'OR gate', 'U', G4('74HC32'), () => gate('or'), 'The output is 1 when at least one input is 1.', 'Alarms with several triggers, combining signals.', 'The 7432 holds four 2-input OR gates.', 'Truth table (A B → Y): 00→0, 01→1, 10→1, 11→1.');
add('not-gate', 'NOT gate (inverter)', 'U', G4('74HC04'), () => gate('1', 1), 'The output is the opposite of the input.', 'Inverting signals, simple oscillators, cleaning up edges.', 'The 7404 holds six inverters. The small circle in the symbol means “inverted”.', 'Truth table (A → Y): 0→1, 1→0.');
add('buffer', 'Buffer', 'U', G4('74HC125'), () => gate('1'), 'The output is the same as the input, but stronger, so it can drive more parts or a longer wire.', 'Driving LEDs and long cables, joining circuits to a shared bus.', 'The 74125 holds four buffers whose outputs can be switched off.', 'Truth table (A → Y): 0→0, 1→1.');
add('nand-gate', 'NAND gate', 'U', G4('74HC00'), () => gate('and', 1), 'An AND gate with its output inverted: 0 only when both inputs are 1.', 'Building any other logic function, latches, flash memory.', 'The 7400, the first of its family, holds four NAND gates.', 'Truth table (A B → Y): 00→1, 01→1, 10→1, 11→0. You can build every other gate from NANDs alone.');
add('nor-gate', 'NOR gate', 'U', G4('74HC02'), () => gate('or', 1), 'An OR gate with its output inverted: 1 only when both inputs are 0.', 'Latches and control logic. The Apollo Guidance Computer was built from NOR gates.', 'The 7402 holds four NOR gates. Its pin order differs from the other gate chips.', 'Truth table (A B → Y): 00→1, 01→0, 10→0, 11→0.');
add('xor-gate', 'XOR gate', 'U', G4('74HC86'), () => gate('xor'), 'The output is 1 when the two inputs are different.', 'Adders, parity checks, comparing bits.', 'The 7486 holds four XOR gates. The symbol has an extra curved line at the input.', 'Truth table (A B → Y): 00→0, 01→1, 10→1, 11→0.');
add('xnor-gate', 'XNOR gate', 'U', G4('74HC266'), () => gate('xor', 1), 'The output is 1 when the two inputs are the same.', 'Comparing numbers bit by bit, error detection.', 'The 74266 holds four XNOR gates.', 'Truth table (A B → Y): 00→1, 01→0, 10→0, 11→1.');
add('schmitt-trigger', 'Schmitt trigger', 'U', G4('74HC14'), () => gate('1', 1) + G(flag.iec ? 'translate(6 24)' : 'translate(0 0)', s('M74 86H88V66H108', 3)), 'An inverter with two switching levels, one for rising and one for falling signals, so noise can’t make it flicker.', 'Cleaning up button presses, slow sensor signals and simple oscillators.', 'The 7414 holds six inverting Schmitt triggers.', 'The gap between the two levels is called hysteresis.');
add('flip-flop', 'D flip-flop', 'U', G4('74HC74'), () => s('M52 18H148V132H52ZM20 46H52M20 100H52M148 46H180M148 104H180M52 90L68 100L52 110') + st(66, 53, 'D', 18) + st(134, 53, 'Q', 18) + st(134, 111, 'Q', 18) + s('M127 94H141', 3) + st(92, 107, 'CLK', 14), 'Remembers one bit. It copies its D input to the output only at the moment the clock rises, then holds it.', 'Counters, registers, memory and dividing a frequency by two.', 'The 7474 holds two D flip-flops.', 'The small triangle in the symbol marks the clock input.');
}
