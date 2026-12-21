// Fixed full-page WebGL stage: a living "core" blob, four shapes (Web, SaaS, 3D, Design) and a particle field.
// main.js drives it from scroll via stage.go({...}).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const BLOB_VERT = /* glsl */`
uniform float uTime; uniform float uAmp; uniform float uPulse; uniform vec3 uMDir; uniform float uMStr;
varying vec3 vNormal; varying vec3 vPos; varying float vDisp;
${NOISE}
vec3 displace(vec3 p){
  float n = snoise(p*.85 + vec3(uTime*.22));
  float n2 = snoise(p*1.9 - vec3(uTime*.38))*.3;
  float bump = smoothstep(.25,1.,dot(normalize(p),uMDir))*uMStr;
  float d = (n+n2)*(uAmp+uPulse) + bump;
  return p*(1.+d);
}
void main(){
  vec3 p = position;
  vec3 t = normalize(cross(normalize(p), vec3(0.,1.,.001)));
  vec3 b = normalize(cross(normalize(p), t));
  float r = length(p), e = .012;
  vec3 p0 = displace(p);
  vec3 p1 = displace(normalize(p + t*e)*r);
  vec3 p2 = displace(normalize(p + b*e)*r);
  vec3 nn = normalize(cross(p1-p0, p2-p0));
  if(dot(nn, p) < 0.) nn = -nn;
  vDisp = length(p0)/r - 1.;
  vNormal = normalize(normalMatrix*nn);
  vec4 mv = modelViewMatrix*vec4(p0,1.);
  vPos = mv.xyz;
  gl_Position = projectionMatrix*mv;
}`;

const BLOB_FRAG = /* glsl */`
uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
varying vec3 vNormal; varying vec3 vPos; varying float vDisp;
void main(){
  vec3 N = normalize(vNormal), V = normalize(-vPos);
  float ndv = max(dot(N,V),0.);
  float fres = pow(1.-ndv, 2.6);
  float k = smoothstep(-.35,.45, vDisp*2.2 + N.y*.55 + N.x*.2);
  vec3 base = mix(uC1,uC2,k);
  float diff = max(dot(N, normalize(vec3(.55,.85,.6))),0.);
  vec3 col = base*(.28+.9*diff);
  col += fres*uC3*1.5;
  float bands = sin(vDisp*55.+uTime*.8)*.5+.5;
  col += bands*.07*uC3*(1.-ndv);
  col += pow(max(dot(reflect(-V,N), normalize(vec3(.4,.9,.5))),0.), 28.)*.55;
  gl_FragColor = vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, k) => a + (b - a) * k;

function edgeLines(geo, color = 0xf0f879, opacity = .85) {
  return new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness: .25, roughness: .35, ...extra });

/* ── shape 1: Web — a browser window with floating UI blocks ── */
function buildWeb() {
  const g = new THREE.Group(), floats = [];
  const frameGeo = new THREE.BoxGeometry(3.4, 2.3, .14);
  g.add(new THREE.Mesh(frameGeo, new THREE.MeshPhysicalMaterial({ color: 0x2a2525, metalness: .3, roughness: .22, clearcoat: 1, transparent: true, opacity: .93 })));
  g.add(edgeLines(frameGeo));
  const bar = new THREE.Mesh(new THREE.BoxGeometry(3.4, .32, .16), std(0x363232)); bar.position.y = 1.0; g.add(bar);
  [[-1.45, 0xff5f57], [-1.27, 0xfebc2e], [-1.09, 0x28c840]].forEach(([x, c]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 16), new THREE.MeshBasicMaterial({ color: c })); d.position.set(x, 1.0, .1); g.add(d);
  });
  const add = (w, h, d, x, y, z, color, emissive = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color, { emissive: color, emissiveIntensity: emissive }));
    m.position.set(x, y, z); m.userData = { z0: z, ph: rnd(0, 6.28) }; g.add(m); floats.push(m); return m;
  };
  add(1.8, .17, .06, -.65, .52, .22, 0xf0f879, 1.5);
  add(1.25, .1, .05, -.9, .26, .2, 0xb2b2b2, .2);
  add(.95, .1, .05, -1.02, .08, .2, 0xb2b2b2, .2);
  add(.9, .36, .07, -1.0, -.32, .3, 0x5915ff, 1.3);
  add(1.05, 1.0, .09, .95, -.02, .32, 0x5915ff, 1.0);
  [-1.1, 0, 1.1].forEach((x, i) => add(.9, .46, .06, x, -.82, .2 + i * .03, [0x363232, 0x4a4444, 0x363232][i], .45));
  g.userData.floats = floats;
  return g;
}

/* ── shape 2: SaaS — stacked layers + live bar chart ── */
function buildSaas() {
  const g = new THREE.Group(), slabs = [], bars = [];
  const cols = [0x2a2525, 0x3c1bb3, 0x5915ff, 0x1a1717];
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.BoxGeometry(3.1, .1, 2.1);
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: cols[i], metalness: .4, roughness: .2, clearcoat: 1, transparent: true, opacity: .9 }));
    m.position.y = (i - 1.5) * .62; m.userData.y0 = m.position.y; m.userData.ph = i * 1.1;
    m.add(edgeLines(geo, 0xf0f879, .75)); g.add(m); slabs.push(m);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(.7, .04, .5), std(0xb2b2b2, { emissive: 0xf0f879, emissiveIntensity: .12 }));
      c.position.set(-1 + k * .95, .07, -.55); m.add(c);
    }
  }
  const top = slabs[3];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(.24, 1, .24), std(i % 2 ? 0xf0f879 : 0x5915ff, { emissive: i % 2 ? 0xf0f879 : 0x5915ff, emissiveIntensity: .7 }));
    b.position.set(-1.1 + i * .37, 0, .4); b.userData.ph = i * .7; top.add(b); bars.push(b);
  }
  g.rotation.x = .38;
  g.userData = { slabs, bars };
  return g;
}

/* ── shape 3: 3D — a glossy torus knot ── */
function buildKnot() {
  const g = new THREE.Group();
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.95, .3, 280, 42, 2, 3), new THREE.MeshPhysicalMaterial({ color: 0x5915ff, metalness: 1, roughness: .13, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.5 }));
  const wire = new THREE.Mesh(new THREE.TorusKnotGeometry(.95, .3, 120, 14, 2, 3), new THREE.MeshBasicMaterial({ color: 0xf0f879, wireframe: true, transparent: true, opacity: .22 }));
  wire.scale.setScalar(1.14);
  g.add(knot, wire); g.userData = { knot, wire };
  return g;
}

/* ── shape 4: Design — a live bézier with handles on an artboard ── */
function buildDesign() {
  const g = new THREE.Group();
  const P = [new THREE.Vector3(-1.5, -.8, 0), new THREE.Vector3(-.6, 1.6, .2), new THREE.Vector3(.6, -1.7, -.2), new THREE.Vector3(1.5, .9, 0)];
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf0f879, emissiveIntensity: 1.4, roughness: .3 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(...P), 120, .045, 10), tubeMat);
  g.add(tube);
  const board = new THREE.BoxGeometry(3.6, 2.6, .01);
  g.add(edgeLines(board, 0xb2b2b2, .45));
  const anchorMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const a0 = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .18), anchorMat), a3 = a0.clone();
  const hMat = new THREE.MeshBasicMaterial({ color: 0x5915ff });
  const h1 = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 16), hMat), h2 = h1.clone();
  const lineMat = new THREE.LineBasicMaterial({ color: 0x5915ff, transparent: true, opacity: .8 });
  const l1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P[0], P[1]]), lineMat);
  const l2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P[3], P[2]]), lineMat);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfe572a }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, .012, 8, 120), new THREE.MeshBasicMaterial({ color: 0xf0f879, transparent: true, opacity: .35 }));
  ring.position.z = -.3;
  g.add(a0, a3, h1, h2, l1, l2, dot, ring);
  g.userData = { P, tube, a0, a3, h1, h2, l1, l2, dot, ring, tubeMat };
  return g;
}

export function createStage(canvas, { reduced = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  const CAM_Z = 9;
  camera.position.set(0, 0, CAM_Z);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  scene.add(new THREE.AmbientLight(0xffffff, .3));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const pc = new THREE.PointLight(0xf0f879, 55, 14); pc.position.set(-4, -1, 3); scene.add(pc);
  const pv = new THREE.PointLight(0x5915ff, 55, 14); pv.position.set(4, -3, 2); scene.add(pv);

  const rig = new THREE.Group(); scene.add(rig);

  // core
  const core = new THREE.Group(); rig.add(core);
  const blobMat = new THREE.ShaderMaterial({
    vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG,
    uniforms: {
      uTime: { value: 0 }, uAmp: { value: .17 }, uPulse: { value: 0 }, uMDir: { value: new THREE.Vector3(0, 0, 1) }, uMStr: { value: 0 },
      uC1: { value: new THREE.Color(0x3a0fb8) }, uC2: { value: new THREE.Color(0x5915ff) }, uC3: { value: new THREE.Color(0xf0f879) }
    }
  });
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, reduced ? 24 : 48), blobMat);
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.95, 2), new THREE.MeshBasicMaterial({ color: 0xf2f2ed, wireframe: true, transparent: true, opacity: .2 }));
  core.add(blob, wire);

  // shapes
  const shapes = [buildWeb(), buildSaas(), buildKnot(), buildDesign()];
  shapes.forEach(s => { s.visible = false; s.scale.setScalar(.0001); rig.add(s); });

  // particles
  const N = reduced ? 700 : 1800;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = rnd(3.5, 15), th = Math.random() * 6.283, ph = Math.acos(rnd(-1, 1));
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); pos[i * 3 + 2] = r * Math.cos(ph) - 2;
  }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .035, color: 0xf2f2ed, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(points);

  // state
  const tgt = { fx: .4, fy: 0, s: 1, core: 1, shape: -1, spin: 0 };
  const cur = { fx: .4, fy: 0, s: .55, core: 0, spin: 0 };
  const vis = [0, 0, 0, 0];
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let enabled = true, vel = 0, pulse = 0, w = 1, h = 1, mStr = 0;
  const ray = new THREE.Raycaster(), tmpC = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), ndc = new THREE.Vector2();

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();

  function view() { const vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * CAM_Z; return { vh, vw: vh * camera.aspect }; }

  function frame(t, dt) {
    if (!enabled) return;
    dt = Math.min(dt, .05);
    const k = 1 - Math.pow(.0009, dt);
    cur.fx = lerp(cur.fx, tgt.fx, k); cur.fy = lerp(cur.fy, tgt.fy, k);
    cur.s = lerp(cur.s, tgt.s, k); cur.core = lerp(cur.core, tgt.core, k);
    cur.spin = lerp(cur.spin, tgt.spin, k);
    mouse.sx = lerp(mouse.sx, mouse.x, 1 - Math.pow(.01, dt)); mouse.sy = lerp(mouse.sy, mouse.y, 1 - Math.pow(.01, dt));
    vel = lerp(vel, 0, 1 - Math.pow(.05, dt)); pulse = lerp(pulse, 0, 1 - Math.pow(.08, dt));

    const { vh, vw } = view();
    const narrow = vw < 6.5;
    const base = THREE.MathUtils.clamp(vw / 10.5, .42, 1.15);
    rig.position.set(cur.fx * vw / 2, cur.fy * vh / 2 + (narrow ? vh * .27 : 0), 0);
    rig.scale.setScalar(Math.max(cur.s * base, .0001));
    rig.rotation.y = mouse.sx * .3; rig.rotation.x = -mouse.sy * .18;
    camera.position.x = mouse.sx * .25; camera.position.y = -mouse.sy * .18; camera.lookAt(0, 0, 0);

    // core
    core.visible = cur.core > .01;
    if (core.visible) {
      core.scale.setScalar(cur.core);
      blobMat.uniforms.uTime.value = t;
      blobMat.uniforms.uPulse.value = Math.min(pulse, .35);
      blob.rotation.y = t * .12; blob.rotation.x = Math.sin(t * .2) * .2;
      wire.rotation.y = -t * .1 + vel * .02; wire.rotation.z = t * .06;
    }

    // the blob swells toward the cursor when it gets close
    if (core.visible) {
      blob.updateWorldMatrix(true, false);
      tmpC.setFromMatrixPosition(blob.matrixWorld);
      const Rw = 1.45 * blob.getWorldScale(tmpS).x;
      ndc.set(mouse.sx, -mouse.sy); ray.setFromCamera(ndc, camera);
      ray.ray.closestPointToPoint(tmpC, tmpP);
      tmpD.copy(tmpP).sub(tmpC);
      const dist = tmpD.length();
      tmpD.add(tmpP.copy(camera.position).sub(tmpC).normalize().multiplyScalar(Rw * .6)).normalize();
      blob.getWorldQuaternion(tmpQ).invert(); tmpD.applyQuaternion(tmpQ);
      mStr = lerp(mStr, Math.max(0, 1 - dist / (Rw * 1.8)) * .3 * (reduced ? 0 : 1), 1 - Math.pow(.02, dt));
      blobMat.uniforms.uMStr.value = mStr; blobMat.uniforms.uMDir.value.lerp(tmpD, 1 - Math.pow(.01, dt)).normalize();
    }

    // shapes
    shapes.forEach((s, i) => {
      vis[i] = lerp(vis[i], tgt.shape === i ? 1 : 0, 1 - Math.pow(.004, dt));
      s.visible = vis[i] > .01;
      if (!s.visible) return;
      const e = vis[i] * vis[i] * (3 - 2 * vis[i]);
      s.scale.setScalar(Math.max(e, .0001));
      if (i === 0 || i === 3) { s.rotation.y = Math.sin(t * .5) * .5 - .25 + (1 - e) * 1.6; s.rotation.x = Math.sin(t * .35) * .1; }
      else { s.rotation.y = (i === 1 ? .5 : 0) + t * .28 + cur.spin * Math.PI * 2 + (1 - e) * 1.6; if (i !== 1) s.rotation.x = Math.sin(t * .35) * .14; }
    });

    // per-shape life
    if (vis[0] > .01) shapes[0].userData.floats.forEach(m => { m.position.z = m.userData.z0 + Math.sin(t * 1.3 + m.userData.ph) * .07; });
    if (vis[1] > .01) {
      const { slabs, bars } = shapes[1].userData;
      slabs.forEach(m => { m.position.y = m.userData.y0 + Math.sin(t * .9 + m.userData.ph) * .06; });
      bars.forEach(b => { const hh = .3 + (Math.sin(t * 1.4 + b.userData.ph) * .5 + .5) * 1.1; b.scale.y = hh; b.position.y = .05 + hh / 2; });
    }
    if (vis[2] > .01) { const u = shapes[2].userData; u.knot.rotation.z = t * .2; u.wire.rotation.z = -t * .2; }
    if (vis[3] > .01) {
      const u = shapes[3].userData, P = u.P;
      P[1].set(-.6 + Math.sin(t * .9) * .35, 1.5 + Math.cos(t * .7) * .35, .2);
      P[2].set(.6 + Math.cos(t * .8) * .35, -1.6 + Math.sin(t * .6) * .35, -.2);
      const curve = new THREE.CubicBezierCurve3(...P);
      u.tube.geometry.dispose(); u.tube.geometry = new THREE.TubeGeometry(curve, 100, .045, 8);
      u.a0.position.copy(P[0]); u.a3.position.copy(P[3]); u.h1.position.copy(P[1]); u.h2.position.copy(P[2]);
      u.l1.geometry.setFromPoints([P[0], P[1]]); u.l2.geometry.setFromPoints([P[3], P[2]]);
      u.dot.position.copy(curve.getPoint((Math.sin(t * .8) + 1) / 2));
      u.ring.rotation.z = t * .15;
    }

    points.rotation.y = t * .01 + vel * .0005;
    points.rotation.x = Math.sin(t * .05) * .1;
    points.position.y = lerp(points.position.y, vel * .0, .1);

    renderer.render(scene, camera);
  }

  return {
    go(o) { Object.assign(tgt, o); },
    kick(v) { vel = lerp(vel, v, .4); pulse = Math.max(pulse, Math.min(Math.abs(v) * .0006, .3)); },
    pointer(x, y) { mouse.x = x; mouse.y = y; },
    burst() { pulse = Math.max(pulse, .32); },
    setEnabled(b) { enabled = b; },
    resize, frame
  };
}
