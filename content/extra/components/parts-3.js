/* Component gallery: sensors, switches and relays, protection, power sources, timing */
{
const { S, K, M, P, F, L, Q, R, C, E, T, N, B, D, O, V, G, axial, legs, to92, dip, led, flag, s, dash, sf, sc, dot, st, ah, arr, res, cap, coil, dio, out, inn, ic, no, cat, add } = ATLAS;

cat('sensors', 'Sensors', 'They turn heat, light, sound, motion or pressure into an electrical signal.');
add('thermocouple', 'Thermocouple', 'TC', () => N('M150 60C110 56 96 66 60 74', 5, M.red) + N('M150 90C110 94 96 84 60 76', 5, M.yellow) + D(52, 75, 10, M.metal) + B(140, 44, 44, 62, '#f0c23f', 5) + R(150, 54, 24, 6, '#7a5a08', 3) + T(162, 92, 'K', 20, '#3a2c08'), () => s('M185 45H100L45 75L100 105H185') + dot(45, 75, 6) + st(122, 36, '+', 20) + st(122, 130, '−', 20),
  'Two different metals joined at a point. The hot joint makes a tiny voltage that depends on temperature.',
  'Ovens, kilns, gas appliances, engines and multimeter temperature probes.',
  'Two thin wires welded into a bead. In the American color code a yellow plug means type K, and the red wire is negative.',
  'The signal is only about 41 µV per °C for type K, so it needs a special amplifier.');
add('rtd', 'RTD (Pt100)', 'RT', () => N('M104 66H140C160 66 160 50 190 50', 4, M.red) + N('M104 84H140C160 84 160 100 190 100', 4, M.white) + B(14, 58, 104, 34, M.metal, 10) + B(106, 54, 26, 42, M.dark, 5), () => res() + s('M62 118H78L136 34') + st(166, 26, 'Pt100', 16),
  'A platinum element whose resistance rises with temperature in a very regular, repeatable way.',
  'Industrial process control, laboratories and food production.',
  'Steel probe with two, three or four wires. Pt100 reads 100 Ω at 0 °C and about 138.5 Ω at 100 °C.',
  'The third and fourth wires cancel out the resistance of the cable.');
add('temperature-sensor-ic', 'Temperature sensor chip', 'U', () => to92('LM35|°C'), () => s('M50 28H150V108H50ZM15 68H50M150 68H185M100 108V142') + st(100, 62, 't°', 26) + st(56, 90, '+V', 14, 'start') + st(144, 90, 'OUT', 14, 'end') + st(110, 134, 'GND', 13, 'start'),
  'Gives a voltage or digital reading that is already in degrees, with no calibration needed.',
  'Room thermometers, weather stations and overheating protection.',
  'TO-92 case that looks like a transistor. The LM35 gives 10 mV per °C; the DS18B20 is digital.',
  'Fitted backward, it gets hot at once. Check the pin order before you power it.');
add('humidity-sensor', 'Humidity sensor', 'U', () => legs([70, 90, 110, 130], 112) + B(54, 10, 92, 106, '#e8f0f5', 6, [0, 1, 2, 3, 4].map((i) => [0, 1, 2, 3].map((k) => R(66 + k * 18, 24 + i * 16, 13, 9, '#5b7d96', 2)).join('')).join('')), () => ic(['VCC', 'GND'], ['DATA'], 'humidity', 14) + st(80, 76, '%RH', 16),
  'Senses moisture in the air through a layer that absorbs water and changes its electrical properties.',
  'Weather stations, greenhouses, incubators and ventilation control.',
  'White or blue slotted plastic case with four pins (DHT11, DHT22).',
  'Read a DHT11 no more than once a second. Condensation or solvent fumes spoil its accuracy.');
add('hall-sensor', 'Hall effect sensor', 'U', () => to92('A3144|HALL') + G('translate(150 20)', B(0, 0, 38, 24, M.red, 3) + B(0, 24, 38, 24, '#4a7fd6', 3) + T(19, 18, 'N', 15) + T(19, 42, 'S', 15)), () => s('M60 34H140V114H60ZM60 34L140 114M140 34L60 114M15 74H60M140 74H185M100 34V10M100 114V142'),
  'Gives a signal when a magnet comes near. Nothing touches, so nothing wears out.',
  'Brushless motors, laptop lid switches, e-bike throttles, speed sensors in cars.',
  'Small three-pin package like a transistor.',
  'Many types need a pull-up resistor and respond to only one pole of the magnet.');
add('ultrasonic-sensor', 'Ultrasonic distance sensor', 'U', () => legs([82, 94, 106, 118], 110, 143, 3) + B(10, 30, 180, 84, '#3f78b8', 5) + D(54, 70, 34, M.metal) + D(54, 70, 23, '#8d95a3') + D(146, 70, 34, M.metal) + D(146, 70, 23, '#8d95a3') + Q(88, 38, 24, 12, M.steel, 5, 2.5) + T(100, 92, 'T  R', 12), () => ic(['VCC', 'GND'], ['TRIG', 'ECHO'], 'ultrasonic', 13) + s('M92 71a14 14 0 0 1 0 22M101 64a23 23 0 0 1 0 36', 3),
  'Sends a sound pulse too high to hear and times the echo. The time gives the distance.',
  'Parking sensors, robots, liquid level meters.',
  'Board with two silver “eyes”: one sends, the other receives. HC-SR04 is the common one.',
  'Distance in cm ≈ echo time in µs ÷ 58. Soft or slanted surfaces give a weak echo.');
add('pir-sensor', 'PIR motion sensor', 'U', () => legs([84, 100, 116], 116, 144, 3) + B(28, 98, 144, 24, '#4b9468', 3) + F('M44 98A56 74 0 0 1 156 98Z', '#f4f6f8') + L('M72 97Q72 52 92 28M128 97Q128 52 108 28M50 72H150M66 46H134', '#b9c2cd', 2.5) + P('M44 98A56 74 0 0 1 156 98Z') , () => ic(['VCC', 'GND'], ['OUT'], 'motion (PIR)', 14) + st(108, 56, 'IR', 18),
  'Detects the moving heat of people and animals.',
  'Automatic lights, burglar alarms and automatic doors.',
  'White faceted plastic dome on a small board.',
  'It needs up to a minute to settle after power-on, and it sees movement, not presence.');
add('microphone', 'Electret microphone', 'MK', () => N('M82 100V143M118 100V143') + V(58, 40, 84, 60, M.metal, '#33373f', '') + [[-22, 0], [-8, -4], [8, -4], [22, 0], [0, 4]].map(([x, y]) => `<circle cx="${100 + x}" cy="${40 + y}" r="2.2" fill="#aab0bc"/>`).join(''), () => sc(92, 75, 34) + s('M58 38V112M121 58H185M121 92H185'),
  'Sound moves a thin charged film, and the changing gap makes a small voltage.',
  'Phones, headsets, voice recorders and toys.',
  'Small metal can with a felt or mesh front and two solder pads. The pad joined to the case is negative.',
  'It needs a supply through a resistor of a few kilohms to work.');
add('piezo-sensor', 'Piezo disc', 'BZ', () => N('M112 62C140 50 150 30 190 28', 4, M.red) + N('M136 100C156 108 166 116 190 116', 4, M.black) + D(88, 76, 56, M.gold) + D(88, 76, 37, M.cream) + D(112, 62, 5, M.metal) + D(137, 99, 5, M.metal), () => s('M15 75H80M80 46V104M120 46V104M120 75H185M90 50H110V100H90Z'),
  'Makes a voltage when bent or struck. It also works in reverse: a voltage makes it bend and click.',
  'Drum triggers, knock sensors, guitar pickups, lighters and small buzzers.',
  'Thin brass disc with a white ceramic center and two wires.',
  'A hard hit can make more than 50 V. Put a resistor and a clamp diode before a chip input.');
add('strain-gauge', 'Strain gauge', 'RG', () => B(22, 32, 156, 86, '#f0c98a', 6) + L('M22 60H56M56 60V46H140V54H64V62H140V70H64V78H140V86H64V94H140V102H56V88H22', '#8a5a1a', 5) , () => res() + arr(100, 20, 100, 52) + arr(100, 130, 100, 98) + st(124, 34, 'F', 18),
  'A foil track that gets slightly longer and thinner when stretched, so its resistance rises.',
  'Digital scales, load cells, bridges and aircraft testing.',
  'Thin plastic film with a fine zigzag metal pattern. A load cell is a metal bar with gauges glued inside.',
  'The change is tiny, so four are joined in a bridge circuit and read with an amplifier such as the HX711.');
add('gas-sensor', 'Gas sensor', 'U', () => legs([76, 92, 108, 124], 108) + P('M50 98H150V112H50Z', '#c9782f') + V(56, 40, 88, 58, M.metal, '#8d95a3', '') + L('M64 38H136M70 33H130M70 44H130M80 30V50M93 29V52M107 29V52M120 30V50', '#4d525e', 1.8), () => sc(100, 75, 44) + s('M15 50H64M15 100H64M136 50H185M136 100H185') + s('M68 58h6' + ATLAS.zigzag(74, 58, 52, 8) + 'h6', 3) + s('M76 98V88H124V98', 3),
  'A heated element changes resistance when certain gases touch it.',
  'Gas leak alarms, breath testers, air quality monitors.',
  'Metal can with a mesh top, often on a small board. The MQ series is common: MQ-2 smoke, MQ-7 carbon monoxide.',
  'It gets warm and needs a warm-up. Never use a hobby sensor in place of a certified gas or CO alarm.');
add('accelerometer', 'Accelerometer and gyroscope', 'U', () => legs([48, 63, 78, 93, 108, 123, 138, 153], 104, 142, 3) + B(30, 20, 140, 92, '#3f6fb8', 5) + B(78, 40, 40, 40, M.dark, 3) + T(98, 65, 'MPU', 12) + C(42, 32, 5, M.white, 2.5) + C(158, 32, 5, M.white, 2.5) + L('M132 76V54M132 76H154', '#fff', 3) + T(132, 50, 'Y', 11) + T(161, 80, 'X', 11), () => ic(['VCC', 'GND', 'INT'], ['SDA', 'SCL', 'ADR'], 'accelerometer', 13),
  'Tiny silicon springs inside the chip move when it is tilted, shaken or turned.',
  'Phones, drones, game controllers, airbags and fitness bands.',
  'Very small square chip, usually sold on a small board. MPU-6050 is well known.',
  'It talks over I²C. A gyroscope drifts with time, so software combines both readings.');
add('ir-receiver', 'Infrared receiver', 'U', () => legs([78, 100, 122], 98) + B(58, 22, 84, 80, M.dark, 8) + D(100, 58, 25, '#5d6371'), () => ic(['VCC', 'GND'], ['OUT'], 'IR receiver', 14) + arr(62, 70, 92, 80, 11) + arr(62, 86, 92, 96, 11),
  'Picks up the flashing infrared light of a remote control and turns it into clean digital pulses.',
  'TVs, air conditioners, set-top boxes and hobby projects.',
  'Black three-pin block with a round bump at the front.',
  'It responds only to light flashing at about 38 kHz, so sunlight and lamps are ignored.');
add('rotary-encoder', 'Rotary encoder', 'SW', () => legs([76, 100, 124], 104, 143, 4) + B(52, 44, 96, 64, M.metal, 4) + B(86, 26, 28, 26, M.steel, 3) + B(91, 4, 18, 30, M.metal, 3) + L('M96 8V28', '#7d8594', 3) + B(44, 76, 112, 12, '#4d525e', 2), () => sc(76, 75, 34) + s('M76 41V22M76 109V128M42 75H30M52 51L43 42M100 51L109 42', 3) + s('M110 60H185M110 90H185') + st(150, 52, 'A', 16) + st(150, 114, 'B', 16),
  'Gives pulses as it turns. The order of the two signals shows the direction, and it can turn without end.',
  'Menu knobs, car radios, 3D printers and motor position sensing.',
  'Looks like a potentiometer but clicks as it turns, and has no end stop. Often the shaft is a push button too.',
  'If one click counts as several, add small capacitors or debounce it in software.');

cat('switches', 'Switches and relays', 'They open or close a circuit by hand, by movement or by an electromagnet.');
const pins2 = N('M72 100V142M128 100V142', 5);
add('toggle-switch', 'Toggle switch', 'SW', () => legs([76, 100, 124], 112, 144, 6) + B(56, 70, 88, 48, '#3f7fc0', 4) + B(80, 50, 40, 22, M.steel, 3) + L('M82 57H118M82 64H118', '#7d8594', 2) + P('M94 50L112 8Q124 2 128 14L108 50Z', M.metal), () => no(s('M69 77L130 46')),
  'A lever that stays where you put it, on or off.',
  'Power switches on equipment, dashboards, model railways.',
  'Threaded metal neck with a lever. Two terminals make a simple on/off switch; three make a changeover switch.',
  'Check both ratings: a switch rated 6 A at 125 V AC may handle much less DC.');
add('slide-switch', 'Slide switch (SPDT)', 'SW', () => legs([70, 100, 130], 98, 143, 5) + B(36, 48, 128, 54, M.metal, 4) + Q(60, 60, 80, 24, '#2c3140', 3) + B(64, 38, 34, 42, M.dark, 4) + L('M73 44V60M81 44V60M89 44V60', '#8b92a0', 2.5), () => s('M15 75H50M140 42H185M140 108H185M60 72L128 46') + sc(55, 75, 5) + sc(135, 42, 5) + sc(135, 108, 5),
  'Connects one common contact to one of two others. SPDT means single pole, double throw.',
  'Toys, battery gadgets, choosing between two modes.',
  'Small metal frame with a plastic slider and three pins. The middle pin is the common one.',
  'Use the middle pin and one end for a plain on/off switch.');
add('rocker-switch', 'Rocker switch', 'SW', () => N('M80 116V143M120 116V143', 8, M.gold) + B(38, 18, 124, 104, M.black, 8) + P('M52 32H148V70H52Z', '#e2574a') + P('M52 70H148V108H52Z', '#b83a30') + L('M100 42V58', '#fff', 5) + `<circle cx="100" cy="90" r="8" fill="none" stroke="#fff" stroke-width="4"/>`, () => no(s('M69 77L130 46')),
  'Tips from one side to the other when pressed. | means on and ○ means off.',
  'Power strips, kettles, computers and appliances.',
  'Snap-in rectangular switch with flat push-on terminals. A third terminal powers the lamp inside.',
  'Make sure the hot wire is the one being switched.');
add('push-button', 'Push button (normally open)', 'SW', () => pins2 + B(54, 78, 92, 28, M.dark, 4) + B(66, 54, 68, 26, M.steel, 3) + V(74, 24, 52, 30, M.red, '#ec8278'), () => no(s('M54 56H146M100 56V28M84 28H116')),
  'Closes the circuit only while you press it.',
  'Doorbells, keyboards, start buttons and reset buttons.',
  'Round cap that springs back. NO on the case means normally open.',
  'Contacts bounce for a few milliseconds when pressed. Software has to ignore the extra pulses.');
add('push-button-nc', 'Push button (normally closed)', 'SW', () => pins2 + B(54, 78, 92, 28, '#f0c23f', 4) + B(66, 62, 68, 18, M.steel, 3) + V(54, 34, 92, 28, M.red, '#ec8278'), () => no(s('M54 88H146M100 88V34M84 34H116')),
  'Lets current flow all the time and breaks the circuit when you press it.',
  'Emergency stop buttons, door-open sensors, fridge lights.',
  'Often a large red mushroom head. NC on the case means normally closed.',
  'Stop buttons use NC contacts so that a broken wire also stops the machine.');
add('tactile-switch', 'Tactile switch', 'SW', () => N('M46 60H34V88M154 60H166V88M46 108H34V136M154 108H166V136', 4) + B(44, 26, 112, 100, M.dark, 5) + B(52, 34, 96, 84, M.metal, 4) + [[62, 44], [138, 44], [62, 108], [138, 108]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${M.dark}"/>`).join('') + D(100, 76, 24, M.dark), () => no(s('M54 56H146M100 56V28M84 28H116')),
  'A tiny push button that clicks when pressed.',
  'Remote controls, mice, radios, car keys and breadboard projects.',
  'Small square with a round button and four legs. The legs are joined in pairs inside.',
  'If your button always reads “pressed”, you have probably used two legs of the same pair. Turn it a quarter turn.');
add('dip-switch', 'DIP switch', 'SW', () => legs([44, 72, 100, 128, 156], 104, 138, 4) + legs([44, 72, 100, 128, 156], 14, 40, 4) + B(24, 32, 152, 80, '#d2483c', 4) + [0, 1, 2, 3, 4].map((i) => Q(35 + i * 28, 50, 18, 42, '#fff', 2, 2.5) + Q(37 + i * 28, i % 2 ? 53 : 71, 14, 18, M.dark, 2, 2)).join('') + T(44, 46, 'ON', 11), () => [30, 60, 90, 120].map((y, i) => s(`M20 ${y}H68M132 ${y}H180M76 ${y - 2}L122 ${i === 2 ? y : y - 16}`, 3.5) + sc(72, y, 4, 3) + sc(128, y, 4, 3)).join(''),
  'A row of tiny switches in one block, set once and left alone.',
  'Setting an address or options in garage door openers, alarms and stage lights.',
  'Red or blue block with numbered white sliders and an ON label.',
  'Move them with a small screwdriver. Pencil graphite can cause a leak between contacts.');
add('rotary-switch', 'Rotary switch', 'SW', () => { let q = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; q += N(`M${(100 + 40 * Math.cos(a)).toFixed(1)} ${(75 + 40 * Math.sin(a)).toFixed(1)}L${(100 + 62 * Math.cos(a)).toFixed(1)} ${(75 + 62 * Math.sin(a)).toFixed(1)}`, 5, M.gold); } return q + D(100, 75, 50, '#4a7fb8') + D(100, 75, 27, M.steel) + G('rotate(-40 100 75)', B(93, 40, 14, 58, M.dark, 4) + L('M100 46V58', '#fff', 3.5)); }, () => s('M20 75H58M66 71L122 44') + sc(62, 75, 5) + [22, 48, 75, 102, 128].map((y, i) => { const x = [112, 130, 136, 130, 112][i]; return sc(x, y, 5) + s(`M${x + 6} ${y}H180`); }).join(''),
  'Connects one common contact to any one of many positions.',
  'Multimeter range selectors, fan speed, guitar amps and test gear.',
  'Round body with many terminals around the edge and a clicking shaft.',
  'Dirty contacts give jumpy readings. Spray contact cleaner in and turn it back and forth.');
add('limit-switch', 'Limit switch (microswitch)', 'SW', () => N('M56 110V140M100 110V140M144 110V140', 8, M.gold) + P('M52 50L156 22L158 30L60 56Z', M.metal) + D(158, 24, 11, M.steel) + B(84, 40, 14, 18, M.red, 3) + B(34, 52, 132, 62, M.dark, 4) + C(52, 98, 6, M.white, 2.5) + C(148, 68, 6, M.white, 2.5) + T(100, 90, 'COM NO NC', 13), () => s('M15 75H50M140 42H185M140 108H185M61 78L130 106') + sc(55, 75, 5) + sc(135, 42, 5) + sc(135, 108, 5) + st(168, 34, 'NO', 14) + st(168, 130, 'NC', 14),
  'A snap-action switch that a moving part pushes with very little force.',
  '3D printers, microwave doors, elevators, mouse buttons and vending machines.',
  'Small block with a metal lever, sometimes with a roller, and three terminals: COM, NO and NC.',
  'Microwave door switches are a safety part. Never bypass them.');
add('reed-switch', 'Reed switch', 'SW', () => axial('', 4) + B(34, 56, 132, 38, M.glass, 19, L('M34 78H112', '#7d8594', 5) + L('M90 70H166', '#7d8594', 5)) , () => sc(0, 0, 0) + s('M15 75H62L130 58M138 75H185') + s('M66 40H134a35 35 0 0 1 0 70H66a35 35 0 0 1 0-70Z', 3),
  'Two thin iron strips sealed in glass. A nearby magnet pulls them together.',
  'Door and window alarms, bicycle speedometers, water meters.',
  'Thin glass tube with a wire at each end; you can see the contacts inside.',
  'The glass breaks easily. Hold the lead with pliers near the glass when you bend it.');
add('tilt-switch', 'Tilt switch', 'SW', () => N('M88 108V143M112 108V143') + G('rotate(14 100 66)', V(74, 28, 52, 78, M.gold, '#ecd188')) , () => no(s('M69 77L130 46')) + `<g>${sc(100, 118, 12)}${s('M76 134H124')}</g>`,
  'A small metal ball rolls inside and touches the contacts when the part is upright.',
  'Toys, heaters that switch off when they tip over, alarms.',
  'Small metal cylinder that rattles when you shake it. Older ones hold mercury in glass.',
  'Mercury is poisonous. Take a glass mercury switch to hazardous waste, and don’t break it.');
add('relay', 'Relay', 'K', () => legs([50, 76, 124, 150], 112, 144, 5) + B(34, 22, 132, 94, '#3f7fc0', 5) + T(100, 58, '5V DC', 18) + T(100, 80, '10A 250V~', 16) + T(100, 101, '1 C/O', 13), () => s('M26 48H70V102H26ZM48 48V14M48 102V136M26 88L70 62') + dash('M76 75H122') + s('M140 136V102M140 92L116 50M116 14V36M164 14V36') + sc(140, 97, 5) + sc(116, 42, 5) + sc(164, 42, 5),
  'A small current in the coil pulls a contact that switches a much larger, separate current.',
  'Cars, air conditioners, home automation, washing machines.',
  'Clear, blue or black block. Coil voltage and contact rating are printed on it, and it clicks when it switches.',
  'Put a diode across a DC coil. Without it, the voltage spike at switch-off can kill the transistor that drives it.');
add('contactor', 'Contactor', 'K', () => B(38, 14, 124, 122, '#e3e6eb', 5) + B(38, 48, 124, 54, M.dark, 2) + B(80, 58, 40, 32, '#5c6270', 3) + [58, 86, 114, 142].map((x) => D(x, 31, 9, M.gold) + L(`M${x - 5} 33L${x + 5} 29`, '#5b430d', 2.5) + D(x, 119, 9, M.gold) + L(`M${x - 5} 121L${x + 5} 117`, '#5b430d', 2.5)).join('') + T(60, 80, 'K1', 13), () => s('M22 54H58V96H22ZM40 54V14M40 96V136') + dash('M62 75H162') + [92, 128, 164].map((x) => s(`M${x} 14V48M${x} 136V98L${x - 16} 56`) + s(`M${x} 48a6 6 0 0 1 0 -11`, 3)).join(''),
  'A heavy-duty relay for motors and other high-power loads, usually with three main contacts.',
  'Factory machines, central air conditioners, elevators and EV chargers.',
  'Large block with screw terminals. Look for L1, L2, L3 in, T1, T2, T3 out, and A1, A2 for the coil.',
  'It works with dangerous voltages. Lock out the supply before you open the panel.');
add('keypad', 'Matrix keypad', 'SW', () => B(44, 6, 112, 124, M.dark, 6) + ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'].map((k, i) => { const x = 53 + (i % 4) * 24.5, y = 15 + Math.floor(i / 4) * 28; return Q(x, y, 20, 22, i % 4 === 3 ? M.red : '#4a7fd6', 3, 2) + T(x + 10, y + 16, k, 13); }).join('') + P('M76 130H124V146H76Z', M.metal), () => [36, 75, 114].map((y) => s(`M20 ${y}H180`, 3)).join('') + [56, 100, 144].map((x) => s(`M${x} 12V138`, 3)).join('') + [36, 75, 114].map((y) => [56, 100, 144].map((x) => s(`M${x} ${y - 14}L${x + 14} ${y}`, 3) + dot(x, y - 14, 3.5) + dot(x + 14, y, 3.5)).join('')).join(''),
  'Buttons wired in rows and columns. Pressing one joins one row to one column, so 16 keys need only 8 wires.',
  'Door locks, alarms, phones, microwave ovens.',
  'Flat membrane or plastic keys with a ribbon cable, usually 3×4 or 4×4.',
  'The microcontroller scans one row at a time. Pressing three keys at once can give a false fourth.');

cat('protection', 'Protection', 'They cut the current or absorb a surge before it can do damage.');
const fuseS = () => (flag.iec ? s('M15 75H185M50 58H150V92H50Z') : s('M15 75H52Q76 34 100 75T148 75H185') + dot(52, 75) + dot(148, 75));
add('glass-fuse', 'Glass fuse', 'F', () => B(48, 54, 104, 42, M.glass, 2) + L('M50 75Q75 62 100 75T150 75', '#6a7080', 3) + B(20, 50, 36, 50, M.metal, 5) + B(144, 50, 36, 50, M.metal, 5), fuseS,
  'A thin wire melts and opens the circuit when the current is too high.',
  'Power supplies, multimeters, audio equipment, older cars.',
  'Glass tube with metal caps. The rating is stamped on a cap: F means fast and T means slow-blow.',
  'Replace it with the same current, voltage and speed. If the new one blows too, find the fault first.');
add('blade-fuse', 'Blade fuse', 'F', () => N('M66 84V140M134 84V140', 15) + P('M42 24H158V60H146V94H54V60H42Z', '#e2574a') + F('M56 76H146V94H54Z', '#000', .15) + T(100, 56, '10', 30) + L('M84 72Q100 60 116 72', '#fff', 3.5), fuseS,
  'A plug-in fuse with two flat metal legs.',
  'Cars, trucks, boats and camper vans.',
  'Colored plastic with the amps printed on top: red 10 A, blue 15 A, yellow 20 A, green 30 A.',
  'You can test it in place: touch a meter to the two small metal points on top.');
add('resettable-fuse', 'Resettable fuse (PTC)', 'F', () => N('M80 98V143M120 98V143') + B(54, 24, 92, 78, '#f0b93a', 12) + T(100, 62, 'X', 20, '#3a2c08') + T(100, 84, '110', 20, '#3a2c08'), () => s('M15 75H60M60 58H140V92H60ZM140 75H185M62 118H78L136 34') + st(158, 38, '+t°', 20),
  'Heats up at too much current and rises to a very high resistance. It recovers after the fault is gone and it cools down.',
  'USB ports, battery packs, speakers and toys.',
  'Flat yellow disc or square, or a small green chip on a board.',
  'It takes a second or more to trip, so it doesn’t protect delicate chips from a sudden short.');
add('thermal-fuse', 'Thermal fuse', 'F', () => axial(P('M42 58L58 50V100L42 92Z', M.metal) + B(56, 48, 100, 54, M.metal, 4) + T(106, 74, '152°C', 17, '#39404c') + T(106, 92, '10A 250V', 12, '#39404c'), 5), () => fuseS() + st(100, 128, 't°', 20),
  'Opens for good when its surroundings reach a set temperature.',
  'Coffee makers, hair dryers, rice cookers, transformers, space heaters.',
  'Small silver cylinder on wire leads, with a temperature printed on it.',
  'Soldering heat can blow it, so it is usually crimped. Never bypass one: it prevents fires.');
add('circuit-breaker', 'Circuit breaker', 'CB', () => B(52, 6, 96, 138, '#eceef2', 5) + B(52, 42, 96, 62, '#cfd4dc', 2) + B(78, 50, 44, 28, M.dark, 4) + T(100, 97, 'C16', 17, '#39404c') + D(100, 24, 10, M.steel) + L('M94 27L106 21', '#39404c', 3) + D(100, 124, 10, M.steel) + L('M94 127L106 121', '#39404c', 3), () => s('M15 75H55M145 75H185M62 60Q100 24 138 60') + sc(60, 75, 5) + sc(140, 75, 5),
  'A switch that trips by itself on overload or short circuit, and can be switched on again.',
  'Home electrical panels, power strips and machines.',
  'Module with a lever and a rating such as C16 or 20 A.',
  'If it trips again right away, there is a fault. Don’t fit a larger one: the wire in the wall could overheat.');
add('gas-discharge-tube', 'Gas discharge tube', 'GDT', () => axial(B(54, 40, 92, 70, M.cream, 3) + B(40, 38, 24, 74, M.metal, 4) + B(136, 38, 24, 74, M.metal, 4) + T(100, 82, '230V', 17, '#39404c'), 5), () => sc(100, 75, 38) + s('M15 75H84M185 75H116') + sf('M84 62L96 75L84 88Z') + sf('M116 62L104 75L116 88Z') + dot(100, 100),
  'Two electrodes in gas. A high-voltage surge makes the gas conduct and sends the energy to ground.',
  'Phone and network lines, antenna inputs, surge protectors.',
  'Small ceramic cylinder with metal ends.',
  'It handles huge surges but reacts slowly, so it is often paired with a faster TVS diode.');
add('spark-gap', 'Spark gap', 'SG', () => N('M10 75H70M130 75H190', 6, M.gold) + D(74, 75, 18, M.gold) + D(126, 75, 18, M.gold) + P('M97 54L104 70L98 74L105 96', 'none', 7) + L('M97 54L104 70L98 74L105 96', '#ffe06b', 4), () => s('M15 75H80M120 75H185') + ah(97, 75, 0, 20) + ah(103, 75, 180, 20),
  'Two points with a small air gap. When the voltage is high enough, a spark jumps across.',
  'Old CRT TVs, spark plugs, lightning protection and Tesla coils.',
  'Two facing points of copper on a board, or a small open device.',
  'As a rough guide, dry air breaks down at about 3 kV per millimeter.');

cat('power', 'Power sources', 'They supply the voltage that pushes current around the circuit.');
const cell = () => s('M15 75H92M92 42V108M108 75H185') + s('M108 58V92', 8) + st(76, 58, '+', 22) + st(126, 56, '−', 22);
const batt = () => s('M15 75H70M70 42V108M102 42V108M134 75H185') + s('M86 58V92M118 58V92', 8) + s('M118 75H134') + st(54, 58, '+', 22) + st(140, 58, '−', 22);
add('aa-battery', 'AA cell', 'BT', () => B(166, 62, 14, 26, M.metal, 4) + B(20, 46, 150, 58, M.dark, 8, R(104, 46, 66, 58, M.copper)) + T(70, 82, '1.5 V', 18) + T(150, 84, '+', 26) + T(33, 82, '−', 22), cell,
  'A chemical reaction inside pushes electrons out of the negative end.',
  'Remotes, clocks, flashlights and toys.',
  'Cylinder with a raised + end. Alkaline cells give 1.5 V; rechargeable NiMH cells give 1.2 V.',
  'Don’t mix old and new cells. Take them out of anything you store, because they leak.');
add('nine-volt-battery', '9 V battery', 'BT', () => D(80, 24, 12, M.metal) + D(122, 24, 14, M.steel) + B(56, 30, 88, 112, M.dark, 6, R(56, 30, 88, 36, M.copper)) + T(100, 104, '9 V', 28) + T(78, 57, '+', 22) + T(122, 57, '−', 22), batt,
  'Six small 1.5 V cells in series inside one case.',
  'Smoke alarms, guitar pedals, multimeters.',
  'Rectangular block with two snap terminals: the smaller, round one is positive.',
  'It holds little energy. Tape the terminals before storing it, since keys or coins can short them and start a fire.');
add('coin-cell', 'Coin cell', 'BT', () => P('M36 74V88A64 40 0 0 0 164 88V74Z', M.steel) + E(100, 72, 64, 40, M.metal) + E(100, 70, 50, 30, '#e8ebef', 2) + T(100, 68, 'CR2032', 16, '#39404c') + T(100, 86, '+ 3 V', 14, '#39404c'), cell,
  'A thin lithium cell that lasts for years at very low current.',
  'Watches, car keys, computer clocks, scales.',
  'CR2032 means 20 mm wide and 3.2 mm thick. The flat printed side is positive.',
  'Keep them away from small children. A swallowed coin cell is a medical emergency.');
add('lithium-ion-cell', 'Lithium-ion cell (18650)', 'BT', () => B(168, 60, 10, 30, M.metal, 3) + B(22, 44, 148, 62, '#46a08e', 6, R(150, 44, 8, 62, '#2c3140')) + T(86, 74, '18650', 20) + T(86, 95, '3.7 V 3000 mAh', 14), cell,
  'A light, rechargeable cell with a lot of energy. It is nominally 3.6–3.7 V, and 4.2 V when full.',
  'Laptops, power tools, e-bikes, electric cars, flashlights.',
  '18650 means 18 mm wide and 65 mm long. Phones use flat pouch versions.',
  'Always use a protection board (BMS) and the correct charger. A pierced, shorted or overcharged cell can catch fire.');
add('lipo-battery', 'LiPo battery pack', 'BT', () => N('M150 52C176 46 176 34 192 30', 5, M.red) + N('M150 66C176 66 180 74 192 80', 5, M.black) + B(16, 36, 138, 78, '#4a78b8', 6) + T(84, 74, '11.1 V 3S', 20) + T(84, 98, '2200 mAh 30C', 14), batt,
  'Lithium polymer cells in a soft pouch. It is light and can give very high current.',
  'Drones, RC models, thin portable devices.',
  'Flat silver or wrapped pack. 3S means three cells in series, and C is how fast it can be discharged.',
  'If a pouch puffs up, stop using it. Store it at about 3.8 V per cell.');
add('lead-acid-battery', 'Lead-acid battery', 'BT', () => B(40, 22, 26, 20, M.red, 3) + B(134, 22, 26, 20, M.black, 3) + B(20, 38, 160, 98, M.dark, 5) + B(20, 38, 160, 22, '#6a7080', 4) + T(100, 92, '12 V', 28) + T(100, 116, '60 Ah', 17) + T(53, 56, '+', 20) + T(147, 55, '−', 20), batt,
  'Six 2 V cells of lead plates in acid. Heavy, but cheap and able to give hundreds of amps.',
  'Cars, backup power supplies, solar storage, wheelchairs.',
  'Heavy box with two large posts. The + post is slightly thicker.',
  'Charging can give off explosive gas, so keep sparks away. Discharge below half shortens its life.');
add('solar-cell', 'Solar cell', 'PV', () => B(30, 14, 140, 118, M.metal, 4) + B(38, 22, 124, 102, '#2f5597', 2, [0, 1, 2, 3].map((i) => L(`M${38 + i * 31} 22V124`, '#a9c4ea', 2.5)).join('') + [0, 1, 2].map((i) => L(`M38 ${22 + i * 34}H162`, '#a9c4ea', 2.5)).join('')) + F('M44 26H84L52 118H44Z', '#fff', .16), () => sc(100, 88, 42) + s('M15 88H92M92 66V110M108 88H185') + s('M108 76V100', 8) + arr(30, 24, 54, 46) + arr(50, 8, 74, 30),
  'A large photodiode that turns light into electricity.',
  'Roof panels, calculators, garden lights, satellites.',
  'Dark blue or black plates with thin silver lines.',
  'One silicon cell gives about 0.5–0.6 V. Shade on one cell can cut the output of a whole string.');
add('ac-source', 'AC wall outlet', 'V', () => B(48, 6, 104, 138, '#eef0f4', 10) + B(66, 26, 68, 96, '#fff', 14) + R(82, 48, 7, 24, '#39404c', 2) + R(111, 44, 7, 28, '#39404c', 2).replace('x="111"', 'x="111"') + P('M91 96a9 9 0 0 1 18 0v6H91Z', '#39404c', 1) + C(100, 15, 4, M.steel, 2), () => sc(100, 75, 38) + s('M15 75H62M138 75H185M76 75q12-26 24 0t24 0'),
  'Alternating current reverses direction many times a second: 60 Hz in North America, 50 Hz in most other countries.',
  'Everything that plugs into a wall.',
  'About 120 V in North America and 230 V in most of the world. On a US outlet the shorter slot is hot.',
  'It can kill. Unplug equipment and discharge its capacitors before working on it.');
add('dc-power-supply', 'DC power adapter', 'PS', () => N('M130 92C164 96 150 132 176 130', 6, M.dark) + N('M54 44H30M54 74H30', 9, M.gold) + B(50, 20, 86, 84, M.dark, 9) + T(93, 58, '12 V', 20) + T(93, 80, '⎓ 2 A', 16) + B(170, 120, 26, 18, M.black, 4), () => sc(100, 75, 38) + s('M15 75H62M138 75H185') + st(82, 83, '+', 26) + st(118, 83, '−', 26),
  'Turns AC from the wall into a steady low DC voltage.',
  'Routers, monitors, LED strips, laptops and most small electronics.',
  'Label shows output volts and amps, and a small drawing of the plug’s polarity.',
  'Match the voltage and polarity exactly. The amps may be higher than your device needs, never lower.');
add('generator', 'Generator', 'G', () => N('M150 76H190', 12, M.steel) + P('M50 128L62 108H138L150 128Z', M.dark) + B(36, 34, 116, 80, '#4b9468', 14, [52, 64, 76, 88, 100].map((y) => L(`M56 ${y}H132`, '#33704b', 3)).join('')) + B(68, 18, 48, 20, M.dark, 3) + D(40, 74, 24, '#5fae7d'), () => sc(100, 75, 38) + s('M15 75H62M138 75H185') + st(100, 88, 'G', 34),
  'Turning a coil in a magnetic field makes electricity.',
  'Power stations, wind turbines, car alternators, bicycle dynamos.',
  'Looks like a motor. In fact many DC motors work as generators when you spin them.',
  'Never connect a home generator to house wiring without a transfer switch: it can kill line workers.');
add('peltier-module', 'Peltier module', 'TEC', () => N('M40 106C24 112 20 124 14 140', 4, M.red) + N('M160 106C176 112 180 124 186 140', 4, M.black) + B(34, 28, 132, 18, '#f4f6f8', 2) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => Q(40 + i * 15.6, 46, 11, 36, i % 2 ? '#8a93a3' : M.copper, 1, 2.5)).join('') + B(34, 82, 132, 18, '#f4f6f8', 2) + T(100, 42, 'cold side', 12, '#2f5597') + T(100, 96, 'hot side', 12, '#b83a30'), () => ic(['+'], ['−'], '', 18) + st(100, 66, 'N  P', 20) + s('M80 78V98H120V78'),
  'Current moves heat from one face to the other. With a temperature difference across it, it makes electricity instead.',
  'Portable coolers, camera sensors, small wine fridges.',
  'White ceramic square with two wires. TEC1-12706 is a common type.',
  'The hot side needs a heat sink and fan, or it burns out within a minute or so.');

cat('timing', 'Crystals and filters', 'They vibrate at one exact frequency and keep clocks, radios and processors in time.');
const xt = () => s('M15 75H78M78 46V104M122 46V104M122 75H185M90 42H110V108H90Z');
add('quartz-crystal', 'Quartz crystal', 'Y', () => N('M78 92V143M122 92V143') + B(42, 34, 116, 58, M.metal, 26) + P('M36 86H164V98H36Z', M.steel) + T(100, 70, '16.000', 21, '#39404c'), xt,
  'A thin slice of quartz vibrates at a very exact rate when a voltage is applied.',
  'Beside almost every microcontroller; radios, computers and USB devices.',
  'Silver oval can with the frequency printed on it, in MHz.',
  'It needs two small capacitors, usually 12–33 pF, to start reliably. A hard drop can crack the quartz.');
add('watch-crystal', 'Watch crystal', 'Y', () => N('M8 64H70M8 86H70', 3) + B(66, 50, 118, 50, M.metal, 14) + B(60, 52, 14, 46, M.steel, 3) + T(128, 80, '32.768', 18, '#39404c'), xt,
  'Vibrates 32,768 times a second. Divide that by two 15 times and you get exactly one pulse a second.',
  'Clocks, watches, computer real-time clocks.',
  'Tiny silver cylinder with two hair-thin leads.',
  'Solder it quickly and don’t overheat it. Finger grease on the board near it can make a clock run wrong.');
add('crystal-oscillator', 'Crystal oscillator module', 'Y', () => legs([50, 150], 104, 143, 5) + B(28, 34, 144, 72, M.metal, 8) + T(100, 68, '25.000 MHz', 19, '#39404c') + T(100, 90, 'OSC', 15, '#39404c') + `<circle cx="42" cy="94" r="4" fill="#39404c"/>`, () => ic(['VCC', 'GND'], ['OUT'], 'oscillator', 14) + s('M82 62V42H94V62H106V42H118V62', 3),
  'A crystal and its driving circuit in one case. Give it power and it puts out a clean clock signal.',
  'Network cards, processors, digital audio and test equipment.',
  'Metal can or small chip with four pins. A square corner or dot marks pin 1.',
  'Pin 1 is often unused or an enable pin, so the data sheet matters.');
add('ceramic-resonator', 'Ceramic resonator', 'Y', () => legs([70, 100, 130], 96) + B(44, 34, 112, 66, '#e08e3c', 10) + T(100, 74, '8.00', 24, '#3b2410'), () => s('M15 60H78M78 34V86M122 34V86M122 60H185M90 30H110V90H90ZM78 86H78') + s('M46 60V104M36 104H56M36 114H56M46 114V132M154 60V104M144 104H164M144 114H164M154 114V132M46 132H154', 3.5),
  'Does the job of a crystal for less money, with less accuracy. Three-pin types have the capacitors built in.',
  'Remote controls, toys, appliances and Arduino-style boards.',
  'Small orange or blue block with two or three pins.',
  'Accuracy is about 0.5 %, against about 0.003 % for a crystal, so don’t use it for a clock.');
add('saw-filter', 'SAW filter', 'FL', () => legs([60, 80, 100, 120, 140], 96, 143, 3) + B(40, 26, 120, 74, M.metal, 12) + T(100, 60, 'SAW', 20, '#39404c') + T(100, 82, '433.92', 17, '#39404c'), () => s('M50 34H150V116H50ZM15 75H50M150 75H185') + s('M66 60q8.5-12 17 0t17 0 17 0 17 0M66 76q8.5-12 17 0t17 0 17 0 17 0M66 92q8.5-12 17 0t17 0 17 0 17 0', 3) + s('M94 66L106 52M94 98L106 84', 3),
  'Turns the signal into a wave that travels across a crystal surface, and lets only a narrow band of frequencies pass.',
  'Phones, car keys, garage remotes, TV tuners.',
  'Metal can or a tiny ceramic chip with the frequency printed on it.',
  'You can’t repair or tune one. It is replaced as a whole.');
}
