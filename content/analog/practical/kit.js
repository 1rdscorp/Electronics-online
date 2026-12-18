/* Practical electronics (Stage 8: safety, building circuits, bench instruments) — shared helpers, under EL.practicalKit.
 *   svg.*       theme-aware SVG pieces for lesson figures: EL.dev2Kit.svg (read-only) plus earth-ground, chassis and
 *               signal-ground symbols, a fuse and labeled boxes
 *   body        a rough model of the human body as a resistance (skin at each contact plus the inside of the
 *               body) and the effect bands of a power-line (60 Hz) or DC current — conservative, for teaching only
 *   supply      a bench supply with a voltage setting and a current limit driving a resistive load (CV / CC)
 *   counter     what a conventional (gated) and a reciprocal frequency counter display for one gate
 *   fgen        the amplitude a 50 Ω function generator delivers into a load
 * EL.acKit, EL.b2Kit and EL.dev2Kit are used read-only (they load before this pack).
 */
(function () {
  'use strict';
  const EL = window.EL;
  const A = EL.acKit;
  const B = EL.b2Kit;
  const K = (EL.practicalKit = {});

  /* ================================================================== small utilities */
  K.alpha = A.alpha;
  K.tag = A.tag;
  K.dashed = A.dashed;
  K.panel = B.panel;
  K.mix = B.mix;
  K.fit = B.fit;
  K.dashBox = B.dashBox;
  K.meterText = B.meterText;
  K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /** Engineering format whatever the learner's notation setting. */
  K.eng = (v, unit, digits) => EL.util.fmt(v, unit || '', { notation: 'engineering', digits: digits || 3 });

  /* ================================================================== SVG */
  const S = (K.svg = Object.assign({}, EL.dev2Kit.svg));
  const INK = 'var(--c-ink)';
  /** Earth ground (three shrinking bars) with its stem from (x, y−stem). */
  S.earth = (x, y, o = {}) => {
    const c = o.color || INK;
    return S.L(x, y - (o.stem || 10), x, y, { color: c }) + S.L(x - 12, y, x + 12, y, { color: c, w: 2.2 }) + S.L(x - 7.5, y + 5, x + 7.5, y + 5, { color: c, w: 2.2 }) + S.L(x - 3, y + 10, x + 3, y + 10, { color: c, w: 2.2 });
  };
  /** Protective (safety) ground: the earth-ground symbol inside a circle. */
  S.pe = (x, y, o = {}) => S.earth(x, y - 3, Object.assign({ stem: 0 }, o)) + S.circ(x, y + 1, 16, { color: o.color || INK, w: 1.8 }) + S.L(x, y - 15 - (o.stem || 10), x, y - 15, { color: o.color || INK });
  /** Chassis (frame) ground: a bar with three slanted strokes. */
  S.chassis = (x, y, o = {}) => {
    const c = o.color || INK;
    let out = S.L(x, y - (o.stem || 10), x, y, { color: c }) + S.L(x - 12, y, x + 12, y, { color: c, w: 2.2 });
    [-12, 0, 12].forEach((dx) => (out += S.L(x + dx, y, x + dx - 6, y + 9, { color: c, w: 2 })));
    return out;
  };
  /** Signal (common) ground: an open triangle. */
  S.signal = (x, y, o = {}) => {
    const c = o.color || INK;
    return S.L(x, y - (o.stem || 10), x, y, { color: c }) + S.poly([[x - 11, y], [x + 11, y], [x, y + 12]], { fill: 'none', color: c, w: 2 });
  };
  /** Fuse between two points: a small box with the wire running through it. */
  S.fuse = (x1, y1, x2, y2, o = {}) => {
    const L = Math.hypot(x2 - x1, y2 - y1);
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const b = Math.min(o.len || 34, L);
    const lead = (L - b) / 2;
    return '<g transform="translate(' + x1 + ' ' + y1 + ') rotate(' + ang + ')">' + S.L(0, 0, L, 0, o) + S.rect(lead, -7, b, 14, { color: o.color || 'var(--c-wire)', w: 2, fill: 'none' }) + '</g>';
  };
  /** Rounded labeled box; o: {fill, color, r, dash, size, sub} */
  S.box = (x, y, w, h, label, o = {}) =>
    S.rect(x, y, w, h, { r: o.r == null ? 8 : o.r, fill: o.fill || 'var(--c-panel)', color: o.color || 'var(--c-line)', w: o.w || 1.6, dash: o.dash }) +
    (label ? S.t(x + w / 2, y + h / 2 + (o.sub ? -2 : 4.5), label, { size: o.size || 13, color: o.textColor }) : '') +
    (o.sub ? S.t(x + w / 2, y + h / 2 + 14, o.sub, { size: (o.size || 13) - 2.5, weight: 500, color: 'var(--c-muted)' }) : '');

  /* ================================================================== the body as a resistance */
  /*
   * A deliberately simple, cautious model for teaching, loosely shaped on published body-impedance
   * measurements at power-line frequency (adults, 50th percentile). Real people vary by a factor of two or more.
   *   Z = R_contact1 + R_inside + R_contact2
   * R_inside: about 650 Ω hand to hand, about 0.75 of that hand to both feet.
   * Skin at one large, dry hand grip: about 1.3 kΩ at 25 V, falling as the voltage rises (the skin
   * breaks down): × g(V) = (1 + (25/60)^1.3)/(1 + (V/60)^1.3), and × (25/V)^1.5 more below 25 V.
   * Wet skin × 0.4, soaked/salty × 0.1.
   * A fingertip (≈ 1 cm² instead of ≈ 80 cm²) has about 33 times the skin resistance.
   * The feet: bare on a damp floor about 1 kΩ (× g(V)); shoes on a dry floor about 100 kΩ (varies hugely).
   */
  const body = (K.body = {});
  body.SKIN = { dry: 1, wet: 0.4, soaked: 0.1 };
  body.SKIN_NAMES = { dry: 'dry skin', wet: 'wet skin', soaked: 'soaked or sweaty skin' };
  body.CONTACT = { grip: 1, finger: 33 };
  body.PATHS = {
    hh: { name: 'hand to hand', inside: 650, feet: null },
    'hf-bare': { name: 'hand to both feet (bare feet, damp floor)', inside: 490, feet: 1000 },
    'hf-shoes': { name: 'hand to both feet (shoes, dry floor)', inside: 490, feet: 100000 },
  };
  body.g = (V) => {
    const v = Math.max(1, V);
    // below about 25 V dry skin hardly conducts at all: raise it further so a few volts are not felt
    return ((1 + Math.pow(25 / 60, 1.3)) / (1 + Math.pow(v / 60, 1.3))) * (v < 25 ? Math.pow(25 / v, 1.5) : 1);
  };
  /** {Rc1, Rin, Rc2, Z} for touch voltage V. o: {skin, contact, path} */
  body.impedance = function (V, o) {
    const p = body.PATHS[o.path] || body.PATHS.hh;
    const gv = body.g(V);
    const skin = 1300 * gv * (body.SKIN[o.skin] || 1) * (body.CONTACT[o.contact] || 1);
    const Rc1 = skin;
    const Rin = p.inside;
    const Rc2 = p.feet == null ? skin : p.feet === 1000 ? 1000 * gv : p.feet;
    return { Rc1, Rin, Rc2, Z: Rc1 + Rin + Rc2 };
  };
  /**
   * Approximate thresholds (A) for an adult. AC at power-line frequency: perception 0.5 mA; let-go 5 mA (cautious:
   * many adults can still let go at 10 mA, some cannot at 6 mA; it is also where a US GFCI trips);
   * ventricular fibrillation about 50 mA for a shock longer than a heartbeat, rising to about 500 mA
   * for 0.1 s (50 mA/t in between).
   * DC: perception about 2 mA, no clear let-go threshold, fibrillation needs roughly three times the AC current.
   */
  body.thresholds = function (ac, t) {
    const tt = K.clamp(t || 1, 0.1, 1);
    const vfAC = 0.05 / tt;
    return ac ? { perc: 0.0005, letGo: 0.005, vf: vfAC } : { perc: 0.002, letGo: 0.03, vf: 3 * vfAC };
  };
  /** Effect band for current I (A). Returns {k (0…4), name, text}. */
  body.effect = function (I, ac, t) {
    const th = body.thresholds(ac, t);
    if (I < th.perc) return { k: 0, name: 'Not felt', text: 'below the threshold of perception' };
    if (I < th.letGo) return { k: 1, name: 'Felt', text: ac ? 'a tingle to a painful shock; you can still let go' : 'felt; a jolt when the contact is made or broken' };
    if (I < th.vf) return { k: 2, name: ac ? 'Cannot let go' : 'Strong contraction', text: ac ? 'muscles clamp onto the conductor; breathing becomes hard' : 'strong muscle contraction and pain; burns build with time' };
    if (I < 1) return { k: 3, name: 'Fibrillation risk', text: 'the heart may go into ventricular fibrillation: deadly without help' };
    return { k: 4, name: 'Fibrillation and burns', text: 'cardiac arrest is likely, with deep burns where the current enters and leaves' };
  };

  /* ================================================================== bench supply */
  /**
   * A bench supply set to Vset with current limit Ilim, into a resistor RL (Infinity = open, 0 = short).
   * It stays in constant-voltage mode while Vset/RL ≤ Ilim; beyond the crossover RL < Vset/Ilim it
   * switches to constant current and the voltage falls to Ilim·RL.
   */
  K.supply = function (Vset, Ilim, RL, on) {
    if (on === false) return { V: 0, I: 0, mode: 'OFF', P: 0, Rc: Vset / Ilim };
    const Rc = Ilim > 0 ? Vset / Ilim : Infinity;
    if (!(RL < Infinity)) return { V: Vset, I: 0, mode: 'CV', P: 0, Rc };
    const Icv = RL > 0 ? Vset / RL : Infinity;
    if (Icv <= Ilim) return { V: Vset, I: Icv, mode: 'CV', P: Vset * Icv, Rc };
    return { V: Ilim * RL, I: Ilim, mode: 'CC', P: Ilim * Ilim * RL, Rc };
  };

  /* ================================================================== frequency counter */
  /**
   * One gate of a conventional counter: it counts the input edges that arrive while the gate is open.
   * phase (0…1) is where the first edge falls relative to the gate opening, so the count is
   * floor(f·T + phase) and the display N/T is either just under or just over f: the ±1 count.
   * The timebase error (ppm) stretches or shrinks the gate.
   */
  K.counter = function (f, T, phase, ppm) {
    const Tg = T * (1 + (ppm || 0) * 1e-6);
    const N = Math.floor(f * Tg + (phase || 0));
    return { N, shown: N / T, res: 1 / T };
  };
  /**
   * A reciprocal counter: it waits for the first input edge after the gate opens, then counts its own
   * clock (fclk) for a whole number n of input cycles (≈ f·T of them), so f = n·fclk/M with M the clock count
   * (±1). The relative resolution is about 1/(fclk·T) whatever the input frequency.
   */
  K.reciprocal = function (f, T, fclk, phase, ppm) {
    const n = Math.max(1, Math.round(f * T));
    const fc = fclk * (1 + (ppm || 0) * 1e-6);
    const M = Math.floor((n / f) * fc + (phase || 0));
    return { n, M, shown: (n * fclk) / M, rel: 1 / M };
  };

  /* ================================================================== function generator */
  /**
   * A generator with a 50 Ω output. Its display assumes a matched 50 Ω load (the usual default), so the
   * open-circuit EMF is twice the displayed amplitude; with the display set to "high Z" it shows the EMF.
   * Returns the amplitude at a load RL (Infinity = open).
   */
  K.fgen = function (Vdisp, RL, displayHighZ) {
    const emf = displayHighZ ? Vdisp : 2 * Vdisp;
    const Vl = RL < Infinity ? (emf * RL) / (RL + 50) : emf;
    return { emf, Vl, I: RL < Infinity ? emf / (RL + 50) : 0 };
  };
})();
