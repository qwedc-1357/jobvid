// timeline.js — 唯一时间真相
export const FPS = 30;
export const SIZE = [1920, 1080];
export const BPM = 123;
export const B = 60 / BPM;          // 0.4878s 一拍
export const BAR = B * 4;           // 1.9512s 一小节
export const DUR = BAR * 27;        // 52.683s
export const LOOP = false;

// 镜头（滚动跳切段）
export const SHOTS = [
  { id: 'repo', start: 0,        end: BAR * 7,  note: 'hook+痛点' },
  { id: 'pr',   start: BAR * 7,  end: BAR * 15, note: 'PR 合并+热力图' },
  { id: 'term', start: BAR * 15, end: BAR * 22, note: '交付流程' },
  { id: 'cta',  start: BAR * 22, end: DUR,      note: '微信落版' },
];

// 刻意停留（落版）
export const HOLDS = [[B * 104, B * 4]];

// 重拍（呼吸/砸落）
export const DROPS = [B * 48, B * 80, B * 94];

export const at = (beat) => beat * B;          // 拍 → 秒
export const bar = (n) => n * BAR;             // 小节 → 秒
