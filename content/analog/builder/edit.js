/* Analog circuit builder: editing operations on a circuit (circuit.js format). No DOM; runs in node too.
 * Each takes a circuit and returns a new one (or changes the one given, where said), so undo is a snapshot.
 *
 * moveParts(base, ids, wsel, dx, dy) → { circuit, wmap }   parts (and the selected wires) moved by whole grid
 *     steps; wires that end on a moved pin stay attached (their end follows, the corner beside it slides); a pin
 *     that sat on another pin or on the middle of a wire gets a new wire back to that place. wmap[old wire] = new
 *     index, or −1.
 * cutUnder(circuit, ids) → true when a wire was cut     a two-terminal part lying on a wire takes its place
 * extract(circuit, ids, wsel) → { parts, wires }          a copy of a selection (with the wires between the parts)
 * insert(circuit, clip, dx, dy) → { ids, wires }          paste: new names, moved by (dx, dy); changes `circuit`
 * rotateSel(circuit, ids, wsel)   mirrorSel(circuit, ids)   change `circuit`
 * wireAt(circuit, x, y) → index of a wire through that grid point, or −1;   routeL(a, b, horizFirst) → points
 */
(function () {
  'use strict';
  const root = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
  const AB = root.EL.analogBuilder;
  const T = AB.TYPES;
  const key = (x, y) => x + ',' + y;

  const onSeg = (x, y, a, b) => (a[0] === b[0] ? x === a[0] && y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1])
    : y === a[1] && x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]));
  /** Which wire passes through (or ends at) the grid point: its index, or −1. */
  AB.wireAt = function (c, x, y, skip) {
    for (let i = 0; i < c.wires.length; i++) {
      if (skip && skip.has(i)) continue;
      const w = c.wires[i];
      for (let k = 1; k < w.length; k++) if (onSeg(x, y, w[k - 1], w[k])) return i;
    }
    return -1;
  };
  /** Is there a pin of any part at this grid point? */
  AB.pinAt = function (c, x, y) {
    for (const p of c.parts) for (const q of AB.pins(p)) if (q.x === x && q.y === y) return { part: p, pin: q.name };
    return null;
  };
  /** An L-shaped path from a to b. */
  AB.routeL = function (a, b, horizFirst) {
    if (a[0] === b[0] || a[1] === b[1]) return [[a[0], a[1]], [b[0], b[1]]];
    return horizFirst ? [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]]] : [[a[0], a[1]], [a[0], b[1]], [b[0], b[1]]];
  };

  /** The wire pts with its first end moved by (dx, dy): the corner beside it slides. `bad(path)` says whether a
   *  path runs through a pin it should not touch; then the other way around the corner is tried. */
  function dragEnd(pts, dx, dy, bad) {
    const E = [pts[0][0] + dx, pts[0][1] + dy], N = [pts[1][0], pts[1][1]];
    const horiz = pts[0][1] === pts[1][1];
    const rest = pts.slice(2).map((q) => [q[0], q[1]]);
    if (E[0] === N[0] || E[1] === N[1]) return [E, N].concat(rest);
    const viaA = [E[0], N[1]], viaB = [N[0], E[1]];
    let first, second;
    if (pts.length === 2) {
      first = [E, horiz ? viaA : viaB, N];
      second = [E, horiz ? viaB : viaA, N];
    } else {
      first = [E, horiz ? viaB : viaA].concat(rest);
      second = [E, horiz ? viaA : viaB, N].concat(rest);
    }
    return bad && bad(first) && !bad(second) ? second : first;
  }

  AB.moveParts = function (base, ids, wsel, dx, dy) {
    const c = AB.clone(base);
    const wmap = base.wires.map((w, i) => i);
    if (!dx && !dy) return { circuit: c, wmap };
    wsel = wsel || new Set();
    const moved = new Map(), fixed = new Set();
    base.parts.forEach((p) => AB.pins(p).forEach((q) => {
      if (ids.has(p.id)) moved.set(key(q.x, q.y), [q.x, q.y]);
      else fixed.add(key(q.x, q.y));
    }));
    c.parts.forEach((p) => {
      if (ids.has(p.id)) {
        p.x += dx;
        p.y += dy;
      }
    });
    // a moved pin is anchored when a pin that stays, or the middle of a wire that stays, is at the same point
    const anchored = new Set();
    moved.forEach((q, k) => {
      if (fixed.has(k)) return void anchored.add(k);
      for (let i = 0; i < base.wires.length; i++) {
        if (wsel.has(i)) continue;
        const w = base.wires[i];
        for (let s = 1; s < w.length; s++) {
          const endHere = (s === 1 && w[0][0] === q[0] && w[0][1] === q[1]) || (s === w.length - 1 && w[s][0] === q[0] && w[s][1] === q[1]);
          if (!endHere && onSeg(q[0], q[1], w[s - 1], w[s])) return void anchored.add(k);
        }
      }
    });
    // a re-routed wire should not run through a pin (that would join it): where it would, go around the other way
    const pinPts = [];
    c.parts.forEach((p) => AB.pins(p).forEach((q) => pinPts.push([q.x, q.y])));
    const bad = (path) => {
      const t = AB.tidyWire(path.map((q) => [q[0], q[1]]));
      if (t.length < 2) return false;
      const a = t[0], b = t[t.length - 1];
      return pinPts.some((q) => !(q[0] === a[0] && q[1] === a[1]) && !(q[0] === b[0] && q[1] === b[1]) && t.some((r, k) => k > 0 && onSeg(q[0], q[1], t[k - 1], r)));
    };
    const out = [];
    base.wires.forEach((w, wi) => {
      let pts = w.map((q) => [q[0], q[1]]);
      const n = pts.length;
      const ka = key(pts[0][0], pts[0][1]), kb = key(pts[n - 1][0], pts[n - 1][1]);
      const a = moved.has(ka) && !anchored.has(ka), b = moved.has(kb) && !anchored.has(kb);
      if (wsel.has(wi) || (a && b)) pts.forEach((q) => {
        q[0] += dx;
        q[1] += dy;
      });
      else if (a) pts = dragEnd(pts, dx, dy, bad);
      else if (b) pts = dragEnd(pts.reverse(), dx, dy, bad).reverse();
      out.push(pts);
    });
    anchored.forEach((k) => {
      const q = moved.get(k);
      const hf = Math.abs(dx) >= Math.abs(dy);
      const first = AB.routeL(q, [q[0] + dx, q[1] + dy], hf), second = AB.routeL(q, [q[0] + dx, q[1] + dy], !hf);
      out.push(bad(first) && !bad(second) ? second : first);
    });
    c.wires = [];
    out.forEach((pts, i) => {
      const t = AB.tidyWire(pts);
      if (t.length && c.wires.length < AB.MAX_WIRES) {
        if (i < wmap.length) wmap[i] = c.wires.length;
        c.wires.push(t);
      } else if (i < wmap.length) wmap[i] = -1;
    });
    return { circuit: c, wmap };
  };

  AB.cutUnder = function (c, ids) {
    let changed = false;
    c.parts.forEach((p) => {
      if (!ids.has(p.id) || T[p.type].pins.length !== 2) return;
      const pins = AB.pins(p);
      const A = [pins[0].x, pins[0].y], B = [pins[1].x, pins[1].y];
      if (A[0] !== B[0] && A[1] !== B[1]) return;
      for (let i = 0; i < c.wires.length; i++) {
        const w = c.wires[i];
        for (let k = 1; k < w.length; k++) {
          if (!onSeg(A[0], A[1], w[k - 1], w[k]) || !onSeg(B[0], B[1], w[k - 1], w[k])) continue;
          const dA = Math.abs(A[0] - w[k - 1][0]) + Math.abs(A[1] - w[k - 1][1]), dB = Math.abs(B[0] - w[k - 1][0]) + Math.abs(B[1] - w[k - 1][1]);
          const first = dA <= dB ? A : B, second = dA <= dB ? B : A;
          const w1 = AB.tidyWire(w.slice(0, k).concat([first])), w2 = AB.tidyWire([second].concat(w.slice(k)));
          const rep = [w1, w2].filter((x) => x.length);
          c.wires.splice(i, 1, ...rep);
          i += rep.length - 1;
          changed = true;
          break;
        }
      }
    });
    return changed;
  };

  AB.extract = function (c, ids, wsel) {
    const pinSet = new Set();
    c.parts.forEach((p) => ids.has(p.id) && AB.pins(p).forEach((q) => pinSet.add(key(q.x, q.y))));
    const parts = c.parts.filter((p) => ids.has(p.id)).map((p) => AB.clone(p));
    const wires = [];
    c.wires.forEach((w, i) => {
      const a = w[0], b = w[w.length - 1];
      if ((wsel && wsel.has(i)) || (pinSet.has(key(a[0], a[1])) && pinSet.has(key(b[0], b[1])))) wires.push(AB.clone(w));
    });
    return { parts, wires };
  };
  AB.insert = function (c, clip, dx, dy) {
    const used = new Set(c.parts.map((p) => p.id));
    const labels = new Set(c.parts.filter((p) => p.type === 'PROBE').map((p) => p.label));
    const ids = [], wires = [];
    clip.parts.forEach((src) => {
      if (c.parts.length >= AB.MAX_PARTS) return;
      const p = AB.clone(src);
      p.id = AB.newId(used, p.type);
      used.add(p.id);
      p.x += dx;
      p.y += dy;
      if (p.type === 'PROBE') {
        if (labels.has(p.label)) p.label = AB.freeLabel(labels);
        labels.add(p.label);
      }
      c.parts.push(p);
      ids.push(p.id);
    });
    clip.wires.forEach((w) => {
      if (c.wires.length >= AB.MAX_WIRES) return;
      wires.push(c.wires.length);
      c.wires.push(w.map((q) => [q[0] + dx, q[1] + dy]));
    });
    return { ids, wires };
  };

  AB.rotateSel = function (c, ids, wsel) {
    const parts = c.parts.filter((p) => ids.has(p.id));
    const wires = c.wires.filter((w, i) => wsel && wsel.has(i));
    if (!parts.length && !wires.length) return false;
    let cx, cy;
    if (parts.length === 1 && !wires.length) {
      const p = parts[0];
      const pins = AB.pins(p);
      // a part turns about its middle when that is a grid point, otherwise about its first pin
      const xs = pins.map((q) => q.x), ys = pins.map((q) => q.y);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
      if (pins.length && Number.isInteger(mx) && Number.isInteger(my)) [cx, cy] = [mx, my];
      else [cx, cy] = [p.x, p.y];
    } else {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      const see = (x, y) => {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      };
      parts.forEach((p) => {
        see(p.x, p.y);
        AB.pins(p).forEach((q) => see(q.x, q.y));
      });
      wires.forEach((w) => w.forEach((q) => see(q[0], q[1])));
      cx = Math.round((x0 + x1) / 2);
      cy = Math.round((y0 + y1) / 2);
    }
    const turn = (x, y) => [cx - (y - cy), cy + (x - cx)];
    parts.forEach((p) => {
      if (p.type === 'NOTE') {
        if (parts.length > 1 || wires.length) [p.x, p.y] = turn(p.x, p.y);
        return;
      }
      [p.x, p.y] = turn(p.x, p.y);
      const r = ((p.rot | 0) + 1) % 4;
      if (r) p.rot = r;
      else delete p.rot;
    });
    wires.forEach((w) => w.forEach((q) => {
      const t = turn(q[0], q[1]);
      q[0] = t[0];
      q[1] = t[1];
    }));
    return true;
  };

  AB.mirrorSel = function (c, ids) {
    let any = false;
    c.parts.forEach((p) => {
      if (!ids.has(p.id) || p.type === 'NOTE' || p.type === 'GND' || p.type === 'RAIL') return;
      any = true;
      const before = AB.pins(p);
      if (before.length === 2) {
        // a two-terminal part is turned end for end where it stands
        p.x = before[1].x;
        p.y = before[1].y;
        const r = ((p.rot | 0) + 2) % 4;
        if (r) p.rot = r;
        else delete p.rot;
        return;
      }
      if (p.flip) delete p.flip;
      else p.flip = true;
      const after = AB.pins(p);
      const mid = (list, k) => (Math.min(...list.map((q) => q[k])) + Math.max(...list.map((q) => q[k]))) / 2;
      if (before.length) {
        p.x += Math.round(mid(before, 'x') - mid(after, 'x'));
        p.y += Math.round(mid(before, 'y') - mid(after, 'y'));
      }
    });
    return any;
  };
})();
