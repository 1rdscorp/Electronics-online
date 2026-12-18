/* Data conversion — sim: temp-sensors (lab bench)
 * Four ways to measure temperature, each in its usual circuit: a type K thermocouple with a cold junction,
 * a Pt100 RTD measured with four wires, an NTC thermistor in a divider, and an IC sensor with a 10 mV/°C output.
 * The plot shows each sensor's characteristic against a straight line through its end points.
 */
(function () {
  'use strict';
  const EL = window.EL;
  const D = EL.draw;
  const K = EL.convKit;

  const SENS = {
    tc: { name: 'THERMOCOUPLE (TYPE K)', short: 'Thermocouple', range: [-50, 600], plot: [0, 600], ticks: 6, unit: 'mV' },
    rtd: { name: 'PLATINUM RTD, FOUR-WIRE', short: 'RTD', range: [-50, 600], plot: [-100, 600], ticks: 7, unit: 'Ω' },
    ntc: { name: 'NTC THERMISTOR IN A DIVIDER', short: 'Thermistor', range: [-40, 150], plot: [-20, 120], ticks: 7, unit: 'kΩ' },
    ic: { name: 'IC TEMPERATURE SENSOR', short: 'IC sensor', range: [-55, 150], plot: [-50, 150], ticks: 4, unit: 'mV' },
  };
  const VDIV = 3.3, RFIX = 10000, IEXC = 1e-3;

  EL.sim('temp-sensors', {
    title: 'Temperature sensors side by side',
    kind: 'bench',
    category: 'analog',
    subcategory: 'conversion',
    description: 'A thermocouple, a platinum RTD, an NTC thermistor and an IC sensor, each in its usual circuit. Change the temperature, compare their outputs with a straight line, and see why a thermocouple needs cold-junction compensation.',
    howto:
      '* Pick a **sensor** and move the **temperature**. The dot on the plot is the sensor\'s output; the dashed line is a straight line through the ends of the curve.\n' +
      '* **Sensitivity** is the slope at the dot: how much the output changes per °C.\n' +
      '* For the **thermocouple**, move the **cold junction** (the terminals where the thermocouple wires meet copper) and switch **compensation** off to see the error it causes.',
    defaults: { sensor: 'tc', temp: 200, tcj: 25, cjc: true },
    create(root, params, ctx) {
      const c = ctx.canvas({ height: (w) => (w < 560 ? 620 : w < 760 ? 600 : 400) });
      const g = c.g;
      let sensor = SENS[params.sensor] ? params.sensor : 'tc';
      let temp = Number(params.temp);
      if (!isFinite(temp)) temp = 200;
      let tcj = K.clamp(Number(params.tcj == null ? 25 : params.tcj), 0, 50);
      let cjc = params.cjc !== false;
      let lastNote = '';

      const S = () => SENS[sensor];
      const inRange = () => temp >= S().range[0] && temp <= S().range[1];
      /** The sensor's characteristic in plot units. */
      function f(T, which) {
        switch (which || sensor) {
          case 'tc': return K.typeK(T) - K.typeK(tcj); // what the meter sees (mV)
          case 'rtd': return K.pt(T);
          case 'ntc': return K.ntc(T) / 1000;
          default: return T * 10; // mV
        }
      }
      const slope = (T) => (f(T + 0.05) - f(T - 0.05)) / 0.1;
      function indicated() {
        if (sensor !== 'tc') return temp;
        const mv = f(temp);
        return K.typeKinv(mv + (cjc ? K.typeK(tcj) : 0));
      }
      /** Straight line through the ends of the plotted range, and how far the curve is from it in °C. */
      function lineErr(T) {
        const [a, b] = S().plot;
        const ya = f(a), yb = f(b);
        return a + ((f(T) - ya) * (b - a)) / (yb - ya) - T;
      }
      const fmtOut = (v) => (sensor === 'ntc' ? K.num(v, 3) + ' kΩ' : sensor === 'rtd' ? v.toFixed(2) + ' Ω' : sensor === 'tc' ? v.toFixed(3).replace('-', '−') + ' mV' : v.toFixed(0).replace('-', '−') + ' mV');

      /* ------------------------------------------------------------ circuit drawings */
      function drawCircuit(T, b) {
        K.panel(g, b.x, b.y, b.w, b.h, { title: S().name });
        const wc = T.wire;
        const hot = K.alpha(T.bad, T.dark ? 0.22 : 0.14);
        const x0 = b.x + 14, y0 = b.y + 30, w = b.w - 28, h = b.h - 44;
        const zone = (x, y, ww, hh, txt) => {
          g.save();
          D.roundRect(g, x, y, ww, hh, 8);
          g.fillStyle = hot;
          g.fill();
          g.restore();
          D.label(g, txt, x + 8, y + 12, { size: 10.5, bold: true, color: T.bad });
        };
        const meter = (x, y, txt, cap) => {
          D.lcd(g, x, y, Math.min(130, w * 0.42), 32, txt, { caption: cap, size: 15 });
        };
        if (sensor === 'tc') {
          const jx = x0 + 44, jy = y0 + h * 0.42;
          zone(jx - 40, jy - 56, 84, 112, Math.round(temp) + ' °C');
          const tbx = x0 + Math.min(w * 0.55, 200); // terminal block = cold junction
          g.save();
          g.lineWidth = 3;
          g.strokeStyle = T.trace3;
          g.beginPath();
          g.moveTo(jx, jy);
          g.bezierCurveTo(jx + 40, jy - 40, tbx - 50, jy - 26, tbx, jy - 12);
          g.stroke();
          g.strokeStyle = T.trace2;
          g.beginPath();
          g.moveTo(jx, jy);
          g.bezierCurveTo(jx + 40, jy + 40, tbx - 50, jy + 26, tbx, jy + 12);
          g.stroke();
          g.restore();
          D.dot(g, jx, jy, 5.5, T.bad);
          D.label(g, 'hot junction', jx, jy + 70, { align: 'center', size: 10.5, color: T.bad, bold: true });
          D.label(g, 'metal A', (jx + tbx) / 2 + 6, jy - 40, { align: 'center', size: 10.5, color: T.trace3 });
          D.label(g, 'metal B', (jx + tbx) / 2 + 6, jy + 40, { align: 'center', size: 10.5, color: T.trace2 });
          g.save();
          D.roundRect(g, tbx - 3, jy - 24, 20, 48, 4);
          g.fillStyle = K.alpha(T.accent, 0.12);
          g.fill();
          g.strokeStyle = T.accent;
          g.lineWidth = 1.4;
          g.stroke();
          g.restore();
          D.label(g, 'cold junction', tbx + 7, jy - 46, { align: 'center', size: 10.5, color: T.accent, bold: true });
          D.label(g, Math.round(tcj) + ' °C', tbx + 7, jy - 32, { align: 'center', size: 10.5, mono: true, color: T.accent });
          if (cjc) D.label(g, '+ CJC sensor', tbx + 7, jy + 38, { align: 'center', size: 10, color: T.good });
          const lw = Math.min(110, x0 + w - tbx - 40);
          const lx = x0 + w - lw;
          // for the multimeter: the EMF the meter reads, between the two copper wires (the lower one taken as 0 V)
          D.wire(g, [[tbx + 17, jy - 12], [lx - 10, jy - 12], [lx - 10, jy - 8], [lx, jy - 8]], { color: T.warn, v: f(temp) / 1000 });
          D.wire(g, [[tbx + 17, jy + 12], [lx - 10, jy + 12], [lx - 10, jy + 8], [lx, jy + 8]], { color: T.warn, v: 0 });
          if (lx - tbx > 70) D.label(g, 'copper', (tbx + lx) / 2 + 4, jy + 24, { align: 'center', size: 10, color: T.warn });
          D.lcd(g, lx, jy - 16, lw, 32, f(temp).toFixed(3).replace('-', '−'), { caption: 'mV', size: 14 });
          K.tag(g, 'reads ' + Math.round(indicated()) + ' °C', lx + lw / 2, jy + 34, { align: 'center', size: 11, bold: true, color: cjc ? T.good : T.bad });
          D.label(g, cjc ? 'compensated' : 'no compensation', lx + lw / 2, jy + 50, { align: 'center', size: 10, color: cjc ? T.good : T.bad });
        } else if (sensor === 'rtd') {
          // four-wire measurement: current through the outer pair, voltage sensed on the inner pair
          const pw = Math.min(100, w * 0.3);
          zone(x0, y0 + 6, pw, h - 52, 'T = ' + Math.round(temp) + ' °C');
          const rx = x0 + pw * 0.45, ry1 = y0 + 58, ry2 = y0 + h - 82;
          // the 1 mA source pushes its current up, along the top wire and down through the RTD
          const vr = IEXC * K.pt(temp);
          D.resistor(g, rx, ry1, rx, ry2, { label: 'Pt100', value: K.pt(temp).toFixed(1) + ' Ω', labelSide: -1, len: 50, ohms: K.pt(temp), v: vr, i: IEXC });
          const xm = x0 + w * 0.5, xs = x0 + w * 0.8, ymid = (ry1 + ry2) / 2;
          D.wire(g, [[rx, ry1], [rx, ry1 - 18], [xs, ry1 - 18], [xs, ymid - 22]], { color: wc });
          D.wire(g, [[rx, ry2], [rx, ry2 + 18], [xs, ry2 + 18], [xs, ymid + 22]], { color: wc });
          D.currentSource(g, xs, ymid + 22, xs, ymid - 22, { label: '1 mA', amps: IEXC, v: -vr });
          D.wire(g, [[rx, ry1], [xm, ry1], [xm, ymid - 16]], { color: T.accent, width: 2 });
          D.wire(g, [[rx, ry2], [xm, ry2], [xm, ymid + 16]], { color: T.accent, width: 2 });
          D.dot(g, rx, ry1, 3.2, wc);
          D.dot(g, rx, ry2, 3.2, wc);
          D.meterSymbol(g, xm, ymid, 'V', { r: 16, v: vr, i: 0 });
          D.label(g, 'sense', (rx + xm) / 2 + 6, ry1 - 8, { align: 'center', size: 10, color: T.accent });
          D.label(g, 'current', (rx + xs) / 2 + 20, ry1 - 26, { align: 'center', size: 10, color: T.muted });
          const lw = Math.min(130, w * 0.42);
          meter(x0 + w - lw, y0 + h - 34, (K.pt(temp) * IEXC * 1000).toFixed(2), 'mV');
          D.label(g, 'V = 1 mA × R', x0 + w - lw - 8, y0 + h - 18, { align: 'right', size: 10.5, mono: true, color: T.muted });
        } else if (sensor === 'ntc') {
          const xr = x0 + w * 0.36;
          const yt = y0 + 18, yb = y0 + h - 50;
          const ym = (yt + yb) / 2;
          // the divider, for the multimeter: +3.3 V at the top, the output at the middle, 0 V at the bottom
          const rn = K.ntc(temp), idv = VDIV / (rn + RFIX), vo = idv * rn;
          D.label(g, '+3.3 V', xr + 10, yt - 8, { size: 11, bold: true, color: T.pos });
          D.wire(g, [[xr, yt - 12], [xr, yt]], { color: T.pos, v: VDIV });
          D.meterPin(g, xr, yt - 12, { i: idv }); // the supply rail delivers the divider current
          D.resistor(g, xr, yt, xr, ym - 6, { label: 'R_{fixed}', value: '10 kΩ', len: 44, ohms: RFIX, v: VDIV - vo, i: idv });
          zone(xr - 52, ym + 2, 104, yb - ym - 4, '');
          D.resistor(g, xr, ym + 6, xr, yb - 8, { label: 'NTC', value: K.num(K.ntc(temp) / 1000, 3) + ' kΩ', len: 44, color: T.bad, ohms: rn, v: vo, i: idv });
          D.label(g, Math.round(temp) + ' °C', xr - 46, yb - 14, { size: 10.5, bold: true, color: T.bad });
          D.wire(g, [[xr, ym - 6], [xr, ym + 6]], { v: vo });
          D.dot(g, xr, ym, 3.4, wc);
          D.wire(g, [[xr, ym], [x0 + w - 20, ym]], { color: T.analog, v: vo });
          D.ground(g, xr, yb + 10);
          D.wire(g, [[xr, yb - 8], [xr, yb + 2]], {});
          const v = (VDIV * K.ntc(temp)) / (K.ntc(temp) + RFIX);
          const lw = Math.min(130, w * 0.42);
          D.label(g, 'to the ADC', x0 + w - 20, ym - 12, { align: 'right', size: 10.5, color: T.analog });
          meter(x0 + w - lw, y0 + h - 34, v.toFixed(3), 'V');
        } else {
          const cx = x0 + w * 0.3, cy = y0 + h * 0.42;
          zone(cx - 56, cy - 50, 112, 100, 'T = ' + Math.round(temp) + ' °C');
          g.save();
          D.roundRect(g, cx - 22, cy - 16, 44, 40, 6);
          g.fillStyle = T.panel;
          g.fill();
          g.strokeStyle = T.ink;
          g.lineWidth = 1.8;
          g.stroke();
          g.restore();
          D.label(g, 'IC', cx, cy + 4, { align: 'center', size: 12, bold: true, color: T.ink });
          D.wire(g, [[cx - 14, cy + 24], [cx - 14, cy + 58]], { color: T.pos });
          D.label(g, '+V', cx - 14, cy + 68, { align: 'center', size: 10.5, color: T.pos });
          D.wire(g, [[cx, cy + 24], [cx, cy + 66]], {});
          D.ground(g, cx, cy + 74);
          D.wire(g, [[cx + 14, cy + 24], [cx + 14, cy + 40], [x0 + w - 20, cy + 40]], { color: T.analog, v: temp / 100 });
          D.label(g, 'V_{out} = 10 mV/°C × T', cx + 64, cy + 28, { size: 10.5, color: T.analog });
          const lw = Math.min(130, w * 0.42);
          meter(x0 + w - lw, y0 + h - 34, (temp * 10).toFixed(0).replace('-', '−'), 'mV');
        }
        if (!inRange()) K.tag(g, 'outside this sensor\'s range (' + S().range[0] + ' to ' + S().range[1] + ' °C)', b.x + b.w / 2, b.y + b.h - 54, { align: 'center', size: 10.5, bold: true, color: T.bad });
      }

      /* ------------------------------------------------------------ characteristic */
      function drawPlot(T, b) {
        const unitTxt = sensor === 'tc' ? 'EMF at the meter (mV)' : sensor === 'rtd' ? 'resistance (Ω)' : sensor === 'ntc' ? 'resistance (kΩ)' : 'output (mV)';
        K.panel(g, b.x, b.y, b.w, b.h, { title: 'OUTPUT vs TEMPERATURE — ' + unitTxt });
        const [a, bb] = S().plot;
        const N = 160;
        const pts = [];
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i <= N; i++) {
          const t = a + ((bb - a) * i) / N;
          const y = f(t);
          pts.push([t, y]);
          lo = Math.min(lo, y);
          hi = Math.max(hi, y);
        }
        const raw = (hi - lo) / 4;
        const p10 = Math.pow(10, Math.floor(Math.log10(raw)));
        const step = [1, 2, 2.5, 5, 10].map((m) => m * p10).find((v) => v >= raw * 0.999);
        const ylo = Math.floor(lo / step + 1e-9) * step, yhi = Math.ceil(hi / step - 1e-9) * step;
        const ny = Math.round((yhi - ylo) / step), nx = S().ticks;
        const r = { x: b.x + 58, y: b.y + 32, w: b.w - 74, h: b.h - 72 };
        const ax = D.axes(g, r, { x: [a, bb], y: [ylo, yhi], ticksX: nx, ticksY: ny, tickLabels: false, crossX: a, crossY: ylo });
        for (let j = 0; j <= nx; j++) {
          const t = a + ((bb - a) * j) / nx;
          D.label(g, String(Math.round(t)).replace('-', '−'), ax.X(t), r.y + r.h + 12, { align: 'center', size: 10, mono: true, color: T.muted });
        }
        for (let j = 0; j <= ny; j++) {
          const v = ylo + step * j;
          D.label(g, K.num(v, 4), r.x - 6, ax.Y(v), { align: 'right', size: 10, mono: true, color: T.muted });
        }
        D.label(g, 'temperature (°C)', r.x + r.w, r.y + r.h + 27, { align: 'right', size: 10.5, color: T.muted });
        K.dashed(g, ax.X(a), ax.Y(f(a)), ax.X(bb), ax.Y(f(bb)), K.alpha(T.muted, 0.8), [5, 4], 1.3);
        D.plot(g, ax, pts, { color: T.accent, width: 2.6 });
        if (inRange() && temp >= a && temp <= bb) {
          const x = ax.X(temp), y = ax.Y(f(temp));
          K.dashed(g, x, r.y + r.h, x, y, K.alpha(T.analog, 0.8), [3, 3], 1.2);
          // tangent
          const s = slope(temp), dt = (bb - a) * 0.12;
          K.dashed(g, ax.X(temp - dt), ax.Y(f(temp) - s * dt), ax.X(temp + dt), ax.Y(f(temp) + s * dt), T.warn, [2, 0], 1.6);
          g.save();
          g.fillStyle = T.analog;
          g.beginPath();
          g.arc(x, y, 5.5, 0, Math.PI * 2);
          g.fill();
          g.restore();
          const right = temp < (a + bb) / 2;
          K.tag(g, fmtOut(f(temp)), x + (right ? 10 : -10), y + (sensor === 'ntc' ? -14 : 16), { align: right ? 'left' : 'right', size: 11, bold: true, mono: true, color: T.analog });
        }
        if (sensor === 'tc') D.label(g, 'cold junction at ' + Math.round(tcj) + ' °C', r.x + 8, r.y + 8, { size: 10.5, color: T.accent });
        D.label(g, '– – straight line through the ends', r.x + r.w - 4, sensor === 'ntc' ? r.y + 8 : r.y + r.h - 10, { align: 'right', size: 10, color: T.muted });
      }

      function layout() {
        const W = c.W, H = c.H;
        if (W >= 760) {
          const lw = Math.min(380, W * 0.4);
          return { circ: { x: 4, y: 4, w: lw, h: H - 8 }, plot: { x: lw + 12, y: 4, w: W - lw - 16, h: H - 8 } };
        }
        const ch = 280;
        return { circ: { x: 4, y: 4, w: W - 8, h: ch }, plot: { x: 4, y: ch + 12, w: W - 8, h: H - ch - 16 } };
      }

      function narrate() {
        let s;
        const sl = slope(temp);
        if (!inRange()) s = 'A ' + S().short.toLowerCase() + ' is not used at ' + Math.round(temp) + ' °C: its usual range is ' + S().range[0] + ' to ' + S().range[1] + ' °C.';
        else if (sensor === 'tc') {
          s = 'The thermocouple makes ' + f(temp).toFixed(3) + ' mV: the EMF of the hot junction **minus** that of the cold junction at ' + Math.round(tcj) + ' °C. Its sensitivity is only about **' + Math.round(sl * 1000) + ' µV/°C**. ' +
            (cjc ? 'The meter measures the terminal temperature and adds back ' + K.typeK(tcj).toFixed(3) + ' mV, so it reads the right ' + Math.round(indicated()) + ' °C.' : 'Without compensation the meter assumes the cold junction is at 0 °C and reads **' + Math.round(indicated()) + ' °C** — about ' + Math.round(temp - indicated()) + ' °C low.');
        } else if (sensor === 'rtd') s = 'Platinum: ' + K.pt(temp).toFixed(2) + ' Ω, rising about **' + sl.toFixed(3) + ' Ω/°C** here (the quoted 0.385 Ω/°C is the average from 0 to 100 °C). Four wires: the current flows in one pair and the voltage is sensed on the other, so lead resistance drops out. The curve bends gently: a straight-line calibration across the whole range would read ' + Math.abs(lineErr(temp)).toFixed(1) + ' °C ' + (lineErr(temp) > 0 ? 'high' : 'low') + ' here, so precise instruments use the Callendar–Van Dusen equation.';
        else if (sensor === 'ntc') s = 'The thermistor is ' + K.num(K.ntc(temp) / 1000, 3) + ' kΩ and falls by **' + K.num((-sl / f(temp)) * 100, 2) + ' % per °C** here — far more sensitive than the RTD, but strongly non-linear. A straight line through the ends would read ' + Math.abs(lineErr(temp)).toFixed(0) + ' °C ' + (lineErr(temp) > 0 ? 'high' : 'low') + ' at this point, so software uses the β equation or a table.';
        else s = 'The IC sensor gives **10 mV/°C**, already linear and calibrated: ' + (temp * 10).toFixed(0) + ' mV at ' + Math.round(temp) + ' °C. It only works up to about 150 °C and needs a supply. Below 0 °C its output goes negative, which needs a negative supply or an offset.';
        if (s !== lastNote) {
          lastNote = s;
          ctx.note(s);
        }
      }

      function draw() {
        const T = ctx.theme();
        c.clear();
        const Lo = layout();
        drawCircuit(T, Lo.circ);
        drawPlot(T, Lo.plot);
        const ok = inRange();
        roO.set(ok ? fmtOut(f(temp)) : '—');
        const sl = slope(temp);
        roS.set(!ok ? '—' : sensor === 'tc' ? K.num(sl * 1000, 3) + ' µV/°C' : sensor === 'rtd' ? sl.toFixed(3) + ' Ω/°C' : sensor === 'ntc' ? '−' + K.num(-sl * 1000, 3) + ' Ω/°C' : '10 mV/°C');
        roL.set(ok ? Math.abs(lineErr(temp)).toFixed(1) + ' °C' : '—');
        roR.set(ok ? indicated().toFixed(1) + ' °C' : '—');
        narrate();
      }

      const loop = ctx.loop(() => draw(), { autoplay: false });
      const segS = ctx.segmented({ label: 'Sensor', options: Object.keys(SENS).map((k) => [k, SENS[k].short]), value: sensor, onChange: (v) => { sensor = v; sync(); changed(); } });
      const sT = ctx.slider({ label: 'Temperature', min: -50, max: 600, step: 1, value: temp, fmt: (v) => String(Math.round(v)).replace('-', '−') + ' °C (' + String(Math.round(v * 1.8 + 32)).replace('-', '−') + ' °F)', onInput: (v) => { temp = v; changed(); } });
      const gC = ctx.group('Thermocouple cold junction');
      const sC = ctx.slider({ group: gC, label: 'Cold junction', min: 0, max: 50, step: 1, value: tcj, fmt: (v) => Math.round(v) + ' °C', onInput: (v) => { tcj = v; changed(); } });
      const tC = ctx.toggle({ group: gC, label: 'Cold-junction compensation', value: cjc, onChange: (v) => { cjc = v; changed(); } });
      const roO = ctx.readout('Output', { color: 'var(--c-analog)' });
      const roS = ctx.readout('Sensitivity');
      const roL = ctx.readout('Straight-line error');
      const roR = ctx.readout('Reading');
      function sync() {
        gC.style.display = sensor === 'tc' ? '' : 'none';
        c.fit();
      }
      sync();

      function changed() {
        loop.redraw();
        ctx.emit(state());
      }
      function state() {
        const ok = inRange();
        return {
          sensor, temp, tcj, cjc, inRange: ok, out: f(temp), unit: S().unit,
          R: sensor === 'rtd' ? K.pt(temp) : sensor === 'ntc' ? K.ntc(temp) : null,
          emf: sensor === 'tc' ? K.typeK(temp) : null, emfMeasured: sensor === 'tc' ? f(temp) : null,
          vdiv: sensor === 'ntc' ? (VDIV * K.ntc(temp)) / (K.ntc(temp) + RFIX) : null,
          sensitivity: slope(temp), lineError: lineErr(temp), indicated: indicated(),
        };
      }
      ctx.emit(state());
      return {
        state,
        set(p) {
          if (p.sensor != null && SENS[p.sensor]) { sensor = p.sensor; segS.set(sensor); sync(); }
          if (p.temp != null) { temp = Number(p.temp); sT.set(temp); }
          if (p.tcj != null) { tcj = K.clamp(Number(p.tcj), 0, 50); sC.set(tcj); }
          if (p.cjc != null) { cjc = !!p.cjc; tC.input.checked = cjc; }
          changed();
        },
        destroy() {},
      };
    },
  });
})();
