#!/usr/bin/env node
/* US wording check.

   The course is written in US English with 120 V / 60 Hz wall power in its examples. This tool
   reads the text a learner sees (string literals and comments of .js files; all of .md and .html
   files) and reports:
     FIX     a British spelling with one safe US form (colour, analyse, centre, labelled…), or a
             number grouped with spaces (13 320 → 13,320)
     REVIEW  wording or numbers that need a person: earth, mains, 230 V, 50 Hz, socket, torch…
     KEY     a British spelling in something that looks like a key or id (left alone; look at it)
     GLOSS   a British spelling in a glossary term or alias (rename by hand and keep the old
             spelling as an alias so that links elsewhere still resolve)

   node tools/us-check.js <file or folder…>          report
   node tools/us-check.js --fix <file or folder…>    also rewrite the FIX items in place
   node tools/us-check.js --quiet …                  counts per file only

   Ids, routes, file names, CSS classes and JavaScript identifiers are never touched: progress,
   links and review cards are keyed on them (the lesson id resistor-colour-chart stays as it is). */
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const FIX = args.includes('--fix');
const QUIET = args.includes('--quiet');
const targets = args.filter((a) => !a.startsWith('--'));
if (!targets.length) { console.error('usage: node tools/us-check.js [--fix] [--quiet] <file or folder…>'); process.exit(2); }

/* ---------- the safe list: [regex source, replacement] (case is carried over) ---------- */
const IZE = ['minim', 'maxim', 'optim', 'recogn', 'organ', 'disorgan', 'reorgan', 'magnet', 'demagnet', 'unmagnet',
  'polar', 'unpolar', 'depolar', 'normal', 'denormal', 'energ', 'de-energ', 'deenerg', 'ion', 'synchron', 'resynchron',
  'quant', 'synthes', 'stabil', 'util', 'memor', 'initial', 'uninitial', 'reinitial', 'ideal', 'standard', 'character',
  'oxid', 'factor', 'vapor', 'vapour', 'summar', 'popular', 'parameter', 'motor', 'metall', 'linear', 'equal', 'digit',
  'general', 'custom', 'visual', 'special', 'priorit', 'serial', 'deserial', 'neutral', 'sensit', 'desensit', 'categor',
  'symbol', 'local', 'capital', 'final', 'author', 'random', 'harmon', 'material', 'crystall', 'galvan', 'penal',
  'formal', 'modular', 'vector', 'familiar', 'rational', 'critic', 'apolog', 'emphas', 'central', 'real', 'miniatur',
  'discret', 'econom', 'modern', 'mechan', 'mobil', 'immobil', 'steril', 'hypothes', 'theor', 'token', 'item', 'atom',
  'anod', 'passiv', 'regular', 'virtual', 'legal', 'personal', 'revolution', 'scrutin', 'pressur', 'homogen', 'italic',
  'carbon', 'colour', 'color', 'maxim', 'amort', 'jeopard', 'sympath', 'trivial', 'verbal', 'fertil', 'polymer',
  'diagonal', 'orthogonal', 'linear', 'nonlinear', 'optimal', 'prior', 'transistor', 'computer', 'weather', 'pulver',
  'subsid', 'monopol', 'liberal', 'hospital', 'dramat', 'alphabet', 'canon', 'arbor', 'bastard', 'burglar', 'final'];
const LL = ['modell', 'labell', 'relabell', 'unlabell', 'travell', 'cancell', 'signall', 'levell', 'fuell', 'refuell',
  'channell', 'totall', 'equall', 'diall', 'tunnell', 'initiall', 'panell', 'spirall', 'swivell', 'funnell', 'counsell',
  'bevell', 'chisell', 'enamell', 'pedall', 'barrell', 'parcell', 'marshall', 'rivall', 'pencill', 'shovell', 'unravell'];
const OUR = ['col', 'behavi', 'neighb', 'fav', 'hon', 'arm', 'vap', 'od', 'harb', 'rum', 'lab', 'flav', 'hum', 'endeav',
  'rig', 'vig', 'tum', 'parl', 'clam', 'cand', 'ferv', 'demean', 'splend', 'val', 'discol', 'unfav', 'dishon'];
const SAFE = [
  ['(' + OUR.join('|') + ')our(?!ou)', '$1or'],
  ['(behavi|col|fav|hon|flav|hum|lab|neighb|arm|vap)our(al|ally|ed|ing|able|ably|less|ful|fully|ite|ites|ist|ists|hood|ly|er|ers)', '$1or$2'],
  ['misspelt', 'misspelled'], ['spelt', 'spelled'], ['learnt', 'learned'],
  ['for ever', 'forever'], ['wrap-round', 'wraparound'], ['wraps-round', 'wraps around'],
  ['(' + IZE.join('|') + ')is(e|ed|es|ing|er|ers|able|ability)', '$1iz$2'],
  ['(' + IZE.join('|') + ')isation', '$1ization'],
  ['(anal|paral|catal|electrol|hydrol|dial)ys(e|ed|ing|er|ers|able)', '$1yz$2'],
  ['(' + LL.join('|').replace(/ll/g, 'l') + ')l(ed|ing|er|ers)', '$1$2'],
  ['practis(e|ed|es|ing)', 'practic$1'],
  ['(kilo|centi|milli|micro|nano|pico)?metre', '$1meter'],
  ['(milli|centi|kilo)?litre', '$1liter'],
  ['centre', 'center'], ['centred', 'centered'], ['centring', 'centering'], ['centrepiece', 'centerpiece'],
  ['fibre', 'fiber'], ['fibreglass', 'fiberglass'], ['theatre', 'theater'], ['calibre', 'caliber'],
  ['manoeuvr(e|es|ed|ing|able)', 'maneuver$1'],
  ['catalogue', 'catalog'], ['catalogued', 'cataloged'], ['analogue', 'analog'],
  ['licence', 'license'], ['licenced', 'licensed'], ['defence', 'defense'], ['offence', 'offense'], ['pretence', 'pretense'],
  ['grey(s|er|est|ish|ed|scale)?', 'gray$1'], ['aluminium', 'aluminum'], ['maths', 'math'],
  ['programme', 'program'],
  ['whilst', 'while'], ['amongst', 'among'], ['towards', 'toward'], ['afterwards', 'afterward'],
  ['upwards', 'upward'], ['downwards', 'downward'], ['onwards', 'onward'], ['inwards', 'inward'], ['outwards', 'outward'],
  ['learnt', 'learned'], ['spelt', 'spelled'], ['dreamt', 'dreamed'], ['leant', 'leaned'], ['spilt', 'spilled'], ['spoilt', 'spoiled'],
  ['anti-?clockwise', 'counterclockwise'],
  ['sulph(ur|uric|ate|ide|urous)', 'sulf$1'], ['ageing', 'aging'], ['judgement', 'judgment'], ['acknowledgement', 'acknowledgment'],
  ['artefact', 'artifact'], ['enquir(y|ies|e|ed|ing)', 'inquir$1'], ['skilful', 'skillful'], ['wilful', 'willful'],
  ['fulfil', 'fulfill'], ['fulfilment', 'fulfillment'], ['enrol', 'enroll'], ['enrolment', 'enrollment'], ['instalment', 'installment'],
  ['focuss(ed|ing|es)', 'focus$1'], ['biass(ed|ing)', 'bias$1'], ['orientat(e|ed|es|ing)', 'orient$1'],
  ['specialit(y|ies)', 'specialt$1'], ['per cent', 'percent'], ['aeroplane', 'airplane'], ['tyre', 'tire'],
  ['mould(s|ed|ing)?', 'mold$1'], ['smoulder(s|ed|ing)?', 'smolder$1'], ['plough', 'plow'], ['sceptic(al|s|ism)?', 'skeptic$1'],
  ['draught', 'draft'], ['sizeable', 'sizable'], ['likeable', 'likable'], ['kilogramme', 'kilogram'], ['cypher', 'cipher'],
  ['marvellous', 'marvelous'], ['jewellery', 'jewelry'], ['woollen', 'woolen'], ['counsellor', 'counselor'], ['traveller', 'traveler'],
  ['backwards', 'backward'], ['spanner', 'wrench'], ['electricity meter', 'electric meter'],
  ['a crocodile clip', 'an alligator clip'], ['a croc clip', 'an alligator clip'], ['crocodile clip', 'alligator clip'], ['croc clip', 'alligator clip'], ['mobile phone', 'cell phone'],
  ['screened cable', 'shielded cable'], ['screened lead', 'shielded lead'], ['screened wire', 'shielded wire'], ['isolating transformer', 'isolation transformer'], ['kitchen scales', 'kitchen scale'], ['the hob', 'the cooktop'], ['a hob', 'a cooktop'], ['induction hob', 'induction cooktop'], ['insulating bush', 'insulating shoulder washer'],
].map(([src, to]) => ({ re: new RegExp('(?<![A-Za-z0-9_])(?:' + src + ')(s|es|ed|ing|ful|fully|less|ly|able|ite|ites)?(?![A-Za-z0-9_])', 'gi'), src, to }));

/* ---------- things a person must look at ---------- */
const REVIEW = [
  [/\bearth\w*/gi, 'earth → ground (unless the planet or rare-earth)'],
  [/\bmains\b/gi, 'mains → the AC line, line voltage, wall power'],
  [/\b(2[234]0|325|311)(\.\d+)?\s?(V|volts?)\b|\b2[34]0\b(?=[^.\n]{0,24}(V\b|volt|RMS|mains|supply|socket|outlet))/g, '230/240 V example → 120 V (recompute what depends on it)'],
  [/\b50\s?Hz\b|\b100\s?Hz\b(?=[^.\n]{0,60}(ripple|rectif|hum\b|full-wave))|(ripple|rectif|hum|full-wave)[^.\n]{0,60}\b100\s?Hz\b/g, '50 Hz (or its 100 Hz ripple) → 60 Hz / 120 Hz (recompute)'],
  [/\bsocket(s|ed)?\b/gi, 'wall socket → outlet (IC socket is fine)'],
  [/\btorch(es)?\b/gi, 'torch → flashlight'],
  [/\bvalves?\b/gi, 'valve → vacuum tube (a water valve is fine)'],
  [/\b(RCDs?|RCBOs?|MCBs?|consumer unit|ring main|fused plug|plug fuse)\b|\b13\s?A\b/g, 'UK wiring term → GFCI / breaker panel / 15 A or 20 A circuit'],
  [/\bflat (battery|batteries|cell|cells)\b|\b(battery|cell) (is|goes|went|has gone) flat\b/gi, 'flat battery → dead battery'],
  [/\b(multicore|distribution board|fuse in the plug|plug top|socket circuit)\b/gi, 'UK wiring term'],
  [/\*{0,2}\blive\*{0,2} (wire|conductor|terminal|pin|side|rail|lead|and neutral)|\b(the|a) live\b(?! (demo|sim|read|view|update|value|plot|trace|circuit|region|data))/gi, 'live → hot (as a power-line conductor)'],
  [/\bkettle\b/gi, 'kettle example: check the wattage for 120 V'],
  [/£|\bpence\b|\b\d+(\.\d+)?\s?p\b(?= (per|a|each|for))/g, 'pounds/pence → dollars/cents'],
  [/\bSWG\b|mm²|mm\^2/g, 'wire size → AWG'],
  [/\bPP3\b/g, 'PP3 → 9 V battery'],
  [/\b(UK|Britain|British|Europe|European)\b/g, 'UK/Europe reference: make North America the default'],
  [/\bbrackets?\b/gi, 'brackets → parentheses when ( ) is meant'],
  // "turn it round", "turn the formula round", "swap the parts round", "each time round": a verb of turning or
  // moving, up to three words, then round (not "the round dial", "round-trip" or "round up/to")
  [/(?<![-\w])(turn|turns|turned|turning|swap|swaps|swapped|swapping|swing|swings|swung|swinging|flip|flips|flipped|flipping|spin|spins|spun|spinning|switch|switches|switched|move|moves|moved|moving|pass|passes|passed|passing|travel|travels|traveled|travelled|traveling|travelling|run|runs|ran|running|rotate|rotates|rotated|rotating|circulate|circulates|circulated|circulating|chase|chases|chased|bring|brings|brought|send|sends|sent|loop|loops|looped)(\s+(?!round\b)[^\s.,;:!?]+){0,3}?\s+(?<!\b(the|a|an|this|that|its|their|each|every|one|two|three|four|five|six|small|large|big|little|with|of|in|on|and|or|is|are|to|we|you|they|then|not|would|should|must|can|will|always|never|just)\s+)round\b(?![-\w])(?!\s+(up|down|off|trip|numbers?|figures?|half)\b)|\b(way|go|goes|going|went|come|comes|coming|came|wrap|wraps|wrapped|wrapping|all|right|other way|time) round\b(?!-)|\bround (the|a|an|it|them|its|each|this|that|and round)\b/gi, 'round → around (unless rounding a number)'],
  [/\btick(s|ed)? (the|each|every|all|a|off|box)/gi, 'tick → check'],
  [/\bfull stop\b|\bnought\b|\bzed\b|\binverted commas\b|\bfortnight\b|\bstraight away\b|\bone-off\b|\bdifferent to\b|\bin future\b|\bat the weekend\b/gi, 'British idiom'],
  [/\banalyses\b/gi, 'analyses: verb → analyzes (the plural noun stays)'],
  [/\b(forwards|smelt|burnt|aerials?)\b/gi, 'forwards/smelt/burnt/aerial: US form if adverb/past tense/antenna'],
  [/\b(brown|blue)\b[^.\n]{0,40}\b(wire|live|neutral|hot)\b|\b(live|neutral|hot)\b[^.\n]{0,40}\b(brown|blue)\b/gi, 'wiring colors → black hot, white neutral, green ground'],
  [/\b(a|the|water|kitchen|garden) tap\b|\bturn(s|ed|ing)? (on|off|up|down) (the|a) tap\b/gi, 'tap → faucet'],
  [/en-GB/g, 'en-GB locale'],
  [/\bA4\b/g, 'A4 paper → Letter'],
];

const GROUPED = /(?<![\w.,])(\d+\.)?(\d{1,3})((?:[ \u00a0\u2009\u202f]\d{3})+)(?![\d\w])/g;

function keepCase(from, to) {
  if (from === from.toUpperCase() && /[A-Z]/.test(from) && from.length > 1) return to.toUpperCase();
  if (from[0] === from[0].toUpperCase() && from[0] !== from[0].toLowerCase()) return to[0].toUpperCase() + to.slice(1);
  return to;
}

/* ---------- split a .js file into code and text (strings, templates, comments) ---------- */
function lexJs(src) {
  const out = [];           // {text: bool, kind, start, end}
  let i = 0, n = src.length, codeStart = 0;
  const stack = [];         // template nesting: brace depth at each ${
  let depth = 0;
  let lastSig = '';         // last significant code char (to tell a regex from a division)
  let lastWord = '';
  function pushCode(end) { if (end > codeStart) out.push({ text: false, start: codeStart, end }); }
  function pushText(kind, start, end) { out.push({ text: true, kind, start, end }); codeStart = end; }
  function template(start) {
    // start = index just after the opening backtick or after a closing } of ${…}
    let j = start;
    for (;;) {
      if (j >= n) { pushText('tpl', start, n); return n; }
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '`') { pushText('tpl', start, j); codeStart = j; return j + 1; }
      if (c === '$' && src[j + 1] === '{') { pushText('tpl', start, j); codeStart = j; stack.push(depth); depth = 0; return j + 2; }
      j++;
    }
  }
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { pushCode(i); let j = src.indexOf('\n', i); if (j < 0) j = n; pushText('comment', i, j); i = j; continue; }
    if (c === '/' && d === '*') { pushCode(i); let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2; pushText('comment', i, j); i = j; continue; }
    if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      pushCode(i + 1); pushText('str', i + 1, Math.min(j, n)); codeStart = j; i = j + 1; lastSig = c; lastWord = ''; continue;
    }
    if (c === '`') { pushCode(i + 1); i = template(i + 1); lastSig = '`'; lastWord = ''; continue; }
    if (c === '{') { depth++; lastSig = c; lastWord = ''; i++; continue; }
    if (c === '}') {
      if (depth === 0 && stack.length) { depth = stack.pop(); pushCode(i + 1); i = template(i + 1); lastSig = '`'; lastWord = ''; continue; }
      depth--; lastSig = c; lastWord = ''; i++; continue;
    }
    if (c === '/') {
      const regexOk = lastSig === '' || '(,=:[!&|?{};+-*%<>~^'.includes(lastSig) || /^(return|typeof|case|in|of|do|else|void|delete|throw|new)$/.test(lastWord);
      if (regexOk) {
        let j = i + 1, cls = false;
        while (j < n && src[j] !== '\n') {
          const e = src[j];
          if (e === '\\') { j += 2; continue; }
          if (e === '[') cls = true; else if (e === ']') cls = false; else if (e === '/' && !cls) break;
          j++;
        }
        i = j + 1; lastSig = '/'; lastWord = 'x'; continue;
      }
    }
    if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; lastWord = src.slice(i, j); lastSig = 'a'; i = j; continue; }
    if (!/\s/.test(c)) { lastSig = c; lastWord = ''; }
    i++;
  }
  pushCode(n);
  return out;
}

/* is this match inside something that must not change? */
function protectedAt(text, at, len, whole) {
  const before = text.slice(Math.max(0, at - 80), at), after = text.slice(at + len, at + len + 40);
  if (/#(lesson|sim|lab|practice|test|cat|sub|certificate|glossary)-[a-z0-9-]*$/i.test(before)) return true;           // a route
  if (/(class|id|for|name|href|src|data-[a-z-]+|xlink:href)\s*=\s*["'][^"']*$/i.test(before)) return true;             // an attribute
  if (/--[a-z0-9-]*$/i.test(before)) return true;                                                                    // a CSS variable
  if (/[\w-]*\.(js|css|svg|png|html|md|json)\b/i.test(text.slice(at, at + len + 24)) && !/\s/.test(text.slice(at, at + len + 24).split(/\.(js|css|svg|png|html|md|json)/i)[0])) return true; // a file name
  if (/[/\\][\w.-]*$/.test(before) && /^[\w.-]*[/\\.]/.test(after)) return true;                                       // a path
  if (/[a-z0-9]$/.test(before) && /^[A-Z]/.test(text.slice(at, at + len))) return true;                              // camelCase tail
  if (/^[A-Z]/.test(after) || /[a-z][A-Z]/.test(text.slice(at, at + len))) return true;                              // camelCase head
  void whole;
  return false;
}

const KEYLIKE = /^[a-z0-9]+([-_.][a-z0-9]+)*$/;     // an id, a key, a route name

function lineOf(src, idx) { let l = 1; for (let k = 0; k < idx; k++) if (src.charCodeAt(k) === 10) l++; return l; }

function processFile(file) {
  let src = fs.readFileSync(file, 'utf8');
  const isJs = /\.js$/.test(file);
  let tokens;
  if (isJs) tokens = lexJs(src).filter((t) => t.text);
  else {
    // markdown/html: everything is text except fenced and inline code
    tokens = []; let pos = 0;
    const codeRe = /```[\s\S]*?```|`[^`\n]*`|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g; let m;
    while ((m = codeRe.exec(src))) { if (m.index > pos) tokens.push({ text: true, kind: 'doc', start: pos, end: m.index }); pos = m.index + m[0].length; }
    if (pos < src.length) tokens.push({ text: true, kind: 'doc', start: pos, end: src.length });
  }
  const found = [];   // {line, cls, from, to, note}
  const edits = [];   // {start, end, to}
  for (const t of tokens) {
    const text = src.slice(t.start, t.end);
    // nothing to spell-check without letters, but a string that is wholly one grouped number ('65 536' in a table cell) still counts
    if (!/[A-Za-z£]/.test(text) && !(t.kind === 'str' && /^\s*[1-9]\d{0,2}(?:[ \u00a0\u2009\u202f]\d{3})+\s*$/.test(text))) continue;
    const codeBefore = src.slice(Math.max(0, t.start - 60), t.start);
    const keylike = t.kind === 'str' && KEYLIKE.test(text);
    const gloss = t.kind === 'str' && (/\bterm:\s*['"`]$/.test(codeBefore) || /aliases:\s*\[[^\]]*$/.test(src.slice(Math.max(0, t.start - 400), t.start)));
    const ref = t.kind === 'str' && /\b(where|title|author|authors|publisher|edition):\s*['"`]$/.test(codeBefore) && /book|books\.js/.test(src.slice(Math.max(0, t.start - 120), t.start) + file);
    for (const rule of SAFE) {
      rule.re.lastIndex = 0; let m;
      while ((m = rule.re.exec(text))) {
        const word = m[0];
        if (protectedAt(text, m.index, word.length)) continue;
        const to = keepCase(word, word.replace(new RegExp('^(?:' + rule.src + ')', 'i'), rule.to.replace(/\$(\d)/g, (_, k) => '$' + k)));
        if (to.toLowerCase() === word.toLowerCase()) continue;
        const line = lineOf(src, t.start + m.index);
        if (keylike) found.push({ line, cls: 'KEY', from: word, to, note: 'looks like a key or id: ' + text });
        else if (gloss) found.push({ line, cls: 'GLOSS', from: word, to, note: 'glossary term or alias: ' + text });
        else if (ref) found.push({ line, cls: 'REVIEW', from: word, to, note: 'in a book reference (keep the book’s own spelling): ' + text.slice(0, 90) });
        else {
          const start = t.start + m.index, end = start + word.length;
          if (edits.some((e) => e.start < end && start < e.end)) continue;       // an earlier rule already has this word
          found.push({ line, cls: 'FIX', from: word, to }); edits.push({ start, end, to });
        }
      }
    }
    if (t.kind === 'comment' || keylike) continue;
    // digit groups set off by a space: 13 320 → 13,320 and 0.000 022 → 0.000022
    GROUPED.lastIndex = 0; let gm;
    if (/^\s*[Mm]\s*-?[\d.]+[\s,]+-?[\d.]/.test(text)) continue;        // drawing path data ('M 10 20 L 22 120 …'): coordinates, not numbers
    while ((gm = GROUPED.exec(text))) {
      if (/[\w:-]+\s*=\s*\\?["'][^"']*$/.test(text.slice(Math.max(0, gm.index - 120), gm.index))) continue;   // inside an attribute (viewBox, points…)
      // one of a row of numbers (SVG path data, a list of coordinates): not a grouped number
      if (/\d\.?\s+$/.test(text.slice(Math.max(0, gm.index - 4), gm.index)) || /^\s+-?[\d.]/.test(text.slice(gm.index + gm[0].length, gm.index + gm[0].length + 4))) continue;
      if (gm[1] && gm[2].length !== 3) continue;        // '4.3 555 Timer' is a section number and a part, not 4.3555
      const groups = gm[3].split(/[ \u00a0\u2009\u202f]/).slice(1);
      const to = gm[1] ? gm[1] + gm[2] + groups.join('') : gm[2] + groups.map((x) => ',' + x).join('');
      const line = lineOf(src, t.start + gm.index);
      const digits = gm[0].replace(/\D/g, '');
      const plain = gm[3].includes(' ');
      // '1 000 dd ss' is an encoding (digits and doubled field letters), not one thousand
      const after = text.slice(gm.index + gm[0].length, gm.index + gm[0].length + 8), before = text.slice(Math.max(0, gm.index - 8), gm.index);
      const field = /^[01]+$/.test(digits) && (/^\s+([a-z])\1+\b/i.test(after) || /\b([a-z])\1+\s+$/i.test(before));
      const bits = field || (/^[01]+$/.test(digits) && !/^1?0+$/.test(digits));
      // with ordinary spaces it could be a list of values (100 220 470): be sure before rewriting
      const list = plain && !gm[1] && (groups.length > 1 ? !groups.every((x) => x === '000') : gm[2].length === 3 && !/00$/.test(groups[0]));
      if (bits || list) {
        found.push({ line, cls: 'REVIEW', from: gm[0], to, note: 'digit groups: one number (use commas), or a bit pattern or a list (leave)?' });
      } else {
        const start = t.start + gm.index, end = start + gm[0].length;
        found.push({ line, cls: 'FIX', from: gm[0], to }); edits.push({ start, end, to });
      }
    }
    // digit groups set off by a thin space inside a formula: $14\\,400$ → $14,400$
    const TEXGROUP = /\d{1,3}(?:\\{1,2},\d{3})+(?!\d)/g; let xm;
    while ((xm = TEXGROUP.exec(text))) {
      if (/[\d.]$/.test(text.slice(Math.max(0, xm.index - 1), xm.index))) continue;        // the tail of a longer number or a decimal
      const to = xm[0].replace(/\\{1,2},/g, ',');
      const start = t.start + xm.index, end = start + xm[0].length;
      if (edits.some((e) => e.start < end && start < e.end)) continue;
      found.push({ line: lineOf(src, start), cls: 'FIX', from: xm[0], to }); edits.push({ start, end, to });
    }
    for (const [re, note] of REVIEW) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(text))) {
        if (protectedAt(text, m.index, m[0].length)) continue;
        const s = Math.max(0, m.index - 45), e = Math.min(text.length, m.index + m[0].length + 45);
        found.push({ line: lineOf(src, t.start + m.index), cls: 'REVIEW', from: m[0], note: note + '  …' + text.slice(s, e).replace(/\s+/g, ' ') + '…' });
      }
    }
  }
  if (FIX && edits.length) {
    edits.sort((a, b) => b.start - a.start);
    let last = Infinity;
    for (const e of edits) { if (e.end > last) continue; src = src.slice(0, e.start) + e.to + src.slice(e.end); last = e.start; }
    fs.writeFileSync(file, src);
  }
  return found;
}

function walk(p, list) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const f of fs.readdirSync(p)) { if (f === 'node_modules' || f === 'dist' || f.startsWith('.')) continue; walk(path.join(p, f), list); }
  } else if (/\.(js|md|html)$/.test(p) && !/us-check\.js$/.test(p)) list.push(p);
  return list;
}

const files = []; targets.forEach((t) => walk(t, files));
const totals = { FIX: 0, REVIEW: 0, KEY: 0, GLOSS: 0 };
for (const f of files) {
  const found = processFile(f);
  if (!found.length) continue;
  const c = { FIX: 0, REVIEW: 0, KEY: 0, GLOSS: 0 };
  found.forEach((x) => { c[x.cls]++; totals[x.cls]++; });
  console.log(`${f}: ${c.FIX} ${FIX ? 'fixed' : 'to fix'}, ${c.REVIEW} to review, ${c.KEY} key-like, ${c.GLOSS} glossary`);
  if (QUIET) continue;
  found.sort((a, b) => a.line - b.line);
  for (const x of found) {
    if (x.cls === 'FIX') { if (!FIX) console.log(`  ${x.line}: FIX     ${x.from} → ${x.to}`); }
    else if (x.cls === 'REVIEW') console.log(`  ${x.line}: REVIEW  ${x.from}${x.to ? ' → ' + x.to : ''}   ${x.note}`);
    else console.log(`  ${x.line}: ${x.cls.padEnd(7)} ${x.from} → ${x.to}   ${x.note}`);
  }
}
console.log(`\n${files.length} files: ${totals.FIX} ${FIX ? 'fixed' : 'to fix'}, ${totals.REVIEW} to review, ${totals.KEY} key-like, ${totals.GLOSS} glossary terms.`);
process.exit(0);
