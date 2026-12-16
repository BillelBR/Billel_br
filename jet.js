// Procedural Su-30 style twin-engine fighter (canards, twin fins, thrust-vectoring nozzles).
// Units are metres: about 22 m long, 14.7 m span. Nose points along +Z, up is +Y.
import * as THREE from 'three';

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- textures ---------- */
function camoTexture() {
  const S = 1024, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#8e99a4'; g.fillRect(0, 0, S, S);
  const tones = ['#7a8590', '#a7b2bc', '#66727e', '#97a3ad'];
  const blob = (cx, cy, rad, col) => {
    g.fillStyle = col; g.beginPath();
    const n = 18, k = [];
    for (let i = 0; i < n; i++) k.push(0.55 + r() * 0.75);
    for (let i = 0; i <= n; i++) {
      const a = (i % n) / n * Math.PI * 2, rr = rad * k[i % n];
      const x = cx + Math.cos(a) * rr * 1.5, y = cy + Math.sin(a) * rr * 0.8;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.fill();
  };
  for (let i = 0; i < 90; i++) {
    const cx = r() * S, cy = r() * S, rad = 26 + r() * 90, col = tones[(r() * tones.length) | 0];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) blob(cx + ox, cy + oy, rad, col);
  }
  // panel lines and rivet rows
  g.strokeStyle = 'rgba(18,26,36,0.34)'; g.lineWidth = 1.3;
  for (let i = 0; i < 170; i++) {
    const x = r() * S, y = r() * S, l = 40 + r() * 190;
    g.beginPath();
    if (r() > 0.5) { g.moveTo(x, y); g.lineTo(x + l, y); } else { g.moveTo(x, y); g.lineTo(x, y + l); }
    g.stroke();
  }
  g.fillStyle = 'rgba(18,26,36,0.28)';
  for (let i = 0; i < 700; i++) g.fillRect(r() * S, r() * S, 1.6, 1.6);
  const d = g.getImageData(0, 0, S, S), px = d.data;
  for (let i = 0; i < px.length; i += 4) { const n = (r() - 0.5) * 12; px[i] += n; px[i + 1] += n; px[i + 2] += n; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- geometry helpers ---------- */
function loft(sections, { seg = 56, K = 90 } = {}) {
  const A = new THREE.CatmullRomCurve3(sections.map(s => new THREE.Vector3(s.z, s.w, s.h)), false, 'catmullrom', 0.5);
  const B = new THREE.CatmullRomCurve3(sections.map(s => new THREE.Vector3(s.cy || 0, s.n || 2, s.cx || 0)), false, 'catmullrom', 0.5);
  const pos = [], idx = [];
  for (let i = 0; i <= K; i++) {
    const t = i / K, a = A.getPoint(t), b = B.getPoint(t);
    const z = a.x, w = Math.max(a.y, 0.0006), h = Math.max(a.z, 0.0006), cy = b.x, n = Math.max(b.y, 2), cx = b.z;
    for (let j = 0; j <= seg; j++) {
      const th = j / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      pos.push(cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w, cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * h, z);
    }
  }
  const row = seg + 1;
  for (let i = 0; i < K; i++) for (let j = 0; j < seg; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// camo projection: top/bottom surfaces use XZ, side surfaces use ZY
function camoUV(g, k = 0.1, off = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (nx > ny * 1.2) { uv[2 * i] = p.getZ(i) * k + off; uv[2 * i + 1] = p.getY(i) * k; }
    else { uv[2 * i] = p.getX(i) * k + off; uv[2 * i + 1] = p.getZ(i) * k; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// thin lifting surface from a planform given as [x, z] points; thickness tapers along x
function surface(points, thick, taper = [1, 1]) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thick, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: thick * 0.55, bevelSegments: 2, curveSegments: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  const bb = g.boundingBox, cy = (bb.max.y + bb.min.y) / 2, x0 = bb.min.x, x1 = bb.max.x;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) - x0) / Math.max(x1 - x0, 1e-3);
    p.setY(i, (p.getY(i) - cy) * (taper[0] + (taper[1] - taper[0]) * u));
  }
  g.computeVertexNormals();
  return camoUV(g, 0.1);
}

// vertical fin from a profile in (z, y); thickness runs along x
function fin(points, thick) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thick, bevelEnabled: true, bevelThickness: thick * 0.4, bevelSize: thick * 0.5, bevelSegments: 2, curveSegments: 1,
  });
  g.rotateY(-Math.PI / 2);
  g.translate(thick / 2, 0, 0);
  g.computeVertexNormals();
  return camoUV(g, 0.1, 3);
}

/* ---------- the aircraft ---------- */
export function createSu30() {
  const root = new THREE.Group();
  const camoMap = camoTexture();

  const camo = new THREE.MeshPhysicalMaterial({ map: camoMap, roughness: 0.58, metalness: 0.15, clearcoat: 0.16, clearcoatRoughness: 0.5 });
  const radomeMat = new THREE.MeshPhysicalMaterial({ color: 0x56605b, roughness: 0.5, metalness: 0.1, clearcoat: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0e1114, roughness: 0.7, metalness: 0.5, side: THREE.DoubleSide });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x57514a, roughness: 0.32, metalness: 0.95, side: THREE.DoubleSide });
  const nozzleHot = new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.5, metalness: 0.9, emissive: 0x2a0d00, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1521, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.78, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5b6670, roughness: 0.45, metalness: 0.5 });
  const missileMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.45, metalness: 0.2 });
  const missileDark = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.5, metalness: 0.4 });

  const add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const mirrored = (build) => { // builds on +X, clones to -X
    const right = new THREE.Group(); build(right, 1); root.add(right);
    const left = new THREE.Group(); build(left, -1); left.scale.x = -1; root.add(left);
  };

  /* forward fuselage and deck */
  const hull = loft([
    { z: 8.7, w: 0.84, h: 0.76, cy: 0.07, n: 2.1 },
    { z: 7.2, w: 1.05, h: 0.84, cy: 0.1, n: 2.3 },
    { z: 5.6, w: 1.42, h: 0.82, cy: 0.1, n: 2.7 },
    { z: 3.6, w: 1.95, h: 0.64, cy: 0.18, n: 3.3 },
    { z: 1.0, w: 2.45, h: 0.56, cy: 0.24, n: 4 },
    { z: -2.0, w: 2.6, h: 0.53, cy: 0.26, n: 4.5 },
    { z: -5.0, w: 2.5, h: 0.46, cy: 0.28, n: 5 },
    { z: -7.0, w: 1.95, h: 0.36, cy: 0.28, n: 5 },
    { z: -8.6, w: 1.0, h: 0.24, cy: 0.28, n: 4 },
    { z: -9.5, w: 0.5, h: 0.14, cy: 0.28, n: 3 },
  ]);
  add(camoUV(hull, 0.1), camo);

  const nose = loft([
    { z: 11.3, w: 0.002, h: 0.002, cy: 0.07, n: 2 },
    { z: 10.9, w: 0.16, h: 0.16, cy: 0.07, n: 2 },
    { z: 10.1, w: 0.4, h: 0.4, cy: 0.07, n: 2 },
    { z: 9.2, w: 0.66, h: 0.62, cy: 0.07, n: 2 },
    { z: 8.55, w: 0.86, h: 0.78, cy: 0.07, n: 2.1 },
  ], { K: 30 });
  nose.scale(1.004, 1.004, 1);
  add(nose, radomeMat);

  const spine = loft([
    { z: 4.4, w: 0.18, h: 0.06, cy: 0.9, n: 2 },
    { z: 2.4, w: 0.52, h: 0.26, cy: 0.88, n: 2.4 },
    { z: -0.5, w: 0.7, h: 0.34, cy: 0.86, n: 2.6 },
    { z: -4.0, w: 0.6, h: 0.3, cy: 0.78, n: 2.6 },
    { z: -7.0, w: 0.34, h: 0.2, cy: 0.66, n: 2.4 },
    { z: -8.4, w: 0.02, h: 0.02, cy: 0.6, n: 2 },
  ], { seg: 32, K: 50 });
  add(camoUV(spine, 0.1, 5), camo);

  /* tail sting (central boom between the nozzles) */
  const sting = loft([
    { z: -5.5, w: 0.62, h: 0.42, cy: 0.38, n: 2.4 },
    { z: -8.5, w: 0.46, h: 0.34, cy: 0.4, n: 2.2 },
    { z: -11.5, w: 0.26, h: 0.24, cy: 0.42, n: 2 },
    { z: -13.2, w: 0.2, h: 0.2, cy: 0.42, n: 2 },
    { z: -13.9, w: 0.02, h: 0.02, cy: 0.42, n: 2 },
  ], { seg: 32, K: 50 });
  add(camoUV(sting, 0.1, 2), camo);

  /* engines */
  mirrored((g, s) => {
    const X = 1.38;
    const nac = loft([
      { z: 3.9, w: 0.6, h: 0.7, cy: -0.2, cx: X, n: 4.2 },
      { z: 2.8, w: 0.7, h: 0.78, cy: -0.18, cx: X, n: 3.4 },
      { z: 0.0, w: 0.76, h: 0.8, cy: -0.14, cx: X, n: 2.8 },
      { z: -4.0, w: 0.78, h: 0.78, cy: -0.14, cx: X, n: 2.4 },
      { z: -8.0, w: 0.74, h: 0.74, cy: -0.12, cx: X, n: 2.1 },
      { z: -9.7, w: 0.66, h: 0.66, cy: -0.1, cx: X, n: 2 },
    ], { seg: 48, K: 70 });
    add(camoUV(nac, 0.1, 1), camo, g);

    // intake mouth
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), darkMat);
    mouth.position.set(X, -0.2, 3.86); mouth.rotation.y = Math.PI; g.add(mouth);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 36), frameMat);
    lip.scale.set(0.92, 1.12, 1); lip.position.set(X, -0.2, 3.9); lip.castShadow = true; g.add(lip);

    // nozzle with petals
    const noz = new THREE.Group(); noz.position.set(X, -0.1, -9.7); noz.rotation.y = s * 0.04; g.add(noz);
    const outer = add(new THREE.CylinderGeometry(0.6, 0.5, 1.5, 44, 1, true).rotateX(Math.PI / 2), nozzleMat, noz);
    outer.position.z = -0.75;
    const inner = add(new THREE.CylinderGeometry(0.54, 0.43, 1.4, 44, 1, true).rotateX(Math.PI / 2), nozzleHot, noz);
    inner.position.z = -0.78;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), nozzleMat); ring.position.z = -0.02; ring.castShadow = true; noz.add(ring);
    for (let i = 0; i < 16; i++) { // petal seams
      const a = i / 16 * Math.PI * 2;
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 1.3), darkMat);
      seam.position.set(Math.cos(a) * 0.585, Math.sin(a) * 0.585, -0.72); seam.rotation.z = a; noz.add(seam);
    }
    noz.name = 'nozzle' + (s > 0 ? 'R' : 'L');
  });

  /* wings, LERX, canards, tailplanes */
  mirrored((g) => {
    const wing = surface([[1.0, 4.4], [2.3, 3.1], [7.4, -2.5], [7.4, -4.5], [3.0, -5.9], [1.0, -5.9]], 0.3, [1.0, 0.42]);
    add(wing, camo, g).position.y = 0.02;
    const lerx = surface([[0.9, 8.0], [1.3, 6.8], [2.4, 3.2], [1.0, 3.2]], 0.16, [1, 1]);
    add(lerx, camo, g).position.y = 0.14;
    const canard = surface([[0.95, 6.5], [3.3, 4.6], [3.3, 3.9], [0.95, 5.2]], 0.1, [1, 0.5]);
    const c = add(canard, camo, g); c.position.set(0, 0.52, 0); c.rotation.z = -0.05;
    const tail = surface([[1.9, -6.5], [4.7, -9.3], [4.7, -10.6], [1.9, -10.0]], 0.14, [1, 0.55]);
    const h = add(tail, camo, g); h.position.set(0, 0.0, 0); h.rotation.z = 0.04;

    const f = add(fin([[-4.8, 0.55], [-8.3, 4.5], [-10.4, 4.5], [-10.0, 0.55]], 0.11), camo, g);
    f.position.x = 2.0; f.rotation.z = -0.07;
    const esm = add(new THREE.CylinderGeometry(0.1, 0.1, 1.3, 14).rotateX(Math.PI / 2), frameMat, g);
    esm.position.set(2.0 + 0.3, 4.5, -9.9);

    // dark leading-edge and rudder accents
    const rud = add(fin([[-9.2, 1.6], [-10.2, 4.3], [-10.42, 4.3], [-10.02, 1.6]], 0.125), radomeMat, g);
    rud.position.x = 2.0; rud.rotation.z = -0.07;

    // weapons
    const missile = (len, r, x, y, z, finSpan) => {
      const m = new THREE.Group(); m.position.set(x, y, z);
      add(new THREE.CylinderGeometry(r, r, len, 20).rotateX(Math.PI / 2), missileMat, m);
      const cone = add(new THREE.ConeGeometry(r, len * 0.16, 20).rotateX(Math.PI / 2), missileDark, m); cone.position.z = len / 2 + len * 0.08;
      for (let i = 0; i < 4; i++) {
        const fn = add(new THREE.BoxGeometry(finSpan, 0.012, len * 0.1), missileDark, m);
        fn.rotation.z = i * Math.PI / 2; fn.position.z = -len * 0.4;
        const fn2 = add(new THREE.BoxGeometry(finSpan * 0.8, 0.012, len * 0.08), missileDark, m);
        fn2.rotation.z = i * Math.PI / 2 + Math.PI / 4; fn2.position.z = len * 0.22;
      }
      g.add(m); return m;
    };
    missile(2.9, 0.085, 7.46, 0.0, -3.1, 0.5); // wingtip R-73 style
    const rail = add(new THREE.BoxGeometry(0.12, 0.1, 3.2), frameMat, g); rail.position.set(7.46, 0.1, -3.2);
    const pylon = add(new THREE.BoxGeometry(0.14, 0.34, 1.7), camo, g); pylon.position.set(4.7, -0.16, -0.8);
    missile(4.1, 0.13, 4.7, -0.52, -0.8, 0.8); // R-27 style
    missile(3.6, 0.1, 0.42, -0.5, -0.4, 0.6); // R-77 style in the tunnel
  });

  /* cockpit */
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28), glassMat);
  canopy.scale.set(0.68, 0.64, 2.45); canopy.position.set(0, 0.92, 6.0);
  canopy.castShadow = false; root.add(canopy);
  for (const z of [3.9, 5.2, 6.6, 7.7]) {
    const bar = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 32, Math.PI), frameMat);
    const k = Math.sqrt(Math.max(0, 1 - Math.pow((z - 6.0) / 2.45, 2)));
    bar.scale.set(0.68 * k + 0.001, 0.64 * k + 0.001, 1); bar.position.set(0, 0.92, z); bar.castShadow = true; root.add(bar);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 4.1), frameMat); sill.position.set(0, 0.9, 6.0); root.add(sill);
  const irst = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), glassMat); irst.position.set(0, 0.78, 8.15); irst.scale.set(1, 0.9, 1.3); root.add(irst);
  for (const z of [6.9, 5.0]) { // pilots
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: 0.5 }));
    helmet.position.set(0, 1.12, z); root.add(helmet);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0x2c3a2d, roughness: 0.8 }));
    torso.position.set(0, 0.92, z - 0.12); root.add(torso);
  }
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 1.5, 10).rotateX(Math.PI / 2), frameMat);
  pitot.position.set(0, 0.07, 11.9); pitot.castShadow = true; root.add(pitot);

  return root;
}

/* ---------- afterburner flame ---------- */
export function createFlame() {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPower: { value: 0.4 }, uCore: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uTime; uniform float uPower; uniform float uCore;
      void main(){
        float L=vUv.y;
        float edge=pow(abs(dot(normalize(vN),normalize(vV))),1.4);
        float diamonds=0.78+0.22*sin(L*34.0-uTime*38.0);
        float flick=0.86+0.14*sin(uTime*55.0+L*9.0);
        vec3 hot=mix(vec3(1.0,0.97,0.86),vec3(1.0,0.82,0.45),L);
        vec3 col=mix(hot,vec3(1.0,0.38,0.06),smoothstep(0.25,1.0,L));
        col=mix(col,vec3(0.55,0.75,1.0),uCore*(1.0-L)*0.55);
        float a=pow(1.0-L,1.35)*edge*diamonds*flick*uPower;
        gl_FragColor=vec4(col*(1.0+uCore),a);
      }`,
  });
  const make = (r, len) => {
    const g = new THREE.ConeGeometry(r, len, 36, 10, true);
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -len / 2);
    return new THREE.Mesh(g, mat);
  };
  const grp = new THREE.Group();
  const outer = make(0.5, 5.2), core = make(0.28, 3.0);
  core.material = mat.clone(); core.material.uniforms = { uTime: mat.uniforms.uTime, uPower: { value: 0.6 }, uCore: { value: 1 } };
  grp.add(outer, core);
  grp.userData = { mat, coreMat: core.material, outer, core };
  return grp;
}
