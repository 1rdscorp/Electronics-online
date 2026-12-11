/* Electronics Online — site-level animations (home page). */

/* Hero: an analog sine wave is sampled and quantised into a digital code. */
EL.sim('hero-signal', {
  title: 'Analog to digital',
  kind: 'animation',
  hidden: true,
  create(root, params, ctx) {
    const c = ctx.canvas({ aspect: 1.25, minHeight: 260, maxHeight: 460 });
    const g = c.g;
    const bits = 3;
    const levels = 2 ** bits;
    const loop = ctx.loop((dt, t) => {
      const T = ctx.theme();
      const W = c.W;
      const H = c.H;
      c.clear();
      const pad = 18;
      const mid = W * 0.5;
      const top = pad + 10;
      const plotH = Math.max(80, H - top - 68);
      // sample clock
      const fs = 16; // samples across the width
      const sig = (x) => 0.5 + 0.42 * Math.sin((x / W) * Math.PI * 2.2 - t * 1.4) + 0.06 * Math.sin((x / W) * Math.PI * 9 - t * 2.3);
      const Y = (v) => top + plotH - v * plotH;
      // grid
      EL.draw.grid(g, pad, top, W - pad * 2, plotH, (W - pad * 2) / fs, T.grid);
      // quantisation levels on the right half
      g.save();
      g.strokeStyle = T.line;
      g.setLineDash([3, 4]);
      for (let k = 0; k <= levels; k++) {
        const yy = Math.round(Y(k / levels)) + 0.5;
        g.beginPath();
        g.moveTo(mid, yy);
        g.lineTo(W - pad, yy);
        g.stroke();
      }
      g.restore();
      // analog curve (full width, fading on the right)
      g.save();
      const grad = g.createLinearGradient(pad, 0, W - pad, 0);
      grad.addColorStop(0, T.analog);
      grad.addColorStop(0.5, T.analog);
      grad.addColorStop(1, T.dark ? 'rgba(255,138,76,0.25)' : 'rgba(217,98,43,0.25)');
      g.strokeStyle = grad;
      g.lineWidth = 3.2;
      g.beginPath();
      for (let x = pad; x <= W - pad; x += 2) {
        const y = Y(sig(x));
        x === pad ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
      g.restore();
      // samples + quantised staircase on the right half
      const step = (W - pad * 2) / fs;
      let prev = null;
      const codes = [];
      g.save();
      g.strokeStyle = T.digital;
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i <= fs; i++) {
        const x = pad + i * step;
        if (x < mid - 0.1) continue;
        const v = sig(x);
        const q = Math.min(levels - 1, Math.floor(v * levels));
        codes.push(q);
        const yq = Y((q + 0.5) / levels);
        if (prev == null) g.moveTo(x, yq);
        else {
          g.lineTo(x, prev);
          g.lineTo(x, yq);
        }
        g.lineTo(Math.min(W - pad, x + step), yq);
        prev = yq;
      }
      g.stroke();
      g.restore();
      for (let i = 0; i <= fs; i++) {
        const x = pad + i * step;
        if (x < mid - 0.1) continue;
        const v = sig(x);
        g.strokeStyle = T.muted;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x, Y(0));
        g.lineTo(x, Y(v));
        g.stroke();
        EL.draw.dot(g, x, Y(v), 3.6, T.analog);
      }
      // divider + labels
      g.strokeStyle = T.ink;
      g.lineWidth = 1.5;
      g.setLineDash([2, 5]);
      g.beginPath();
      g.moveTo(mid, top - 8);
      g.lineTo(mid, top + plotH + 8);
      g.stroke();
      g.setLineDash([]);
      EL.draw.label(g, 'Analog', pad + 4, top - 2, { size: 13, bold: true, color: T.analog });
      EL.draw.label(g, 'Digital', mid + 8, top - 2, { size: 13, bold: true, color: T.digital });
      // binary codes as a ribbon
      const ry = top + plotH + 26;
      const cw = Math.max(22, (W - mid - pad) / Math.max(1, codes.length));
      codes.forEach((q, i) => {
        const x = mid + i * cw;
        if (x + cw > W - pad + 2) return;
        const s = q.toString(2).padStart(bits, '0');
        g.fillStyle = T.panel;
        EL.draw.roundRect(g, x + 1, ry - 12, cw - 3, 24, 4);
        g.fill();
        EL.draw.label(g, s, x + cw / 2 - 1, ry, { align: 'center', mono: true, size: Math.min(12, cw / 2.6), color: T.digital, bold: true });
      });
      // left side: little "wire" with charge drift
      const wy = ry;
      EL.draw.wire(g, [[pad, wy], [mid - 14, wy]], { color: T.copper, width: 8 });
      EL.draw.flow(g, [[pad, wy], [mid - 14, wy]], t * 40, { spacing: 18, r: 3 });
      EL.draw.label(g, 'current in a wire', pad, wy + 22, { size: 11.5, color: T.muted });
      EL.draw.label(g, bits + '-bit samples', mid + 2, wy + 22, { size: 11.5, color: T.muted });
    });
    return { state: () => ({}) };
  },
});
