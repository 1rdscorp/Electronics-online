/* Number systems — lesson: Error-detecting and error-correcting codes (parity, Hamming distance, Hamming
 * (7,4), SEC-DED, checksums, CRC and its shift register). Code words and remainders are computed with
 * EL.num2Kit, the code behind the hamming-74 and crc-lfsr sims. */
(function () {
  'use strict';
  const N = EL.num2Kit;
  const S = EL.dlogic.svg;
  const F = N.fig;
  const code = (s) => '`' + s + '`';

  // the 3-bit cube: code words 000 and 111 of the triple-repetition code are three edges apart
  const cubeSvg = (() => {
    const P = (v) => {
      const a = (v >> 2) & 1;
      const bb = (v >> 1) & 1;
      const c = v & 1;
      return [70 + 150 * c + 70 * a, 226 - 130 * bb - 50 * a];
    };
    let s = S.open(520, 262, 'A cube whose corners are the eight 3-bit words; 000 and 111 are at opposite corners');
    for (let v = 0; v < 8; v++) for (let k = 0; k < 3; k++) {
      const w = v ^ (1 << k);
      if (w > v) {
        const p = P(v);
        const q = P(w);
        s += S.line(p[0], p[1], q[0], q[1], { color: 'var(--c-line)', width: 2 });
      }
    }
    for (let v = 0; v < 8; v++) {
      const p = P(v);
      const cw = v === 0 || v === 7;
      const near0 = [1, 2, 4].includes(v);
      const col = cw ? 'var(--c-accent)' : near0 ? 'var(--c-digital)' : 'var(--c-analog)';
      s += S.rect(p[0] - 24, p[1] - 13, 48, 26, { rx: 8, color: col, width: cw ? 2.4 : 1.4, fill: 'var(--c-bg)' });
      s += S.text(p[0], p[1] + 5, N.bits(v, 3), { anchor: 'middle', size: 13, weight: 700, mono: true, color: col });
    }
    // key: a swatch drawn like the boxes, so it reads the same in every theme
    [
      ['var(--c-accent)', 2.4, 'the two code words'],
      ['var(--c-digital)', 1.4, 'one error away from 000'],
      ['var(--c-analog)', 1.4, 'one error away from 111'],
    ].forEach((k, i) => {
      const y = 210 + 20 * i;
      s += S.rect(326, y - 10, 18, 12, { rx: 4, color: k[0], width: k[1], fill: 'var(--c-bg)' });
      s += S.text(352, y, k[2], { size: 12, color: 'var(--c-ink)', weight: 600 });
    });
    return s + S.close();
  })();

  /* Block parity: a parity bit for every row and every column; one flipped bit fails one row and one column. */
  const blockParitySvg = (() => {
    const rows = ['1011', '0110', '1101', '0011'].map((r) => r.split('').map(Number));
    const bad = [1, 2]; // row and column (from 0) of the bit that flips
    const par = (a) => a.reduce((x, y) => x ^ y, 0);
    const cw = 32;
    const ch = 30;
    const panel = (x0, y0, flip) => {
      const d = rows.map((r) => r.slice());
      const rp = rows.map(par);
      const cp = [0, 1, 2, 3].map((c) => par(rows.map((r) => r[c])));
      const corner = par(rp);
      if (flip) d[bad[0]][bad[1]] ^= 1;
      const px = x0 + 4 * cw + 10;
      const py = y0 + 4 * ch + 10;
      let s = '';
      if (flip) {
        s += F.band(x0 - 5, y0 + bad[0] * ch - 2, 5 * cw + 20, ch + 4, F.BAD, { opacity: 0.12 });
        s += F.band(x0 + bad[1] * cw - 2, y0 - 5, cw + 4, 5 * ch + 20, F.BAD, { opacity: 0.12 });
      }
      d.forEach((r, i) => {
        s += S.cells(x0, y0 + i * ch, r.map(String), {
          w: cw, h: ch, gap: 0, size: 16,
          color: (k) => (flip && i === bad[0] && k === bad[1] ? F.BAD : F.DIG),
          stroke: (k) => (flip && i === bad[0] && k === bad[1] ? F.BAD : null),
          fill: () => 'var(--c-bg)',
        }).svg;
        s += S.cells(px, y0 + i * ch, [String(rp[i])], { w: cw, h: ch, size: 16, color: () => F.ANA, stroke: () => F.ANA }).svg;
        const fail = par(d[i]) !== rp[i];
        s += fail ? F.cross(px + cw + 16, y0 + i * ch + ch / 2, { r: 5 }) : F.tick(px + cw + 16, y0 + i * ch + ch / 2, { r: 4.5, color: F.MUTED, width: 1.8 });
      });
      s += S.cells(x0, py, cp.map(String), { w: cw, h: ch, gap: 0, size: 16, color: () => F.ANA, stroke: () => F.ANA }).svg;
      s += S.cells(px, py, [String(corner)], { w: cw, h: ch, size: 16, color: () => F.ANA, stroke: () => F.ANA }).svg;
      [0, 1, 2, 3].forEach((c) => {
        const fail = par(d.map((r) => r[c])) !== cp[c];
        s += fail ? F.cross(x0 + c * cw + cw / 2, py + ch + 16, { r: 5 }) : F.tick(x0 + c * cw + cw / 2, py + ch + 16, { r: 4.5, color: F.MUTED, width: 1.8 });
      });
      return s;
    };
    let s = S.open(720, 278, 'Block parity. Sixteen data bits in four rows of four, with a parity bit at the end of every row and under every column. Left, as sent: every row and every column holds an even number of 1s. Right: one data bit has flipped. The check of its row, the second, and the check of its column, the third, both fail, and the bit where that row and column cross is the wrong one.');
    s += F.title(40, 22, 'As sent: every row and column is even');
    s += panel(40, 58, false);
    s += F.note(40 + 4 * cw + 10 + cw / 2, 50, 'row parity', { anchor: 'middle', color: F.ANA, weight: 600, size: 12 });
    s += F.note(40 + 5 * cw + 44, 58 + 4 * ch + 30, 'column parity', { color: F.ANA, weight: 600, size: 12 });
    s += F.title(380, 22, 'One bit flips on the way', { color: F.BAD });
    s += panel(380, 58, true);
    s += F.note(380 + 5 * cw + 44, 58 + bad[0] * ch + 12, 'row 2 is odd:', { color: F.BAD, weight: 600 });
    s += F.note(380 + 5 * cw + 44, 58 + bad[0] * ch + 28, 'its check fails', { color: F.BAD, weight: 600 });
    s += F.note(380 + bad[1] * cw + cw / 2, 58 + 5 * ch + 50, 'column 3 is odd: its check fails', { color: F.BAD, weight: 600, anchor: 'middle' });
    s += F.note(380 + 5 * cw + 44, 58 + 3 * ch + 2, 'the bit where the') + F.note(380 + 5 * cw + 44, 58 + 3 * ch + 18, 'two cross is wrong:') + F.note(380 + 5 * cw + 44, 58 + 3 * ch + 34, 'flip it back');
    return s + S.close();
  })();

  /* Hamming distance of the two words in the text: XOR them and count the 1s. */
  const distanceSvg = (() => {
    const a = '10110010';
    const b = '10010111';
    const x = a.split('').map((ch, i) => (ch === b[i] ? '0' : '1'));
    const d = N.hamming(a, b);
    let s = S.open(620, 178, 'The words 1011 0010 and 1001 0111 written one above the other. They differ in three columns, the third, sixth and eighth from the left. Their exclusive OR, 0010 0101, has a 1 in exactly those columns, so the Hamming distance is 3.');
    const x0 = 150;
    const opt = (row) => ({
      w: 32, h: 32, group: 4, gap: 12, size: 16,
      color: (i) => (x[i] === '1' ? F.ACC : row === 2 ? F.MUTED : F.INK),
      stroke: (i) => (x[i] === '1' ? F.ACC : null),
      fill: (i) => (row === 2 && x[i] !== '1' ? 'none' : 'var(--c-panel)'),
    });
    const A = S.cells(x0, 20, a.split(''), opt(0));
    x.forEach((v, i) => v === '1' && (s += F.band(A.cx[i] - 20, 14, 40, 150, F.ACC, { opacity: 0.1 })));
    s += A.svg + S.cells(x0, 62, b.split(''), opt(1)).svg;
    s += S.line(x0 - 6, 106, A.x1 + 6, 106, { color: F.MUTED, width: 1.6 });
    s += S.cells(x0, 118, x, opt(2)).svg;
    s += S.text(x0 - 16, 41, 'word 1', { size: 13, weight: 600, anchor: 'end' }) + S.text(x0 - 16, 83, 'word 2', { size: 13, weight: 600, anchor: 'end' }) + S.text(x0 - 16, 139, 'XOR', { size: 13, weight: 700, anchor: 'end', color: F.ACC });
    s += S.text(A.x1 + 24, 134, 'three 1s:', { size: 13, weight: 600, color: F.ACC }) + S.text(A.x1 + 24, 152, 'distance ' + d, { size: 14.5, weight: 700, color: F.ACC });
    s += F.note(A.x1 + 24, 46, 'they differ in') + F.note(A.x1 + 24, 63, 'the shaded') + F.note(A.x1 + 24, 80, 'columns');
    return s + S.close();
  })();

  /* Hamming (7,4) as three overlapping circles, one per check: a code word, and the same word with one bit flipped. */
  const VENN_DATA = '0110';
  const VENN_FLIP = 6;
  const vennSvg = (() => {
    const sent = N.ham74(VENN_DATA).word;
    const rx = sent.slice();
    rx[VENN_FLIP] ^= 1;
    const dec = N.hamDecode(rx, false);
    const R = 78;
    const panel = (x0, y0, w, flip) => {
      const C = { 1: [x0 + 110, y0 + 122], 2: [x0 + 200, y0 + 122], 4: [x0 + 155, y0 + 200] };
      const P = { 1: [72, 106], 2: [238, 106], 4: [155, 248], 3: [155, 80], 5: [110, 168], 6: [200, 168], 7: [155, 146] };
      let s = '';
      [1, 2, 4].forEach((c) => {
        const fail = flip && dec.checks[c];
        s += '<circle cx="' + C[c][0] + '" cy="' + C[c][1] + '" r="' + R + '" style="fill:' + (fail ? F.BAD : 'none') + ';fill-opacity:.09;stroke:' + (fail ? F.BAD : F.MUTED) + ';stroke-width:' + (fail ? 2.4 : 1.8) + '"/>';
      });
      Object.keys(P).forEach((k) => {
        const p = Number(k);
        const x = x0 + P[k][0];
        const y = y0 + P[k][1];
        const parity = N.HAM_PARITY_POS.includes(p);
        const hit = flip && p === VENN_FLIP;
        const col = hit ? F.BAD : parity ? F.ANA : F.DIG;
        if (hit) s += '<circle cx="' + x + '" cy="' + (y - 3) + '" r="14.5" style="fill:var(--c-bg);stroke:' + F.BAD + ';stroke-width:2"/>';
        s += S.text(x, y + 3, String(w[p]), { size: 19, weight: 700, mono: true, anchor: 'middle', color: col, raw: true });
        s += S.text(x, y + (hit ? 27 : 21), (parity ? 'p_' : 'd_') + p, { size: 14.5, weight: 600, anchor: 'middle', color: col });
      });
      const lab = (c, x, y, anchor) => {
        const fail = flip && dec.checks[c];
        const col = fail ? F.BAD : F.MUTED;
        let t = S.text(x, y, 'check c_' + c, { size: 14.5, weight: 700, anchor, color: fail ? F.BAD : F.INK });
        t += S.text(x, y + 18, flip ? (fail ? 'odd: fails' : 'even: passes') : 'positions ' + [1, 2, 3, 4, 5, 6, 7].filter((q) => N.hamCovers(c, q)).join(', '), { size: 12.5, weight: flip ? 600 : 500, anchor, color: col });
        return t;
      };
      s += lab(1, x0, y0 + 14, 'start') + lab(2, x0 + 310, y0 + 14, 'end') + lab(4, x0 + 232, y0 + 268, 'start');
      return s;
    };
    let s = S.open(760, 362, 'Two drawings of the Hamming (7,4) code as three overlapping circles, one for each check: c1 holds positions 1, 3, 5, 7; c2 holds 2, 3, 6, 7; c4 holds 4, 5, 6, 7. Left: the code word 1100110 for the data 0110; every circle holds an even number of 1s. Right: the same word with bit 6 flipped; circles c2 and c4, the two that contain position 6, now hold an odd number of 1s, and c1 still passes, so the syndrome is 110, which is 6.');
    s += F.title(24, 20, 'As sent: data ' + VENN_DATA + ', code word ' + sent.slice(1).join(''));
    s += panel(24, 34, sent, false);
    s += F.note(24, 350, 'Every circle holds an even number of 1s.');
    s += S.line(382, 12, 382, 350, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += F.title(408, 20, 'Received with bit ' + VENN_FLIP + ' flipped: ' + rx.slice(1).join(''), { color: F.BAD });
    s += panel(408, 34, rx, true);
    s += S.text(408, 350, 'Syndrome c_4c_2c_1 = ' + N.bits(dec.syndrome, 3) + ' = ' + dec.syndrome + ': flip bit ' + dec.syndrome + ' back.', { size: 14.5, weight: 700, color: F.BAD });
    return s + S.close();
  })();

  /* Why SEC-DED needs distance 4: the words between two code words, for the (7,4) code and with overall parity. */
  const secdedSvg = (() => {
    const flips = [2, 5, 7];
    const sent = N.ham74('1101');
    const words = [sent.word.slice()];
    flips.forEach((p) => {
      const w = words[words.length - 1].slice();
      w[p] ^= 1;
      words.push(w);
    });
    const other = N.ham74(N.HAM_DATA_POS.map((p) => words[3][p]).join(''));
    const text = (w) => w.slice(1).join('');
    const dec1 = N.hamDecode(words[1], false);
    const dec2 = N.hamDecode(words[2], false);
    const node = (x, y, kind) => S.circle(x, y, 8, { color: kind === 'code' ? F.ACC : kind === 'bad' ? F.BAD : F.INK, width: 2.2, fill: kind === 'code' ? F.ACC : 'var(--c-bg)' });
    const word = (x, y, str, ref) => F.word(x, y, str, { pitch: 9.4, size: 14, anchor: 'middle', color: (i, ch) => (ch !== ref[i] ? F.BAD : i === 8 ? F.ANA : null) }).svg;
    // curved arrow under the words, from x1 to x2
    const hop = (x1, x2, y, col, dash) => {
      const d = x2 > x1 ? 1 : -1;
      return S.path('M' + (x1 + d * 6) + ',' + y + ' Q' + (x1 + x2) / 2 + ',' + (y + 26) + ' ' + (x2 - d * 10) + ',' + (y + 3), { color: col, width: 2, dash }) + S.head(x2 - d * 6, y, d > 0 ? -0.5 : Math.PI + 0.5, { color: col });
    };
    let s = S.open(720, 330, 'Two chains of words, each one bit flip from the next. Top, the Hamming (7,4) code: the code word 1010101, then 1110101 with one bit flipped, then 1110001 with two bits flipped, then 1110000, which is another code word, three flips away. The decoder moves the one-error word back to the word that was sent, but moves the two-error word on to the wrong code word. Bottom, with the overall parity bit: the two code words are now four flips apart, so the two-error word lies exactly halfway between them; the decoder cannot be fooled and reports a double error.');
    // top: d = 3
    const X1 = [96, 272, 448, 624];
    const y1 = 62;
    s += F.title(24, 20, 'Hamming (7,4): the nearest code words are 3 bits apart', { size: 14.5 });
    s += S.line(X1[0], y1, X1[3], y1, { color: F.INK, width: 2 });
    const W1 = [text(words[0]), text(words[1]), text(words[2]), other.text];
    ['code word sent', '1 bit flipped', '2 bits flipped', 'another code word'].forEach((t, i) => {
      s += node(X1[i], y1, i === 0 || i === 3 ? 'code' : 'plain');
      s += S.text(X1[i], y1 - 16, t, { size: 12.5, weight: 600, anchor: 'middle', color: i === 0 || i === 3 ? F.ACC : F.MUTED });
      s += word(X1[i], y1 + 28, W1[i], W1[0]);
    });
    s += hop(X1[1], X1[0], y1 + 40, F.GOOD);
    s += S.text((X1[0] + X1[1]) / 2, y1 + 78, 'syndrome ' + dec1.syndrome + ': corrected', { size: 12.5, weight: 600, anchor: 'middle', color: F.GOOD });
    s += hop(X1[2], X1[3], y1 + 40, F.BAD);
    s += S.text((X1[2] + X1[3]) / 2, y1 + 78, 'syndrome ' + dec2.syndrome + ': bit ' + dec2.syndrome + ' is flipped too. Wrong word!', { size: 12.5, weight: 600, anchor: 'middle', color: F.BAD });
    // bottom: d = 4 with p0
    const y2 = 226;
    const X2 = [80, 220, 360, 500, 640];
    s += S.line(24, 164, 696, 164, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += F.title(24, 186, 'With the overall parity bit p_0 (the separate last bit): the nearest code words are 4 bits apart', { size: 14.5 });
    s += S.line(X2[0], y2, X2[4], y2, { color: F.INK, width: 2 });
    const W2 = [0, 1, 2, 3].map((i) => text(words[i]) + ' ' + sent.p0).concat([other.text + ' ' + other.p0]);
    const d2 = N.hamDecode(words[2], true, sent.p0);
    ['code word sent', '1 bit flipped', '2 bits flipped', '3 bits flipped', 'another code word'].forEach((t, i) => {
      s += node(X2[i], y2, i === 0 || i === 4 ? 'code' : i === 2 ? 'bad' : 'plain');
      s += S.text(X2[i], y2 - 16, t, { size: 12.5, weight: 600, anchor: 'middle', color: i === 0 || i === 4 ? F.ACC : i === 2 ? F.BAD : F.MUTED });
      s += word(X2[i], y2 + 28, W2[i], W2[0]);
    });
    s += hop(X2[1], X2[0], y2 + 40, F.GOOD);
    s += S.text((X2[0] + X2[1]) / 2, y2 + 78, 'corrected', { size: 12.5, weight: 600, anchor: 'middle', color: F.GOOD });
    s += F.note((X2[3] + X2[4]) / 2, y2 + 60, 'three or more errors', { anchor: 'middle' }) + F.note((X2[3] + X2[4]) / 2, y2 + 77, 'can still fool it', { anchor: 'middle' });
    if (d2.verdict === 'double') {
      s += S.text(X2[2], y2 + 54, 'halfway: 2 flips from both', { size: 12.5, weight: 600, anchor: 'middle', color: F.BAD });
      s += S.text(X2[2], y2 + 71, 'syndrome ' + d2.syndrome + ', overall parity passes:', { size: 12.5, weight: 600, anchor: 'middle', color: F.BAD });
      s += S.text(X2[2], y2 + 88, 'double error, reported', { size: 12.5, weight: 700, anchor: 'middle', color: F.BAD });
    }
    return s + S.close();
  })();

  /* The checksum example as frames of bytes: what the receiver's sum catches and what it misses. */
  const checksumSvg = (() => {
    const data = [0x47, 0x9c, 0x21];
    const hx = (v, n) => v.toString(16).toUpperCase().padStart(n || 2, '0');
    const sum = data.reduce((a, b) => a + b, 0);
    const check = (0x100 - (sum & 0xff)) & 0xff;
    const frames = [
      { label: 'As sent', bytes: data.concat([check]), hot: [] },
      { label: 'One byte damaged', bytes: [data[0], data[1] ^ 1, data[2], check], hot: [1] },
      { label: 'Two bytes swapped', bytes: [data[1], data[0], data[2], check], hot: [0, 1] },
    ];
    let s = S.open(740, 250, 'The checksum example. The sender adds the bytes 47, 9C and 21 (hexadecimal) to get 104, keeps the low byte 04 and appends the check byte FC. Three received frames follow. As sent: the four bytes add up to 200, low byte 00, accepted. With 9C damaged to 9D: the sum is 201, low byte 01, so the error is detected. With the first two bytes swapped: the sum is still 200, low byte 00, so the error is missed.');
    s += F.title(24, 22, 'Sender');
    s += S.text(172, 22, data.map((v) => hx(v)).join(' + ') + ' = ' + hx(sum, 3), { size: 14, weight: 600, mono: true, raw: true });
    s += F.note(346, 22, 'keep the low byte ' + hx(sum & 0xff) + ', send its two’s complement');
    s += S.text(654, 22, hx(check), { size: 14, weight: 700, mono: true, color: F.ANA, raw: true });
    s += S.line(24, 38, 716, 38, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += F.title(24, 62, 'Receiver') + F.note(172, 62, 'frame') + F.note(398, 62, 'sum of all four bytes') + F.note(598, 62, 'low byte');
    frames.forEach((f, k) => {
      const y = 76 + k * 56;
      const total = f.bytes.reduce((a, b) => a + b, 0);
      const low = total & 0xff;
      const ok = low === 0;
      const wrong = f.hot.length > 0;
      s += S.text(24, y + 23, f.label, { size: 13, weight: 600 });
      s += S.cells(172, y, f.bytes.map((v) => hx(v)), {
        w: 46, h: 36, gap: 0, size: 15,
        color: (i) => (f.hot.includes(i) ? F.BAD : i === 3 ? F.ANA : F.INK),
        stroke: (i) => (f.hot.includes(i) ? F.BAD : i === 3 ? F.ANA : null),
      }).svg;
      s += S.arrow(366, y + 18, 390, y + 18, { color: F.MUTED });
      s += S.text(398, y + 23, f.bytes.map((v) => hx(v)).join(' + ') + ' = ' + hx(total, 3), { size: 13, weight: 600, mono: true, raw: true });
      const col = ok ? (wrong ? 'var(--c-warn)' : F.GOOD) : F.BAD;
      s += S.cells(598, y, [hx(low)], { w: 46, h: 36, size: 15, color: () => col, stroke: () => col }).svg;
      s += S.text(656, y + 16, ok ? (wrong ? 'looks fine:' : 'no error') : 'not 00:', { size: 12.5, weight: 700, color: col });
      s += S.text(656, y + 32, ok ? (wrong ? 'missed!' : 'seen') : 'detected', { size: 12.5, weight: 700, color: col });
    });
    s += F.note(172, 242, 'Check byte in orange; the bytes that changed on the way in red.');
    return s + S.close();
  })();

  // CRC long division of 110101 by 1011, from the kit
  const crcEx = N.crc('110101', '1011');
  const crcRows = (() => {
    const L = crcEx.dividend.length;
    const rows = [['start', code(crcEx.dividend), 'message 110101 with r = 3 zeros appended']];
    let prev = crcEx.dividend;
    crcEx.rows.forEach((r, i) => {
      const gRow = '·'.repeat(r.at) + crcEx.gen + '·'.repeat(L - r.at - crcEx.gen.length);
      const skipped = r.at - (i ? crcEx.rows[i - 1].at + 1 : 0);
      rows.push(['⊕ G', code(gRow), 'leading 1 at bit ' + r.at + (skipped > 0 ? ' (the bits before it are already 0: just shift)' : '')]);
      rows.push(['=', code(r.after), '']);
      prev = r.after;
    });
    void prev;
    rows.push(['remainder', code(crcEx.remainder), 'the last r = 3 bits: the CRC']);
    return rows;
  })();

  /* The CRC exchange in bits: sender appends the remainder, receiver divides the whole word. */
  const crcFrameSvg = (() => {
    const g = crcEx.gen;
    const r = crcEx.r;
    const msg = crcEx.msg;
    const sent = crcEx.codeword;
    const hit = 3; // index of the bit that is flipped in the last row
    const damaged = sent.split('').map((b, i) => (i === hit ? String(1 - Number(b)) : b)).join('');
    const cw = 26;
    const x0 = 184;
    const rx = 526;
    const row = (y, label, sub, bits, o) => {
      let t = S.text(24, y + 17, label, { size: 13, weight: 700 });
      if (sub) t += F.note(24, y + 33, sub, { size: 12 });
      t += S.cells(x0, y, bits.split(''), {
        w: cw, h: 30, gap: 0, size: 15,
        color: (i) => (o.hit === i ? F.BAD : i >= msg.length ? (o.zeros ? F.MUTED : F.ACC) : F.INK),
        stroke: (i) => (o.hit === i ? F.BAD : i >= msg.length && !o.zeros ? F.ACC : null),
        dash: (i) => o.zeros && i >= msg.length,
        fill: (i) => (o.zeros && i >= msg.length ? 'none' : 'var(--c-panel)'),
      }).svg;
      if (o.rem) {
        t += S.arrow(x0 + bits.length * cw + 12, y + 15, rx - 12, y + 15, { color: F.MUTED });
        t += S.text((x0 + bits.length * cw + rx) / 2, y + 9, '÷ ' + g, { size: 12.5, weight: 600, mono: true, anchor: 'middle', color: F.MUTED, raw: true });
        t += S.cells(rx, y, o.rem.split(''), { w: cw, h: 30, gap: 0, size: 15, color: () => o.remCol, stroke: () => o.remCol }).svg;
        t += S.text(rx + r * cw + 12, y + 20, o.verdict, { size: 12.5, weight: 700, color: o.remCol });
      }
      return t;
    };
    let s = S.open(720, 262, 'A CRC exchange with the generator 1011. The sender appends three zeros to the message 110101 and divides modulo 2: the remainder is 111. It sends 110101 followed by 111. The receiver divides the nine bits it gets by 1011: the remainder 000 means no error was seen. If one bit is flipped on the way, the remainder is no longer 000 and the frame is rejected.');
    s += F.note(x0 + (msg.length * cw) / 2, 20, 'message', { anchor: 'middle', weight: 600 }) + F.note(x0 + msg.length * cw + (r * cw) / 2, 20, 'r = ' + r + ' bits', { anchor: 'middle', weight: 600 }) + F.note(rx + (r * cw) / 2, 20, 'remainder', { anchor: 'middle', weight: 600 });
    s += row(30, 'Sender divides', 'message with zeros', crcEx.dividend, { zeros: true, rem: crcEx.remainder, remCol: F.ACC, verdict: 'the CRC' });
    s += row(86, 'Sent', 'zeros replaced by the CRC', sent, {});
    s += S.path('M' + (rx + (r * cw) / 2) + ',62 V101 H' + (x0 + sent.length * cw + 12), { color: F.ACC, width: 1.8 }) + S.head(x0 + sent.length * cw + 6, 101, Math.PI, { color: F.ACC });
    s += S.line(24, 136, 696, 136, { color: F.LINE, width: 1.4, dash: '4 4' });
    s += row(150, 'Receiver divides', 'the frame as sent', sent, { rem: N.mod2rem(sent, g), remCol: F.GOOD, verdict: 'no error seen' });
    s += row(206, 'Receiver divides', 'one bit flipped on the way', damaged, { hit, rem: N.mod2rem(damaged, g), remCol: F.BAD, verdict: 'not 000: reject' });
    return s + S.close();
  })();

  EL.lesson({
    id: 'error-correcting-codes',
    subcategory: 'numbers',
    title: 'Error-detecting and error-correcting codes',
    summary: 'Why bits flip, Hamming distance, the Hamming (7,4) code and its syndrome, SEC-DED for ECC memory, checksums, and cyclic redundancy checks computed by long division and by a shift register.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Explain why bits get corrupted and the difference between detecting and correcting an error',
      'Find the Hamming distance between words and say how many errors a code can detect or correct from its minimum distance',
      'Encode a Hamming (7,4) word, use the syndrome to correct a single error, and extend it to SEC-DED',
      'Compute a checksum and a CRC by modulo-2 division, and describe the shift-register circuit that computes a CRC',
      'Name the codes that protect memory, storage, networks and QR codes',
    ],
    references: [
      { book: 'maini', where: 'Chapter 2, section 2.6 Error Detection and Correction Codes (2.6.1 Parity Code, 2.6.2 Repetition Code, 2.6.3 Cyclic Redundancy Check Code, 2.6.4 Hamming Code)' },
      { book: 'sarkar', where: 'Chapter 4, section 4.11 Error Detection and Correction Codes (4.11.1 parity check, 4.11.2 block parity, 4.11.3 Hamming code, 4.11.4 checksum method, 4.11.5 cyclic redundancy code)' },
      { book: 'kleitz', where: 'Chapter 6, section 6-3 Parity Generator/Checker' },
      { book: 'mano', where: 'Chapter 1, section 1-6 Alphanumeric Codes (the parity bit); Chapter 2, section 2-6 Exclusive-OR Operator and Gates (parity generation and checking)' },
    ],
    tags: ['error detection', 'error correction', 'parity', 'Hamming distance', 'Hamming code', 'syndrome', 'SEC-DED', 'ECC memory', 'checksum', 'CRC', 'LFSR'],
    blocks: [
      {
        type: 'text',
        md:
          'Every stored or transmitted bit can be wrong. Noise on a cable pushes a voltage across the threshold; a charged particle from space or from the chip package upsets a memory cell; a scratch hides a pit on a disc; a flash cell slowly leaks its charge. Errors are rare, but a computer moves billions of bits a second, so rare is not rare enough.\n\n' +
          'The cure is **redundancy**: send a few extra check bits computed from the data. The receiver recomputes them and compares. There are two ways to use them:\n\n' +
          '* **Detect and ask again.** A network card that finds a damaged frame simply drops it and the data is sent again. Cheap: a few check bits catch almost every error.\n' +
          '* **Correct on the spot.** Memory, disks, deep-space probes and QR codes cannot ask again — the original is gone, or too far away. An [[Error-correcting code|error-correcting code]] carries enough redundancy to work out *which* bits are wrong and flip them back.',
      },
      { type: 'text', md: '## Parity, and why it is not enough' },
      {
        type: 'text',
        md:
          'The simplest check is one [[Parity bit|parity bit]] that makes the number of 1s even (or odd) — see [Digital codes](#lesson-digital-codes). It catches any **odd** number of flipped bits, misses any even number, and cannot say *which* bit flipped. A parity generator is just a tree of XOR gates; ICs such as the 74280 compute 9-bit parity for a byte bus.\n\n' +
          'Two simple ways to go further: **block parity** arranges the data in rows and columns with a parity bit for each; a single error makes one row check and one column check fail, and their crossing is the bad bit. A **repetition code** sends every bit three times and lets the receiver take a majority vote: it corrects any single error, at the price of tripling the data. Better codes get the same power far more cheaply. To compare them we need a way to measure how different two words are.',
      },
      { type: 'figure', svg: blockParitySvg, caption: 'Block parity on sixteen data bits. A single flipped bit makes exactly one row check and one column check fail, and the two failures point at it like the coordinates of a map square.' },
      { type: 'text', md: '## Hamming distance' },
      {
        type: 'text',
        md:
          'The [[Hamming distance]] between two words of equal length is the number of positions in which they differ: XOR them and count the 1s. `1011 0010` and `1001 0111` differ in three places (XOR = `0010 0101`), so their distance is 3.',
      },
      { type: 'figure', svg: distanceSvg, caption: 'Hamming distance by XOR: the result has a 1 wherever the two words disagree, so counting its 1s counts the differences.' },
      {
        type: 'text',
        md:
          'A code is a chosen set of valid words, the **code words**. Its **minimum distance** $d_{min}$ is the smallest distance between any two of them. That one number says what the code can do: an error pattern that flips fewer than $d_{min}$ bits can never turn one code word into another, so it is always noticed; and if fewer than half of $d_{min}$ bits flip, the damaged word is still closer to the code word that was sent than to any other, so the receiver can pick the nearest one.',
      },
      {
        type: 'formula',
        tex: 's = d_{min} - 1, \\quad t = \\left\\lfloor \\frac{d_{min} - 1}{2} \\right\\rfloor',
        caption: 'Errors a code can always detect (s, when it only detects) or always correct (t)',
        where: [
          ['d_{min}', 'the minimum Hamming distance between any two code words'],
          ['s', 'number of bit errors that are always detected, if the code is used for detection only'],
          ['t', 'number of bit errors that can always be corrected'],
        ],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Detect or correct: not both to the full',
        md: 'The two numbers are alternatives. A decoder that corrects moves every word within $t$ bits of a code word onto it, so a heavier error that lands there is “corrected” into the **wrong** code word instead of being reported. To correct $t$ errors and still detect up to $s$ errors (with $s \\ge t$) in the same decoder, the code needs $d_{min} \\ge t + s + 1$. With $d_{min} = 3$ that allows *correct 1* **or** *detect 2*; with $d_{min} = 4$ it allows *correct 1 and detect 2* together, which is exactly what SEC-DED does below.',
      },
      { type: 'figure', svg: cubeSvg, caption: 'The eight 3-bit words on the corners of a cube: neighbors along an edge differ in one bit. The repetition code uses only 000 and 111, which are three edges apart ($d_{min} = 3$). A single error moves the word one edge, and it is still nearer the word that was sent: correct to the nearest code word.' },
      {
        type: 'table',
        head: ['Code', 'Check bits for 4 data bits', '$d_{min}$', 'Always detects', 'Always corrects'],
        rows: [
          ['Single parity bit', '1', '2', '1 error', 'none'],
          ['Repetition ×3', '8', '3', '2 errors (if not correcting)', '1 error'],
          ['Hamming (7,4)', '3', '3', '2 errors (if not correcting)', '1 error'],
          ['Hamming + overall parity (SEC-DED)', '4', '4', '2 errors while correcting 1', '1 error'],
        ],
        caption: 'Minimum distance and power of the codes in this lesson. Hamming (7,4) corrects single errors with 3 check bits where the repetition code needs 8.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A code has minimum distance 4. Which is true?',
          choices: ['It can correct 1 error and, in the same decoder, still detect 2 errors', 'It can correct 2 errors', 'It can always detect 4 errors', 'It can only detect errors, never correct them'],
          answer: 0,
          explain: '$t = \\lfloor 3/2 \\rfloor = 1$ error can be corrected, and because $d_{min} = 4 \\ge 1 + 2 + 1$ a double error is still told apart from a single one. Used for detection only, the code catches up to $d_{min} - 1 = 3$ errors; four errors can turn one code word into another. Correcting 2 errors needs $d_{min} \\ge 5$.',
        },
      },
      { type: 'text', md: '## The Hamming (7,4) code' },
      {
        type: 'text',
        md:
          'Richard Hamming’s idea was to use several parity bits, each checking an overlapping group of positions, arranged so that the pattern of failed checks spells out *where* the error is. Number the seven positions 1 to 7 and write each number in binary:\n\n' +
          '* The **check bits** go in the positions that are powers of two: 1, 2 and 4. The 4 data bits fill positions 3, 5, 6 and 7.\n' +
          '* Check bit $p_1$ makes the positions whose number has **bit 0** set (1, 3, 5, 7) even; $p_2$ covers positions with **bit 1** set (2, 3, 6, 7); $p_4$ covers positions with **bit 2** set (4, 5, 6, 7).\n\n' +
          'At the receiver, recompute the three checks over the received word. Each failed check gives a 1. Written as $c_4c_2c_1$ they form the [[Syndrome|syndrome]]: 0 means no error, and any other value **is the binary position of the flipped bit**, because a bit in position $k$ belongs to exactly the checks that match the 1s of $k$ in binary.',
      },
      {
        type: 'table',
        head: ['Position', '1', '2', '3', '4', '5', '6', '7'],
        rows: [
          ['In binary', '`001`', '`010`', '`011`', '`100`', '`101`', '`110`', '`111`'],
          ['Holds', '$p_1$', '$p_2$', '$d_3$', '$p_4$', '$d_5$', '$d_6$', '$d_7$'],
          ['Checked by $c_1$', '✓', '', '✓', '', '✓', '', '✓'],
          ['Checked by $c_2$', '', '✓', '✓', '', '', '✓', '✓'],
          ['Checked by $c_4$', '', '', '', '✓', '✓', '✓', '✓'],
        ],
        caption: 'Which check covers which position: exactly where the position number has a 1 in binary. The 4-bit data word $d_3d_5d_6d_7$ is written left to right.',
      },
      { type: 'figure', svg: vennSvg, caption: 'The same code drawn as three circles, one per check. Left: the data ' + VENN_DATA + ' is encoded as `' + N.ham74(VENN_DATA).text + '`, and every circle holds an even number of 1s. Right: bit ' + VENN_FLIP + ' flips, and exactly the circles that contain it go odd. Every position lies in a different set of circles, so the failed checks name the position.' },
      {
        type: 'example',
        title: 'Encode 1101, damage it, repair it',
        problem: 'Encode the data word 1101 with the Hamming (7,4) code. The bit in position 5 flips on the way. Find the syndrome and the corrected data.',
        steps: [
          'Place the data: $d_3 = 1$, $d_5 = 1$, $d_6 = 0$, $d_7 = 1$.',
          '$p_1 = d_3 \\oplus d_5 \\oplus d_7 = 1 \\oplus 1 \\oplus 1 = 1$; $p_2 = d_3 \\oplus d_6 \\oplus d_7 = 1 \\oplus 0 \\oplus 1 = 0$; $p_4 = d_5 \\oplus d_6 \\oplus d_7 = 1 \\oplus 0 \\oplus 1 = 0$.',
          'Code word, positions 1 to 7: ' + code(N.ham74('1101').text) + '.',
          'Received with bit 5 flipped: `1010001`.',
          '$c_1$ = bits 1, 3, 5, 7 = 1 ⊕ 1 ⊕ 0 ⊕ 1 = 1 (fails). $c_2$ = bits 2, 3, 6, 7 = 0 ⊕ 1 ⊕ 0 ⊕ 1 = 0 (passes). $c_4$ = bits 4, 5, 6, 7 = 0 ⊕ 0 ⊕ 0 ⊕ 1 = 1 (fails).',
          'Syndrome $c_4c_2c_1$ = `101` = 5: flip bit 5 back → `1010101`, data 1101. ✓',
        ],
        answer: 'Code word `1010101`; syndrome `101` = 5; corrected data 1101',
      },
      {
        type: 'sim',
        id: 'hamming-74',
        params: { data: '1101', secded: false, flip: [] },
        caption: 'Click a received bit to flip it and watch the checks: the failed ones spell its position. Then flip two bits: the (7,4) decoder “corrects” the wrong bit. Switch on SEC-DED and repeat.',
      },
      {
        type: 'formula',
        tex: '2^{r} \\ge m + r + 1',
        caption: 'Check bits needed by a single-error-correcting Hamming code',
        where: [
          ['m', 'number of data bits'],
          ['r', 'number of check bits'],
          ['m + r + 1', 'the syndrome must name every one of the $m + r$ positions, plus “no error”'],
        ],
      },
      {
        type: 'text',
        md: 'So 3 check bits protect 4 data bits (7,4), 4 protect up to 11 (15,11), 5 up to 26, 6 up to 57 and 7 up to 120. The overhead shrinks as the word grows: a 64-bit memory word needs only 7 check bits.',
      },
      {
        type: 'check',
        question: {
          type: 'text',
          q: 'A Hamming (7,4) receiver gets `0110111` (positions 1 to 7). What is the syndrome $c_4c_2c_1$? (Three bits.)',
          answer: ['101'],
          explain: '$c_1$ = bits 1, 3, 5, 7 = 0 ⊕ 1 ⊕ 1 ⊕ 1 = 1; $c_2$ = bits 2, 3, 6, 7 = 1 ⊕ 1 ⊕ 1 ⊕ 1 = 0; $c_4$ = bits 4, 5, 6, 7 = 0 ⊕ 1 ⊕ 1 ⊕ 1 = 1. Syndrome **101** = 5: bit 5 is wrong, and the sent word was `0110011`.',
        },
      },
      { type: 'text', md: '## SEC-DED: correct one, detect two' },
      {
        type: 'text',
        md:
          'A (7,4) decoder trusts the syndrome blindly. If **two** bits flip, the syndrome is not zero, it points at some third position, and the decoder flips a good bit: three bits are now wrong. Adding one more parity bit, $p_0$, over the whole word raises the minimum distance to 4. The decoder now looks at both the syndrome and this overall check:',
      },
      { type: 'figure', svg: secdedSvg, caption: 'Why one more bit is enough. In the (7,4) code a word with two errors is only one flip away from another code word, so the decoder “corrects” it to that one. With code words four flips apart, a two-error word sits halfway between two code words: the decoder can tell that it is not a single error, and reports it.' },
      {
        type: 'table',
        head: ['Syndrome', 'Overall parity check', 'Diagnosis', 'Action'],
        rows: [
          ['0', 'passes', 'no error', 'use the data'],
          ['not 0', 'fails', 'single error at the syndrome position', 'flip that bit'],
          ['0', 'fails', 'single error in $p_0$ itself', 'data is fine'],
          ['not 0', 'passes', 'double error', 'report it: not correctable'],
        ],
        caption: 'The SEC-DED decision table: single error correction, double error detection.',
      },
      {
        type: 'text',
        md: '[[SEC-DED]] is what **ECC memory** uses: each 64-bit word is stored with 8 check bits (7 Hamming bits plus overall parity), which is why ECC memory modules are 72 bits wide. The memory controller corrects single-bit upsets silently, logs them, and stops the machine on a double error rather than let it compute with bad data. Background on the memory itself is in [SRAM and DRAM](#lesson-sram-dram).',
      },
      { type: 'text', md: '## Checksums' },
      {
        type: 'text',
        md:
          'A [[Checksum|checksum]] treats the data as numbers and adds them up. The sender appends the sum, or more often its negative so that everything adds to zero; the receiver adds every word including the check and expects zero. It is quick in software and catches most random errors, but it is blind to some simple ones: swapping two bytes does not change their sum, and two errors that cancel slip through.\n\n' +
          'Example with 8-bit words: the bytes `47`, `9C` and `21` (hex) add up to `104`. Keep the low byte, `04`; the check byte is its two’s complement, `100` − `04` = `FC`. The receiver adds `47` + `9C` + `21` + `FC` = `200`, whose low byte is `00`: no error seen. The Internet checksum used in IP, TCP and UDP headers works on 16-bit words with **one’s complement** addition (the carry out of the top bit is added back in), described in [Binary arithmetic and two’s complement](#lesson-signed-numbers).',
      },
      { type: 'figure', svg: checksumSvg, caption: 'The example as frames. A damaged byte changes the sum, so the low byte is no longer 00. Swapping two bytes leaves the sum unchanged, and the checksum does not notice.' },
      {
        type: 'keys',
        title: 'An 8-bit checksum on the calculator',
        caption: 'Start each hex byte with 0x and read HEX on the line under the result. Add the bytes, keep the low two digits, then subtract them from 100 (hex) for the check byte.',
        calc: [
          { hex: '47+9C+21', label: 'Sum of the bytes 47, 9C and 21' },
          { hex: '100-4', label: 'Check byte: 100 − 04 (the low byte of the sum)' },
        ],
      },
      { type: 'text', md: '## Cyclic redundancy check (CRC)' },
      {
        type: 'text',
        md:
          'A [[Cyclic redundancy check|cyclic redundancy check]] is the workhorse of networks and storage. It treats the bits of the message as the coefficients of a polynomial — `110101` is $x^{5} + x^{4} + x^{2} + 1$ — and divides it by a fixed [[Generator polynomial|generator polynomial]] $G(x)$ of degree $r$, using **modulo-2 arithmetic**: there are no carries or borrows, so adding and subtracting are both XOR.\n\n' +
          'The sender appends $r$ zeros to the message, divides, and replaces the zeros by the $r$-bit **remainder**: that is the CRC. The transmitted word is then an exact multiple of $G(x)$. The receiver divides the whole received word by $G(x)$; a remainder of zero means no error was detected.',
      },
      {
        type: 'formula',
        tex: 'T(x) = M(x)\\,x^{r} + R(x), \\quad R(x) = \\left(M(x)\\,x^{r}\\right) \\;\\mathrm{mod}\\; G(x)',
        caption: 'Building a CRC code word',
        where: [
          ['M(x)', 'the message as a polynomial'],
          ['G(x)', 'the generator polynomial, of degree r'],
          ['R(x)', 'the remainder: the r CRC bits'],
          ['T(x)', 'the transmitted word, divisible by G(x)'],
        ],
      },
      {
        type: 'table',
        head: ['Step', 'Bits', 'Note'],
        rows: crcRows,
        caption: 'Modulo-2 long division of `110101` by G = `1011` ($x^{3} + x + 1$). At each leading 1, XOR the generator underneath; zeros are skipped. The code word sent is ' + code(crcEx.codeword) + '.',
      },
      { type: 'figure', svg: crcFrameSvg, caption: 'The whole exchange. The sender’s remainder takes the place of the appended zeros, which makes the transmitted word an exact multiple of the generator. The receiver repeats the division on everything it gets: any remainder other than 000 means the frame was damaged.' },
      {
        type: 'text',
        md:
          'In hardware, this division needs no divider at all: an $r$-bit shift register with a few XOR gates does it, one message bit per clock. The register holds the current $r$-bit window of the long division. When the bit leaving the top stage is 1, the generator is “subtracted” by feeding that bit back into XOR gates placed wherever $G(x)$ has a 1. It is a close relative of the [[LFSR]] used to make pseudo-random sequences, which is why CRC circuits run at the full line rate of a network port.',
      },
      {
        type: 'sim',
        id: 'crc-lfsr',
        params: { gen: '1011', message: '110101', mode: 'sender' },
        caption: 'The same division as the table, clocked bit by bit: the shaded window in the long division and the shift register always hold the same bits. Then switch to Receiver, flip a bit or two and divide again. To see a CRC miss an error, keep G = `1011` and flip the 1st and the 8th received bit: two errors exactly seven places apart are a multiple of this small generator, so the remainder stays 000.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'What a CRC catches',
        md: 'With a well-chosen generator of degree $r$, a CRC detects every single-bit error, every error burst no longer than $r$ bits, every odd number of errors when $(x + 1)$ is a factor of $G(x)$, every double error in a frame shorter than the generator’s cycle length ($2^{r} - 1$ bits at best), and all but about one in $2^{r}$ of the remaining error patterns. CRC-32, used for every Ethernet frame and in ZIP and PNG files, misses about one random error pattern in four billion. A CRC only **detects**: correction is left to retransmission or to stronger codes.',
      },
      {
        type: 'table',
        head: ['Name', 'Generator polynomial', 'Hex (top term left out)', 'Used in'],
        rows: [
          ['CRC-5-USB', '$x^{5} + x^{2} + 1$', '`0x05`', 'USB token packets'],
          ['CRC-8', '$x^{8} + x^{2} + x + 1$', '`0x07`', 'ATM cell headers, SMBus'],
          ['CRC-16-CCITT', '$x^{16} + x^{12} + x^{5} + 1$', '`0x1021`', 'X.25, HDLC, Bluetooth'],
          ['CRC-16-IBM', '$x^{16} + x^{15} + x^{2} + 1$', '`0x8005`', 'Modbus, USB data packets'],
          ['CRC-32', '$x^{32} + x^{26} + x^{23} + \\ldots + x + 1$', '`0x04C11DB7`', 'Ethernet, ZIP, PNG'],
        ],
        caption: 'Some standard generators. The hex form lists the coefficients below the top term, which is always 1 and is left out: `0x1021` = `0001 0000 0010 0001` has 1s at $x^{12}$, $x^{5}$ and $x^{0}$. The small generators of the stepper are written out in full instead: `1011` is $x^{3} + x + 1$ with its top term.',
      },
      { type: 'text', md: '## Where these codes work' },
      {
        type: 'table',
        head: ['Where', 'Code', 'What happens on an error'],
        rows: [
          ['Serial links, simple memories', 'parity bit', 'detected (odd numbers of errors only)'],
          ['ECC server memory (DRAM)', 'SEC-DED Hamming-type code, 8 check bits per 64', 'single errors corrected, double errors reported'],
          ['Ethernet frames, USB packets', 'CRC-32 (Ethernet), CRC-5 and CRC-16 (USB)', 'frame dropped and sent again'],
          ['IP, TCP and UDP headers', '16-bit one’s complement checksum', 'packet dropped'],
          ['Flash SSDs, hard disks, CDs', 'BCH, LDPC and Reed–Solomon codes', 'many errors per block corrected'],
          ['QR codes', 'Reed–Solomon, four levels (about 7 %, 15 %, 25 %, 30 % of the symbol recoverable)', 'a dirty or torn code still scans'],
        ],
        caption: 'Detection where a retry is cheap, correction where it is impossible.',
      },
      {
        type: 'keypoints',
        items: [
          'Check bits computed from the data let the receiver **detect** errors (and ask again) or **correct** them (when it cannot ask again).',
          'The Hamming distance is the number of differing bits; a code with minimum distance $d_{min}$ detects $d_{min} - 1$ errors (when it only detects) or corrects $\\lfloor (d_{min} - 1)/2 \\rfloor$.',
          'Hamming (7,4): check bits at positions 1, 2, 4, each covering the positions with that bit set in binary; the syndrome $c_4c_2c_1$ is the position of a single error.',
          'SEC-DED adds an overall parity bit ($d_{min} = 4$): single errors are corrected, double errors detected. ECC memory stores 64 data bits with 8 check bits.',
          'A checksum adds the data words; it is simple but misses swapped words.',
          'A CRC is the remainder of modulo-2 division by a generator polynomial; a shift register with XOR feedback computes it one bit per clock, and the receiver expects a remainder of zero.',
        ],
      },
    ],
    quiz: [
      {
        type: 'numeric',
        q: 'A code has a minimum Hamming distance of 5. How many bit errors per word can it always **correct**?',
        answer: 2,
        tolerance: 0,
        calc: { expr: '(5-1)/2', round: 'down', label: '⌊(d − 1)/2⌋' },
        explain: '$t = \\lfloor (5 - 1)/2 \\rfloor = 2$. It could instead detect up to 4 errors if used for detection only.',
      },
      {
        type: 'text',
        q: 'Encode the data word **0110** ($d_3d_5d_6d_7$) with the Hamming (7,4) code. Give the 7-bit code word, positions 1 to 7.',
        answer: [N.ham74('0110').text],
        explain: '$p_1 = d_3 \\oplus d_5 \\oplus d_7 = 0 \\oplus 1 \\oplus 0 = 1$, $p_2 = d_3 \\oplus d_6 \\oplus d_7 = 0 \\oplus 1 \\oplus 0 = 1$, $p_4 = d_5 \\oplus d_6 \\oplus d_7 = 1 \\oplus 1 \\oplus 0 = 0$. Positions 1–7: 1, 1, 0, 0, 1, 1, 0 → **`' + N.ham74('0110').text + '`**.',
      },
      {
        type: 'numeric',
        q: 'A Hamming (7,4) decoder finds that checks $c_4$ and $c_1$ fail and $c_2$ passes. Which bit position does it flip?',
        answer: 5,
        tolerance: 0,
        calc: { expr: '4+1', label: 'Add the weights of the failed checks' },
        explain: 'Syndrome $c_4c_2c_1$ = `101` = 4 + 1 = **5**.',
      },
      {
        type: 'numeric',
        q: 'How many check bits does a single-error-correcting Hamming code need for **32** data bits?',
        answer: 6,
        tolerance: 0,
        calc: { expr: 'log(32+6+1)/log(2)', round: 'up', label: 'With r = 6: is 2ʳ ≥ m + r + 1 = 39? log₂ 39 → round up' },
        explain: '$2^{5} = 32 < 32 + 5 + 1 = 38$, so 5 is not enough; $2^{6} = 64 \\ge 32 + 6 + 1 = 39$. **6** check bits (7 with SEC-DED).',
      },
      {
        type: 'mcq',
        q: 'A SEC-DED decoder finds a syndrome that is **not zero** while the overall parity check **passes**. What does it conclude?',
        choices: ['Two bits are wrong: report an uncorrectable error', 'One bit is wrong: flip it', 'Only the overall parity bit is wrong', 'No error'],
        answer: 0,
        explain: 'A single error always makes the overall check fail. A non-zero syndrome with a passing overall check means an even number of errors — two — which cannot be corrected.',
      },
      {
        type: 'text',
        q: 'Find the CRC of the message `1001` with the generator `1011` ($x^{3} + x + 1$). Give the 3-bit remainder.',
        answer: [N.crc('1001', '1011').remainder],
        explain: 'Append three zeros: `1001000`. XOR `1011` under the first 1 → `0010000`; XOR `1011` under the next 1 (bit 2) → `0000110`. Remainder **`' + N.crc('1001', '1011').remainder + '`**; the code word is `' + N.crc('1001', '1011').codeword + '`.',
      },
      {
        type: 'tf',
        q: 'A receiver that finds a CRC remainder of zero can be certain that the frame has no errors.',
        answer: false,
        explain: 'An error pattern that is itself a multiple of the generator leaves the remainder at zero. With good generators this is very rare (about one in $2^{r}$ random patterns), but not impossible.',
      },
      {
        type: 'multi',
        q: 'Which of these can **correct** errors, not only detect them? Select all that apply.',
        choices: ['Hamming (7,4) code', 'Triple repetition code', 'A single parity bit', 'CRC-32', 'An 8-bit checksum'],
        answer: [0, 1],
        explain: 'Hamming (7,4) and the repetition code have $d_{min} = 3$ and correct one error. Parity ($d_{min} = 2$), checksums and CRCs are used to detect errors; the fix is to send the data again.',
      },
      {
        type: 'match',
        q: 'Match each use with the code it relies on.',
        pairs: [
          ['ECC server memory', 'SEC-DED Hamming code'],
          ['Ethernet frame check', 'CRC-32'],
          ['QR code', 'Reed–Solomon code'],
          ['TCP header', 'One’s complement checksum'],
        ],
        explain: 'Memory corrects single errors in every word; Ethernet detects and drops bad frames; QR codes rebuild missing parts of the symbol; TCP and IP use a fast 16-bit checksum.',
      },
      { type: 'gen', exercise: 'hamming-syndrome' },
    ],
  });
})();
