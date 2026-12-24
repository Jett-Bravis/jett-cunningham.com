// SpaceInk: an e-paper screen and a rocket. Hold to fuel, release to launch, and it lands itself.
{
  const W = 250, H = 122, NP = 150;
  let rocket, flame, screenTex, ctx, inst, stars, smokeI = 0, state = 'idle', fuel = 0, T0 = 0, peak = 0, alt = 0, refresh = 0, flash = 0, lean = 0, holding = false;
  const puffs = Array.from({ length: NP }, () => ({ p: V3(0, -50, 0), v: V3(), a: 9, s: 0 })), M = new T.Object3D();
  const puff = (x, y, z, k = 1) => { const q = puffs[smokeI++ % NP], a = rnd(6.28), r = rnd(2, 5) * k; q.p.set(x + rnd(-.3, .3), y, z + rnd(-.3, .3)); q.v.set(Math.cos(a) * r, rnd(.2, 1.4), Math.sin(a) * r); q.a = 0; q.s = rnd(.5, 1.15); };

  function ink(t) {                                         // draw, then threshold to pure black and white like the real panel
    const x = ctx; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#000';
    const big = (s, y = 74, size = 50) => { x.font = `800 ${size}px "Anybody",Arial`; x.textAlign = 'center'; x.fillText(s, W / 2, y); };
    const small = (s, y) => { x.font = '600 15px "Instrument Sans",Arial'; x.textAlign = 'center'; x.fillText(s, W / 2, y); };
    if (state === 'idle') { big('READY', 66, 46); small('Hold to fuel the rocket', 92); x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H - 12); }
    else if (state === 'fuel') { small('Fuelling', 30); x.lineWidth = 3; x.strokeRect(24, 48, W - 48, 34); x.fillRect(30, 54, (W - 60) * fuel, 22); small(`${Math.round(fuel * 100)}%`, 106); }
    else { const down = state === 'down'; small(down ? 'Coming home' : 'Altitude', 30); big(`${Math.round(alt * 4.2)} km`, 80, 46); for (let i = 0; i < 26; i++) { const a = (i * 97) % W, b = (i * 53 + t * (down ? -70 : 70)) % H; x.fillRect(a, (b + H) % H, 2, 5); } }
    const d = x.getImageData(0, 0, W, H), a = d.data;
    for (let i = 0; i < a.length; i += 4) { let v = a[i] > 140 ? 1 : 0; if (flash > 0) v = 1 - v; a[i] = v ? 232 : 28; a[i + 1] = v ? 231 : 28; a[i + 2] = v ? 224 : 30; }
    x.putImageData(d, 0, 0); screenTex.needsUpdate = true;
  }
  const hold = () => { if (state === 'idle') { state = 'fuel'; fuel = 0; holding = true; flash = .12; $('#fuel').textContent = 'Let go to launch'; } };
  const release = () => {
    if (state !== 'fuel' || !holding) return; holding = false;
    fuel = Math.max(fuel, .25); peak = 12 + fuel * 46; T0 = 0; state = 'up'; flash = .12;
    $('#fuel').textContent = 'In flight'; noise(2.6, 500, .5); tone(60, 2.4, 'sawtooth', .1, 130);
  };

  stage('spaceink', {
    build(g) {
      // the device, scaled up
      const dev = new T.Group(); dev.position.set(-3.6, 3.05, -1.2); dev.rotation.y = .32; g.add(dev);
      const sh = new T.ExtrudeGeometry(roundRect(8, 4.7, .45), { depth: .55, bevelSize: .08, bevelThickness: .08, bevelSegments: 4 });
      mesh(sh, std(0xffffff, { roughness: .4 }), dev, [0, 0, -.6]);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; ctx = cv.getContext('2d', { willReadFrequently: true });
      screenTex = new T.CanvasTexture(cv); screenTex.colorSpace = T.SRGBColorSpace; screenTex.magFilter = T.NearestFilter; screenTex.minFilter = T.LinearFilter; screenTex.generateMipmaps = false;
      mesh(new T.PlaneGeometry(7.2, 7.2 * H / W), new T.MeshBasicMaterial({ map: screenTex }), dev, [0, .2, .05], false, false);
      mesh(new T.BoxGeometry(1.5, .16, .9), std(0x2d2d31), dev, [0, -2.2, -.4]);
      for (const x of [-2.7, 2.7]) { const l = mesh(new T.BoxGeometry(.35, 1.4, 1.9), std(0xffffff), dev, [x, -2.4, -.7]); l.rotation.x = .12; }

      // rocket
      rocket = new T.Group(); g.add(rocket);
      const steel = std(0xf3f5f7, { metalness: .55, roughness: .28, envMapIntensity: .9 }), dark = std(0x23252b, { roughness: .5 });
      const pts = [[0, 0], [.62, 0], [.7, .1], [.7, 3.9], [.66, 4.5], [.52, 5.1], [.3, 5.6], [.1, 5.86], [0, 5.9]].map(p => new T.Vector2(...p));
      mesh(new T.LatheGeometry(pts, 48), steel, rocket);
      const skin = mesh(new T.CylinderGeometry(.712, .712, 3.6, 40, 1, true, Math.PI * .5, Math.PI), dark, rocket, [0, 2.05, 0], false);
      skin.rotation.y = Math.PI * .5;
      const fin = new T.Shape([[0, 0], [.75, -.1], [.75, .75], [0, 1.7]].map(p => new T.Vector2(...p)));
      const fg = new T.ExtrudeGeometry(fin, { depth: .1, bevelEnabled: false }); fg.translate(.66, .1, -.05);
      const nf = new T.Shape([[0, 0], [.5, .1], [.35, .8], [0, 1.05]].map(p => new T.Vector2(...p)));
      const ng = new T.ExtrudeGeometry(nf, { depth: .08, bevelEnabled: false }); ng.translate(.62, 3.95, -.04);
      for (const r of [0, Math.PI]) { mesh(fg, dark, rocket).rotation.y = r; mesh(ng, dark, rocket).rotation.y = r; }
      const port = mesh(new T.CylinderGeometry(.24, .24, .08, 24), std(0x4bb7ff, { roughness: .1, envMapIntensity: 1 }), rocket, [0, 4.3, .66]); port.rotation.x = Math.PI / 2 - .1;
      for (let i = 0; i < 3; i++) mesh(new T.CylinderGeometry(.13, .22, .3, 16), dark, rocket, [Math.cos(i * 2.09) * .3, -.12, Math.sin(i * 2.09) * .3]);
      flame = new T.Group(); rocket.add(flame); flame.position.y = -.2;
      [[.5, 3, 0xff5a1a], [.34, 2.2, 0xff8a3a], [.17, 1.4, 0xffffff]].forEach(([r, h, c], i) => { const k = mesh(new T.ConeGeometry(r, h, 24), new T.MeshBasicMaterial({ color: c, fog: false, transparent: true, depthWrite: false }), flame, [0, -h / 2, 0], false, false); k.rotation.x = Math.PI; k.renderOrder = 5 + i; });
      flame.visible = false;

      const pad = new T.Group(); g.add(pad); this.pad = pad;
      mesh(new T.CylinderGeometry(1.9, 2.15, .5, 48), std(0x2d2d31), pad, [3.6, .25, 0]);
      const rg = mesh(new T.TorusGeometry(1.35, .07, 8, 60), std(0xffffff), pad, [3.6, .51, 0], false); rg.rotation.x = Math.PI / 2;
      inst = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), std(0xffffff, { roughness: 1 }), NP); inst.frustumCulled = false; inst.castShadow = true; g.add(inst);

      const sp = new Float32Array(700 * 3); for (let i = 0; i < 700; i++) { sp[i * 3] = rnd(-60, 60); sp[i * 3 + 1] = rnd(14, 100); sp[i * 3 + 2] = rnd(-45, -8); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
      stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: .28, transparent: true, opacity: 0, fog: false, depthWrite: false })); g.add(stars);
      floor(g, 0, .2, 0x6b4300);
      ink(0);

      const b = $('#fuel');
      b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); hold(); });
      ['pointerup', 'pointercancel'].forEach(n => b.addEventListener(n, release));
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hold(); } });
      b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });
      b.addEventListener('blur', release);
    },
    down() { hold(); }, up() { release(); }, leave() { release(); },
    verbAt: () => state === 'idle' ? 'Hold' : state === 'fuel' ? 'Let go' : 'Flying',
    lift: () => alt, space: () => clamp((alt - 8) / 24),
    mood() { return { k: this.space(), color: '#0a0620', dim: 0 }; },
    update(dt, t) {
      refresh += dt; flash -= dt;
      if (state === 'fuel') { fuel = Math.min(1, fuel + dt * .5); if (Math.random() < .5) puff(3.6, .5, 0, .45); if (Math.random() < .15) tone(90 + fuel * 220, .1, 'triangle', .06); }
      if (state === 'up') { T0 += dt; const u = clamp(T0 / (2.2 + fuel * 2)); alt = peak * (u * u * (3 - 2 * u)) * (.35 + .65 * u); if (u < .35) for (let i = 0; i < 3; i++) puff(3.6, .5, 0, 1.3); if (u >= 1) { state = 'down'; T0 = 0; flash = .12; } }
      if (state === 'down') { T0 += dt; const u = clamp(T0 / (2 + fuel * 2)); alt = peak * (1 - u) ** 2 * (1 + 0 * u); if (u > .78) for (let i = 0; i < 2; i++) puff(3.6, .5, 0, 1); if (u >= 1) { state = 'idle'; alt = 0; flash = .12; $('#fuel').textContent = 'Hold to fuel'; $('#alt').textContent = `Landed. Reached ${Math.round(peak * 4.2)} km`; noise(.5, 300, .3); } }
      if (state === 'up' || state === 'down') $('#alt').textContent = `${Math.round(alt * 4.2)} km up`;
      if (state === 'fuel') $('#alt').textContent = `${Math.round(fuel * 100)}% fuelled`;
      const jig = state === 'fuel' ? fuel * .05 : state === 'up' ? .04 : 0;
      lean = damp(lean, state === 'down' && alt > 6 ? .5 : 0, 2.5, dt);
      rocket.position.set(3.6 + rnd(-jig, jig), .78 + alt, rnd(-jig, jig)); rocket.rotation.set(0, -.5 + alt * .06, lean);
      flame.visible = state === 'up' || (state === 'down' && (T0 / (2 + fuel * 2)) > .35);
      flame.scale.set(rnd(.9, 1.1), rnd(.75, 1.15), rnd(.9, 1.1));
      puffs.forEach((q, i) => { q.a += dt; q.p.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - 1.8 * dt); const l = q.a / 2.2, s = l < 1 ? q.s * Math.sin(Math.min(1, l * 1.15 + .12) * Math.PI) * 1.1 : 0; M.position.copy(q.p); M.position.y += s * .5; M.scale.setScalar(Math.max(s, .0001)); M.updateMatrix(); inst.setMatrixAt(i, M.matrix); });
      inst.instanceMatrix.needsUpdate = true;
      stars.material.opacity = this.space();
      if (refresh > .14) { refresh = 0; ink(t); }
    },
  });
}
