// motion.js — 纯确定性 render(t)
import { FPS, SIZE, BPM, B, BAR, DUR, SHOTS } from './timeline.js';

const W = 1920, H = 1080;
const T = B; // 一拍时长

// ---- 调色板（GitHub Dark）----
const C = {
  bg: '#0d1117', panel: '#161b22', panel2: '#1c2128', border: '#30363d',
  text: '#c9d1d9', muted: '#8b949e', faint: '#6e7681',
  green: '#2ea043', greenBright: '#3fb950', greenDim: '#196c2e',
  blue: '#58a6ff', purple: '#a371f7', red: '#f85149', orange: '#d29922',
  black: '#010409',
};

// ---- 缓动 ----
const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const eOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const eInOut = (x) => x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2;
const eBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x-1, 3) + c1 * Math.pow(x-1, 2); };

// 元素落位：0→1 带 22% 回弹缩放
function pop(t, t0, dur = 0.26) {
  const p = clamp01((t - t0) / dur);
  return { s: 0.6 + 0.4 * eBack(p), a: eOut(p), p };
}
// 上浮淡入
function rise(t, t0, dur = 0.3, dy = 26) {
  const p = clamp01((t - t0) / dur);
  return { dy: (1 - eOut(p)) * dy, a: eOut(p), p };
}
// 拍点脉冲（用于呼吸/强调）：落在拍上为峰值
function pulse(t, t0, amt = 0.04, decay = 0.36) {
  const d = t - t0;
  if (d < 0) return 0;
  return amt * Math.exp(-d / decay) * Math.abs(Math.cos(Math.PI * Math.min(d / decay, 1) / 0.5));
}
// 打字机：返回应显示的字符数（每拍 2.5 字，对齐八分音符）
function typed(t, t0, n, cps) {
  return Math.max(0, Math.min(n, Math.floor((t - t0) * cps)));
}

// 确定性伪随机
function hash2(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177 | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

// ---- 文本工具 ----
function text(ctx, s, x, y, size, { w = 400, mono = false, color = C.text, align = 'left', ls = 0 } = {}) {
  ctx.save();
  ctx.font = `${w} ${size}px ${mono ? '"JetBrains Mono", "Noto Sans Mono CJK SC", monospace' : '"Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", sans-serif'}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (ls) { // 逐字符排（字距）
    let total = 0; const widths = [...s].map(ch => { const m = ctx.measureText(ch).width + ls; total += m; return m; });
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    [...s].forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i]; });
  } else ctx.fillText(s, x, y);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// 徽章
function badge(ctx, s, x, y, size, color, bg, t, t0, scale = 1) {
  const p = pop(t, t0);
  ctx.save();
  ctx.translate(x, y); ctx.scale(p.s * scale, p.s * scale); ctx.globalAlpha = p.a;
  ctx.font = `700 ${size}px "Noto Sans SC", "JetBrains Mono", sans-serif`;
  const tw = ctx.measureText(s).width, padX = size * 0.7, padY = size * 0.38;
  ctx.fillStyle = bg; roundRect(ctx, -padX, -size - padY, tw + padX * 2, size + padY * 2, size * 0.32); ctx.fill();
  ctx.strokeStyle = color + '66'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, 0, 0);
  ctx.restore();
  return (tw + padX * 2) * p.s * scale;
}
// 对勾 / 叉（纯线条，不用 emoji）
function check(ctx, x, y, r, color, lw) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.9, y); ctx.lineTo(x - r * 0.15, y + r * 0.7); ctx.lineTo(x + r, y - r * 0.75); ctx.stroke(); ctx.restore();
}
function cross(ctx, x, y, r, color, lw) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - r * 0.7, y - r * 0.7); ctx.lineTo(x + r * 0.7, y + r * 0.7);
  ctx.moveTo(x + r * 0.7, y - r * 0.7); ctx.lineTo(x - r * 0.7, y + r * 0.7); ctx.stroke(); ctx.restore();
}

// ---- 顶部 chrome（不随页面滑动）----
function chrome(ctx) {
  ctx.fillStyle = '#010409'; ctx.fillRect(0, 0, W, 64);
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 64.5); ctx.lineTo(W, 64.5); ctx.stroke();
  // 搜索框
  ctx.fillStyle = C.panel2; roundRect(ctx, 48, 14, 300, 36, 6); ctx.fill();
  ctx.strokeStyle = C.border; ctx.stroke();
  ctx.save(); ctx.strokeStyle = C.muted; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(68, 30, 8, 0, Math.PI * 2); ctx.moveTo(74, 36); ctx.lineTo(81, 43); ctx.stroke(); ctx.restore();
  text(ctx, '搜索或跳转…', 96, 39, 20, { color: C.faint });
  // 右侧：头像圆 + 三个小圆点占位
  for (let i = 0; i < 3; i++) { ctx.fillStyle = C.panel2; ctx.beginPath(); ctx.arc(1750 + i * 44, 32, 12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#30363d'; ctx.beginPath(); ctx.arc(1688, 32, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f6feb33'; ctx.beginPath(); ctx.arc(1688, 32, 16, 0, Math.PI * 2); ctx.fill();
}

// ---- 页面框架：仓库页 ----
function repoPage(ctx, t) {
  // 面包屑 + 仓库名（打字机）
  const name = 'codeman / any-program';
  const n = typed(t, T * 1, name.length, name.length / (T * 3));
  text(ctx, name.slice(0, n), 260, 148, 44, { w: 800, mono: true, color: '#e6edf3' });
  // 光标
  if (n < name.length && Math.floor(t / (T / 2)) % 2 === 0) {
    ctx.font = '800 44px "JetBrains Mono", monospace';
    const wch = ctx.measureText(name.slice(0, n)).width;
    ctx.fillStyle = C.blue; ctx.fillRect(260 + wch + 3, 118, 22, 38);
  }
  if (n >= name.length) badge(ctx, 'Public', 260 + (() => { ctx.font = '800 44px "JetBrains Mono", monospace'; return ctx.measureText(name).width; })() + 40, 148, 22, C.muted, '#6e768125', t, T * 2 + T / 2);
  // 标签栏
  const tabs = ['Code', 'Issues  0', 'Pull requests  1', 'Actions  9'];
  let tx = 260;
  tabs.forEach((tb, i) => {
    const r = rise(t, T * 2 + i * T / 2, 0.24, 12);
    ctx.globalAlpha = r.a;
    const act = i === 0;
    text(ctx, tb, tx, 226 + r.dy, 26, { color: act ? '#e6edf3' : C.muted, w: act ? 700 : 400 });
    if (act) { ctx.strokeStyle = '#f78166'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tx, 240 + r.dy); ctx.lineTo(tx + ctx.measureText(tb).width, 240 + r.dy); ctx.stroke(); }
    tx += 80 + ctx.measureText(tb).width + 36; ctx.globalAlpha = 1;
  });
  // README 面板
  ctx.fillStyle = C.panel; roundRect(ctx, 260, 272, 1400, 560, 6); ctx.fill();
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = C.panel2; roundRect(ctx, 261, 273, 1398, 54, 5); ctx.fill();
  // 书本图标
  ctx.save(); ctx.strokeStyle = C.muted; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(300, 300, 13, Math.PI * 0.85, Math.PI * 0.15, true); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300, 288); ctx.lineTo(300, 312); ctx.stroke(); ctx.restore();
  text(ctx, 'README.md', 330, 308, 24, { color: C.text });
  text(ctx, '（正在渲染）', 1500, 308, 20, { color: C.faint, mono: true, align: 'right' });
}

// ---- S2：痛点内容 ----
const PAINS = [
  '不会写提示词，AI 答非所问',
  '怕烧 token，越用越心疼',
  '环境配置、部署上线全卡住',
  '做到一半，烂尾没人收',
];
const ERRS = [
  ['$ npm run deploy', C.text],
  ['npm ERR! missing script: 上线', C.red],
  ["ModuleNotFoundError: No module named '勇气'", C.red],
  ['$ git push --force   # 没用', C.text],
  ['error: 部署失败 (exit 1)', C.red],
  ['# 本月 token 账单：¥86.40', C.orange],
];
function problemContent(ctx, t) {
  // 标题（打字机 b4–b8）
  const title = '想用 AI，但不会用？';
  const n = typed(t, T * 4, title.length, title.length / (T * 4));
  const tt = rise(t, T * 4, 0.2, 10);
  ctx.globalAlpha = tt.a;
  text(ctx, title.slice(0, n), 330, 420, 56, { w: 700, color: '#e6edf3' });
  if (n < title.length && Math.floor(t / (T / 2)) % 2 === 0) {
    ctx.font = '700 56px "Noto Sans SC", sans-serif';
    ctx.fillStyle = C.blue; ctx.fillRect(330 + ctx.measureText(title.slice(0, n)).width + 4, 378, 12, 44);
  }
  ctx.globalAlpha = 1;
  // 四条痛点：b8/10/12/14，一拍两条错位弹入
  PAINS.forEach((p, i) => {
    const t0 = T * (8 + i * 2);
    const r = rise(t, t0, 0.24, 18);
    if (!r.a) return;
    ctx.save(); ctx.translate(330, 505 + i * 64 + r.dy); ctx.globalAlpha = r.a;
    // 拍点小抖动
    ctx.translate(0, -pulse(t, t0, 2, 0.22));
    cross(ctx, 14, -12, 12, C.red, 4);
    text(ctx, p, 48, 0, 38, { color: C.text });
    ctx.restore();
  });
  // 终端窗口 b16 滑入
  const tr = rise(t, T * 16, 0.3, 40);
  if (tr.a > 0) {
    ctx.save(); ctx.translate(330, 790 + tr.dy); ctx.globalAlpha = tr.a;
    ctx.fillStyle = C.black; roundRect(ctx, 0, 0, 1260, 268, 8); ctx.fill();
    ctx.strokeStyle = C.border; ctx.stroke();
    ctx.fillStyle = '#161b22'; roundRect(ctx, 1, 1, 1258, 42, 7); ctx.fill();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(28 + i * 26, 22, 7, 0, Math.PI * 2); ctx.fill(); });
    text(ctx, 'bash — 想自己搞，结果', 108, 29, 20, { color: C.muted });
    ERRS.forEach(([line, col], i) => {
      const t0 = T * 16 + i * T;   // 每拍一行
      const shown = Math.min(line.length, Math.floor((t - t0) * (line.length / (T * 0.7))));
      if (shown <= 0) return;
      text(ctx, line.slice(0, shown), 28, 84 + i * 36, 25, { mono: true, color: col });
    });
    ctx.restore();
  }
}

// ---- S3：PR 页 ----
const DIFF = [
  '从需求到上线，全程我负责',
  '网站 / 小程序 / 脚本 / 自动化工具',
  'AI 应用搭建与接入',
  '先看效果，满意再付',
  '出问题我来修，直到你能用',
];
function prPage(ctx, t) {
  // PR 头
  const title = 'feat: 帮你做任何程序  #1';
  const n = typed(t, T * 28, title.length, title.length / (T * 4));
  text(ctx, title.slice(0, n), 260, 150, 42, { w: 800, color: '#e6edf3' });
  if (n >= title.length) {
    const merged = t >= T * 48;
    if (merged) badge(ctx, 'Merged', 260, 220, 24, '#ffffff', C.purple, t, T * 48, 1);
    else badge(ctx, 'Open', 260, 220, 24, '#ffffff', C.green, t, T * 32);
    text(ctx, 'codeman 想把 1 个提交合并进 main', 260 + (merged ? 150 : 110), 220, 22, { color: C.muted });
  }
  // diff 块
  const dr = rise(t, T * 33, 0.28, 24);
  if (dr.a) {
    ctx.save(); ctx.translate(260, 268 + dr.dy); ctx.globalAlpha = dr.a;
    ctx.fillStyle = C.panel; roundRect(ctx, 0, 0, 1400, 330, 6); ctx.fill();
    ctx.strokeStyle = C.border; ctx.stroke();
    ctx.fillStyle = C.panel2; roundRect(ctx, 1, 1, 1398, 46, 5); ctx.fill();
    text(ctx, 'SERVICE.md', 24, 31, 22, { mono: true, color: C.text });
    text(ctx, '+26 −0', 1360, 31, 22, { mono: true, color: C.greenBright, align: 'right' });
    ctx.fillStyle = '#033a16';
    ctx.fillRect(2, 48, 1396, 280);
    DIFF.forEach((line, i) => {
      const t0 = T * (34 + i * 2);
      const r = rise(t, t0, 0.22, 14);
      if (!r.a) return;
      ctx.save(); ctx.globalAlpha = r.a; ctx.translate(0, r.dy * 0.5);
      text(ctx, '+', 26, 96 + i * 62, 26, { mono: true, color: C.greenBright });
      text(ctx, line, 56, 96 + i * 62, 30, { color: '#aff5b4' });
      ctx.restore();
    });
    ctx.restore();
  }
  // Merged 印章砸落（记忆点）
  if (t >= T * 48) {
    const d = t - T * 48;
    const sc = 1 + 0.55 * Math.exp(-d / 0.09) * Math.cos(d * 46);
    const shake = 6 * Math.exp(-d / 0.14);
    ctx.save();
    ctx.globalAlpha = clamp01(d / 0.06);
    ctx.translate(1490 + (hash2(1, 2) - 0.5) * shake, 430 + shake * 0.6);
    ctx.rotate(-0.10);
    ctx.scale(sc, sc);
    ctx.font = '800 64px "JetBrains Mono", monospace';
    const tw = ctx.measureText('MERGED').width;
    ctx.fillStyle = '#a371f733'; roundRect(ctx, -tw / 2 - 34, -54, tw + 68, 86, 10); ctx.fill();
    ctx.strokeStyle = C.purple; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = C.purple; ctx.textAlign = 'center'; ctx.fillText('MERGED', 0, 10);
    ctx.restore();
  }
  // contribution 热力图 b48 扫掠
  const cols = 26, rows = 7, cs = 24, gap = 5;
  const gx = 260, gy = 660;
  const r = rise(t, T * 47, 0.3, 20);
  if (r.a) {
    ctx.save(); ctx.globalAlpha = r.a; ctx.translate(0, r.dy);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const h = hash2(i, j);
      const filled = (t - T * 48) / (T * 8) > i / cols;  // 扫掠填充
      const shade = h < 0.2 ? 0 : h < 0.45 ? 1 : h < 0.75 ? 2 : 3;
      ctx.fillStyle = !filled ? C.panel2 : ['#166d3b', '#2ea043', '#3fb950', '#56d364'][shade];
      roundRect(ctx, gx + i * (cs + gap), gy + j * (cs + gap), cs, cs, 4); ctx.fill();
    }
    text(ctx, '每个格子 = 一次交付', gx, gy + 7 * (cs + gap) + 42, 26, { color: C.muted });
    ctx.restore();
  }
}

// ---- S4：终端页 ----
const FLOW = [
  ['$ 你说一句需求', C.text],
  ['$ 我来写代码、跑测试、部署上线', C.text],
  ['$ 你只管用', C.text],
];
function termPage(ctx, t) {
  const tr = rise(t, T * 60, 0.3, 44);
  if (tr.a) {
    ctx.save(); ctx.translate(360, 240 + tr.dy); ctx.globalAlpha = tr.a;
    ctx.fillStyle = C.black; roundRect(ctx, 0, 0, 1200, 420, 8); ctx.fill();
    ctx.strokeStyle = C.border; ctx.stroke();
    ctx.fillStyle = '#161b22'; roundRect(ctx, 1, 1, 1198, 42, 7); ctx.fill();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(28 + i * 26, 22, 7, 0, Math.PI * 2); ctx.fill(); });
    text(ctx, 'bash — 交付流程', 108, 29, 20, { color: C.muted });
    let lastY = 0, lastW = 0, lastOn = false;
    FLOW.forEach(([line, col], i) => {
      const t0 = T * (62 + i * 5);
      const shown = Math.min(line.length, Math.floor((t - t0) * (line.length / (T * 3))));
      if (shown <= 0) return;
      const y = 96 + i * 62;
      text(ctx, line.slice(0, shown), 32, y, 32, { mono: true, color: col });
      lastY = y; lastW = ctx.measureText(line.slice(0, shown)).width; lastOn = shown >= line.length;
    });
    // 光标：每半拍闪
    if (Math.floor(t / (T / 2)) % 2 === 0) { ctx.fillStyle = C.green; ctx.fillRect(36 + lastW, lastY - 30, 18, 36); }
    // All checks passed b80
    const cp = pop(t, T * 80, 0.3);
    if (cp.a) {
      ctx.save(); ctx.translate(600, 380); ctx.scale(cp.s, cp.s); ctx.globalAlpha = cp.a * (tr.a);
      check(ctx, 0, 0, 26, C.greenBright, 6);
      text(ctx, 'All checks passed', 44, 12, 34, { mono: true, color: C.greenBright });
      ctx.restore();
    }
    ctx.restore();
  }
  // 算账对比 b84
  const cp = pop(t, T * 84, 0.3);
  if (cp.a) {
    ctx.save(); ctx.translate(960, 780); ctx.scale(cp.s, cp.s); ctx.globalAlpha = cp.a;
    ctx.fillStyle = C.panel; roundRect(ctx, -620, -110, 1240, 220, 10); ctx.fill();
    ctx.strokeStyle = C.border; ctx.stroke();
    cross(ctx, -520, -38, 13, C.red, 4.5);
    text(ctx, '自己折腾：token 烧钱 + 好几个晚上', -480, -26, 32, { color: C.text });
    text(ctx, '¥86 + 3 晚', 520, -26, 30, { mono: true, color: C.red, align: 'right' });
    check(ctx, -520, 44, 15, C.greenBright, 5);
    text(ctx, '交给我：一次报价，做完验收', -480, 56, 32, { color: C.text });
    text(ctx, '满意再付', 520, 56, 30, { mono: true, color: C.greenBright, align: 'right' });
    ctx.restore();
  }
}

// ---- S5：CTA 页 ----
function ctaPage(ctx, t) {
  const r = rise(t, T * 86, 0.32, 50);
  if (!r.a) return;
  ctx.save(); ctx.globalAlpha = r.a; ctx.translate(0, r.dy);
  // 卡片
  const cxx = 960, cy = 480;
  const breath = 1 + pulse(t, T * 94, 0.012, 0.4);
  ctx.translate(cxx, cy); ctx.scale(breath, breath); ctx.translate(-cxx, -cy);
  ctx.fillStyle = C.panel; roundRect(ctx, 260, 200, 1400, 560, 12); ctx.fill();
  ctx.strokeStyle = C.border; ctx.lineWidth = 1; ctx.stroke();
  // 顶部标题 b88–92 打字
  const h = '想用 AI？把活交给我';
  const n = typed(t, T * 88, h.length, h.length / (T * 4));
  text(ctx, h.slice(0, n), 960, 330, 60, { w: 700, color: '#e6edf3', align: 'center' });
  // 微信大块 b94
  const wp = pop(t, T * 94, 0.32);
  if (wp.a) {
    ctx.save(); ctx.translate(960, 452); ctx.scale(wp.s, wp.s); ctx.globalAlpha = wp.a;
    ctx.font = '800 84px "JetBrains Mono", monospace';
    const s = '微信 17850523307';
    const tw = ctx.measureText(s).width;
    ctx.fillStyle = '#0d4429'; roundRect(ctx, -tw / 2 - 56, -86, tw + 112, 152, 16); ctx.fill();
    ctx.strokeStyle = C.greenBright; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#7ee787'; ctx.textAlign = 'center'; ctx.fillText(s, 0, 16);
    ctx.restore();
    // 复制按钮
    text(ctx, '[ 点击复制 ]', 960, 540, 24, { mono: true, color: C.blue, align: 'center' });
  }
  // 承诺行 b98
  const tp = rise(t, T * 98, 0.26, 12);
  if (tp.a) {
    ctx.save(); ctx.globalAlpha = tp.a * r.a; ctx.translate(0, tp.dy);
    ctx.font = '700 30px "Noto Sans SC", sans-serif';
    const s = '先看效果，满意再付';
    const tw = ctx.measureText(s).width;
    check(ctx, 960 - tw / 2 - 32, 612, 13, C.greenBright, 4.5);
    text(ctx, s, 960, 622, 30, { color: C.greenBright, align: 'center', w: 700 });
    ctx.restore();
  }
  // 配文 b100
  const sub = rise(t, T * 100, 0.3, 16);
  if (sub.a) {
    ctx.globalAlpha = sub.a * r.a;
    text(ctx, '从想法到上线，只差一条微信', 960, 700 + sub.dy, 34, { color: C.muted, align: 'center' });
  }
  // 底部落版：仓库名 + 光标 b104
  const lp = rise(t, T * 104, 0.3, 14);
  if (lp.a) {
    ctx.globalAlpha = lp.a * r.a;
    text(ctx, 'codeman / any-program — 已上线', 960, 950 + lp.dy, 26, { mono: true, color: C.faint, align: 'center' });
    if (Math.floor(t / (T / 2)) % 2 === 0) {
      ctx.font = '400 26px "JetBrains Mono", monospace';
      const wch = ctx.measureText('codeman / any-program — 已上线').width;
      ctx.fillStyle = C.faint; ctx.fillRect(960 + wch / 2 + 10, 928 + lp.dy, 12, 24);
    }
  }
  ctx.restore();
}

// ---- 相机（页面纵向滚动跳切）----
function camY(t) {
  // 各镜头起点 → 页面偏移 = 场景序号 * H
  let seg = 0;
  for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].start) seg = i;
  const s = SHOTS[seg];
  const prev = seg > 0 ? SHOTS[seg - 1].end : 0;
  const TR = 0.26; // 跳切时长
  if (seg === 0) return 0;
  const p = eInOut(clamp01((t - prev) / TR));
  return (seg - 1 + p) * H;
}

// ---- 主渲染 ----
export function render(ctx, t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  const cy = camY(t);
  const segs = new Set([Math.floor(cy / H + 0.5)]);
  const draw = [
    [0, (c) => { repoPage(c, t); problemContent(c, t); }],
    [1, (c) => prPage(c, t)],
    [2, (c) => termPage(c, t)],
    [3, (c) => ctaPage(c, t)],
  ];
  for (const [k, fn] of draw) {
    const off = k * H - cy;
    if (off < -H || off > H) continue;
    ctx.save(); ctx.translate(0, off); fn(ctx); ctx.restore();
  }
  chrome(ctx);
}
