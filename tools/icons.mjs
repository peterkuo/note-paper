// Draw a folded piece of ruled paper at each home screen size.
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
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u = (x + .5) / n, v = (y + .5) / n;
    let color = 0x344e43;
    if (u >= .18 && u < .82 && v >= .16 && v < .84 && u+v < 1.45) {
      color = 0xffefa1;
      if (u >= .61 && v >= .63) color = 0xe5b854;
      if (u >= .29 && ((u < .71 && v >= .365 && v < .415) ||
                       (u < .57 && v >= .515 && v < .565))) color = 0x434538;
    }
    if (u >= .35 && u < .65 && v >= .10 && v < .22) color = 0xeee2c3;
    data.writeUIntBE(color, y*(n*3+1)+1+x*3, 3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
