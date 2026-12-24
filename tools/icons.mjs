// Draw a folded piece of ruled paper at each home screen size, plus a
// distinct zoomable-canvas icon for users who add a second Home Screen copy.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
function renderIcon(n, pixel) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const color = pixel((x + .5) / n, (y + .5) / n);
    data.writeUIntBE(color, y*(n*3+1)+1+x*3, 3);
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  writeFileSync('icons/app-'+n+'.png', renderIcon(n, (u, v) => {
    let color = 0x344e43;
    if (u >= .18 && u < .82 && v >= .16 && v < .84 && u+v < 1.45) {
      color = 0xffefa1;
      if (u >= .61 && v >= .63) color = 0xe5b854;
      if (u >= .29 && ((u < .71 && v >= .365 && v < .415) ||
                       (u < .57 && v >= .515 && v < .565))) color = 0x434538;
    }
    if (u >= .35 && u < .65 && v >= .10 && v < .22) color = 0xeee2c3;
    return color;
  }));
}
for (const n of [180,192]) {
  writeFileSync('icons/canvas-'+n+'.png', renderIcon(n, (u, v) => {
    let color = 0x223c5c;
    // Four corner expand brackets on the navy frame.
    const br = (
      ((u >= .09 && u < .23 && v >= .09 && v < .13) || (u >= .09 && u < .13 && v >= .09 && v < .23)) ||
      ((u >= .77 && u < .91 && v >= .09 && v < .13) || (u >= .87 && u < .91 && v >= .09 && v < .23)) ||
      ((u >= .09 && u < .23 && v >= .87 && v < .91) || (u >= .09 && u < .13 && v >= .77 && v < .91)) ||
      ((u >= .77 && u < .91 && v >= .87 && v < .91) || (u >= .87 && u < .91 && v >= .77 && v < .91))
    );
    if (br) color = 0xdbe6f5;
    if (u >= .18 && u < .82 && v >= .18 && v < .82) {
      color = 0xffefa1;
      // Subtle drawing grid inside the yellow canvas.
      if (Math.abs((u - .18) % .16) < .014 || Math.abs((v - .18) % .16) < .014) color = 0xead88c;
      // Three clean horizontal line-art strokes: blue, black, red.
      if (u >= .28 && u < .72 && v >= .33 && v < .385) color = 0x183fa7;
      if (u >= .28 && u < .66 && v >= .475 && v < .53) color = 0x1f2421;
      if (u >= .28 && u < .58 && v >= .62 && v < .675) color = 0xb82e24;
    }
    return color;
  }));
}
