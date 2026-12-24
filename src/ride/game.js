import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { site } from '../data/site';
import {
  rideProjects as PROJECTS,
  ROAD_LENGTH as LENGTH,
  ramps as RAMPS,
  RAMP,
} from '../data/ride';
import { buildCity, bend, uBend, Geo, NEON } from './city.js';
import { makeBike, makeFleet } from './vehicles.js';
import * as snd from './audio.js';

const GATES = PROJECTS.map((p) => p.at);

async function main() {
  const $ = (i) => document.getElementById(i),
    { clamp, lerp, damp, smoothstep } = THREE.MathUtils;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'),
    touch = matchMedia('(pointer: coarse)').matches,
    small = touch || innerWidth < 700;
  if (touch) {
    document.body.classList.add('tch');
    $('keys').textContent =
      'The bike drives itself. Steer with the buttons. Hit the ramps, and pass close to traffic for points.';
  }

  /* ---------- page parts that work even if 3D cannot start ---------- */
  $('contact').append(
    ...[
      [site.email, `mailto:${site.email}`],
      [`GitHub ${site.githubHandle}`, site.github],
      [`LinkedIn ${site.linkedinName}`, site.linkedin],
    ].map(([text, href]) => {
      const a = document.createElement('a');
      a.className = 'btn';
      a.href = href;
      a.textContent = text;
      if (!href.startsWith('mailto')) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      return a;
    })
  );
  $('map').append(
    ...GATES.map((g) => {
      const i = document.createElement('i');
      i.style.left = (g / LENGTH) * 100 + '%';
      return i;
    }),
    document.createElement('b')
  );

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: $('c'),
      antialias: false,
      powerPreference: 'high-performance',
    });
  } catch {
    location.replace('/work/');
    return;
  } // no 3D here, so go straight to the portfolio
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const chars =
    '信偵冰包吞味唱器士夜大奶宣室家察小巴店廳式影慢房打押教旅書樓水海涼港火燒片理用的眼站粥糖茶菠藥蘿蛋行貨跌運酒金銀錶鍋鏡鐘雀雲電餅餐館香髮魚鮮麵麻';
  await Promise.race([
    Promise.all([
      document.fonts.load('900 60px "Noto Sans TC"', chars),
      document.fonts.load('italic 800 60px Archivo', 'MAX'),
    ]).catch(() => {}),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  await new Promise((r) => setTimeout(r, 30));

  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(62, 1, 0.1, 1600);
  scene.fog = new THREE.FogExp2(0x2a0f33, 0.0052);
  {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 512;
    const g = c.getContext('2d'),
      k = g.createLinearGradient(0, 0, 0, 512);
    k.addColorStop(0, '#05040f');
    k.addColorStop(0.3, '#160a2a');
    k.addColorStop(0.5, '#3a1442');
    k.addColorStop(0.62, '#2a0f33');
    k.addColorStop(1, '#0a0614');
    g.fillStyle = k;
    g.fillRect(0, 0, 4, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    scene.background = t;
  }
  {
    // neon light boxes that the paint and chrome reflect
    const e = new THREE.Scene();
    e.background = new THREE.Color(0x0a0614);
    const add = (c, k, x, y, z, w, h) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).multiplyScalar(k),
          side: THREE.DoubleSide,
        })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    add('#ff2f7a', 9, -6, 2, 0, 5, 3);
    add('#35e6ff', 9, 6, 2.5, -1, 5, 3);
    add('#ff8a1f', 9, -4, 3, 6, 4, 2);
    add('#ffffff', 7, 0, 7, 1, 5, 2);
    add('#d95cff', 8, 4, 2, 6, 4, 2);
    add('#ffd23f', 7, 0, 2, -7, 5, 2);
    const p = new THREE.PMREMGenerator(renderer);
    scene.environment = p.fromScene(e, 0.03).texture;
    scene.environmentIntensity = 0.9;
  }
  scene.add(new THREE.HemisphereLight(0xb7a0ff, 0x552244, 1.0));
  const key = new THREE.DirectionalLight(0xffc2a0, 1.3);
  key.position.set(-3, 6, 5);
  scene.add(key);

  const city = await buildCity(scene, small),
    bike = makeBike(),
    fleet = makeFleet(scene, scene.environment);
  scene.add(bike.root);
  const twin = bike.root.clone(),
    pairs = [];
  {
    const a = [],
      b = [];
    bike.root.traverse((o) => a.push(o));
    twin.traverse((o) => b.push(o));
    a.forEach((o, i) => pairs.push([o, b[i]]));
    const m = new THREE.Group();
    m.scale.y = -1;
    m.add(twin);
    scene.add(m);
  }

  // headlight pool, egg tarts, rain, sparks
  const beam = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'),
      k = g.createRadialGradient(128, 170, 4, 128, 128, 126);
    k.addColorStop(0, 'rgba(255,240,215,.75)');
    k.addColorStop(0.45, 'rgba(255,220,190,.2)');
    k.addColorStop(1, 'rgba(255,220,190,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(6, 22, 1, 6).rotateX(-Math.PI / 2),
      bend(
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(c),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    scene.add(m);
    return m;
  })();
  const TARTS = [];
  for (let z = 90, k = 0; z < LENGTH - 60; z += 74, k++) {
    const lane = [-6.2, -2.2, -4.2, 2.2, -2.2, -6.2, 5.8][k % 7];
    for (let i = 0; i < 6; i++)
      if (
        !GATES.some((g) => Math.abs(g - z - i * 5) < 12) &&
        !RAMPS.some((r) => z + i * 5 > r.z - 6 && z + i * 5 < r.z + 85)
      )
        TARTS.push({
          x: lane + Math.sin(i * 0.6) * (k % 3 === 1 ? 1.8 : 0.2),
          z: z + i * 5,
          got: false,
        });
  }
  for (const r of RAMPS)
    for (let i = 0; i < 5; i++) {
      const q = 0.14 + i * 0.15;
      TARTS.push({
        x: r.x,
        y: RAMP.h + 10.2 * q - 12 * q * q,
        z: r.z + RAMP.l + 64 * q,
        got: false,
      });
    } // an arc to catch in mid-air
  const ramps = (() => {
    // striped launch ramps with neon arrows, plus a reflection
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 640;
    const g = c.getContext('2d');
    g.fillStyle = '#14101c';
    g.fillRect(0, 0, 256, 640);
    g.lineJoin = 'miter';
    for (let i = 0; i < 4; i++) {
      const y = 70 + i * 150;
      g.strokeStyle = '#ff8a1f';
      g.lineWidth = 34;
      g.shadowColor = '#ff6a00';
      g.shadowBlur = 26;
      g.beginPath();
      g.moveTo(40, y + 90);
      g.lineTo(128, y);
      g.lineTo(216, y + 90);
      g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = '#ffe3b8';
      g.lineWidth = 9;
      g.stroke();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    const deck = bend(new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })),
      side = bend(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
      { l, h, w } = RAMP,
      a = Math.atan2(h, l),
      q = new Geo(),
      Y = [1.5, 1.05, 0.1],
      D = [0.03, 0.03, 0.04],
      N = [0.3, 2.2, 2.6];
    for (const sx of [-w, w]) {
      for (let i = 0; i < 8; i++) {
        const z0 = (-i * l) / 8,
          z1 = (-(i + 1) * l) / 8;
        q.quad(
          [sx, 0, z0],
          [sx, 0, z1],
          [sx, (h * (i + 1)) / 8, z1],
          [sx, (h * i) / 8, z0],
          undefined,
          i % 2 ? Y : D
        );
      }
      q.quad(
        [sx - 0.07, 0.05, 0],
        [sx + 0.07, 0.05, 0],
        [sx + 0.07, h + 0.05, -l],
        [sx - 0.07, h + 0.05, -l],
        undefined,
        N
      );
    }
    q.quad([-w, 0, -l], [w, 0, -l], [w, h, -l], [-w, h, -l], undefined, D);
    const geo = q.build(),
      plane = new THREE.PlaneGeometry(w * 2, Math.hypot(l, h), 1, 6)
        .rotateX(-Math.PI / 2 + a)
        .translate(0, h / 2 + 0.01, -l / 2);
    return RAMPS.map((r) => {
      const o = new THREE.Group();
      for (const s of [1, -1]) {
        const k = new THREE.Group();
        k.scale.y = s;
        for (const m of [new THREE.Mesh(plane, deck), new THREE.Mesh(geo, side)]) {
          m.frustumCulled = false;
          k.add(m);
        }
        o.add(k);
      }
      o.position.set(r.x, 0, -r.z);
      scene.add(o);
      return o;
    });
  })();
  const tart = (() => {
    const m4 = new THREE.Matrix4();
    const cup = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.42, 0.28, 0.2, 16),
        bend(
          new THREE.MeshStandardMaterial({ color: 0xd98a3a, roughness: 0.6, emissive: 0x6a3a10 })
        ),
        TARTS.length
      ),
      egg = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16).translate(0, 0.1, 0),
        bend(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.25) })),
        TARTS.length
      );
    cup.frustumCulled = egg.frustumCulled = false;
    scene.add(cup, egg);
    const e = new THREE.Euler(),
      q = new THREE.Quaternion(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3();
    return (t, now) => {
      TARTS.forEach((o, i) => {
        if (o.z < now - 10 || o.z > now + 230) return;
        e.set(1.0, Math.sin(t * 2.4 + i * 0.5) * 0.6, 0, 'YXZ');
        q.setFromEuler(e);
        p.set(o.x, 0.85 + (o.y || 0) + Math.sin(t * 3 + i) * 0.08, -o.z);
        s.setScalar(o.got ? 0 : 1);
        m4.compose(p, q, s);
        cup.setMatrixAt(i, m4);
        egg.setMatrixAt(i, m4);
      });
      cup.instanceMatrix.needsUpdate = egg.instanceMatrix.needsUpdate = true;
    };
  })();
  const RN = small ? 500 : 1100,
    rain = (() => {
      const g = new THREE.BufferGeometry(),
        a = new Float32Array(RN * 6),
        P = Array.from({ length: RN }, () => [
          (Math.random() - 0.5) * 34,
          Math.random() * 16,
          -Math.random() * 60,
        ]);
      g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = new THREE.LineSegments(
        g,
        new THREE.LineBasicMaterial({ color: 0xc8b8ff, transparent: true, opacity: 0.26 })
      );
      m.frustumCulled = false;
      scene.add(m);
      return {
        m,
        up(dt, v) {
          for (let i = 0; i < RN; i++) {
            const p = P[i];
            p[1] -= 24 * dt;
            p[2] += v * dt;
            if (p[1] < 0) p[1] += 16;
            if (p[2] > 4) p[2] -= 60;
            const l = 0.32,
              k = v * 0.012;
            a.set([p[0], p[1], p[2], p[0], p[1] + l, p[2] - k], i * 6);
          }
          g.attributes.position.needsUpdate = true;
        },
      };
    })();
  const SP = 60,
    sparks = (() => {
      const g = new THREE.BufferGeometry(),
        a = new Float32Array(SP * 3).fill(-99),
        v = Array.from({ length: SP }, () => ({ l: 0, x: 0, y: 0, z: 0 }));
      g.setAttribute('position', new THREE.BufferAttribute(a, 3));
      const m = new THREE.Points(
        g,
        bend(new THREE.PointsMaterial({ color: new THREE.Color(5, 2.6, 0.7), size: 0.09 }))
      );
      m.frustumCulled = false;
      scene.add(m);
      let h = 0;
      return {
        hit(x, y, z, n, sp) {
          while (n--) {
            const q = h++ % SP;
            a.set([x, y, z], q * 3);
            Object.assign(v[q], {
              l: 0.6,
              x: (Math.random() - 0.5) * 7,
              y: Math.random() * 5,
              z: -sp * 0.7 + (Math.random() - 0.5) * 8,
            });
          }
        },
        up(dt) {
          for (let i = 0; i < SP; i++)
            if (v[i].l > 0) {
              v[i].l -= dt;
              v[i].y -= 14 * dt;
              a[i * 3] += v[i].x * dt;
              a[i * 3 + 1] = v[i].l > 0 ? Math.max(0.03, a[i * 3 + 1] + v[i].y * dt) : -99;
              a[i * 3 + 2] += v[i].z * dt;
            }
          g.attributes.position.needsUpdate = true;
        },
      };
    })();

  /* ---------- render pipeline with automatic quality ---------- */
  const comp = new EffectComposer(renderer),
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.55, 0.82);
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(bloom);
  comp.addPass(new OutputPass());
  let ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.75),
    useBloom = true,
    slow = 0,
    seen = 0;
  const size = () => {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    comp.setPixelRatio(ratio);
    comp.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  addEventListener('resize', () => {
    size();
    if (mode !== 'ride') draw();
  });
  const draw = () => (useBloom ? comp.render() : renderer.render(scene, cam));
  function quality(ms) {
    seen++;
    slow = lerp(slow, ms, 0.04);
    if (seen > 70 && slow > 23) {
      seen = 0;
      slow = 16;
      if (ratio > 0.8) {
        ratio = Math.max(0.75, ratio * 0.78);
        size();
      } else if (useBloom) useBloom = false;
    }
  }

  /* ---------- game state ---------- */
  const G = {
    s: 60,
    x: -2.4,
    v: 20,
    steer: 0,
    boost: 0.35,
    score: 0,
    combo: 0,
    comboT: 0,
    best: 0,
    near: 0,
    tarts: 0,
    streak: 0,
    top: 0,
    time: 0,
    inv: 0,
    wob: 0,
    shake: 0,
    gate: 0,
    boosting: false,
    y: 0,
    vy: 0,
    air: false,
    over: 0,
    jumps: 0,
  };
  let mode = 'title',
    t = 0,
    cardT = 0,
    roll = 0,
    tilt = 0,
    high = 0;
  const keys = new Set(),
    hold = { l: 0, r: 0, b: 0, n: 0 };
  const curveAt = (s) =>
    mode === 'title'
      ? 0
      : smoothstep(s, 40, 260) *
        (1 - smoothstep(s, LENGTH - 420, LENGTH - 200)) *
        (Math.sin(s * 0.0083) * 0.6 + Math.sin(s * 0.0191 + 1) * 0.4);
  const hillAt = (s) =>
    Math.sin(s * 0.0052) *
    0.6 *
    smoothstep(s, 60, 300) *
    (1 - smoothstep(s, LENGTH - 420, LENGTH - 200));
  const pop = (m, c = '#fff') => {
    const p = $('pop');
    p.textContent = m;
    p.style.color = c;
    p.classList.remove('a');
    void p.offsetWidth;
    p.classList.add('a');
    if (calm.matches) {
      clearTimeout(pop.h);
      pop.h = setTimeout(() => p.classList.remove('a'), 900);
    }
  };

  function reset() {
    Object.assign(G, {
      s: G.s % 288,
      x: -2.4,
      v: 16,
      steer: 0,
      boost: 0.35,
      score: 0,
      combo: 0,
      comboT: 0,
      best: 0,
      near: 0,
      tarts: 0,
      streak: 0,
      top: 0,
      time: 0,
      inv: 1.5,
      wob: 0,
      shake: 0,
      gate: 0,
      y: 0,
      vy: 0,
      air: false,
      over: 0,
      jumps: 0,
    });
    RAMPS.forEach((r) => (r.parked = false));
    TARTS.forEach((o) => (o.got = false));
    fleet.forEach((c) => {
      c.on = false;
      c.g.visible = false;
    });
    traffic.next = G.s + 130;
    document.querySelectorAll('#map i').forEach((i) => i.classList.remove('on'));
    $('card').classList.remove('a');
  }
  const traffic = { next: 0 };
  const put = (c, z, x, dir, v) => {
    Object.assign(c, { on: true, z, x, tx: x, dir, v, done: false, cut: false });
    c.g.visible = true;
    c.g.rotation.y = dir < 0 ? Math.PI : 0;
  };
  const blocked = (x, a, b) =>
      RAMPS.some((r) => Math.abs(r.x - x) < 1 && r.z < b && r.z + RAMP.l + 22 > a),
    clear = (x, z, me) =>
      !fleet.some(
        (q) => q !== me && q.on && Math.abs(q.tx - x) < 1.5 && Math.abs(q.z - z) < q.l + me.l + 7
      ); // keep traffic off the ramps and out of each other
  function spawn() {
    for (const r of RAMPS)
      if (!r.parked && r.z < G.s + 340 && r.z > G.s) {
        r.parked = true;
        for (const d of [6.5, 12]) {
          const c = fleet.find((q) => !q.on && q.taxi);
          if (c) put(c, r.z + RAMP.l + d, r.x, 1, 0);
        }
      } // a taxi rank to fly over
    while (traffic.next < G.s + 330 && traffic.next < LENGTH - 90) {
      const hard = clamp(G.s / LENGTH, 0, 1),
        z = traffic.next;
      traffic.next += lerp(36, 19, hard) * (0.7 + Math.random() * 0.6);
      const c = fleet.find((q) => !q.on);
      if (!c) return;
      const oncoming = Math.random() < 0.45,
        lane = Math.random() < 0.5 ? 0 : 1;
      let x = oncoming ? [2.2, 6.2][lane] : [-6.2, -2.2][lane];
      if (!oncoming && blocked(x, z - 8, z + 130)) x = -8.4 - x;
      put(c, z, x, oncoming ? -1 : 1, oncoming ? 16 + Math.random() * 8 : 14 + Math.random() * 8);
      c.cut = !oncoming && c.h < 3 && Math.random() < 0.15 + hard * 0.2;
      if (
        fleet.some(
          (q) =>
            q !== c &&
            q.on &&
            q.dir === c.dir &&
            Math.abs(q.x - c.x) < 1 &&
            Math.abs(q.z - c.z) < q.l + c.l + 5
        )
      ) {
        c.on = c.g.visible = false;
      }
    }
  }
  function jump(dt) {
    let on = false;
    for (const r of RAMPS) {
      const u = (G.s - r.z) / RAMP.l;
      if (u < 0 || u > 1 || G.air) continue;
      const d = G.x - r.x,
        y = u * RAMP.h;
      if (Math.abs(d) > RAMP.w + 0.25) continue;
      if (y - G.y > 0.7) {
        G.x = r.x + (Math.sign(d) || 1) * (RAMP.w + 0.3);
        sparks.hit(G.x, 0.5, -G.s, 4, G.v);
        continue;
      }
      on = true;
      G.y = y;
      G.vy = Math.min(10.5, G.v * 0.16);
    }
    if (!on && !G.air && G.y > 0) {
      G.air = true;
      G.over = 0;
      if (G.y > 1 && mode === 'ride') {
        G.jumps++;
        snd.fx.jump();
      } else G.vy = 0;
    }
    if (!G.air) return;
    G.vy -= 24 * dt;
    G.y += G.vy * dt;
    if (G.y > 0) return;
    const hard = G.vy < -6;
    G.y = G.vy = 0;
    G.air = false;
    if (!hard || mode !== 'ride') return;
    G.inv = Math.max(G.inv, 0.5);
    G.shake = Math.max(G.shake, 0.55);
    snd.fx.land();
    sparks.hit(G.x, 0.15, -G.s + 0.6, 16, G.v);
    G.score += 250 * (1 + G.over);
    G.boost = Math.min(1, G.boost + 0.15);
    pop(G.over > 1 ? `Jumped ${G.over} cars` : G.over ? 'Jumped a car' : 'Big air', '#ffd84a'); // a soft landing gives half a second of safety
  }
  function step(dt) {
    const pad = navigator.getGamepads?.()[0],
      ax = pad && Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0,
      K = (...k) => k.some((q) => keys.has(q));
    let st = 0,
      gas = false,
      brake = false,
      nitro = false;
    if (mode === 'ride') {
      st = clamp(
        (K('ArrowRight', 'KeyD') || hold.r ? 1 : 0) -
          (K('ArrowLeft', 'KeyA') || hold.l ? 1 : 0) +
          ax,
        -1,
        1
      );
      brake = K('ArrowDown', 'KeyS') || !!hold.b || !!pad?.buttons[6]?.pressed;
      gas = !brake && (touch || K('ArrowUp', 'KeyW') || !!pad?.buttons[7]?.pressed);
      nitro =
        (K('Space', 'ShiftLeft', 'ShiftRight') || !!hold.n || !!pad?.buttons[0]?.pressed) &&
        G.boost > 0;
    } else st = Math.sin(t * 0.5) * 0.22 - (G.x + 2.4) * 0.12;
    G.boosting = nitro;
    const max = nitro ? 92 : 64;
    let a;
    if (mode === 'title') a = (20 - G.v) * 0.8;
    else if (mode === 'finish') a = -G.v * 1.5 - 2;
    else if (brake) a = -34;
    else if (nitro) a = G.v > max ? -10 : 40;
    else if (gas) a = G.v > max ? -14 : 24 * (1 - (G.v / 72) ** 2) + 2;
    else a = G.v > 24 ? -7 : 5; // coasts, never stalls
    G.v = clamp(G.v + (G.air ? Math.max(a, 0) * 0.3 : a) * dt, 0, 96);
    if (nitro) G.boost = Math.max(0, G.boost - dt * 0.36);
    const cv = curveAt(G.s);
    G.steer = damp(G.steer, st, 7, dt);
    const grip = G.air ? 0.55 : 1;
    G.x +=
      (G.steer * (3.5 + Math.min(G.v, 66) * 0.2) * grip -
        (G.air ? 0 : cv * G.v * Math.min(G.v, 76) * 0.00125)) *
      dt;
    G.s += G.v * dt;
    if (mode !== 'title') jump(dt);
    if (mode === 'title' && G.s > 348) G.s -= 288;
    if (Math.abs(G.x) > 7.9) {
      G.x = clamp(G.x, -7.9, 7.9);
      if (mode === 'ride' && G.v > 20 && !G.air) {
        G.v -= 22 * dt;
        G.shake = Math.max(G.shake, 0.25);
        sparks.hit(G.x + Math.sign(G.x) * 0.5, 0.4, -G.s, 2, G.v);
      }
    }
    if (mode === 'title') return gas;
    if (mode === 'finish') G.s = Math.min(G.s, LENGTH + 60);
    G.inv = Math.max(0, G.inv - dt);
    G.wob = Math.max(0, G.wob - dt);
    G.shake = Math.max(0, G.shake - dt * 1.6);
    if (mode === 'ride') {
      G.time += dt;
      G.score += G.v * dt * 0.5;
      G.top = Math.max(G.top, G.v);
      G.comboT -= dt;
      if (G.comboT <= 0) G.combo = 0;
      spawn();
    }
    for (const c of fleet)
      if (c.on) {
        c.z += c.v * c.dir * dt;
        if (c.dir > 0 && c.v > 0 && mode === 'ride') {
          const gap = c.z - G.s,
            o = -8.4 - c.tx;
          if (blocked(c.tx, c.z, c.z + 45)) {
            if (clear(o, c.z, c)) c.tx = o;
            else c.v = Math.max(3, c.v - 14 * dt);
          } else if (
            c.cut &&
            gap > 45 &&
            gap < 80 &&
            !blocked(o, c.z - 5, c.z + 60) &&
            clear(o, c.z, c)
          ) {
            c.cut = false;
            c.tx = o;
          }
        }
        c.x = damp(c.x, c.tx, 1.4, dt);
        if (c.z < G.s - 25 || c.z > G.s + 420 || c.z > LENGTH - 20) {
          c.on = c.g.visible = false;
          continue;
        }
        c.g.position.set(c.x, 0, -c.z);
        if (mode !== 'ride') continue;
        const dx = Math.abs(c.x - G.x),
          dz = c.z - G.s;
        if (Math.abs(dz) < c.l + 0.75 && dx < c.w + 0.3 && G.y < c.h && !G.inv) {
          const head = c.dir < 0;
          G.v *= head ? 0.12 : 0.3;
          G.inv = 1.8;
          G.wob = 1;
          G.shake = 1;
          G.combo = 0;
          G.streak = 0;
          G.x += Math.sign(G.x - c.x || 1) * 0.9;
          if (c.v) c.v += head ? -6 : 8;
          c.done = true;
          sparks.hit(G.x, 0.7, -G.s - 0.8, 34, 8);
          snd.fx.hit();
          pop('Ouch!', '#ff6a8a');
        } else if (!c.done && dz < 0) {
          c.done = true;
          if (G.air && dx < c.w + 0.6) G.over++;
          else if (dx < c.w + 1.35 && G.v > 24) {
            G.combo++;
            G.comboT = 4;
            G.near++;
            G.best = Math.max(G.best, G.combo);
            G.score += 150 * G.combo;
            G.boost = Math.min(1, G.boost + 0.1);
            snd.fx.near();
            pop(G.combo > 1 ? `Close call x${G.combo}` : 'Close call', '#3fe9ff');
          }
        }
      }
    if (mode !== 'ride') return gas;
    for (const o of TARTS)
      if (
        !o.got &&
        Math.abs(o.z - G.s) < 1.2 + G.v * dt &&
        Math.abs(o.x - G.x) < 1.15 &&
        Math.abs((o.y || 0) - G.y) < 1.7
      ) {
        o.got = true;
        G.tarts++;
        G.streak++;
        G.score += 25;
        G.boost = Math.min(1, G.boost + 0.045);
        snd.fx.tart(G.streak % 8);
      }
    if (G.gate < GATES.length && G.s > GATES[G.gate]) {
      document.querySelectorAll('#map i')[G.gate].classList.add('on');
      G.gate++;
      G.score += 500;
      G.boost = Math.min(1, G.boost + 0.2);
      snd.fx.gate();
      card(G.gate - 1);
    }
    if (G.s > LENGTH) {
      mode = 'finish';
      document.body.classList.remove('ride');
      $('card').classList.remove('a');
      snd.fx.gate();
      pop('Victoria Harbour', '#ffb48a');
      setTimeout(finish, 3400);
    }
    return gas;
  }
  function card(i) {
    const p = PROJECTS[i],
      c = $('card');
    cardT = 7;
    c.style.setProperty('--k', p.color);
    c.href = p.href;
    c.querySelector('img').src = p.preview;
    c.querySelector('h2').textContent = p.name;
    c.querySelector('p').textContent = p.description;
    c.classList.add('a');
  }

  const eye = new THREE.Vector3(),
    aim = new THREE.Vector3();
  function pose(dt, gas) {
    const f = calm.matches ? 0 : 1,
      k = Math.min(1, G.v / 26),
      wob = Math.sin(t * 26) * G.wob * 0.16,
      ln = G.steer * 0.58 * k + curveAt(G.s) * k * 0.12;
    const pitch = G.air ? clamp(G.vy * 0.03, -0.2, 0.3) : G.y > 0 ? 0.22 : G.boosting ? 0.09 : 0;
    tilt = damp(tilt, pitch, 11, dt);
    ramps.forEach((o, i) => (o.visible = RAMPS[i].z > G.s - 25 && RAMPS[i].z < G.s + 330));
    high = damp(high, G.y, 9, dt);
    bike.root.position.set(G.x, G.y, -G.s);
    bike.root.rotation.y = -G.steer * 0.1;
    bike.lean.rotation.z = -ln + wob;
    bike.lean.rotation.x = tilt;
    bike.body.position.x = G.steer * 0.07;
    bike.body.rotation.z = -G.steer * 0.1;
    bike.head.rotation.z = ln * 0.55;
    bike.head.rotation.y = -G.steer * 0.3;
    for (const w of bike.wheels) w.rotation.x -= (G.v / 0.33) * dt;
    bike.flame.visible = G.boosting;
    bike.flame.scale.z = 0.8 + Math.random() * 0.5;
    bike.tail.material.color.setRGB(gas ? 1.0 : 2.6, 0, gas ? 0.1 : 0.2);
    bike.root.visible = !(G.inv > 0 && G.wob > 0 && f && Math.floor(t * 14) % 2);
    for (const [a, b] of pairs) {
      b.position.copy(a.position);
      b.quaternion.copy(a.quaternion);
      b.scale.copy(a.scale);
      b.visible = a.visible;
    }
    beam.position.set(G.x + G.steer * 0.8, 0.03, -G.s - 11.5);
    uBend.value.set(curveAt(G.s + 40) * 0.00098, hillAt(G.s) * 0.00016 - 0.00003);
    const port = cam.aspect < 0.8;
    if (mode === 'title') {
      eye.set(G.x + (port ? 1.3 : -1.7), 1.3, -G.s + (port ? 4.3 : 3.1));
      aim.set(G.x + (port ? -0.1 : -1.5), port ? 0.1 : 1.75, -G.s - (port ? 2 : 7));
      cam.fov = port ? 74 : 60;
      roll = 0;
    } else if (mode === 'finish') {
      const z = Math.min(1, (G.s - LENGTH) / 45);
      eye.lerp(new THREE.Vector3(G.x + 2, 2 + z * 1.3, -G.s + 6), 1 - Math.exp(-3 * dt));
      aim.set(G.x * 0.5 + 1, 2.4 + z * 1.6, -G.s - 20);
    } else {
      const back = (port ? 6 : 5.1) + (G.v / 92) * 0.7 * f;
      eye.set(G.x * 0.88 - G.steer * 0.35, 2.15 - (G.v / 92) * 0.4 * f + high * 0.62, -G.s + back);
      aim.set(G.x * 0.8 + G.steer * 0.5, 1.15 + high * 0.55, -G.s - 9);
      cam.fov = damp(
        cam.fov,
        (port ? 72 : 60) + f * ((G.v / 92) * 19 + (G.boosting ? 10 : 0)),
        4,
        dt
      );
      roll = damp(roll, (-G.steer * 0.07 - curveAt(G.s) * 0.035) * f, 5, dt);
    }
    cam.position.copy(eye);
    if (f && G.shake > 0)
      cam.position.add(
        new THREE.Vector3(
          (Math.random() - 0.5) * G.shake * 0.22,
          (Math.random() - 0.5) * G.shake * 0.22,
          0
        )
      );
    cam.lookAt(aim);
    cam.rotateZ(roll);
    cam.updateProjectionMatrix();
    rain.m.position.set(eye.x, 0, eye.z);
    rain.up(dt, G.v);
    sparks.up(dt);
    tart(t, G.s);
    city.update(G.s, f ? t : 0);
    city.glow.color.setScalar(1 + (f ? Math.sin(t * 9) * 0.03 : 0));
  }
  function hud() {
    $('score').textContent = Math.round(G.score).toLocaleString('en');
    $('combo').textContent = G.combo > 1 ? `x${G.combo} combo` : '';
    $('kmh').textContent = Math.round(G.v * 3.6);
    $('boost').firstElementChild.style.width = G.boost * 100 + '%';
    $('map').lastElementChild.style.left = clamp((G.s / LENGTH) * 100, 0, 100) + '%';
  }

  let last = 0,
    raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const ms = Math.min(100, now - last || 16);
    last = now;
    quality(ms);
    let left = Math.min(0.05, ms / 1000),
      gas;
    if (!calm.matches && G.air && G.y > 1.6) left *= 0.62;
    const dt = left;
    t += dt; // a beat of slow motion at the top of a jump
    while (left > 0) {
      gas = step(Math.min(left, 1 / 90));
      left -= 1 / 90;
    }
    pose(dt, gas);
    if (mode !== 'title') {
      hud();
      if (cardT > 0 && (cardT -= dt) <= 0) $('card').classList.remove('a');
      snd.tick(G.v, G.boosting, gas);
    }
    draw();
  }
  const run = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      seen = 0;
      raf = requestAnimationFrame(frame);
    },
    halt = () => {
      cancelAnimationFrame(raf);
      snd.hush();
    };

  /* ---------- menus ---------- */
  function start() {
    reset();
    mode = 'ride';
    t = 0;
    $('title').hidden = true;
    $('hud').hidden = false;
    document.body.classList.add('ride');
    snd.start();
    document.activeElement?.blur();
    pop(touch ? 'Go!' : 'Hold the up arrow');
    run();
  }
  function menu() {
    if ($('dlg').open || mode === 'finish') return;
    halt();
    keys.clear();
    $('dT').textContent = 'Paused';
    $('stats').hidden = true;
    $('bBack').textContent = 'Keep riding';
    $('dlg').showModal();
    $('dlg').scrollTop = 0;
  }
  function finish() {
    halt();
    let best = 0;
    try {
      best = +localStorage.getItem('ride-best') || 0;
      localStorage.setItem('ride-best', Math.max(best, Math.round(G.score)));
    } catch {
      /* private mode */
    }
    const m = Math.floor(G.time / 60),
      rows = [
        ['Score', Math.round(G.score).toLocaleString('en')],
        ['Your best', Math.max(best, Math.round(G.score)).toLocaleString('en')],
        ['Time', `${m}:${String(Math.floor(G.time % 60)).padStart(2, '0')}`],
        ['Top speed, km/h', Math.round(G.top * 3.6)],
        ['Close calls', G.near],
        ['Jumps', G.jumps],
        ['Egg tarts', G.tarts],
      ];
    $('stats').replaceChildren(
      ...rows.map(([a, b]) => {
        const d = document.createElement('div'),
          x = document.createElement('dt'),
          y = document.createElement('dd');
        x.textContent = a;
        y.textContent = b;
        d.append(x, y);
        return d;
      })
    );
    $('stats').hidden = false;
    $('dT').textContent = 'You made it to the harbour';
    $('bBack').textContent = 'Ride again';
    mode = 'end';
    $('dlg').showModal();
    $('dlg').scrollTop = 0;
  }
  $('dlg').addEventListener('close', () => {
    if (mode === 'end') start();
    else if (mode === 'title') idle();
    else run();
  });
  $('bBack').onclick = () => $('dlg').close();
  $('bStart').onclick = start;
  $('bWork').onclick = menu;
  $('card').addEventListener('click', menu); // the link opens the project in a new tab while the ride waits
  let quiet = false;
  $('bSound').onclick = (e) => {
    quiet = !quiet;
    snd.mute(quiet);
    e.target.textContent = quiet ? 'Sound off' : 'Sound on';
    e.target.setAttribute('aria-pressed', !quiet);
    e.target.blur();
  };
  const RIDE = [
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Space',
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ShiftLeft',
    'ShiftRight',
  ];
  addEventListener('keydown', (e) => {
    if (mode !== 'ride' || $('dlg').open || e.metaKey || e.ctrlKey) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      menu();
      return;
    }
    if (e.code === 'KeyM') return $('bSound').click();
    if (e.code === 'KeyE' && $('card').classList.contains('a')) return $('card').click();
    if (e.code === 'Space' && document.activeElement?.tagName === 'BUTTON') return;
    if (RIDE.includes(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (mode === 'ride') menu();
      else halt();
    } else if (!$('dlg').open) mode === 'title' ? idle() : run();
  });
  for (const [i, k] of [
    ['tL', 'l'],
    ['tR', 'r'],
    ['tB', 'b'],
    ['tN', 'n'],
  ]) {
    const b = $(i);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      hold[k] = 1;
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(n, () => (hold[k] = 0));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function idle() {
    if (calm.matches) {
      cancelAnimationFrame(raf);
      pose(0.016, true);
      draw();
    } else run();
  } // still picture when the viewer prefers less motion
  calm.addEventListener('change', () => {
    if (mode === 'title' && !$('dlg').open) idle();
  });
  size();
  pose(0.016, true);
  idle();
  setTimeout(() => {
    if (mode === 'title') {
      pose(0.016, true);
      draw();
    }
  }, 900);
  $('load').style.opacity = 0;
  setTimeout(() => ($('load').hidden = true), 650);
  if (import.meta.env.DEV)
    window.ride = {
      G,
      start,
      step,
      pose,
      draw,
      halt,
      run,
      renderer,
      set: (m) => (mode = m),
      hold,
      keys,
      fleet,
      info: () => ({ mode, ratio, useBloom, slow, calls: renderer.info.render.calls }),
    }; // handy in the console
}
main();
