import { createStage } from './scene.js?v=8';
import { createLab } from './lab.js?v=8';
import { createCollab } from './collab.js?v=8';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad2 = n => String(n).padStart(2, '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const loaderEl = $('#loader');

/* If the animation libraries could not load (offline, blocked CDN) the page stays readable, just static. */
if (!window.gsap || !window.ScrollTrigger) {
  loaderEl.remove();
  document.documentElement.style.overflow = '';
  throw new Error('GSAP failed to load: showing the static page.');
}
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
history.scrollRestoration = 'manual';

/* ───────── smooth scroll ───────── */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new window.Lenis({ lerp: .09, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
} else {
  document.documentElement.style.overflow = 'hidden';
}
const scrollToEl = (target, opts = {}) => {
  if (lenis) lenis.scrollTo(target, { duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4), ...opts });
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
  else (typeof target === 'string' ? $(target) : target)?.scrollIntoView({ behavior: 'smooth' });
};

/* ───────── WebGL stage + lab ───────── */
const stage = createStage($('#bg'), { reduced });
if (!stage) $('#bg').remove();
const lab = createLab($('#labCanvas'), {
  fps: $('#labFps'),
  onFirstDrag: () => $('#labHint').classList.add('is-gone')
});
if (!lab) { $('#labFallback').hidden = false; $('#labCanvas').style.display = 'none'; $('#labStage .lab-hud').style.display = 'none'; $('#labHint').style.display = 'none'; }
const collab = createCollab($('#collabCanvas'), {
  onHover: name => { $('#collabHint').textContent = name || (fine ? 'Move your mouse, then click' : 'Tap the logo to spin it'); }
});
if (!collab) { $('#collabFallback').hidden = false; $('#collabCanvas').style.display = 'none'; $('.collab-stage .lab-hud').style.display = 'none'; $('#collabHint').style.display = 'none'; }

gsap.ticker.add((time, dt) => {
  stage && stage.frame(time, dt / 1000);
  lab && lab.frame();
  collab && collab.frame();
});
addEventListener('resize', () => stage && stage.resize());
/* click anywhere on the page background: the 3D core pulses */
addEventListener('pointerdown', e => { if (stage && !e.target.closest('a,button,input,textarea,label,.lab-stage,.collab-stage')) stage.burst(); });
/* soft light that follows the cursor on cards and forms */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest('.card, .fact, .form');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
}
addEventListener('pointermove', e => stage && stage.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });

/* ───────── initial hidden states (set by JS so the page still reads without it) ───────── */
gsap.set('.ln > span', { yPercent: 112 });
gsap.set('.reveal', { opacity: 0, y: 28 });

/* ───────── loader ───────── */
const loadObj = { v: 0 };
await Promise.all([
  new Promise(res => gsap.to(loadObj, {
    v: 100, duration: reduced ? .3 : 1.7, ease: 'power2.inOut', onComplete: res,
    onUpdate: () => { $('#loadNum').textContent = Math.round(loadObj.v); $('#loadBar').style.transform = `scaleX(${loadObj.v / 100})`; }
  })),
  document.fonts ? document.fonts.ready : Promise.resolve()
]);

/* ───────── stage zones (what the 3D background does in each part of the page) ───────── */
const canvasEl = $('#bg');
let canvasOp = 1;
function setCanvas(op) {
  if (!stage || op === canvasOp) return;
  canvasOp = op;
  if (op > 0) stage.setEnabled(true);
  gsap.to(canvasEl, { opacity: op, duration: .9, ease: 'power2.out', overwrite: true, onComplete: () => { if (op === 0) stage.setEnabled(false); } });
}
const ZONES = {
  home: { go: { fx: .5, fy: 0, s: .95, core: 1, shape: -1, spin: 0 }, op: 1 },
  statement: { go: { fx: .66, fy: -.55, s: .42, core: 1, shape: -1 }, op: .55 },
  work: { go: { core: 0, shape: -1 }, op: .28 },
  positiv: { go: { core: 0, shape: -1 }, op: .22 },
  lab: { go: { core: 0, shape: -1 }, op: 0 },
  services: { go: { fx: .66, fy: .05, s: .55, core: 1, shape: -1 }, op: .4 },
  about: { go: { core: 0, shape: -1 }, op: .3 },
  contact: { go: { fx: 0, fy: 0, s: 1.5, core: 1, shape: -1 }, op: .26 },
};
function applyZone(name) { const z = ZONES[name]; if (!stage || !z) return; stage.go(z.go); setCanvas(z.op); }
function zone(sel, name, start = 'top 60%', end = 'bottom 60%') {
  ScrollTrigger.create({ trigger: sel, start, end, onToggle: s => { if (s.isActive) applyZone(name); } });
}
applyZone('home');

/* ───────── helpers ───────── */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  return words.map((w, i) => {
    const s = document.createElement('span'); s.className = 'w'; s.textContent = w;
    el.append(s, i < words.length - 1 ? ' ' : '');
    return s;
  });
}


/* ───────── intro ───────── */
const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
intro
  .to(loaderEl, { yPercent: -100, duration: 1.05, ease: 'power4.inOut', onComplete: () => loaderEl.remove() })
  .from('#nav', { yPercent: -160, opacity: 0, duration: 1, ease: 'power3.out' }, '-=.45')
  .to('.hero-title .ln > span', { yPercent: 0, duration: 1.3, stagger: .13 }, '-=.75')
  .to('.hero .reveal', { opacity: 1, y: 0, duration: 1, stagger: .1, ease: 'power3.out' }, '-=.95')
  .add(() => {
    if (lenis) lenis.start(); else document.documentElement.style.overflow = '';
    ScrollTrigger.refresh();
  }, '-=.8');

/* ───────── nav ───────── */
const nav = $('#nav');
let navHidden = false, navLock = 0;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: s => {
    const y = s.scroll();
    const hide = s.direction === 1 && y > 240 && performance.now() > navLock;
    if (hide !== navHidden && !$('#mobileMenu').classList.contains('is-open')) {
      navHidden = hide;
      gsap.to(nav, { yPercent: hide ? -170 : 0, duration: .5, ease: 'power3.out', overwrite: 'auto' });
    }
  }
});
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  const target = $(id); if (!target) return;
  e.preventDefault(); closeMenu();
  navLock = performance.now() + 2200; navHidden = false; gsap.to(nav, { yPercent: 0, duration: .4, overwrite: 'auto' });
  // pinned sections move inside a pin-spacer, so jump to where their pin starts
  scrollToEl(id === '#home' ? 0 : id === '#expertise' ? pinExp.start : id === '#work' ? pinWork.start : target);
}));
const burger = $('#burger'), menu = $('#mobileMenu');
function closeMenu() {
  burger.setAttribute('aria-expanded', 'false'); menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true');
  lenis && lenis.start();
}
burger.addEventListener('click', () => {
  const open = burger.getAttribute('aria-expanded') !== 'true';
  burger.setAttribute('aria-expanded', String(open)); menu.classList.toggle('is-open', open); menu.setAttribute('aria-hidden', String(!open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (lenis) open ? lenis.stop() : lenis.start();
});
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .2 } });

/* hero parallax out */
gsap.to('.hero-grid', { yPercent: -10, opacity: .15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
zone('#home', 'home', 'top 60%', 'bottom 60%');

/* ───────── marquee (reacts to scroll speed and direction) ───────── */
const mq = gsap.to('#marqueeTrack', { xPercent: -50, repeat: -1, duration: 30, ease: 'none' });
let mqDir = 1, mqBoost = 0;
if (lenis) lenis.on('scroll', e => { mqDir = e.direction >= 0 ? 1 : -1; mqBoost = Math.min(Math.abs(e.velocity) * .35, 6); stage && stage.kick(e.velocity); });
let mqDrag = false, mqKick = 0;
gsap.ticker.add(() => { mqBoost *= .93; mqKick *= .94; mq.timeScale(mqDrag ? 0 : mqDir * (1 + mqBoost) + mqKick); });

/* the marquee can be grabbed and moved with the mouse; let go and it keeps its momentum, then drifts on */
const mqEl = $('.marquee');
if (fine) {
  mqEl.dataset.cursor = 'Drag';
  let lastX = 0, lastT = 0, vel = 0;
  const setW = () => $('.marquee-set', mqEl).offsetWidth;
  mqEl.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    mqDrag = true; lastX = e.clientX; lastT = performance.now(); vel = 0; mqKick = 0;
    mqEl.classList.add('is-drag'); mqEl.setPointerCapture(e.pointerId);
  });
  mqEl.addEventListener('pointermove', e => {
    if (!mqDrag) return;
    const now = performance.now(), dx = e.clientX - lastX, d = mq.duration();
    const dT = -dx / setW() * d;                       // dragging left moves the marquee forward in time
    let t = (mq.time() + dT) % d; if (t < 0) t += d; mq.time(t);
    vel = lerpN(vel, dT / Math.max((now - lastT) / 1000, .008), .4);
    lastX = e.clientX; lastT = now;
  });
  const drop = () => { if (!mqDrag) return; mqDrag = false; mqKick = Math.max(-14, Math.min(14, vel)) - mqDir; mqEl.classList.remove('is-drag'); };
  mqEl.addEventListener('pointerup', drop); mqEl.addEventListener('pointercancel', drop);
}
function lerpN(a, b, k) { return a + (b - a) * k; }

/* ───────── statement: words light up on scroll ───────── */
const words = splitWords($('#statementText'));
gsap.to(words, { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: '#statementText', start: 'top 82%', end: 'bottom 48%', scrub: true } });
$$('[data-count]').forEach(el => {
  const o = { v: 0 }, to = +el.dataset.count;
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } })
  });
});
zone('#statement', 'statement', 'top 65%', 'bottom 85%');

/* ───────── expertise: pinned, scroll swaps the 3D shape ───────── */
const panels = $$('.panel'), steps = $$('.exp-steps li');
let activePanel = 0;
function showPanel(i) {
  if (i === activePanel) return;
  const dir = i > activePanel ? 1 : -1, prev = panels[activePanel], next = panels[i];
  activePanel = i;
  gsap.to(prev, { opacity: 0, y: -28 * dir, duration: .35, ease: 'power2.in', overwrite: true, onComplete: () => prev.classList.remove('is-active') });
  next.classList.add('is-active');
  gsap.fromTo(next, { opacity: 0, y: 42 * dir }, { opacity: 1, y: 0, duration: .75, delay: .18, ease: 'power3.out', overwrite: true });
  steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
  $('#expNum').textContent = pad2(i + 1);
  gsap.fromTo('#expNum', { yPercent: 90 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: 'power3.out' });
  stage && stage.go({ shape: i });
}
const pinExp = ScrollTrigger.create({
  trigger: '#expertise', start: 'top top', end: '+=330%', pin: true, anticipatePin: 1,
  onUpdate: s => {
    const p = s.progress, i = Math.min(3, Math.floor(p * 4));
    showPanel(i);
    stage && stage.go({ spin: p * .5 });
  }
});
ScrollTrigger.create({
  start: () => pinExp.start - innerHeight * .35, end: () => pinExp.end + innerHeight * .15,
  onToggle: s => { if (s.isActive && stage) { stage.go({ fx: .42, fy: 0, s: 1.05, core: 0, shape: activePanel }); setCanvas(1); } }
});

/* ───────── work: pinned horizontal gallery ───────── */
const track = $('#workTrack');
const realCards = $$('.card:not(.card-end)', track);
const dist = () => Math.max(0, track.scrollWidth - innerWidth);
const workTween = gsap.to(track, { x: () => -dist(), ease: 'none' });
const pinWork = ScrollTrigger.create({
  trigger: '#work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .7, animation: workTween, invalidateOnRefresh: true, anticipatePin: 1,
  onUpdate: s => {
    $('#workBar').style.transform = `scaleX(${s.progress})`;
    const n = Math.min(realCards.length, Math.max(1, Math.round(s.progress * (realCards.length - 1)) + 1));
    const el = $('#workNum'); if (el.textContent !== pad2(n)) el.textContent = pad2(n);
  }
});
/* the gallery can also be dragged sideways with the mouse: the drag drives the page scroll that drives the gallery */
if (fine) {
  let wd = false, wx = 0, moved = 0;
  track.addEventListener('pointerdown', e => { if (e.button !== 0 || !pinWork.isActive) return; wd = true; wx = e.clientX; moved = 0; });
  addEventListener('pointermove', e => {
    if (!wd) return;
    const dx = e.clientX - wx; wx = e.clientX; moved += Math.abs(dx);
    if (moved < 6) return;
    track.classList.add('is-drag');
    if (lenis) lenis.scrollTo(lenis.scroll - dx, { immediate: true }); else scrollBy(0, -dx);
  });
  const end = () => { wd = false; track.classList.remove('is-drag'); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  track.addEventListener('click', e => { if (moved >= 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
  track.addEventListener('dragstart', e => e.preventDefault());
}
$$('.pimg', track).forEach(img => {
  gsap.fromTo(img, { xPercent: 0 }, { xPercent: -14, ease: 'none', scrollTrigger: { trigger: img.closest('.card'), containerAnimation: workTween, start: 'left right', end: 'right left', scrub: true } });
});
if (fine && !reduced) {
  $$('.card', track).forEach(card => {
    const rx = gsap.quickTo(card, 'rotationX', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(card, 'rotationY', { duration: .5, ease: 'power3' });
    gsap.set(card, { transformPerspective: 1000 });
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - .5) * 8); rx(-((e.clientY - r.top) / r.height - .5) * 8);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}
ScrollTrigger.create({
  start: () => pinWork.start - innerHeight * .4, end: () => pinWork.end,
  onToggle: s => { if (s.isActive) applyZone('work'); }
});

/* ───────── collab: scroll assembles the logo ───────── */
if (collab) {
  ScrollTrigger.create({ trigger: '.collab-stage', start: 'top 100%', end: 'center 78%', scrub: .3, onUpdate: s => collab.setProgress(s.progress) });
}
zone('#positiv', 'positiv', 'top 60%', 'bottom 50%');
$$('.fact').forEach((el, i) => gsap.from(el, { opacity: 0, x: -34, duration: .9, delay: i * .05, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));

/* ───────── lab ───────── */
if (lab) {
  const group = (sel, attr, fn) => $$(sel).forEach(b => b.addEventListener('click', () => {
    $$(sel).forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    fn(b.dataset[attr]);
  }));
  group('[data-mat]', 'mat', v => lab.setMaterial(v));
  group('[data-light]', 'light', v => lab.setLight(v));
  const toggle = (id, fn) => { const b = $(id); b.addEventListener('click', () => { const on = !b.classList.contains('is-on'); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); fn(on); }); };
  toggle('#btnSpin', on => lab.setSpin(on));
  toggle('#btnWire', on => lab.setWire(on));
  toggle('#btnExplode', on => lab.setExplode(on));
  /* bring your own model (.glb), by the drop zone, or by dropping it on the viewer */
  const note = $('#labNote'), noteDefault = note.innerHTML, stage3 = $('#labStage'), fileIn = $('#glbFile'), dz = $('#dropzone'), info = $('#labInfo');
  const gyroOnly = $$('[data-gyro]'), customOnly = $$('[data-custom]');
  const say = (msg, err) => { note.textContent = msg; note.classList.toggle('is-err', !!err); };
  const modelBtns = on => {
    $('#btnGyro').classList.toggle('is-on', !on); $('#btnGyro').setAttribute('aria-pressed', String(!on));
    gyroOnly.forEach(el => el.classList.toggle('is-off', on)); customOnly.forEach(el => { el.hidden = !on; });
  };
  const pick = sel => { const b = $(sel); if (b && !b.classList.contains('is-on')) b.click(); };
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n);
  async function useFile(file) {
    if (!file) return;
    dz.classList.add('is-busy'); say('Reading ' + file.name + '…');
    try {
      const r = await lab.loadModel(file);
      modelBtns(true); $('#labName').textContent = r.name.toUpperCase() + ' · YOUR MODEL'; $('#labHint').classList.add('is-gone');
      info.hidden = false; info.innerHTML = '<span>' + fmt(r.tris) + ' triangles</span><span>' + r.meshes + ' meshes</span><span>' + r.textures + ' textures</span>';
      pick('[data-look="original"]'); pick('[data-light="#f2f2ed"]');       // neutral light so the model keeps its own colours
      say('Showing ' + r.name + ' with its own colours and textures. Drag to orbit; use + / − to zoom, or open full screen.');
      if ($('#btnExplode').classList.contains('is-on')) $('#btnExplode').click();
    } catch (e) { say(e.message, true); }
    dz.classList.remove('is-busy');
  }
  dz.addEventListener('click', () => fileIn.click());
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } });
  fileIn.addEventListener('click', e => e.stopPropagation());
  fileIn.addEventListener('change', () => { useFile(fileIn.files[0]); fileIn.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, () => dz.classList.remove('is-over')));
  $('#btnGyro').addEventListener('click', () => {
    lab.showGyro(); modelBtns(false); info.hidden = true; $('#labName').textContent = 'GYRO CORE · LIVE WEBGL'; note.innerHTML = noteDefault; note.classList.remove('is-err'); pick('[data-light="#6a3bff"]');
  });
  group('[data-look]', 'look', v => lab.setLook(v));
  ['dragenter', 'dragover'].forEach(ev => stage3.addEventListener(ev, e => { e.preventDefault(); stage3.classList.add('is-drop'); }));
  ['dragleave', 'drop'].forEach(ev => stage3.addEventListener(ev, e => { e.preventDefault(); stage3.classList.remove('is-drop'); }));
  stage3.addEventListener('drop', e => useFile(e.dataTransfer.files[0]));

  /* view tools: zoom, reset, snapshot, full screen */
  const ctrl = $('.lab-ctrl'), fsBtn = $('[data-tool="fs"]');
  let fsOn = false;
  function setFs(on) {
    fsOn = on; stage3.classList.toggle('is-fs', on);
    if (on) stage3.appendChild(ctrl); else $('.lab-copy').insertBefore(ctrl, note);
    stage3.toggleAttribute('data-lenis-prevent', on);
    fsBtn.classList.toggle('is-on', on); fsBtn.setAttribute('aria-pressed', String(on));
    fsBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen'); fsBtn.title = on ? 'Exit full screen (Esc)' : 'Full screen';
    $('#labHint').textContent = on ? 'Scroll to zoom · right-drag to move · Esc to exit' : 'Drag to rotate · drop a .glb';
    lab.setFullscreenMode(on); if (lenis) { on ? lenis.stop() : lenis.start(); }
    if (!on) stage3.scrollIntoView({ block: 'center' });
  }
  async function toggleFs() {
    if (!fsOn) { try { if (stage3.requestFullscreen) await stage3.requestFullscreen(); } catch (e) { /* falls back to the in-page full view */ } setFs(true); }
    else { if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) { /* ignore */ } } setFs(false); }
  }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && fsOn) setFs(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && fsOn && !document.fullscreenElement) setFs(false); });
  $$('.lab-tools button').forEach(b => b.addEventListener('click', async () => {
    const t = b.dataset.tool;
    if (t === 'in') lab.zoom(.78); else if (t === 'out') lab.zoom(1.28); else if (t === 'reset') lab.resetView();
    else if (t === 'fs') toggleFs();
    else if (t === 'snap') { const ok = await lab.snapshot(); say(ok ? 'Saved billel-3d-lab.png to your downloads.' : 'Could not save the image.', !ok); }
  }));
  ScrollTrigger.create({
    trigger: '#labStage', start: 'top 96%', end: 'center 52%', scrub: true,
    onUpdate: s => lab.setScrollExplode(1 - s.progress)
  });
}
zone('#lab', 'lab', 'top 55%', 'bottom 45%');

/* ───────── services ───────── */
$$('.svc').forEach((li, i) => {
  const btn = $('.svc-row', li);
  if (i === 0) { li.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
  btn.addEventListener('click', () => {
    const open = !li.classList.contains('is-open');
    li.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open));
  });
});
gsap.from('.svc', { opacity: 0, y: 46, stagger: .09, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.svc-list', start: 'top 82%' } });
zone('#services', 'services', 'top 60%', 'bottom 60%');

/* ───────── about ───────── */
gsap.fromTo('.photo-frame img', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.photo-frame', start: 'top bottom', end: 'bottom top', scrub: true } });
gsap.from('.photo-frame', { clipPath: 'inset(0 0 100% 0)', duration: 1.3, ease: 'power4.out', scrollTrigger: { trigger: '.photo-frame', start: 'top 85%' } });
if (fine && !reduced) {
  const pf = $('.photo-frame'), px = gsap.quickTo(pf, 'rotationY', { duration: .6, ease: 'power3' }), py = gsap.quickTo(pf, 'rotationX', { duration: .6, ease: 'power3' });
  const fig = $('.about-photo');
  fig.addEventListener('pointermove', e => { const r = fig.getBoundingClientRect(); px(((e.clientX - r.left) / r.width - .5) * 14); py(-((e.clientY - r.top) / r.height - .5) * 14); });
  fig.addEventListener('pointerleave', () => { px(0); py(0); });
}
const tl = $('.timeline'), fill = document.createElement('span'); fill.className = 'tl-fill'; tl.prepend(fill);
gsap.to(fill, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 60%', scrub: true } });
$$('li', tl).forEach(li => gsap.from(li, { opacity: 0, x: 26, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 85%' } }));
zone('#about', 'about', 'top 60%', 'bottom 60%');

/* ───────── contact ───────── */
zone('#contact', 'contact', 'top 70%', 'bottom bottom');
$('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (!f.checkValidity()) { f.reportValidity(); return; }
  const d = Object.fromEntries(new FormData(f));
  const body = `${d.msg}\n\n— ${d.name} (${d.email})`;
  location.href = `mailto:billelbouras31@gmail.com?subject=${encodeURIComponent('Project inquiry from ' + d.name)}&body=${encodeURIComponent(body)}`;
  $('#formNote').textContent = 'Opening your email app… if nothing happens, write to billelbouras31@gmail.com directly.';
});
$('[data-top]').addEventListener('click', e => { e.preventDefault(); scrollToEl(0); });
gsap.from('.foot-mega', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

/* ───────── generic reveals (created last so they measure after the pins) ───────── */
$$('.h2, .mega').forEach(h => {
  gsap.to($$('.ln > span', h), { yPercent: 0, duration: 1.15, stagger: .11, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
});
$$('.reveal').filter(el => !el.closest('.hero')).forEach(el => {
  gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
});
$$('.label').forEach(el => gsap.from(el, { opacity: 0, x: -20, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
$$('.contact-links > *, .form').forEach((el, i) => gsap.from(el, { opacity: 0, y: 40, duration: .9, delay: i * .05, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

/* ───────── active nav link ───────── */
const links = $$('[data-link]');
const sections = () => links.map(a => {
  const id = a.getAttribute('href');
  let start;
  if (id === '#expertise') start = pinExp.start; else if (id === '#work') start = pinWork.start;
  else start = $(id).getBoundingClientRect().top + scrollY;
  return { a, start };
});
let secCache = null;
ScrollTrigger.addEventListener('refresh', () => { secCache = null; });
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: s => {
    secCache = secCache || sections();
    const y = s.scroll() + innerHeight * .4;
    let cur = null; secCache.forEach(x => { if (x.start <= y) cur = x.a; });
    links.forEach(a => a.classList.toggle('is-active', a === cur));
  }
});

/* ───────── cursor + magnetic buttons ───────── */
if (fine && !reduced) {
  document.documentElement.classList.add('has-cursor');
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring'), label = $('.c-ring span');
  const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
  const rx = gsap.quickTo(ring, 'x', { duration: .55, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .55, ease: 'power3' });
  addEventListener('pointermove', e => { cur.classList.add('is-on'); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', e => {
    const c = e.target.closest('.lab-tools,.lab-ctrl,.dropzone') ? null : e.target.closest('[data-cursor]');
    if (c) { label.textContent = c.dataset.cursor; cur.classList.add('is-view'); gsap.to(ring, { scale: 1.9, duration: .4, ease: 'power3.out' }); }
    else if (e.target.closest('a,button,input,textarea')) { cur.classList.add('is-link'); gsap.to(ring, { scale: 1.35, duration: .3 }); }
  });
  document.addEventListener('pointerout', e => {
    const c = e.target.closest('[data-cursor]'), l = e.target.closest('a,button,input,textarea');
    if (c || l) { cur.classList.remove('is-view', 'is-link'); gsap.to(ring, { scale: 1, duration: .3 }); }
  });
  $$('[data-magnetic]').forEach(el => {
    const mx = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - (r.left + r.width / 2)) * .3); my((e.clientY - (r.top + r.height / 2)) * .4); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

addEventListener('load', () => ScrollTrigger.refresh());
