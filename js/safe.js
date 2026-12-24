// B-KEY: a key safe with a touchscreen. You're sent your own PIN, it takes a photo, and every key is logged.
{
  const COLS = 5, ROWS = 4, W = 6, H = 6, D = 2.3, KX = -W / 2 - 1.17, KY = 3.1, KZ = D / 2 + .12, SW = 1.74, SH = 3.06;
  const keys = [], TAG = ['#ff5b22', '#ffc928', '#19c3ff', '#ff5fa8', '#ffffff'];
  let state = 'home', pin = '', typed = '', note = '', log = [], ui = [], cx, tex, kiosk, door, dial, lens, leds = [];
  let open = 0, zoom = 0, flash = 0, rattle = 0, dialTurn = 0, auto = 0;
  const say = t => { $('#keys').textContent = t; };
  const outs = () => keys.filter(k => k.out);
  const stamp = t => { log.unshift([new Date().toTimeString().slice(0, 5), t]); log.length = Math.min(log.length, 5); };

  // ---- the touchscreen
  function box(x, y, w, h, fill, text, act, size = 38) {
    cx.fillStyle = fill; cx.beginPath(); cx.roundRect(x, y, w, h, 18); cx.fill();
    cx.fillStyle = fill === '#e9ecf2' ? '#1a1d26' : '#fff'; cx.font = `700 ${size}px "Instrument Sans",Arial`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, x + w / 2, y + h / 2 + 2);
    if (act) ui.push({ x, y, w, h, act });
  }
  function line(text, y, size = 30, color = '#1a1d26', weight = 600, x = 220, align = 'center') { cx.fillStyle = color; cx.font = `${weight} ${size}px "Instrument Sans",Arial`; cx.textAlign = align; cx.textBaseline = 'middle'; cx.fillText(text, x, y); }
  function draw() {
    ui = []; cx.fillStyle = '#fff'; cx.fillRect(0, 0, 440, 774);
    if (state === 'home') {
      line('Welcome', 120, 58, '#1a1d26', 700); line('Tap to start', 184, 30, '#667085', 500);
      box(28, 250, 384, 142, '#12a35b', 'Get a key', ask, 46); box(28, 410, 384, 142, '#3557d6', 'Return a key', ask, 46);
      box(28, 570, 184, 110, '#e8743b', 'Help', ask, 34); box(228, 570, 184, 110, '#5b78b8', 'Admin', ask, 34);
    } else if (state === 'pin') {
      line('Enter your PIN', 70, 44, '#1a1d26', 700); line(note || 'Sent to you, and only you', 126, 27, note ? '#d92d20' : '#667085', 600);
      for (let i = 0; i < 4; i++) { cx.beginPath(); cx.arc(124 + i * 64, 196, 17, 0, 7); cx.fillStyle = i < typed.length ? '#12a35b' : '#d5dae3'; cx.fill(); }
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].forEach((c, i) => box(28 + (i % 3) * 131, 250 + (i / 3 | 0) * 126, 122, 114, '#e9ecf2', c, () => press(c), 48));
    } else {
      cx.fillStyle = '#12a35b'; cx.fillRect(0, 0, 440, 96); line('Unlocked', 50, 44, '#fff', 700);
      cx.fillStyle = '#d9deea'; cx.beginPath(); cx.roundRect(28, 120, 130, 150, 14); cx.fill(); cx.save(); cx.clip(); cx.fillStyle = '#7d889f'; cx.beginPath(); cx.arc(93, 180, 28, 0, 7); cx.fill(); cx.beginPath(); cx.ellipse(93, 272, 56, 52, 0, 0, 7); cx.fill(); cx.restore();
      line('Photo saved', 160, 32, '#1a1d26', 700, 178, 'left'); const n = outs().length;
      line(n ? `${n} out` : 'All keys in', 214, 38, n ? '#d92d20' : '#12a35b', 700, 178, 'left');
      line('Activity', 322, 28, '#667085', 700, 28, 'left');
      log.forEach(([t, s], i) => { line(t, 376 + i * 58, 28, '#667085', 500, 28, 'left'); line(s, 376 + i * 58, 30, '#1a1d26', 600, 124, 'left'); });
      box(28, 666, 384, 84, '#1a1d26', 'Lock', lock, 36);
    }
    if (tex) tex.needsUpdate = true;
  }

  // ---- what it does
  function go(s) { state = s; $('#unlock').textContent = { home: 'Send me a PIN', pin: 'Type it for me', open: 'Lock it' }[s]; draw(); }
  function ask() {
    clearInterval(auto); pin = String(1000 + Math.random() * 9000 | 0); typed = ''; note = ''; go('pin');
    say(`Your PIN is ${pin}`); tone(880, .12, 'sine', .1); setTimeout(() => tone(1320, .2, 'sine', .1), 110);
  }
  function press(c) {
    if (state !== 'pin' || typed.length >= 4) return;
    if (c === 'C') typed = ''; else if (c === '⌫') typed = typed.slice(0, -1); else typed += c;
    note = ''; tone(900 + typed.length * 90, .07, 'square', .04); draw();
    if (typed.length === 4) setTimeout(() => {
      if (state !== 'pin' || typed.length < 4) return;
      if (typed === pin) return unlock();
      typed = ''; note = 'Wrong PIN'; rattle = 1; tone(170, .3, 'square', .06); say(`Wrong PIN. Yours is ${pin}`); draw();
    }, 260);
  }
  function unlock() {
    flash = 1; dialTurn += 5; log = []; stamp('Door opened'); go('open'); say('Unlocked. Take a key');
    noise(.07, 3200, .25); setTimeout(() => { tone(160, .5, 'triangle', .18, 420); noise(.2, 700, .2); }, 260);
  }
  function lock() {
    keys.forEach(k => k.out = false); pin = ''; dialTurn -= 5; go('home'); say('Locked. That PIN has expired'); tone(220, .5, 'triangle', .18, 90); noise(.2, 700, .2);
  }
  function autotype() { clearInterval(auto); typed = ''; draw(); auto = setInterval(() => { if (state !== 'pin' || typed.length >= 4) return clearInterval(auto); press(pin[typed.length]); }, 230); }

  stage('bkey', {
    build(g) {
      const coat = std(0x1d1e21, { roughness: .6, envMapIntensity: .6 }), face = std(0x26282c, { roughness: .72, envMapIntensity: .5 }), dark = std(0x111215, { roughness: .38, envMapIntensity: .8 });
      const s = new T.Group(); s.position.set(.75, 0, 0); s.rotation.y = .1; g.add(s); this.safe = s;
      const wall = (w, h, d, x, y, z, m = coat) => mesh(new T.BoxGeometry(w, h, d), m, s, [x, y, z]);
      wall(W, .16, D, 0, .08, 0); wall(W, .16, D, 0, H - .08, 0); wall(.16, H, D, -W / 2 + .08, H / 2, 0); wall(.16, H, D, W / 2 - .08, H / 2, 0); wall(W, H, .12, 0, H / 2, -D / 2 + .06);
      wall(W - .32, H - .32, .04, 0, H / 2, -D / 2 + .15, std(0xd6d9de, { roughness: .75 }));
      // front frame: the door sits back inside it
      const lip = roundRect(W, H, .06); lip.holes.push(roundRect(W - .56, H - .56, .04, T.Path));
      mesh(new T.ExtrudeGeometry(lip, { depth: .26, bevelEnabled: false }), coat, s, [0, H / 2, D / 2 - .2]);

      // touchscreen unit on the left
      kiosk = new T.Group(); kiosk.position.set(KX, KY, 0); s.add(kiosk);
      const body = new T.Shape([[1.15, 2.25], [-.55, 2.25], [-1.15, 1.65], [-1.15, -1.65], [-.55, -2.25], [1.15, -2.25]].map(p => new T.Vector2(...p)));
      mesh(new T.ExtrudeGeometry(body, { depth: D * .72, bevelSize: .04, bevelThickness: .05, bevelSegments: 2 }), std(0x15171c, { roughness: .5, envMapIntensity: .7 }), kiosk, [0, 0, KZ - D * .72 - .05]);
      const c = document.createElement('canvas'); c.width = 440; c.height = 774; cx = c.getContext('2d'); draw();
      tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      mesh(new T.PlaneGeometry(SW + .1, SH + .1), new T.MeshBasicMaterial({ color: 0x050608 }), kiosk, [0, .02, KZ + .006], false, false);
      mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), kiosk, [0, .02, KZ + .012], false, false);
      let lx; const word = () => { lx.clearRect(0, 0, 512, 128); lx.fillStyle = '#fff'; lx.fontStretch = 'extra-expanded'; lx.font = '900 92px Anybody,"Instrument Sans",Arial'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText('B-KEY', 256, 68, 500); };
      const logo = canvasTex(512, 128, x => { lx = x; word(); });
      mesh(new T.PlaneGeometry(.92, .23), new T.MeshBasicMaterial({ map: logo, transparent: true }), kiosk, [0, 1.74, KZ + .012], false, false);
      const ring = mesh(new T.CylinderGeometry(.13, .13, .06, 28), dark, kiosk, [0, 2.03, KZ + .02], false); ring.rotation.x = Math.PI / 2;
      lens = mesh(new T.SphereGeometry(.075, 18, 12), new T.MeshStandardMaterial({ color: 0x2b3a55, emissive: 0xffffff, emissiveIntensity: 0, roughness: .05, metalness: .5 }), kiosk, [0, 2.03, KZ + .04], false);
      const knob = mesh(new T.CylinderGeometry(.19, .19, .06, 32), std(0xc9ccd2, { metalness: .9, roughness: .25, envMapIntensity: 1.2 }), kiosk, [0, -1.86, KZ + .02], false); knob.rotation.x = Math.PI / 2;

      // keys on numbered hooks, each with its own wireless tag
      const bow = new T.Shape(); bow.absarc(0, 0, .19, 0, Math.PI * 2); const eye = new T.Path(); eye.absarc(0, .06, .07, 0, Math.PI * 2); bow.holes.push(eye);
      const ex = { depth: .05, bevelEnabled: false }, bowG = new T.ExtrudeGeometry(bow, ex);
      const bladeG = new T.ExtrudeGeometry(new T.Shape([[-.06, -.15], [.06, -.15], [.06, -.64], [0, -.72], [-.06, -.66], [-.06, -.58], [-.11, -.54], [-.06, -.5], [-.06, -.42], [-.11, -.38], [-.06, -.34]].map(p => new T.Vector2(...p))), ex);
      const fobG = new T.ExtrudeGeometry(roundRect(.3, .4, .1), { depth: .07, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 });
      const brass = std(0xd9ae55, { metalness: .7, roughness: .5, envMapIntensity: 1.3 }), nickel = std(0xb9bec8, { metalness: .7, roughness: .5, envMapIntensity: 1.3 });
      const hook = new T.CylinderGeometry(.03, .03, .34, 8); hook.rotateX(Math.PI / 2);
      for (let i = 0; i < COLS * ROWS; i++) {
        const k = new T.Group(), home = V3((i % COLS - 2) * 1.02, H - 1.06 - (i / COLS | 0) * 1.28, -.66), m = i % 3 ? nickel : brass;
        mesh(bowG, m, k, [0, 0, 0], false); mesh(bladeG, m, k, [0, 0, 0], false);
        const fob = mesh(fobG, std(TAG[i % 5], { roughness: .4 }), k, [.24, -.36, .06], false); fob.rotation.z = .28;
        s.add(k); mesh(hook, dark, s, [home.x, home.y + .1, home.z - .1], false);
        const num = canvasTex(64, 40, x => { x.fillStyle = '#1d1e21'; x.beginPath(); x.roundRect(0, 0, 64, 40, 8); x.fill(); x.fillStyle = '#fff'; x.font = '700 28px "Instrument Sans",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 32, 22); });
        mesh(new T.PlaneGeometry(.3, .19), new T.MeshBasicMaterial({ map: num, transparent: true }), s, [home.x, home.y + .38, -D / 2 + .19], false, false);
        k.position.copy(home); keys.push({ k, home, out: false, i, f: 0 });
      }

      // door, hinged on the right; dial and keypad share one bar
      const hx = W / 2 - .3, by = H / 2 + .35, dx = -1.5; door = new T.Group(); door.position.set(hx, 0, D / 2 - .16); s.add(door);
      const on = (geo, m, x, y, z, cast = false) => mesh(geo, m, door, [x - hx, y, z], cast);
      on(new T.BoxGeometry(W - .6, H - .6, .14), face, 0, H / 2, 0, true);
      const bar = new T.Shape(); bar.moveTo(2.2, -.62); bar.lineTo(2.2, .62); bar.lineTo(dx + .55, .62); bar.absarc(dx, 0, .83, .84, Math.PI * 2 - .84, false); bar.closePath();
      on(new T.ExtrudeGeometry(bar, { depth: .16, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }), dark, 0, by, .08);
      dial = new T.Group(); dial.position.set(dx - hx, by, .5); door.add(dial);
      const rim = mesh(new T.CylinderGeometry(.64, .7, .42, 64), std(0x0e0f11, { roughness: .45, flatShading: true, envMapIntensity: 1 }), dial); rim.rotation.x = Math.PI / 2;
      const cap = mesh(new T.CylinderGeometry(.53, .53, .05, 48), std(0x222428, { roughness: .35 }), dial, [0, 0, .22], false); cap.rotation.x = Math.PI / 2;
      mesh(new T.BoxGeometry(.05, .16, .03), new T.MeshBasicMaterial({ color: 0x8a909c }), dial, [0, .38, .25], false, false);
      on(new T.PlaneGeometry(1.56, 1.14), std(0x08090a, { roughness: .3 }), 1.36, by, .295);
      const side = std(0x24262b);
      '123*4560789#'.split('').forEach((ch, i) => {
        const tx = canvasTex(96, 96, x => { x.fillStyle = '#24262b'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#fff'; x.font = '700 58px "Instrument Sans",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 48, ch === '*' ? 62 : 51); });
        on(new T.BoxGeometry(.29, .24, .08), [side, side, side, side, new T.MeshBasicMaterial({ map: tx }), side], .82 + (i % 4) * .36, by + .2 - (i / 4 | 0) * .3, .33);
      });
      for (const x of [1.0, 1.7]) leds.push(on(new T.PlaneGeometry(.2, .055), new T.MeshBasicMaterial({ color: 0x3a3d45 }), x, by + .46, .3));
      const warn = canvasTex(512, 112, x => { x.fillStyle = '#ffd400'; x.fillRect(0, 0, 512, 112); x.fillStyle = '#111'; x.font = '700 35px "Instrument Sans",Arial'; x.textAlign = 'center'; x.fillText('Do not keep emergency', 296, 48); x.fillText('keys in your safe!', 296, 92); x.beginPath(); x.arc(52, 56, 26, 0, 7); x.fill(); x.fillStyle = '#ffd400'; x.fillText('!', 52, 70); });
      mesh(new T.PlaneGeometry(1.3, .285), new T.MeshBasicMaterial({ map: warn }), s, [-W / 2 + .72, H - .15, D / 2 + .066], false, false);
      floor(g, 0, .26, 0x003a28);

      s.updateMatrix(); this.at = V3(KX, KY, KZ).applyMatrix4(s.matrix); this.dir = V3(0, 0, 1).applyEuler(s.rotation);
      document.fonts && document.fonts.ready.then(() => { draw(); word(); logo.needsUpdate = true; });
      $('#unlock').onclick = () => state === 'home' ? ask() : state === 'pin' ? autotype() : lock();
    },
    // the camera leans in to the touchscreen while there's a PIN to type
    focus() { return { k: smooth(zoom), at: this.at, dir: this.dir, w: 3, h: 4.7 }; },
    hit(ray) {
      const p = hitPlane(ray, kiosk, V3(0, 0, 1), -KZ);
      if (p && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 2.3) {
        const x = (p.x / SW + .5) * 440, y = (.5 - (p.y - .02) / SH) * 774;
        return { ui: ui.find(b => x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 5 && y < b.y + b.h + 5) || (state === 'home' ? { act: ask } : null), kiosk: true };
      }
      if (state !== 'open') { const q = hitPlane(ray, this.safe, V3(0, 0, 1), -D / 2); return q && Math.abs(q.x) < W / 2 && q.y > 0 && q.y < H ? { door: true } : null; }
      const r = localRay(ray, this.safe); let b = null, bd = .55;
      keys.forEach(k => { const d = r.distanceToPoint(V3(k.k.position.x + .05, k.k.position.y - .28 * k.k.scale.x, k.k.position.z)) / (k.out ? 1.5 : 1); if (d < bd) { bd = d; b = k; } });
      return b ? { key: b } : null;
    },
    verbAt(ray) { const h = this.hit(ray); return h && h.key ? (h.key.out ? 'Put it back' : 'Take it') : state === 'open' ? (h && h.ui ? 'Lock' : 'Take a key') : h && h.door ? 'Locked' : 'Tap'; },
    down(ray) {
      const h = this.hit(ray); if (!h) return;
      if (h.ui) h.ui.act();
      else if (h.door) { rattle = 1; noise(.15, 500, .25); say(state === 'pin' ? `Your PIN is ${pin}` : 'Locked. You need a PIN'); }
      else if (h.key) {
        const k = h.key, o = outs(); k.out = !k.out;
        if (k.out && o.length >= 5) { o[0].out = false; stamp(`Key ${o[0].i + 1} returned`); }
        stamp(`Key ${k.i + 1} ${k.out ? 'taken' : 'returned'}`); tone(k.out ? 1300 : 900, .25, 'sine', .1, k.out ? 1900 : 600); draw();
        say(`Key ${k.i + 1} ${k.out ? 'taken' : 'returned'}. Logged`);
      }
    },
    key(e) {
      if (state === 'open') return false;
      if (/^[0-9]$/.test(e.key)) { if (state === 'home') ask(); else press(e.key); return true; }
      if (e.key === 'Backspace' && state === 'pin') { press('⌫'); return true; }
    },
    update(dt, t) {
      open = damp(open, state === 'open' ? 1 : 0, 3, dt); zoom = damp(zoom, state === 'pin' ? 1 : 0, 3.2, dt); flash = Math.max(0, flash - dt * 2.6); rattle = Math.max(0, rattle - dt * 3);
      door.rotation.y = open * 1.5 + Math.sin(t * 60) * rattle * .01; dial.rotation.z = damp(dial.rotation.z, dialTurn, 4, dt);
      leds.forEach(l => l.material.color.set(state === 'open' ? 0x22e07a : rattle > 0 ? 0xff3b30 : 0x3a3d45));
      lens.material.emissiveIntensity = flash * 6;
      lamp(0, this.safe, 0, 4.4, 2.8, 0xfff2d8, open * 9); lamp(1, kiosk, 0, 2, KZ + 1.6, 0xffffff, flash * flash * 140);
      const o = outs();
      keys.forEach(k => {
        const n = o.indexOf(k), a = n < 0 ? 0 : (n - (o.length - 1) / 2) * 1.35; k.f = damp(k.f, k.out ? 1 : 0, 5, dt);
        const f = smooth(k.f); if (k.out) k.ax = damp(k.ax ?? a, a, 5, dt);
        k.k.position.set(mix(k.home.x, k.ax || 0, f), mix(k.home.y, 3.6 + Math.sin(t * 1.6 + k.i) * .14, f) + Math.sin(f * Math.PI) * .5, mix(k.home.z, 3.2, f));
        k.k.rotation.set(0, f * (CALM ? .3 : Math.sin(t * 1.2 + k.i) * .7), f > .01 ? 0 : Math.sin(t * 2 + k.i) * .03 * open); k.k.scale.setScalar(1 + f * .9);
      });
    },
  });
}
