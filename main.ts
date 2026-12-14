// Fastest Top-10 Word Frequency Sprint in Node.
//
// Input (per RULES.txt): ASCII lowercase words a-z separated by spaces,
// tabs, CRs and LFs, in the only file under /input. Output: the ten most
// frequent words to /output/<id>.out, "word count" per line, highest
// count first, ties in ascending lexicographic (byte) order.
//
// Approach: read the whole file once as a Buffer and scan bytes. Words
// are counted in a custom open-addressing hash table over typed arrays,
// so a repeated word costs no string allocation. Identity is never
// decided by the hash alone: each slot stores the word's length and its
// first eight bytes packed into two uint32s (exact for words up to eight
// letters), and longer words are compared byte for byte past byte eight
// against the representative occurrence. Hash collisions, however
// crafted, can only slow a probe down, never merge two words. Counts
// are Int32, so counts past 65,535 are fine, and there is no plain
// object to miscount "constructor".
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const file = readdirSync('/input')[0];
  inPath = '/input/' + file;
  outPath = '/output/' + file.replace(/\.in$/, '') + '.out';
}

const buf = readFileSync(inPath);
const n = buf.length;

// Size the table from the file size so the common case never rehashes;
// grow() below covers inputs with far more distinct words than that.
let cap = 1024;
while (cap < n / 24) cap <<= 1;
let mask = cap - 1;
let size = 0;
let offs = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let cnts = new Int32Array(cap);
let hashes = new Uint32Array(cap);
let pack1 = new Uint32Array(cap);
let pack2 = new Uint32Array(cap);

function grow() {
  const oOff = offs, oLen = lens, oCnt = cnts;
  const oHash = hashes, oP1 = pack1, oP2 = pack2;
  cap <<= 1;
  mask = cap - 1;
  offs = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  cnts = new Int32Array(cap);
  hashes = new Uint32Array(cap);
  pack1 = new Uint32Array(cap);
  pack2 = new Uint32Array(cap);
  for (let i = 0; i < oOff.length; i++) {
    if (oOff[i] < 0) continue;
    let idx = oHash[i] & mask;
    while (offs[idx] >= 0) idx = (idx + 1) & mask;
    offs[idx] = oOff[i];
    lens[idx] = oLen[i];
    cnts[idx] = oCnt[i];
    hashes[idx] = oHash[i];
    pack1[idx] = oP1[i];
    pack2[idx] = oP2[i];
  }
}

let start = -1;
for (let i = 0; i <= n; i++) {
  const c = i < n ? buf[i] : 32;
  if (c > 32) {
    if (start < 0) start = i;
  } else if (start >= 0) {
    const len = i - start;
    let a = 0, b = 0;
    const m1 = len < 4 ? len : 4;
    for (let j = 0; j < m1; j++) a = (a << 8) | buf[start + j];
    if (len > 4) {
      const m2 = len < 8 ? len : 8;
      for (let j = 4; j < m2; j++) b = (b << 8) | buf[start + j];
    }
    // Mix the packed bytes so the low bits (which pick the slot) depend
    // on every letter, not just the last ones packed into `a`.
    let h = Math.imul(a ^ Math.imul(b ^ len, 0x9e3779b1), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
    if (len > 8) {
      for (let j = 8; j < len; j++) h = Math.imul(h ^ buf[start + j], 16777619);
    }
    let idx = h & mask;
    for (;;) {
      const o = offs[idx];
      if (o < 0) {
        if (++size > cap * 0.7) {
          grow();
          idx = h & mask;
          while (offs[idx] >= 0) idx = (idx + 1) & mask;
        }
        offs[idx] = start;
        lens[idx] = len;
        cnts[idx] = 1;
        hashes[idx] = h;
        pack1[idx] = a;
        pack2[idx] = b;
        break;
      }
      if (lens[idx] === len && pack1[idx] === a && pack2[idx] === b) {
        let same = true;
        if (len > 8) {
          for (let j = 8; j < len; j++) {
            if (buf[o + j] !== buf[start + j]) { same = false; break; }
          }
        }
        if (same) { cnts[idx]++; break; }
      }
      idx = (idx + 1) & mask;
    }
    start = -1;
  }
}

// Partial selection: keep the best ten, ordered by count descending and
// then lexicographically ascending. Most distinct words are rejected by
// the count check against the current tenth place alone.
const top = []; // entries: [count, offset, length]
for (let i = 0; i < cap; i++) {
  if (offs[i] < 0) continue;
  const cnt = cnts[i];
  if (top.length === 10 && cnt < top[9][0]) continue;
  let pos = top.length;
  while (pos > 0) {
    const t = top[pos - 1];
    if (t[0] > cnt) break;
    if (t[0] === cnt) {
      let cmp = 0;
      const ml = t[2] < lens[i] ? t[2] : lens[i];
      for (let j = 0; j < ml; j++) {
        const d = buf[t[1] + j] - buf[offs[i] + j];
        if (d) { cmp = d; break; }
      }
      if (!cmp) cmp = t[2] - lens[i];
      if (cmp < 0) break;
    }
    pos--;
  }
  if (pos < 10) {
    top.splice(pos, 0, [cnt, offs[i], lens[i]]);
    if (top.length > 10) top.length = 10;
  }
}

let out = '';
for (const t of top) out += buf.toString('latin1', t[1], t[1] + t[2]) + ' ' + t[0] + '\n';
if (outPath) writeFileSync(outPath, out);
else process.stdout.write(out);
