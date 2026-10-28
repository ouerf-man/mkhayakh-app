import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';

for (const mood of ['tired', 'rotting', 'yogurt']) {
  const svg = readFileSync(`assets/shield/src/${mood}.svg`, 'utf8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 360 }, background: 'rgba(0,0,0,0)' }).render().asPng();
  writeFileSync(`assets/shield/${mood}.png`, png);
  console.log(`assets/shield/${mood}.png ${png.length} bytes`);
}
