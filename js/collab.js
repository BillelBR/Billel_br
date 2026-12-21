// The real Positiv logo in 3D, for the Billel × Positiv section.
// assets/positiv-logo.svg (the wordmark, with its lime spark) is read with SVGLoader and every shape is extruded,
// so the letters are the company's own drawing, not a lookalike. Scroll assembles the logo letter by letter,
// the cursor tilts it, a hovered letter lifts, a click spins it with a lime shock-wave and pushes the particles.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const { PI } = Math;
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);

/* Positiv brand colours (positiv.agency) */
const PAPER = 0xf2f2ed, LIME = 0xf0f879, ELECTRIC = 0x5915ff;
const LOGO_W = 99, LOGO_H = 25;   // the svg's own size
const WORLD_W = 6.2;              // how wide the logo is in the scene

export function createCollab(canvas, ui = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the lime and the paper white true
  renderer.toneMappingExposure = 1;
  canvas.style.touchAction = 'pan-y';

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 60);
  camera.position.set(0, 0, 9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .5;
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(3, 4, 6); scene.add(key);
  const lamp = new THREE.PointLight(0xffffff, 22, 14); scene.add(lamp);                       // follows the cursor
  const rim = new THREE.PointLight(ELECTRIC, 70, 16); rim.position.set(-4.2, 2.4, -1.5); scene.add(rim);

  const world = new THREE.Group(); scene.add(world);
  const spinner = new THREE.Group(); world.add(spinner);           // tilt + click spin
  const mark = new THREE.Group(); spinner.add(mark);               // svg space: y is flipped to point up
  const parts = [];                                                // one entry per drawn shape (letters + the spark)

  const paperMat = new THREE.MeshPhysicalMaterial({ color: PAPER, metalness: .12, roughness: .38, clearcoat: .5, clearcoatRoughness: .15, emissive: PAPER, emissiveIntensity: .12 });
  const limeMat = new THREE.MeshPhysicalMaterial({ color: LIME, metalness: .15, roughness: .3, clearcoat: .8, clearcoatRoughness: .1, emissive: LIME, emissiveIntensity: .55 });

  /* load the real logo */
  let ready = false;
  fetch(new URL('../assets/positiv-logo.svg', import.meta.url)).then(r => r.text()).then(txt => {
    const data = new SVGLoader().parse(txt);
    data.paths.forEach(path => {
      const fill = String(path.userData.style.fill || '').toLowerCase();
      const isSpark = fill.includes('f0f879');
      SVGLoader.createShapes(path).forEach(shape => {
        const g = new THREE.ExtrudeGeometry(shape, { depth: 5.5, bevelEnabled: true, bevelThickness: .55, bevelSize: .45, bevelSegments: 3, curveSegments: 10 });
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(new THREE.Vector3());
        g.translate(-c.x, -c.y, -c.z);
        const mesh = new THREE.Mesh(g, isSpark ? limeMat : paperMat);
        mesh.position.set(c.x - LOGO_W / 2, c.y - LOGO_H / 2, 0);
        mark.add(mesh);
        parts.push({
          mesh, spark: isSpark, home: mesh.position.clone(), lift: 0,
          off: new THREE.Vector3(rnd(-16, 16), rnd(-12, 12), rnd(6, 20)),
          rot: new THREE.Vector3(rnd(-1.1, 1.1), rnd(-1.1, 1.1), rnd(-.5, .5))
        });
      });
    });
    // left to right: the logo builds itself in reading order, the spark comes last
    parts.sort((a, b) => (a.spark - b.spark) || (a.home.x - b.home.x));
    ready = true;
  }).catch(() => { ui.onFail && ui.onFail(); });
  mark.scale.set(WORLD_W / LOGO_W, -WORLD_W / LOGO_W, WORLD_W / LOGO_W);   // flip y: svg points down, the scene points up

  /* ambient particles (lime, paper and a few electric purple), pushed away by the cursor */
  const N = 460, off = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const ang = new Float32Array(N), rad = new Float32Array(N), spd = new Float32Array(N), zz = new Float32Array(N);
  const palette = [new THREE.Color(LIME), new THREE.Color(LIME), new THREE.Color(PAPER), new THREE.Color(0x8b63ff)];
  for (let i = 0; i < N; i++) {
    ang[i] = rnd(0, 2 * PI); rad[i] = rnd(2.2, 5.6); spd[i] = rnd(.03, .14) * (Math.random() < .5 ? -1 : 1); zz[i] = rnd(-2.4, 1.8);
    const c = palette[(Math.random() * palette.length) | 0]; col.set([c.r, c.g, c.b], i * 3);
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const field = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: .05, vertexColors: true, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }));
  field.frustumCulled = false; scene.add(field);

  /* click shock-waves (lime) */
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 80), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; scene.add(m); return { m, t: -1 };
  });
  let ringI = 0;

  /* pointer: tracked on the window so the logo keeps following the cursor near the canvas */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false, near: false };
  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ptr.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.4, 1.4);
    ptr.ty = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1.4, 1.4);
    ptr.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    ptr.near = Math.abs(ptr.tx) < 1.35 && Math.abs(ptr.ty) < 1.35;
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { ptr.inside = false; });

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), mw = new THREE.Vector3(), v2 = new THREE.Vector2();
  function cursorWorld() { v2.set(ptr.x, ptr.y); ray.setFromCamera(v2, camera); ray.ray.intersectPlane(plane, mw); }

  let spin = 0, spinNow = 0, boost = 0;
  function shock() {
    cursorWorld();
    const r = rings[ringI++ % rings.length]; r.t = 0; r.m.visible = true; r.m.position.set(mw.x, mw.y, 0);
    spin += PI * 2;
    boost = 1;
    for (let i = 0; i < N; i++) {                       // blow the particles outward from the click
      const i3 = i * 3, dx = pos[i3] - mw.x, dy = pos[i3 + 1] - mw.y, d = Math.hypot(dx, dy) + .3;
      off[i3] += dx / d * .55; off[i3 + 1] += dy / d * .55;
    }
  }
  canvas.addEventListener('pointerdown', shock);

  /* state */
  let prog = 0, w = 1, h = 1, hovered = -1, scl = 1, tiltX = 0, tiltY = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) prog = 1;
  function resize() {
    w = canvas.clientWidth || 600; h = canvas.clientHeight || 480;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 9, vw = vh * camera.aspect;
    scl = clamp(vw * .7 / WORLD_W, .4, 1.15);
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let visible = false;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
  const clock = new THREE.Clock();
  const NAME = 'Positiv: the embedded creative team for channel partners';

  function frame() {
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    const k = 1 - Math.pow(.002, dt);
    ptr.x = lerp(ptr.x, ptr.tx, 1 - Math.pow(.01, dt)); ptr.y = lerp(ptr.y, ptr.ty, 1 - Math.pow(.01, dt));
    boost = lerp(boost, 0, 1 - Math.pow(.15, dt));
    cursorWorld();

    /* hover: which drawn shape is under the cursor */
    let hit = -1;
    if (ready && ptr.inside) {
      v2.set(ptr.tx, ptr.ty); ray.setFromCamera(v2, camera);
      const r = ray.intersectObjects(parts.map(p => p.mesh), false)[0];
      if (r) hit = parts.findIndex(p => p.mesh === r.object);
    }
    if ((hit >= 0) !== (hovered >= 0)) {
      canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
      ui.onHover && ui.onHover(hit >= 0 ? NAME : null);
    }
    hovered = hit;

    /* the whole logo: follows the cursor, floats, spins on click */
    spinNow = lerp(spinNow, spin, 1 - Math.pow(.0008, dt));
    const idle = reduced ? 0 : Math.sin(t * .6);
    tiltY = lerp(tiltY, (ptr.near ? ptr.x * .6 : idle * .3) + spinNow, k);
    tiltX = lerp(tiltX, ptr.near ? -ptr.y * .38 : Math.cos(t * .5) * .1, k);
    spinner.rotation.set(tiltX, tiltY, 0);
    world.position.y = (reduced ? 0 : Math.sin(t * .8) * .08);
    world.scale.setScalar(scl * (1 + (hovered >= 0 ? .04 : 0)));

    /* letters: assemble with the scroll, the hovered one lifts, the spark glows */
    const n = parts.length || 1;
    parts.forEach((p, i) => {
      const e = ease(clamp(prog * 1.7 - (i / n) * .7, 0, 1)), a = 1 - e;
      p.lift = lerp(p.lift, hovered === i ? 1 : 0, k);
      p.mesh.position.set(p.home.x + p.off.x * a, p.home.y + p.off.y * a, p.home.z + p.off.z * a + p.lift * 7);
      p.mesh.rotation.set(p.rot.x * a, p.rot.y * a, p.rot.z * a + (p.spark ? t * 0 : 0));
      p.mesh.scale.setScalar(.6 + .4 * ease(clamp(prog * 3 - (i / n), 0, 1)) + p.lift * .06);
    });
    limeMat.emissiveIntensity = .5 + (hovered >= 0 && parts[hovered] && parts[hovered].spark ? .9 : 0) + boost * 2.2 + (reduced ? 0 : Math.sin(t * 2.4) * .12);
    paperMat.emissiveIntensity = .12 + (hovered >= 0 ? .08 : 0) + boost * .25;
    lamp.position.set(mw.x * .6, mw.y * .6, 3.2); lamp.intensity = ptr.inside ? 34 : 20;

    /* field: orbits slowly, shoved by the cursor, springs back */
    const R = 1.5 * scl + .2;
    for (let i = 0; i < N; i++) {
      const a = ang[i] + t * spd[i], i3 = i * 3;
      const bx = Math.cos(a) * rad[i] * 1.3 * scl, by = Math.sin(a) * rad[i] * .72 * scl;
      if (ptr.inside) {
        const dx = bx + off[i3] - mw.x, dy = by + off[i3 + 1] - mw.y, d = Math.hypot(dx, dy);
        if (d < R) { const f = (1 - d / R); const kf = f * f * .22 / (d + .02); off[i3] += dx * kf; off[i3 + 1] += dy * kf; }
      }
      off[i3] *= .94; off[i3 + 1] *= .94;
      pos[i3] = bx + off[i3]; pos[i3 + 1] = by + off[i3 + 1]; pos[i3 + 2] = zz[i];
    }
    fGeo.attributes.position.needsUpdate = true;

    /* shock-waves */
    rings.forEach(r => {
      if (r.t < 0) return;
      r.t += dt / 1.0;
      if (r.t >= 1) { r.t = -1; r.m.visible = false; return; }
      r.m.scale.setScalar(.2 + r.t * 3.4); r.m.material.opacity = (1 - r.t) * .7;
    });

    renderer.render(scene, camera);
  }

  return {
    frame, resize,
    setProgress(p) { prog = Math.max(prog, clamp(p, 0, 1)); },   // one way: once the logo is built it stays built
    poke() { shock(); }
  };
}
