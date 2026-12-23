/* Component gallery: light, sound and motion; connectors and wire; boards and hardware; vacuum tubes */
{
const { S, K, M, P, F, L, Q, R, C, E, T, N, B, D, O, V, G, axial, legs, dip, glow, flag, s, dash, sf, sc, dot, st, ah, arr, res, cap, coil, dio, out, ic, cat, add } = ATLAS;

cat('outputs', 'Light, sound and motion', 'They turn electricity into something you can see, hear, feel or move.');
add('incandescent-lamp', 'Incandescent lamp', 'LA', () => glow(100, 60, 47) + F('M76 92Q74 82 66 74A38 38 0 1 1 134 74Q126 82 124 92Z', '#fff3c9') + L('M90 92L86 58M110 92L114 58', '#7d8594', 2.5) + L('M86 58q3.5-9 7 0t7 0 7 0 7 0', '#e8892b', 3.5) + P('M76 92Q74 82 66 74A38 38 0 1 1 134 74Q126 82 124 92Z') + B(76, 92, 48, 34, M.gold, 4) + L('M77 102L123 98M77 112L123 108', '#8f6a1c', 3) + P('M86 126H114L108 138H92Z', M.dark), () => sc(100, 75, 38) + (flag.iec ? s('M15 75H62M138 75H185M73 48L127 102M127 48L73 102') : s('M15 75H62M138 75H185M62 75H80a20 20 0 0 1 40 0H138')),
  'Current heats a thin tungsten wire until it glows.',
  'Older room lighting, oven lamps, indicator lamps.',
  'Glass bulb with a visible filament and a screw or bayonet base.',
  'Cold, its resistance is about a tenth of its hot value, so it draws a surge at switch-on.');
add('neon-lamp', 'Neon lamp', 'NE', () => N('M88 110V146M112 110V146', 3) + F('M74 112V44Q74 18 100 10Q126 18 126 44V112Z', '#ffe0c4') + F('M82 106V44Q84 34 92 34V106ZM118 106V44Q116 34 108 34V106Z', '#ff8a3c', .8) + L('M90 108V46M110 108V46', '#5b606c', 4) + P('M74 112V44Q74 18 100 10Q126 18 126 44V112Z'), () => sc(100, 75, 38) + s('M15 75H86M86 58V92M114 58V92M114 75H185') + dot(116, 99),
  'Gas between two electrodes glows orange above about 90 V.',
  'Indicator lights in power strips and kettles, screwdriver-style line testers.',
  'Tiny glass bulb with two metal rods and an orange glow.',
  'It always needs a series resistor. Old ones flicker before they fail.');
add('seven-segment-display', 'Seven-segment display', 'DS', () => legs([64, 82, 100, 118, 136], 4, 24, 3) + legs([64, 82, 100, 118, 136], 126, 146, 3) + B(48, 14, 104, 122, M.dark, 4) + G('translate(100 74) skewX(-6)', [['-19 -45H17L11 -36H-13Z', 1], ['21 -42V-4L12 -9V-34Z', 1], ['21 4V42L12 34V9Z', 1], ['-19 45H17L11 36H-13Z', 1], ['-23 4V42L-14 34V9Z', 0], ['-23 -42V-4L-14 -9V-34Z', 0], ['-19 0L-13 -5H11L17 0L11 5H-13Z', 1]].map(([d, on]) => F('M' + d, on ? '#ff5a4a' : '#686e7b')).join('')) + `<circle cx="136" cy="118" r="5" fill="#686e7b"/>`, () => s('M50 14H150V136H50ZM20 34H50M20 62H50M20 90H50M20 118H50M150 34H180M150 62H180M150 90H180M150 118H180') + s('M80 36H120M80 75H120M80 114H120M76 42V69M124 42V69M76 81V108M124 81V108', 6),
  'Seven LED bars, named a to g, that light up in patterns to show digits.',
  'Clocks, scales, microwave ovens, multimeters and lab supplies.',
  'Dark block with an “8” shape and usually ten pins.',
  'Common-anode and common-cathode types aren’t interchangeable. Each segment needs its own resistor.');
add('lcd-display', 'Character LCD', 'DS', () => B(8, 24, 184, 104, '#4b9468', 4) + B(20, 38, 160, 76, M.dark, 3) + B(32, 50, 136, 50, '#a9cf4e', 2) + T(100, 72, 'HELLO', 18, '#2e4a12', 'letter-spacing="4"') + T(100, 92, '25.4 °C', 16, '#2e4a12', 'letter-spacing="3"') + Array.from({ length: 12 }, (_, i) => `<circle cx="${28 + i * 11}" cy="31" r="3" fill="${M.gold}"/>`).join(''), () => ic(['VCC', 'GND', 'RS', 'EN'], ['D4', 'D5', 'D6', 'D7'], '16×2 LCD', 13),
  'Liquid crystals twist to block or pass light, forming letters. The backlight sits behind.',
  '3D printers, vending machines, hobby projects.',
  'Green or blue panel with a row of 16 solder points. 16×2 means 16 letters on 2 lines.',
  'A blank screen or a row of solid boxes usually means the contrast trimmer needs turning.');
add('oled-display', 'OLED display', 'DS', () => legs([76, 92, 108, 124], 10, 34, 3) + B(34, 24, 132, 112, '#3f6fb8', 5) + B(42, 42, 116, 76, '#15181f', 2) + L('M54 100L70 82L84 92L104 64L122 84L144 56', '#6fe0ff', 4) + T(72, 62, '3.3 V', 14, '#ffd95a') + [[42, 32], [158, 32], [42, 128], [158, 128]].map(([x, y]) => C(x, y, 4, M.white, 2)).join(''), () => ic(['GND', 'VCC'], ['SCL', 'SDA'], 'OLED', 14),
  'Each dot makes its own light, so black is truly black and no backlight is needed.',
  'Phones, watches, TVs, small sensor boards.',
  'Very thin glass panel. Hobby types have four pins for I²C.',
  'A picture that never changes slowly burns in. Dim it or move it around.');
add('speaker', 'Speaker', 'LS', () => D(100, 75, 66, M.dark) + D(100, 75, 54, '#6c7280') + D(100, 75, 42, '#4a4f5a') + D(100, 75, 18, '#878e9c') + [[56, 31], [144, 31], [56, 119], [144, 119]].map(([x, y]) => C(x, y, 4, M.metal, 2)).join(''), () => s('M70 52H94V98H70ZM94 52L134 22V128L94 98M20 62H70M20 88H70'),
  'A coil in a magnetic field moves a paper or plastic cone back and forth, which pushes the air.',
  'Radios, TVs, phones, computers, alarms.',
  'Round frame with a cone and a magnet at the back. Marked in ohms (4 Ω or 8 Ω) and watts.',
  'Touch a 1.5 V cell to its terminals for a moment: a good speaker clicks.');
add('buzzer', 'Buzzer', 'BZ', () => N('M82 104V143M118 104V130') + V(52, 44, 96, 56, M.black, '#565c69') + E(100, 44, 9, 4, '#15181f', 2) + T(72, 48, '+', 16), () => s('M62 104V46a38 38 0 0 1 76 0V104ZM80 104V140M120 104V140').replace('M62 104V46a38 38 0 0 1 76 0V104Z', 'M52 100a48 58 0 0 1 96 0ZM80 100V104M120 100V104'),
  'Makes a beep. An active buzzer sounds by itself from DC; a passive one needs a changing signal.',
  'Timers, alarms, microwave ovens, car warnings.',
  'Black round can with a hole on top. + marks the positive lead.',
  'Touch it to a battery: a steady tone means active, a single click means passive.');
add('headphones', 'Headphones', 'HP', () => P('M40 92V76a60 62 0 0 1 120 0V92H148V76a48 50 0 0 0-96 0V92Z', M.dark) + B(28, 78, 32, 54, M.red, 12) + B(140, 78, 32, 54, M.red, 12) + B(56, 82, 12, 46, M.black, 5) + B(132, 82, 12, 46, M.black, 5), () => s('M50 92a50 60 0 0 1 100 0') + s('M40 84H60V122H40ZM140 84H160V122H140ZM50 122V140M150 122V140'),
  'Two tiny speakers held close to your ears.',
  'Music, phone calls, gaming, monitoring sound.',
  'Usually 16–300 Ω. Low values suit phones; high values need an amplifier.',
  'Sound on one side only is nearly always a broken wire next to the plug.');
add('dc-motor', 'DC motor', 'M', () => N('M150 75H190', 7, M.steel) + N('M42 60H20M42 90H20', 6, M.gold) + B(136, 58, 18, 34, M.steel, 4) + B(40, 34, 100, 82, M.metal, 14) + R(52, 36, 12, 78, '#8d95a3') + B(40, 34, 100, 82, 'none', 14).replace(/<path[^>]*>/g, ''), () => sc(100, 75, 38) + s('M15 75H62M138 75H185') + st(100, 87, 'M', 34),
  'Current through coils in a magnetic field makes the shaft turn. Swap the wires and it turns the other way.',
  'Toys, fans, power tools, car windows, robots.',
  'Metal can with a shaft and two terminals.',
  'It draws many times its normal current when it starts or stalls. Drive it through a transistor or driver chip, never directly from a logic pin.');
add('stepper-motor', 'Stepper motor', 'M', () => N('M60 128V144', 4, M.red) + N('M74 128V144', 4, M.blue) + N('M88 128V144', 4, '#5fb562') + N('M102 128V144', 4, M.black) + B(38, 10, 124, 122, M.dark, 12) + B(50, 22, 100, 98, M.metal, 8) + D(100, 71, 30, '#c3c9d2') + D(100, 71, 10, M.steel) + [[62, 34], [138, 34], [62, 108], [138, 108]].map(([x, y]) => C(x, y, 5, '#4d525e', 2)).join(''), () => sc(124, 60, 34) + st(124, 71, 'M', 30) + s('M20 20H44a9 9 0 0 1 0 0M44 20a10 10 0 0 1 0 20 10 10 0 0 1 0 20 10 10 0 0 1 0 20H20') + s('M90 140V120a10 10 0 0 1 20 0 10 10 0 0 1 20 0 10 10 0 0 1 20 0V140'),
  'Turns in small, exact steps, so its position is known without a sensor.',
  '3D printers, CNC machines, scanners, camera sliders.',
  'Square body with four or more wires. Most turn 1.8° per step, or 200 steps per turn.',
  'Find a coil pair with a meter: two wires that show a few ohms belong together. Never unplug it while it is powered.');
add('servo-motor', 'Servo motor', 'M', () => N('M46 116C28 122 24 132 10 134', 3, M.orange) + N('M46 108C28 112 24 120 10 122', 3, M.red) + N('M46 124C30 132 26 142 10 146', 3, M.brown) + B(24, 60, 152, 16, '#4a78b8', 3) + B(44, 36, 112, 98, '#4a78b8', 5) + B(108, 20, 40, 18, '#3b639b', 4) + G('rotate(-18 128 14)', B(66, 6, 80, 15, M.white, 7) + `<circle cx="78" cy="13.5" r="2.5" fill="#39404c"/><circle cx="92" cy="13.5" r="2.5" fill="#39404c"/><circle cx="128" cy="13.5" r="4" fill="#8d95a3"/>`) + T(100, 104, 'SERVO', 17), () => ic(['V+', 'SIG', 'GND'], [], '', 13) + sc(118, 75, 24) + st(118, 84, 'M', 24),
  'A motor with gears and a position sensor. A control pulse tells it which angle to hold.',
  'Robot arms, RC cars and planes, camera gimbals.',
  'Small box with a plastic arm and three wires: brown or black ground, red power, orange or white signal.',
  'A pulse of about 1–2 ms, sent 50 times a second, sets the angle.');
add('solenoid', 'Solenoid', 'L', () => N('M70 112V143M100 112V143', 4, M.red) + N('M130 75H190', 18, M.steel) + B(24, 34, 116, 82, M.metal, 4) + B(38, 46, 88, 58, M.copper, 3, [50, 60, 70, 80, 90, 100, 110].map((x) => L(`M${x} 47V103`, '#a35b26', 2.5)).join('')), () => coil() + s('M58 92H150V104H58ZM150 98H176') + arr(162, 122, 188, 122, 11),
  'A coil pulls an iron rod inward when current flows.',
  'Door locks, pinball machines, water valves, car starters.',
  'Metal frame with a coil and a sliding rod.',
  'Add a diode across it, and don’t leave it on for long unless it is rated for continuous use.');
add('fan', 'Cooling fan', 'M', () => N('M156 124C176 128 172 144 190 144', 4, M.red) + B(34, 8, 132, 132, M.dark, 10) + D(100, 74, 60, '#262a32') + [0, 60, 120, 180, 240, 300].map((a) => G(`rotate(${a} 100 74)`, P('M94 58C84 40 92 22 112 20C124 30 120 48 108 58Z', '#8b92a0', 2.5))).join('') + D(100, 74, 20, M.metal) + [[46, 20], [154, 20], [46, 128], [154, 128]].map(([x, y]) => C(x, y, 5, '#8b92a0', 2)).join(''), () => sc(100, 75, 42) + s('M15 75H58M142 75H185') + s('M100 75C84 58 88 42 100 42S116 58 100 75C116 92 112 108 100 108S84 92 100 75'),
  'A small brushless motor moves air across hot parts.',
  'Computers, power supplies, projectors, 3D printers.',
  'Square frame marked with a voltage, often 12 V. The third wire reports the speed and the fourth controls it.',
  'Arrows on the frame show the airflow. Hold the blades still when you blow out dust with air.');
add('heating-element', 'Heating element', 'HE', () => (() => { const d = 'M44 28H164a15 15 0 0 1 0 30H78a15 15 0 0 0 0 30H164a15 15 0 0 1 0 30H44'; return N('M10 28H44M10 118H44', 7) + L(d, K, 19) + L(d, '#e2643a', 13) + L('M48 25H160M80 55H160M80 85H160M48 115H160', '#ffb27a', 3); })(), () => s('M15 75H50M50 56H150V94H50ZM150 75H185M70 56V94M90 56V94M110 56V94M130 56V94'),
  'A resistor made on purpose to get hot.',
  'Kettles, toasters, ovens, soldering irons, 3D printer beds.',
  'Metal tube, coil of shiny nichrome wire, or a flat ceramic plate.',
  'A 1200 W element on 120 V measures about 12 Ω. Infinite resistance means it has burned out.');

cat('connectors', 'Connectors and wire', 'They carry current between parts and let you join and separate circuits.');
const plugS = () => s('M15 75H92M80 58L97 75L80 92M185 75H120M136 58L119 75L136 92').replace('M136 58L119 75L136 92', 'M108 58L125 75L108 92').replace('M185 75H120', 'M185 75H125');
add('wire', 'Hook-up wire', 'W', () => N('M8 50H192', 14, M.red) + L('M8 46H150', 'rgba(255,255,255,.45)', 3) + N('M152 50H192', 6, M.copper) + N('M8 100H150', 14, M.blue) + L('M8 96H140', 'rgba(255,255,255,.45)', 3) + [-7, -2.4, 2.4, 7].map((y) => N(`M152 ${100 + y * .8}L190 ${100 + y * 2}`, 2.5, M.copper)).join(''), () => s('M15 45H185M100 45V75') + dot(100, 45, 6) + s('M15 110H84a16 16 0 0 1 32 0H185M100 75V140'),
  'Copper with plastic insulation. Solid wire keeps its shape; stranded wire bends without breaking.',
  'Every circuit.',
  'Size is given in AWG. A smaller AWG number means a thicker wire. In the symbol, a dot means the wires are joined.',
  'Pick a wire thick enough for the current: 22 AWG suits most small electronics.');
add('jumper-wires', 'Jumper wires', 'W', () => N('M44 40C90 10 110 80 156 46', 7, M.red) + N('M44 76C90 46 110 116 156 82', 7, '#5fb562') + N('M44 112C90 82 110 146 156 116', 7, M.blue) + [40, 76, 112].map((y, i) => N(`M8 ${y}H26`, 3, M.gold) + B(24, y - 8, 28, 16, M.dark, 3) + B(150, y - 2, 28, 16, M.dark, 3) + N(`M178 ${y + 6}H193`, 3, M.gold)).join(''), () => s('M20 75Q100 10 180 75') + dot(20, 75, 6) + dot(180, 75, 6),
  'Ready-made short wires with pins or sockets on the ends.',
  'Breadboards, Arduino projects and quick tests.',
  'Sold as male-male, male-female and female-female.',
  'When a breadboard circuit acts strangely, swap the jumper wires first. They often break inside.');
add('pin-header', 'Pin header', 'J', () => [0, 1, 2, 3, 4, 5].map((i) => N(`M${38 + i * 25} 14V136`, 6, M.gold)).join('') + [0, 1, 2, 3, 4, 5].map((i) => B(26 + i * 25, 62, 24, 28, M.black, 4)).join(''), () => s('M70 14H130V136H70Z') + [32, 60, 90, 118].map((y, i) => sc(100, y, 6) + s(`M106 ${y}H180`) + st(82, y + 5, i + 1, 13)).join(''),
  'A row of metal pins on a plastic strip that a cable or board plugs onto.',
  'Arduino boards, PC motherboards, sensor modules.',
  'Pins are usually 2.54 mm (0.1 inch) apart. The strip snaps to length.',
  'Plug the pins into a breadboard to hold them straight while you solder.');
add('terminal-block', 'Screw terminal block', 'J', () => legs([50, 100, 150], 116, 144, 5) + B(22, 26, 156, 94, '#4b9468', 4) + [50, 100, 150].map((x) => D(x, 48, 15, M.metal) + L(`M${x - 9} ${51}L${x + 9} ${45}`, '#4d525e', 4) + B(x - 15, 78, 30, 28, '#24513a', 2)).join('') + L('M75 27V119M125 27V119', K, 2.5), () => [32, 75, 118].map((y) => sc(70, y, 9) + s(`M79 ${y}H180M63 ${y + 7}L77 ${y - 7}`)).join(''),
  'Clamps bare wires under a screw, so no soldering is needed.',
  'Power inputs, relay boards, thermostats, amplifiers.',
  'Green or blue block with a row of screws and wire holes.',
  'Strip about 6 mm of wire, and tug gently to check that it is held. Don’t tin stranded wire: it works loose.');
add('barrel-jack', 'DC barrel jack', 'J', () => legs([70, 104, 138], 108, 143, 6) + B(26, 42, 34, 68, M.black, 4) + B(56, 34, 118, 78, M.black, 5) + D(44, 76, 24, '#565c69') + D(44, 76, 15, '#15181f') + D(44, 76, 5, M.metal), () => s('M40 40H150V52H40ZM150 46H184M46 100L66 84L82 100H184') + s('M184 74H132V94') + ah(132, 98, 90, 12) + st(52, 28, '+ center pin', 13, 'start'),
  'The round socket that a power adapter plugs into.',
  'Routers, laptops, LED strips, Arduino boards.',
  'Sizes such as 5.5 × 2.1 mm give the outer and inner width. It often has a third pin that switches off a battery.',
  'Polarity isn’t universal. Check the small plug drawing on the label first.');
add('usb-connector', 'USB connector', 'J', () => N('M8 48H60', 14, M.dark) + B(48, 26, 72, 44, M.dark, 6) + B(116, 30, 64, 36, M.metal, 2) + Q(136, 37, 10, 8, M.dark, 1, 1.5) + Q(136, 52, 10, 8, M.dark, 1, 1.5) + T(84, 53, 'A', 18) + N('M8 112H60', 14, M.dark) + B(48, 90, 72, 44, M.dark, 6) + B(116, 100, 46, 24, M.metal, 11) + T(84, 118, 'C', 18), () => ic(['VBUS', 'D−', 'D+', 'GND'], [], 'USB', 14),
  'Carries power and data in one cable.',
  'Computers, phones, chargers, keyboards.',
  'Type A is flat and fits one way. Type C is small and oval and fits both ways.',
  'Basic USB gives 5 V. USB-C can go up to 48 V, but only after the charger and device agree on it.');
add('audio-jack', 'Audio plug and jack', 'J', () => N('M8 75H40', 10, M.dark) + B(34, 52, 66, 46, M.dark, 8) + B(98, 62, 32, 26, M.gold, 2) + B(130, 62, 20, 26, M.gold, 2) + P('M150 62H172Q178 66 182 75Q178 84 172 88H150Z', M.gold) + R(128, 62, 5, 26, '#20242c') + R(148, 62, 5, 26, '#20242c'), () => s('M46 28H66V122H46ZM185 40H110L94 58L80 44M185 75H100L84 92L72 78M66 122V132H185'),
  'Connects headphones, microphones and audio lines. Tip is left, ring is right, sleeve is ground.',
  'Phones, guitars, mixers, computers.',
  'Three black rings mean four contacts (with microphone); two rings mean stereo; one ring means mono. Sizes: 2.5, 3.5 and 6.35 mm.',
  'Crackling often comes from dirt in the socket. Clean it with a dry cotton swab.');
add('banana-plug', 'Banana plug', 'J', () => N('M8 75H40', 10, M.red) + B(34, 50, 84, 50, M.red, 10) + L('M50 64V88M60 64V88M70 64V88', '#a5342a', 3) + P('M118 66H186Q194 75 186 84H118Z', M.gold) + P('M128 66Q152 52 176 66M128 84Q152 98 176 84', 'none', 3.5), plugS,
  'A springy single plug for test leads.',
  'Multimeters, lab power supplies, speakers.',
  '4 mm plug, usually red for plus and black for minus.',
  'To measure line voltage, use fully shrouded plugs and leads with a CAT rating.');
add('bnc-connector', 'BNC connector', 'J', () => N('M8 75H52', 14, M.dark) + B(46, 54, 30, 42, M.steel, 3) + B(74, 42, 72, 66, M.metal, 5) + L('M84 44V106M94 44V106M104 44V106', '#7d8594', 2.5) + L('M118 62Q130 62 132 84', K, 6) + B(144, 54, 34, 42, M.steel, 3) + N('M178 75H190', 4, M.gold), () => sc(110, 75, 30) + dot(110, 75, 7) + s('M15 75H104M110 105V132M94 132H126M101 139H119M107 146H113'),
  'A quick-lock connector for coaxial cable, whose outer shield keeps out noise.',
  'Oscilloscopes, signal generators, security cameras.',
  'Round metal connector that locks with a quarter turn.',
  'There are 50 Ω and 75 Ω versions. Match the cable and the equipment.');
add('rj45-connector', 'RJ45 network plug', 'J', () => N('M100 118V146', 22, M.blue) + B(54, 20, 92, 102, '#dfeaf2', 4) + ['#e88b3a', '#f7c9a0', '#5fb562', '#4a7fd6', '#a9c4ea', '#a9dcb0', '#8a5a3a', '#cdb098'].map((c, i) => R(62 + i * 9.7, 50, 6, 60, c) + R(62 + i * 9.7, 22, 6, 26, M.gold)).join('') + B(54, 20, 92, 102, 'none', 4).replace(/<path[^>]*>/, '') + B(76, 66, 48, 34, '#cfdde7', 3), () => s('M50 20H150V130H50Z') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => s(`M${61 + i * 11} 20V46`, 3.5)).join('') + s('M80 130V112H120V130') + st(61, 64, '1', 14) + st(138, 64, '8', 14),
  'The eight-wire plug for wired networks.',
  'Routers, computers, cameras, smart TVs.',
  'Clear plastic plug with eight gold contacts and a locking tab.',
  'Use the same color order (T568A or T568B) at both ends.');
add('d-sub-connector', 'D-sub connector', 'J', () => B(8, 44, 184, 66, M.steel, 5) + C(22, 77, 7, M.white, 2.5) + C(178, 77, 7, M.white, 2.5) + P('M44 52H156Q164 52 162 60L154 96Q152 102 146 102H54Q48 102 46 96L38 60Q36 52 44 52Z', '#4a78b8') + [0, 1, 2, 3, 4].map((i) => C(60 + i * 20, 68, 5, M.gold, 2)).join('') + [0, 1, 2, 3].map((i) => C(70 + i * 20, 87, 5, M.gold, 2)).join(''), () => s('M60 14L132 28V122L60 136Z') + [36, 56, 76, 96, 116].map((y) => sc(80, y, 5, 3)).join('') + [46, 66, 86, 106].map((y) => sc(110, y, 5, 3)).join(''),
  'A D-shaped metal shell that can be plugged in only one way.',
  'RS-232 serial ports, industrial controls, car diagnostic tools, old monitors (VGA).',
  'DE-9 has nine pins in two rows; VGA has fifteen in three rows.',
  'On an RS-232 port, pins 2 and 3 are data and pin 5 is ground.');
add('alligator-clip', 'Alligator clip', 'J', () => N('M8 86H44', 7, M.red) + P('M36 72L104 60L188 78L186 84L104 80L36 94Z', M.metal) + P('M36 100L104 104L188 88L186 82L166 86L160 82L152 88L146 84L138 91L132 86L124 92L118 88L104 90L36 78Z', M.steel) + P('M30 66L98 50Q108 60 100 74L32 86Z', M.red) + P('M30 84L98 88Q106 100 98 110L32 104Z', '#b83a30'), () => s('M15 75H110L160 48M110 75L160 102M126 62L132 70M140 55L146 64M126 88L132 80M140 95L146 86'),
  'A toothed spring clip for a temporary connection.',
  'Test leads, battery chargers, classroom experiments.',
  'Metal jaws with a colored plastic sleeve.',
  'Only for low voltages. The bare metal is easy to touch or to short against something.');
add('ic-socket', 'IC socket', 'XU', () => { let q = ''; for (let i = 0; i < 7; i++) { const x = 40 + i * 20; q += N(`M${x} 112V142`, 3) + ''; } q += P('M22 32H178V116H22ZM54 60V90H146V60Z', M.dark) + F('M55.5 61.5H144.5V88.5H55.5Z', M.dark); for (let i = 0; i < 7; i++) { const x = 40 + i * 20; q += Q(x - 5, 40, 10, 11, M.gold, 1, 2) + Q(x - 5, 98, 10, 11, M.gold, 1, 2); } return q + P('M22 64a10 10 0 0 1 0 20Z', '#8b92a0', 2.5); }, () => s('M56 14H144V136H56ZM88 14a12 12 0 0 0 24 0') + [36, 62, 88, 114].map((y, i) => s(`M24 ${y}H56M144 ${y}H176`) + st(68, y + 5, i + 1, 13) + st(132, y + 5, 8 - i, 13)).join(''),
  'Soldered to the board so that the chip can be plugged in and changed.',
  'Prototypes, programmable chips and repair work.',
  'Plastic frame with the same pin spacing as the chip and a notch at one end.',
  'Line up the notch on the chip with the notch on the socket, and press evenly so no pin folds under.');
add('antenna', 'Antenna', 'AE', () => N('M100 112L140 10', 5) + N('M100 112L118 66', 9) + D(141, 9, 6, M.metal) + D(100, 112, 14, M.dark) + B(60, 118, 80, 22, M.dark, 5), () => s('M100 140V22M62 22L100 66L138 22'),
  'Turns electrical signals into radio waves and radio waves back into signals.',
  'Radios, Wi-Fi, phones, GPS, TV.',
  'Telescopic rod, short rubber stick, or a zigzag copper track on a board.',
  'Its length depends on frequency. A quarter-wave antenna for 433 MHz is about 17 cm long.');
add('ground', 'Ground connection', 'GND', () => N('M8 34H64Q96 34 96 62', 9, '#5fb562') + P('M78 62H122V74H78Z', M.gold) + P('M90 74H110V134L100 146L90 134Z', M.copper) + L('M95 80V128', 'rgba(255,255,255,.45)', 3) + D(112, 68, 7, M.metal) + P('M30 112H84M116 112H170', 'none', 4) + L('M42 122L52 114M62 122L72 114M128 122L138 114M148 122L158 114', K, 3), () => s('M54 20V62M26 62H82M36 76H72M46 90H62') + st(54, 118, 'earth', 14) + s('M146 20V62M120 62H172M128 62L118 80M146 62L136 80M164 62L154 80') + st(146, 118, 'chassis', 14),
  'The point that all voltages in a circuit are measured from. An earth ground is also joined to the soil for safety.',
  'Every circuit has a ground; every metal appliance has a ground wire.',
  'Green or bare copper in house wiring, usually black in low-voltage circuits.',
  'Never cut off the ground pin of a plug. It can save your life.');
add('test-point', 'Test point', 'TP', () => B(20, 92, 160, 40, '#4b9468', 4, L('M20 112H72M128 112H180', '#8fd0a5', 5)) + C(100, 112, 22, M.gold) + P('M84 108V62a16 16 0 0 1 32 0V108H106V64a6 6 0 0 0-12 0V108Z', M.metal), () => s('M15 90H185M100 90V60') + sc(100, 47, 12) + st(136, 50, 'TP1', 18),
  'A pad or loop placed there so you can touch it with a meter or scope probe.',
  'Checking and repairing circuit boards.',
  'Bare round pad or small metal loop labeled TP and a number.',
  'Service manuals list the voltage each point should have. Compare them to find the fault.');

cat('hardware', 'Boards and hardware', 'What the parts are built on, and what keeps them cool.');
add('breadboard', 'Breadboard', '—', () => B(8, 12, 184, 126, '#f4f5f7', 5, R(8, 71, 184, 8, '#d3d8df') + L('M18 20H182', M.red, 2.5) + L('M18 130H182', '#4a7fd6', 2.5)) + Array.from({ length: 17 }, (_, i) => [29, 42, 51, 60, 88, 97, 106, 121].map((y) => R(18 + i * 10, y - 2, 4.5, 4.5, '#4d525e', 1)).join('')).join(''), () => s('M20 24H180M20 126H180') + [40, 70, 100, 130, 160].map((x) => s(`M${x} 42V68M${x} 82V108`, 5)).join('') + dash('M20 75H180'),
  'Build circuits without soldering. Metal clips under the holes join them in groups of five.',
  'Learning, testing ideas, prototypes.',
  'White block with rows of holes. The long outer rows carry power. The symbol view shows how the holes are joined.',
  'On some long boards the power rows are split in the middle. Bridge them with a wire.');
add('printed-circuit-board', 'Printed circuit board', 'PCB', () => B(14, 14, 172, 122, '#3f9068', 6, L('M30 40H70L90 60H130L150 40H172M30 74H60L80 94H120M30 110H90L104 122M150 60V96L130 116H172', '#8fd8ae', 4)) + [[30, 40], [172, 40], [30, 74], [120, 94], [30, 110], [104, 122], [150, 60], [172, 116]].map(([x, y]) => C(x, y, 6, M.gold, 2) + `<circle cx="${x}" cy="${y}" r="2.2" fill="#20242c"/>`).join('') + B(74, 66, 38, 20, M.dark, 2), () => s('M20 20H180V130H20ZM40 50H80L100 70H140V100H160M40 100H90') + [[40, 50], [160, 100], [40, 100], [90, 100]].map(([x, y]) => sc(x, y, 6)).join(''),
  'Copper tracks on a fiberglass board join the parts and hold them in place.',
  'Practically every electronic device.',
  'Usually green, but any color is possible. Simple boards have one or two copper layers; phones have ten or more.',
  'Hold it up to a bright light to follow hidden tracks, and clean off corrosion before you judge a joint.');
add('heat-sink', 'Heat sink', 'HS', () => [0, 1, 2, 3, 4, 5, 6].map((i) => B(22 + i * 24, 18, 12, 92, '#9aa2b1', 2)).join('') + B(16, 100, 168, 28, '#7d8594', 3) + C(56, 114, 5, M.white, 2.5) + C(144, 114, 5, M.white, 2.5), () => s('M30 120H170V104H158V36H146V104H130V36H118V104H100V36H88V104H72V36H60V104H42V36H30Z', 3.5),
  'Spreads heat over a large surface so that air can carry it away.',
  'Processors, voltage regulators, power transistors, LEDs.',
  'Aluminum or copper block with fins, often black.',
  'Always use thermal paste or a pad: air trapped in the joint holds the heat in.');
add('fuse-holder', 'Fuse holder', 'XF', () => legs([44, 156], 100, 143, 5) + B(24, 84, 152, 24, M.dark, 4) + B(48, 48, 104, 30, M.glass, 3) + L('M52 63H148', '#6a7080', 2.5) + B(34, 45, 26, 36, M.metal, 4) + B(140, 45, 26, 36, M.metal, 4) + P('M36 86V60Q32 50 40 46M58 86V60Q62 50 54 46', 'none', 4) + P('M142 86V60Q138 50 146 46M164 86V60Q168 50 160 46', 'none', 4), () => s('M15 75H40M160 75H185') + sc(45, 75, 5) + sc(155, 75, 5) + (flag.iec ? s('M50 75H150M66 60H134V90H66Z') : s('M50 75H60Q80 40 100 75T140 75H150')),
  'Holds a fuse so you can change it without soldering.',
  'Equipment back panels, car wiring, power supply boards.',
  'Two spring clips on a board, or a screw cap on a panel.',
  'Loose clips make heat and can melt the holder. Bend them gently for a firm grip.');

cat('tubes', 'Vacuum tubes', 'The parts that came before transistors. A heated cathode sends electrons through a vacuum.');
const tube = (inner, tip = 1) => legs([70, 85, 100, 115, 130], 120, 145, 3) + F('M62 118V46Q62 14 100 12Q138 14 138 46V118Z', M.glass, .9) + inner + (tip ? P('M94 13L100 4L106 13Z', M.glass) : '') + L('M70 100V48Q71 30 84 23', 'rgba(255,255,255,.9)', 4) + P('M62 118V46Q62 14 100 12Q138 14 138 46V118Z') + B(58, 112, 84, 14, M.dark, 4);
const env = () => sc(100, 72, 54), plate = s('M72 42H128M100 42V6'), kath = s('M74 104V98H126V104M74 104V146') , heat = s('M92 146V122L100 110L108 122V146', 3), grid = (y) => `<path d="M30 ${y}H60" fill="none" stroke="${S}" stroke-width="4"/><path d="M68 ${y}H134" fill="none" stroke="${S}" stroke-width="4" stroke-dasharray="10 7"/>`;
add('diode-tube', 'Diode tube', 'V', () => tube(B(80, 36, 40, 66, '#8d95a3', 4) + L('M100 102V112', '#ff9b3d', 6)), () => env() + plate + kath + heat + st(118, 15, 'A', 15) + st(60, 140, 'K', 16),
  'The hot cathode gives off electrons. They reach the plate only when it is positive, so current flows one way.',
  'Rectifiers in old radios and some guitar amplifiers.',
  'Glass bulb with a metal cylinder inside and pins at the bottom.',
  'It takes some seconds to warm up. Tube circuits hold hundreds of volts, even after they are switched off.');
add('triode', 'Triode', 'V', () => tube(B(76, 34, 48, 26, '#8d95a3', 3) + L('M80 68H120M80 75H120M80 82H120', '#c8a24a', 3) + B(92, 60, 16, 44, '#ff9b3d', 3)), () => env() + plate + grid(70) + kath + heat + st(24, 62, 'G', 16),
  'A wire grid between cathode and plate controls the electron flow. A small grid voltage controls a large current, so it amplifies.',
  'Hi-fi and guitar amplifiers, early radio and computers.',
  'Glass tube with nine pins. The 12AX7 (ECC83) holds two triodes.',
  'Let it cool before you pull it, and pull it straight up so that no pin bends.');
add('pentode', 'Pentode', 'V', () => tube(B(74, 30, 52, 74, '#5b606c', 4) + L('M82 42V92M91 42V92M109 42V92M118 42V92', '#8d95a3', 3) + B(95, 40, 10, 66, '#ff9b3d', 2)), () => env() + s('M72 34H128M100 34V6') + grid(50) + grid(66).replace('M30 66H60', 'M60 66H60') + s('M140 66H176') + grid(82) + kath + heat,
  'Adds two more grids to a triode, which gives higher gain and works better at high frequency.',
  'Power stages of guitar amplifiers and radio transmitters.',
  'Larger glass tube, for example EL34 or EL84.',
  'A plate that glows red means far too much current. Switch off at once.');
add('nixie-tube', 'Nixie tube', 'V', () => glow(100, 66, 54, '#ffb067') + tube(`<text x="100" y="92" font-size="62" fill="none" stroke="#ff7a1f" stroke-width="5" text-anchor="middle" font-family="Inter,Arial,sans-serif">8</text>` + L('M74 34H126M74 44H126M74 54H126M74 64H126M74 74H126M74 84H126M74 94H126', '#7d8594', 1)), () => env() + plate + [72, 86, 100, 114, 128].map((x, i) => s(`M${x} 84V146`, 3) + st(x, 78, ['1', '2', '3', '…', '0'][i], 13)).join('') + dot(134, 50),
  'Ten wire digits stacked in neon gas. The one that is switched on glows orange.',
  'Clocks and measuring instruments of the 1950s to 1970s; popular again in hobby clocks.',
  'Glass tube with fine wire digits inside.',
  'Needs about 170 V, enough to hurt you badly. Limit the current with a resistor.');
add('cathode-ray-tube', 'Cathode ray tube', 'V', () => N('M8 66H24M8 75H24M8 84H24', 3) + P('M24 60H78L142 16H160V134H142L78 90H24Z', '#7d8896') + P('M160 14Q184 75 160 136H150Q156 75 150 14Z', '#a9d5c8') + B(66, 52, 26, 46, M.copper, 4) + L('M34 75H100L160 48', '#7dffb2', 3), () => s('M20 58H74L140 18Q172 75 140 132L74 92H20ZM34 66V84M46 66V84') + s('M92 58H112M92 92H112') + dash('M54 75H100L146 54'),
  'Fires a beam of electrons at a glowing screen and steers it with magnets or charged plates.',
  'Old TVs, monitors and analog oscilloscopes.',
  'Heavy glass funnel with a wide screen.',
  'It can hold over 20,000 V for days after being unplugged, and it can implode. Leave it to trained people.');
}
