/* Analog circuit simulator for the analog circuit builder: no DOM, no dependencies, nothing random.
 * Runs unchanged in a browser <script> and in node (global.EL = {}; require('…/engine.js')).
 * Everything hangs off EL.analogSim. tools/analog-sim-check.js checks it against hand calculations.
 *
 * Method: modified nodal analysis. DC operating point by Newton–Raphson (junction-limited, with gmin
 * stepping, source stepping and a "switch the power on" fallback); transient by the trapezoidal rule with
 * backward-Euler steps after every jump, step size from the local error; AC by complex nodal analysis
 * around the operating point. All units SI: Ω, F, H, V, A, Hz, s, W; angles in degrees.
 *
 * ---------------------------------------------------------------------------------------------- NETLIST
 *   { elements: [ { id: 'R1', type: 'R', nodes: ['in', 'out'], value: 1000 }, … ] }
 *   id     the part's name (string or number, unique); every message uses it
 *   type   one of the types below
 *   nodes  one node name per pin, in the pin order given below. Any string; '0' is ground (0 V).
 *          null, undefined or '' = that pin is not connected.
 *   …      the part's parameters; anything left out takes the default shown. Numbers must be finite numbers
 *          (never strings); a wrong value is an error from validate(), naming the part and the field.
 *
 * type   pins                parameters = default                                    notes
 * R      a b                 value = 1000 Ω
 * POT    a w b               value = 10000 Ω (a to b), pos = 0.5                     pos 0 … 1: the wiper's place from a (0) to b (1);
 *                                                                                    R(a–w) = pos·value, R(w–b) = (1 − pos)·value, each at
 *                                                                                    least 0.01 % of value (never 0 Ω)
 * C      a b                 value = 100e-9 F, ic (none)                             ic: volts on it (a positive) after reset({from:'zero'})
 * L      a b                 value = 10e-3 H, ic (none), rs = 0 Ω                    ic: amps (a → b) after a zero reset; rs: winding resistance
 * V      p n                 wave = 'dc', dc = 5, offset = 0, amp = 5, freq = 1000,  v(p) − v(n) is the waveform. rs: series resistance.
 *                            phase = 0, duty = 0.5, v1 = 0, v2 = 5, delay = 0,       ac: its amplitude in an AC sweep. See WAVEFORMS.
 *                            rise = 0, fall = 0, width = 5e-4, period = 1e-3,
 *                            rs = 0 Ω, ac = 1
 * I      a b                 as V without rs; dc = 1e-3, amp = 1e-3, v2 = 1e-3       the current flows a → b inside the source, so it comes
 *                                                                                    OUT of pin b into the circuit
 * SW     a b                 closed = false, ron = 1e-3 Ω, roff = 1e12 Ω
 * SW2    com a b             pos = 0, ron = 1e-3 Ω, roff = 1e12 Ω                    changeover: pos 0 joins com–a, pos 1 joins com–b
 * D      a k                 model = 'silicon'; optional is, n, rs, bv, ibv, nbv     anode, cathode. See DIODES. Giving bv makes any model
 *                            override the model's figures                            break down at that reverse voltage
 * NPN    c b e               bf = 100, br = 0.1, is = 1e-14 A, va (none)             Ebers–Moll; va = Early voltage (V)
 * PNP    c b e               the same                                                the mirror image of NPN
 * NMOS   d g s               vt = 2 V, k = 0.1 A/V², lambda = 0 /V,                  enhancement, 2N7000-like; body tied to source
 *                            bodyDiode = true
 * PMOS   d g s               the same                                                vt is given positive: it conducts when V_GS < −vt
 * NJF    d g s               idss = 8e-3 A, vp = −4 V, lambda = 0 /V, is = 1e-14 A   the sign of vp is ignored (its size is the pinch-off voltage)
 * PJF    d g s               the same                                                the mirror image of NJF
 * OPAMP  inp inn out         gain = 1e5, gbw = 1e6 Hz, rin = 2e6 Ω, rout = 75 Ω,     supplies are implicit: the output stops at vpos − headroom
 *                            vos = 1e-3 V, vpos = 15, vneg = −15, headroom = 1.5 V,  and vneg + headroom. slew (V/s) and ilimit (A): 0 = no limit.
 *                            slew = 0, ilimit = 0                                    vos adds to the + input (real, and it starts oscillators)
 * COMP   inp inn out         as OPAMP with gain = 2e5, gbw = 1e8, rin = 1e7,         comparator: push-pull output that swings from vneg to vpos
 *                            headroom = 0                                            (for logic levels give vpos: 5, vneg: 0)
 * VM     p n                 r = 10e6 Ω                                              voltmeter: info(id).v, or vd() of its nodes
 * AM     p n                 r = 0 Ω                                                 ammeter: i(id) is the current p → n through it
 * NE555  gnd trig out reset  rdiv = 5000 Ω, vdrop = 1.3 V, vlow = 0.1 V,             pins in the order of the package (1 … 8). reset and ctrl
 *        ctrl thr dis vcc    rout = 10 Ω, rdis = 10 Ω                                may be left unconnected. See MODELS.
 * XFMR   p1 p2 s1 s2         lp = 1 H, ratio = 10, k = 0.999, rp = 0 Ω, rs = 0 Ω     ratio = primary turns / secondary turns (10 steps down
 *                                                                                    10 : 1); lp = primary inductance; k = coupling (≤ 1);
 *                                                                                    dots at p1 and s1
 * EL.analogSim.TYPES[type] = { name, pins: [...], params: { field: { kind, def, unit } } } holds the same table as data
 * (kind: 'pos' > 0, 'nonneg' ≥ 0, 'num', 'frac' 0…1, 'bool', 'bit' 0|1, 'enum' with list, 'model', 'nonzero', 'coupling').
 *
 * WAVEFORMS (V and I sources). The operating point uses the "DC value" given in brackets.
 *   dc        the value dc                                                              [dc]
 *   sine      offset + amp·sin(2π·freq·t + phase)                                       [offset]
 *   square    offset + amp for the first `duty` of each period, then offset − amp       [offset]
 *   triangle  offset ± amp, starting at offset and rising                               [offset]
 *   saw       rises from offset − amp to offset + amp each period, then drops           [offset]
 *   pulse     v1; after `delay` rises in `rise` to v2, stays `width`, falls in `fall`   [v1]
 *             back to v1; repeats every `period` (period 0 = a single pulse)
 *   amp is the peak, phase in degrees. Changing freq with set() keeps the phase continuous (no jump).
 *
 * DIODES (model → forward voltage at 1 / 10 / 100 mA; all are the Shockley equation with series resistance)
 *   silicon     0.65 / 0.73 / 0.85 V   1N4148-like, bv 100 V     (aliases '1N4148', '1N914')
 *   rectifier   0.56 / 0.66 / 0.77 V   1N4007-like, bv 1000 V    (aliases '1N4001', '1N4007')
 *   schottky    0.25 / 0.32 / 0.43 V   bv 30 V
 *   germanium   0.28 / 0.40 / 0.93 V   bv 60 V                   (alias 'ge')
 *   led-red     1.66 / 1.80 / 2.18 V   (alias 'led');  led-yellow 2.00 V, led-green 2.10 V, led-blue and led-white 3.00 V at 10 mA
 *   zener       bv = 5.1 V by default (give bv for another): the reverse voltage is bv at 5 mA, about 12 Ω slope;
 *               forward it is an ordinary diode (0.73 V at 10 mA). Connect it cathode to the positive side.
 *   EL.analogSim.DIODES[model] = { is, n, rs, bv, … } has the numbers.
 *
 * ---------------------------------------------------------------------------------------------- API
 * EL.analogSim.validate(netlist, options?) → { ok, errors: [{ code, id?, field?, message }], warnings: [{ code, id?, ids?, nodes?, message }] }
 * EL.analogSim.create(netlist, options?)   → sim. Never throws. On a bad netlist sim.ok is false, sim.errors lists why,
 *                                            every analysis returns { ok: false, code, error, errors } and the read-outs give 0.
 *   options: ground   '0'      name of the node to take as 0 V (so the editor can pick a reference when there is no ground)
 *            carry    —        an older sim: capacitor voltages, inductor currents, node voltages, time, source phases and
 *                              555 latches are taken over for parts with the same id and type (a wire was added: carry on)
 *            maxStep  ∞        longest internal time step, seconds
 *            mismatch 0.0025   spread of "identical" parts: each BJT's is, MOSFET's k and JFET's idss is moved by up to
 *                              ±0.25 %, fixed by its id, so that symmetric circuits start as real ones do. 0 = ideal.
 *            vt       0.025852 thermal voltage (300 K)
 *            cmin     1e-13    stray capacitance from every node to ground in the transient, farads (at least 1e-15)
 *
 * sim.ok, sim.error, sim.code, sim.errors, sim.warnings   as from validate(); sim.error/code = the first error
 * sim.nodes   node names (ground included);   sim.ids   part ids in netlist order
 * sim.t       simulated time, seconds;        sim.stats = { steps, rejected, factor } counters since create()
 *
 * Read-outs of the live (transient) state; an unknown name gives 0, {} or null, never an exception:
 *   sim.v(node)      volts            sim.vd(a, b)   v(a) − v(b)
 *   sim.i(id)        amps. Two-terminal parts: through the part from its first pin to its second (so a source that is
 *                    delivering has a NEGATIVE current). POT: into pin a. SW2: into com. NPN/PNP: into the collector.
 *                    FETs: into the drain. OPAMP/COMP/NE555: out of the output pin. XFMR: primary, p1 → p2.
 *   sim.pins(id)     { pinName: amps flowing INTO that pin, … }  (they add up to zero, except for OPAMP, COMP: implicit supplies)
 *   sim.p(id)        watts absorbed = Σ v(pin)·i(into pin): positive when dissipating, negative when delivering
 *   sim.info(id)     teaching status, always with .type:
 *       D            { state: 'off'|'on'|'breakdown', v, i, rd, model }
 *       NPN, PNP     { region: 'cutoff'|'active'|'saturation'|'reverse', vbe, vce, vbc, ic, ib, ie, beta, gm, rpi, ro }
 *                    (voltages and currents with their real signs: negative for a PNP; beta = ic/ib in use)
 *       NMOS, PMOS   { region: 'cutoff'|'triode'|'saturation', vgs, vds, id, vov, gm, gds }
 *       NJF, PJF     { region: 'cutoff'|'triode'|'saturation', vgs, vds, id, ig, gm }
 *       OPAMP, COMP  { state: 'linear'|'sat+'|'sat-', vd, vout, iout, slewing, limiting, vmax, vmin }
 *       NE555        { latch: 'set'|'reset', out: 'high'|'low', discharge: true|false, vcc, ctrl, trig, thr }
 *       C { v, q, energy }   L { i, energy }   XFMR { ip, is, vp, vs }   POT { ra, rb }   SW { closed }   SW2 { pos }
 *       V { v }   I { i }   VM { v }   AM { i }   R { }
 *
 * sim.dc() → { ok, voltages: { node: V }, currents: { id: A }, method, warnings, v, vd, i, pins, p, info }
 *     Operating point: capacitors open, inductors shorted, sources at their DC value. v … info are the read-outs above
 *     for THIS solution (r.v('out'), r.info('Q1')). method: 'newton' | 'gmin stepping' | 'source stepping' | 'power-up'.
 *     It does not disturb the live transient. A circuit with several stable states (flip-flop, Schmitt trigger) gives
 *     one stable state, the same every time. An oscillator has no steady state, so its balance point is returned;
 *     warning 'unstable' is added only where that can be told from the DC equations (a relaxation oscillator
 *     around a Schmitt trigger), not for sine oscillators or the two-transistor astable.
 * sim.reset({ from: 'zero' | 'dc' }) → { ok, t: 0, warnings }
 *     'zero' (default): t = 0, every capacitor and inductor empty (or at its ic), the power about to be switched on.
 *     Until the first advance() all node voltages read 0. 'dc': start from the operating point.
 * sim.advance(dt, { maxSteps = 5000, maxMs, onStep }?) → { ok: true, t, steps, lag? } | { ok: false, code, error, t, steps }
 *     Moves time on by dt seconds in as many internal steps as it needs (none longer than dt, than maxStep, or than
 *     1/64 of a sine source's period, 1/32 for the other waveforms; after any sudden change the first step is a
 *     fraction of the circuit's fastest RC or L/R time, so what the circuit does never depends on the length of dt).
 *     lag: true = the budget of steps (or maxMs milliseconds of real time) ran out first, so sim.t is behind; just
 *     call again. After ok: false the state is the last good one and further calls fail the same way until set() or
 *     reset() changes something. onStep(sim) is called after every internal step.
 * sim.status() → { ok, t, warnings, code?, error? }   the wiring warnings, plus 'huge-current' if one flows right now, plus
 *     the error that stopped the last advance()
 * sim.set(id, patch) → { ok: true } | { ok: false, code, error, field? }
 *     Changes parameters while running (a slider, a pot, a switch, a source's frequency): sim.set('R1', { value: 2200 }).
 *     Stored charge, flux and time are kept. It cannot rewire: for that, create(newNetlist, { carry: sim }).
 * sim.transient({ tstop, points = 400 | step, probes, from = 'zero', tstart = 0, maxSteps = 2e6 })
 *     → { ok, t: [...], series: [[...], …], steps, warnings }   (on failure ok: false, code, error, and what was recorded)
 *     Records points + 1 samples from tstart to tstop. from: 'zero' | 'dc' | 'now' (carry on from the live state; t then
 *     counts from the start of the run). It uses and moves the live state. probes default to every node's voltage.
 * sim.ac({ source, fstart, fstop, pointsPerDecade = 20, probes }) → { ok, f: [...], series: [{ mag: [...], db: [...], phase: [...] }, …], warnings }
 *     Small-signal sweep around the operating point with `source` (a V or I) as the only signal, of amplitude its `ac`
 *     (1 by default, so mag is the ratio to the source). phase in degrees, unwrapped. Probes: v, or i of R C L D V I AM VM SW.
 * sim.dcSweep({ source, from, to, steps = 50, probes, param? }) → { ok, x: [...], series: [[...], …], source, param }
 *     Operating point at steps + 1 values of a source's DC value (or of any numeric parameter: source: 'R2', param:
 *     'value'). Each point starts from the last, so a Schmitt trigger shows its hysteresis when swept both ways.
 * sim.thevenin(a, b) → { ok, vth, rth, isc }   seen between nodes a and b at DC; refuses circuits with diodes or
 *     transistors (code 'nonlinear'), and op-amps that are saturated
 * Probes: { v: 'out' }  { v: ['a', 'b'] } (difference)  { i: 'R1' }  { i: 'Q1', pin: 'b' } (into a pin)  { p: 'R1' }
 *
 * ---------------------------------------------------------------------------------------------- CODES
 * Errors of validate()/create():  bad-netlist  bad-element  bad-id  duplicate-id  unknown-type  bad-nodes
 *     bad-value (with .field)  empty  no-ground
 * Warnings of validate()/create() (the circuit is still solved):
 *     open-pin (.id)        a pin connected to nothing
 *     shorted (.id)         both ends of a part on one node;   shorted-source (.id) the same for a voltage source
 *     floating (.ids, .nodes)  parts with no path to ground; they are solved as if tied to ground by 1 pS
 *     source-loop (.ids)    voltage sources / ammeters in a loop with no resistance (unequal sources in parallel)
 * Warnings added by dc() and status() (the last two also by reset({ from: 'dc' })):
 *     huge-current (.ids)   more than 1 kA through these parts: a short circuit, solved thanks to the 1 µΩ in sources
 *     unstable              the operating point is a balance the circuit would leave by itself
 *     no-dc-state           a 555 that oscillates has no operating point; one instant is shown
 * Errors of an analysis or a call:
 *     no-convergence   no operating point found / the transient is stuck      no-dc-path  a current source feeds a node
 *     runaway          a voltage or current passed 1e9 (transient)                        with no DC way out (dc)
 *     too-slow         transient() needed more than maxSteps steps             singular    AC matrix could not be solved
 *     bad-value  bad-probe  bad-source  bad-node  unknown-id  topology (set() asked to rewire)  nonlinear (thevenin)
 *     internal         a bug in this file was caught; nothing is thrown
 * No result ever contains NaN or ±Infinity.
 *
 * ---------------------------------------------------------------------------------------------- MODELS
 * Everywhere: 1 pS from every node to ground and across every junction (GMIN); 1 µΩ in series with every voltage
 *   source, ammeter, inductor and transformer winding (so loops of them solve); 0.1 pF from every node to ground in
 *   the transient (so a 100 pF capacitor reads 0.1 % high; see option cmin).
 * D      i = is·(e^(vj/(n·VT)) − 1) − ibv·e^(−(vj + bv)/(nbv·VT)),  v = vj + rs·i
 * BJT    Ebers–Moll transport model: I_C = I_T − I_BC, I_B = I_BE + I_BC with I_T = is·(e^(Vbe/VT) − e^(Vbc/VT))·(1 − Vbc/va),
 *        I_BE = (is/bf)·(e^(Vbe/VT) − 1), I_BC = (is/br)·(e^(Vbc/VT) − 1). No capacitances and no base resistance:
 *        switching speed comes from the circuit. V_BE ≈ 0.66 V at 1 mA; br = 0.1 gives V_CE(sat) ≈ 0.1–0.2 V.
 * MOSFET I_D = ½·k·(V_GS − vt)²·(1 + lambda·V_DS) in saturation, k·((V_GS − vt)·V_DS − ½·V_DS²)·(1 + lambda·V_DS) in the
 *        triode region; symmetric (works with drain and source swapped); a body diode source → drain (NMOS).
 * JFET   the same square law with vt = −|vp| and k = 2·idss/vp², i.e. I_D = idss·(1 − V_GS/vp)²; gate junctions are diodes.
 * OPAMP  (v+ − v− + vos) → gain with one pole at gbw/gain → clamp at the output limits → rout. Clipping is therefore
 *        at vpos − headroom less the drop in rout. slew limits the inner stage (the output follows through rout).
 *        Its p() is negative when it delivers power, because the supplies are not in the circuit.
 * NE555  three rdiv resistors from vcc to gnd (ctrl at ⅔, and it can be pulled); the latch is set when trig falls below
 *        ctrl/2 and reset when thr rises above ctrl (trig wins) or reset is below 0.7 V (reset has a 100 kΩ pull-up).
 *        Output high = vcc − vdrop, low = gnd + vlow, through rout; dis is a switch (rdis) to gnd while the output is low.
 *        The comparators draw no current. With R_A small against rdis the frequency comes out a little low, as in life.
 * XFMR   two coupled inductors: L_p = lp, L_s = lp/ratio², M = k·√(L_p·L_s). At DC it is two wires (plus rp, rs).
 * Things to know: a circuit with nothing but capacitors on a current source has no operating point (no-dc-path);
 *   an oscillator started from 'dc' sits exactly on its balance point and may never leave it (there is no noise
 *   here to push it off): start oscillators from 'zero', as a real one starts when the power comes on;
 *   two-state circuits fall the same way on every run, but dc() and a transient need not pick the same state.
 */
(function () {
  'use strict';
  const root = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
  const EL = (root.EL = root.EL || {});
  const S = (EL.analogSim = EL.analogSim || {});

  /* ================================================================ constants */
  const VT = 0.025852;        // thermal voltage kT/q at 300 K
  const GMIN = 1e-12;         // conductance from every node to ground, and across every junction
  const CMIN = 1e-13;         // stray capacitance from every node to ground (transient only): 0.1 pF
  const RMIN = 1e-6;          // least series resistance of a voltage source, ammeter or inductor
  const VLIMIT = 1e9;         // a node beyond this many volts (or a branch beyond this many amps) has "run away"
  const HFLOOR = 1e-16;       // smallest internal time step
  const HSIGN = 1e-15;        // smallest step taken to follow a circuit that is regenerating (see _run)
  const TAUDIV = 32;         // first step after a sudden change: the circuit's fastest time constant divided by this
  const TWO_PI = 2 * Math.PI;

  const isNum = (v) => typeof v === 'number' && isFinite(v);
  const fin = (v) => (isFinite(v) ? v : 0);
  const eng = (v, unit) => {
    if (!isFinite(v)) return '?';
    const a = Math.abs(v);
    if (a === 0) return '0 ' + unit;
    const steps = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
    for (const [f, p] of steps) if (a >= f) return +(v / f).toPrecision(3) + ' ' + p + unit;
    return v.toExponential(2) + ' ' + unit;
  };
  const list = (ids) => (ids.length < 2 ? ids.join('') : ids.slice(0, -1).join(', ') + ' and ' + ids[ids.length - 1]);

  /** A repeatable number in [-1, 1) from a string: the "manufacturing spread" of a part, the same on every run. */
  function hashUnit(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return (h >>> 0) / 2147483648 - 1;
  }

  /** exp() that carries on as a straight line beyond e^80, so nothing ever overflows. */
  const EXP_LIM = 80, EXP_TOP = Math.exp(EXP_LIM);
  const lexp = (u) => (u > EXP_LIM ? EXP_TOP * (1 + u - EXP_LIM) : Math.exp(u));
  const dlexp = (u, e) => (u > EXP_LIM ? EXP_TOP : e);

  /* ================================================================ dense LU (real and complex)
   * Matrices are Float64Array(M*M), row-major; index 0 is ground and is skipped, so rows and columns
   * 1…M-1 are the unknowns. Partial pivoting that keeps the diagonal when it is good enough (which keeps
   * the sparsity of a circuit matrix), and zero multipliers and zero pivot-row entries are skipped, so
   * the cost follows the number of non-zeros rather than M cubed. */
  const PIVOT_KEEP = 0.01;

  /** Factorize in place. perm[i] = original row now at i. Returns the sign of the determinant, 0 if singular.
   *  Pivots are compared after dividing each row by its largest entry (a branch equation with entries of 1
   *  and a node equation with entries of a picosiemens must not be compared raw). */
  let rowScale = new Float64Array(64);
  function luFactor(a, M, perm, cols) {
    if (rowScale.length < M) rowScale = new Float64Array(2 * M);
    const sc = rowScale;
    let sign = 1;
    for (let i = 1; i < M; i++) {
      perm[i] = i;
      const iM = i * M;
      let m = 0;
      for (let j = 1; j < M; j++) { const v = a[iM + j]; if (v > m) m = v; else if (-v > m) m = -v; }
      if (!(m > 0) || m === Infinity) return 0;
      sc[i] = 1 / m;
    }
    for (let k = 1; k < M; k++) {
      const kM = k * M;
      let p = k, max = Math.abs(a[kM + k]) * sc[k];
      const diag = max;
      for (let i = k + 1; i < M; i++) {
        const v = Math.abs(a[i * M + k]) * sc[i];
        if (v > max) { max = v; p = i; }
      }
      if (!(max > 1e-300)) return 0;
      if (p !== k && diag >= PIVOT_KEEP * max) p = k;
      if (p !== k) {
        const pM = p * M;
        for (let j = 1; j < M; j++) { const t = a[kM + j]; a[kM + j] = a[pM + j]; a[pM + j] = t; }
        const t = perm[k]; perm[k] = perm[p]; perm[p] = t;
        sc[p] = sc[k];
        sign = -sign;
      }
      const piv = a[kM + k];
      if (piv < 0) sign = -sign;
      let nc = 0;
      for (let j = k + 1; j < M; j++) if (a[kM + j] !== 0) cols[nc++] = j;
      const inv = 1 / piv;
      for (let i = k + 1; i < M; i++) {
        const iM = i * M;
        let f = a[iM + k];
        if (f === 0) continue;
        f *= inv;
        a[iM + k] = f;
        for (let c = 0; c < nc; c++) { const j = cols[c]; a[iM + j] -= f * a[kM + j]; }
      }
    }
    return sign;
  }

  /** Solve with the factors from luFactor: x = A^-1 b (b is left alone, x[0] = 0). False if x is not finite. */
  function luSolve(a, M, perm, b, x) {
    x[0] = 0;
    for (let i = 1; i < M; i++) {
      const iM = i * M;
      let s = b[perm[i]];
      for (let j = 1; j < i; j++) { const l = a[iM + j]; if (l !== 0) s -= l * x[j]; }
      x[i] = s;
    }
    let ok = true;
    for (let i = M - 1; i >= 1; i--) {
      const iM = i * M;
      let s = x[i];
      for (let j = i + 1; j < M; j++) { const u = a[iM + j]; if (u !== 0) s -= u * x[j]; }
      s /= a[iM + i];
      x[i] = s;
      if (!(s > -VLIMIT * 1e6 && s < VLIMIT * 1e6)) ok = false;
    }
    return ok;
  }

  /** Complex solve (ar + j·ai) x = (br + j·bi) in place by LU with partial pivoting; the answer replaces b. */
  function complexSolve(ar, ai, M, br, bi) {
    if (rowScale.length < M) rowScale = new Float64Array(2 * M);
    const sc = rowScale;                  // 1 / (largest |entry|² of each row), as in luFactor
    for (let i = 1; i < M; i++) {
      const iM = i * M;
      let m = 0;
      for (let j = 1; j < M; j++) { const v = ar[iM + j] * ar[iM + j] + ai[iM + j] * ai[iM + j]; if (v > m) m = v; }
      if (!(m > 0) || m === Infinity) return false;
      sc[i] = 1 / m;
    }
    for (let k = 1; k < M; k++) {
      const kM = k * M;
      let p = k, max = (ar[kM + k] * ar[kM + k] + ai[kM + k] * ai[kM + k]) * sc[k];
      for (let i = k + 1; i < M; i++) {
        const v = (ar[i * M + k] * ar[i * M + k] + ai[i * M + k] * ai[i * M + k]) * sc[i];
        if (v > max) { max = v; p = i; }
      }
      if (!(max > 1e-300)) return false;
      if (p !== k) {
        sc[p] = sc[k];
        const pM = p * M;
        for (let j = k; j < M; j++) {
          let t = ar[kM + j]; ar[kM + j] = ar[pM + j]; ar[pM + j] = t;
          t = ai[kM + j]; ai[kM + j] = ai[pM + j]; ai[pM + j] = t;
        }
        let t = br[k]; br[k] = br[p]; br[p] = t;
        t = bi[k]; bi[k] = bi[p]; bi[p] = t;
      }
      const pr = ar[kM + k], pi = ai[kM + k], d = pr * pr + pi * pi;
      for (let i = k + 1; i < M; i++) {
        const iM = i * M;
        const xr = ar[iM + k], xi = ai[iM + k];
        if (xr === 0 && xi === 0) continue;
        const fr = (xr * pr + xi * pi) / d, fi = (xi * pr - xr * pi) / d;
        for (let j = k + 1; j < M; j++) {
          const ur = ar[kM + j], ui = ai[kM + j];
          if (ur === 0 && ui === 0) continue;
          ar[iM + j] -= fr * ur - fi * ui;
          ai[iM + j] -= fr * ui + fi * ur;
        }
        br[i] -= fr * br[k] - fi * bi[k];
        bi[i] -= fr * bi[k] + fi * br[k];
      }
    }
    for (let i = M - 1; i >= 1; i--) {
      const iM = i * M;
      let sr = br[i], si = bi[i];
      for (let j = i + 1; j < M; j++) {
        const ur = ar[iM + j], ui = ai[iM + j];
        if (ur === 0 && ui === 0) continue;
        sr -= ur * br[j] - ui * bi[j];
        si -= ur * bi[j] + ui * br[j];
      }
      const pr = ar[iM + i], pi = ai[iM + i], d = pr * pr + pi * pi;
      br[i] = (sr * pr + si * pi) / d;
      bi[i] = (si * pr - sr * pi) / d;
      if (!isFinite(br[i]) || !isFinite(bi[i])) return false;
    }
    br[0] = 0; bi[0] = 0;
    return true;
  }

  /* ================================================================ pn junction
   * i = is·(e^(vj/nvt) − 1) + GMIN·vj − ibv·e^(−(vj+bvj)/nbvt)   with   v = vj + rs·i
   * The series resistance is solved inside (no extra circuit node). limit() is the Newton step limiter:
   * a step that would drive the junction harder is cut back to the voltage at which the junction carries
   * the current its tangent line predicted (so the current, not the voltage, takes the Newton step). */
  function Junction(is, nvt, rs, bv, ibv, nbvt) {
    this.set(is, nvt, rs, bv, ibv, nbvt);
    this.i = 0; this.g = GMIN; this.vj = 0;
  }
  Junction.prototype.set = function (is, nvt, rs, bv, ibv, nbvt) {
    this.is = is; this.nvt = nvt; this.rs = rs || 0;
    this.bv = bv || 0; this.ibv = ibv || 1e-4; this.nbvt = nbvt || nvt;
    this.bvj = this.bv ? Math.max(0.1, this.bv - this.rs * this.ibv) : 0;   // so the terminal voltage is bv at ibv
    const ic = nvt / Math.SQRT2;                                            // current at the knee of the exponential
    this.vcrit = nvt * Math.log(ic / is + 1) + this.rs * ic;
    this.icrit = ic;
    const ib = this.nbvt / Math.SQRT2;
    this.bcrit = this.bv ? this.bvj + this.nbvt * Math.log(ib / this.ibv) + this.rs * ib : 0;   // |v| at the breakdown knee
    this.ibcrit = ib;
  };
  /** Junction current and slope at junction voltage vj → this.ci, this.cg. */
  Junction.prototype.core = function (vj) {
    const u = vj / this.nvt, e = lexp(u);
    let i = this.is * (e - 1) + GMIN * vj, g = this.is * dlexp(u, e) / this.nvt + GMIN;
    if (this.bv) {
      const w = -(vj + this.bvj) / this.nbvt, eb = lexp(w);
      i -= this.ibv * eb;
      g += this.ibv * dlexp(w, eb) / this.nbvt;
    }
    this.ci = i; this.cg = g;
  };
  /** Terminal current this.i and conductance this.g at terminal voltage v. */
  Junction.prototype.calc = function (v) {
    const rs = this.rs;
    if (rs === 0) { this.core(v); this.vj = v; this.i = this.ci; this.g = this.cg; return; }
    let lo = v < 0 ? v : 0, hi = v > 0 ? v : 0, vj;
    if (v > 0) vj = Math.min(v, this.nvt * Math.log(1 + v / (rs * this.is)));
    else if (this.bv && -v > this.bvj) vj = -this.bvj - Math.min(-v - this.bvj, this.nbvt * Math.log(1 + (-v - this.bvj) / (rs * this.ibv)));
    else vj = v;
    for (let it = 0; it < 60; it++) {
      this.core(vj);
      const f = vj + rs * this.ci - v;
      if (f > 0) hi = vj; else lo = vj;
      let vn = vj - f / (1 + rs * this.cg);
      if (!(vn >= lo && vn <= hi)) vn = 0.5 * (lo + hi);
      const d = Math.abs(vn - vj);
      vj = vn;
      if (d < 1e-14 + 1e-13 * Math.abs(vj)) break;
    }
    this.core(vj);
    this.vj = vj; this.i = this.ci; this.g = this.cg / (1 + rs * this.cg);
  };
  /** Limit a Newton step from vold (where calc() was last called) to vnew. */
  Junction.prototype.limit = function (vnew, vold) {
    if (vnew > this.vcrit && vnew > vold) {
      const il = this.i + this.g * (vnew - vold);
      let vl = il > this.icrit ? this.nvt * Math.log(il / this.is + 1) + this.rs * il : this.vcrit;
      if (vl < this.vcrit) vl = this.vcrit;
      return vl < vnew ? vl : vnew;
    }
    if (this.bv && vnew < -this.bcrit && vnew < vold) {
      const il = -(this.i + this.g * (vnew - vold));
      let vl = il > this.ibcrit ? this.bvj + this.nbvt * Math.log(il / this.ibv) + this.rs * il : this.bcrit;
      if (vl < this.bcrit) vl = this.bcrit;
      return -vl > vnew ? -vl : vnew;
    }
    return vnew;
  };

  /* ================================================================ source waveforms
   * A Wave gives the value at time t, the DC value used by the operating point, the next time after t
   * at which the waveform has a corner or a jump (a breakpoint the stepper must land on), and the longest
   * step that still draws the waveform well. */
  function Wave(p) {
    this.shift = 0;
    this.set(p);
  }
  Wave.prototype.set = function (p, tNow) {
    // keep the phase continuous when the frequency is changed while running (a slider must not make it jump)
    if (tNow && this.p && this.p.freq !== p.freq) this.shift += (this.p.freq - p.freq) * tNow;
    this.p = Object.assign({}, p);
    this.duty = Math.min(0.999, Math.max(0.001, p.duty));
  };
  Wave.prototype.dc = function () {
    const p = this.p;
    return p.wave === 'dc' ? p.dc : p.wave === 'pulse' ? p.v1 : p.offset;
  };
  /** Position in the cycle, 0 ≤ u < 1. */
  Wave.prototype.cycle = function (t) {
    const s = this.p.freq * t + this.p.phase / 360 + this.shift;
    return s - Math.floor(s);
  };
  Wave.prototype.value = function (t) {
    const p = this.p;
    switch (p.wave) {
      case 'dc': return p.dc;
      case 'sine': return p.offset + p.amp * Math.sin(TWO_PI * (p.freq * t + p.phase / 360 + this.shift));
      case 'square': return this.cycle(t) < this.duty ? p.offset + p.amp : p.offset - p.amp;
      case 'triangle': {
        const u = this.cycle(t);
        return p.offset + p.amp * (u < 0.25 ? 4 * u : u < 0.75 ? 2 - 4 * u : 4 * u - 4);
      }
      case 'saw': return p.offset + p.amp * (2 * this.cycle(t) - 1);
      case 'pulse': {
        let x = t - p.delay;
        if (x < 0) return p.v1;
        if (p.period > 0) x -= Math.floor(x / p.period) * p.period;
        if (x < p.rise) return p.v1 + (p.v2 - p.v1) * x / p.rise;
        x -= p.rise;
        if (x < p.width) return p.v2;
        x -= p.width;
        if (x < p.fall) return p.v2 + (p.v1 - p.v2) * x / p.fall;
        return p.v1;
      }
    }
    return 0;
  };
  /** The first corner or jump later than t (Infinity for a smooth waveform). */
  Wave.prototype.nextBreak = function (t) {
    const p = this.p;
    let marks = null, T, t0;
    if (p.wave === 'square') marks = [0, this.duty];
    else if (p.wave === 'triangle') marks = [0.25, 0.75];
    else if (p.wave === 'saw') marks = [0];
    if (marks) {
      T = 1 / p.freq;
      const s = p.freq * t + p.phase / 360 + this.shift, k = Math.floor(s), eps = 1e-9;
      let best = Infinity;
      for (let c = k - 1; c <= k + 1; c++) {
        for (const m of marks) {
          const d = c + m - s;                 // cycles from now
          if (d > eps && d < best) best = d;
        }
      }
      return t + best * T;
    }
    if (p.wave === 'pulse') {
      const edges = [0, p.rise, p.rise + p.width, p.rise + p.width + p.fall];
      T = p.period > 0 ? p.period : 0;
      const span = edges[3] > 0 ? edges[3] : 1e-6, eps = 1e-9 * (T || span);
      t0 = p.delay;
      let base = t0;
      if (T && t > t0) base = t0 + Math.floor((t - t0) / T) * T;
      for (let c = 0; c < 2; c++) {
        for (const e of edges) {
          const tb = base + c * T + e;
          if (tb > t + eps) return tb;
        }
        if (!T) break;
      }
      return Infinity;
    }
    return Infinity;
  };
  /** Longest step that still follows the waveform (Infinity for DC). */
  Wave.prototype.maxStep = function () {
    const p = this.p;
    if (p.wave === 'dc') return Infinity;
    if (p.wave === 'pulse') return p.period > 0 ? p.period / 32 : Infinity;
    return 1 / (p.freq * (p.wave === 'sine' ? 64 : 32));
  };

  /* ================================================================ element types, parameters, defaults */
  const pos = (def, unit) => ({ kind: 'pos', def, unit });        // a number > 0
  const nonneg = (def, unit) => ({ kind: 'nonneg', def, unit });  // a number ≥ 0
  const num = (def, unit) => ({ kind: 'num', def, unit });        // any finite number
  const frac = (def) => ({ kind: 'frac', def });                  // 0 … 1
  const bool = (def) => ({ kind: 'bool', def });
  const opt = (kind, unit) => ({ kind, def: null, unit, optional: true });   // may be left out (null)
  const WAVES = ['dc', 'sine', 'square', 'triangle', 'saw', 'pulse'];
  const source = (dc, unit) => ({
    wave: { kind: 'enum', list: WAVES, def: 'dc' },
    dc: num(dc, unit), offset: num(0, unit), amp: num(dc, unit), freq: pos(1000, 'Hz'), phase: num(0, 'degrees'), duty: frac(0.5),
    v1: num(0, unit), v2: num(dc, unit), delay: nonneg(0, 's'), rise: nonneg(0, 's'), fall: nonneg(0, 's'), width: nonneg(5e-4, 's'), period: nonneg(1e-3, 's'),
    ac: pos(1, unit),
  });
  const opamp = (gain, gbw, rin, headroom) => ({
    gain: pos(gain), gbw: pos(gbw, 'Hz'), rin: pos(rin, 'Ω'), rout: pos(75, 'Ω'), vos: num(1e-3, 'V'),
    vpos: num(15, 'V'), vneg: num(-15, 'V'), headroom: nonneg(headroom, 'V'), slew: nonneg(0, 'V/s'), ilimit: nonneg(0, 'A'),
  });

  /** type → pin names (the order of "nodes"), parameters with their defaults, and which pins the part joins
   *  together inside (for the "not connected to ground" check; default: all of them). */
  const TYPES = {
    R: { name: 'resistor', pins: ['a', 'b'], params: { value: pos(1000, 'Ω') } },
    POT: { name: 'potentiometer', pins: ['a', 'w', 'b'], params: { value: pos(10000, 'Ω'), pos: frac(0.5) } },
    C: { name: 'capacitor', pins: ['a', 'b'], params: { value: pos(100e-9, 'F'), ic: opt('num', 'V') } },
    L: { name: 'inductor', pins: ['a', 'b'], params: { value: pos(10e-3, 'H'), ic: opt('num', 'A'), rs: nonneg(0, 'Ω') } },
    V: { name: 'voltage source', pins: ['p', 'n'], params: Object.assign(source(5, 'V'), { rs: nonneg(0, 'Ω') }) },
    I: { name: 'current source', pins: ['a', 'b'], params: source(1e-3, 'A') },
    SW: { name: 'switch', pins: ['a', 'b'], params: { closed: bool(false), ron: pos(1e-3, 'Ω'), roff: pos(1e12, 'Ω') } },
    SW2: { name: 'changeover (SPDT) switch', pins: ['com', 'a', 'b'], params: { pos: { kind: 'bit', def: 0 }, ron: pos(1e-3, 'Ω'), roff: pos(1e12, 'Ω') } },
    D: { name: 'diode', pins: ['a', 'k'], params: { model: { kind: 'model', def: 'silicon' }, is: opt('pos', 'A'), n: opt('pos'), rs: opt('nonneg', 'Ω'), bv: opt('pos', 'V'), ibv: opt('pos', 'A'), nbv: opt('pos') } },
    NPN: { name: 'NPN transistor', pins: ['c', 'b', 'e'], params: { bf: pos(100), br: pos(0.1), is: pos(1e-14, 'A'), va: opt('pos', 'V') } },
    PNP: { name: 'PNP transistor', pins: ['c', 'b', 'e'], params: { bf: pos(100), br: pos(0.1), is: pos(1e-14, 'A'), va: opt('pos', 'V') } },
    NMOS: { name: 'N-channel MOSFET', pins: ['d', 'g', 's'], join: [[0, 2]], params: { vt: num(2, 'V'), k: pos(0.1, 'A/V²'), lambda: nonneg(0, '1/V'), bodyDiode: bool(true) } },
    PMOS: { name: 'P-channel MOSFET', pins: ['d', 'g', 's'], join: [[0, 2]], params: { vt: num(2, 'V'), k: pos(0.1, 'A/V²'), lambda: nonneg(0, '1/V'), bodyDiode: bool(true) } },
    NJF: { name: 'N-channel JFET', pins: ['d', 'g', 's'], params: { idss: pos(8e-3, 'A'), vp: { kind: 'nonzero', def: -4, unit: 'V' }, lambda: nonneg(0, '1/V'), is: pos(1e-14, 'A') } },
    PJF: { name: 'P-channel JFET', pins: ['d', 'g', 's'], params: { idss: pos(8e-3, 'A'), vp: { kind: 'nonzero', def: 4, unit: 'V' }, lambda: nonneg(0, '1/V'), is: pos(1e-14, 'A') } },
    OPAMP: { name: 'op-amp', pins: ['inp', 'inn', 'out'], join: [[0, 1]], grounded: [2], params: opamp(1e5, 1e6, 2e6, 1.5) },
    COMP: { name: 'comparator', pins: ['inp', 'inn', 'out'], join: [[0, 1]], grounded: [2], params: opamp(2e5, 1e8, 1e7, 0) },
    VM: { name: 'voltmeter', pins: ['p', 'n'], params: { r: pos(10e6, 'Ω') } },
    AM: { name: 'ammeter', pins: ['p', 'n'], params: { r: nonneg(0, 'Ω') } },
    NE555: {
      name: '555 timer', pins: ['gnd', 'trig', 'out', 'reset', 'ctrl', 'thr', 'dis', 'vcc'], join: [[0, 2, 3, 4, 6, 7]],
      params: { rdiv: pos(5000, 'Ω'), vdrop: nonneg(1.3, 'V'), vlow: nonneg(0.1, 'V'), rout: pos(10, 'Ω'), rdis: pos(10, 'Ω') },
    },
    XFMR: {
      name: 'transformer', pins: ['p1', 'p2', 's1', 's2'], join: [[0, 1], [2, 3]],
      params: { lp: pos(1, 'H'), ratio: pos(10), k: { kind: 'coupling', def: 0.999 }, rp: nonneg(0, 'Ω'), rs: nonneg(0, 'Ω') },
    },
  };

  /** Saturation current that puts a diode at vf volts when it carries i amps. */
  const fitIs = (vf, i, n, rs) => i / (Math.exp((vf - i * rs) / (n * VT)) - 1);
  const led = (vf, n, rs) => ({ is: fitIs(vf, 10e-3, n, rs), n, rs });
  /** Diode models: forward voltages are those of typical parts (see the header comment). */
  const DIODES = {
    silicon: { is: fitIs(0.65, 1e-3, 1.2, 0.6), n: 1.2, rs: 0.6, bv: 100 },              // 1N4148-like
    rectifier: { is: fitIs(0.66, 10e-3, 1.7, 0.04), n: 1.7, rs: 0.04, bv: 1000 },        // 1N4007-like
    schottky: { is: fitIs(0.25, 1e-3, 1.05, 0.5), n: 1.05, rs: 0.5, bv: 30 },            // BAT85 / 1N5817-like
    germanium: { is: fitIs(0.28, 1e-3, 1.3, 5), n: 1.3, rs: 5, bv: 60 },                 // 1N34A-like
    'led-red': led(1.8, 1.9, 3),
    'led-yellow': led(2.0, 2.0, 3),
    'led-green': led(2.1, 2.1, 3),
    'led-blue': led(3.0, 3.0, 5),
    'led-white': led(3.0, 3.0, 5),
    zener: { is: 1e-14, n: 1, rs: 2, bv: 5.1, ibv: 5e-3, nbv: 2 },                       // bv at 5 mA, about 12 Ω slope there
  };
  const DIODE_ALIAS = { '1N4148': 'silicon', '1N914': 'silicon', '1N4001': 'rectifier', '1N4007': 'rectifier', led: 'led-red', ge: 'germanium' };

  const show = (v) => (typeof v === 'string' ? '"' + v + '"' : String(v));
  /** Check one parameter value; returns the cleaned value, or undefined after reporting the problem. */
  function checkParam(id, name, spec, v, err) {
    const unit = spec.unit ? ' (' + spec.unit + ')' : '';
    const bad = (what) => { err('bad-value', id, id + ': ' + name + ' must be ' + what + unit + '; got ' + show(v) + '.', name); };
    switch (spec.kind) {
      case 'pos': if (!isNum(v) || v <= 0) return bad('a number greater than zero'); return v;
      case 'nonneg': if (!isNum(v) || v < 0) return bad('zero or a positive number'); return v;
      case 'num': if (!isNum(v)) return bad('a number'); return v;
      case 'nonzero': if (!isNum(v) || v === 0) return bad('a number other than zero'); return v;
      case 'frac': if (!isNum(v) || v < 0 || v > 1) return bad('a number from 0 to 1'); return v;
      case 'coupling': if (!isNum(v) || v <= 0 || v > 1) return bad('greater than 0 and at most 1'); return v;
      case 'bool': if (v !== true && v !== false && v !== 0 && v !== 1) return bad('true or false'); return !!v;
      case 'bit': if (v !== true && v !== false && v !== 0 && v !== 1) return bad('0 or 1'); return v ? 1 : 0;
      case 'enum': if (spec.list.indexOf(v) < 0) return bad('one of ' + spec.list.join(', ')); return v;
      case 'model': {
        const m = DIODE_ALIAS[v] || v;
        if (typeof m !== 'string' || !DIODES[m]) return bad('one of ' + Object.keys(DIODES).join(', '));
        return m;
      }
    }
    return v;
  }
  /** Read an element's parameters (raw fields over `base`, else the defaults). Null when any is bad. */
  function readParams(id, type, raw, err, base) {
    const specs = TYPES[type].params, p = {};
    let ok = true;
    for (const name in specs) {
      const spec = specs[name];
      let v = raw[name];
      if (v === undefined || (v === null && spec.optional)) {
        p[name] = v === null ? null : base ? base[name] : spec.def;
        continue;
      }
      v = checkParam(id, name, spec, v, err);
      if (v === undefined) ok = false; else p[name] = v;
    }
    if (!ok) return null;
    if (type === 'OPAMP' || type === 'COMP') {
      if (p.vpos - p.headroom <= p.vneg + p.headroom) {
        err('bad-value', id, id + ': the supply rails leave no room for the output (vpos − headroom must be above vneg + headroom).', 'vpos');
        return null;
      }
    }
    return p;
  }

  /* ================================================================ validation */
  /** Union-find over strings. */
  function Sets() { this.parent = new Map(); }
  Sets.prototype.find = function (a) {
    const P = this.parent;
    if (!P.has(a)) { P.set(a, a); return a; }
    let r = a;
    while (P.get(r) !== r) r = P.get(r);
    while (P.get(a) !== r) { const n = P.get(a); P.set(a, r); a = n; }
    return r;
  };
  Sets.prototype.join = function (a, b) { a = this.find(a); b = this.find(b); if (a !== b) this.parent.set(a, b); };

  /** Checks a netlist. Returns {ok, errors, warnings} (and, for create(), the cleaned elements). */
  function check(netlist, options) {
    const errors = [], warnings = [], els = [];
    const push = (arr) => (code, id, message, field, extra) => {
      const o = { code, message };
      if (id != null) o.id = id;
      if (field) o.field = field;
      if (extra) Object.assign(o, extra);
      arr.push(o);
    };
    const err = push(errors), warn = push(warnings);
    const ground = String(options && options.ground != null ? options.ground : '0');
    const out = { ok: false, errors, warnings, elements: els, ground };
    if (!netlist || typeof netlist !== 'object' || !Array.isArray(netlist.elements)) {
      err('bad-netlist', null, 'The netlist must be an object with an "elements" list.');
      return out;
    }
    const seen = new Set();
    netlist.elements.forEach((raw, k) => {
      if (!raw || typeof raw !== 'object') return err('bad-element', null, 'Element ' + (k + 1) + ' is not an object.');
      const id = typeof raw.id === 'string' || typeof raw.id === 'number' ? String(raw.id) : '';
      if (!id) return err('bad-id', null, 'Element ' + (k + 1) + ' (' + show(raw.type) + ') has no id.');
      if (seen.has(id)) return err('duplicate-id', id, 'Two parts are called ' + id + '; every part needs its own name.');
      seen.add(id);
      const T = Object.prototype.hasOwnProperty.call(TYPES, raw.type) ? TYPES[raw.type] : null;
      if (!T) return err('unknown-type', id, id + ': ' + show(raw.type) + ' is not a kind of part this simulator knows.');
      if (!Array.isArray(raw.nodes) || raw.nodes.length !== T.pins.length) {
        return err('bad-nodes', id, id + ': a ' + T.name + ' needs ' + T.pins.length + ' nodes (' + T.pins.join(', ') + ').');
      }
      const nodes = raw.nodes.map((n) => (n == null || n === '' ? null : String(n)));
      const p = readParams(id, raw.type, raw, err, null);
      if (p) els.push({ id, type: raw.type, nodes, p });
    });
    if (!netlist.elements.length) err('empty', null, 'The circuit is empty: add some parts.');
    else if (els.length) topology(els, ground, err, warn);
    out.ok = errors.length === 0;
    return out;
  }

  /** Wiring mistakes that can be seen without solving anything. */
  function topology(els, ground, err, warn) {
    // 1. ground, and pins that go nowhere
    const uses = new Map();
    els.forEach((e) => e.nodes.forEach((n) => { if (n != null) uses.set(n, (uses.get(n) || 0) + 1); }));
    if (!uses.has(ground)) {
      err('no-ground', null, 'Nothing is connected to ground' + (ground === '0' ? '' : ' (node "' + ground + '")') + '. Add a ground so that the voltages have a reference.');
    }
    const open = new Set();
    els.forEach((e) => {
      const pins = [];
      e.nodes.forEach((n, k) => {
        if (n == null || (n !== ground && uses.get(n) === 1)) { pins.push(TYPES[e.type].pins[k]); if (n != null) open.add(n); }
      });
      if (pins.length) warn('open-pin', e.id, e.id + ': pin' + (pins.length > 1 ? 's ' : ' ') + list(pins) + (pins.length > 1 ? ' are' : ' is') + ' not connected to anything.');
    });
    // 2. parts with both ends on one node
    els.forEach((e) => {
      if (e.nodes.length !== 2 || e.nodes[0] == null || e.nodes[0] !== e.nodes[1]) return;
      if (e.type === 'V' && (e.p.wave !== 'dc' || e.p.dc !== 0)) {
        warn('shorted-source', e.id, e.id + ': both terminals are on the same node, so the source is short-circuited and a huge current flows. Put a resistor in the loop.');
      } else {
        warn('shorted', e.id, e.id + ': both ends are on the same node (a wire short-circuits it), so it does nothing.');
      }
    });
    // 3. islands with no path to ground
    const sets = new Sets();
    const name = (e, k) => (e.nodes[k] == null ? e.id + '\u0000' + k : 'n:' + e.nodes[k]);
    els.forEach((e) => {
      const T = TYPES[e.type];
      (T.join || [e.nodes.map((n, k) => k)]).forEach((g) => { for (let k = 1; k < g.length; k++) sets.join(name(e, g[0]), name(e, g[k])); });
      (T.grounded || []).forEach((k) => sets.join(name(e, k), 'n:' + ground));
      e.nodes.forEach((n, k) => sets.find(name(e, k)));
    });
    const home = sets.find('n:' + ground), islands = new Map();
    els.forEach((e) => e.nodes.forEach((n, k) => {
      if (n == null || open.has(n)) return;
      const r = sets.find(name(e, k));
      if (r === home) return;
      if (!islands.has(r)) islands.set(r, { ids: [], nodes: [] });
      const I = islands.get(r);
      if (I.ids.indexOf(e.id) < 0) I.ids.push(e.id);
      if (I.nodes.indexOf(n) < 0) I.nodes.push(n);
    }));
    if (uses.has(ground)) {
      islands.forEach((I) => {
        warn('floating', null, (I.ids.length > 6 ? I.ids.slice(0, 6).join(', ') + '…' : list(I.ids)) + (I.ids.length > 1 ? ' are' : ' is') +
          ' not connected to ground (not even through other parts), so the voltages there have no reference; they are shown as if that part of the circuit sat near 0 V.',
          null, { ids: I.ids, nodes: I.nodes });
      });
    }
    // 4. loops of ideal voltage sources and ammeters (nothing limits the current)
    const forest = new Sets(), adj = new Map();
    const link = (a, b, emf, id, steady) => {
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push({ to: b, emf, id, steady });
      adj.get(b).push({ to: a, emf: -emf, id, steady });
    };
    els.forEach((e) => {
      if ((e.type !== 'V' && e.type !== 'AM') || e.nodes[0] == null || e.nodes[1] == null || e.nodes[0] === e.nodes[1]) return;
      if (e.type === 'V' && e.p.rs > 0) return;
      if (e.type === 'AM' && e.p.r > 0) return;
      const a = e.nodes[0], b = e.nodes[1];
      const steady = e.type === 'AM' || e.p.wave === 'dc', emf = e.type === 'AM' ? 0 : e.p.dc;
      if (forest.find(a) !== forest.find(b)) { forest.join(a, b); link(a, b, emf, e.id, steady); return; }
      // a loop: walk the tree from a to b, adding up the e.m.f.s
      const prev = new Map([[a, null]]), queue = [a];
      while (queue.length && !prev.has(b)) {
        const n = queue.shift();
        (adj.get(n) || []).forEach((ed) => { if (!prev.has(ed.to)) { prev.set(ed.to, { from: n, ed }); queue.push(ed.to); } });
      }
      let sum = 0, allSteady = steady, n = b;
      const ids = [e.id];
      let meter = e.type === 'AM';
      while (prev.get(n)) {
        const st = prev.get(n);
        sum += st.ed.emf; allSteady = allSteady && st.ed.steady;
        if (ids.indexOf(st.ed.id) < 0) ids.unshift(st.ed.id);
        n = st.from;
      }
      ids.forEach((id) => { const x = els.find((q) => q.id === id); if (x && x.type === 'AM') meter = true; });
      if (allSteady && Math.abs(sum - emf) < 1e-12) return;      // equal sources in parallel: harmless
      warn('source-loop', null, list(ids) + ' form a loop with no resistance in it' + (ids.length === 2 ? ' (they are connected in parallel)' : '') +
        ', so a huge current flows. ' + (meter ? 'An ammeter goes in series with a part, never straight across a source.' : 'Put a resistor in the loop, or remove one of them.'),
        null, { ids });
    });
  }

  /* ================================================================ devices
   * A device stamps itself into the system  A·x = b  (row n: currents leaving node n through the parts =
   * currents injected into it; extra rows are branch equations). The simulator calls, where they exist:
   *   setup()                  work out constants from the parameters p (again after every set())
   *   stampG(G, M)             constant conductances and branch equations
   *   stampC(C, M)             capacitances / inductances: the step matrix is G + k·C with k = 1/h or 2/h
   *   src(b, t, scale, dc)     independent sources (dc: the operating-point value)
   *   zero(x) / fromDC(x)      set the stored state for a start from nothing / from the operating point
   *   hist(b, k, trap)         the memory of the last step (companion sources)
   *   accept(x, k, trap)       a step has been accepted: update the stored state
   *   load(A, b, x, M, first)  nonlinear parts: stamp the tangent at x; true if the step had to be limited
   *   region(x) / loadM / loadB / sig   piecewise-linear parts (op-amp, 555): see class OpAmp
   *   cur(x, view)             current first pin → second pin;  pinCur(x, view, out)  current into each pin
   *   info(x, view)            the teaching status */
  const cond = (A, M, a, b, g) => {
    A[a * M + a] += g; A[b * M + b] += g; A[a * M + b] -= g; A[b * M + a] -= g;
  };
  /** A branch a → b with its own current unknown j:  v(a) − v(b) − r·i = (source). */
  const branch = (G, M, a, b, j, r) => {
    G[j * M + a] += 1; G[j * M + b] -= 1; G[j * M + j] -= r;
    G[a * M + j] += 1; G[b * M + j] -= 1;
  };
  /** Newton step limiter for an ideal junction (see Junction.limit). */
  const limJ = (vnew, vold, nvt, vcrit) => {
    if (vnew > vcrit && vnew > vold) {
      let vl = vold + nvt * Math.log(1 + (vnew - vold) / nvt);
      if (vl < vcrit) vl = vcrit;
      return vl < vnew ? vl : vnew;
    }
    return vnew;
  };

  class Dev {
    constructor(sim, el, n) {
      this.sim = sim; this.id = el.id; this.type = el.type; this.p = el.p; this.n = n;
    }
    setup() {}
    pinCur(x, view, out) { const i = this.cur(x, view); out[0] = i; out[1] = -i; }
    main(x, view) { return this.cur(x, view); }
    info() { return {}; }
  }

  class Resistor extends Dev {            // also the voltmeter
    setup() { this.g = 1 / Math.max(this.type === 'VM' ? this.p.r : this.p.value, 1e-9); }
    stampG(G, M) { cond(G, M, this.n[0], this.n[1], this.g); }
    cur(x) { return (x[this.n[0]] - x[this.n[1]]) * this.g; }
    info(x) { return this.type === 'VM' ? { v: x[this.n[0]] - x[this.n[1]] } : {}; }
  }

  /** Switches are branches (v(a) − v(b) − r·i = 0, the current an unknown) rather than conductances: a closed
   *  switch is a thousand siemens, and added into a node equation that would swamp the picoamp terms next to it. */
  class Switch extends Dev {              // a b, branch current n[2]
    setup() { this.r = this.p.closed ? this.p.ron : this.p.roff; }
    stampG(G, M) { branch(G, M, this.n[0], this.n[1], this.n[2], this.r); }
    cur(x) { return x[this.n[2]]; }
    info() { return { closed: !!this.p.closed }; }
  }

  class Pot extends Dev {                 // a – w – b
    setup() {
      const p = this.p, least = Math.max(p.value * 1e-4, 1e-3);
      this.ga = 1 / Math.max(p.value * p.pos, least);
      this.gb = 1 / Math.max(p.value * (1 - p.pos), least);
    }
    stampG(G, M) { cond(G, M, this.n[0], this.n[1], this.ga); cond(G, M, this.n[1], this.n[2], this.gb); }
    pinCur(x, view, out) {
      out[0] = (x[this.n[0]] - x[this.n[1]]) * this.ga;
      out[2] = (x[this.n[2]] - x[this.n[1]]) * this.gb;
      out[1] = -out[0] - out[2];
    }
    cur(x) { return (x[this.n[0]] - x[this.n[1]]) * this.ga; }
    info() { return { ra: 1 / this.ga, rb: 1 / this.gb }; }
  }

  class Switch2 extends Dev {             // com a b; branch currents n[3] (com → a) and n[4] (com → b); pos 0 joins com to a
    setup() { const p = this.p; this.ra = p.pos ? p.roff : p.ron; this.rb = p.pos ? p.ron : p.roff; }
    stampG(G, M) { branch(G, M, this.n[0], this.n[1], this.n[3], this.ra); branch(G, M, this.n[0], this.n[2], this.n[4], this.rb); }
    pinCur(x, view, out) { out[1] = -x[this.n[3]]; out[2] = -x[this.n[4]]; out[0] = x[this.n[3]] + x[this.n[4]]; }
    cur(x) { return x[this.n[3]] + x[this.n[4]]; }
    info() { return { pos: this.p.pos }; }
  }

  class Capacitor extends Dev {
    setup() { this.c = this.p.value; }
    stampC(C, M) { cond(C, M, this.n[0], this.n[1], this.c); }
    zero() { this.v = this.p.ic || 0; this.i = 0; }
    fromDC(x) { this.v = x[this.n[0]] - x[this.n[1]]; this.i = 0; }
    hist(b, k, trap) {
      const ieq = k * this.c * this.v + (trap ? this.i : 0);
      b[this.n[0]] += ieq; b[this.n[1]] -= ieq;
    }
    accept(x, k, trap) {
      const v = x[this.n[0]] - x[this.n[1]];
      this.i = k * this.c * (v - this.v) - (trap ? this.i : 0);
      this.v = v;
    }
    states(add) { add(this.n[0], this.n[1], 0); }
    snap() { return { v: this.v, i: this.i }; }
    carry(o) { this.v = o.v; this.i = o.i; }
    cur(x, view) { return view.dc ? 0 : this.i; }
    info(x) { const v = x[this.n[0]] - x[this.n[1]]; return { v, q: this.c * v, energy: 0.5 * this.c * v * v }; }
  }

  class Inductor extends Dev {            // branch current unknown n[2]
    setup() { this.l = this.p.value; this.r = Math.max(this.p.rs, RMIN); }
    stampG(G, M) { branch(G, M, this.n[0], this.n[1], this.n[2], this.r); }
    stampC(C, M) { C[this.n[2] * M + this.n[2]] -= this.l; }
    zero(x) { this.i = this.p.ic || 0; this.vl = 0; x[this.n[2]] = this.i; }
    fromDC(x) { this.i = x[this.n[2]]; this.vl = 0; }
    hist(b, k, trap) { b[this.n[2]] -= k * this.l * this.i + (trap ? this.vl : 0); }
    accept(x, k, trap) {
      const i = x[this.n[2]];
      this.vl = k * this.l * (i - this.i) - (trap ? this.vl : 0);
      this.i = i;
    }
    states(add) { add(this.n[2], 0, 1); }
    snap() { return { i: this.i, vl: this.vl }; }
    carry(o, x) { this.i = o.i; this.vl = o.vl; x[this.n[2]] = o.i; }
    cur(x) { return x[this.n[2]]; }
    info(x) { const i = x[this.n[2]]; return { i, energy: 0.5 * this.l * i * i }; }
  }

  class Transformer extends Dev {         // p1 p2 s1 s2, branch currents n[4] (primary) and n[5] (secondary)
    setup() {
      const p = this.p;
      this.l1 = p.lp; this.l2 = p.lp / (p.ratio * p.ratio); this.m = p.k * p.lp / p.ratio;
      this.r1 = Math.max(p.rp, RMIN); this.r2 = Math.max(p.rs, RMIN);
    }
    stampG(G, M) { branch(G, M, this.n[0], this.n[1], this.n[4], this.r1); branch(G, M, this.n[2], this.n[3], this.n[5], this.r2); }
    stampC(C, M) {
      const a = this.n[4], b = this.n[5];
      C[a * M + a] -= this.l1; C[a * M + b] -= this.m; C[b * M + a] -= this.m; C[b * M + b] -= this.l2;
    }
    zero() { this.i1 = 0; this.i2 = 0; this.v1 = 0; this.v2 = 0; }
    fromDC(x) { this.i1 = x[this.n[4]]; this.i2 = x[this.n[5]]; this.v1 = 0; this.v2 = 0; }
    hist(b, k, trap) {
      b[this.n[4]] -= k * (this.l1 * this.i1 + this.m * this.i2) + (trap ? this.v1 : 0);
      b[this.n[5]] -= k * (this.m * this.i1 + this.l2 * this.i2) + (trap ? this.v2 : 0);
    }
    accept(x, k, trap) {
      const i1 = x[this.n[4]], i2 = x[this.n[5]], d1 = i1 - this.i1, d2 = i2 - this.i2;
      this.v1 = k * (this.l1 * d1 + this.m * d2) - (trap ? this.v1 : 0);
      this.v2 = k * (this.m * d1 + this.l2 * d2) - (trap ? this.v2 : 0);
      this.i1 = i1; this.i2 = i2;
    }
    states(add) { add(this.n[4], 0, 1); add(this.n[5], 0, 1); }
    snap() { return { i1: this.i1, i2: this.i2, v1: this.v1, v2: this.v2 }; }
    carry(o, x) { this.i1 = o.i1; this.i2 = o.i2; this.v1 = o.v1; this.v2 = o.v2; x[this.n[4]] = o.i1; x[this.n[5]] = o.i2; }
    cur(x) { return x[this.n[4]]; }
    pinCur(x, view, out) { out[0] = x[this.n[4]]; out[1] = -out[0]; out[2] = x[this.n[5]]; out[3] = -out[2]; }
    info(x) { return { ip: x[this.n[4]], is: x[this.n[5]], vp: x[this.n[0]] - x[this.n[1]], vs: x[this.n[2]] - x[this.n[3]] }; }
  }

  class VSource extends Dev {             // also the ammeter (a 0 V source); branch current unknown n[2]
    setup() {
      const p = this.p;
      if (this.type === 'AM') { this.r = Math.max(p.r, RMIN); return; }
      this.r = Math.max(p.rs, RMIN);
      if (this.wave) this.wave.set(p, this.sim.t); else this.wave = new Wave(p);
    }
    stampG(G, M) { branch(G, M, this.n[0], this.n[1], this.n[2], this.r); }
    src(b, t, scale, dc) { if (this.wave) b[this.n[2]] += scale * (dc ? this.wave.dc() : this.wave.value(t)); }
    carry(o) { if (this.wave && o.wave) this.wave.shift = o.wave.shift; }
    cur(x) { return x[this.n[2]]; }
    info(x, view) { return this.wave ? { v: view.dc ? this.wave.dc() : this.wave.value(view.t) } : { i: x[this.n[2]] }; }
  }

  class ISource extends Dev {             // the current flows a → b through the source (out of pin b)
    setup() { if (this.wave) this.wave.set(this.p, this.sim.t); else this.wave = new Wave(this.p); }
    src(b, t, scale, dc) {
      const i = scale * (dc ? this.wave.dc() : this.wave.value(t));
      b[this.n[0]] -= i; b[this.n[1]] += i;
    }
    carry(o) { if (o.wave) this.wave.shift = o.wave.shift; }
    cur(x, view) { return view.dc ? this.wave.dc() : this.wave.value(view.t); }
    info(x, view) { return { i: this.cur(x, view) }; }
  }

  class Diode extends Dev {
    setup() {
      const p = this.p, m = DIODES[p.model], vt = this.sim.vt;
      const pick = (k, d) => (p[k] != null ? p[k] : m[k] != null ? m[k] : d);
      const n = pick('n', 1);
      const args = [pick('is', 1e-14), n * vt, pick('rs', 0), pick('bv', 0), pick('ibv', 1e-4), pick('nbv', n) * vt];
      if (this.j) this.j.set.apply(this.j, args); else this.j = new Junction(args[0], args[1], args[2], args[3], args[4], args[5]);
      this.vo = 0;
    }
    load(A, b, x, M, first) {
      const a = this.n[0], k = this.n[1], j = this.j;
      let v = x[a] - x[k], lim = false;
      if (!first) {
        const vl = j.limit(v, this.vo);
        if (vl !== v) { lim = Math.abs(vl - v) > 1e-9; v = vl; }
      }
      j.calc(v);
      this.vo = v;
      const g = j.g, ieq = j.i - g * v;
      cond(A, M, a, k, g);
      b[a] -= ieq; b[k] += ieq;
      return lim;
    }
    cur(x) { this.j.calc(x[this.n[0]] - x[this.n[1]]); return this.j.i; }
    info(x) {
      const v = x[this.n[0]] - x[this.n[1]], j = this.j;
      j.calc(v);
      const i = j.i;
      return { state: j.bv && i < -1e-6 && v < -0.5 * j.bv ? 'breakdown' : i > 1e-6 ? 'on' : 'off', v, i, rd: 1 / j.g, model: this.p.model };
    }
  }

  class BJT extends Dev {                 // c b e; Ebers–Moll transport model
    setup() {
      const p = this.p, sim = this.sim;
      this.pol = this.type === 'PNP' ? -1 : 1;
      this.is = p.is * (1 + sim.mismatch * hashUnit(this.id));
      this.vt = sim.vt;
      this.vcrit = this.vt * Math.log(this.vt / (Math.SQRT2 * this.is));
      this.von = this.vt * Math.log(1 + 1e-7 / this.is);       // junction voltage that carries 0.1 µA
      this.vbeo = 0; this.vbco = 0;
    }
    /** Currents (into collector, into base, as for an NPN) and their slopes at vbe, vbc. */
    calc(vbe, vbc) {
      const p = this.p, vt = this.vt, is = this.is;
      const uf = vbe / vt, ur = vbc / vt, ef = lexp(uf), er = lexp(ur), df = dlexp(uf, ef), dr = dlexp(ur, er);
      let q = 1, dq = 0;                                        // Early effect: the transport current grows with −vbc
      if (p.va) { q = 1 - vbc / p.va; dq = -1 / p.va; if (q < 0.05) { q = 0.05; dq = 0; } }
      const it = is * (ef - er) * q;
      const gtf = is * df / vt * q, gtr = -is * dr / vt * q + is * (ef - er) * dq;
      const ibe = is / p.bf * (ef - 1) + GMIN * vbe, gbe = is / p.bf * df / vt + GMIN;
      const ibc = is / p.br * (er - 1) + GMIN * vbc, gbc = is / p.br * dr / vt + GMIN;
      this.ic = it - ibc; this.ib = ibe + ibc;
      this.gcf = gtf; this.gcr = gtr - gbc; this.gbe = gbe; this.gbc = gbc;
    }
    load(A, b, x, M, first) {
      const c = this.n[0], bb = this.n[1], e = this.n[2], pol = this.pol;
      let vbe = pol * (x[bb] - x[e]), vbc = pol * (x[bb] - x[c]), lim = false;
      if (!first) {
        const l1 = limJ(vbe, this.vbeo, this.vt, this.vcrit), l2 = limJ(vbc, this.vbco, this.vt, this.vcrit);
        if (Math.abs(l1 - vbe) > 1e-9 || Math.abs(l2 - vbc) > 1e-9) lim = true;
        vbe = l1; vbc = l2;
      }
      this.vbeo = vbe; this.vbco = vbc;
      this.calc(vbe, vbc);
      const gcf = this.gcf, gcr = this.gcr, gbe = this.gbe, gbc = this.gbc;
      const ceq = pol * (this.ic - gcf * vbe - gcr * vbc), beq = pol * (this.ib - gbe * vbe - gbc * vbc);
      A[c * M + bb] += gcf + gcr; A[c * M + e] -= gcf; A[c * M + c] -= gcr;
      A[bb * M + bb] += gbe + gbc; A[bb * M + e] -= gbe; A[bb * M + c] -= gbc;
      A[e * M + bb] -= gcf + gcr + gbe + gbc; A[e * M + e] += gcf + gbe; A[e * M + c] += gcr + gbc;
      b[c] -= ceq; b[bb] -= beq; b[e] += ceq + beq;
      return lim;
    }
    at(x) { this.calc(this.pol * (x[this.n[1]] - x[this.n[2]]), this.pol * (x[this.n[1]] - x[this.n[0]])); }
    pinCur(x, view, out) { this.at(x); out[0] = this.pol * this.ic; out[1] = this.pol * this.ib; out[2] = -out[0] - out[1]; }
    cur(x) { this.at(x); return this.pol * this.ic; }
    info(x) {
      const pol = this.pol, vbe = pol * (x[this.n[1]] - x[this.n[2]]), vbc = pol * (x[this.n[1]] - x[this.n[0]]);
      this.calc(vbe, vbc);
      const fwd = vbe > this.von, rev = vbc > this.von;
      const region = fwd ? (rev ? 'saturation' : 'active') : rev ? 'reverse' : 'cutoff';
      const ic = this.ic, ib = this.ib;
      return {
        region, vbe: pol * vbe, vce: pol * (vbe - vbc), vbc: pol * vbc, ic: pol * ic, ib: pol * ib, ie: pol * (ic + ib),
        beta: Math.abs(ib) > 1e-15 ? ic / ib : 0, gm: this.gcf, rpi: 1 / this.gbe, ro: this.p.va && ic > 0 ? this.p.va / ic : 0,
      };
    }
  }

  /** Square-law channel (drain → source current for vd ≥ 0), shared by the MOSFET and the JFET. */
  function channel(dev, vg, vd, k, vt, lambda) {
    const vov = vg - vt;
    if (vov <= 0) { dev.cid = 0; dev.cgm = 0; dev.cgd = 0; return; }
    const m = 1 + lambda * vd;
    if (vd < vov) {
      const f = vov * vd - 0.5 * vd * vd;
      dev.cid = k * f * m; dev.cgm = k * vd * m; dev.cgd = k * (vov - vd) * m + k * f * lambda;
    } else {
      dev.cid = 0.5 * k * vov * vov * m; dev.cgm = k * vov * m; dev.cgd = 0.5 * k * vov * vov * lambda;
    }
  }
  /** Channel current ich (d → s) with slopes gm, gds at vgs, vds of either sign (the channel is symmetric). */
  function fet(dev, vgs, vds, k, vt, lambda) {
    if (vds >= 0) { channel(dev, vgs, vds, k, vt, lambda); dev.ich = dev.cid; dev.gm = dev.cgm; dev.gds = dev.cgd; return; }
    channel(dev, vgs - vds, -vds, k, vt, lambda);
    dev.ich = -dev.cid; dev.gm = -dev.cgm; dev.gds = dev.cgm + dev.cgd;
  }
  const fetRegion = (vgs, vds, vt) => {
    const vg = vds >= 0 ? vgs : vgs - vds, vd = Math.abs(vds);
    return vg <= vt ? 'cutoff' : vd < vg - vt ? 'triode' : 'saturation';
  };

  class Mosfet extends Dev {              // d g s; body tied to the source
    setup() {
      const p = this.p, sim = this.sim;
      this.pol = this.type === 'PMOS' ? -1 : 1;
      this.k = p.k * (1 + sim.mismatch * hashUnit(this.id));
      this.body = p.bodyDiode ? (this.body || new Junction(1e-12, sim.vt, 0.05)) : null;
      this.vgso = 0; this.vdso = 0;
    }
    calc(vgs, vds) {
      fet(this, vgs, vds, this.k, this.p.vt, this.p.lambda);
      this.gds += GMIN; this.ich += GMIN * vds;
      if (this.body) { this.body.calc(-vds); this.ich -= this.body.i; this.gds += this.body.g; }
    }
    load(A, b, x, M, first) {
      const d = this.n[0], g = this.n[1], s = this.n[2], pol = this.pol;
      let vgs = pol * (x[g] - x[s]), vds = pol * (x[d] - x[s]), lim = false;
      if (!first) {
        const top = Math.max(this.vgso, this.p.vt) + 2 + Math.abs(this.vgso - this.p.vt);   // do not open the channel too far in one step
        if (vgs > top) { vgs = top; lim = true; }
        if (this.body) {
          const vb = this.body.limit(-vds, -this.vdso);
          if (Math.abs(vb + vds) > 1e-9) { vds = -vb; lim = true; }
        }
      }
      this.vgso = vgs; this.vdso = vds;
      this.calc(vgs, vds);
      const gm = this.gm, gds = this.gds, ieq = pol * (this.ich - gm * vgs - gds * vds);
      A[d * M + g] += gm; A[d * M + s] -= gm + gds; A[d * M + d] += gds;
      A[s * M + g] -= gm; A[s * M + s] += gm + gds; A[s * M + d] -= gds;
      b[d] -= ieq; b[s] += ieq;
      return lim;
    }
    at(x) { this.calc(this.pol * (x[this.n[1]] - x[this.n[2]]), this.pol * (x[this.n[0]] - x[this.n[2]])); }
    pinCur(x, view, out) { this.at(x); out[0] = this.pol * this.ich; out[1] = 0; out[2] = -out[0]; }
    cur(x) { this.at(x); return this.pol * this.ich; }
    info(x) {
      const pol = this.pol, vgs = pol * (x[this.n[1]] - x[this.n[2]]), vds = pol * (x[this.n[0]] - x[this.n[2]]);
      this.calc(vgs, vds);
      return { region: fetRegion(vgs, vds, this.p.vt), vgs: pol * vgs, vds: pol * vds, id: pol * this.ich, vov: vgs - this.p.vt, gm: Math.abs(this.gm), gds: this.gds };
    }
  }

  class Jfet extends Dev {                // d g s; Shockley's equation, gate junctions as diodes
    setup() {
      const p = this.p, sim = this.sim;
      this.pol = this.type === 'PJF' ? -1 : 1;
      this.vp = -Math.abs(p.vp);                                // the channel pinches off at vgs = vp (as for an N-channel part)
      this.k = 2 * p.idss * (1 + sim.mismatch * hashUnit(this.id)) / (this.vp * this.vp);
      if (!this.jgs) { this.jgs = new Junction(p.is, sim.vt, 0); this.jgd = new Junction(p.is, sim.vt, 0); } else { this.jgs.set(p.is, sim.vt, 0); this.jgd.set(p.is, sim.vt, 0); }
      this.vgso = 0; this.vgdo = 0;
    }
    calc(vgs, vgd) {
      fet(this, vgs, vgs - vgd, this.k, this.vp, this.p.lambda);
      this.jgs.calc(vgs); this.jgd.calc(vgd);
    }
    load(A, b, x, M, first) {
      const d = this.n[0], g = this.n[1], s = this.n[2], pol = this.pol;
      let vgs = pol * (x[g] - x[s]), vgd = pol * (x[g] - x[d]), lim = false;
      if (!first) {
        const l1 = this.jgs.limit(vgs, this.vgso), l2 = this.jgd.limit(vgd, this.vgdo);
        if (Math.abs(l1 - vgs) > 1e-9 || Math.abs(l2 - vgd) > 1e-9) lim = true;
        vgs = l1; vgd = l2;
      }
      this.vgso = vgs; this.vgdo = vgd;
      this.calc(vgs, vgd);
      const vds = vgs - vgd, gm = this.gm, gds = this.gds + GMIN, ggs = this.jgs.g, ggd = this.jgd.g;
      const deq = pol * (this.ich - gm * vgs - this.gds * vds - (this.jgd.i - ggd * vgd));
      const geq = pol * (this.jgs.i - ggs * vgs + this.jgd.i - ggd * vgd);
      A[d * M + g] += gm - ggd; A[d * M + s] -= gm + gds; A[d * M + d] += gds + ggd;
      A[g * M + g] += ggs + ggd; A[g * M + s] -= ggs; A[g * M + d] -= ggd;
      A[s * M + g] -= gm + ggs; A[s * M + s] += gm + gds + ggs; A[s * M + d] -= gds;
      b[d] -= deq; b[g] -= geq; b[s] += deq + geq;
      return lim;
    }
    at(x) { this.calc(this.pol * (x[this.n[1]] - x[this.n[2]]), this.pol * (x[this.n[1]] - x[this.n[0]])); }
    pinCur(x, view, out) {
      this.at(x);
      out[0] = this.pol * (this.ich - this.jgd.i); out[1] = this.pol * (this.jgs.i + this.jgd.i); out[2] = -out[0] - out[1];
    }
    cur(x) { this.at(x); return this.pol * (this.ich - this.jgd.i); }
    info(x) {
      const pol = this.pol, vgs = pol * (x[this.n[1]] - x[this.n[2]]), vgd = pol * (x[this.n[1]] - x[this.n[0]]);
      this.calc(vgs, vgd);
      return { region: fetRegion(vgs, vgs - vgd, this.vp), vgs: pol * vgs, vds: pol * (vgs - vgd), id: pol * this.ich, ig: pol * (this.jgs.i + this.jgd.i), gm: Math.abs(this.gm) };
    }
  }

  /** Op-amp and comparator: inp inn out, one inside node n[3].
   *  A transconductance gm·(v+ − v− + vos) charges the inside node (g1 ∥ c1: gain gm/g1, one pole), a stiff
   *  clamp holds that node between the output limits, and a buffer with resistance rout drives the pin.
   *  Every piece is piecewise linear, so the part is described by three small "region" numbers:
   *  slewing (−1 0 +1), clamped (−1 0 +1), current-limited (−1 0 +1). Within a region it is a linear part. */
  class OpAmp extends Dev {
    setup() {
      const p = this.p;
      this.gm = 1e-3; this.g1 = this.gm / p.gain; this.c1 = this.gm / (TWO_PI * p.gbw); this.gcl = 1e4 * this.gm;
      this.go = 1 / p.rout; this.gin = 1 / p.rin;
      this.vmax = p.vpos - p.headroom; this.vmin = p.vneg + p.headroom;
      this.imax = p.slew * this.c1; this.ilim = p.ilimit;
      if (this.sl === undefined) { this.sl = 0; this.cl = 0; this.ol = 0; this.vx = 0; this.ix = 0; }
    }
    stampG(G, M) { cond(G, M, this.n[0], this.n[1], this.gin); G[this.n[3] * M + this.n[3]] += this.g1; }
    stampC(C, M) { C[this.n[3] * M + this.n[3]] += this.c1; }
    zero() { this.vx = 0; this.ix = 0; }
    fromDC(x) { this.vx = x[this.n[3]]; this.ix = 0; }
    hist(b, k, trap) { b[this.n[3]] += k * this.c1 * this.vx + (trap ? this.ix : 0); }
    accept(x, k, trap) {
      const v = x[this.n[3]];
      this.ix = k * this.c1 * (v - this.vx) - (trap ? this.ix : 0);
      this.vx = v;
    }
    states(add) { add(this.n[3], 0, 0); }
    snap() { return { vx: this.vx, ix: this.ix }; }
    carry(o, x) { this.vx = o.vx; this.ix = o.ix; x[this.n[3]] = o.vx; }
    regions(x, r) {
      const p = this.p, s = this.sim.scale, vx = x[this.n[3]];
      const u = this.gm * (x[this.n[0]] - x[this.n[1]] + p.vos);
      r[0] = this.imax ? (u > this.imax ? 1 : u < -this.imax ? -1 : 0) : 0;
      r[1] = vx > this.vmax * s ? 1 : vx < this.vmin * s ? -1 : 0;
      const io = this.go * (vx - x[this.n[2]]);
      r[2] = this.ilim ? (io > this.ilim ? 1 : io < -this.ilim ? -1 : 0) : 0;
    }
    region(x) {
      const r = this.sim.r3;
      this.regions(x, r);
      const same = r[0] === this.sl && r[1] === this.cl && r[2] === this.ol;
      this.sl = r[0]; this.cl = r[1]; this.ol = r[2];
      return !same;
    }
    sig() { return this.sl + 1 + 3 * (this.cl + 1) + 9 * (this.ol + 1); }
    loadM(A, M) {
      const xx = this.n[3], o = this.n[2];
      if (this.sl === 0) { A[xx * M + this.n[0]] -= this.gm; A[xx * M + this.n[1]] += this.gm; }
      if (this.cl !== 0) A[xx * M + xx] += this.gcl;
      if (this.ol === 0) { A[o * M + o] += this.go; A[o * M + xx] -= this.go; }
    }
    loadB(b) {
      const xx = this.n[3], s = this.sim.scale;
      b[xx] += this.sl === 0 ? this.gm * this.p.vos : this.sl * this.imax;
      if (this.cl !== 0) b[xx] += this.gcl * (this.cl > 0 ? this.vmax : this.vmin) * s;
      if (this.ol !== 0) b[this.n[2]] += this.ol * this.ilim;
    }
    load(A, b, x, M, first) {
      const ch = first && this.sim.keep ? false : this.region(x);
      this.loadM(A, M); this.loadB(b);
      return ch;
    }
    iout(x) {
      const io = this.go * (x[this.n[3]] - x[this.n[2]]);
      return this.ilim ? Math.max(-this.ilim, Math.min(this.ilim, io)) : io;
    }
    pinCur(x, view, out) { out[0] = (x[this.n[0]] - x[this.n[1]]) * this.gin; out[1] = -out[0]; out[2] = -this.iout(x); }
    cur(x) { return this.iout(x); }
    info(x) {
      const r = [0, 0, 0];
      this.regions(x, r);
      return {
        state: r[1] > 0 ? 'sat+' : r[1] < 0 ? 'sat-' : 'linear', vd: x[this.n[0]] - x[this.n[1]], vout: x[this.n[2]], iout: this.iout(x),
        slewing: r[0] !== 0, limiting: r[2] !== 0, vmax: this.vmax, vmin: this.vmin,
      };
    }
  }

  /** 555 timer, behavioral: gnd trig out reset ctrl thr dis vcc, one inside node n[8] (the ⅓ point).
   *  The latch q is a stored state changed only between time steps (an "event"), so within a step the
   *  part is linear: a divider, an output stage (to vcc when high, to gnd when low) and the discharge switch. */
  class Timer555 extends Dev {
    setup() {
      const p = this.p;
      this.gd = 1 / p.rdiv; this.go = 1 / p.rout; this.gdis = 1 / p.rdis; this.gpull = 1e-5;
      if (this.q === undefined) { this.q = 0; this.qdc = 0; }
    }
    stampG(G, M) {
      const n = this.n;
      cond(G, M, n[7], n[4], this.gd); cond(G, M, n[4], n[8], this.gd); cond(G, M, n[8], n[0], this.gd);
      cond(G, M, n[7], n[3], this.gpull);                       // reset is pulled up inside, so it may be left open
    }
    zero() { this.q = 0; }
    snap() { return { q: this.q }; }
    carry(o) { this.q = o.q; }
    region() { return false; }
    sig() { return this.q; }
    loadM(A, M) {
      const n = this.n;
      if (this.q) cond(A, M, n[7], n[2], this.go);
      else { cond(A, M, n[2], n[0], this.go); cond(A, M, n[6], n[0], this.gdis); }
    }
    loadB(b) {
      const n = this.n, p = this.p;
      if (this.q) { b[n[7]] += this.go * p.vdrop; b[n[2]] -= this.go * p.vdrop; }
      else { b[n[2]] += this.go * p.vlow; b[n[0]] -= this.go * p.vlow; }
    }
    load(A, b, x, M) { this.loadM(A, M); this.loadB(b); return false; }
    /** What the comparators want the latch to be at x; m (returned in this.m) is by how much. */
    want(x) {
      const n = this.n;
      const rst = 0.7 - (x[n[3]] - x[n[0]]), set = x[n[8]] - x[n[1]], clr = x[n[5]] - x[n[4]];
      if (this.q) {                                             // reset pin low, or threshold above ctrl while trigger is not low
        this.m = Math.max(rst, set > 0 ? -1e9 : clr);
        return this.m > 0 ? 0 : 1;
      }
      this.m = rst > 0 ? -1e9 : set;                            // trigger below one third (ctrl / 2), unless held in reset
      return this.m > 0 ? 1 : 0;
    }
    pinCur(x, view, out) {
      const n = this.n, p = this.p, q = view.dc ? this.qdc : this.q;
      const v = (k) => x[n[k]];
      const iout = q ? this.go * (v(7) - p.vdrop - v(2)) : -this.go * (v(2) - v(0) - p.vlow);    // delivered into the out node
      const idis = q ? 0 : this.gdis * (v(6) - v(0));
      out[1] = 0; out[5] = 0;
      out[2] = -iout;
      out[3] = (v(3) - v(7)) * this.gpull;
      out[4] = (v(4) - v(7)) * this.gd + (v(4) - v(8)) * this.gd;
      out[6] = idis;
      out[7] = (v(7) - v(4)) * this.gd + (v(7) - v(3)) * this.gpull + (q ? iout : 0);
      out[0] = (v(0) - v(8)) * this.gd - idis + (q ? 0 : iout);
    }
    cur(x, view) { const o = this.sim.pinBuf; this.pinCur(x, view, o); return -o[2]; }
    info(x, view) {
      const n = this.n, q = view.dc ? this.qdc : this.q;
      return { latch: q ? 'set' : 'reset', out: q ? 'high' : 'low', discharge: !q, vcc: x[n[7]] - x[n[0]], ctrl: x[n[4]] - x[n[0]], trig: x[n[1]] - x[n[0]], thr: x[n[5]] - x[n[0]] };
    }
  }

  const MAKE = {
    R: Resistor, VM: Resistor, SW: Switch, POT: Pot, SW2: Switch2, C: Capacitor, L: Inductor, XFMR: Transformer,
    V: VSource, AM: VSource, I: ISource, D: Diode, NPN: BJT, PNP: BJT, NMOS: Mosfet, PMOS: Mosfet, NJF: Jfet, PJF: Jfet,
    OPAMP: OpAmp, COMP: OpAmp, NE555: Timer555,
  };
  /** Unknowns a part needs besides its pins: inside nodes and branch currents. */
  const EXTRA = { L: [0, 1], V: [0, 1], AM: [0, 1], SW: [0, 1], SW2: [0, 2], XFMR: [0, 2], OPAMP: [1, 0], COMP: [1, 0], NE555: [1, 0] };

  /* ================================================================ the simulator */
  const CACHE_MAX = 12;                   // factorized matrices kept (one per step size and op-amp/555 state)
  const KREF = 1e9;

  class Sim {
    constructor() {
      this.ok = false; this.errors = []; this.warnings = []; this.error = ''; this.code = '';
      this.t = 0; this.nodes = []; this.ids = [];
      this.stats = { steps: 0, rejected: 0, factor: 0 };
    }

    /* ---------------------------------------------------------------- building */
    _init(netlist, o) {
      const res = check(netlist, o);
      this.errors = res.errors; this.warnings = res.warnings;
      this.vt = isNum(o.vt) && o.vt > 0 ? o.vt : VT;
      this.mismatch = isNum(o.mismatch) && o.mismatch >= 0 ? Math.min(o.mismatch, 0.2) : 0.0025;
      this.maxStep = isNum(o.maxStep) && o.maxStep > 0 ? o.maxStep : Infinity;
      this.cmin = isNum(o.cmin) && o.cmin >= 0 ? Math.max(o.cmin, 1e-15) : CMIN;
      if (!res.ok) { this.error = res.errors[0].message; this.code = res.errors[0].code; return; }
      // unknowns: circuit nodes, then nodes inside parts, then branch currents
      const index = new Map([['n:' + res.ground, 0]]), names = [res.ground];
      const node = (name) => {
        if (!index.has(name)) { index.set(name, names.length); names.push(name); }
        return index.get(name);
      };
      const pinNodes = res.elements.map((e) => e.nodes.map((n, k) => node(n == null ? e.id + '.' + TYPES[e.type].pins[k] : 'n:' + n)));
      this.nExt = names.length - 1;
      let next = names.length;
      res.elements.forEach((e, k) => { for (let q = (EXTRA[e.type] || [0, 0])[0]; q > 0; q--) pinNodes[k].push(next++); });
      this.nv = next - 1;                 // unknowns 1…nv are voltages, the rest currents
      res.elements.forEach((e, k) => { for (let q = (EXTRA[e.type] || [0, 0])[1]; q > 0; q--) pinNodes[k].push(next++); });
      const M = (this.M = next);
      this.index = new Map();
      index.forEach((v, name) => { if (name.slice(0, 2) === 'n:') this.index.set(name.slice(2), v); });
      this.ground = res.ground;
      this.nodes = Array.from(this.index.keys());
      this.elements = res.elements;
      this.scale = 1; this.gshunt = 0; this.sign = 1; this.refSign = 1; this.keep = false; this.inject = null;
      this.r3 = new Int8Array(3); this.pinBuf = new Float64Array(8);
      this.devs = res.elements.map((e, k) => new MAKE[e.type](this, e, pinNodes[k]));
      this.ids = this.devs.map((d) => d.id);
      this.byId = new Map(this.devs.map((d) => [d.id, d]));
      const has = (m) => this.devs.filter((d) => typeof d[m] === 'function');
      this.gDevs = has('stampG'); this.cDevs = has('stampC'); this.srcs = has('src'); this.react = has('hist');
      this.nl = has('load'); this.pwl = has('region'); this.timers = has('want');
      this.hasNL = this.nl.length > 0;
      this.hasSmooth = this.nl.length > this.pwl.length;
      const mat = () => new Float64Array(M * M), vec = () => new Float64Array(M);
      this.G = mat(); this.C = mat(); this.Alin = mat(); this.A = mat();
      this.x = vec(); this.xn = vec(); this.xs = vec(); this.b = vec(); this.bl = vec();
      this.cv = vec();
      this.perm = new Int32Array(M); this.cols = new Int32Array(M);
      this.sigs = new Int8Array(this.pwl.length);
      this.cache = []; this.cacheNext = 0;
      this.dirty = true; this.akey = NaN; this.ashunt = 0;
      this.rtol = 1e-4; this.vtol = 1e-6; this.itol = 1e-9;
      this.lteRel = 2e-3; this.lteAbsV = 2e-5; this.lteAbsI = 2e-8;
      this.view = { dc: false, t: 0 };
      this.devs.forEach((d) => d.setup());
      // state variables watched by the step-size control: pairs (a, b) meaning x[a] − x[b]
      const sa = [], sb = [], sk = [];
      this.devs.forEach((d) => { if (d.states) d.states((a, b, kind) => { sa.push(a); sb.push(b); sk.push(kind); }); });
      this.lteA = Int32Array.from(sa); this.lteB = Int32Array.from(sb); this.lteK = Int8Array.from(sk);
      const ns = sa.length;
      this.h0 = new Float64Array(ns); this.h1 = new Float64Array(ns); this.h2 = new Float64Array(ns);
      this.ok = true;
      this._zero();
      if (o.carry && o.carry instanceof Sim && o.carry.ok) this._carry(o.carry);
    }

    /** Stamp the constant matrices again if something changed. */
    _assemble() {
      if (!this.dirty) return;
      const M = this.M, G = this.G, C = this.C;
      G.fill(0); C.fill(0);
      for (const d of this.gDevs) d.stampG(G, M);
      for (const d of this.cDevs) d.stampC(C, M);
      for (let i = 1; i <= this.nv; i++) G[i * M + i] += GMIN;
      this.dirty = false; this.akey = NaN;
      for (const e of this.cache) e.k = NaN;
      // the sign the determinant has when nothing in the circuit is unstable (see _run)
      const A = this.A;
      for (let i = 0; i < M * M; i++) A[i] = G[i] + KREF * C[i];
      for (let i = 1; i <= this.nExt; i++) A[i * M + i] += KREF * this.cmin;
      this.refSign = luFactor(A, M, this.perm, this.cols) || 1;
      let hs = Infinity;
      for (const d of this.srcs) if (d.wave) hs = Math.min(hs, d.wave.maxStep());
      this.hsrc = hs;
      // the fastest time constant the linear parts can show: C/G at a node, L·G for an inductor, √(LC).
      // The first step after any sudden change is a fraction of it, however long a step the caller allows.
      let tau = Infinity, cLow = Infinity, lLow = Infinity;
      for (let i = 1; i <= this.nv; i++) {
        const c = C[i * M + i], g = G[i * M + i];
        if (c > 0) { if (c < cLow) cLow = c; if (g > 1e-9 && c / g < tau) tau = c / g; }
      }
      for (const d of this.react) {
        if (!(d.l > 0)) continue;
        if (d.l < lLow) lLow = d.l;
        for (let j = 0; j < 2; j++) { const i = d.n[j], g = i ? G[i * M + i] : 0; if (g > 1e-9 && d.l * g < tau) tau = d.l * g; }
      }
      if (cLow < Infinity && lLow < Infinity) tau = Math.min(tau, Math.sqrt(cLow * lLow));
      this.tauMin = tau;
    }
    /** Alin = G + k·C + ks·(stray capacitance) (+ a shunt on every node while gmin stepping). */
    _alin(k, ks) {
      if (this.dirty) this._assemble();
      if (k === this.akey && ks === this.askey && this.gshunt === this.ashunt) return;
      const M = this.M, G = this.G, C = this.C, A = this.Alin, n = M * M;
      if (k) for (let i = 0; i < n; i++) A[i] = G[i] + k * C[i]; else A.set(G);
      const extra = ks * this.cmin;
      if (extra) for (let i = 1; i <= this.nExt; i++) A[i * M + i] += extra;
      if (this.gshunt) for (let i = 1; i <= this.nv; i++) A[i * M + i] += this.gshunt;
      this.akey = k; this.askey = ks; this.ashunt = this.gshunt;
    }
    /** LU factors of Alin plus the piecewise-linear parts in their present regions (cached). */
    _factors(k, ks) {
      const pwl = this.pwl, sigs = this.sigs, n = pwl.length, M = this.M, gs = this.gshunt;
      for (let i = 0; i < n; i++) sigs[i] = pwl[i].sig();
      for (const e of this.cache) {
        if (e.k !== k || e.ks !== ks || e.gs !== gs) continue;
        let same = true;
        for (let i = 0; i < n; i++) if (e.sig[i] !== sigs[i]) { same = false; break; }
        if (same) return e;
      }
      let e;
      if (this.cache.length < CACHE_MAX) { e = { lu: new Float64Array(M * M), perm: new Int32Array(M), sig: new Int8Array(n), k: NaN, ks: 0, gs: 0, sign: 0 }; this.cache.push(e); }
      else { e = this.cache[this.cacheNext]; this.cacheNext = (this.cacheNext + 1) % CACHE_MAX; }
      this.stats.factor++;
      e.lu.set(this.Alin);
      for (const d of pwl) d.loadM(e.lu, M);
      e.sign = luFactor(e.lu, M, e.perm, this.cols);
      e.sig.set(sigs); e.k = e.sign ? k : NaN; e.ks = ks; e.gs = gs;
      return e.sign ? e : null;
    }

    /* ---------------------------------------------------------------- one solve
     * k = 0: DC (capacitors open, inductors shorted); k = 1/h: backward Euler; k = 2/h with trap: trapezoidal.
     * The stray node capacitances always use backward Euler (they must damp, not ring).
     * Returns the number of iterations (0 = failed); the answer is in this.xn, the determinant's sign in this.sign. */
    _solve(k, trap, t, x0, dc, maxIter) {
      const ks = trap ? 0.5 * k : k;
      this._alin(k, ks);
      const bl = this.bl, M = this.M;
      bl.fill(0);
      for (const d of this.srcs) d.src(bl, t, this.scale, dc);
      if (this.inject) { bl[this.inject[0]] += this.inject[2]; bl[this.inject[1]] -= this.inject[2]; }
      if (k) {
        for (const d of this.react) d.hist(bl, k, trap);
        const cv = this.cv, kc = ks * this.cmin;
        for (let i = 1; i <= this.nExt; i++) bl[i] += kc * cv[i];
      }
      const xn = this.xn, b = this.b;
      if (!this.hasSmooth) {
        // linear, or linear between changes of region: factorize once per region and step size
        const pwl = this.pwl;
        if (!this.keep) for (const d of pwl) d.region(x0);
        for (let it = 1; it <= maxIter; it++) {
          const F = this._factors(k, ks);
          if (!F) return 0;
          b.set(bl);
          for (const d of pwl) d.loadB(b);
          if (!luSolve(F.lu, M, F.perm, b, xn)) return 0;
          this.sign = F.sign;
          let changed = false;
          for (const d of pwl) if (d.region(xn)) changed = true;
          if (!changed) return it;
        }
        return 0;
      }
      // Newton–Raphson
      const xs = this.xs, A = this.A, nl = this.nl, nv = this.nv, rtol = this.rtol, vtol = this.vtol, itol = this.itol;
      xs.set(x0);
      for (let it = 1; it <= maxIter; it++) {
        A.set(this.Alin); b.set(bl);
        let again = false;
        for (const d of nl) if (d.load(A, b, xs, M, it === 1)) again = true;
        this.stats.factor++;
        const sign = luFactor(A, M, this.perm, this.cols);
        if (!sign || !luSolve(A, M, this.perm, b, xn)) return 0;
        if (!again) {
          for (let i = 1; i < M; i++) {
            const a = xn[i], c = xs[i], d = a > c ? a - c : c - a, m = (a < 0 ? -a : a) > (c < 0 ? -c : c) ? (a < 0 ? -a : a) : (c < 0 ? -c : c);
            if (d > rtol * m + (i <= nv ? vtol : itol)) { again = true; break; }
          }
          if (!again) { this.sign = sign; return it; }
        }
        if (it > 40) for (let i = 1; i < M; i++) xs[i] = 0.5 * (xs[i] + xn[i]);    // a stubborn circuit: damp the step
        else xs.set(xn);
      }
      return 0;
    }

    /* ---------------------------------------------------------------- DC operating point */
    /** One DC solve from x0, with the 555 latches brought into agreement. Returns a copy of the answer or null. */
    _dcOnce(x0, maxIter) {
      let x = x0;
      this.wobble = false;
      for (let pass = 0; pass < 10; pass++) {
        if (!this._solve(0, false, 0, x, true, maxIter)) return null;
        x = Float64Array.from(this.xn);
        let changed = false;
        for (const d of this.timers) { const w = d.want(x); if (w !== d.q) { d.q = w; changed = true; } }
        if (!changed) return x;
      }
      this.wobble = true;                 // an oscillator: no latch state agrees with itself at DC
      return x;
    }
    /** Is x (just solved) an equilibrium the circuit would leave by itself (a real pole in the right half-plane)? */
    _unstable() { return this.hasNL && this.sign !== this.refSign; }

    /** The operating point. Returns {ok, x, how, iters, warnings} or {ok: false, code, error}. */
    _op(guess) {
      this._assemble();
      const M = this.M, zero = new Float64Array(M);
      const liveQ = this.timers.map((d) => d.q);
      const saveTol = [this.rtol, this.vtol, this.itol];
      this.rtol = 1e-6; this.vtol = 1e-9; this.itol = 1e-12;
      this.scale = 1; this.gshunt = 0;
      const start = () => this.timers.forEach((d) => { d.q = 0; });
      let x = null, how = '', saddle = null;
      start();
      if (guess) x = this._dcOnce(guess, 60);
      if (!x) { start(); x = this._dcOnce(zero, 150); }
      if (x) how = 'newton';
      if (x && this._unstable()) { saddle = x; x = null; }
      const stepSources = () => {
        // bring the sources (and the op-amp rails) up from nothing: the circuit "powers up" along one branch
        start();
        this.scale = 0;
        let xa = this._dcOnce(zero, 100), a = 0, da = 0.05;
        this.keep = true;                 // op-amps stay on the side they are on while the rails grow
        while (xa && a < 1) {
          const an = Math.min(1, a + da);
          this.scale = an;
          const xb = this._dcOnce(xa, 40);
          if (xb) { a = an; xa = xb; da = Math.min(da * 2, 0.25); } else { da /= 4; if (da < 1e-7) xa = null; }
        }
        this.scale = 1; this.keep = false;
        return xa;
      };
      const stepGmin = () => {
        start();
        let xa = zero;
        for (let g = 1e-2; xa && g > 2e-13; g /= 10) { this.gshunt = g; xa = this._dcOnce(xa, 80); }
        this.gshunt = 0;
        return xa ? this._dcOnce(xa, 80) : null;
      };
      if (!x && saddle) { x = stepSources(); if (x && this._unstable()) x = null; if (x) how = 'source stepping'; }
      if (!x && !saddle) { x = stepGmin(); if (x) how = 'gmin stepping'; }
      if (!x && !saddle) { x = stepSources(); if (x) how = 'source stepping'; }
      let ranAway = 0;
      if (!x) { x = this._powerUp(); if (x) how = 'power-up'; else ranAway = this.ranAway; }
      this.scale = 1; this.gshunt = 0;
      const warnings = [];
      let res;
      if (!x && saddle) {
        // no stable point found: report the balanced one (an oscillator's, or a flip-flop balanced on its edge)
        this._dcOnce(saddle, 20);
        x = saddle; how = 'newton';
      }
      if (x) {
        let worst = 0;
        for (let i = 1; i < M; i++) if (Math.abs(x[i]) > Math.abs(x[worst])) worst = i;
        if (Math.abs(x[worst]) >= VLIMIT) {
          res = worst <= this.nv
            ? { ok: false, code: 'no-dc-path', error: 'There is no steady state: the current flowing into ' + this._nameOf(worst) + ' has no DC path to leave by (it meets only capacitors or open ends), so the voltage there would rise without limit.' }
            : { ok: false, code: 'no-dc-path', error: 'There is no steady state: the current through ' + this._nameOf(worst) + ' would rise without limit.' };
          x = null;
        }
      }
      if (res) { /* reported above */ } else if (x) {
        if (this._unstable()) warnings.push({ code: 'unstable', message: 'This operating point is a balance the circuit would not stay in by itself (as in a flip-flop or an oscillator).' });
        if (this.wobble) warnings.push({ code: 'no-dc-state', message: list(this.timers.map((d) => d.id)) + ': the 555 has no steady state here (the circuit oscillates), so the operating point shows one moment of it.' });
        this.timers.forEach((d) => { d.qdc = d.q; });
        res = { ok: true, x, how, warnings };
      } else if (ranAway) {
        res = { ok: false, code: 'no-dc-path', error: 'There is no steady state: the current flowing into ' + this._nameOf(ranAway) + ' has no DC path to leave by, so the voltage there would rise without limit.' };
      } else {
        res = { ok: false, code: 'no-convergence', error: 'No operating point could be found: the equations did not settle. Check that every transistor, diode and op-amp is wired as intended.' };
      }
      this.timers.forEach((d, k) => { d.q = liveQ[k]; });
      this.rtol = saveTol[0]; this.vtol = saveTol[1]; this.itol = saveTol[2];
      return res;
    }
    /** Last resort: switch the power on with every capacitor empty and let the circuit settle (backward Euler). */
    _powerUp() {
      const snap = this._snap(), M = this.M;
      let x = new Float64Array(M), h = 1e-9, done = null;
      this.ranAway = 0;
      this.x.fill(0);
      for (const d of this.devs) if (d.zero) d.zero(this.x);
      this.cv.fill(0);
      x.set(this.x);
      for (let step = 0; step < 3000 && !done; step++) {
        const k = 1 / h, n = this._solve(k, false, 0, x, true, 40);
        if (!n) { h /= 8; if (h < HFLOOR) break; continue; }
        if (this._unstable() && h > HSIGN) { h /= 4; continue; }     // let a latch fall to one side at its own pace
        for (const d of this.timers) d.q = d.want(this.xn);
        for (const d of this.react) d.accept(this.xn, k, false);
        let delta = 0, big = 0;
        for (let i = 1; i <= this.nv; i++) { delta = Math.max(delta, Math.abs(this.xn[i] - x[i])); big = Math.max(big, Math.abs(this.xn[i])); this.cv[i] = this.xn[i]; }
        x.set(this.xn);
        if (big > 1e6) {                  // a node is being charged without limit: there is no steady state to find
          for (let i = 1; i <= this.nv; i++) if (Math.abs(x[i]) > Math.abs(x[this.ranAway])) this.ranAway = i;
          break;
        }
        if (h > 1e4 && delta < 1e-9 * (1 + big)) done = x;
        h *= n <= 4 ? 4 : n <= 10 ? 2 : 1;
      }
      this._restore(snap);
      return done ? this._dcOnce(done, 60) : null;
    }
    _snap() {
      return { t: this.t, x: Float64Array.from(this.x), cv: Float64Array.from(this.cv), devs: this.devs.map((d) => (d.snap ? d.snap() : null)) };
    }
    _restore(s) {
      this.t = s.t; this.x.set(s.x); this.cv.set(s.cv);
      this.devs.forEach((d, k) => { if (s.devs[k]) d.carry(s.devs[k], this.x); });
    }

    /* ---------------------------------------------------------------- transient */
    /** Everything uncharged, t = 0, the power about to be switched on. */
    _zero() {
      this.t = 0; this.x.fill(0); this.cv.fill(0);
      for (const d of this.devs) if (d.zero) d.zero(this.x);
      this.hcur = 0; this.tb = -1; this.failure = null; this.wall = -1; this.wallH = 0;
      this._disc();
    }
    /** Something jumped: take two backward-Euler steps (no ringing), start small, forget the error history. */
    _disc() { this.be = 2; this.nh = 0; this.fresh = true; this.hold = 0; }
    _carry(old) {
      this.t = old.t;
      old.index.forEach((k, name) => { const i = this.index.get(name); if (i) { this.x[i] = old.x[k]; this.cv[i] = old.cv[k]; } });
      for (const d of this.devs) {
        const o = old.byId.get(d.id);
        if (o && o.type === d.type && d.carry) d.carry(o, this.x);
      }
      this._disc();
    }
    _nextBreak(t) {
      let tb = Infinity;
      for (const d of this.srcs) if (d.wave) { const b = d.wave.nextBreak(t); if (b < tb) tb = b; }
      return tb;
    }
    /** Estimated local error of the candidate step (size h) over the tolerance, for the worst state variable. */
    _lte(h) {
      const A = this.lteA, B = this.lteB, K = this.lteK, n = A.length, xn = this.xn;
      const h0 = this.h0, h1 = this.h1, h2 = this.h2, ha = this.hh0, hb = this.hh1;
      const c = h * h * h / 2, rel = this.lteRel;
      let worst = 0;
      for (let i = 0; i < n; i++) {
        const p3 = xn[A[i]] - xn[B[i]], p2 = h0[i], p1 = h1[i], p0 = h2[i];
        const d23 = (p3 - p2) / h, d12 = (p2 - p1) / ha, d01 = (p1 - p0) / hb;
        const dd = ((d23 - d12) / (h + ha) - (d12 - d01) / (ha + hb)) / (h + ha + hb);
        const tol = rel * Math.max(Math.abs(p3), Math.abs(p2)) + (K[i] ? this.lteAbsI : this.lteAbsV);
        const r = Math.abs(dd) * c / tol;
        if (r > worst) worst = r;
      }
      return worst;
    }
    /** Move the live state on to time tEnd in steps no longer than hCap. Returns the number of steps taken;
     *  this.failure is set if it had to give up, this.lag if it ran out of its budget of steps or of real time. */
    _run(tEnd, maxSteps, onStep, hCap, maxMs) {
      this._assemble();
      this.lag = false; this.failure = null;
      const t0 = this.t, span = tEnd - t0, M = this.M, x = this.x, xn = this.xn;
      if (!(span > 0)) return 0;
      const hmax = Math.min(hCap, this.maxStep, this.hsrc, span);
      const hLteFloor = Math.max(1e-13, hmax * 1e-9), nState = this.lteA.length;
      const deadline = maxMs > 0 ? Date.now() + maxMs : 0;
      let tau = 0, steps = 0, tries = 0, forceH = 0, evtTries = 0;
      if (!(this.hcur > 0) || this.hcur > hmax) this.hcur = hmax;
      while (span - tau > 1e-12 * span) {
        if (steps >= maxSteps || tries > 4 * maxSteps + 200 || (deadline && (tries & 15) === 15 && Date.now() > deadline)) { this.lag = true; break; }
        tries++; this.stats.rejected++;
        const t = t0 + tau;
        if (this.fresh) { this.fresh = false; this.hcur = Math.max(Math.min(this.hcur, hmax / 64, this.tauMin / TAUDIV), 1e-9 * hmax); }
        if (!(this.tb > t)) this.tb = this._nextBreak(t);
        let rem = span - tau, toBreak = false;
        if (this.tb - t <= rem * (1 + 1e-12)) { rem = this.tb - t; toBreak = true; }
        let h = forceH || this.hcur, land = false;
        if (rem <= h * (1 + 1e-9)) { if (Math.abs(rem - h) > 1e-9 * h) h = rem; land = true; }
        else if (rem < 2 * h && !forceH) h = rem / 2;
        const trap = this.be <= 0, k = (trap ? 2 : 1) / h;
        const tNew = t + h;
        const n = this._solve(k, trap, land && toBreak ? tNew - 1e-6 * h : tNew, x, false, trap ? 9 : 60);
        let bad = !n;
        if (!bad) {
          for (let i = 1; i < M; i++) if (!(xn[i] < VLIMIT && xn[i] > -VLIMIT)) { bad = true; break; }
          if (bad && h <= 1e-9 * hmax) {
            let worst = 1;
            for (let i = 1; i < M; i++) if (Math.abs(xn[i]) > Math.abs(xn[worst]) || xn[i] !== xn[i]) worst = i;
            this.failure = { code: 'runaway', error: 'The ' + (worst <= this.nv ? 'voltage' : 'current') + ' at ' + this._nameOf(worst) + ' has run away beyond a billion ' + (worst <= this.nv ? 'volts' : 'amps') + ' (t = ' + eng(t, 's') + '). The simulation has stopped at the last sensible state.' + (worst <= this.nv ? ' Current is being pushed into a place it has no way out of, such as a capacitor or an unconnected pin.' : '') };
            break;
          }
        }
        if (bad) {
          forceH = 0;
          this.hcur = h / 8; this.be = Math.max(this.be, 1); this.hold = 3;
          this.wall = tNew; this.wallH = h / 8;      // the trouble lies before here: no longer steps than this until it is passed
          if (this.hcur < HFLOOR) {
            if (!this.failure) {
              let w = 1;
              for (let i = 2; i <= this.nExt; i++) if (Math.abs(x[i]) > Math.abs(x[w])) w = i;
              if (n || (this.nExt && Math.abs(x[w]) > 1e5)) {
                this.failure = { code: 'runaway', error: 'The voltage at ' + this._nameOf(w) + ' has run away (' + eng(x[w], 'V') + ' at t = ' + eng(t, 's') + '), so the simulation has stopped. Current is being pushed into a part of the circuit that it has no way out of.' };
              } else {
                this.failure = { code: 'no-convergence', error: 'The simulation is stuck at t = ' + eng(t, 's') + ': the equations will not settle even with a tiny time step. Check for a part connected the wrong way around or a missing resistor.' };
              }
            }
            this.hcur = 0;
            break;
          }
          continue;
        }
        // a real pole in the right half-plane faster than this step can follow (a latch or Schmitt trigger
        // in the act of switching): take smaller steps so that the circuit, not the arithmetic, decides
        if (this.hasNL && this.sign !== this.refSign && h > HSIGN) { forceH = 0; this.hcur = h / 4; this.hold = 3; continue; }
        // truncation error of a trapezoidal step
        let ratio = 0;
        if (trap && nState && this.nh >= 3) {
          ratio = this._lte(h);
          if (ratio > 1 && h > hLteFloor) { forceH = 0; this.hcur = h / 2; this.hold = 2; continue; }
        }
        // 555 comparators crossing inside the step: come back and land on the crossing
        let flips = false;
        if (this.timers.length) {
          let theta = 1;
          for (const d of this.timers) {
            if (d.want(xn) === d.q) continue;
            flips = true;
            const m1 = d.m;
            d.want(x);
            const m0 = d.m;
            if (m0 < 0 && m1 > 1e-5) theta = Math.min(theta, -m0 / (m1 - m0));
          }
          if (theta < 0.98 && evtTries < 8 && h > 1e-12) { evtTries++; forceH = Math.max(h * theta * 1.002, h * 0.02); continue; }
        }
        // accept
        for (const d of this.react) d.accept(xn, k, trap);
        for (let i = this.nExt; i >= 1; i--) this.cv[i] = xn[i];
        if (nState) {
          const A = this.lteA, B = this.lteB, tmp = this.h2;
          this.h2 = this.h1; this.h1 = this.h0; this.h0 = tmp;
          for (let i = 0; i < nState; i++) tmp[i] = xn[A[i]] - xn[B[i]];
          this.hh1 = this.hh0; this.hh0 = h;
          if (this.nh < 3) this.nh++;
        }
        x.set(xn);
        tau = land ? (toBreak ? this.tb - t0 : span) : tau + h;
        this.t = t0 + tau;
        steps++; this.stats.steps++; this.stats.rejected--;
        if (this.be > 0) this.be--;
        if (flips) { for (const d of this.timers) d.q = d.want(x); this._disc(); }
        if (land && toBreak) { this._disc(); this.tb = -1; }
        else if (!forceH && !flips) {
          if (this.hold > 0) this.hold--;
          else {
            const cap = this.t < this.wall ? Math.min(hmax, this.wallH) : hmax;      // (a switching instant found by a failed step lies ahead)
            if ((!nState || (trap && this.nh >= 3 && ratio < 0.0625)) && this.hcur < cap) this.hcur = Math.min((ratio < 0.001 ? 4 : 2) * this.hcur, cap);
          }
        }
        forceH = 0; evtTries = 0;
        if (onStep) onStep(this);
      }
      if (span - tau <= 1e-12 * span) this.t = tEnd;
      this.view.t = this.t;
      return steps;
    }
    _nameOf(i) {
      if (i <= this.nExt) { for (const [name, k] of this.index) if (k === i) return 'node ' + name; return 'an unconnected pin'; }
      for (const d of this.devs) if (d.n.indexOf(i) >= T(d).pins.length) return d.id;
      return 'unknown ' + i;
    }
  }
  const T = (d) => TYPES[d.type];

  /* ================================================================ the public face of a simulator */
  const dead = (sim) => ({ ok: false, code: sim.code || 'bad-netlist', error: sim.error || 'The circuit has errors.', errors: sim.errors });
  const crash = (e) => ({ ok: false, code: 'internal', error: 'The simulator tripped over itself (' + (e && e.message ? e.message : e) + '). Please report this circuit.' });
  /** Wrap a method so that it never throws and refuses politely on a broken netlist. */
  const safe = (fn) => function () {
    if (!this.ok) return dead(this);
    try { return fn.apply(this, arguments); } catch (e) { return crash(e); }
  };
  const P = Sim.prototype;

  /** Read-out functions over a solution vector x: {v, vd, i, pins, p, info}. */
  P._reader = function (x, view) {
    const sim = this, buf = new Float64Array(8);
    const v = (name) => { const i = sim.index.get(String(name)); return i === undefined ? 0 : fin(x[i]); };
    const dev = (id) => sim.byId.get(String(id));
    return {
      v,
      vd: (a, b) => v(a) - v(b),
      i: (id) => { const d = dev(id); return d ? fin(d.main(x, view)) : 0; },
      pins: (id) => {
        const d = dev(id), out = {};
        if (!d) return out;
        d.pinCur(x, view, buf);
        T(d).pins.forEach((name, k) => { out[name] = fin(buf[k]); });
        return out;
      },
      p: (id) => {
        const d = dev(id);
        if (!d) return 0;
        d.pinCur(x, view, buf);
        let s = 0;
        for (let k = T(d).pins.length - 1; k >= 0; k--) s += x[d.n[k]] * buf[k];
        return fin(s);
      },
      info: (id) => {
        const d = dev(id);
        if (!d) return null;
        const o = d.info(x, view);
        for (const key in o) if (typeof o[key] === 'number') o[key] = fin(o[key]);
        o.type = d.type;
        return o;
      },
    };
  };
  ['v', 'vd', 'i', 'pins', 'p', 'info'].forEach((name) => {
    P[name] = function (a, b) {
      if (!this.ok) return name === 'pins' ? {} : name === 'info' ? null : 0;
      if (!this.live) this.live = this._reader(this.x, this.view);
      try { return this.live[name](a, b); } catch (e) { return name === 'pins' ? {} : name === 'info' ? null : 0; }
    };
  });

  /** Turn probe descriptions into functions that read one number each. Returns {fns} or {error}. */
  P._probes = function (probes, x, view) {
    const sim = this, fns = [], buf = new Float64Array(8);
    const rd = this._reader(x, view);
    const bad = (m) => ({ code: 'bad-probe', error: m });
    if (!Array.isArray(probes) || !probes.length) return bad('Give at least one probe, such as { v: "out" } or { i: "R1" }.');
    for (const pr of probes) {
      if (!pr || typeof pr !== 'object') return bad('A probe must be an object such as { v: "out" }.');
      if (pr.v != null) {
        const ns = Array.isArray(pr.v) ? pr.v : [pr.v];
        if (ns.length < 1 || ns.length > 2) return bad('A voltage probe names one node, or two for a difference.');
        const idx = [];
        for (const n of ns) {
          if (!sim.index.has(String(n))) return bad('There is no node called "' + n + '".');
          idx.push(sim.index.get(String(n)));
        }
        const a = idx[0], b = idx.length > 1 ? idx[1] : 0;
        fns.push(() => fin(x[a] - x[b]));
      } else if (pr.i != null || pr.p != null) {
        const id = String(pr.i != null ? pr.i : pr.p), d = sim.byId.get(id);
        if (!d) return bad('There is no part called "' + id + '".');
        if (pr.p != null) fns.push(() => rd.p(id));
        else if (pr.pin != null) {
          const k = T(d).pins.indexOf(String(pr.pin));
          if (k < 0) return bad(id + ' has no pin called "' + pr.pin + '" (its pins are ' + T(d).pins.join(', ') + ').');
          fns.push(() => { d.pinCur(x, view, buf); return fin(buf[k]); });
        } else fns.push(() => fin(d.main(x, view)));
      } else return bad('A probe needs v (a node), i (a part) or p (a part).');
    }
    return { fns };
  };

  P._bigCurrents = function (x, view) {
    const ids = [];
    let most = 0;
    for (const d of this.devs) {
      if (T(d).pins.length !== 2 && d.type !== 'XFMR') continue;
      const i = Math.abs(d.main(x, view));
      if (i > 1000) { ids.push(d.id); most = Math.max(most, i); }
    }
    if (!ids.length) return [];
    return [{ code: 'huge-current', ids, message: 'About ' + eng(most, 'A') + ' flows through ' + list(ids) + ': far more than real parts would survive. Something is short-circuited, or a resistor is missing.' }];
  };

  /** DC operating point. */
  P.dc = safe(function () {
    const r = this._op(null);
    if (!r.ok) return { ok: false, code: r.code, error: r.error, warnings: this.warnings.slice() };
    const view = { dc: true, t: 0 }, x = r.x, voltages = {}, currents = {};
    this.index.forEach((k, name) => { voltages[name] = fin(x[k]); });
    for (const d of this.devs) currents[d.id] = fin(d.main(x, view));
    return Object.assign({ ok: true, voltages, currents, method: r.how, warnings: this.warnings.concat(r.warnings, this._bigCurrents(x, view)) }, this._reader(x, view));
  });

  /** Start again at t = 0: from: 'zero' (nothing charged, power just switched on) or 'dc' (the operating point). */
  P.reset = safe(function (o) {
    const from = o && o.from != null ? o.from : 'zero';
    if (from !== 'zero' && from !== 'dc') return { ok: false, code: 'bad-value', error: 'reset: from must be "zero" or "dc".' };
    this._zero();
    this.view.t = 0;
    let warnings = this.warnings.slice();
    if (from === 'dc') {
      const r = this._op(null);
      if (!r.ok) return { ok: false, code: r.code, error: r.error, warnings };
      this.x.set(r.x);
      for (const d of this.devs) if (d.fromDC) d.fromDC(this.x);
      for (const d of this.timers) d.q = d.qdc;
      this.cv.set(this.x);
      warnings = warnings.concat(r.warnings);
    }
    return { ok: true, t: 0, warnings };
  });

  /** Move simulated time on by dt seconds. o: {maxSteps (5000), maxMs (no limit), onStep(sim)}. */
  P.advance = safe(function (dt, o) {
    if (!isNum(dt) || dt <= 0) return { ok: false, code: 'bad-value', error: 'advance(dt): dt must be a positive number of seconds.', t: this.t, steps: 0 };
    const target = this.t + dt;
    const maxSteps = o && isNum(o.maxSteps) && o.maxSteps >= 1 ? o.maxSteps : 5000;
    const steps = this._run(target, maxSteps, o && typeof o.onStep === 'function' ? o.onStep : null, dt, o && isNum(o.maxMs) ? o.maxMs : 0);
    if (this.failure) { const f = this.failure; return { ok: false, code: f.code, error: f.error, t: this.t, steps }; }
    const out = { ok: true, t: this.t, steps };
    if (this.lag) out.lag = true;
    return out;
  });

  /** What is worth telling the learner about the live state: the wiring warnings, any absurd current
   *  flowing right now, and the error that stopped the last advance() (if one did). */
  P.status = safe(function () {
    const out = { ok: !this.failure, t: this.t, warnings: this.warnings.concat(this._bigCurrents(this.x, this.view)) };
    if (this.failure) { out.code = this.failure.code; out.error = this.failure.error; }
    return out;
  });

  /** Change parameters of one part while running; the stored charge and current are kept. */
  P.set = safe(function (id, patch) {
    const d = this.byId.get(String(id));
    if (!d) return { ok: false, code: 'unknown-id', error: 'There is no part called "' + id + '".' };
    if (!patch || typeof patch !== 'object') return { ok: false, code: 'bad-value', error: 'set(id, patch): patch must be an object of new values.' };
    if (patch.nodes !== undefined || (patch.type !== undefined && patch.type !== d.type)) {
      return { ok: false, code: 'topology', error: 'set() cannot rewire a part or change its type: make a new simulator with create(netlist, { carry: oldSim }).' };
    }
    const errs = [];
    const p = readParams(d.id, d.type, patch, (code, pid, message, field) => errs.push({ code, id: pid, message, field }), d.p);
    if (!p) return { ok: false, code: errs[0].code, error: errs[0].message, field: errs[0].field };
    d.p = p;
    const el = this.elements.find((e) => e.id === d.id);
    if (el) el.p = p;
    d.setup();
    this.dirty = true; this.tb = -1; this.hcur = 0;
    this._disc();
    return { ok: true };
  });

  /** Recorded transient: {tstop, points | step, probes, from: 'zero' | 'dc' | 'now', tstart, maxSteps}. */
  P.transient = safe(function (o) {
    o = o || {};
    const bad = (m) => ({ ok: false, code: 'bad-value', error: 'transient: ' + m });
    if (!isNum(o.tstop) || o.tstop <= 0) return bad('tstop must be a positive number of seconds.');
    const tstart = o.tstart == null ? 0 : o.tstart;
    if (!isNum(tstart) || tstart < 0 || tstart >= o.tstop) return bad('tstart must be zero or more and less than tstop.');
    let points = o.points == null ? (o.step == null ? 400 : Math.ceil((o.tstop - tstart) / o.step - 1e-9)) : o.points;
    if (!isNum(points) || points < 1 || points > 1e6 || (o.step != null && !(o.step > 0))) return bad('points must be between 1 and a million (or step a positive number of seconds).');
    points = Math.round(points);
    const from = o.from == null ? 'zero' : o.from;
    if (from !== 'zero' && from !== 'dc' && from !== 'now') return bad('from must be "zero", "dc" or "now".');
    const pr = this._probes(o.probes || this.nodes.filter((n) => n !== this.ground).map((n) => ({ v: n })), this.x, this.view);
    if (pr.error) return { ok: false, code: pr.code, error: pr.error };
    let warnings = this.warnings.slice();
    if (from !== 'now') {
      const r = this.reset({ from });
      if (!r.ok) return r;
      warnings = r.warnings;
    }
    const t0 = this.t, dt = (o.tstop - tstart) / points;
    let budget = isNum(o.maxSteps) && o.maxSteps > 0 ? o.maxSteps : 2e6, steps = 0;
    const t = [], series = pr.fns.map(() => []);
    const fail = () => {
      const f = this.failure || { code: 'too-slow', error: 'transient: the run needs more than ' + (isNum(o.maxSteps) ? o.maxSteps : 2e6) + ' internal steps; shorten tstop or look for something switching absurdly fast.' };
      return { ok: false, code: f.code, error: f.error, t, series, steps, warnings };
    };
    if (tstart > 0) {
      steps += this._run(t0 + tstart, budget, null, dt);
      if (this.failure || this.lag) return fail();
    }
    const record = () => { t.push(this.t - t0); pr.fns.forEach((f, k) => series[k].push(f())); };
    record();
    for (let k = 1; k <= points; k++) {
      steps += this._run(t0 + tstart + k * dt, budget - steps, null, dt);
      if (this.failure || this.lag) return fail();
      record();
    }
    return { ok: true, t, series, steps, warnings };
  });

  /** Small-signal AC sweep about the operating point: {source, fstart, fstop, pointsPerDecade, probes}. */
  P.ac = safe(function (o) {
    o = o || {};
    const bad = (m, code) => ({ ok: false, code: code || 'bad-value', error: 'ac: ' + m });
    const src = this.byId.get(String(o.source));
    if (!src || (src.type !== 'V' && src.type !== 'I')) return bad('source must name a voltage or current source.', 'bad-source');
    if (!isNum(o.fstart) || !isNum(o.fstop) || o.fstart <= 0 || o.fstop < o.fstart) return bad('fstart and fstop must be positive frequencies in hertz, fstop the larger.');
    const ppd = o.pointsPerDecade == null ? 20 : o.pointsPerDecade;
    if (!isNum(ppd) || ppd < 1 || ppd > 1000) return bad('pointsPerDecade must be between 1 and 1000.');
    const decades = Math.log10(o.fstop / o.fstart), n = Math.max(1, Math.ceil(decades * ppd - 1e-9));
    if (n > 50000) return bad('too many points.');
    const r = this._op(null);
    if (!r.ok) return { ok: false, code: r.code, error: r.error };
    const M = this.M, x = r.x, amp = src.p.ac;
    // conductances at the operating point (the DC Jacobian) and the capacitances (without the stray ones)
    const liveQ = this.timers.map((d) => d.q);
    this.timers.forEach((d) => { d.q = d.qdc; });
    this._alin(0, 0);
    const G = Float64Array.from(this.Alin), C = new Float64Array(M * M), scrap = new Float64Array(M);
    for (const d of this.nl) d.load(G, scrap, x, M, true);
    this.timers.forEach((d, k) => { d.q = liveQ[k]; });
    for (const d of this.cDevs) d.stampC(C, M);
    // probes: each gives a complex number from the solution (re, im)
    const xr = new Float64Array(M), xi = new Float64Array(M), probes = [];
    let w = 0;
    const list0 = Array.isArray(o.probes) && o.probes.length ? o.probes : null;
    if (!list0) return bad('give at least one probe, such as { v: "out" }.', 'bad-probe');
    for (const pr of list0) {
      if (pr && pr.v != null) {
        const ns = Array.isArray(pr.v) ? pr.v : [pr.v];
        for (const nn of ns) if (!this.index.has(String(nn))) return bad('there is no node called "' + nn + '".', 'bad-probe');
        const a = this.index.get(String(ns[0])), b = ns.length > 1 ? this.index.get(String(ns[1])) : 0;
        probes.push(() => [xr[a] - xr[b], xi[a] - xi[b]]);
      } else if (pr && pr.i != null) {
        const d = this.byId.get(String(pr.i));
        if (!d) return bad('there is no part called "' + pr.i + '".', 'bad-probe');
        const a = d.n[0], b = d.n[1];
        if (d.type === 'V' || d.type === 'AM' || d.type === 'L' || d.type === 'SW') probes.push(() => [xr[d.n[2]], xi[d.n[2]]]);
        else if (d.type === 'R' || d.type === 'VM') probes.push(() => [d.g * (xr[a] - xr[b]), d.g * (xi[a] - xi[b])]);
        else if (d.type === 'C') probes.push(() => [-w * d.c * (xi[a] - xi[b]), w * d.c * (xr[a] - xr[b])]);
        else if (d.type === 'D') { d.j.calc(x[a] - x[b]); const g = d.j.g; probes.push(() => [g * (xr[a] - xr[b]), g * (xi[a] - xi[b])]); }
        else if (d.type === 'I') probes.push(() => [d === src ? amp : 0, 0]);
        else return bad('a current probe in an AC sweep must be on a two-terminal part (R, C, L, D, V, AM, VM, SW).', 'bad-probe');
      } else return bad('a probe needs v (a node or two) or i (a two-terminal part).', 'bad-probe');
    }
    const f = [], series = probes.map(() => ({ mag: [], db: [], phase: [] }));
    const ar = new Float64Array(M * M), ai = new Float64Array(M * M);
    for (let k = 0; k <= n; k++) {
      const fk = k === n ? o.fstop : o.fstart * Math.pow(10, k / ppd);
      w = TWO_PI * fk;
      ar.set(G);
      for (let i = 0; i < M * M; i++) ai[i] = w * C[i];
      xr.fill(0); xi.fill(0);
      if (src.type === 'V') xr[src.n[2]] = amp; else { xr[src.n[0]] -= amp; xr[src.n[1]] += amp; }
      if (!complexSolve(ar, ai, M, xr, xi)) return { ok: false, code: 'singular', error: 'ac: the circuit could not be solved at ' + eng(fk, 'Hz') + '.' };
      f.push(fk);
      probes.forEach((pf, q) => {
        const c = pf(), S = series[q], mag = fin(Math.sqrt(c[0] * c[0] + c[1] * c[1]));
        let ph = mag > 0 ? Math.atan2(c[1], c[0]) * 180 / Math.PI : 0;
        if (S.phase.length) {
          const prev = S.phase[S.phase.length - 1];
          while (ph - prev > 180) ph -= 360;
          while (ph - prev < -180) ph += 360;
        }
        S.mag.push(mag); S.db.push(mag > 1e-20 ? 20 * Math.log10(mag) : -400); S.phase.push(ph);
      });
    }
    return { ok: true, f, series, warnings: this.warnings.concat(r.warnings) };
  });

  /** DC sweep of a source (or any numeric parameter of a part): {source, from, to, steps, probes, param}. */
  P.dcSweep = safe(function (o) {
    o = o || {};
    const bad = (m, code) => ({ ok: false, code: code || 'bad-value', error: 'dcSweep: ' + m });
    const d = this.byId.get(String(o.source));
    if (!d) return bad('source must name a part (usually a voltage or current source).', 'bad-source');
    const param = o.param != null ? String(o.param) : d.wave ? (d.p.wave === 'dc' ? 'dc' : d.p.wave === 'pulse' ? 'v1' : 'offset') : 'value';
    const spec = T(d).params[param];
    if (!spec || !isNum(d.p[param] == null ? spec.def == null ? 0 : spec.def : d.p[param])) return bad(d.id + ' has no numeric parameter called "' + param + '".');
    if (!isNum(o.from) || !isNum(o.to)) return bad('from and to must be numbers.');
    const steps = o.steps == null ? 50 : Math.round(o.steps);
    if (!isNum(steps) || steps < 1 || steps > 100000) return bad('steps must be between 1 and 100000.');
    const view = { dc: true, t: 0 }, xw = new Float64Array(this.M);
    const pr = this._probes(o.probes, xw, view);
    if (pr.error) return { ok: false, code: pr.code, error: 'dcSweep: ' + pr.error };
    const oldP = d.p, xs = [], series = pr.fns.map(() => []);
    let prev = null, out = null;
    for (let k = 0; k <= steps && !out; k++) {
      const val = o.from + (o.to - o.from) * k / steps, errs = [];
      const p = readParams(d.id, d.type, { [param]: val }, (code, id, message) => errs.push(message), oldP);
      if (!p) { out = { ok: false, code: 'bad-value', error: 'dcSweep: ' + errs[0] }; break; }
      d.p = p; d.setup(); this.dirty = true;
      let r = this._op(prev);
      if (!r.ok && prev) r = this._op(null);
      if (!r.ok) { out = { ok: false, code: r.code, error: 'dcSweep: no operating point at ' + param + ' = ' + val + '. ' + r.error }; break; }
      prev = r.x;
      xw.set(r.x);
      xs.push(val);
      pr.fns.forEach((f, q) => series[q].push(f()));
    }
    d.p = oldP; d.setup(); this.dirty = true;
    return out || { ok: true, x: xs, series, source: d.id, param };
  });

  /** Thévenin equivalent seen between nodes a and b of a linear circuit at DC. */
  P.thevenin = safe(function (a, b) {
    const ia = this.index.get(String(a)), ib = this.index.get(String(b));
    if (ia === undefined || ib === undefined) return { ok: false, code: 'bad-node', error: 'thevenin: there is no node called "' + (ia === undefined ? a : b) + '".' };
    if (ia === ib) return { ok: false, code: 'bad-node', error: 'thevenin: the two nodes must be different.' };
    const nonlin = this.nl.filter((d) => !d.region || d.want).map((d) => d.id);
    if (nonlin.length) return { ok: false, code: 'nonlinear', error: 'thevenin: Thévenin\'s theorem needs a linear circuit, and ' + list(nonlin) + (nonlin.length > 1 ? ' are' : ' is') + ' not linear.' };
    const r = this._op(null);
    if (!r.ok) return { ok: false, code: r.code, error: r.error };
    const vth = r.x[ia] - r.x[ib], sig0 = this.pwl.map((d) => { d.region(r.x); return d.sig(); });
    // push a small test current into a and out of b: the voltage rises by rth times it
    const itest = 1e-3;
    this.inject = [ia, ib, itest];
    const n = this._solve(0, false, 0, r.x, true, 20);
    this.inject = null;
    if (!n) return { ok: false, code: 'no-convergence', error: 'thevenin: the circuit could not be solved with a test current.' };
    if (this.pwl.some((d, k) => d.sig() !== sig0[k])) return { ok: false, code: 'nonlinear', error: 'thevenin: an op-amp is at its limit here, so the circuit is not linear between these nodes.' };
    const rth = (this.xn[ia] - this.xn[ib] - vth) / itest;
    return { ok: true, vth: fin(vth), rth: fin(rth), isc: rth > 0 ? fin(vth / rth) : 0 };
  });

  /* ================================================================ exports */
  /** Check a netlist without building anything: {ok, errors: [{code, id?, field?, message}], warnings: [...]}. */
  S.validate = function (netlist, options) {
    try {
      const r = check(netlist, options);
      return { ok: r.ok, errors: r.errors, warnings: r.warnings };
    } catch (e) {
      return { ok: false, errors: [{ code: 'internal', message: crash(e).error }], warnings: [] };
    }
  };
  /** Build a simulator. Never throws: on a bad netlist sim.ok is false and every analysis returns {ok: false, error}. */
  S.create = function (netlist, options) {
    const sim = new Sim();
    try { sim._init(netlist, options && typeof options === 'object' ? options : {}); } catch (e) {
      sim.ok = false; sim.code = 'internal'; sim.error = crash(e).error;
      sim.errors = [{ code: 'internal', message: sim.error }];
    }
    return sim;
  };
  S.VT = VT;
  S.TYPES = TYPES;
  S.DIODES = DIODES;
  S.WAVES = WAVES;
  S.version = 1;
})();
