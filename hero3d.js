// Hero scene: the Su-30SM (Sketchfab model by rran81) above the clouds, with a procedural jet as fallback. Mouse steers, press and hold for afterburner, click for a barrel roll.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createSu30, createFlame } from './jet.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function skyMesh(sunDir) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: sunDir.clone().normalize() } },
    vertexShader: `varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 uSun;
      void main(){
        vec3 d=normalize(vP); float h=d.y;
        vec3 top=vec3(0.015,0.05,0.17), mid=vec3(0.06,0.19,0.50), hor=vec3(0.24,0.45,0.82), low=vec3(0.16,0.32,0.66);
        vec3 c = h>0.0 ? mix(hor, mix(mid, top, smoothstep(0.25,0.95,h)), smoothstep(0.0,0.35,h)) : mix(hor, low, smoothstep(0.0,-0.4,h));
        float s=max(dot(d,normalize(uSun)),0.0);
        c += vec3(1.0,0.82,0.58)*(pow(s,10.0)*0.38 + pow(s,180.0)*2.2);
        gl_FragColor=vec4(c,1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), m);
  mesh.renderOrder = -10;
  return mesh;
}

function cloudTexture(seed) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  let a = seed;
  const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 16; i++) {
    const x = 50 + r() * 156, y = 80 + r() * 100, rad = 34 + r() * 46;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(0.3, 'rgba(255,160,70,0.55)'); gr.addColorStop(1, 'rgba(255,110,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function initHero(host, canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { host.classList.add('no-webgl'); return null; }
  const small = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const sunDir = new THREE.Vector3(-0.55, 0.62, 0.5);
  const sky = skyMesh(sunDir); scene.add(sky);
  scene.fog = new THREE.Fog(0x3a64b0, 60, 170);

  // image based lighting from the same sky
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); envScene.add(skyMesh(sunDir));
  const ground = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4a6fb4, side: THREE.BackSide }));
  envScene.add(ground);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.7;

  const sun = new THREE.DirectionalLight(0xffe6c4, 3.3);
  sun.position.copy(sunDir).multiplyScalar(30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 90 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xd6e4ff, 0x41557a, 0.7));
  const rim = new THREE.DirectionalLight(0x7fb0ff, 1.1); rim.position.set(14, 5, -16); scene.add(rim);
  const burnLight = new THREE.PointLight(0xff8a3a, 0, 14, 1.6); scene.add(burnLight);

  const camera = new THREE.PerspectiveCamera(34, 2, 0.5, 900);

  /* aircraft */
  const steer = new THREE.Group(); scene.add(steer);
  let jet = new THREE.Group(); steer.add(jet);      // placeholder until the model is in (nose is +Z)
  let loaded = false;
  const flames = [], nozzles = [];
  let wingtips = [new THREE.Vector3(7.5, 0, -3.2), new THREE.Vector3(-7.5, 0, -3.2)];
  let surfaces = null;                                // animated control surfaces of the real model
  const glowMap = glowTexture();
  const attachFlame = (n, glow = 0.4) => {
    const f = createFlame(); n.add(f); flames.push(f);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    spr.position.z = -glow; spr.scale.setScalar(2.2); n.add(spr); f.userData.sprite = spr;
  };
  const swap = (obj) => { steer.remove(jet); jet = obj; steer.add(jet); loaded = true; };

  function useProcedural() {
    const j = createSu30(); j.position.set(0, -0.2, -1.2);
    j.traverse(o => { if (o.name === 'nozzleR' || o.name === 'nozzleL') nozzles.push(o); });
    nozzles.forEach(n => attachFlame(n));
    swap(j);
  }

  function useModel(gltf) {
    const model = gltf.scene;
    model.rotation.y = -Math.PI / 2;                  // the file has its nose on +X, the scene wants +Z
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.envMapIntensity = 1.5; });
    });
    model.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    model.position.set(-c.x, -0.7, -c.z);
    const wrap = new THREE.Group(); wrap.add(model);

    // afterburner anchors at the two nozzle exits (measured on the model), wingtips for the vapour trails
    for (const sgn of [1, -1]) {
      const a = new THREE.Object3D(); a.position.set(sgn * 1.36, 0.2, -9.16).add(model.position);
      wrap.add(a); nozzles.push(a); attachFlame(a, 0.3);
    }
    wingtips = [new THREE.Vector3(7.3, 0.5, -4.4).add(model.position), new THREE.Vector3(-7.3, 0.5, -4.4).add(model.position)];

    // control surfaces: their hinge is the node origin, so a local rotation is a real deflection
    const part = (name, axis) => { const n = model.getObjectByName(name); return n && { n, base: n.quaternion.clone(), axis, v: 0 }; };
    const ail = [part('Aileron_D_7', 'z'), part('Aileron_G_8', 'z')], ele = [part('Elevator_D_11', 'z'), part('Elevator_G_12', 'z')], rud = [part('Rudder_1_30', 'y'), part('Rudder_2_31', 'y')];
    if ([...ail, ...ele, ...rud].every(Boolean)) surfaces = { ail, ele, rud };
    swap(wrap);
  }

  // real download progress drives the loading bar of the hero
  const pctEl = host.querySelector('.ld-pct');
  const progress = (p) => { host.style.setProperty('--p', p.toFixed(3)); if (pctEl) pctEl.textContent = Math.round(p * 100) + '%'; };
  new GLTFLoader().load('assets/su30.glb', g => { progress(1); useModel(g); },
    e => progress(Math.min(0.97, e.loaded / (e.total || 1589484))), useProcedural);

  /* clouds */
  const cloudTex = [cloudTexture(3), cloudTexture(17), cloudTexture(41)];
  const clouds = [];
  const cr = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex[i % 3], transparent: true, depthWrite: false, opacity: 0.16 + cr() * 0.22, color: 0xb9cff0 }));
    const sc = 34 + cr() * 46;
    s.scale.set(sc * 1.6, sc, 1);
    s.position.set((cr() - 0.5) * 190, -13 - cr() * 9, -100 + cr() * 150);
    scene.add(s); clouds.push(s);
  }

  /* streaks (speed lines) */
  const NL = 70, lp = new Float32Array(NL * 6), seed = [];
  for (let i = 0; i < NL; i++) seed.push([(cr() - 0.5) * 60, (cr() - 0.5) * 26, (cr() - 0.5) * 90]);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  lines.frustumCulled = false; scene.add(lines);

  /* vapour trails (world space) */
  const NP = 420, pPos = new Float32Array(NP * 3), pAge = new Float32Array(NP).fill(1), pSize = new Float32Array(NP);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pg.setAttribute('age', new THREE.BufferAttribute(pAge, 1));
  pg.setAttribute('size', new THREE.BufferAttribute(pSize, 1));
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uK: { value: 0.2 }, uScale: { value: 400 } },
    vertexShader: `attribute float age; attribute float size; varying float vA; uniform float uScale;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vA=age; gl_PointSize=size*(1.0+age*2.6)*uScale/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; uniform float uK;
      void main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); if(d>0.5) discard;
        float a=smoothstep(0.5,0.0,d)*pow(1.0-vA,1.6)*uK; gl_FragColor=vec4(vec3(0.95,0.97,1.0),a); }`,
  });
  const trail = new THREE.Points(pg, pm); trail.frustumCulled = false; scene.add(trail);
  let pHead = 0;

  /* interaction state */
  const st = { mx: 0, my: 0, tx: 0, ty: 0, boost: 0, boostT: 0, roll: 0, rolling: -1, born: -1, down: 0, moved: 0, speed: 1, visible: true };
  const tmp = new THREE.Vector3();

  const rectOf = () => host.getBoundingClientRect();
  addEventListener('pointermove', e => {
    const r = rectOf();
    const inside = e.clientX >= r.left - 80 && e.clientX <= r.right + 80 && e.clientY >= r.top - 80 && e.clientY <= r.bottom + 80;
    const flip = document.documentElement.dir === 'rtl' ? -1 : 1; // the canvas is mirrored in Arabic
    if (inside) { st.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1) * flip; st.ty = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1); }
    else { st.tx = 0; st.ty = 0; }
  }, { passive: true });
  host.addEventListener('pointerleave', () => { st.tx = 0; st.ty = 0; });
  host.addEventListener('pointerdown', e => {
    if (e.target.closest('a,button')) return;
    st.down = performance.now(); st.moved = 0; st.boostT = 1;
  });
  const up = () => {
    if (!st.down) return;
    const dt = performance.now() - st.down; st.down = 0; st.boostT = 0;
    if (dt < 260 && st.rolling < 0) st.rolling = 0;
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', () => { st.down = 0; st.boostT = 0; });

  /* layout */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const wide = aspect > 1.5;
    const d = wide ? 32 : (aspect > 1 ? 37 : 46);
    camera.userData.d = d;
    camera.clearViewOffset();
    if (wide) camera.setViewOffset(w, h, -w * 0.25, h * 0.03, w, h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  new IntersectionObserver(es => { st.visible = es[0].isIntersecting; }, { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => { st.visible = !document.hidden; });

  /* HUD */
  const hud = { mach: document.getElementById('hud-mach'), alt: document.getElementById('hud-alt'), hdg: document.getElementById('hud-hdg'), g: document.getElementById('hud-g') };
  let hudT = 0;

  const clock = new THREE.Clock();
  let first = true;

  function frame() {
    requestAnimationFrame(frame);
    if (!st.visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (loaded && st.born < 0) st.born = t;

    // input smoothing
    st.mx += (st.tx - st.mx) * Math.min(1, dt * 4);
    st.my += (st.ty - st.my) * Math.min(1, dt * 4);
    st.boost += (st.boostT - st.boost) * Math.min(1, dt * 3.2);

    // barrel roll
    let rollExtra = 0;
    if (st.rolling >= 0) { st.rolling += dt / 1.25; rollExtra = ease(Math.min(st.rolling, 1)) * Math.PI * 2; if (st.rolling >= 1) st.rolling = -1; }

    // fly-in
    const fi = !loaded ? 0 : reduce ? 1 : clamp((t - st.born - 0.15) / 2.6, 0, 1), e = ease(fi);
    const idle = reduce ? 0 : 1;
    steer.position.set(-34 * (1 - e) + st.mx * 0.9, -7 * (1 - e) + Math.sin(t * 0.9) * 0.28 * idle + st.my * 0.5, -40 * (1 - e));
    steer.rotation.order = 'YXZ';
    steer.rotation.z = -st.mx * 0.62 + Math.sin(t * 0.7) * 0.03 * idle + (1 - e) * 1.2 - rollExtra;
    steer.rotation.x = -st.my * 0.26 + Math.sin(t * 0.55) * 0.02 * idle - (1 - e) * 0.18;
    steer.rotation.y = -st.mx * 0.22;

    // control surfaces follow the stick: ailerons roll, elevators pitch, rudders yaw
    if (surfaces) {
      const q = new THREE.Quaternion(), ax = { z: new THREE.Vector3(0, 0, 1), y: new THREE.Vector3(0, 1, 0) };
      const roll = clamp(st.mx * 1.2 + (st.rolling >= 0 ? 1 : 0), -1, 1), pitch = clamp(st.my + st.boost * 0.15, -1, 1), yaw = st.mx;
      const flutter = Math.sin(t * 2.1) * 0.015 * idle;
      const drive = (list, target) => list.forEach((p, i) => {
        p.v += (target(i) - p.v) * Math.min(1, dt * 7);
        p.n.quaternion.copy(p.base).multiply(q.setFromAxisAngle(ax[p.axis], p.v));
      });
      drive(surfaces.ail, i => (i === 0 ? 1 : -1) * roll * 0.42 + flutter);
      drive(surfaces.ele, () => -pitch * 0.34 + flutter);
      drive(surfaces.rud, () => yaw * 0.32);
    }

    // afterburner
    const power = 0.34 + st.boost * 0.9 + (Math.abs(st.mx) + Math.abs(st.my)) * 0.08 + (rollExtra > 0 ? 0.35 : 0);
    flames.forEach((f, i) => {
      const u = f.userData;
      u.mat.uniforms.uTime.value = t + i * 0.37;
      u.mat.uniforms.uPower.value = clamp(power, 0, 1.6);
      u.coreMat.uniforms.uPower.value = clamp(power * 1.2, 0, 1.8);
      const len = 0.35 + clamp(power, 0, 1.4) * 0.8;
      f.scale.set(1, 1, len);
      const sp = u.sprite; sp.material.opacity = clamp(0.25 + power * 0.6, 0, 1); sp.scale.setScalar(1.4 + power * 1.8);
    });
    nozzles[0] && nozzles[0].getWorldPosition(tmp);
    burnLight.position.copy(tmp).add(new THREE.Vector3(0, 0, -2)); burnLight.intensity = 14 * power;

    // camera: gentle orbit + fov push on boost
    const V = window.__view;
    const d = V ? V.d : (camera.userData.d || 41);
    const az = V ? V.az : 0.72 + st.mx * 0.1 + Math.sin(t * 0.18) * 0.03 * idle, el = V ? V.el : 0.26 + st.my * 0.04;
    camera.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d + 1, Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(0, 0.4, 0);
    camera.fov = 34 + st.boost * 7; camera.updateProjectionMatrix();
    if (st.boost > 0.5) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06, 0).multiplyScalar(st.boost));

    // world flow: clouds, streaks, trails
    const flow = (7 + st.boost * 46) * (reduce ? 0 : 1);
    clouds.forEach(c => { c.position.z -= flow * dt; if (c.position.z < -105) { c.position.z += 160; c.position.x = (Math.random() - 0.5) * 190; } });
    lines.material.opacity = st.boost * 0.5;
    if (st.boost > 0.02) {
      const len = 2 + st.boost * 14;
      for (let i = 0; i < NL; i++) {
        const s = seed[i]; s[2] -= flow * 2.4 * dt; if (s[2] < -50) s[2] += 100;
        lp.set([s[0], s[1], s[2], s[0], s[1], s[2] + len], i * 6);
      }
      lg.attributes.position.needsUpdate = true;
    }
    const k = reduce ? 0 : 1;
    for (let i = 0; i < NP; i++) {
      if (pAge[i] < 1) { pAge[i] += dt * 0.55; pPos[i * 3 + 2] -= (14 + st.boost * 40) * dt; pPos[i * 3 + 1] += dt * 0.15; }
    }
    jet.updateWorldMatrix(true, true);
    const spawn = (v, size) => {
      tmp.copy(v); jet.localToWorld(tmp);
      const i = pHead; pHead = (pHead + 1) % NP;
      pPos[i * 3] = tmp.x; pPos[i * 3 + 1] = tmp.y; pPos[i * 3 + 2] = tmp.z; pAge[i] = 0; pSize[i] = size;
    };
    if (k) { for (const w of wingtips) spawn(w, 0.9); }
    pg.attributes.position.needsUpdate = true; pg.attributes.age.needsUpdate = true; pg.attributes.size.needsUpdate = true;
    pm.uniforms.uK.value = 0.1 + st.boost * 0.55 + Math.abs(st.mx) * 0.2;
    pm.uniforms.uScale.value = renderer.domElement.height * 0.55;

    renderer.render(scene, camera);
    if (first && loaded) { first = false; host.classList.add('ready'); }

    hudT += dt;
    if (hudT > 0.12 && hud.mach) {
      hudT = 0;
      const mach = 0.82 + st.boost * 0.95 + Math.abs(st.mx) * 0.06;
      hud.mach.textContent = mach.toFixed(2);
      hud.alt.textContent = Math.round(8400 + st.my * 2600 + Math.sin(t) * 18).toLocaleString('en-US').replace(/,/g, ' ');
      hud.hdg.textContent = String(Math.round((270 + st.mx * 38 + 360) % 360)).padStart(3, '0');
      hud.g.textContent = (1 + Math.abs(st.mx) * 2.6 + st.boost * 1.4 + (rollExtra > 0 ? 2 : 0)).toFixed(1);
    }
  }
  frame();
  return { renderer, scene, camera, steer, jet };
}
