// build_inline.mjs — 生成 file:// 可用的单文件 render.html（ESM 内联）
import { readFileSync, writeFileSync } from 'fs';

const tl = readFileSync('timeline.js', 'utf8').replace(/^export /gm, '');
const mo = readFileSync('motion.js', 'utf8')
  .replace(/^import \{[^}]*\} from '\.\/timeline\.js';\s*$/m, '')
  .replace(/^export /gm, '');

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#0d1117;}
canvas{display:block;}
#loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#8b949e;font:16px monospace;}
</style></head><body>
<div id="loading">…</div>
<canvas id="cv" width="1920" height="1080"></canvas>
<script>${tl}<\/script>
<script>${mo}
window.READY = false;
document.fonts.ready.then(() => { window.READY = true; document.getElementById('loading').remove(); });
const ctx = document.getElementById('cv').getContext('2d');
window.renderFrame = (t) => render(ctx, t);
<\/script>
</body></html>`;
writeFileSync('render.html', html);
console.log('render.html written', html.length, 'bytes');
