import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function roundedRect(x, y, rx, ry, rw, rh, r) {
  const nx = Math.max(rx + r, Math.min(x, rx + rw - r));
  const ny = Math.max(ry + r, Math.min(y, ry + rh - r));
  const dx = x - nx;
  const dy = y - ny;
  return dx * dx + dy * dy <= r * r;
}

function generateIcon(size, outPath) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const s = size / 128;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const gx = x / s;
      const gy = y / s;

      // Lime background #D4FA38 with thick dark border #171717
      let r = 212;
      let g = 250;
      let b = 56;
      const a = 255;

      if (!roundedRect(gx, gy, 8, 8, 112, 112, 26)) {
        r = 23;
        g = 23;
        b = 23;
      }

      // Top-left lavender finder square with thick ink stroke
      if (roundedRect(gx, gy, 22, 22, 38, 38, 10)) {
        if (roundedRect(gx, gy, 29, 29, 24, 24, 5)) {
          r = 223;
          g = 197;
          b = 245;
        } else {
          r = 23;
          g = 23;
          b = 23;
        }
      }

      // Top-right cream finder square
      if (roundedRect(gx, gy, 68, 22, 38, 38, 10)) {
        if (roundedRect(gx, gy, 75, 29, 24, 24, 5)) {
          r = 255;
          g = 252;
          b = 246;
        } else {
          r = 23;
          g = 23;
          b = 23;
        }
      }

      // Bottom-left cream finder square
      if (roundedRect(gx, gy, 22, 68, 38, 38, 10)) {
        if (roundedRect(gx, gy, 29, 75, 24, 24, 5)) {
          r = 255;
          g = 252;
          b = 246;
        } else {
          r = 23;
          g = 23;
          b = 23;
        }
      }

      // Bottom-right ink circle with lime dot center
      const ddx = gx - 87;
      const ddy = gy - 87;
      if (ddx * ddx + ddy * ddy <= 15 * 15) {
        if (ddx * ddx + ddy * ddy <= 6 * 6) {
          r = 212;
          g = 250;
          b = 56;
        } else {
          r = 23;
          g = 23;
          b = 23;
        }
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, png);
}

generateIcon(192, 'public/icons/icon-192.png');
generateIcon(512, 'public/icons/icon-512.png');
generateIcon(180, 'public/icons/apple-touch-icon.png');
console.log('Generated PWA icons in public/icons/');
