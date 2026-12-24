// Shared setup: renderer, lights, helpers, sound. Every scene registers itself with stage().
const T = THREE, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COARSE = matchMedia('(pointer:coarse)').matches;
const RING = 60;                       // stations sit on a circle, so the last flight lands back at the start

// Two shared lights that scenes borrow. Keeping the count fixed avoids shader recompiles mid-flight.
const LAMPS = [0, 1].map(() => new T.PointLight(0xffffff, 0, 24, 1.7)), _lp = new T.Vector3();
function lamp(i, group, x, y, z, color, power) {
  group.updateWorldMatrix(true, false);
  LAMPS[i].position.copy(_lp.set(x, y, z).applyMatrix4(group.matrixWorld)); LAMPS[i].color.set(color); LAMPS[i].intensity = power;
}
let shake = 0;                         // scenes add to this; the camera eases it away

const STAGES = {};
function stage(id, def) {
  def.group = new T.Group();
  def.build(def.group);
  STAGES[id] = def;
}

// Soft boxes for reflections on metal, paint and crystals
function makeEnv(renderer) {
  const s = new T.Scene();
  s.background = new T.Color(0x8c8c90);
  const box = (x, y, z, w, h, d, c, k) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); s.add(m);
  };
  box(0, 9, 0, 9, .2, 5, 0xffffff, 7);
  box(-9, 3, 3, .2, 7, 3, 0xffffff, 5);
  box(9, 2, -3, .2, 5, 5, 0xffffff, 3);
  box(3, 4, 10, 2, 5, .2, 0xffffff, 6);
  box(0, -9, 0, 20, .2, 20, 0x222226, 1);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .02).texture;
  g.dispose();
  return t;
}

const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .55, envMapIntensity: .35, ...o });
function mesh(geo, mat, parent, p = [0, 0, 0], cast = true, receive = true) {
  const m = new T.Mesh(geo, mat);
  m.position.set(...p); m.castShadow = cast; m.receiveShadow = receive;
  if (parent) parent.add(m);
  return m;
}
// A floor that is invisible except where shadows fall, so the backdrop stays one flat colour
function floor(parent, y, opacity, color = 0x000000) {
  const m = mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ opacity, color }), parent, [0, y, 0], false, true);
  m.rotation.x = -Math.PI / 2;
  return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function roundRect(w, h, r, Kind = T.Shape) {
  const s = new Kind(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// Where a world ray meets a plane given in a group's own coordinates
const _inv = new T.Matrix4(), _r = new T.Ray(), _pl = new T.Plane();
function hitPlane(ray, group, normal, constant) {
  group.updateWorldMatrix(true, false);
  _r.copy(ray).applyMatrix4(_inv.copy(group.matrixWorld).invert());
  return _r.intersectPlane(_pl.set(normal, constant), V3());
}
function localRay(ray, group) {
  group.updateWorldMatrix(true, false);
  return new T.Ray().copy(ray).applyMatrix4(_inv.copy(group.matrixWorld).invert());
}
function swatches(host, cols, pick) {
  const el = $(host);
  cols.forEach(([name, c], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sw'; b.style.setProperty('--c', c);
    b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => { [...el.children].forEach(k => k.setAttribute('aria-pressed', k === b)); pick(c); tone(420 + i * 90, .12); };
    el.append(b);
  });
}

// Sound is synthesised, and off until the visitor turns it on
let AC = null, soundOn = false;
function tone(f, d = .15, type = 'sine', v = .12, to = f) {
  if (!soundOn || !AC) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
function noise(d = .3, cut = 1200, v = .2) {
  if (!soundOn || !AC) return;
  const n = AC.sampleRate * d | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = v;
  s.connect(f).connect(g).connect(AC.destination); s.start();
}
$('#sound').onclick = e => {
  soundOn = !soundOn;
  if (soundOn) { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); tone(520, .2, 'sine', .12, 780); }
  e.currentTarget.setAttribute('aria-pressed', soundOn);
  e.currentTarget.textContent = soundOn ? 'Sound on' : 'Sound off';
};
