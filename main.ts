const fs = require("node:fs");

// Byte classification table: digit -> 0..9, letter (either case) -> 10..35,
// space -> -2, everything else -> -1. UTF-8 multibyte bytes are all >= 0x80,
// so they classify as -1 and can never masquerade as ASCII letters/digits.
const T = new Int8Array(256).fill(-1);
T[32] = -2;
for (let d = 0; d < 10; d++) T[48 + d] = d;
for (let c = 0; c < 26; c++) {
  T[65 + c] = 10 + c;
  T[97 + c] = 10 + c;
}

// Mod-97 transition table: TR[rem * 36 + v] is the new remainder after
// feeding a character of value v (digit 0..9 expands to one decimal digit,
// letter 10..35 expands to two). Avoids a modulo per character.
const TR = new Uint8Array(97 * 36);
for (let r = 0; r < 97; r++) {
  const base = r * 36;
  for (let v = 0; v < 10; v++) TR[base + v] = (r * 10 + v) % 97;
  for (let v = 10; v < 36; v++) TR[base + v] = (r * 100 + v) % 97;
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

let name = "";
const names = fs.readdirSync(inputDir);
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith(".in")) {
    name = names[i];
    break;
  }
}
if (name !== "") {
  const buf = fs.readFileSync(inputDir + "/" + name);
  const n = buf.length;

  // Output is at most ~11 bytes per line; for ordinary lines it is smaller
  // than the input, so sizing to the input avoids growth in the common case.
  // allocUnsafe: untouched tail pages cost nothing.
  let cap = n > 65536 ? n + 64 : 65536;
  let out = Buffer.allocUnsafe(cap);
  let pos = 0;

  let start = 0;
  while (start < n) {
    let lf = buf.indexOf(10, start);
    if (lf === -1) lf = n; // final line without LF (spec says LF-terminated)

    let f0 = -1;
    let f1 = -1;
    let f2 = 0;
    let f3 = 0;
    let len = 0;
    let bad = 0;
    let rem = 0;
    let i = start;

    // First four stripped characters: [A-Z][A-Z][0-9][0-9]. They are fed
    // into the checksum last (rotation), so just record their values.
    // Any failure here already fixes the answer (INVALID, CC known or XX),
    // so the rest of the line never needs a per-byte scan.
    while (i < lf && len < 4) {
      const v = T[buf[i++]];
      if (v >= 0) {
        if (len < 2) {
          if (v < 10) bad = 1;
          if (len === 0) f0 = v;
          else f1 = v;
        } else {
          if (v >= 10) bad = 1;
          if (len === 2) f2 = v;
          else f3 = v;
        }
        len++;
        if (bad) break;
      } else if (v !== -2) {
        bad = 1;
        break;
      }
    }

    if (!bad && len === 4) {
      // Remaining characters feed the checksum in order.
      while (i < lf) {
        const v = T[buf[i++]];
        if (v >= 0) {
          rem = TR[rem * 36 + v];
          if (++len > 34) {
            bad = 1;
            break;
          }
        } else if (v !== -2) {
          bad = 1;
          break;
        }
      }
    }

    let valid = 0;
    if (!bad && len >= 15) {
      // Rotation: the first four characters are processed last.
      rem = TR[rem * 36 + f0];
      rem = TR[rem * 36 + f1];
      rem = TR[rem * 36 + f2];
      rem = TR[rem * 36 + f3];
      if (rem === 1) valid = 1;
    }

    if (pos + 11 > cap) {
      cap = cap * 2 + 64;
      const bigger = Buffer.allocUnsafe(cap);
      out.copy(bigger, 0, 0, pos);
      out = bigger;
    }
    if (f0 >= 10 && f1 >= 10) {
      out[pos++] = f0 + 55; // 10 -> 'A'
      out[pos++] = f1 + 55;
    } else {
      out[pos++] = 88; // 'X'
      out[pos++] = 88;
    }
    out[pos++] = 32; // ' '
    if (valid) {
      out[pos++] = 86; // V
      out[pos++] = 65; // A
      out[pos++] = 76; // L
      out[pos++] = 73; // I
      out[pos++] = 68; // D
    } else {
      out[pos++] = 73; // I
      out[pos++] = 78; // N
      out[pos++] = 86; // V
      out[pos++] = 65; // A
      out[pos++] = 76; // L
      out[pos++] = 73; // I
      out[pos++] = 68; // D
    }
    out[pos++] = 10;

    start = lf + 1;
  }

  const outPath = outputDir + "/" + name.slice(0, -3) + ".out";
  const data = out.subarray(0, pos);
  try {
    fs.writeFileSync(outPath, data);
  } catch (e) {
    if (e && e.code === "ENOENT") {
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(outPath, data);
    } else {
      throw e;
    }
  }
}
