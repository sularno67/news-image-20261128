// news-image-20261128: entry program (Node 22, standard library only).
//
// The entry image is the file entry.png shipped beside this program. It is a
// JPEG (the gate tells PNG from JPEG by first bytes; the name stays entry.png)
// showing the world news of Saturday 28 November 2026 as a newspaper front
// page: Gulf standoff, California quake, Israel unity offer, Gaza, Ukraine,
// Black Friday and the Macy's parade. This program copies it byte for byte to
// the output directory, so two runs always produce identical bytes.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Grader run: the output directory is /output.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE = new URL('./entry.png', import.meta.url);
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const DEST = join(OUT_DIR, 'entry.png');

const LIMIT_BYTES = 1048576;
const LIMIT_SIDE = 1024;

const size = existsSync(SOURCE) ? statSync(SOURCE).size : -1;
if (size < 0) {
  console.error('entry.png is missing from the repository');
  process.exit(1);
}
if (size > LIMIT_BYTES) {
  console.error(`entry.png is ${size} bytes, over the ${LIMIT_BYTES} byte gate limit`);
  process.exit(1);
}

const dims = jpegDimensions(readFileSync(SOURCE));
if (dims === null) {
  console.error('entry.png is not a JPEG I can read dimensions from');
  process.exit(1);
}
if (dims.width > LIMIT_SIDE || dims.height > LIMIT_SIDE) {
  console.error(`entry.png is ${dims.width}x${dims.height}, over the ${LIMIT_SIDE}x${LIMIT_SIDE} gate limit`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SOURCE, DEST);
if (statSync(DEST).size !== size) {
  console.error('copied entry.png does not match the shipped file');
  process.exit(1);
}
console.log(`wrote ${DEST} (${size} bytes, ${dims.width}x${dims.height})`);

// Scan JPEG markers for the first frame header (SOF0/SOF2) and read its
// height and width. Returns null when the bytes are not a JPEG.
function jpegDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let pos = 2;
  while (pos + 3 < buf.length) {
    if (buf[pos] !== 0xff) return null;
    const marker = buf[pos + 1];
    if (marker === 0xd9 || marker === 0xda) return null; // end / scan data
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2;
      continue;
    }
    const segLen = (buf[pos + 2]! << 8) | buf[pos + 3]!;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      const height = (buf[pos + 5]! << 8) | buf[pos + 6]!;
      const width = (buf[pos + 7]! << 8) | buf[pos + 8]!;
      return { width, height };
    }
    pos += 2 + segLen;
  }
  return null;
}
