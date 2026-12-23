/* Electronics Online — a multimeter the learner can bring to any circuit diagram.
 *
 * The Meter button in a sim's header (shown once the sim draws a circuit part) puts a multimeter over
 * the diagram. Its red and black probes are dragged onto the circuit: they snap to the ends of parts and
 * onto wires. Double-click the meter (or press Enter on it) to enlarge it and turn its dial: OFF, DC volts,
 * AC volts, ohms, DC amps, AC amps.
 *
 * What it reads comes from the drawing itself (js/engines/draw.js keeps, for the latest drawing pass, every
 * part with its two terminals, every wire and every ground symbol):
 *   - the wires and part terminals are joined into nodes; a part cuts any wire drawn on through it;
 *   - a part may carry its electrical values: v (volts across it, first terminal minus second), i (amps
 *     through it, first terminal to second), vac / iac (rms volts and amps of an AC part), ohms; a wire may
 *     carry v / vac (its potential above 0 V); ground is 0 V. Batteries, closed and open switches and
 *     resistors with a known value fill in what they can by themselves (V = I R).
 *   - Volts between any two points follow from those values along the circuit; amps need the meter in
 *     series: drop a probe on one end of a part and the meter opens the circuit there; ohms read the
 *     resistance of the part between the probes, as if lifted out of the circuit with the power off.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const { h } = EL.util;
  const MM = (EL.multimeter = {});
  const SVGNS = 'http://www.w3.org/2000/svg';

  const MODES = [
    { id: 'off', name: 'Off', short: 'OFF' },
    { id: 'vdc', name: 'DC voltage', short: 'V DC', unit: 'V', tag: 'DC' },
    { id: 'vac', name: 'AC voltage', short: 'V AC', unit: 'V', tag: 'AC' },
    { id: 'ohm', name: 'Resistance', short: 'Ω', unit: 'Ω', tag: '' },
    { id: 'adc', name: 'DC current', short: 'A DC', unit: 'A', tag: 'DC' },
    { id: 'aac', name: 'AC current', short: 'A AC', unit: 'A', tag: 'AC' },
  ];
  const ANG = [-125, -75, -25, 25, 75, 125]; // dial positions, degrees from straight up
  const modeOf = (id) => MODES.find((m) => m.id === id) || MODES[1];

  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : undefined);
  const first = (...xs) => xs.find((x) => typeof x === 'number' && isFinite(x));
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /** Distance from (px, py) to the segment, with the nearest point and its parameter t (0..1). */
  function segDist(px, py, s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const L2 = dx * dx + dy * dy;
    let t = L2 ? ((px - s.x1) * dx + (py - s.y1) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    const x = s.x1 + t * dx, y = s.y1 + t * dy;
    return { d: Math.hypot(px - x, py - y), t, x, y };
  }
  const kOf = (cv) => (cv.clientWidth ? cv.width / cv.clientWidth : 1);

  /* ------------------------------------------------------------- naming */
  // the subscript forms Unicode has (digits and some small letters; none for capitals)
  const SUBS = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '−': '₋',
    a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
  const LEAD = {
    resistor: /^R/, capacitor: /^C/, inductor: /^L/, diode: /^(D|Z|LED)/, switch: /^(S|SW|K)/, lamp: /^(L|B|X|H)/, fuse: /^F/,
    dc: /^(V|E|B)/, ac: /^(V|E)/, current: /^I/, meter: /^$/,
  };
  const leadOf = (p) => LEAD[p.kind === 'source' ? p.type : p.kind] || /^$/;
  /** The name a text starts with, if it names this kind of part ("R_1 = 4.7 kΩ" → "R_1"), or ''. */
  function nameIn(text, lead) {
    const s = String(text || '').trim();
    if (!lead.test(s)) return '';
    const m = s.match(/^([A-Z]{1,3}(?:_\{[^}]*\}|_[A-Za-z0-9]+|[₀-₉ₐ-ₜ]+|\d+)?)(?=$|[\s=:,(])/);
    return m ? m[1] : '';
  }
  const nameHtml = (n) => EL.util.esc(n).replace(/_\{([^}]*)\}|_(.)/g, (m, a, b) => '<sub>' + EL.util.esc(a || b) + '</sub>');
  // R_{1} → R₁, R_{in} → Rᵢₙ. A subscript that has no Unicode form, or only part of one, is written at
  // full size instead (R_C → RC, C_{BL} → CBL), as plain text usually writes it.
  const namePlain = (n) => n.replace(/_\{([^}]*)\}|_(.)/g, (m, a, b) => {
    const cs = Array.from(String(a || b));
    return cs.every((c) => SUBS[c]) ? cs.map((c) => SUBS[c]).join('') : cs.join('');
  });
  const isAmmeter = (p) => /A/.test(p.letter) && !/V/.test(p.letter);
  function kindName(p) {
    if (p.kind === 'source') return p.type === 'ac' ? 'AC source' : p.type === 'current' ? 'current source' : 'power source';
    if (p.kind === 'diode') return p.led ? 'LED' : p.zener ? 'Zener diode' : 'diode';
    if (p.kind === 'meter') return isAmmeter(p) ? 'ammeter' : /V/.test(p.letter) ? 'voltmeter' : 'meter';
    return p.kind;
  }

  /* ------------------------------------------------- the circuit as nodes */
  /** Names and values of the parts drawn in the latest pass, read from their labels and the texts beside them. */
  function partInfo(cv) {
    const hits = cv.__elHits || [], labels = cv.__elLabels || [];
    const cache = cv.__mmInfo;
    if (cache && cache.hits === hits && cache.n === labels.length) return cache.list;
    const near = hits.map(() => []);
    labels.forEach((l) => {
      let best = -1, bd = Infinity;
      hits.forEach((t, k) => {
        const dx = l.x - t.cx, dy = l.y - t.cy;
        const da = Math.max(0, Math.abs(dx * t.ux + dy * t.uy) - t.half);
        const dc = Math.max(0, Math.abs(-dx * t.uy + dy * t.ux) - t.across);
        const d = Math.hypot(da, dc);
        if (d < bd && d <= 44 * t.scale) {
          bd = d;
          best = k;
        }
      });
      if (best >= 0) near[best].push({ text: l.text, d: bd });
    });
    const parse = (text, unit) => EL.draw.partValue(String(text == null ? '' : text), unit);
    const list = hits.map((t, k) => {
      const texts = [t.label, t.value].filter((x) => x != null && x !== '').map(String).concat(near[k].sort((a, b) => a.d - b.d).map((x) => x.text));
      const lead = leadOf(t);
      let name = '', ohms, volts, amps;
      texts.forEach((text) => text.split('\n').forEach((line) => {
        if (!name) name = nameIn(line, lead);
        if (ohms === undefined) ohms = num(parse(line, 'Ω'));
        if (volts === undefined) volts = num(parse(line, 'V'));
        if (amps === undefined) amps = num(parse(line, 'A'));
      }));
      return { name, ohms, volts, amps };
    });
    cv.__mmInfo = { hits, n: labels.length, list };
    return list;
  }

  /** What a part's own values and its labels say about it: {v, i, vac, iac, ohms}. */
  function elec(p, inf) {
    // a fuse is a small resistance when the sim gives one; otherwise a closed switch, or an open one once blown
    const isR = p.kind === 'resistor' || p.kind === 'lamp' || p.kind === 'fuse';
    // a resistance may be Infinity (an open part)
    const ohms = isR && p.ohms === undefined ? inf.ohms : p.ohms;
    let v = p.v, i = p.i, vac = p.vac, iac = p.iac;
    if (p.kind === 'source' && p.type === 'dc' && v === undefined) {
      const E = first(p.volts, inf.volts);
      if (E !== undefined) v = p.flip ? -E : E;
    }
    if (p.kind === 'source' && p.type === 'current' && i === undefined) {
      const A = first(p.amps, inf.amps);
      if (A !== undefined) i = p.flip ? -A : A;
    }
    if (p.kind === 'switch' || (p.kind === 'fuse' && !(ohms > 0 && isFinite(ohms)))) {
      if (p.closed && v === undefined) v = 0;
      if (!p.closed && i === undefined) i = 0;
    }
    if (p.kind === 'meter' && isAmmeter(p) && !(ohms > 0) && v === undefined) v = 0;
    if ((isR || p.kind === 'meter') && ohms > 0 && isFinite(ohms)) {
      if (v === undefined && i !== undefined) v = i * ohms;
      if (i === undefined && v !== undefined) i = v / ohms;
      if (vac === undefined && iac !== undefined) vac = iac * ohms;
      if (iac === undefined && vac !== undefined) iac = vac / ohms;
    }
    // a part given only AC values has no DC part, and one given only DC values no AC part
    if (v === undefined && vac !== undefined) v = 0;
    if (vac === undefined && v !== undefined) vac = 0;
    if (i === undefined && iac !== undefined) i = 0;
    if (iac === undefined && i !== undefined) iac = 0;
    return { v, i, vac, iac, ohms };
  }

  /** Resistance between a part's ends (Infinity: open; 'source': cannot be measured; undefined: not known). */
  function resistanceOf(p, e) {
    switch (p.kind) {
      case 'resistor': case 'lamp': return e.ohms;
      case 'switch': return p.closed ? 0 : Infinity;
      case 'fuse': return !p.closed ? Infinity : e.ohms !== undefined ? e.ohms : 0;
      case 'capacitor': case 'diode': return Infinity;
      case 'inductor': return e.ohms !== undefined ? e.ohms : 0;
      // an ideal ammeter is a short and an ideal voltmeter an open; a movement ('M', 'G') has the coil's ohms
      case 'meter': return e.ohms !== undefined ? e.ohms : isAmmeter(p) ? 0 : /V/.test(p.letter) ? Infinity : undefined;
      case 'source': return 'source';
      default: return undefined;
    }
  }

  function UF(n) {
    const pa = new Int32Array(n);
    for (let i = 0; i < n; i++) pa[i] = i;
    const find = (x) => {
      while (pa[x] !== x) x = pa[x] = pa[pa[x]];
      return x;
    };
    return { find, union: (a, b) => { a = find(a); b = find(b); if (a !== b) pa[a] = b; } };
  }

  /** Cut the stretches of a segment that run along a part (between its terminals) or through a bulb. */
  function cutSeg(s, cuts, tol) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) return [];
    const ux = dx / L, uy = dy / L;
    let keep = [[0, L]];
    cuts.forEach(([a, b]) => {
      const off = (p) => Math.abs(-(p[0] - s.x1) * uy + (p[1] - s.y1) * ux);
      if (off(a) > tol || off(b) > tol) return;
      const ta = (a[0] - s.x1) * ux + (a[1] - s.y1) * uy, tb = (b[0] - s.x1) * ux + (b[1] - s.y1) * uy;
      const lo = Math.min(ta, tb), hi = Math.max(ta, tb);
      if (hi <= 0 || lo >= L) return;
      const next = [];
      keep.forEach(([p, q]) => {
        if (hi <= p || lo >= q) return next.push([p, q]);
        if (lo > p) next.push([p, lo]);
        if (hi < q) next.push([hi, q]);
      });
      keep = next;
    });
    return keep.filter(([p, q]) => q - p > 0.5).map(([p, q]) => ({ x1: s.x1 + ux * p, y1: s.y1 + uy * p, x2: s.x1 + ux * q, y2: s.y1 + uy * q, w: s.w }));
  }

  /** Nodes of the circuit a canvas drew in its latest pass (cached while its geometry stays the same). */
  function topology(cv) {
    const parts = cv.__elHits || [], wires = cv.__elWires || [], gnds = cv.__elGnds || [];
    const k = kOf(cv);
    const r1 = (x) => Math.round(x * 2);
    let sig = k.toFixed(3) + '|';
    parts.forEach((p) => (sig += p.kind + (p.a ? r1(p.a[0]) + ',' + r1(p.a[1]) + ',' + r1(p.b[0]) + ',' + r1(p.b[1]) : r1(p.cx) + ',' + r1(p.cy)) + ';'));
    sig += '|';
    wires.forEach((w) => (sig += w.pts.map((q) => r1(q[0]) + ',' + r1(q[1])).join(' ') + ';'));
    sig += '|';
    gnds.forEach((gd) => (sig += r1(gd.x) + ',' + r1(gd.y) + ';'));
    if (cv.__mmTopo && cv.__mmTopo.sig === sig) return cv.__mmTopo;

    const tol = 2.4 * k;
    let segs = [];
    wires.forEach((w, wi) => {
      for (let j = 1; j < w.pts.length; j++) segs.push({ x1: w.pts[j - 1][0], y1: w.pts[j - 1][1], x2: w.pts[j][0], y2: w.pts[j][1], w: wi });
    });
    // terminals: two-terminal parts know theirs; a bulb or meter symbol has them where its wires meet it
    const ends = parts.map((p) => (p.a ? [p.a, p.b] : null));
    const cuts = [];
    parts.forEach((p, pi) => {
      if (p.a) return cuts.push([p.a, p.b]);
      if (p.kind !== 'lamp' && p.kind !== 'meter') return;
      const r = (p.r || 12) * p.scale;
      let pts = [];
      segs.forEach((s) => [[s.x1, s.y1], [s.x2, s.y2]].forEach((q) => {
        if (Math.hypot(q[0] - p.cx, q[1] - p.cy) <= r + 3 * tol) pts.push(q);
      }));
      if (pts.length < 2) {
        // a wire drawn on through the symbol: its terminals are where the wire crosses the circle
        segs.forEach((s) => {
          const c = segDist(p.cx, p.cy, s);
          const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
          if (c.d > r * 0.6 || !L) return;
          const half = Math.sqrt(Math.max(0, r * r - c.d * c.d));
          const ux = (s.x2 - s.x1) / L, uy = (s.y2 - s.y1) / L;
          const tc = c.t * L;
          if (tc - half < 0 || tc + half > L) return;
          const a = [s.x1 + ux * (tc - half), s.y1 + uy * (tc - half)], b = [s.x1 + ux * (tc + half), s.y1 + uy * (tc + half)];
          pts = [a, b];
          if (!(p.kind === 'meter' && isAmmeter(p))) cuts.push([a, b]);
        });
      }
      if (pts.length < 2) return;
      let A = null, B = null, bd = -1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = dist(pts[i], pts[j]);
        if (d > bd) { bd = d; A = pts[i]; B = pts[j]; }
      }
      if (bd < r) return;
      // first terminal: the left one (the top one of a vertical pair)
      const swap = Math.abs(A[0] - B[0]) > Math.abs(A[1] - B[1]) ? A[0] > B[0] : A[1] > B[1];
      ends[pi] = swap ? [B, A] : [A, B];
    });
    segs = segs.flatMap((s) => cutSeg(s, cuts, tol));

    const nS = segs.length, nP = parts.length;
    const GND = nS + 2 * nP;
    const uf = UF(GND + 1);
    const box = segs.map((s) => [Math.min(s.x1, s.x2) - tol, Math.min(s.y1, s.y2) - tol, Math.max(s.x1, s.x2) + tol, Math.max(s.y1, s.y2) + tol]);
    const inBox = (b, x, y) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    for (let i = 0; i < nS; i++) {
      const a = segs[i];
      for (let j = i + 1; j < nS; j++) {
        const b = segs[j], A = box[i], B = box[j];
        if (A[0] > B[2] || B[0] > A[2] || A[1] > B[3] || B[1] > A[3]) continue;
        if ((inBox(B, a.x1, a.y1) && segDist(a.x1, a.y1, b).d <= tol) || (inBox(B, a.x2, a.y2) && segDist(a.x2, a.y2, b).d <= tol) ||
          (inBox(A, b.x1, b.y1) && segDist(b.x1, b.y1, a).d <= tol) || (inBox(A, b.x2, b.y2) && segDist(b.x2, b.y2, a).d <= tol)) uf.union(i, j);
      }
    }
    const termId = (pi, e) => nS + 2 * pi + e;
    const joined = new Set();
    ends.forEach((e, pi) => {
      if (!e) return;
      e.forEach((pt, ei) => {
        segs.forEach((s, si) => {
          if (inBox(box[si], pt[0], pt[1]) && segDist(pt[0], pt[1], s).d <= tol) {
            uf.union(termId(pi, ei), si);
            joined.add(termId(pi, ei));
          }
        });
        ends.forEach((f, pj) => {
          if (!f || pj <= pi) return;
          f.forEach((q, ej) => {
            if (dist(pt, q) > tol) return;
            uf.union(termId(pi, ei), termId(pj, ej));
            joined.add(termId(pi, ei)).add(termId(pj, ej));
          });
        });
      });
    });
    // an end that meets nothing takes the nearest wire a few pixels away (a lead drawn a little short),
    // unless that wire is nearer the part's other end
    const reach = 8 * k;
    ends.forEach((e, pi) => e && parts[pi].a && e.forEach((pt, ei) => {
      if (joined.has(termId(pi, ei))) return;
      let best = -1, bd = reach;
      segs.forEach((s, si) => {
        const d = segDist(pt[0], pt[1], s).d;
        if (d < bd && segDist(e[1 - ei][0], e[1 - ei][1], s).d > d) { bd = d; best = si; }
      });
      if (best >= 0) uf.union(termId(pi, ei), best);
    }));
    gnds.forEach((gd) => {
      const stem = { x1: gd.x, y1: gd.y, x2: gd.x2, y2: gd.y2 };
      const gt = 1.6 * tol;
      segs.forEach((s, si) => {
        if (segDist(s.x1, s.y1, stem).d <= gt || segDist(s.x2, s.y2, stem).d <= gt || segDist(gd.x, gd.y, s).d <= gt) uf.union(si, GND);
      });
      ends.forEach((e, pi) => e && e.forEach((pt, ei) => segDist(pt[0], pt[1], stem).d <= gt && uf.union(termId(pi, ei), GND)));
    });
    const ids = new Map();
    const node = (x) => {
      const r = uf.find(x);
      if (!ids.has(r)) ids.set(r, ids.size);
      return ids.get(r);
    };
    const topo = {
      sig, k, tol, segs, ends,
      segNode: segs.map((s, si) => node(si)),
      termNode: parts.map((p, pi) => (ends[pi] ? [node(termId(pi, 0)), node(termId(pi, 1))] : null)),
      gnd: node(GND),
    };
    topo.nNodes = ids.size;
    cv.__mmTopo = topo;
    return topo;
  }

  /** The circuit as the meter sees it now: topology plus every part's values. */
  function circuit(cv) {
    const topo = topology(cv);
    const parts = cv.__elHits || [], wires = cv.__elWires || [];
    const info = partInfo(cv);
    const E = parts.map((p, k) => elec(p, info[k] || {}));
    const anchors = [];
    topo.segs.forEach((s, si) => {
      const w = wires[s.w];
      // as with parts, a wire given only its DC potential has no AC on it, and the reverse
      if (w && (w.v !== undefined || w.vac !== undefined)) anchors.push({ node: topo.segNode[si], v: w.v !== undefined ? w.v : 0, vac: w.vac !== undefined ? w.vac : 0 });
    });
    // leads of devices the meter cannot see (D.meterPin): the node of the wire or part end they meet
    const pins = (cv.__elPins || []).map((pn) => {
      let node = -1, bd = topo.tol * 1.5;
      topo.segs.forEach((s, si) => {
        const d = segDist(pn.x, pn.y, s).d;
        if (d <= bd) { bd = d; node = topo.segNode[si]; }
      });
      topo.ends.forEach((e, pi) => e && e.forEach((pt, ei) => {
        const d = dist(pt, [pn.x, pn.y]);
        if (d <= bd) { bd = d; node = topo.termNode[pi][ei]; }
      }));
      if (node >= 0 && pn.v !== undefined) anchors.push({ node, v: pn.v, vac: 0 });
      return Object.assign({ node }, pn);
    });
    return Object.assign({}, topo, { parts, info, E, anchors, pins });
  }

  /** V(node) − V(from) for every node reachable from `from` through parts with a known DC voltage. */
  function potentials(net, from, skip) {
    const adj = new Map();
    const add = (a, b, v) => {
      if (a < 0 || b < 0 || a === b) return;
      (adj.get(a) || adj.set(a, []).get(a)).push([b, -v]);
      (adj.get(b) || adj.set(b, []).get(b)).push([a, v]);
    };
    net.parts.forEach((p, pi) => {
      const tn = net.termNode[pi], v = net.E[pi].v;
      if (tn && v !== undefined && pi !== skip) add(tn[0], tn[1], v); // V(a) − V(b) = v
    });
    net.anchors.forEach((an) => an.v !== undefined && add(an.node, net.gnd, an.v));
    const pot = new Map([[from, 0]]);
    const queue = [from];
    while (queue.length) {
      const n = queue.shift();
      (adj.get(n) || []).forEach(([m, dv]) => {
        // edge stored as [neighbor, V(neighbor) − V(n)]
        if (!pot.has(m)) {
          pot.set(m, pot.get(n) + dv);
          queue.push(m);
        }
      });
    }
    return pot;
  }

  /* ------------------------------------------- an ammeter across an open switch */
  /** Solve A·x = b in place (Gaussian elimination with partial pivoting); null if singular. */
  function solve(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      if (Math.abs(A[piv][c]) < 1e-15) return null;
      if (piv !== c) {
        [A[piv], A[c]] = [A[c], A[piv]];
        [b[piv], b[c]] = [b[c], b[piv]];
      }
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / A[c][c];
        if (!f) continue;
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let sum = b[r];
      for (let k = r + 1; k < n; k++) sum -= A[r][k] * x[k];
      x[r] = sum / A[r][r];
    }
    return x;
  }

  /**
   * The current through a meter laid across the open switch `pi`, from its first end to its second: an
   * ammeter has almost no resistance, so it completes the circuit there. undefined when it cannot be told.
   *  1. The sim says so: the switch's own iClosed (iacClosed for AC).
   *  2. Otherwise the meter works it out, for a circuit it can see whole and that is linear and steady:
   *     resistors, lamps, switches, fuses, meters and sources of known value. It gives up where the circuit
   *     holds a diode, capacitor, inductor or a device it cannot see (D.meterPin), and where its own answer
   *     for the open circuit disagrees with a voltage the sim gave (the switch's v, a wire's potential),
   *     which shows that something is hidden from it.
   */
  function bridgeCurrent(net, pi, ac) {
    const sw = net.parts[pi];
    const given = ac ? sw.iacClosed : sw.iClosed;
    if (typeof given === 'number' && isFinite(given)) return given;
    const tn = net.termNode[pi];
    if (!tn || tn[0] < 0 || tn[1] < 0 || tn[0] === tn[1]) return undefined;
    // the piece of the circuit the switch is in
    const uf = UF(net.nNodes);
    net.termNode.forEach((t) => t && t[0] >= 0 && t[1] >= 0 && uf.union(t[0], t[1]));
    const piece = uf.find(tn[0]);
    const inPiece = (n) => n >= 0 && uf.find(n) === piece;
    if (net.pins.some((pn) => inPiece(pn.node))) return undefined;
    const R = [], V = [], I = []; // [a, b, ohms], [a, b, volts, part], [a, b, amps]
    let acSources = 0;
    for (let k = 0; k < net.parts.length; k++) {
      const t = net.termNode[k], p = net.parts[k], e = net.E[k];
      if (!t || !inPiece(t[0]) || t[0] === t[1]) continue;
      const res = (ohms) => {
        if (ohms === Infinity) return true;
        if (!(ohms >= 0)) return false;
        if (ohms < 1e-9) V.push([t[0], t[1], 0, k]);
        else R.push([t[0], t[1], ohms]);
        return true;
      };
      let ok = true;
      switch (p.kind) {
        case 'resistor': case 'lamp': ok = res(e.ohms); break;
        case 'fuse': ok = res(!p.closed ? Infinity : e.ohms !== undefined ? e.ohms : 0); break;
        case 'switch': ok = res(k === pi || p.closed ? 0 : Infinity); break;
        case 'meter': ok = res(resistanceOf(p, e)); break;
        case 'source':
          if (p.type === 'current') {
            const a = ac ? e.iac : e.i;
            if (a === undefined) ok = false;
            else if (a) I.push([t[0], t[1], a]);
          } else if ((p.type === 'ac') === ac) {
            const v = ac ? e.vac : e.v;
            if (v === undefined || (ac && ++acSources > 1)) ok = false;
            else V.push([t[0], t[1], v, k]);
          } else V.push([t[0], t[1], 0, k]); // a DC source is a short to AC, and an AC source to DC
          break;
        default: ok = false;
      }
      if (!ok) return undefined;
    }
    const ref = inPiece(net.gnd) ? net.gnd : tn[1];
    const idx = new Map();
    for (let n = 0; n < net.nNodes; n++) if (inPiece(n) && n !== ref) idx.set(n, idx.size);
    const nN = idx.size;
    const run = (bridged) => {
      const vs = V.filter((v) => bridged || v[3] !== pi);
      const n = nN + vs.length;
      const A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
      const at = (node) => (node === ref ? -1 : idx.get(node));
      for (let k = 0; k < nN; k++) A[k][k] += 1e-12; // a floating node rests at the reference
      R.forEach(([a, c, ohms]) => {
        const g = 1 / ohms, i = at(a), j = at(c);
        if (i >= 0) A[i][i] += g;
        if (j >= 0) A[j][j] += g;
        if (i >= 0 && j >= 0) { A[i][j] -= g; A[j][i] -= g; }
      });
      I.forEach(([a, c, amps]) => {
        // the source drives `amps` from a to b through itself
        const i = at(a), j = at(c);
        if (i >= 0) b[i] -= amps;
        if (j >= 0) b[j] += amps;
      });
      vs.forEach(([a, c, volts], m) => {
        // V(a) − V(b) = volts; its unknown is the current from a through the part to b
        const i = at(a), j = at(c), row = nN + m;
        if (i >= 0) { A[row][i] = 1; A[i][row] = 1; }
        if (j >= 0) { A[row][j] = -1; A[j][row] = -1; }
        b[row] = volts;
      });
      const x = solve(A, b);
      if (!x || x.some((q) => !isFinite(q))) return null;
      return { volt: (node) => (node === ref ? 0 : x[idx.get(node)]), amps: (part) => x[nN + vs.findIndex((v) => v[3] === part)] };
    };
    // the open circuit as the meter models it must agree with what the sim says of it
    const open = run(false);
    if (!open) return undefined;
    const agree = (mine, theirs) => Math.abs(mine - theirs) <= 0.002 + 0.02 * Math.max(Math.abs(mine), Math.abs(theirs));
    const key = ac ? 'vac' : 'v';
    const sv = net.E[pi][key];
    const voc = open.volt(tn[0]) - open.volt(tn[1]);
    if (sv !== undefined && !agree(ac ? Math.abs(voc) : voc, ac ? Math.abs(sv) : sv)) return undefined;
    if (ref === net.gnd) {
      // (only where a conducting path ties the point to ground: a point left floating has no set potential)
      const tied = UF(net.nNodes);
      R.forEach(([a, c]) => tied.union(a, c));
      V.forEach(([a, c, , k]) => k !== pi && tied.union(a, c));
      for (const an of net.anchors) {
        if (!inPiece(an.node) || an[key] === undefined || tied.find(an.node) !== tied.find(ref)) continue;
        const mine = open.volt(an.node);
        if (!agree(ac ? Math.abs(mine) : mine, ac ? Math.abs(an[key]) : an[key])) return undefined;
      }
    }
    const shut = run(true);
    if (!shut) return undefined;
    const q = shut.amps(pi);
    return isFinite(q) ? q : undefined;
  }

  /* ------------------------------------------------------------ probing */
  /** Where a probe dropped at (x, y) (device px) lands: on the end of a part, on a wire, or nowhere. */
  function snapAt(net, x, y, preferEnds) {
    const k = net.k;
    let best = null, bd = (preferEnds ? 22 : 15) * k;
    net.ends.forEach((e, pi) => e && e.forEach((pt, ei) => {
      const d = dist(pt, [x, y]);
      if (d < bd) {
        bd = d;
        best = { pi, end: ei };
      }
    }));
    if (!best) {
      // on a part's body: its nearer end
      net.parts.forEach((p, pi) => {
        const e = net.ends[pi];
        if (!e || best) return;
        const dx = x - p.cx, dy = y - p.cy;
        if (Math.abs(dx * p.ux + dy * p.uy) <= p.half + 4 * k && Math.abs(-dx * p.uy + dy * p.ux) <= p.across + 4 * k) {
          best = { pi, end: dist(e[0], [x, y]) <= dist(e[1], [x, y]) ? 0 : 1 };
        }
      });
    }
    if (best) {
      const pt = net.ends[best.pi][best.end];
      return { ref: { pi: best.pi, kind: net.parts[best.pi].kind, end: best.end, side: 0, last: pt }, x: pt[0], y: pt[1] };
    }
    let ws = null, wd = 12 * k;
    net.segs.forEach((s) => {
      const c = segDist(x, y, s);
      if (c.d < wd) {
        wd = c.d;
        ws = c;
      }
    });
    if (ws) return { x: ws.x, y: ws.y, wire: true };
    return { x, y };
  }

  /** Where a probe is now and which node it touches. */
  function resolve(pr, net, cv) {
    const k = net.k;
    if (pr.ref) {
      const ok = (i) => net.parts[i] && net.parts[i].kind === pr.ref.kind && net.ends[i];
      let pi = pr.ref.pi;
      if (!ok(pi) || dist(net.ends[pi][pr.ref.end], pr.ref.last) > 60 * k) {
        // the drawing changed: the same kind of part nearest to where that end was
        pi = -1;
        let bd = 60 * k;
        net.parts.forEach((p, i) => {
          if (!ok(i)) return;
          const d = dist(net.ends[i][pr.ref.end], pr.ref.last);
          if (d < bd) {
            bd = d;
            pi = i;
          }
        });
      }
      if (pi >= 0) {
        pr.ref.pi = pi;
        const e = net.ends[pi], t = e[pr.ref.end], o = e[1 - pr.ref.end];
        pr.ref.last = t;
        const L = dist(t, o) || 1;
        const ux = (o[0] - t[0]) / L, uy = (o[1] - t[1]) / L;
        const off = pr.ref.side * Math.min(10 * k, L * 0.3);
        pr.at = { fx: t[0] / cv.width, fy: t[1] / cv.height };
        return { x: t[0] + ux * off, y: t[1] + uy * off, node: net.termNode[pi][pr.ref.end], pi, end: pr.ref.end, side: pr.ref.side, ux, uy, tx: t[0], ty: t[1] };
      }
      pr.at = { fx: pr.ref.last[0] / cv.width, fy: pr.ref.last[1] / cv.height };
      pr.ref = null;
    }
    const x = pr.at.fx * cv.width, y = pr.at.fy * cv.height;
    let node = -1, bx = x, by = y, bd = 4 * k;
    net.segs.forEach((s, si) => {
      const c = segDist(x, y, s);
      if (c.d < bd) {
        bd = c.d;
        node = net.segNode[si];
        bx = c.x;
        by = c.y;
      }
    });
    if (node < 0) net.ends.forEach((e, pi) => e && e.forEach((pt, ei) => {
      if (dist(pt, [x, y]) <= 4 * k) node = net.termNode[pi][ei];
    }));
    return { x: bx, y: by, node };
  }

  /** The reading for a mode with the probes where they are: {val, unit, msg, pi, err, off}. */
  function measure(mode, R, B, net) {
    const M = modeOf(mode);
    if (mode === 'off') return { off: true, msg: 'off' };
    const amps = mode === 'adc' || mode === 'aac';
    if (R.node < 0 || B.node < 0) return { val: mode === 'ohm' ? Infinity : 0, msg: amps ? 'freeA' : 'free' };
    const same = R.node === B.node;
    const onePart = R.pi != null && R.pi === B.pi;
    // the part between the two probes: the one both are on, else one whose ends are the two nodes
    let pi = -1, sign = 1;
    if (onePart && R.end !== B.end) {
      pi = R.pi;
      sign = R.end === 0 ? 1 : -1;
    } else if (!same) {
      net.termNode.forEach((tn, i) => {
        if (pi >= 0 || !tn || (amps && net.parts[i].kind !== 'switch')) return;
        if (tn[0] === R.node && tn[1] === B.node) { pi = i; sign = 1; }
        else if (tn[1] === R.node && tn[0] === B.node) { pi = i; sign = -1; }
      });
    }
    if (amps) {
      if (onePart && R.end === B.end && R.side && B.side && R.side !== B.side) {
        const q = mode === 'adc' ? net.E[R.pi].i : net.E[R.pi].iac;
        if (q === undefined) return { val: null, msg: 'nodata', pi: R.pi };
        const into = R.end === 0 ? q : -q; // current flowing into the part at this end
        return { val: mode === 'aac' ? Math.abs(q) : R.side < 0 ? into : -into, msg: 'series', pi: R.pi };
      }
      if (same) return { val: 0, msg: 'wireA' };
      // across a switch: an open one is bridged by the meter, which then carries the circuit's current
      if (pi >= 0 && net.parts[pi].kind === 'switch') {
        if (net.parts[pi].closed) return { val: 0, msg: 'swClosed', pi };
        const q = bridgeCurrent(net, pi, mode === 'aac');
        if (q === undefined) return { val: null, msg: 'swNoData', pi };
        return { val: mode === 'aac' ? Math.abs(q) : sign * q, msg: 'swBridge', pi };
      }
      return { err: true, msg: 'short' };
    }
    if (mode === 'ohm') {
      if (pi >= 0) {
        const r = resistanceOf(net.parts[pi], net.E[pi]);
        if (r === 'source') return { val: null, msg: 'ohmSource', pi };
        if (r === undefined) return { val: null, msg: 'ohmUnknown', pi };
        return { val: r, msg: 'ohm', pi };
      }
      if (same) return { val: 0, msg: 'wireOhm' };
      return { val: null, msg: 'ohmNodes' };
    }
    if (same) return { val: 0, msg: 'wireV' };
    const key = mode === 'vdc' ? 'v' : 'vac';
    if (pi >= 0 && net.E[pi][key] !== undefined) {
      return { val: mode === 'vac' ? Math.abs(net.E[pi][key]) : sign * net.E[pi][key], msg: 'across', pi };
    }
    if (mode === 'vdc') {
      const pot = potentials(net, R.node);
      if (pot.has(B.node)) return { val: -pot.get(B.node), msg: 'nodes' };
    } else {
      const ac = (n) => (n === net.gnd ? 0 : (net.anchors.find((an) => an.node === n && an.vac !== undefined) || {}).vac);
      const a = ac(R.node), b = ac(B.node);
      if (a !== undefined && b !== undefined && (a === 0 || b === 0)) return { val: Math.abs(a - b), msg: 'nodes' };
    }
    return { val: null, msg: 'nodata', pi: pi >= 0 ? pi : undefined };
  }

  /** "4.52", "V" style display, 3 significant figures with an SI prefix; OL when out of range. */
  function display(val, unit) {
    if (val === null || val === undefined) return { num: '- - - -', unit };
    if (!isFinite(val)) return { num: 'OL', unit: unit === 'Ω' ? 'MΩ' : unit };
    const a = Math.abs(val);
    if (a < 1e-9) return { num: '0.00', unit };
    const P = unit === 'Ω' ? [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm']] : [[1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
    let p = P[P.length - 1];
    for (const q of P) if (a >= q[0] * 0.99995) { p = q; break; }
    let n = a / p[0];
    let s = n.toPrecision(3);
    if (Number(s) >= 1000 && p !== P[0]) {
      p = P[P.indexOf(p) - 1];
      s = (a / p[0]).toPrecision(3);
    }
    if (/e/.test(s)) s = String(Math.round(Number(s)));
    return { num: (val < 0 ? '−' : '') + s, unit: p[1] + unit };
  }

  const MSG = {
    off: () => 'The meter is off. Turn the dial to V, A or Ω.',
    free: () => 'Touch both probes to the circuit.',
    freeA: () => 'For current, drop a probe on one end of a part: the meter goes in series with it. On an open switch, the meter bridges the switch. The red lead is now in the A jack.',
    swBridge: (n) => 'Across the open switch' + (/^the /.test(n) ? '' : ' ' + n) + ': the meter completes the circuit, so it reads the current that flows with the switch closed.',
    swClosed: (n) => 'The switch' + (/^the /.test(n) ? '' : ' ' + n) + ' is closed, so the current takes the switch, not the meter. Open the switch to read the current across it.',
    swNoData: () => 'No reading here: this diagram does not say what flows when the meter bridges this switch.',
    across: (n) => 'Across ' + n + ': the voltage between its two ends.',
    nodes: () => 'The voltage between the two points the probes touch.',
    wireV: () => 'Both probes touch the same wire, so there is no voltage between them.',
    nodata: () => 'No reading here: this diagram gives the meter no value for this spot.',
    ohm: (n) => 'The resistance of ' + n + '. A real meter measures it with the power off and the part out of the circuit.',
    ohmSource: () => 'A meter cannot measure the resistance of a power source: switch the power off first.',
    ohmUnknown: (n) => 'The diagram does not give the resistance of ' + n + '.',
    ohmNodes: () => 'Put the probes on the two ends of one part to read its resistance.',
    wireOhm: () => 'Both probes touch the same wire: almost no resistance.',
    series: (n) => 'In series with ' + n + ': the current flowing through it.',
    wireA: () => 'Both probes are on one wire, so no current goes through the meter. To measure current, drop a probe on one end of a part.',
    short: () => 'Careful! An ammeter has almost no resistance, so across a part it makes a short circuit (a real meter would blow its fuse). Drop a probe on one end of a part to put the meter in series.',
  };
  const HINT = { swClosed: 'Open the switch first', swNoData: 'No reading here', free: 'Drag the probes onto the circuit', freeA: 'Drop a probe on the end of a part', short: 'Short circuit! Open me to see why', nodata: 'No reading here', ohmNodes: 'Probes on one part’s ends', ohmSource: 'Power source: no Ω reading', off: 'Off: open me to turn the dial' };

  /* ------------------------------------------------------------------ UI */
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach((a) => e.setAttribute(a, attrs[a]));
    return e;
  };
  const DC_SYM = '<svg class="mm-dc" viewBox="0 0 14 8" aria-hidden="true"><path d="M1 2h12" stroke="currentColor" stroke-width="1.6"/><path d="M1 6.2h3M5.5 6.2h3M10 6.2h3" stroke="currentColor" stroke-width="1.4"/></svg>';
  const DIAL_HTML = {
    off: '<b>OFF</b>', vdc: '<b>V</b>' + DC_SYM, vac: '<b>V</b><i>~</i>', ohm: '<b>Ω</b>', adc: '<b>A</b>' + DC_SYM, aac: '<b>A</b><i>~</i>',
  };
  function probeSvg(color, edge) {
    return '<svg viewBox="0 0 18 60" width="18" height="60" aria-hidden="true">' +
      '<rect x="6" y="0" width="6" height="8" rx="2" fill="#4a4f57"/>' +
      '<rect x="3" y="6" width="12" height="31" rx="5" fill="' + color + '" stroke="' + edge + '" stroke-width="1"/>' +
      '<rect x="1.5" y="35" width="15" height="4.5" rx="2.2" fill="' + color + '" stroke="' + edge + '" stroke-width="1"/>' +
      '<path d="M9 40v15" stroke="#c7ccd4" stroke-width="2.6" stroke-linecap="round"/><path d="M9 54.5v3.5" stroke="#8d949e" stroke-width="1.6" stroke-linecap="round"/></svg>';
  }
  const TIP = { x: 15, y: 60 }; // where the probe's tip is inside its 30 × 64 box

  /**
   * Put a multimeter on a sim. opts: {wrap, stage, canvas, onClose}
   * Returns {destroy(), setMode(id), toggleBig(), el, state()}.
   */
  MM.create = function (opts) {
    const { wrap, stage } = opts;
    let cv = opts.canvas || wrap.querySelector('canvas');
    if (!cv || !stage) return null;
    const saved = EL.store.get('meterMode');
    const st = {
      mode: MODES.some((m) => m.id === saved) ? saved : 'vdc',
      big: false,
      bx: null, by: null, sx: null, sy: null,
      red: { at: null, ref: null }, black: { at: null, ref: null },
      drag: null, last: null, lcdAt: 0, dirty: true, touched: false, lastAria: 0,
      jackMix: saved === 'adc' || saved === 'aac' ? 1 : 0, // where the red plug is: 0 in VΩ, 1 in A
    };

    const layer = h('div.mm-layer');
    const svg = svgEl('svg', { class: 'mm-svg', 'aria-hidden': 'true' });
    const gBreak = svgEl('g', { class: 'mm-breaks' });
    const leadOutline = [svgEl('path', { class: 'mm-lead-edge' }), svgEl('path', { class: 'mm-lead-edge' })];
    const leads = [svgEl('path', { class: 'mm-lead mm-lead-red' }), svgEl('path', { class: 'mm-lead mm-lead-black' })];
    const target = svgEl('circle', { class: 'mm-target', r: 8 });
    const dots = [svgEl('circle', { class: 'mm-touch mm-touch-red', r: 3.2 }), svgEl('circle', { class: 'mm-touch mm-touch-black', r: 3.2 })];
    svg.append(gBreak, dots[0], dots[1], target);
    // The leads lie over the meter, so that each is seen plugged into its jack: a plug on the jack, a short
    // strain relief, then the cable.
    const svgTop = svgEl('svg', { class: 'mm-svg mm-svg-top', 'aria-hidden': 'true' });
    const plugs = ['red', 'black'].map((c) => {
      const g = svgEl('g', { class: 'mm-plug mm-plug-' + c });
      g.append(svgEl('path', { class: 'mm-plug-boot' }), svgEl('circle', { class: 'mm-plug-cap' }), svgEl('circle', { class: 'mm-plug-dot' }));
      return g;
    });
    svgTop.append(leadOutline[0], leadOutline[1], leads[0], leads[1], plugs[0], plugs[1]);
    const probes = {
      red: h('div.mm-probe.mm-probe-red', { role: 'img', 'aria-label': 'Red probe (+)', title: 'Red probe: drag it onto the circuit' }),
      black: h('div.mm-probe.mm-probe-black', { role: 'img', 'aria-label': 'Black probe (COM)', title: 'Black probe: drag it onto the circuit' }),
    };
    probes.red.innerHTML = probeSvg('#d32f2f', '#7f1414');
    probes.black.innerHTML = probeSvg('#25282d', '#000');

    // the meter
    const numEl = h('span.mm-num', '0.00');
    const unit = h('span.mm-unit', 'V');
    const tag = h('span.mm-tag', 'DC');
    const lcd = h('div.mm-lcd', tag, h('span.mm-auto', 'AUTO'), h('span.mm-read', numEl, unit));
    const modeLine = h('div.mm-modeline');
    const status = h('p.mm-status', { 'aria-live': 'polite' });
    const dial = h('div.mm-dial', { role: 'radiogroup', 'aria-label': 'Dial: what the meter measures' });
    const knob = h('div.mm-knob', h('span.mm-pointer'));
    dial.appendChild(knob);
    const dialBtns = MODES.map((m, i) => {
      const b = h('button.mm-pos', { type: 'button', role: 'radio', 'data-mode': m.id, 'aria-label': m.name, title: m.name, tabindex: '-1' });
      b.innerHTML = DIAL_HTML[m.id];
      const a = (ANG[i] * Math.PI) / 180;
      b.style.left = 50 + 41 * Math.sin(a) + '%';
      b.style.top = 50 - 41 * Math.cos(a) + '%';
      b.addEventListener('click', () => setMode(m.id, true));
      dial.appendChild(b);
      return b;
    });
    dial.addEventListener('keydown', (e) => {
      const i = MODES.findIndex((m) => m.id === st.mode);
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      setMode(MODES[(i + d + MODES.length) % MODES.length].id, true);
    });
    const connect = h('select.mm-connect-sel', { 'aria-label': 'Put the probes on a part' });
    const connectRow = h('label.mm-connect', h('span', 'Probes on'), connect);
    // both probes on one part: across it for volts and ohms, in series at its first end for amps
    function probesOn(pi) {
      if (!st.net || !st.net.ends[pi]) return;
      const kind = st.net.parts[pi].kind;
      const at = (end, side) => ({ ref: { pi, kind, end, side, last: st.net.ends[pi][end] }, at: null });
      // for amps: in series at the part's first end, but across an open switch (the meter bridges it)
      const amps = (st.mode === 'adc' || st.mode === 'aac') && !(kind === 'switch' && !st.net.parts[pi].closed);
      const put = (flip) => {
        Object.assign(st.red, amps ? at(0, flip ? 1 : -1) : at(flip ? 1 : 0, 0));
        Object.assign(st.black, amps ? at(0, flip ? -1 : 1) : at(flip ? 0 : 1, 0));
      };
      put(false);
      // a DC reading comes out positive, as a learner would swap the leads to get it
      if (st.mode === 'vdc' || st.mode === 'adc') {
        const res = measure(st.mode, resolve(st.red, st.net, cv), resolve(st.black, st.net, cv), st.net);
        if (res && typeof res.val === 'number' && res.val < 0) put(true);
      }
      st.on = pi;
      st.dirty = st.touched = true;
    }
    connect.addEventListener('change', () => {
      const [pi] = connect.value.split(':').map(Number);
      connect.value = '';
      if (isFinite(pi)) probesOn(pi);
    });
    const shrink = h('button.mm-shrink', { type: 'button', 'aria-label': 'Make the meter small again', title: 'Make the meter small again' }, '×');
    shrink.addEventListener('click', () => toggleBig(false));
    // three jacks, as on a real meter: the black lead stays in COM; the red one is in VΩ for volts and
    // ohms and in A for current (it moves there by itself when the dial is turned to amps)
    const jackA = h('span.mm-jack.mm-jack-red', { title: 'A: the red lead goes here to measure current' });
    const jackR = h('span.mm-jack.mm-jack-red', { title: 'VΩ: the red lead goes here to measure voltage and resistance' });
    const jackB = h('span.mm-jack.mm-jack-black', { title: 'COM: the black lead' });
    const body = h('div.mm-body', { tabindex: '0', role: 'group', 'aria-roledescription': 'multimeter', title: 'Double-click to enlarge and turn the dial' },
      h('div.mm-brand', h('span', 'DMM'), shrink),
      lcd, modeLine, status, dial, connectRow,
      h('div.mm-jacks', h('span.mm-jack-wrap', jackA, h('small', 'A')), h('span.mm-jack-wrap', jackB, h('small', 'COM')), h('span.mm-jack-wrap', jackR, h('small', 'VΩ'))));
    const hint = h('div.mm-hint');
    layer.append(svg, body, svgTop, probes.black, probes.red, hint);
    stage.appendChild(layer);
    // The meter can leave the drawing only if nothing between the drawing and the sim's frame would cut it
    // off there (a scrolling pane of a circuit builder does); the frame itself lets it out (.sim-has-meter).
    const free = (() => {
      for (let el = stage; el && el !== wrap; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return false;
      }
      return true;
    })();

    /* ---------------------------------------------------------- state */
    function setMode(id, user) {
      const prev = st.mode;
      st.mode = id;
      EL.store.set('meterMode', id);
      dialBtns.forEach((b) => {
        const on = b.dataset.mode === id;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      knob.style.transform = 'rotate(' + ANG[MODES.findIndex((m) => m.id === id)] + 'deg)';
      const M = modeOf(id);
      modeLine.textContent = M.short;
      body.classList.toggle('mm-is-off', id === 'off');
      // probes put on a part from the list follow the dial: across it, or in series for amps. Probes
      // placed by hand stay where they are (leaving amps, both are then on one node, as on a real bench)
      const amps = (m) => m === 'adc' || m === 'aac';
      if (st.on != null && amps(prev) !== amps(id)) probesOn(st.on);
      if (user && prev !== id) {
        const on = dialBtns.find((b) => b.dataset.mode === id);
        if (on && st.big && document.activeElement && document.activeElement.closest && document.activeElement.closest('.mm-dial')) on.focus();
      }
      st.dirty = true;
    }
    function toggleBig(on) {
      on = on == null ? !st.big : on;
      if (on === st.big) return;
      st.big = on;
      if (on) {
        st.sx = st.bx;
        st.sy = st.by;
      } else if (st.sx != null) {
        st.bx = st.sx;
        st.by = st.sy;
      }
      body.classList.toggle('mm-big', on);
      layer.classList.toggle('mm-layer-big', on);
      body.setAttribute('title', on ? 'Turn the dial; double-click to make the meter small' : 'Double-click to enlarge and turn the dial');
      if (on) fillConnect();
      st.dirty = true;
      place(true);
      if (on) {
        const sel = dialBtns.find((b) => b.dataset.mode === st.mode);
        if (sel) setTimeout(() => sel.focus(), 0);
      } else body.focus();
    }
    function fillConnect() {
      connect.innerHTML = '';
      connect.appendChild(h('option', { value: '' }, 'choose a part…'));
      const net = st.net;
      if (!net) return;
      const seen = new Set();
      net.parts.forEach((p, pi) => {
        if (!net.ends[pi] || p.kind === 'meter') return;
        const inf = net.info[pi] || {};
        const label = (inf.name ? namePlain(inf.name) + ' (' + kindName(p) + ')' : kindName(p)) + '';
        let text = label, n = 2;
        while (seen.has(text)) text = label + ' ' + n++;
        seen.add(text);
        connect.appendChild(h('option', { value: pi + ':' + p.kind }, text));
      });
      connectRow.hidden = connect.options.length <= 1;
    }

    /* --------------------------------------------------------- layout */
    let lw = 0, lh = 0;
    function place(force) {
      const sr = stage.getBoundingClientRect(), cr = cv.getBoundingClientRect();
      const left = cr.left - sr.left - stage.clientLeft, top = cr.top - sr.top - stage.clientTop;
      const W = cv.clientWidth, H = cv.clientHeight;
      if (force || W !== lw || H !== lh || layer.__l !== left || layer.__t !== top) {
        layer.style.left = left + 'px';
        layer.style.top = top + 'px';
        layer.style.width = W + 'px';
        layer.style.height = H + 'px';
        layer.__l = left;
        layer.__t = top;
        lw = W;
        lh = H;
        [svg, svgTop].forEach((sv) => {
          sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
          sv.setAttribute('width', W);
          sv.setAttribute('height', H);
        });
      }
      // The meter can be moved off the drawing, anywhere on the page (see limits). Where it has to stay
      // on the drawing, the big meter is scaled down to fit a drawing smaller than itself.
      const bw = body.offsetWidth, bh = body.offsetHeight;
      const lim = limits(cr);
      const sc = st.big ? Math.min(1, (lim.r - lim.l - 8) / bw, lim.fit ? (lim.b - lim.t - 8) / bh : 1) : 1;
      body.style.transform = sc < 1 ? 'scale(' + sc.toFixed(3) + ')' : '';
      if (st.bx == null) {
        st.bx = W - bw - 10;
        st.by = 10;
      }
      st.bx = Math.max(lim.l + 4, Math.min(lim.r - bw * sc - 4, st.bx));
      st.by = Math.max(lim.t + 4, Math.min(lim.b - (lim.fit ? bh * sc + 4 : 40), st.by));
      body.style.left = st.bx + 'px';
      body.style.top = st.by + 'px';
      return { W, H };
    }
    /* How far the meter may go, in the layer's own coordinates (0, 0 is the drawing's corner): {l, t, r, b,
     * fit}. Normally it is free: sideways anywhere in the window, upward to the top of the page, downward
     * without limit (it scrolls with the page, and a drag keeps it in view). It stays on the drawing
     * (fit: true) where a box around the drawing would cut it off, and inside a maximized sim. */
    function limits(cr) {
      if (!free) return { l: 0, t: 0, r: lw, b: lh, fit: true };
      if (wrap.classList.contains('sim-maxed')) {
        const wr = wrap.getBoundingClientRect();
        return { l: wr.left - cr.left, t: wr.top - cr.top, r: wr.right - cr.left, b: wr.bottom - cr.top, fit: true };
      }
      const vw = document.documentElement.clientWidth || window.innerWidth;
      return { l: -cr.left, t: -cr.top - window.scrollY, r: vw - cr.left, b: Infinity, fit: false };
    }
    function parkProbes(W, H) {
      const bw = body.offsetWidth, bh = body.offsetHeight;
      const y = Math.max(70, Math.min(H - 8, st.by + bh + 74));
      const k = cv.width / (W || 1);
      const inX = (x) => Math.max(20, Math.min(W - 20, x));
      st.black.at = { fx: (inX(st.bx + bw * 0.3) * k) / cv.width, fy: (y * k) / cv.height };
      st.red.at = { fx: (inX(st.bx + bw * 0.75) * k) / cv.width, fy: (y * k) / cv.height };
    }
    const jackPos = (j) => {
      const lr = layer.getBoundingClientRect(), r = j.getBoundingClientRect();
      return [r.left - lr.left + r.width / 2, r.top - lr.top + r.height / 2, r.width / 2];
    };
    /* A lead from its plug at (jx, jy) (jack radius r) to the back end of its probe at (tx, ty). It leaves
     * the jack downward. When the probe is up beside or above the meter, it goes around the nearer side of
     * the meter instead of across its face. Also places the plug. */
    function leadPath(plug, jx, jy, r, tx, ty) {
      const boot = r * 1.9, y0 = jy + boot;
      plug.children[0].setAttribute('d', 'M' + jx.toFixed(1) + ' ' + jy.toFixed(1) + 'V' + y0.toFixed(1));
      plug.children[0].setAttribute('stroke-width', (r * 1.25).toFixed(1));
      [[1, r * 1.12], [2, r * 0.42]].forEach(([i, rr]) => {
        plug.children[i].setAttribute('cx', jx.toFixed(1));
        plug.children[i].setAttribute('cy', jy.toFixed(1));
        plug.children[i].setAttribute('r', rr.toFixed(1));
      });
      const f = (n) => n.toFixed(1);
      const br = body.getBoundingClientRect(), lr = layer.getBoundingClientRect();
      const L = br.left - lr.left, Rt = br.right - lr.left, Bt = br.bottom - lr.top;
      if (ty < Bt - 4) {
        // up the outside of the meter, a little beyond the probe, then over into the probe's back end
        const sx = tx < (L + Rt) / 2 ? Math.min(L - 16, tx - 24) : Math.max(Rt + 16, tx + 24), wy = Bt - 6;
        const s1 = Bt - y0 + 26, s2 = Math.min(70, 26 + Math.abs(wy - ty) * 0.3);
        return 'M' + f(jx) + ' ' + f(y0) + ' C' + f(jx) + ' ' + f(y0 + s1) + ' ' + f(sx) + ' ' + f(wy + s1) + ' ' + f(sx) + ' ' + f(wy) +
          ' C' + f(sx) + ' ' + f(wy - s2) + ' ' + f(tx) + ' ' + f(ty - s2) + ' ' + f(tx) + ' ' + f(ty);
      }
      const sag = Math.min(90, 30 + Math.abs(ty - y0) * 0.25 + Math.abs(tx - jx) * 0.15);
      return 'M' + f(jx) + ' ' + f(y0) + ' C' + f(jx) + ' ' + f(y0 + sag) + ' ' + f(tx) + ' ' + f(ty - sag) + ' ' + f(tx) + ' ' + f(ty);
    }

    /* ------------------------------------------------------ each frame */
    let raf = 0, dead = false;
    function frame() {
      raf = 0;
      if (dead) return;
      if (!wrap.isConnected) return destroy();
      if (!cv.isConnected) {
        cv = wrap.querySelector('canvas');
        if (!cv) return destroy();
      }
      if (!document.hidden) {
        try { render(); } catch (e) { console.error('Multimeter:', e); }
      }
      raf = requestAnimationFrame(frame);
    }
    function render() {
      const { W, H } = place(false);
      if (!W || !H) return;
      const net = circuit(cv);
      st.net = net;
      const k = net.k;
      if (!st.red.at && !st.red.ref) parkProbes(W, H);
      const R = st.drag && st.drag.which === 'red' ? dragPos('red', net) : resolve(st.red, net, cv);
      const B = st.drag && st.drag.which === 'black' ? dragPos('black', net) : resolve(st.black, net, cv);
      st.touch = { red: R.node >= 0, black: B.node >= 0 };   // which probes are on the circuit now
      // probes and leads (CSS px); the probes lean apart, more when their tips are close together
      const close = Math.hypot(R.x - B.x, R.y - B.y) / k < 34;
      // the red plug: in VΩ, or in A for the amps ranges (it slides across when the dial is turned)
      const ampsMode = st.mode === 'adc' || st.mode === 'aac';
      st.jackMix += ((ampsMode ? 1 : 0) - st.jackMix) * 0.22;
      if (Math.abs((ampsMode ? 1 : 0) - st.jackMix) < 0.01) st.jackMix = ampsMode ? 1 : 0;
      const pv = jackPos(jackR), pa = jackPos(jackA), mix = st.jackMix;
      const redJack = [pv[0] + (pa[0] - pv[0]) * mix, pv[1] + (pa[1] - pv[1]) * mix, pv[2]];
      jackA.classList.toggle('mm-jack-used', ampsMode);
      jackR.classList.toggle('mm-jack-used', !ampsMode);
      [['red', R, 0, redJack], ['black', B, 1, jackPos(jackB)]].forEach(([which, P, i, jack]) => {
        const x = P.x / k, y = P.y / k;
        const el = probes[which];
        const lean = (which === 'red' ? 1 : -1) * (close ? 34 : 12);
        el.style.transform = 'translate(' + (x - TIP.x).toFixed(1) + 'px,' + (y - TIP.y).toFixed(1) + 'px) rotate(' + lean + 'deg)';
        el.classList.toggle('mm-on', P.node >= 0);
        const [jx, jy, jr] = jack;
        const a = (lean * Math.PI) / 180, back = TIP.y - 3;
        const tx = x + Math.sin(a) * back, ty = y - Math.cos(a) * back;
        const d = leadPath(plugs[i], jx, jy, jr, tx, ty);
        leads[i].setAttribute('d', d);
        leadOutline[i].setAttribute('d', d);
        dots[i].setAttribute('cx', x.toFixed(1));
        dots[i].setAttribute('cy', y.toFixed(1));
        dots[i].style.display = P.node >= 0 ? '' : 'none';
      });
      // the meter opens the circuit where it is in series
      const amps = st.mode === 'adc' || st.mode === 'aac';
      const series = amps && R.pi != null && R.pi === B.pi && R.end === B.end && R.side && B.side && R.side !== B.side;
      gBreak.innerHTML = '';
      if (series) {
        const ang = (Math.atan2(R.uy, R.ux) * 180) / Math.PI;
        const g = svgEl('g', { transform: 'translate(' + (R.tx / k).toFixed(1) + ' ' + (R.ty / k).toFixed(1) + ') rotate(' + ang.toFixed(1) + ')' });
        g.append(svgEl('rect', { x: -4.5, y: -7, width: 9, height: 14, class: 'mm-gap' }), svgEl('circle', { cx: -4.5, cy: 0, r: 2.3, class: 'mm-gap-end' }), svgEl('circle', { cx: 4.5, cy: 0, r: 2.3, class: 'mm-gap-end' }));
        gBreak.appendChild(g);
      }
      // the reading
      const res = measure(st.mode, R, B, net);
      const now = performance.now();
      if (st.dirty || now - st.lcdAt > 280) {
        st.lcdAt = now;
        st.dirty = false;
        showReading(res, net);
      }
    }
    function showReading(res, net) {
      const M = modeOf(st.mode);
      let txt;
      if (res.off) txt = { num: '', unit: '' };
      else if (res.err) txt = { num: 'Err', unit: '' };
      else txt = display(res.val, M.unit);
      numEl.textContent = txt.num;
      unit.textContent = txt.unit;
      tag.textContent = res.off ? '' : M.tag;
      lcd.classList.toggle('mm-lcd-err', !!res.err);
      const p = res.pi != null && res.pi >= 0 ? net.parts[res.pi] : null;
      const inf = p ? net.info[res.pi] || {} : {};
      const nm = p ? (inf.name ? nameHtml(inf.name) : 'the ' + kindName(p)) : '';
      const html = (MSG[res.msg] || (() => ''))(nm);
      if (status.__html !== html) {
        status.innerHTML = html;
        status.__html = html;
      }
      if (res.msg !== 'free' && res.msg !== 'freeA') st.touched = true;
      const hk = (res.msg === 'free' || res.msg === 'freeA') && st.touched ? '' : HINT[res.msg] || '';
      hint.textContent = hk;
      hint.hidden = !hk || st.big;
      if (!hint.hidden) {
        // beside the meter, on the side with room, so it never hides the probes hanging below it
        const hw = hint.offsetWidth;
        const left = st.bx - hw - 8 >= 4 ? st.bx - hw - 8 : st.bx + body.offsetWidth + 8 + hw <= lw - 4 ? st.bx + body.offsetWidth + 8 : Math.max(4, st.bx);
        hint.style.left = left + 'px';
        hint.style.top = (left === Math.max(4, st.bx) && left !== st.bx - hw - 8 ? st.by + body.offsetHeight + 6 : st.by + 8) + 'px';
      }
      const now = performance.now();
      if (now - st.lastAria > 1000) {
        st.lastAria = now;
        const plainName = p ? (inf.name ? namePlain(inf.name) : 'the ' + kindName(p)) : '';
        const said = res.off ? 'off' : res.err ? 'error, short circuit' : txt.num.replace(/\s/g, '') + ' ' + txt.unit;
        body.setAttribute('aria-label', 'Multimeter, ' + M.name + ': ' + said + (plainName ? ', ' + plainName : '') + '. ' + (st.big ? 'Use the dial below.' : 'Press Enter to enlarge it and turn the dial.'));
      }
    }

    /* -------------------------------------------------------- dragging */
    function dragPos(which, net) {
      const d = st.drag;
      const k = net.k;
      const x = d.x * k, y = d.y * k;
      const amps = st.mode === 'adc' || st.mode === 'aac';
      const s = snapAt(net, x, y, amps);
      d.snap = s;
      if (s.ref || s.wire) {
        target.setAttribute('cx', (s.x / k).toFixed(1));
        target.setAttribute('cy', (s.y / k).toFixed(1));
        target.style.display = '';
      } else target.style.display = 'none';
      return { x, y, node: -1 };
    }
    function startDrag(which, e) {
      e.preventDefault();
      e.stopPropagation();
      st.on = null;
      const el = probes[which];
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      const lr = layer.getBoundingClientRect();
      const net = st.net;
      const P = net ? resolve(st[which], net, cv) : { x: 0, y: 0 };
      const k = net ? net.k : 1;
      const px = e.clientX - lr.left, py = e.clientY - lr.top;
      st.drag = { which, dx: P.x / k - px, dy: P.y / k - py, x: P.x / k, y: P.y / k, moved: false, id: e.pointerId };
      el.classList.add('mm-dragging');
    }
    function moveDrag(e) {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      const lr = layer.getBoundingClientRect();
      // on the drawing, or, where the meter is free to leave it, anywhere in the window below the top bar
      // (a probe carried off the drawing by the meter has to be reachable, and to come back)
      let x0 = 2, x1 = lw - 2, y0 = 2, y1 = lh - 2;
      if (free && !wrap.classList.contains('sim-maxed')) {
        const lim = limits(cv.getBoundingClientRect());
        const bar = document.getElementById('topbar');
        x0 = lim.l + 8; x1 = lim.r - 8;
        y0 = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) - lr.top + TIP.y;
        y1 = window.innerHeight - lr.top - 6;
      }
      d.x = Math.max(x0, Math.min(x1, e.clientX - lr.left + d.dx));
      d.y = Math.max(y0, Math.min(y1, e.clientY - lr.top + d.dy));
      d.moved = true;
    }
    function endDrag(e) {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      probes[d.which].classList.remove('mm-dragging');
      target.style.display = 'none';
      st.drag = null;
      const net = st.net;
      if (!net || !d.moved) return;
      const k = net.k;
      const s = d.snap || snapAt(net, d.x * k, d.y * k, false);
      const pr = st[d.which], other = st[d.which === 'red' ? 'black' : 'red'];
      if (s.ref) {
        const amps = st.mode === 'adc' || st.mode === 'aac';
        pr.ref = s.ref;
        const sw = net.parts[s.ref.pi];
        if (amps && sw && sw.kind === 'switch' && !sw.closed && net.ends[s.ref.pi]) {
          // an open switch: the meter bridges it, one probe on each end
          pr.ref.side = 0;
          other.ref = { pi: s.ref.pi, kind: 'switch', end: 1 - s.ref.end, side: 0, last: net.ends[s.ref.pi][1 - s.ref.end] };
        } else if (amps) {
          // in series: this probe on the wire's side of the break, the other on the part's side
          pr.ref.side = -1;
          other.ref = Object.assign({}, s.ref, { side: 1, last: s.ref.last });
        } else if (other.ref && other.ref.pi === s.ref.pi && other.ref.end === s.ref.end) {
          other.ref.side = 1;
          pr.ref.side = -1;
        } else if (other.ref && other.ref.side) other.ref.side = 0;
      } else {
        pr.ref = null;
        if (other.ref && other.ref.side) other.ref.side = 0;
      }
      pr.at = { fx: s.x / cv.width, fy: s.y / cv.height };
      st.dirty = st.touched = true;
    }
    ['red', 'black'].forEach((which) => {
      const el = probes[which];
      el.addEventListener('pointerdown', (e) => startDrag(which, e));
      el.addEventListener('pointermove', moveDrag);
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
      el.addEventListener('dblclick', (e) => e.stopPropagation());
    });

    // moving the meter, enlarging it
    let bodyDrag = null, lastTap = null;
    body.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, select, label, .mm-dial') || e.button > 0) return;
      // A probe that is not on the circuit travels with the meter; one that is touching the circuit stays
      // where it is and its lead stretches, so that a reading is not lost by moving the meter out of the way.
      const carry = ['red', 'black'].filter((w) => !st[w].ref && st[w].at && !(st.touch && st.touch[w]) && !(st.drag && st.drag.which === w));
      bodyDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: st.bx, by: st.by, moved: false, carry };
      try { body.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    });
    body.addEventListener('pointermove', (e) => {
      if (!bodyDrag || e.pointerId !== bodyDrag.id) return;
      const dx = e.clientX - bodyDrag.x, dy = e.clientY - bodyDrag.y;
      if (!bodyDrag.moved && Math.hypot(dx, dy) < 4) return;
      bodyDrag.moved = true;
      st.bx = bodyDrag.bx + dx;
      st.by = bodyDrag.by + dy;
      if (free) {
        // while it is being dragged the meter stays in the window, so that it cannot be dropped out of reach
        // (below the site's top bar, which would cover it)
        const cr = cv.getBoundingClientRect();
        const bar = document.getElementById('topbar');
        const top = Math.max(0, bar ? bar.getBoundingClientRect().bottom : 0) + 4;
        // (and, for the small meter, with the probes it carries still in the window under it)
        const room = bodyDrag.carry.length && !st.big ? body.offsetHeight + 80 : 60;
        st.by = Math.max(top - cr.top, Math.min(window.innerHeight - cr.top - room, st.by));
      }
      const wasX = bodyDrag.px == null ? bodyDrag.bx : bodyDrag.px, wasY = bodyDrag.py == null ? bodyDrag.by : bodyDrag.py;
      place(false);
      // the probes it carries move by as much as the meter did (after its limits), as fractions of the drawing
      const mx = st.bx - wasX, my = st.by - wasY;
      bodyDrag.px = st.bx;
      bodyDrag.py = st.by;
      if ((mx || my) && lw && lh) {
        bodyDrag.carry.forEach((w) => {
          const at = st[w].at;
          if (!at || st[w].ref) return;
          let fx = at.fx + mx / lw, fy = at.fy + my / lh;
          if (!free) { fx = Math.max(0, Math.min(1, fx)); fy = Math.max(0, Math.min(1, fy)); }
          st[w].at = { fx, fy };
        });
        st.dirty = true;
      }
    });
    const endBody = (e) => {
      if (!bodyDrag || e.pointerId !== bodyDrag.id) return;
      const moved = bodyDrag.moved;
      bodyDrag = null;
      if (st.big && moved) {
        st.sx = null;
      }
      if (e.type === 'pointerup' && e.pointerType === 'touch' && !moved) {
        const now = Date.now();
        const near = lastTap && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
        lastTap = near ? null : { t: now, x: e.clientX, y: e.clientY };
        if (near) gestureToggle();
      }
    };
    // a double-tap can also arrive as a double-click: one gesture, one change
    let toggledAt = 0;
    function gestureToggle() {
      const now = Date.now();
      if (now - toggledAt < 500) return;
      toggledAt = now;
      toggleBig();
    }
    body.addEventListener('pointerup', endBody);
    body.addEventListener('pointercancel', endBody);
    body.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (e.target.closest('button, select, label, .mm-dial')) return;
      gestureToggle();
    });
    body.addEventListener('keydown', (e) => {
      if (e.target !== body) {
        if (e.key === 'Escape' && st.big) {
          e.stopPropagation();
          toggleBig(false);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleBig();
      } else if (e.key === 'Escape' && st.big) {
        e.stopPropagation();
        toggleBig(false);
      }
    });
    // a pointer pressed on the meter or the probes is not a press on the diagram underneath
    [body, hint].forEach((el) => el.addEventListener('pointerup', (e) => e.stopPropagation()));

    function destroy() {
      if (dead) return;
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      wrap.classList.remove('sim-has-meter');
      layer.remove();
      if (opts.onClose) opts.onClose();
    }

    setMode(st.mode, false);
    place(true);
    raf = requestAnimationFrame(frame);
    wrap.classList.toggle('sim-has-meter', free);
    if (!EL.store.get('meterTip')) {
      EL.store.set('meterTip', 1);
      const touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      EL.ui.toast('Drag the red and black probes onto the circuit. ' + (touch ? 'Double-tap' : 'Double-click') + ' the meter to switch between volts, amps and ohms.', 'info', 6500);
    }
    return {
      el: layer,
      destroy,
      setMode: (id) => setMode(id, false),
      toggleBig,
      state: () => ({ mode: st.mode, big: st.big, lcd: (numEl.textContent + ' ' + unit.textContent).trim(), status: status.textContent }),
    };
  };

  // for tests
  MM._ = { bridgeCurrent, topology, circuit, measure, snapAt, resolve, display, nameIn, elec, partInfo, potentials, kindName, namePlain };
})();
