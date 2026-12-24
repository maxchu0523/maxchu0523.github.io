// The motorcycle with its rider, and the traffic.
import * as THREE from 'three';
import { bend, Geo, rnd } from './city.js';

const V = (x, y, u) => new THREE.Vector3(x, y, -u); // u = metres forward
const std = (color, o = {}) =>
  bend(new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, ...o }));
const lamp = (r, g, b) =>
  bend(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: true }));

/** Extrudes a side profile [[u, y], ...] to width w, centred on x. */
function side(pts, w, mat, { smooth = false, bevel = 0.02 } = {}) {
  let P = pts.map(([u, y]) => new THREE.Vector2(u, y));
  if (smooth)
    P = new THREE.CatmullRomCurve3(
      P.map((q) => new THREE.Vector3(q.x, q.y, 0)),
      true,
      'centripetal'
    )
      .getPoints(pts.length * 5)
      .slice(0, -1)
      .map((q) => new THREE.Vector2(q.x, q.y));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P), {
    depth: Math.max(0.005, w - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  });
  g.translate(0, 0, -(w - bevel * 2) / 2).rotateY(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
function limb(a, b, r0, r1, mat) {
  const g = new THREE.Group(),
    d = b.clone().sub(a),
    m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 14), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const s = new THREE.Mesh(new THREE.SphereGeometry(r0, 14, 10), mat),
    e = new THREE.Mesh(new THREE.SphereGeometry(r1, 14, 10), mat);
  s.position.copy(a);
  e.position.copy(b);
  g.add(m, s, e);
  return g;
}
function label(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function makeBike() {
  const white = std(0xf1f3f7, { roughness: 0.18, metalness: 0.1 }),
    black = std(0x15151b, { roughness: 0.4 }),
    rubber = std(0x0b0b0e, { roughness: 0.85 }),
    orange = std(0xff5a10, { roughness: 0.28, emissive: 0x7a2000, emissiveIntensity: 0.55 }),
    metal = std(0xaeb4c0, { roughness: 0.2, metalness: 0.95 }),
    skin = std(0xc98d68, { roughness: 0.7 }),
    cloth = std(0xeef0f4, { roughness: 0.8 }),
    short = std(0x1c1d26, { roughness: 0.85 }),
    visor = std(0x07070c, { roughness: 0.05, metalness: 0.9 });
  const root = new THREE.Group(),
    lean = new THREE.Group();
  root.add(lean);
  const wheels = [];
  for (const [u, tw] of [
    [-0.7, 0.1],
    [0.72, 0.066],
  ]) {
    const w = new THREE.Group();
    w.position.copy(V(0, 0.33, u));
    const t = new THREE.Mesh(
      new THREE.TorusGeometry(0.255, 0.075, 14, 36).rotateY(Math.PI / 2),
      rubber
    );
    t.scale.x = tw / 0.07;
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.195, 0.022, 8, 32).rotateY(Math.PI / 2),
      orange
    );
    r.scale.x = 2;
    w.add(t, r);
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.19, 0.03).translate(0, 0.1, 0),
        orange
      );
      b.rotation.x = (i * Math.PI) / 3;
      w.add(b);
    }
    const d = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.012, 24).rotateZ(Math.PI / 2),
      metal
    );
    d.position.x = tw * 0.75;
    w.add(d);
    lean.add(w);
    wheels.push(w);
  }
  const L = (...m) => lean.add(...m);
  for (const x of [-0.12, 0.12]) {
    L(
      limb(V(x, 0.33, -0.7), V(x, 0.46, -0.12), 0.028, 0.036, orange),
      limb(V(x * 0.9, 0.33, 0.72), V(x * 0.9, 0.95, 0.46), 0.024, 0.032, metal)
    );
    for (const [a, b] of [
      [
        [-0.15, 0.45],
        [0.05, 0.75],
      ],
      [
        [0.05, 0.75],
        [0.2, 0.45],
      ],
      [
        [0.2, 0.45],
        [0.35, 0.8],
      ],
    ])
      L(limb(V(x * 1.15, a[1], a[0]), V(x * 1.15, b[1], b[0]), 0.018, 0.018, orange));
  }
  L(
    side(
      [
        [-0.2, 0.3],
        [0.28, 0.26],
        [0.36, 0.6],
        [-0.05, 0.68],
      ],
      0.24,
      black,
      { bevel: 0.04 }
    )
  );
  L(
    side(
      [
        [0.02, 0.25],
        [0.42, 0.24],
        [0.62, 0.38],
        [0.45, 0.5],
        [0.1, 0.42],
      ],
      0.32,
      white,
      { smooth: true }
    )
  );
  L(
    side(
      [
        [0.12, 0.66],
        [0.3, 0.46],
        [0.62, 0.42],
        [0.86, 0.72],
        [0.92, 0.86],
        [0.72, 1.04],
        [0.42, 0.98],
      ],
      0.38,
      white,
      { smooth: true, bevel: 0.05 }
    )
  );
  L(
    side(
      [
        [0.28, 0.6],
        [0.5, 0.54],
        [0.74, 0.76],
        [0.6, 0.8],
      ],
      0.4,
      orange,
      { bevel: 0.01 }
    ),
    side(
      [
        [0.36, 0.72],
        [0.62, 0.82],
        [0.58, 0.9],
        [0.4, 0.84],
      ],
      0.402,
      black,
      { bevel: 0.01 }
    )
  );
  L(
    side(
      [
        [-0.18, 0.8],
        [-0.05, 0.98],
        [0.2, 1.04],
        [0.4, 0.95],
        [0.34, 0.74],
        [0, 0.7],
      ],
      0.3,
      white,
      { smooth: true, bevel: 0.06 }
    )
  );
  L(
    side(
      [
        [-1.0, 1.0],
        [-0.92, 0.9],
        [-0.4, 0.74],
        [-0.12, 0.76],
        [-0.2, 0.86],
        [-0.7, 0.98],
      ],
      0.2,
      white,
      { smooth: true, bevel: 0.04 }
    ),
    side(
      [
        [-0.96, 1.03],
        [-0.62, 0.98],
        [-0.2, 0.86],
        [-0.24, 0.93],
        [-0.62, 1.05],
      ],
      0.19,
      black,
      { bevel: 0.02 }
    )
  );
  L(
    side(
      [
        [-1.0, 0.9],
        [-0.86, 0.5],
        [-0.83, 0.5],
        [-0.9, 0.92],
      ],
      0.12,
      black,
      { bevel: 0.01 }
    )
  );
  const glass = std(0x9fe8ff, { transparent: true, opacity: 0.35, roughness: 0.05 });
  L(
    side(
      [
        [0.5, 1.02],
        [0.82, 0.96],
        [0.62, 1.2],
        [0.5, 1.24],
      ],
      0.28,
      glass,
      { bevel: 0.03 }
    )
  );
  const ex = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.05, 0.46, 18).rotateX(Math.PI / 2 - 0.32),
    metal
  );
  ex.position.copy(V(0.2, 0.5, -0.62));
  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.03, 18).rotateX(Math.PI / 2 - 0.32),
    black
  );
  tip.position.copy(V(0.2, 0.575, -0.85));
  L(ex, tip, limb(V(0.17, 0.32, 0.1), V(0.2, 0.42, -0.4), 0.03, 0.04, metal));
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.7, 12).rotateX(Math.PI / 2 - 0.2),
    lamp(1.2, 3.2, 5)
  );
  flame.position.copy(V(0.2, 0.66, -1.22));
  flame.visible = false;
  L(flame);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.04), lamp(1.1, 0, 0.1));
  tail.position.copy(V(0, 0.95, -1.08));
  L(tail);
  for (const x of [-0.17, 0.17]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), lamp(3, 1.3, 0.1));
    b.position.copy(V(x, 0.88, -0.98));
    L(b);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.03), lamp(5, 5, 5.5));
    hl.position.copy(V(x * 0.5, 0.82, 0.96));
    L(hl);
  }
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.17),
    std(0xffffff, {
      map: label(256, 180, (g, w, h) => {
        g.fillStyle = '#f7c91b';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#111';
        g.font = '800 82px Archivo,sans-serif';
        g.textAlign = 'center';
        g.fillText('MC', w / 2, 78);
        g.fillText('2019', w / 2, 156);
      }),
      emissive: 0x443300,
    })
  );
  plate.position.copy(V(0, 0.68, -1.0));
  plate.rotation.x = -0.25;
  L(plate);
  for (const x of [-1, 1]) {
    L(limb(V(x * 0.1, 0.98, 0.5), V(x * 0.34, 0.95, 0.4), 0.018, 0.022, black));
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8).scale(1.3, 0.8, 0.5), black);
    m.position.copy(V(x * 0.34, 1.16, 0.58));
    L(m, limb(V(x * 0.16, 1.02, 0.6), V(x * 0.32, 1.15, 0.58), 0.01, 0.01, black));
  }

  // rider
  const body = new THREE.Group();
  lean.add(body);
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.17, 0.36, 8, 20).scale(1.12, 1, 0.8),
    cloth
  );
  torso.position.copy(V(0, 1.2, -0.12));
  torso.rotation.x = -0.72;
  body.add(torso);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 12).scale(1.05, 0.8, 1), short);
  hips.position.copy(V(0, 1.0, -0.34));
  body.add(hips);
  for (const x of [-1, 1]) {
    body.add(
      limb(V(x * 0.1, 1.0, -0.3), V(x * 0.23, 0.84, 0.1), 0.1, 0.082, short),
      limb(V(x * 0.23, 0.84, 0.1), V(x * 0.19, 0.44, -0.24), 0.066, 0.045, skin),
      limb(V(x * 0.19, 0.4, -0.3), V(x * 0.2, 0.39, -0.08), 0.05, 0.045, black)
    );
    body.add(
      limb(V(x * 0.19, 1.36, 0.06), V(x * 0.27, 1.22, 0.16), 0.078, 0.066, cloth),
      limb(V(x * 0.27, 1.22, 0.16), V(x * 0.32, 1.1, 0.24), 0.05, 0.045, skin),
      limb(V(x * 0.32, 1.1, 0.24), V(x * 0.31, 0.99, 0.42), 0.043, 0.036, skin)
    );
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), black);
    gl.position.copy(V(x * 0.31, 0.98, 0.42));
    body.add(gl);
  }
  const head = new THREE.Group();
  head.position.copy(V(0, 1.56, 0.2));
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.152, 24, 18).scale(0.93, 1.04, 1.12), black));
  const vz = new THREE.Mesh(
    new THREE.SphereGeometry(0.156, 24, 12, 0, Math.PI, 1.15, 0.62)
      .rotateY(Math.PI)
      .scale(0.93, 1.04, 1.12),
    visor
  );
  head.add(vz);
  const st = new THREE.Mesh(
    new THREE.TorusGeometry(0.147, 0.011, 6, 40, Math.PI).rotateY(Math.PI / 2).scale(1, 1.05, 1.13),
    orange
  );
  head.add(st);
  body.add(head);
  return { root, lean, body, head, wheels, tail, flame };
}

/* ---------- traffic ---------- */
function car(build) {
  // returns { solid, light, w, l }
  const s = new Geo(),
    n = new Geo(),
    o = build(s, n);
  return { solid: s.build(), light: n.build(), ...o };
}
/** A car body from a side profile: list of [u, y, halfWidth] rings, so roofs taper. */
function hull(s, rings, col) {
  // rings along u, each {u, y0, y1, w0, w1}
  for (let i = 0; i < rings.length; i++) {
    const a = rings[i],
      b = rings[i + 1],
      sh = (k) => col.map((v) => v * k),
      A = (x, y, r) => [x, y, -r.u];
    if (b) {
      s.quad(
        A(-a.w1, a.y1, a),
        A(a.w1, a.y1, a),
        A(b.w1, b.y1, b),
        A(-b.w1, b.y1, b),
        undefined,
        sh(1.05)
      );
      s.quad(
        A(a.w0, a.y0, a),
        A(b.w0, b.y0, b),
        A(b.w1, b.y1, b),
        A(a.w1, a.y1, a),
        undefined,
        sh(0.85)
      );
      s.quad(
        A(-b.w0, b.y0, b),
        A(-a.w0, a.y0, a),
        A(-a.w1, a.y1, a),
        A(-b.w1, b.y1, b),
        undefined,
        sh(0.85)
      );
    }
    if (i === 0)
      s.quad(
        A(-a.w0, a.y0, a),
        A(a.w0, a.y0, a),
        A(a.w1, a.y1, a),
        A(-a.w1, a.y1, a),
        undefined,
        sh(0.9)
      );
    if (!b)
      s.quad(
        A(a.w0, a.y0, a),
        A(-a.w0, a.y0, a),
        A(-a.w1, a.y1, a),
        A(a.w1, a.y1, a),
        undefined,
        sh(0.9)
      );
  }
}
const R = (u, y0, y1, w0, w1) => ({ u, y0, y1, w0, w1 });
const wheelsFor = (s, us, w, r = 0.33) => {
  for (const u of us)
    for (const x of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
          b = a + Math.PI / 6,
          X = x * w,
          P = (t, k) => [k, r + Math.sin(t) * r, -u + Math.cos(t) * r],
          c = [0.03, 0.03, 0.04];
        const o = x > 0 ? [P(b, X), P(a, X)] : [P(a, X), P(b, X)];
        s.quad([X, r, -u], o[0], o[1], [X, r, -u], undefined, c);
        const h = X - x * 0.22;
        if (x > 0) s.quad(P(a, h), P(b, h), P(b, X), P(a, X), undefined, c);
        else s.quad(P(b, h), P(a, h), P(a, X), P(b, X), undefined, c);
      }
};
const lights = (n, u0, u1, w, y) => {
  for (const x of [-1, 1]) {
    n.box(x * w - 0.17, y, -u0 - 0.02, x * w + 0.17, y + 0.16, -u0 + 0.03, [1.1, 0.0, 0.1]);
    n.box(x * w - 0.16, y - 0.05, -u1 - 0.03, x * w + 0.16, y + 0.12, -u1 + 0.02, [5, 4.6, 3.8]);
  }
};
const sedan = (body, roof) =>
  car((s, n) => {
    hull(
      s,
      [
        R(-2.25, 0.35, 0.86, 0.8, 0.76),
        R(-2.1, 0.24, 0.95, 0.85, 0.78),
        R(-0.9, 0.22, 0.98, 0.86, 0.8),
        R(0.9, 0.22, 0.96, 0.86, 0.8),
        R(2.05, 0.24, 0.8, 0.85, 0.76),
        R(2.25, 0.34, 0.68, 0.8, 0.72),
      ],
      body
    );
    hull(
      s,
      [
        R(-1.55, 0.94, 0.97, 0.76, 0.74),
        R(-0.95, 0.94, 1.42, 0.78, 0.62),
        R(0.25, 0.94, 1.44, 0.78, 0.62),
        R(0.98, 0.94, 0.97, 0.78, 0.74),
      ],
      [0.05, 0.06, 0.1]
    );
    hull(s, [R(-1.02, 1.4, 1.46, 0.66, 0.6), R(0.32, 1.4, 1.48, 0.66, 0.6)], roof);
    for (const x of [-1, 1]) s.box(x * 0.72 - 0.05, 0.95, 0.28, x * 0.72 + 0.05, 1.42, 0.38, roof);
    s.box(-0.8, 0.4, 2.24, 0.8, 0.52, 2.3, [0.5, 0.5, 0.55]);
    wheelsFor(s, [-1.35, 1.35], 0.87);
    lights(n, -2.25, 2.25, 0.6, 0.66);
    n.box(-0.22, 0.52, 2.27, 0.22, 0.66, 2.29, [0.9, 0.7, 0.1]);
    return { w: 0.92, l: 2.35 };
  });
const taxi = () => {
  const c = car((s, n) => {
    const t = sedan([0.62, 0.02, 0.03], [0.6, 0.62, 0.68]);
    return { w: t.w, l: t.l, t };
  });
  const n = new Geo();
  lights(n, -2.25, 2.25, 0.6, 0.66);
  n.box(-0.3, 1.5, 0.18, 0.3, 1.68, 0.34, [3.2, 2.8, 1.8]);
  n.box(-0.22, 0.52, 2.27, 0.22, 0.66, 2.29, [0.9, 0.7, 0.1]);
  return { solid: c.t.solid, light: n.build(), w: c.w, l: c.l };
};
const boxy = (L, W, H, col, roof, decks) =>
  car((s, n) => {
    hull(
      s,
      [
        R(-L, 0.35, H - 0.12, W * 0.97, W * 0.92),
        R(-L + 0.2, 0.3, H, W, W * 0.94),
        R(L - 0.3, 0.3, H, W, W * 0.94),
        R(L, 0.35, H - 0.35, W * 0.95, W * 0.88),
      ],
      col
    );
    s.box(-W * 0.93, H - 0.04, -L + 0.3, W * 0.93, H + 0.05, L - 0.2, roof);
    for (const [y, h] of decks) {
      for (const x of [-1, 1])
        for (let z = -L + 0.7; z < L - 1; z += 1.35)
          n.box(x * W - 0.02 * x - 0.025, y, z, x * W + 0.03, y + h, z + 1.15, [1.5, 1.15, 0.62]);
      n.box(-W * 0.78, y, L - 0.02, W * 0.78, y + h, L + 0.03, [1.0, 0.8, 0.5]);
      n.box(-W * 0.82, y, -L - 0.03, W * 0.82, y + h, -L + 0.02, [0.35, 0.4, 0.55]);
    }
    wheelsFor(s, [-L * 0.62, L * 0.62], W + 0.01, Math.min(0.5, 0.3 + L * 0.035));
    lights(n, -L, L, W * 0.78, 0.62);
    n.box(-W * 0.5, H - 0.42, -L - 0.04, W * 0.5, H - 0.16, -L + 0.1, [3, 1.7, 0.4]);
    n.box(-0.3, 0.42, L, 0.3, 0.58, L + 0.03, [0.9, 0.7, 0.1]);
    return { w: W + 0.05, l: L + 0.1 };
  });
export function makeFleet(scene, env) {
  const T = [
    [taxi(), 9],
    [boxy(3.3, 1.0, 2.55, [0.72, 0.68, 0.5], [0.02, 0.36, 0.16], [[1.35, 0.7]]), 3],
    [boxy(3.3, 1.0, 2.55, [0.72, 0.68, 0.5], [0.6, 0.03, 0.04], [[1.35, 0.7]]), 3],
    [
      boxy(
        5.2,
        1.22,
        4.3,
        [0.55, 0.04, 0.05],
        [0.5, 0.04, 0.05],
        [
          [1.25, 0.85],
          [2.95, 0.8],
        ]
      ),
      3,
    ],
    [sedan([0.05, 0.06, 0.1], [0.05, 0.06, 0.1]), 4],
  ];
  const paint = bend(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.34,
        metalness: 0.1,
        envMap: env,
        envMapIntensity: 0.1,
        color: 0xa8a8a8,
        side: THREE.DoubleSide,
      })
    ),
    glow = bend(new THREE.MeshBasicMaterial({ vertexColors: true })),
    out = [];
  for (const [t, k] of T) {
    t.solid.computeVertexNormals();
    for (let i = 0; i < k; i++) {
      const g = new THREE.Group(),
        a = new THREE.Group(),
        b = new THREE.Group();
      b.scale.y = -1;
      for (const q of [a, b]) q.add(new THREE.Mesh(t.solid, paint), new THREE.Mesh(t.light, glow));
      g.add(a, b);
      g.visible = false;
      scene.add(g);
      out.push({
        g,
        w: t.w,
        l: t.l,
        h: t.l > 5 ? 4.2 : t.l > 3 ? 2.5 : 1.35,
        taxi: t === T[0][0],
        on: false,
      });
    }
  }
  return out.sort(() => rnd() - 0.5);
}
