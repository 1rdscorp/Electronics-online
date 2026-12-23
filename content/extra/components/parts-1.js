/* Component gallery: resistors, capacitors, inductors and transformers */
{
const { K, M, P, F, L, Q, R, C, E, T, N, B, D, O, V, G, axial, legs, resistor, flag, s, dash, sf, sc, dot, st, ah, arr, res, cap, coil, xfmr, cat, add } = ATLAS;
const zz = ATLAS.zigzag;
const disc = (f, inner = '', r = 40) => N('M84 84V143M116 84V143') + D(100, 58, r, f, inner);

cat('resistors', 'Resistors', 'They limit current and divide voltage. Some keep one fixed value; others change with a knob, heat, light or voltage.');
add('carbon-film-resistor', 'Fixed resistor', 'R', () => resistor(M.tan, [[60, '#8a4b2a'], [84, '#2c3140'], [97, '#da4b3c'], [131, '#cfa23a']]), res,
  'Opposes the flow of current and turns the lost energy into heat. The voltage across it, the current through it and its resistance follow Ohm’s law: V = I × R.',
  'Limiting LED current, setting transistor bias, voltage dividers, pull-up and pull-down resistors.',
  'Tan body with four color bands. The first two bands are digits, the third is the multiplier and the fourth is the tolerance. The one drawn is brown, black, red, gold: 1 kΩ ±5 %.',
  'Common power ratings are ¼ W and ½ W. Work out P = I² × R and choose a rating at least twice as large.');
add('metal-film-resistor', 'Metal film resistor', 'R', () => resistor('#86b8dc', [[58, '#8a4b2a', 7], [82, '#2c3140', 7], [94, '#2c3140', 7], [106, '#8a4b2a', 7], [132, '#8a4b2a', 7]]), res,
  'Does the same job as a carbon film resistor, but a thin metal layer makes its value more exact, more stable with temperature and quieter.',
  'Audio circuits, measuring instruments, filters and anywhere the exact value matters.',
  'Usually a blue body with five bands: three digits, a multiplier and a tolerance. Brown as the last band means ±1 %.',
  'If you can’t tell which end to read from, measure it with a multimeter out of the circuit.');
add('wirewound-resistor', 'Wirewound resistor', 'R', () => N('M14 120V75H186V120') + B(42, 50, 116, 50, '#9dc07a', 6, [60, 69, 78, 87, 96, 105, 114, 123, 132].map((x) => L(`M${x} 51L${x + 6} 99`, '#5d7d3e', 4)).join('')) + B(34, 45, 24, 60, '#86aa62', 5) + B(142, 45, 24, 60, '#86aa62', 5), res,
  'Resistance wire is wound around a ceramic core. The wire can run hot without damage, so the part handles far more power than a film resistor.',
  'Power supplies, motor braking, dummy loads and current sensing.',
  'Large body, often green or gray, with visible windings or ridges under the coating. The value and wattage are usually printed.',
  'The winding also acts as a small inductor, so ordinary wirewound types are a poor choice at high frequencies.');
add('smd-resistor', 'Surface-mount resistor', 'R', () => B(34, 45, 132, 62, M.metal, 5) + B(58, 45, 84, 62, M.dark, 1) + T(100, 87, '220', 32), res,
  'A flat chip resistor that is soldered onto the surface of the board, with no wire leads.',
  'Almost every modern circuit board: phones, computers, TVs and chargers.',
  'Tiny black rectangle with silver ends. In a three-digit code the last digit is the number of zeros, so 220 means 22 Ω and 472 means 4.7 kΩ.',
  'Size codes such as 0603 give length and width in hundredths of an inch. Very small sizes often have no printing at all.');
add('cement-resistor', 'Cement power resistor', 'R', () => N('M10 82H190') + B(32, 48, 136, 58, M.cream, 3) + T(100, 75, '5W 10ΩJ', 19, '#39404c') + F('M32 48L42 38H178L168 48Z', '#fff') + P('M32 48L42 38H178L168 48Z') + P('M168 48L178 38V94L168 106Z', '#d3c5a8'), res,
  'A wirewound element sealed inside a ceramic block with cement, so heat spreads safely and nothing can catch fire.',
  'Power supplies, amplifiers, appliance control boards and inrush limiting.',
  'White rectangular block with wattage, resistance and tolerance printed on it. J means ±5 %.',
  'It can get hot enough to burn you in normal use. Mount it a few millimeters above the board.');
add('chassis-resistor', 'Aluminum-housed resistor', 'R', () => N('M8 70H192', 7) + P('M34 96H166V112H34Z', '#c9962f') + C(50, 104, 5, M.white, 2.5) + C(150, 104, 5, M.white, 2.5) + B(42, 38, 116, 62, M.gold, 5, [50, 60, 70, 80].map((y) => L(`M44 ${y}H156`, '#a97b1f', 3)).join('')) + T(100, 72, '50W 8Ω', 17, '#3a2c08'), res,
  'A wirewound resistor inside a finned metal case that bolts to a heat sink or chassis, which carries the heat away.',
  'LED load resistors for cars, motor drives, amplifier testing and battery discharge tests.',
  'Gold or silver metal body with fins and two mounting holes.',
  'The printed wattage counts only when it is bolted to a proper heat sink. In free air it handles much less.');
add('resistor-network', 'Resistor network', 'RN', () => legs([34, 53, 72, 91, 110, 129, 148, 167], 90, 140, 3) + B(22, 42, 156, 54, '#e3b04e', 6) + `<circle cx="35" cy="80" r="4" fill="#3a2c08"/>` + T(104, 78, 'A103J', 20, '#3a2c08'), () => s('M20 22H180') + [44, 81, 118, 155].map((x) => s(`M${x} 22V40`) + (flag.iec ? s(`M${x - 9} 40H${x + 9}V104H${x - 9}Z`) : s(zz(x, 40, 64, 9, 1))) + s(`M${x} 104V136`)).join('') + dot(44, 22) + dot(81, 22) + dot(118, 22),
  'Several equal resistors in one package. Often one end of each is joined to a common pin.',
  'Pull-ups on data buses, LED arrays and digital inputs, where many equal resistors are needed.',
  'Thin upright package with a single row of pins. A dot marks pin 1, the common pin. 103 means 10 kΩ.',
  'There are two kinds, common-pin and isolated pairs. Check the data sheet before swapping one.');
add('potentiometer', 'Potentiometer', 'RV', () => legs([72, 100, 128], 92, 143, 7) + P('M58 92Q52 104 62 106H138Q148 104 142 92Z', '#c9a877') + D(100, 62, 44, M.metal) + D(100, 62, 27, M.dark) + G('rotate(35 100 62)', B(93, 32, 14, 58, '#6a7080', 4) + L('M100 38V52', '#fff', 4)), () => res() + arr(100, 16, 100, 54) ,
  'A resistor with a sliding contact, called the wiper. Turning the shaft moves the wiper along the resistive track, so it works as an adjustable voltage divider.',
  'Volume and tone controls, dimmers, joysticks and setting a voltage by hand.',
  'Three terminals in a row and a turning shaft. The two outer pins are the ends of the track; the middle pin is the wiper.',
  'B usually means a linear track and A an audio (logarithmic) track, which suits volume controls.');
add('slide-potentiometer', 'Slide potentiometer', 'RV', () => N('M30 104V138M46 104V138M170 104V138', 4) + B(14, 46, 172, 60, M.steel, 5) + Q(32, 70, 136, 12, '#2c3140', 6) + B(96, 34, 26, 84, M.dark, 5) + L('M109 46V106', '#fff', 4), () => res() + arr(100, 16, 100, 54) + s('M100 16H140'),
  'Works like a rotary potentiometer, but the wiper moves in a straight line, so the position shows the setting at a glance.',
  'Audio mixers, equalizers, lighting desks and synthesizers.',
  'Long narrow body with a slot and a lever that slides.',
  'Crackling sound when you move it means dust or wear on the track. Contact cleaner often fixes it.');
add('trimmer-potentiometer', 'Trimmer potentiometer', 'RV', () => legs([66, 100, 134], 104, 143, 5) + B(48, 18, 104, 90, '#4f8fd0', 6) + D(100, 60, 29, M.white) + G('rotate(35 100 60)', R(95.5, 36, 9, 48, '#39404c', 2) + R(76, 55.5, 48, 9, '#39404c', 2)) + T(100, 102, '103', 12), () => res() + s('M72 118L128 32M117 24L139 40'),
  'A small potentiometer set once with a screwdriver, then left alone.',
  'Calibrating sensors and instruments, setting regulator voltage, LCD contrast.',
  'Small blue or white block with a cross or slot. Multi-turn types have a tiny brass screw on the side or top.',
  'Mark the old position before you move one during a repair, so that you can return to it.');
add('rheostat', 'Rheostat', 'R', () => N('M20 100V132M180 100V132', 6) + P('M26 112H174V122H26Z', M.dark) + B(26, 58, 148, 50, M.cream, 4, Array.from({ length: 17 }, (_, i) => L(`M${34 + i * 8.2} 59V107`, M.copper, 4.5)).join('')) + N('M22 34H178', 6) + B(88, 22, 28, 40, M.black, 4) + P('M96 62h12l-6 8z', M.gold), () => res() + arr(68, 120, 134, 30, 14),
  'A variable resistor used with two terminals to control current directly.',
  'Lab benches, motor speed control and older lamp dimmers.',
  'Large open coil with a sliding contact on a metal bar, or a big rotary type with ceramic body.',
  'A potentiometer becomes a rheostat when you use the wiper and one end. Tie the unused end to the wiper so the circuit never opens fully.');
add('ntc-thermistor', 'NTC thermistor', 'RT', () => disc('#3f8f5a', T(100, 62, '10D-9', 16), 38), () => res() + s('M62 118H78L136 34') + st(158, 38, '−t°', 20),
  'Its resistance falls as it gets hotter. NTC stands for negative temperature coefficient.',
  'Temperature sensing in thermostats, batteries and 3D printers; larger ones limit the inrush current of power supplies.',
  'Green or black disc for inrush types, or a tiny bead on two thin wires for sensing. A sensor’s value is given at 25 °C, often 10 kΩ.',
  'Test it with an ohmmeter while you warm it between your fingers: the reading should drop smoothly.');
add('ptc-thermistor', 'PTC thermistor', 'RT', () => disc('#e08a3c', T(100, 66, 'PTC', 17), 38), () => res() + s('M62 118H78L136 34') + st(158, 38, '+t°', 20),
  'Its resistance rises as it gets hotter, and above a certain temperature it rises very steeply.',
  'Motor starting, overload protection, self-regulating heaters and degaussing coils in old TVs.',
  'Disc-shaped, often orange, brown or white, with two leads. Easy to confuse with a capacitor, so read the marking.',
  'A resettable fuse is a PTC made of polymer. You’ll find it under Protection.');
add('varistor', 'Varistor (MOV)', 'RV', () => N('M84 84V143M116 84V143') + D(100, 58, 42, '#4f86c2', T(100, 56, '14D', 14) + T(100, 74, '471K', 16)), () => (flag.iec ? res() : s('M15 75H60M60 58H140V92H60ZM140 75H185')) + s('M62 118H78L136 34') + st(154, 36, 'U', 20),
  'Hardly conducts at normal voltage. When a spike goes above its limit, its resistance collapses and it absorbs the surge.',
  'Surge protection at the power input of power strips, appliances and power supplies.',
  'Looks like a big blue disc capacitor. In 14D471K, 14 is the diameter in mm and 471 means 470 V at 1 mA.',
  'It wears out a little with every surge. A cracked or burned one has done its job: replace it and the fuse beside it.');
add('ldr', 'Light-dependent resistor', 'LDR', () => N('M84 84V143M116 84V143') + D(100, 60, 44, M.cream, F('M60 44H140V76H60Z', '#e9b28c', .5) + L('M76 34H124Q132 34 132 40T124 46H76Q68 46 68 52T76 58H124Q132 58 132 64T124 70H76Q68 70 68 76T76 82H124', '#c2543a', 5)), () => res() + sc(100, 75, 50) + inn2(),
  'Its resistance falls when light shines on it: around a megohm in the dark, and only a few hundred ohms in bright light.',
  'Night lights, street lamps, camera light meters and light-following robots.',
  'Round, clear-topped disc with a red or brown zigzag track.',
  'It reacts in tens of milliseconds, so use a photodiode for fast signals. Many contain cadmium, so don’t throw them in household trash.');
function inn2() { return arr(14, 24, 42, 44) + arr(34, 8, 60, 28); }

cat('capacitors', 'Capacitors', 'They store charge between two plates. They smooth supplies, block DC, pass AC and set timing.');
add('ceramic-capacitor', 'Ceramic disc capacitor', 'C', () => N('M88 84V143M112 84V143') + D(100, 60, 38, '#e39a4d', T(100, 67, '104', 20, '#3b2410')), () => cap(),
  'Two metal plates with a ceramic layer between them. It passes fast-changing signals and blocks steady DC.',
  'Removing noise on supply pins (decoupling), radio circuits, coupling signals.',
  'Small orange or tan disc. The code is in picofarads: 104 means 10 followed by 4 zeros, 100,000 pF or 100 nF.',
  'No polarity, so it can go in either way. Blue ones marked X or Y are safety capacitors: replace them only with the same class.');
add('mlcc-capacitor', 'Chip capacitor (MLCC)', 'C', () => B(34, 44, 132, 62, M.metal, 7) + B(64, 44, 72, 62, '#c99a6b', 1), () => cap(),
  'Many thin ceramic and metal layers stacked in one chip, which gives a lot of capacitance in a tiny space.',
  'Beside almost every chip on a modern board, to keep its supply steady.',
  'Tan or brown block with silver ends and, unlike a chip resistor, no printing.',
  'Bending the board can crack it and make it short-circuit. A shorted MLCC is one of the most common faults in phones and laptops.');
add('electrolytic-capacitor', 'Electrolytic capacitor', 'C', () => N('M88 112V146M112 112V138') + V(66, 24, 68, 84, '#3b4f86', M.metal, F('M112 24V117L127 113V24Z', '#dfe4ee') + L('M119.5 42V50M119.5 62V70M119.5 82V90', '#3b4f86', 4)) + L('M86 24H114M100 17V31', '#8a93a3', 2.5) + T(89, 64, '470', 13) + T(89, 78, 'µF', 12) + T(89, 93, '25V', 12), () => cap(1),
  'Stores a large amount of charge in a small can by using a very thin oxide layer and a wet electrolyte.',
  'Smoothing power supplies, audio coupling and energy storage.',
  'Upright can with capacitance and voltage printed on it. The stripe marks the negative lead, and the longer lead is positive.',
  'Fitting it backward can make it burst. A bulging top or leaking fluid means it has failed. Discharge big ones before touching the board.');
add('smd-electrolytic-capacitor', 'Surface-mount electrolytic', 'C', () => P('M48 108H140L152 118V130H48Z', M.black) + Q(36, 118, 24, 10, M.metal, 2) + Q(140, 118, 24, 10, M.metal, 2) + V(58, 40, 84, 64, '#cfd5de', '#e6eaf0', '') + F('M58 40A42 12.6 0 0 1 80 29.2V50.8A42 12.6 0 0 1 58 40Z', '#2c3140') + E(100, 40, 42, 12.6, 'none') + T(104, 78, '100', 16, '#39404c') + T(104, 96, '16V', 14, '#39404c'), () => cap(1),
  'An electrolytic capacitor made to be soldered flat onto a board.',
  'Motherboards, routers, TVs and car electronics.',
  'Silver can on a black plastic base. The dark mark on top is the negative side, and the base has cut corners on the positive side.',
  'Old ones leak and eat the copper tracks. Clean the board with isopropyl alcohol before you fit new ones.');
add('tantalum-capacitor', 'Tantalum capacitor', 'C', () => N('M88 92V143M112 92V134') + F('M100 14C126 22 140 46 138 68C136 92 118 100 100 100C82 100 64 92 62 68C60 46 74 22 100 14Z', '#eeb13f') + F('M116 24C134 36 140 54 138 68C136 92 118 100 100 100C122 86 126 52 116 24Z', '#000', .15) + P('M100 14C126 22 140 46 138 68C136 92 118 100 100 100C82 100 64 92 62 68C60 46 74 22 100 14Z') + T(96, 56, '10', 18, '#3a2c08') + T(96, 74, '35V', 15, '#3a2c08') + T(78, 92, '+', 18, '#3a2c08'), () => cap(1),
  'Uses tantalum metal and its oxide. It is smaller and more stable than an ordinary electrolytic of the same value.',
  'Portable devices, medical equipment and older computers.',
  'Yellow or orange drop with a + sign, or a yellow surface-mount block. On the block, the stripe marks the positive end.',
  'The stripe is the opposite of an aluminum electrolytic. Reversed, or run above its voltage, it can short and burn.');
add('film-capacitor', 'Film capacitor', 'C', () => N('M66 104V143M134 104V143') + B(38, 30, 124, 78, '#d9583f', 4) + T(100, 68, '0.47 µF', 19) + T(100, 90, '275V~ X2', 15), () => cap(),
  'Thin plastic film and metal foil wound together. Stable, low loss and good with high voltage.',
  'Power-line filters, motor circuits, audio crossovers and timing circuits.',
  'Rectangular box in red, yellow, gray or blue with the value and voltage printed. K after the value means ±10 %.',
  'X2 marks a type approved for connecting across the AC line. Don’t replace it with an ordinary one.');
add('mylar-capacitor', 'Polyester (Mylar) capacitor', 'C', () => N('M80 100V143M120 100V143') + B(60, 30, 80, 76, '#3f9a63', 20) + T(100, 66, '2A', 17) + T(100, 86, '104J', 19), () => cap(),
  'A low-cost film capacitor dipped in glossy resin. No polarity.',
  'Audio tone controls, guitar electronics, timers and hobby kits.',
  'Shiny green, flat and slightly bumpy. In 2A104J, 2A is the voltage (100 V), 104 is 100 nF and J is ±5 %.',
  'Polyester types change a little with temperature. Choose polypropylene film where the value must stay put.');
add('mica-capacitor', 'Silver mica capacitor', 'C', () => N('M80 98V143M120 98V143') + B(56, 36, 88, 66, '#a9583c', 14) + T(100, 68, 'CM 05', 14) + T(100, 87, '470J', 17), () => cap(),
  'Silver plates on thin sheets of the mineral mica. Extremely stable and accurate.',
  'Radio transmitters, oscillators, filters and test equipment.',
  'Flat, reddish-brown dipped body with values in picofarads.',
  'It costs more than ceramic, so it is used only where the frequency must not drift.');
add('supercapacitor', 'Supercapacitor', 'C', () => N('M74 106V143M126 106V143', 5) + V(52, 48, 96, 54, '#3d7f8f', '#5aa5b6', '') + T(96, 84, '1 F', 24) + T(96, 102, '5.5 V', 14), () => cap(1),
  'Holds thousands of times more charge than an ordinary capacitor, though less than a battery. It charges in seconds and lasts for hundreds of thousands of cycles.',
  'Memory and clock backup, regenerative braking and short power backup.',
  'Coin-shaped or large can, with a value in farads (F) and a low voltage of about 2.7 V or 5.5 V.',
  'A short circuit can push out a huge current. Charge it through a resistor and never go above its voltage.');
add('variable-capacitor', 'Variable capacitor', 'CV', () => N('M52 112V143M100 112V143', 5) + [0, 1, 2, 3].map((i) => F(`M${64 + i * 14} 104V50H${70 + i * 14}V104Z`, M.steel) + P(`M${64 + i * 14} 104V50H${70 + i * 14}V104Z`, M.steel, 2.5)).join('') + P('M54 60A44 44 0 0 1 128 26L134 32A44 44 0 0 1 128 74Z', '#e6eaf0') + P('M66 60A34 34 0 0 1 122 34', 'none', 2) + N('M128 52H186', 9, M.gold) + B(38, 100, 96, 16, M.steel, 3) + B(124, 28, 12, 86, M.steel, 3), () => cap() + arr(66, 122, 136, 28, 14),
  'One set of plates turns between another set. The more they overlap, the higher the capacitance.',
  'Tuning old radios, antenna tuners and radio lab gear.',
  'Open metal frame with rows of half-round plates and a shaft. Small radios use a square plastic one.',
  'Values are small, often up to 365 pF. Bent plates that touch will short it.');
add('trimmer-capacitor', 'Trimmer capacitor', 'CT', () => N('M72 100V143M128 100V143') + B(56, 88, 88, 18, '#c9ced7', 4) + D(100, 60, 38, '#e8b84a') + F('M100 60L138 60A38 38 0 0 1 62 60Z', '#fff', .45) + C(100, 60, 38, 'none') + D(100, 60, 14, M.metal) + L('M91 65L109 55', '#39404c', 5), () => cap() + s('M66 118L130 34M119 25L141 42'),
  'A tiny variable capacitor adjusted once with a screwdriver.',
  'Fine-tuning crystals, radio receivers and oscilloscope probes.',
  'Small round part with a slot in the center. The color often shows its range.',
  'Use a plastic screwdriver. The metal of an ordinary one changes the tuning while you turn.');
add('motor-capacitor', 'Motor run capacitor', 'C', () => N('M80 40V18M120 40V18', 8, M.gold) + V(54, 40, 92, 86, M.metal, '#4d525e', '') + T(94, 78, '35 µF', 18, '#39404c') + T(94, 97, '±5 %', 13, '#39404c') + T(94, 114, '440 VAC', 14, '#39404c'), () => cap(),
  'Gives a second motor winding a shifted current, so that a single-phase motor starts and runs smoothly.',
  'Air conditioners, washing machines, pumps, fans and compressors.',
  'Metal or plastic can with flat push-on terminals, a value in µF and an AC voltage.',
  'A humming motor that won’t start often has a bad capacitor. Turn off the power and discharge it through a resistor before testing.');

cat('inductors', 'Inductors and transformers', 'Coils of wire that store energy in a magnetic field, resist changes in current, or pass energy from one coil to another.');
const loops = (x, n, d, y1, y2, c = M.copper, w = 6) => Array.from({ length: n }, (_, i) => N(`M${x + i * d} ${y1}Q${x + i * d + 9} ${(y1 + y2) / 2} ${x + i * d} ${y2}`, w, c)).join('');
add('air-core-inductor', 'Air-core inductor', 'L', () => Array.from({ length: 7 }, (_, i) => L(`M${52 + i * 15} 104Q${44 + i * 15} 74 ${58 + i * 15} 46`, K, 9) + L(`M${52 + i * 15} 104Q${44 + i * 15} 74 ${58 + i * 15} 46`, '#b0642c', 4)).join('') + N('M8 104H37Q58 104 58 46M157 104H192', 5, M.copper) + Array.from({ length: 7 }, (_, i) => N(`M${58 + i * 15} 46Q${76 + i * 15} 74 ${67 + i * 15} 104`, 6, M.copper)).join(''), coil,
  'A plain coil of wire with nothing inside. It lets DC through and resists fast changes in current.',
  'Radio transmitters and receivers, speaker crossovers and high-frequency filters.',
  'Bare or enameled copper wire wound like a spring.',
  'Squeezing or stretching the turns changes its value, so don’t bend coils in a tuned circuit.');
add('ferrite-inductor', 'Ferrite-core inductor', 'L', () => N('M84 112V143M116 112V143') + B(66, 38, 68, 68, M.copper, 3, [46, 55, 64, 73, 82, 91, 100].map((y) => L(`M67 ${y}H133`, '#a35b26', 3)).join('')) + E(100, 36, 44, 13, M.dark) + P('M56 106A44 13 0 0 0 144 106V114A44 13 0 0 1 56 114Z', M.dark) + F('M56 106A44 13 0 0 1 144 106A44 13 0 0 1 56 106', M.dark), () => coil() + `<g stroke-dasharray="8 6">${s('M50 52H150M50 44H150', 3)}</g>`,
  'A ferrite (iron ceramic) core concentrates the magnetic field, so fewer turns give more inductance.',
  'Switching power supplies, filters and voltage converters.',
  'Copper wire on a dark spool-shaped core with two leads.',
  'If the current is too high the core saturates and the coil suddenly stops working as an inductor.');
add('toroidal-inductor', 'Toroidal inductor', 'L', () => N('M76 112V143M124 112V143', 5, M.copper) + O(100, 66, 52, 21, '#e7c24a') + Array.from({ length: 13 }, (_, i) => { const a = (115 + i * 24.5) * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return N(`M${(100 + 18 * c).toFixed(1)} ${(66 + 18 * q).toFixed(1)}L${(100 + 55 * c).toFixed(1)} ${(66 + 55 * q).toFixed(1)}`, 6, M.copper); }).join(''), () => coil() + s('M50 52H150M50 44H150', 3),
  'The ring-shaped core keeps the magnetic field inside, so it disturbs nearby circuits very little.',
  'Computer power supplies, buck converters and noise filters.',
  'A ring wound with thick copper wire. Core paint shows the material, such as yellow and white for one common iron powder.',
  'You can wind your own: inductance grows with the square of the number of turns.');
add('axial-inductor', 'Axial inductor', 'L', () => axial(B(46, 50, 108, 50, '#6fbf9c', 22, R(66, 50, 9, 50, '#8a4b2a') + R(84, 50, 9, 50, '#2c3140') + R(102, 50, 9, 50, '#8a4b2a') + R(126, 50, 9, 50, '#cfa23a'))), coil,
  'A small coil on a ferrite core, sealed in a body that looks like a resistor.',
  'Filters and radio circuits on through-hole boards.',
  'Green body with color bands that read like a resistor, but in microhenries (µH). The one drawn is 100 µH.',
  'If you’re not sure whether it is a resistor, measure it: an inductor reads close to 0 Ω.');
add('smd-inductor', 'Surface-mount power inductor', 'L', () => Q(26, 96, 26, 18, M.metal, 2) + Q(148, 96, 26, 18, M.metal, 2) + B(38, 28, 124, 90, M.dark, 12) + D(100, 72, 33, '#646b7a') + T(100, 79, '100', 20), () => coil() + s('M50 52H150M50 44H150', 3),
  'Stores energy for a moment in every switching cycle of a voltage converter.',
  'Next to the regulator chips on motherboards, phones and LED drivers.',
  'Dark square or round block. 100 means 10 µH, and 4R7 means 4.7 µH.',
  'Whining from a laptop or graphics card is often one of these vibrating. It is annoying but harmless.');
add('common-mode-choke', 'Common-mode choke', 'L', () => legs([58, 78, 122, 142], 110) + B(42, 98, 116, 16, M.dark, 3) + O(100, 60, 46, 20, '#4d7f58') + [150, 172, 194, 216].concat([-36, -14, 8, 30]).map((g) => { const a = g * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return N(`M${(100 + 17 * c).toFixed(1)} ${(60 + 17 * q).toFixed(1)}L${(100 + 49 * c).toFixed(1)} ${(60 + 49 * q).toFixed(1)}`, 6, M.copper); }).join(''), () => s('M15 45H50' + 'a12.5 12.5 0 0 1 25 0'.repeat(4) + 'H185M15 110H50' + 'a12.5 12.5 0 0 0 25 0'.repeat(4) + 'H185') + s('M50 74H150M50 81H150', 3) + dot(40, 32) + dot(40, 124),
  'Two windings on one core. Normal current cancels out, but noise that travels the same way on both wires is blocked.',
  'Power-line filters, USB and network lines, motor drives.',
  'Two separate, matching windings on one ring or frame, with four pins.',
  'It sits just after the fuse in most power supplies and rarely fails.');
add('ferrite-bead', 'Ferrite bead', 'FB', () => N('M8 75H192') + B(56, 46, 88, 58, '#5b606c', 10) + E(144, 75, 9, 27, '#7a808d') + C(144, 75, 4, M.metal, 2), () => s('M15 75H62M138 75H185M62 60H138V90H62Z') + sf('M62 60H138V90H62Z'),
  'Acts like a plain wire at low frequency and like a resistor at very high frequency, so noise is turned into a little heat.',
  'USB and power lines, chip supply pins, and as the lump on a monitor cable.',
  'Small gray cylinder on a wire, or an unmarked gray chip on a board.',
  'It is rated in ohms at 100 MHz, not in henries. An open bead cuts the power to everything after it.');
add('power-transformer', 'Power transformer', 'T', () => N('M66 112V143M80 112V143', 4, M.red) + N('M120 112V143M134 112V143', 4, M.blue) + B(34, 26, 132, 88, '#8b93a3', 3, [36, 44, 52, 60, 68, 76, 84, 92, 100].map((y) => L(`M35 ${y}H165`, '#707888', 2)).join('')) + B(58, 14, 84, 112, '#e8b765', 5, R(97, 14, 6, 112, '#b98936')) + T(78, 74, '120V', 11, '#3a2c08') + T(122, 74, '12V', 11, '#3a2c08'), () => xfmr(),
  'Changes AC voltage up or down. The voltage ratio equals the turns ratio of the two coils, and the coils are not connected to each other.',
  'Linear power supplies, doorbells, audio amplifiers and battery chargers.',
  'Heavy block of steel plates with coils in the middle. The line-voltage side has thinner wire and higher resistance.',
  'It works only with changing current. Connect one to DC and it overheats.');
add('switching-transformer', 'Switching transformer', 'T', () => legs([56, 78, 100, 122, 144], 108) + B(38, 98, 124, 16, M.dark, 3) + B(44, 22, 112, 78, '#5b606c', 5) + B(58, 34, 84, 54, '#f0cf52', 3) + T(100, 66, 'EE25', 16, '#3a2c08'), () => xfmr(`<g stroke-dasharray="8 6">${s('M97 25V125M103 25V125', 3)}</g>`) + dot(64, 16) + dot(136, 16),
  'Works at tens or hundreds of kilohertz, so it can be tiny and still pass a lot of power.',
  'Phone chargers, PC and TV power supplies, LED drivers.',
  'Dark ferrite core wrapped in yellow tape, with pins on both sides.',
  'The tape and spacing keep line voltage away from the user. Never replace it with one that isn’t rated the same.');
add('autotransformer', 'Variable autotransformer', 'T', () => P('M40 126H160V136H40Z', M.dark) + V(46, 52, 108, 68, '#9aa2b1', '#c5cbd5') + T(94, 98, '0–130 V', 17, '#2b3240') + E(100, 50, 26, 8, M.dark) + B(76, 24, 48, 24, M.black, 6) + L('M100 27V37', '#fff', 4), () => s('M60 15H100' + 'a14 14 0 0 1 0 28'.repeat(4) + 'M100 127V135H60M100 135H165') + arr(165, 57, 118, 57, 14),
  'One winding does both jobs. A moving contact picks any voltage along it.',
  'Repair benches, for bringing old equipment up to voltage slowly, and labs.',
  'Heavy round case with a big dial marked in volts or percent. Often called a variac.',
  'It gives no isolation from the power line. Use an isolation transformer as well when you work on live equipment.');
add('current-transformer', 'Current transformer', 'CT', () => N('M70 104V143M130 104V143') + R(8, 51.5, 184, 17, K) + R(8, 54.5, 184, 11, M.red) + O(100, 60, 54, 26, '#3f7fc0') + R(8, 51.5, 94, 17, K) + R(8, 54.5, 94, 11, M.red) + T(100, 105, '100 A', 13), () => s('M15 40H185') + s('M50 110V80' + 'a12.5 12.5 0 0 1 25 0'.repeat(4) + 'V110') + s('M44 58H156', 3) + s('M50 110H20M150 110H180'),
  'The wire being measured passes through the ring, and a coil on the ring gives a small current in exact proportion.',
  'Clamp meters, energy monitors, electric meters and ground-fault breakers.',
  'Block or clip-on ring with a hole for a cable and a ratio such as 100 A : 50 mA.',
  'Never leave its output open while current flows. Dangerous voltage can build up unless it has a built-in resistor.');
}
