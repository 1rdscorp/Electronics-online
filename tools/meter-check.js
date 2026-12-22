#!/usr/bin/env node
/**
 * Check the values circuit sims give the multimeter (js/engines/meter.js).
 *
 *   node tools/meter-check.js voltage-divider kvl-loop       # these sims (with or without "sim-")
 *   node tools/meter-check.js                                # every sim that draws circuit parts
 *   node tools/meter-check.js series-parallel-explorer --params '{"mode":"parallel"}'
 *   node tools/meter-check.js rc-scope --set '{"sw":true}'  # after mounting, call the sim's set(patch)
 *   PARTS=real node tools/meter-check.js ...                 # drawn with real components
 *   QUIET=1 node tools/meter-check.js                        # only the warnings
 *
 * Each sim is mounted with its defaults (plus --params) and, once drawn, every part it drew is listed
 * with its name, the two nodes it joins and the values the meter sees (v, i, vac, iac, ohms), then:
 *   KVL     the voltage across a part disagrees with the voltages along another path between its ends
 *           (a sign or direction mistake shows up here: v is first terminal minus second)
 *   OHM     a resistor's v, i and resistance disagree
 *   KCL     the currents into a node do not add up to zero (only where every part there gives its
 *           current). A transistor, op-amp or supply rail the sim draws itself is invisible to the meter:
 *           give each of its leads with D.meterPin(g, x, y, {i}) so its currents count too
 *   LOOSE   no wire meets this end of the part (or this D.meterPin), so a probe on the wire beside it
 *           reads nothing
 *   NODATA  a part with no voltage and no current for the meter
 * A sim named on the command line that records no part is reported as "no probe-able parts (custom drawing)"
 * when it draws wires with the kit but paints its parts itself, else as "draws no circuit parts"; neither is a warning.
 * Exit code 1 when there is a KVL, OHM or KCL warning.
 * Needs Playwright (npm i -D playwright) — or any environment where require('playwright') works.
 */
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const args = process.argv.slice(2);
  let params = {}, patch = null;
  const ids = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--params') params = JSON.parse(args[++i]);
    else if (args[i] === '--set') patch = JSON.parse(args[++i]);
    else ids.push(args[i].replace(/^sim-/, ''));
  }
  const quiet = !!process.env.QUIET;
  const url = 'file://' + path.join(path.resolve(__dirname, '..'), 'index.html');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((parts) => localStorage.setItem('el.settings', JSON.stringify({ parts, motion: 'reduced' })), process.env.PARTS || 'schematic');
  await page.goto(url + '#home');
  await page.waitForFunction(() => document.documentElement.classList.contains('ready'));
  const list = ids.length ? ids : await page.evaluate(() => Object.keys(EL.registry.sims));
  let bad = 0, shown = 0;
  for (const id of list) {
    errors.length = 0;
    const res = await page.evaluate(async ([id, params, width, patch]) => {
      if (!EL.registry.sims[id]) return { missing: true };
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute;left:0;top:0;width:' + width + 'px;z-index:99;background:#fff';
      document.body.appendChild(host);
      const inst = EL.simHost.mount(host, id, { params });
      await new Promise((r) => setTimeout(r, 800));
      if (patch) {
        inst.set(patch);
        await new Promise((r) => setTimeout(r, 500));
      }
      const X = EL.multimeter._;
      const fmt = (x) => (x === undefined ? '' : !isFinite(x) ? String(x) : Math.abs(x) >= 1e4 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toExponential(3) : String(+x.toPrecision(4)));
      const out = [];
      let custom = 0; // wires, grounds and pins on a canvas that recorded no part: the sim paints its parts itself
      host.querySelectorAll('canvas').forEach((cv, ci) => {
        if (!cv.__elHits || !cv.__elHits.length) {
          custom += (cv.__elWires || []).length + (cv.__elGnds || []).length + (cv.__elPins || []).length;
          return;
        }
        const net = X.circuit(cv);
        const rows = [], warns = [];
        const labelOf = (pi) => {
          const p = net.parts[pi], inf = net.info[pi] || {};
          return X.kindName(p) + (inf.name ? ' ' + X.namePlain(inf.name) : '') + ' #' + pi;
        };
        // how many wires and part ends meet at each node
        const seen = new Map();
        net.segNode.forEach((n) => seen.set(n, (seen.get(n) || 0) + 1));
        net.termNode.forEach((tn) => tn && tn.forEach((n) => seen.set(n, (seen.get(n) || 0) + 1)));
        // a ground symbol counts as something that meets a part end
        if (net.gnd >= 0) seen.set(net.gnd, (seen.get(net.gnd) || 0) + (cv.__elGnds || []).length);
        // so does a device lead given with D.meterPin
        net.pins.forEach((pn) => pn.node >= 0 && seen.set(pn.node, (seen.get(pn.node) || 0) + 1));
        net.parts.forEach((p, pi) => {
          const e = net.E[pi], tn = net.termNode[pi];
          const own = ['v', 'i', 'vac', 'iac', 'ohms', 'volts', 'amps'].filter((k) => p[k] !== undefined).join(',') || '-';
          rows.push(labelOf(pi).padEnd(26) + ' nodes ' + (tn ? tn.join('-') : 'none').padEnd(7) +
            ' v=' + fmt(e.v).padEnd(10) + ' i=' + fmt(e.i).padEnd(10) + (e.vac || e.iac ? ' vac=' + fmt(e.vac) + ' iac=' + fmt(e.iac) : '') +
            (e.ohms !== undefined ? ' ohms=' + fmt(e.ohms) : '') + '  (given: ' + own + ')');
          if (p.kind === 'meter') return;
          if (!tn) return warns.push('LOOSE ' + labelOf(pi) + ': no wires meet it');
          tn.forEach((n, k) => (seen.get(n) || 0) < 2 && warns.push('LOOSE ' + labelOf(pi) + ' end ' + (k ? 'b' : 'a') + ': no wire meets it'));
          if (e.v === undefined && e.i === undefined) warns.push('NODATA ' + labelOf(pi));
          if (e.v !== undefined) {
            const pot = X.potentials(net, tn[0], pi);
            if (pot.has(tn[1])) {
              const other = -pot.get(tn[1]);
              if (Math.abs(other - e.v) > 0.02 * Math.max(Math.abs(e.v), Math.abs(other)) + 1e-3) warns.push('KVL ' + labelOf(pi) + ': v = ' + fmt(e.v) + ' but the rest of the circuit gives ' + fmt(other));
            }
          }
          if (p.kind === 'resistor' && p.v !== undefined && p.i !== undefined && e.ohms > 0 && isFinite(e.ohms) && Math.abs(p.v - p.i * e.ohms) > 0.02 * Math.abs(p.v) + 1e-6) {
            warns.push('OHM ' + labelOf(pi) + ': v = ' + fmt(p.v) + ' but i × R = ' + fmt(p.i * e.ohms));
          }
        });
        net.pins.forEach((pn, k) => rows.push(('pin #' + k).padEnd(26) + ' node  ' + String(pn.node).padEnd(7) + ' i=' + fmt(pn.i) + (pn.v !== undefined ? '  v=' + fmt(pn.v) : '')));
        const flows = new Map();
        // a lead of a device the meter cannot see: its current flows out of the lead into the node
        net.pins.forEach((pn, k) => {
          if (pn.node < 0) return warns.push('LOOSE pin #' + k + ': no wire meets it');
          const f = flows.get(pn.node) || { sum: 0, max: 0, unknown: 0, parts: [] };
          if (pn.i === undefined) f.unknown++;
          else {
            f.sum += pn.i;
            f.max = Math.max(f.max, Math.abs(pn.i));
          }
          f.parts.push('pin #' + k);
          flows.set(pn.node, f);
        });
        net.parts.forEach((p, pi) => {
          const tn = net.termNode[pi];
          const i = net.E[pi].i;
          // a meter symbol counts only when the sim gave its current
          if (!tn || (p.kind === 'meter' && i === undefined)) return;
          tn.forEach((n, k) => {
            const f = flows.get(n) || { sum: 0, max: 0, unknown: 0, parts: [] };
            if (i === undefined) f.unknown++;
            else {
              f.sum += k === 0 ? -i : i;
              f.max = Math.max(f.max, Math.abs(i));
            }
            f.parts.push(labelOf(pi));
            flows.set(n, f);
          });
        });
        flows.forEach((f, n) => {
          if (f.unknown || f.parts.length < 2 || n === net.gnd) return;
          if (Math.abs(f.sum) > 0.02 * f.max + 1e-9) warns.push('KCL node ' + n + ' (' + f.parts.join(', ') + '): currents in − out = ' + fmt(f.sum));
        });
        out.push({ ci, parts: net.parts.length, nodes: net.nNodes, wires: (cv.__elWires || []).length, anchors: net.anchors.length, pins: net.pins.length, rows, warns });
      });
      inst.destroy();
      host.remove();
      return { out, custom };
    }, [id, params, Number(process.env.WIDTH || 1000), patch]);
    if (res.missing) {
      console.log(id + ': no such sim');
      bad++;
      continue;
    }
    if (!res.out.length && !ids.length) continue;
    shown++;
    const serious = res.out.some((c) => c.warns.some((w) => /^(KVL|OHM|KCL)/.test(w)));
    if (serious) bad++;
    if (quiet && !res.out.some((c) => c.warns.length) && !errors.length) continue;
    console.log('\n' + id + (res.out.length ? '' : res.custom ? ': no probe-able parts (custom drawing)' : ': draws no circuit parts'));
    res.out.forEach((c) => {
      console.log('  canvas ' + (c.ci + 1) + ': ' + c.parts + ' parts, ' + c.nodes + ' nodes, ' + c.wires + ' wires, ' + c.anchors + ' wire potentials' + (c.pins ? ', ' + c.pins + ' pins' : ''));
      if (!quiet) c.rows.forEach((r) => console.log('    ' + r));
      c.warns.forEach((w) => console.log('    ! ' + w));
    });
    errors.forEach((e) => console.log('    page error: ' + e));
  }
  await browser.close();
  console.log('\n' + shown + ' sim(s) checked' + (bad ? ', ' + bad + ' with consistency warnings' : ', all consistent'));
  process.exit(bad ? 1 : 0);
})();
