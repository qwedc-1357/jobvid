// render_actions.mjs — Playwright 逐帧截图 → PNG 序列
// 用法: node render_actions.mjs [--start 0] [--end 52.683]
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { FPS, SIZE, DUR } from './timeline.js';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? parseFloat(args[i + 1]) : d; };
const tStart = arg('--start', 0), tEnd = arg('--end', DUR);
const total = Math.round((tEnd - tStart) * FPS);

mkdirSync('frames', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: 1 });
await page.goto('file://' + process.cwd() + '/render.html', { waitUntil: 'load' });
await page.waitForFunction('window.READY === true', { timeout: 60000 });

for (let i = 0; i < total; i++) {
  const t = tStart + i / FPS;
  await page.evaluate((tt) => window.renderFrame(tt), t);
  await page.screenshot({ path: `frames/${String(i).padStart(5, '0')}.png` });
  if (i % 100 === 0) console.log(`frame ${i}/${total} t=${t.toFixed(2)}`);
}
await browser.close();
console.log(`DONE ${total} frames (${(tEnd - tStart).toFixed(3)}s @${FPS}fps)`);
