// Everything that stands still: signs, buildings, road, harbour.
import * as THREE from 'three';
import { rideProjects, ROAD_LENGTH as LENGTH } from '../data/ride';

export const uBend = { value: new THREE.Vector2() };
/** Bends the straight world into curves and hills. Every material must go through this. */
export function bend(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uBend = uBend;
    s.vertexShader =
      'uniform vec2 uBend;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nfloat bd=max(-mvPosition.z,0.0);mvPosition.xy+=uBend*bd*bd;gl_Position=projectionMatrix*mvPosition;'
      );
  };
  return m;
}
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tex = (c, o = {}) =>
  Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }, o);

export const NEON = [
  '#ff2f4f',
  '#ff3d8b',
  '#ff8a1f',
  '#ffd23f',
  '#38ff9c',
  '#35e6ff',
  '#5a8bff',
  '#d95cff',
];
const ZH = '900 PX "Noto Sans TC","PingFang HK","PingFang TC","Microsoft JhengHei",sans-serif';
const LAT = 'italic 800 PX Archivo,sans-serif';

/* ---------- neon drawing ---------- */
function tube(g, col, w, path) {
  // a glass tube: halo, colour, hot core
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.shadowColor = col;
  g.shadowBlur = w * 6;
  g.strokeStyle = col;
  g.lineWidth = w;
  path(g);
  path(g);
  g.shadowBlur = 0;
  g.globalAlpha = 0.85;
  g.strokeStyle = '#fff';
  g.lineWidth = w * 0.32;
  path(g);
  g.restore();
}
function neon(g, t, x, y, size, col, font = ZH, maxW) {
  g.font = font.replace('PX', size + 'px');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (maxW) {
    const w = g.measureText(t).width;
    if (w > maxW) {
      size *= maxW / w;
      g.font = font.replace('PX', size + 'px');
    }
  }
  g.save();
  g.globalAlpha = 0.5;
  g.fillStyle = col;
  g.fillText(t, x, y);
  g.restore();
  tube(g, col, Math.max(2.5, size * 0.035), (c) => c.strokeText(t, x, y));
}
const rr = (x, y, w, h, r) => (g) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.stroke();
};

const VERT = [
  '茶餐廳',
  '麻雀館',
  '海鮮酒家',
  '大押',
  '藥房',
  '燒味',
  '雲吞麵',
  '金行',
  '鐘錶',
  '眼鏡',
  '涼茶',
  '餅店',
  '理髮',
  '旅館',
  '書店',
  '跌打',
  '冰室',
  '糖水',
  '粥麵',
  '火鍋',
  '影樓',
  '唱片',
  '電器',
  '酒家',
  '港式奶茶',
  '菠蘿包',
  '魚蛋',
  '小巴站',
  '的士站',
  '香港',
  '夜香港',
  '大酒店',
];
const HORZ = [
  '茶餐廳',
  '海鮮酒家',
  '雲吞麵家',
  '金行',
  '大藥房',
  '電器行',
  '冰室',
  '火鍋',
  '麻雀',
  '旅館',
  '港式奶茶',
  '餅店',
  '唱片影樓',
  '眼鏡',
  '糖水',
  '燒味',
];
const CW = 256,
  CH = 768;
export function makeSignAtlas(small) {
  const k = small ? 0.5 : 1,
    [c, g] = canvas(4096 * k, 2048 * k);
  g.scale(k, k);
  VERT.forEach((t, i) => {
    const x = (i % 16) * CW,
      y = Math.floor(i / 16) * CH,
      a = NEON[i % 8],
      b = NEON[(i * 3 + 5) % 8],
      n = t.length;
    g.save();
    g.beginPath();
    g.rect(x, y, CW, CH);
    g.clip();
    const dark = ['#12060c', '#06101a', '#150a03', '#0a0616'][i % 4];
    g.fillStyle = dark;
    g.fillRect(x, y, CW, CH);
    const gr = g.createRadialGradient(x + 128, y + 384, 20, x + 128, y + 384, 420);
    gr.addColorStop(0, a + '55');
    gr.addColorStop(1, a + '08');
    g.fillStyle = gr;
    g.fillRect(x, y, CW, CH);
    tube(g, b, 7, rr(x + 16, y + 16, CW - 32, CH - 32, 26));
    if (i % 3) tube(g, a, 4, rr(x + 34, y + 34, CW - 68, CH - 68, 16));
    const top = i % 4 === 1 ? 120 : 0;
    if (top) {
      // little emblem: rising rays
      for (let r = 0; r < 7; r++) {
        const q = Math.PI * (1 + r / 6);
        tube(g, pick(NEON), 5, (d) => {
          d.beginPath();
          d.moveTo(x + 128 + Math.cos(q) * 26, y + 132 + Math.sin(q) * 26);
          d.lineTo(x + 128 + Math.cos(q) * 72, y + 132 + Math.sin(q) * 72);
          d.stroke();
        });
      }
    }
    const free = CH - 100 - top,
      s = Math.min(168, (free / n) * 0.86);
    [...t].forEach((ch, j) => neon(g, ch, x + 128, y + 50 + top + (free * (j + 0.5)) / n, s, a));
    g.restore();
  });
  HORZ.forEach((t, i) => {
    const x = (i % 8) * 512,
      y = 1536 + Math.floor(i / 8) * 256,
      a = NEON[(i * 5 + 1) % 8],
      b = NEON[(i + 3) % 8];
    g.save();
    g.beginPath();
    g.rect(x, y, 512, 256);
    g.clip();
    g.fillStyle = '#0d0711';
    g.fillRect(x, y, 512, 256);
    g.fillStyle = a + '22';
    g.fillRect(x, y, 512, 256);
    tube(g, b, 7, rr(x + 16, y + 16, 480, 224, i % 2 ? 100 : 18));
    neon(g, t, x + 256, y + 132, 150, a, ZH, 400);
    g.restore();
  });
  g.fillStyle = '#fff';
  g.fillRect(3584, 1792, 512, 256); // last cell stays white for plain-coloured parts
  return tex(c);
}
const vUV = (i) => [(i % 16) / 16, 1 - (Math.floor(i / 16) + 1) * 0.375, 1 / 16, 0.375];
const hUV = (i) => [(i % 8) / 8, 1 - (1536 + (Math.floor(i / 8) + 1) * 256) / 2048, 1 / 8, 1 / 8];

export function makeFacadeAtlas(small) {
  const k = small ? 0.5 : 1,
    [c, g] = canvas(2048 * k, 2048 * k);
  g.scale(k, k);
  const base = ['#4a4358', '#3f5058', '#5a4450', '#4d4a3e'];
  for (let f = 0; f < 4; f++) {
    const X = f * 512;
    g.fillStyle = base[f];
    g.fillRect(X, 0, 512, 1024);
    const cols = [5, 4, 6, 5][f],
      rows = [11, 10, 12, 11][f],
      cw = 512 / cols,
      rh = 1024 / rows;
    for (let r = 0; r < rows; r++) {
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.fillRect(X, r * rh + rh - 9, 512, 9);
      g.fillStyle = 'rgba(255,255,255,.07)';
      g.fillRect(X, r * rh + rh - 13, 512, 4);
      for (let q = 0; q < cols; q++) {
        const x = X + q * cw + cw * 0.14,
          y = r * rh + rh * 0.16,
          w = cw * 0.72,
          h = rh * 0.52,
          lit = rnd();
        g.fillStyle =
          lit < 0.4
            ? pick(['#ffcf7a', '#ffe3a8', '#ffb45c', '#d8f3ff', '#bfe6ff', '#ffc0d9'])
            : '#120f1d';
        g.fillRect(x, y, w, h);
        if (lit < 0.4) {
          g.fillStyle = 'rgba(60,20,20,.35)';
          g.fillRect(x, y, w * (0.15 + rnd() * 0.35), h);
          if (rnd() < 0.3) {
            g.fillStyle = 'rgba(20,10,25,.8)';
            g.beginPath();
            g.arc(x + w * 0.65, y + h * 0.62, 7, 0, 7);
            g.fillRect(x + w * 0.65 - 10, y + h * 0.7, 20, h * 0.3);
            g.fill();
          }
        }
        g.strokeStyle = 'rgba(20,16,30,.9)';
        g.lineWidth = 3;
        g.strokeRect(x, y, w, h);
        g.beginPath();
        g.moveTo(x + w / 2, y);
        g.lineTo(x + w / 2, y + h);
        g.moveTo(x, y + h * 0.35);
        g.lineTo(x + w, y + h * 0.35);
        g.stroke();
        if (rnd() < 0.55) {
          g.fillStyle = '#8d8a94';
          g.fillRect(x + w * 0.5, y + h + 3, w * 0.42, 17);
          g.fillStyle = '#34303f';
          g.fillRect(x + w * 0.54, y + h + 7, w * 0.2, 9);
          g.fillStyle = 'rgba(0,0,0,.2)';
          g.fillRect(x + w * 0.6, y + h + 20, 4, 40);
        }
        if (rnd() < 0.2)
          for (let l = 0; l < 4; l++) {
            g.fillStyle = pick(['#c9d3e6', '#b04a5c', '#4a78a8', '#d8b85a']);
            g.fillRect(x + (l * w) / 4, y + h * 0.55, w / 5, h * 0.42);
          }
      }
    }
    let gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, 'rgba(10,6,26,.82)');
    gr.addColorStop(0.55, 'rgba(18,8,34,.42)');
    gr.addColorStop(1, 'rgba(30,8,30,0)');
    g.fillStyle = gr;
    g.fillRect(X, 0, 512, 1024);
    g.globalCompositeOperation = 'screen';
    gr = g.createLinearGradient(0, 480, 0, 1024);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(
      1,
      ['rgba(190,30,90,.6)', 'rgba(20,130,160,.55)', 'rgba(190,80,20,.55)', 'rgba(120,40,190,.55)'][
        f
      ]
    );
    g.fillStyle = gr;
    g.fillRect(X, 400, 512, 624);
    g.globalCompositeOperation = 'source-over';
  }
  for (let i = 0; i < 8; i++) {
    // shops
    const x = (i % 4) * 512,
      y = 1024 + Math.floor(i / 4) * 256;
    g.fillStyle = '#17121f';
    g.fillRect(x, y, 512, 256);
    if (i === 3 || i === 6) {
      g.fillStyle = '#3a3a48';
      g.fillRect(x + 14, y + 60, 484, 196);
      g.fillStyle = '#262633';
      for (let l = 0; l < 16; l++) g.fillRect(x + 14, y + 62 + l * 12, 484, 4);
      g.fillStyle = pick(NEON) + '66';
      g.font = '700 60px sans-serif';
      g.fillRect(x + 320, y + 130, 90, 60);
    } else {
      const gr = g.createLinearGradient(0, y + 60, 0, y + 256),
        h = pick(['#ffdf9a', '#fff0d0', '#c8f4ff', '#ffc48a']);
      gr.addColorStop(0, h);
      gr.addColorStop(1, '#a8562a');
      g.fillStyle = gr;
      g.fillRect(x + 14, y + 60, 484, 190);
      for (let s = 0; s < 3; s++)
        for (let b = 0; b < 17; b++) {
          g.fillStyle = pick(['#b83040', '#e8b030', '#2a7a68', '#3a4a90', '#f4e8d0', '#7a3020']);
          const bh = 18 + rnd() * 20;
          g.fillRect(x + 24 + b * 28, y + 118 + s * 46 - bh, 22, bh);
        }
      g.fillStyle = '#1a1020';
      for (const q of [10, 170, 335, 494]) g.fillRect(x + q, y + 56, 8, 200);
      g.fillStyle = 'rgba(15,8,20,.9)';
      g.fillRect(x + 200, y + 150, 40, 106);
      g.beginPath();
      g.arc(x + 220, y + 138, 16, 0, 7);
      g.fill();
    }
    const ac = NEON[(i * 3) % 8];
    g.fillStyle = ac;
    g.fillRect(x, y + 8, 512, 46);
    g.fillStyle = '#fff';
    g.font = ZH.replace('PX', '38px');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#1a0a14';
    g.fillText(HORZ[(i * 3 + 2) % 16], x + 256, y + 32);
  }
  g.fillStyle = '#fff';
  g.fillRect(0, 1600, 64, 64);
  return tex(c);
}
const WHITE = [0.01, 0.2, 0.005, 0.005];

/* ---------- merged geometry builder ---------- */
export class Geo {
  constructor(white = WHITE) {
    this.w = white;
    this.p = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  quad(a, b, c, d, uv = this.w, col = [1, 1, 1]) {
    // counter-clockwise from bottom left
    const n = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d);
    const [x, y, w, h] = uv;
    this.u.push(x, y, x + w, y, x + w, y + h, x, y + h);
    for (let q = 0; q < 4; q++) this.c.push(...col);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  box(x0, y0, z0, x1, y1, z1, col, f = {}) {
    // f: per-face {uv,col}; faces r l t b n(+z) s(-z)
    const dim = this.dim ?? 1,
      sh = (k) => col.map((v) => v * k * dim),
      F = (k, d) => (f[k] === null ? null : { uv: this.w, col: sh(d), ...(f[k] || {}) });
    const q = (o, a, b, c, d) => o && this.quad(a, b, c, d, o.uv, o.col);
    q(F('n', 1), [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    q(F('s', 0.7), [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q(F('r', 0.85), [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    q(F('l', 0.85), [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q(F('t', 0.55), [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    q(F('b', 1.1), [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

/* ---------- street blocks ---------- */
export const BLOCK = 48,
  VARIANTS = 6;
function makeBlock(v) {
  const s = new Geo(),
    n = new Geo([0.93, 0.05, 0.005, 0.005]),
    dark = [0.05, 0.035, 0.07];
  s.dim = 0.3;
  const face = (uv, k = 1) => ({ uv, col: [k, k, k] });
  for (const sd of [-1, 1]) {
    const X = (a) => sd * a,
      bx = (a, y0, z0, b, y1, z1, ...r) =>
        s.box(Math.min(X(a), X(b)), y0, z0, Math.max(X(a), X(b)), y1, z1, ...r);
    bx(8.6, 0, -BLOCK, 12.6, 0.16, 0, [0.2, 0.16, 0.25]);
    bx(8.5, 0, -BLOCK, 8.7, 0.18, 0, [0.42, 0.36, 0.46]);
    for (let b = 0; b < 3; b++) {
      const z1 = -b * 16,
        z0 = z1 - 16 + (rnd() < 0.3 ? 1.2 : 0),
        h = 26 + rnd() * 26,
        set = rnd() * 1.4,
        f = Math.floor(rnd() * 4),
        wall = {
          uv: [f / 4 + 0.001, 0.5, 0.248, 0.5 * Math.min(1, h / 42)],
          col: [0.72, 0.68, 0.78],
        };
      const inner = sd < 0 ? 'r' : 'l';
      bx(12.6 + set, 4.4, z0, 28, h, z1, [0.09, 0.07, 0.13], {
        [inner]: wall,
        n: { ...wall, col: [0.3, 0.26, 0.4] },
        s: null,
      });
      for (let q = 0; q < 2; q++) {
        const i = Math.floor(rnd() * 8),
          za = z1 - q * 8,
          zb = Math.max(z0, za - 8);
        bx(12.6, 0.1, zb, 28, 4.4, za, [0.06, 0.05, 0.08], {
          [inner]: {
            uv: [(i % 4) / 4 + 0.001, 0.375 - Math.floor(i / 4) * 0.125 + 0.001, 0.248, 0.123],
            col: [0.62, 0.55, 0.55],
          },
          s: null,
          n: null,
        });
      }
      bx(9.4, 4.3, z0, 12.7 + set, 4.75, z1, [0.16, 0.12, 0.2], { b: { col: [0.2, 0.12, 0.13] } }); // covered walkway
      for (const z of [z0 + 0.6, z1 - 0.8])
        bx(9.5, 0.1, z - 0.35, 10.1, 4.3, z + 0.35, [0.28, 0.2, 0.3]);
      for (let a = 0; a < 7; a++) {
        const y = 7 + rnd() * (h - 12),
          z = z0 + 1 + rnd() * 13;
        bx(12.6 + set - 0.65, y, z, 12.7 + set, y + 0.6, z + 1, [0.36, 0.33, 0.42]);
      }
      // perpendicular signs hanging over the street
      const count = 2 + Math.floor(rnd() * 2.4);
      for (let q = 0; q < count; q++) {
        const z = z1 - 2 - (q * 13) / count - rnd() * 2,
          tall = rnd() < 0.66,
          i = Math.floor(rnd() * (tall ? 32 : 15));
        const w = tall ? 1.7 + rnd() * 1.5 : 4 + rnd() * 3.2,
          hh = tall ? w * 3 : w / 2,
          y = 5.6 + rnd() * 8 + (tall ? 0 : 1),
          out = 12.2 - (tall ? rnd() * 2.4 : rnd() * 1.5),
          a = out - w,
          uv = tall ? vUV(i) : hUV(i),
          k = 1.15;
        n.box(Math.min(X(a), X(out)), y, z - 0.16, Math.max(X(a), X(out)), y + hh, z + 0.16, dark, {
          n: face(uv, k),
          s: face(uv, k),
        });
        bx(out - 0.1, y + hh - 0.3, z - 0.05, 13 + set, y + hh - 0.16, z + 0.05, [0.3, 0.26, 0.34]);
        bx(a + 0.2, y + hh + 0.5, z - 0.03, 13 + set, y + hh + 0.58, z + 0.03, [0.2, 0.17, 0.25]);
        bx(a + 0.2, y + hh, z - 0.03, a + 0.27, y + hh + 0.55, z + 0.03, [0.2, 0.17, 0.25]);
      }
      if (rnd() < 0.75) {
        const i = Math.floor(rnd() * 15),
          w = 7 + rnd() * 4,
          y = 8 + rnd() * 9,
          z = z1 - 2;
        n.box(
          ...(sd < 0
            ? [X(12.5 + set), y, z - w, X(12.2 + set), y + w / 2, z]
            : [X(12.2 + set), y, z - w, X(12.5 + set), y + w / 2, z]),
          dark,
          { [inner]: face(hUV(i), 1.1) }
        );
      }
      {
        const c = new THREE.Color(pick(NEON));
        const col = [c.r * 1.6, c.g * 1.6, c.b * 1.6];
        n.box(
          ...(sd < 0
            ? [X(9.42), 4.42, z0 + 0.3, X(9.32), 4.54, z1 - 0.3]
            : [X(9.32), 4.42, z0 + 0.3, X(9.42), 4.54, z1 - 0.3]),
          col
        );
      }
    }
    for (let z = 0; z > -BLOCK; z -= 4) {
      bx(8.75, 0.16, z - 0.06, 8.83, 1.1, z, [0.4, 0.38, 0.48]);
      if (z > -44 || v % 2)
        for (const y of [0.55, 1.05]) bx(8.76, y, z - 4, 8.82, y + 0.05, z, [0.48, 0.45, 0.56]);
    }
    for (const z of [-10, -34]) {
      bx(9.0, 0.1, z - 0.09, 9.18, 9, z + 0.09, [0.3, 0.28, 0.36]);
      bx(6.2, 8.9, z - 0.07, 9.18, 9.05, z + 0.07, [0.3, 0.28, 0.36]);
      n.box(
        Math.min(X(6), X(7.4)),
        8.76,
        z - 0.16,
        Math.max(X(6), X(7.4)),
        8.9,
        z + 0.16,
        [2.2, 1.7, 1.1]
      );
    }
    for (let q = 0; q < 7; q++) {
      // people under umbrellas
      const z = -rnd() * BLOCK,
        x = 9.6 + rnd() * 2.2,
        c = new THREE.Color(pick(NEON)),
        t = 0.12 + rnd() * 0.2;
      bx(x, 0.16, z, x + 0.42, 1.45, z + 0.3, [t, t * 0.8, t * 1.2]);
      bx(x + 0.08, 1.45, z + 0.03, x + 0.34, 1.75, z + 0.27, [0.45, 0.3, 0.26]);
      if (rnd() < 0.7) {
        bx(x - 0.4, 1.95, z - 0.4, x + 0.8, 2.03, z + 0.7, [
          c.r * 0.5 + 0.05,
          c.g * 0.5 + 0.05,
          c.b * 0.5 + 0.05,
        ]);
        bx(x - 0.15, 2.03, z - 0.15, x + 0.55, 2.13, z + 0.45, [c.r * 0.6, c.g * 0.6, c.b * 0.6]);
      }
    }
  }
  if (v === 2) {
    s.box(-13, 7.2, -30, 13, 7.6, -26.4, [0.3, 0.24, 0.34], { b: { col: [0.12, 0.06, 0.12] } });
    s.box(-13, 7.6, -26.6, 13, 8.8, -26.4, [0.4, 0.34, 0.44]);
    s.box(-13, 10.2, -30.3, 13, 10.5, -26.2, [0.2, 0.17, 0.25]);
    n.box(-12, 10.0, -26.8, 12, 10.1, -26.6, [1.7, 1.9, 2.1]);
  } // footbridge
  for (let z = -6; z > -BLOCK; z -= 14)
    s.box(-12.5, 14 + (z % 5), z, 12.5, 14.04 + (z % 5), z + 0.05, [0.08, 0.07, 0.1]);
  return [s.build(), n.build()];
}

function roadTexture() {
  const [c, g] = canvas(1024, 2048),
    S = 1024 / 17.4,
    px = (m) => (m + 8.7) * S;
  g.fillStyle = '#0d0a14';
  g.fillRect(0, 0, 1024, 2048);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.06})`;
    g.fillRect(rnd() * 1024, rnd() * 2048, 2 + rnd() * 3, 2 + rnd() * 8);
  }
  g.fillStyle = '#c9c2d2';
  for (const x of [-4.2, 4.2]) for (let y = 0; y < 2048; y += 512) g.fillRect(px(x) - 4, y, 8, 250);
  g.fillStyle = '#e0a92a';
  for (const x of [-0.18, 0.18, -8.25, 8.25, -8, 8]) g.fillRect(px(x) - 4, 0, 7, 2048);
  g.fillStyle = 'rgba(214,206,222,.85)';
  g.save();
  g.translate(px(-6.2), 1500);
  g.scale(0.9, 2.6);
  g.textAlign = 'center';
  g.font = ZH.replace('PX', '150px');
  g.fillText('慢', 0, 0);
  g.font = '800 58px Archivo,sans-serif';
  g.fillText('SLOW', 0, 72);
  g.restore();
  g.fillStyle = '#2a2433';
  g.beginPath();
  g.arc(px(2.4), 700, 26, 0, 7);
  g.fill();
  // wetness lives in alpha: lower alpha shows more of the mirrored street below
  const d = g.getImageData(0, 0, 1024, 2048),
    [n, ng] = canvas(16, 32);
  for (let i = 0; i < 512; i++) {
    ng.fillStyle = `rgb(${rnd() * 255},0,0)`;
    ng.fillRect(i % 16, i >> 4, 1, 1);
  }
  const [b, bg] = canvas(1024, 2048);
  bg.imageSmoothingQuality = 'high';
  bg.drawImage(n, 0, 0, 1024, 2048);
  const w = bg.getImageData(0, 0, 1024, 2048).data;
  for (let i = 0; i < w.length; i += 4) {
    const t = Math.min(1, Math.max(0, (w[i] / 255 - 0.3) * 2.4));
    d.data[i + 3] = 255 * (0.7 + 0.24 * t);
  }
  g.putImageData(d, 0, 0);
  return tex(c, { wrapT: THREE.RepeatWrapping });
}

function skylineTexture() {
  // Hong Kong Island across the harbour
  const [c, g] = canvas(2048, 512),
    base = 470;
  const T = (x, w, h, col, top) => {
    const gr = g.createLinearGradient(0, base - h, 0, base);
    gr.addColorStop(0, col);
    gr.addColorStop(1, '#2a1848');
    g.fillStyle = gr;
    g.beginPath();
    if (top === 'slope') {
      g.moveTo(x, base);
      g.lineTo(x, base - h * 0.85);
      g.lineTo(x + w * 0.5, base - h);
      g.lineTo(x + w, base - h * 0.7);
      g.lineTo(x + w, base);
    } else if (top === 'crown') {
      g.moveTo(x, base);
      g.lineTo(x, base - h * 0.9);
      g.lineTo(x + w * 0.18, base - h);
      g.lineTo(x + w * 0.82, base - h);
      g.lineTo(x + w, base - h * 0.9);
      g.lineTo(x + w, base);
    } else g.rect(x, base - h, w, h);
    g.fill();
    for (let y = base - h * 0.84; y < base - 6; y += 8)
      for (let q = x + 4; q < x + w - 5; q += 7)
        if (rnd() < 0.5) {
          g.fillStyle = pick(['#ffdf9a', '#bfeaff', '#fff', '#ffb0d0']);
          g.globalAlpha = 0.35 + rnd() * 0.6;
          g.fillRect(q, y, 3.4, 4);
          g.globalAlpha = 1;
        }
  };
  g.fillStyle = '#1b1036';
  g.beginPath();
  g.moveTo(0, base);
  for (let x = 0; x <= 2048; x += 32)
    g.lineTo(x, 300 - 90 * Math.sin((x / 2048) * 3.1) - 30 * Math.sin(x / 130));
  g.lineTo(2048, base);
  g.fill();
  for (let i = 0; i < 62; i++)
    T(
      i * 33 + rnd() * 12,
      24 + rnd() * 26,
      70 + rnd() * 120,
      pick(['#4a3a7a', '#3a4a8a', '#6a3a72'])
    );
  T(700, 74, 390, '#5a7ab0', 'crown');
  T(1130, 62, 345, '#4a6a9a', 'slope');
  T(1290, 58, 300, '#7a5a9a', 'crown');
  T(900, 50, 250, '#8a4a7a');
  tube(g, '#ffffff', 3, (d) => {
    d.beginPath();
    for (let y = 0; y < 4; y++) {
      const a = base - 20 - y * 66;
      d.moveTo(1132, a);
      d.lineTo(1190, a - 60);
      d.moveTo(1190, a);
      d.lineTo(1132, a - 60);
    }
    d.stroke();
  });
  tube(g, '#35e6ff', 4, (d) => {
    d.beginPath();
    d.moveTo(702, base);
    d.lineTo(702, base - 350);
    d.lineTo(714, base - 390);
    d.lineTo(760, base - 390);
    d.lineTo(772, base - 350);
    d.lineTo(772, base);
    d.stroke();
  });
  for (let i = 0; i < 16; i++) {
    g.save();
    const k = pick(NEON);
    g.shadowColor = k;
    g.shadowBlur = 16;
    g.fillStyle = k;
    g.fillRect(i * 128 + rnd() * 70, base - 90 - rnd() * 60, 40 + rnd() * 40, 15);
    g.restore();
  }
  return tex(c);
}

function gateTexture(p) {
  const [c, g] = canvas(2048, 576);
  g.fillStyle = '#0c0610';
  g.fillRect(0, 0, 2048, 576);
  g.fillStyle = p.color + '20';
  g.fillRect(0, 0, 2048, 576);
  tube(g, p.color, 13, rr(26, 26, 1996, 524, 60));
  tube(g, '#ffffff', 5, rr(54, 54, 1940, 468, 40));
  tube(g, p.color, 9, rr(92, 92, 470, 392, 24));
  neon(g, p.zh, 327, 296, 210, '#ff8a1f', ZH, 430);
  neon(g, p.name, 1282, 300, 300, p.color, LAT, 1300);
  return tex(c);
}

export async function buildCity(scene, small) {
  const signTex = makeSignAtlas(small),
    solid = bend(new THREE.MeshBasicMaterial({ map: makeFacadeAtlas(small), vertexColors: true })),
    glow = bend(new THREE.MeshBasicMaterial({ map: signTex, vertexColors: true }));
  const world = new THREE.Group(),
    mirror = new THREE.Group();
  mirror.scale.y = -1;
  scene.add(world, mirror);
  const prefab = Array.from({ length: VARIANTS }, (_, v) => makeBlock(v)),
    blocks = [];
  for (let i = 0; i < 12; i++) {
    const m = [];
    for (const root of [world, mirror]) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(prefab[0][0], solid), new THREE.Mesh(prefab[0][1], glow));
      g.children.forEach((q) => (q.frustumCulled = false));
      root.add(g);
      m.push(g);
    }
    blocks.push({ m, id: null });
  }
  const rt = roadTexture(),
    rg = new THREE.PlaneGeometry(17.4, 32, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, -16),
    rm = bend(new THREE.MeshBasicMaterial({ map: rt, transparent: true })),
    road = [];
  for (let i = 0; i < 17; i++) {
    const m = new THREE.Mesh(rg, rm);
    m.frustumCulled = false;
    world.add(m);
    road.push(m);
  }

  const steel = bend(new THREE.MeshBasicMaterial({ color: 0x3a3046 })),
    load = new THREE.TextureLoader(),
    gates = [];
  const addBoth = (m) => {
    world.add(m);
    const q = m.clone();
    mirror.add(q);
    return m;
  };
  const signage = (t, z, w, h, y, k = 1.25) => {
    const mat = bend(new THREE.MeshBasicMaterial({ map: t }));
    mat.color.setScalar(k);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 10, 1), mat);
    m.position.set(0, y, z);
    addBoth(m);
    const f = new Geo();
    f.box(-9.1, 0, z - 0.8, -8.7, y + h / 2 + 1, z - 0.3, [1, 1, 1]);
    f.box(8.7, 0, z - 0.8, 9.1, y + h / 2 + 1, z - 0.3, [1, 1, 1]);
    for (const q of [y - h / 2, y + h / 2])
      f.box(-9.1, q - 0.15, z - 0.7, 9.1, q + 0.15, z - 0.3, [1, 1, 1]);
    addBoth(new THREE.Mesh(f.build(), steel));
    return mat;
  };
  rideProjects.forEach((p) => {
    const z = -p.at;
    gates.push(signage(gateTexture(p), z, 17, 4.8, 9.4));
    const t = load.load(p.preview);
    t.colorSpace = THREE.SRGBColorSpace;
    for (const sd of [-1, 1]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(6.4, 4),
        bend(new THREE.MeshBasicMaterial({ map: t }))
      );
      m.position.set(sd * 11.4, 6.9, z + 14);
      m.rotation.y = -sd * 0.42;
      addBoth(m);
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 4.4),
        bend(new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(1.5) }))
      );
      b.position.copy(m.position);
      b.position.z -= 0.06;
      b.rotation.copy(m.rotation);
      addBoth(b);
    }
  });
  signage(gateTexture({ name: 'MAX CHU/', zh: '香港', k: '#ff6a1f' }), -LENGTH, 17.2, 5.2, 9.8);

  // harbour
  const plaza = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 70, 20, 10).rotateX(-Math.PI / 2),
    bend(new THREE.MeshBasicMaterial({ color: 0x1c1230 }))
  );
  plaza.position.set(0, -0.02, -LENGTH - 35);
  plaza.visible = false;
  world.add(plaza);
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 375),
    new THREE.MeshBasicMaterial({
      map: skylineTexture(),
      transparent: true,
      fog: false,
      opacity: 0,
      depthWrite: false,
    })
  );
  sky.position.set(0, 158, -LENGTH - 720);
  scene.add(sky);
  const refl = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 375),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: sky.material.map }, a: { value: 0 }, time: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D t;uniform float a,time;varying vec2 v;void main(){vec2 q=vec2(v.x+sin(v.y*260.+time*2.)*.0035,1.-v.y);vec4 c=texture2D(t,q);gl_FragColor=vec4(mix(vec3(.02,.012,.06),c.rgb,c.a*.6),a);}',
    })
  );
  refl.position.set(0, -217, -LENGTH - 720);
  scene.add(refl);
  const rail = new Geo();
  for (let x = -120; x < 120; x += 3)
    rail.box(x, 0, -LENGTH - 69, x + 0.12, 1.1, -LENGTH - 68.9, [1, 1, 1]);
  rail.box(-120, 1.05, -LENGTH - 69, 120, 1.17, -LENGTH - 68.86, [1, 1, 1]);
  world.add(new THREE.Mesh(rail.build(), bend(new THREE.MeshBasicMaterial({ color: 0x8a7a9a }))));

  // boats: a Star Ferry and a junk with red sails, each with a dim reflection
  const boats = new THREE.Group(),
    flat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }),
    wet = new THREE.MeshBasicMaterial({
      vertexColors: true,
      fog: false,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    });
  scene.add(boats);
  const boat = (draw, x, z) => {
    const q = new Geo();
    draw(q);
    const g = new THREE.Group(),
      geo = q.build(),
      m = new THREE.Mesh(geo, flat),
      r = new THREE.Mesh(geo, wet);
    r.scale.y = -1;
    g.add(m, r);
    g.position.set(x, -4, z);
    boats.add(g);
    return g;
  };
  const ferry = boat(
    (q) => {
      q.box(-15, 0, -3, 15, 2.6, 3, [0.02, 0.16, 0.09]);
      q.box(-13.5, 2.6, -2.8, 13.5, 4.8, 2.8, [0.6, 0.6, 0.62]);
      q.box(-13, 4.9, -2.8, 13, 7, 2.8, [0.6, 0.6, 0.62]);
      q.box(-14, 7, -3, 14, 7.4, 3, [0.02, 0.16, 0.09]);
      q.box(-1.3, 7.4, -1, 1.3, 10, 1, [0.55, 0.55, 0.58]);
      for (const y of [3.3, 5.5])
        for (let x = -12.4; x < 12; x += 1.7)
          q.box(x, y, 2.8, x + 1.2, y + 0.95, 2.86, [2.2, 1.6, 0.8]);
      for (const x of [-11, 8]) q.box(x, 7.4, -1.6, x + 3, 9.2, 1.6, [0.5, 0.5, 0.54]);
    },
    -40,
    -LENGTH - 190
  );
  const junk = boat(
    (q) => {
      q.quad([-9, 2.4, 1], [-6, 0, 1], [6, 0, 1], [9.5, 3.4, 1], undefined, [0.16, 0.06, 0.03]);
      for (const [x, w, h] of [
        [-5.5, 4.4, 9],
        [0, 6, 13],
        [5.6, 4, 8],
      ]) {
        q.box(x - 0.1, 2, 0, x + 0.1, h + 3, 0.2, [0.1, 0.05, 0.04]);
        for (let i = 0; i < 6; i++) {
          const a = (i * h) / 6,
            b = ((i + 1) * h) / 6 - 0.12,
            W = (y) => w * (0.62 + 0.38 * Math.sin((y / h) * 2.4 + 0.5));
          q.quad(
            [x - W(a) / 2, 3.2 + a, 0.4],
            [x + W(a) / 2, 3.2 + a + 0.5, 0.4],
            [x + W(b) / 2, 3.2 + b + 0.5, 0.4],
            [x - W(b) / 2, 3.2 + b, 0.4],
            undefined,
            [0.75 - i * 0.04, 0.05, 0.05]
          );
        }
      }
      q.box(-6, 2.6, 1, 6, 2.8, 1.1, [2.4, 1.4, 0.4]);
    },
    50,
    -LENGTH - 230
  );

  return {
    glow,
    gates,
    update(s, time) {
      const first = Math.floor((s - 30) / BLOCK);
      for (let j = 0; j < 12; j++) {
        const n = first + j,
          b = blocks[((n % 12) + 12) % 12];
        if (b.id !== n) {
          b.id = n;
          const v = ((n % VARIANTS) + VARIANTS) % VARIANTS,
            on = (n + 1) * BLOCK <= LENGTH + 4;
          for (const g of b.m) {
            g.position.z = -n * BLOCK;
            g.visible = on;
            g.children[0].geometry = prefab[v][0];
            g.children[1].geometry = prefab[v][1];
          }
        }
      }
      const r0 = Math.floor((s - 24) / 32);
      for (let j = 0; j < 17; j++) {
        const n = r0 + j,
          m = road[((n % 17) + 17) % 17];
        m.position.z = -n * 32;
        m.visible = (n + 1) * 32 <= LENGTH + 70;
      }
      const a = THREE.MathUtils.smoothstep(s, LENGTH - 420, LENGTH - 60);
      plaza.visible = boats.visible = a > 0;
      ferry.position.x = -46 + ((time * 2.2) % 110);
      junk.position.x = 62 - ((time * 0.9) % 60);
      sky.visible = refl.visible = a > 0;
      sky.material.opacity = a;
      refl.material.uniforms.a.value = a;
      refl.material.uniforms.time.value = time;
    },
  };
}
