// "Gyro Core": an interactive model built only from code (no imported mesh). Drag to orbit.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ── Many models (Sketchfab downloads, older exporters) use KHR_materials_pbrSpecularGlossiness. Three.js dropped
   it, so those models show up grey, with no colours or textures. This plugin reads it and converts it to the
   metal/roughness model per pixel (the Khronos conversion), so the original colours and textures come back. ── */
const SG = 'KHR_materials_pbrSpecularGlossiness';
class SpecGlossPlugin {
  constructor(parser) { this.parser = parser; this.name = SG; }
  getMaterialType(i) { const d = this.parser.json.materials[i]; return d.extensions && d.extensions[SG] ? THREE.MeshPhysicalMaterial : null; }
  async extendMaterialParams(i, params) {
    const d = this.parser.json.materials[i], ext = d.extensions && d.extensions[SG];
    if (!ext) return;
    const df = ext.diffuseFactor || [1, 1, 1, 1];
    params.color = new THREE.Color().setRGB(df[0], df[1], df[2], THREE.LinearSRGBColorSpace);
    params.opacity = df[3];
    const jobs = [];
    if (ext.diffuseTexture) jobs.push(this.parser.assignTexture(params, 'map', ext.diffuseTexture, THREE.SRGBColorSpace));
    if (ext.specularGlossinessTexture) jobs.push(this.parser.assignTexture(params, 'specularColorMap', ext.specularGlossinessTexture, THREE.SRGBColorSpace));
    await Promise.all(jobs);
    params.metalness = 0; params.roughness = 1;
    params.userData = { sg: { spec: ext.specularFactor || [1, 1, 1], gloss: ext.glossinessFactor === undefined ? 1 : ext.glossinessFactor } };
  }
}
const SG_GLSL = `
uniform vec3 sgSpec; uniform float sgGloss;
float sgMet = 0.0; float sgRough = 1.0;
float sgBright(vec3 c){ return sqrt(0.299*c.r*c.r + 0.587*c.g*c.g + 0.114*c.b*c.b); }
float sgSolve(float diff, float spec, float oneMinus){
  const float de = 0.04;
  if (spec < de) return 0.0;
  float b = diff * oneMinus / (1.0 - de) + spec - 2.0 * de;
  float c = de - spec;
  float D = max(b*b - 4.0*de*c, 0.0);
  return clamp((-b + sqrt(D)) / (2.0*de), 0.0, 1.0);
}`;
const SG_APPLY = `
{
  vec4 sgTex = vec4(1.0);
  #ifdef USE_SPECULAR_COLORMAP
    sgTex = texture2D(specularColorMap, vSpecularColorMapUv);
  #endif
  vec3 sgS = sgSpec * sgTex.rgb; float sgG = sgGloss * sgTex.a;
  vec3 sgD = diffuseColor.rgb;
  float oneMinus = 1.0 - max(max(sgS.r, sgS.g), sgS.b);
  sgMet = sgSolve(sgBright(sgD), sgBright(sgS), oneMinus);
  vec3 fromD = sgD * (oneMinus / (1.0 - 0.04) / max(1.0 - sgMet, 1e-4));
  vec3 fromS = (sgS - 0.04 * (1.0 - sgMet)) * (1.0 / max(sgMet, 1e-4));
  diffuseColor.rgb = mix(fromD, fromS, sgMet * sgMet);
  sgRough = 1.0 - sgG;
}`;
function patchSpecGloss(mat) {
  const sg = mat.userData && mat.userData.sg; if (!sg) return;
  mat.onBeforeCompile = sh => {
    sh.uniforms.sgSpec = { value: new THREE.Vector3(...sg.spec) };
    sh.uniforms.sgGloss = { value: sg.gloss };
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', SG_GLSL + '\nvoid main() {')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + SG_APPLY)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(sgRough, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = sgMet;');
  };
  mat.customProgramCacheKey = () => 'sg' + (mat.specularColorMap ? 1 : 0);
  mat.needsUpdate = true;
}

export function createLab(canvas, ui) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  camera.position.set(5.6, 3, 8.8);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .7;

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 5); scene.add(key);
  const lightA = new THREE.PointLight(0x6a3bff, 70, 16); lightA.position.set(3.5, 2, 3); scene.add(lightA);
  const lightB = new THREE.PointLight(0x6a3bff, 40, 16); lightB.position.set(-3.5, -1, -3); scene.add(lightB);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .07;
  controls.enablePan = false; controls.enableZoom = false;
  controls.minDistance = 3; controls.maxDistance = 24; controls.zoomSpeed = .8;
  controls.minPolarAngle = .35; controls.maxPolarAngle = 2.5;
  controls.autoRotate = true; controls.autoRotateSpeed = 1.4;
  canvas.style.touchAction = 'pan-y'; // let the page scroll vertically on touch screens

  /* materials */
  const matMain = new THREE.MeshPhysicalMaterial({ color: 0xf2f2ed, metalness: 1, roughness: .14, clearcoat: 1, clearcoatRoughness: .08 });
  const matCore = new THREE.MeshPhysicalMaterial({ color: 0xf0f879, metalness: 1, roughness: .08, clearcoat: 1 });
  const matGlow = new THREE.MeshBasicMaterial({ color: 0xf0f879 });
  const matOrb = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf0f879, emissiveIntensity: 1.6 });
  const wireMats = [];

  const root = new THREE.Group(); scene.add(root);
  const parts = []; // { obj, dir:Vector3, spin }

  // core + inner glow
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 3), matCore);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.38, 32, 32), matGlow);
  const coreGrp = new THREE.Group(); coreGrp.add(core, glow); root.add(coreGrp);
  parts.push({ obj: coreGrp, dir: new THREE.Vector3(0, 0, 0) });

  // three gimbal rings, each in its own group so it can spin on a different axis
  const ringDefs = [
    { r: 1.2, t: .06, axis: 'x', speed: .6, dir: [0, 1.5, 0] },
    { r: 1.6, t: .07, axis: 'y', speed: -.45, dir: [0, -1.5, 0] },
    { r: 2.0, t: .08, axis: 'z', speed: .3, dir: [0, 2.7, 0] },
  ];
  const rings = ringDefs.map(d => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.TorusGeometry(d.r, d.t, 28, 140), matMain);
    g.add(m);
    // notches around the ring
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const n = new THREE.Mesh(new THREE.BoxGeometry(.05, d.t * 2.6, d.t * 2.6), matMain);
      n.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0); n.rotation.z = a; g.add(n);
    }
    if (d.axis === 'x') g.rotation.y = Math.PI / 2;
    if (d.axis === 'y') g.rotation.x = Math.PI / 2;
    const holder = new THREE.Group(); holder.add(g); root.add(holder);
    parts.push({ obj: holder, dir: new THREE.Vector3(...d.dir) });
    return { holder, ...d };
  });

  // turbine blades
  const BL = 28;
  const blades = new THREE.InstancedMesh(new THREE.BoxGeometry(.06, .5, .26), matMain, BL);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < BL; i++) {
    const a = (i / BL) * Math.PI * 2;
    tmp.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6);
    tmp.rotation.set(0, -a, .5); tmp.updateMatrix(); blades.setMatrixAt(i, tmp.matrix);
  }
  const bladeGrp = new THREE.Group(); bladeGrp.add(blades); root.add(bladeGrp);
  parts.push({ obj: bladeGrp, dir: new THREE.Vector3(0, -2.9, 0) });

  // orbiters
  const orbiters = [0, 1, 2].map(i => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.11, 24, 24), matOrb);
    const holder = new THREE.Group(); holder.rotation.set(i * 1.05, i * .7, i * .4);
    m.position.x = 3.15; holder.add(m); root.add(holder);
    parts.push({ obj: m, dir: new THREE.Vector3(1.4, 0, 0), local: true });
    return { holder, m, speed: .9 + i * .35 };
  });

  // base rings (floor)
  const floor = new THREE.Group(); floor.position.y = -2.7;
  [2.6, 3.4, 4.4].forEach((r, i) => {
    const m = new THREE.MeshBasicMaterial({ color: 0x6a3bff, transparent: true, opacity: .5 - i * .13, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + .02, 160), m); ring.rotation.x = -Math.PI / 2; floor.add(ring); wireMats.push(m);
  });
  scene.add(floor);

  /* behaviours */
  const state = { explode: 0, explodeTarget: 0, scrollExplode: 1, btnExplode: false };
  function setMaterial(mode) {
    if (mode === 'chrome') {
      matMain.color.set(0xf2f2ed); matMain.metalness = 1; matMain.roughness = .14; matMain.emissive.set(0x000000); matMain.emissiveIntensity = 0;
      matCore.color.set(0xf0f879); matCore.metalness = 1; matCore.roughness = .08; matCore.emissive.set(0x000000);
    } else if (mode === 'matte') {
      matMain.color.set(0x8e8e8e); matMain.metalness = .15; matMain.roughness = .8; matMain.emissive.set(0x000000); matMain.emissiveIntensity = 0;
      matCore.color.set(0xf9ffc7); matCore.metalness = .1; matCore.roughness = .7; matCore.emissive.set(0x000000);
    } else {
      matMain.color.set(0x211d1d); matMain.metalness = .6; matMain.roughness = .3; matMain.emissive.set(0x6a3bff); matMain.emissiveIntensity = 1.5;
      matCore.color.set(0x211d1d); matCore.metalness = .6; matCore.roughness = .3; matCore.emissive.set(0x5915ff); matCore.emissiveIntensity = 1.6;
    }
    matMain.needsUpdate = matCore.needsUpdate = true;
  }
  function setLight(hex) {
    lightA.color.set(hex); lightB.color.set(hex); matGlow.color.set(hex); matOrb.emissive.set(hex);
    wireMats.forEach(m => m.color.set(hex));
  }
  let wireOn = false;
  function setWire(on) {
    wireOn = on; matMain.wireframe = matCore.wireframe = on;
    if (custom) { custom.mats.forEach(m => { m.wireframe = on; }); clayMat.wireframe = on; }
  }
  // "Original" keeps the model's own colours and textures; "Clay" shows the shape only
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: .62, metalness: 0 });
  function setLook(mode) {
    if (!custom) return;
    custom.look = mode;
    custom.meshes.forEach(m => { m.material = mode === 'clay' ? clayMat : custom.orig.get(m); });
  }
  function setSpin(on) { controls.autoRotate = on; }
  function setExplode(on) { state.btnExplode = on; }
  function setScrollExplode(v) { state.scrollExplode = v; }

  /* ── bring your own model: a .glb exported from Blender (File → Export → glTF 2.0 → glTF Binary) ── */
  let custom = null;
  const floorY = floor.position.y;
  function clearCustom() {
    if (!custom) return;
    custom.meshes.forEach(m => { m.material = custom.orig.get(m); });   // so the originals are freed, not the clay
    scene.remove(custom.wrap);
    custom.wrap.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      [].concat(o.material || []).forEach(m => { Object.values(m).forEach(v => v && v.isTexture && v.dispose()); m.dispose(); });
    });
    custom = null;
  }
  function showGyro() { clearCustom(); root.visible = true; floor.position.y = floorY; setWire(wireOn); resetView(true); }
  async function loadModel(file) {
    if (!/\.glb$/i.test(file.name)) throw new Error('Use a .glb file. In Blender: File → Export → glTF 2.0 → format: glTF Binary.');
    if (file.size > 40 * 1024 * 1024) throw new Error('That file is over 40 MB. Export a lighter version (fewer polygons, smaller textures).');
    const buf = await file.arrayBuffer();
    let gltf;
    try { const loader = new GLTFLoader(); loader.register(p => new SpecGlossPlugin(p)); gltf = await new Promise((res, rej) => loader.parse(buf, '', res, rej)); }
    catch (e) {
      const m = String(e && e.message || e);
      throw new Error(/draco|meshopt/i.test(m) ? 'This file uses mesh compression I do not decode here. Export again with compression turned off.' : 'I could not read that file as a glTF binary.');
    }
    clearCustom();
    const obj = gltf.scene, mats = new Set(), meshes = [], orig = new Map(), texs = new Set();
    let tris = 0;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    obj.traverse(o => {
      if (!o.isMesh) return;
      meshes.push(o); orig.set(o, o.material);
      const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      [].concat(o.material).forEach(m => {
        patchSpecGloss(m); m.wireframe = wireOn; mats.add(m);
        Object.values(m).forEach(v => { if (v && v.isTexture) { v.anisotropy = maxAniso; texs.add(v); } });
      });
    });
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (!isFinite(longest) || longest <= 0) throw new Error('That file has no visible geometry.');
    obj.position.sub(c);
    const wrap = new THREE.Group(); wrap.add(obj); wrap.scale.setScalar(4.4 / longest);
    scene.add(wrap);
    root.visible = false;
    floor.position.y = -(size.y * wrap.scale.x) / 2 - .25;
    custom = { wrap, mats: [...mats], meshes, orig, look: 'original' };
    clayMat.wireframe = wireOn;
    resetView(true);
    return { name: file.name, tris: Math.round(tris), meshes: meshes.length, textures: texs.size };
  }

  /* ── view: zoom, reset, snapshot, fullscreen ── */
  const HOME = new THREE.Vector3(5.6, 3, 8.8);
  let zoomTo = null, resetAnim = false, fsMode = false;
  function zoom(f) {
    resetAnim = false;
    const d = camera.position.distanceTo(controls.target);
    zoomTo = Math.min(controls.maxDistance, Math.max(controls.minDistance, (zoomTo || d) * f));
  }
  function resetView(instant) {
    zoomTo = null;
    if (instant) { camera.position.copy(HOME); controls.target.set(0, 0, 0); controls.update(); resetAnim = false; } else resetAnim = true;
  }
  function stopAnim() { zoomTo = null; resetAnim = false; }
  function snapshot() {
    renderer.render(scene, camera);
    return new Promise(res => canvas.toBlob(b => {
      if (!b) return res(false);
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'billel-3d-lab.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res(true);
    }, 'image/png'));
  }
  function setFullscreenMode(on) {            // in fullscreen: wheel zoom + right-drag pan, no page scroll to protect
    fsMode = on; controls.enablePan = on; controls.enableZoom = on;
    canvas.style.touchAction = on ? 'none' : 'pan-y';
    controls.minPolarAngle = on ? 0 : .35; controls.maxPolarAngle = on ? Math.PI : 2.5;
    if (!on) controls.enableZoom = false;
  }
  canvas.addEventListener('wheel', e => { if (!fsMode) controls.enableZoom = e.ctrlKey; }, { capture: true, passive: true });
  canvas.addEventListener('pointerdown', stopAnim);

  function resize() {
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  /* render only while visible */
  let visible = false, frames = 0, last = performance.now(), fpsT = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);

  const clock = new THREE.Clock();
  function frame() {
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    state.explodeTarget = state.btnExplode ? 1 : state.scrollExplode;
    state.explode += (state.explodeTarget - state.explode) * (1 - Math.pow(.003, dt));
    const e = state.explode, ee = e * e * (3 - 2 * e) * (e > .01 ? 1 : 0);

    parts.forEach(p => {
      if (p.local) p.obj.position.x = 3.15 + p.dir.x * ee; else p.obj.position.copy(p.dir).multiplyScalar(ee);
    });
    coreGrp.rotation.y = t * .5; coreGrp.rotation.x = t * .3; core.scale.setScalar(1 + Math.sin(t * 2) * .02);
    rings.forEach(r => { r.holder.rotation[r.axis] += r.speed * dt * (1 + ee * 1.5); });
    bladeGrp.rotation.y += dt * .5 * (1 + ee * 2);
    orbiters.forEach(o => { o.holder.rotation.y += dt * o.speed; });

    if (zoomTo !== null) {
      const d = camera.position.distanceTo(controls.target), nd = d + (zoomTo - d) * (1 - Math.pow(.0008, dt));
      camera.position.sub(controls.target).setLength(nd).add(controls.target);
      if (Math.abs(nd - zoomTo) < .02) zoomTo = null;
    }
    if (resetAnim) {
      const k = 1 - Math.pow(.001, dt);
      camera.position.lerp(HOME, k); controls.target.lerp(new THREE.Vector3(), k);
      if (camera.position.distanceTo(HOME) < .02) resetAnim = false;
    }
    controls.update(dt);
    renderer.render(scene, camera);

    frames++; fpsT += dt;
    if (fpsT > .6 && ui && ui.fps) { ui.fps.textContent = Math.round(frames / fpsT) + ' fps'; frames = 0; fpsT = 0; }
  }

  canvas.addEventListener('pointerdown', () => ui && ui.onFirstDrag && ui.onFirstDrag(), { once: true });
  setLight('#6a3bff');

  return { loadModel, showGyro, frame, setMaterial, setLook, setLight, setWire, setSpin, setExplode, setScrollExplode, zoom, resetView, snapshot, setFullscreenMode, resize, controls, camera };
}
