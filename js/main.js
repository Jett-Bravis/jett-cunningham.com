// The ride: scroll position -> camera position on the ring, plus pointer routing.
{
  // p/t: camera and target in the scene's own space; w/h: size that must stay in frame
  const VIEWS = [
    { id: 'sand', bg: '#ff5b22', p: [0, 15, 13], t: [0, 0, 0], w: 19.5, h: 14, sx: 0, sy: -.15, verb: 'Push the sand', key: 2.1, hemi: 1.3 },
    { id: 'disc', bg: '#061019', p: [1, 5.4, 19], t: [0, 3.7, 0], w: 16.5, h: 10, sx: .15, sy: -.13, verb: 'Throw', key: .5, hemi: .35 },
    { id: 'blink', bg: '#a9def7', p: [0, 9.5, 18], t: [0, .9, 0], w: 16.5, h: 12, sx: .16, sy: -.14, verb: 'Spin', key: 2.5, hemi: 1.5 },
    { id: 'bkey', bg: '#0cc08c', p: [1.2, 5, 19], t: [-.3, 3.05, .4], w: 11.8, h: 8.6, sx: .16, sy: -.14, verb: 'Tap', key: 2.3, hemi: 1.5 },
    { id: 'spaceink', bg: '#ffc928', p: [-2, 5, 19], t: [-.6, 3.6, 0], w: 14.5, h: 9.5, sx: .17, sy: -.15, verb: 'Hold', key: 2.3, hemi: 1.5 },
    { id: 'cuvoe', bg: '#2338ff', p: [0, 7, 19], t: [0, 4.5, 0], w: 14.5, h: 11.5, sx: .16, sy: -.14, verb: 'Sort', key: 2.4, hemi: 1.4 },
    { id: 'crystals', bg: '#ff9ec6', p: [1.5, 5.2, 19], t: [0, 4.7, 0], w: 14, h: 11.5, sx: .16, sy: -.14, verb: 'Pull', key: 2, hemi: 1.2 },
    { id: 'sand', bg: '#ff5b22', p: [-9, 11.5, 14], t: [0, 0, 0], w: 24, h: 15, sx: 0, sy: -.13, verb: 'Push the sand', key: 2.1, hemi: 1.3 },
  ];
  const secs = [...document.querySelectorAll('main section')], links = [...document.querySelectorAll('#nav a')];
  const LAST = VIEWS.length - 1, SPACE = VIEWS.findIndex(v => v.id === 'spaceink'), light = VIEWS.flatMap((v, i) => ['disc', 'cuvoe'].includes(v.id) ? [i] : []), root = document.documentElement;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { document.body.insertAdjacentHTML('beforeend', '<p class="fallback">This browser has 3D graphics turned off, so the scenes are hidden.</p>'); throw e; }
  let dpr = Math.min(devicePixelRatio || 1, COARSE ? 1.6 : 1.8);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .5, 400);
  scene.environment = makeEnv(renderer);
  scene.fog = new T.Fog(0, 30, 70);
  const bg = new T.Color(), c2 = new T.Color(), c3 = new T.Color(); scene.background = bg;
  const hemi = new T.HemisphereLight(0xffffff, 0xd9c6c0, 1.4), key = new T.DirectionalLight(0xffffff, 2.4);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
  scene.add(hemi, key, key.target, ...LAMPS);

  const ang = i => i / LAST * Math.PI * 2;
  VIEWS.forEach((v, i) => {
    v.st = STAGES[v.id]; v.P = V3(...v.p); v.Tg = V3(...v.t);
    if (i < LAST) { v.st.group.position.set(Math.sin(ang(i)) * RING, 0, Math.cos(ang(i)) * RING); v.st.group.rotation.y = ang(i); scene.add(v.st.group); }
  });

  let vw = 1, vh = 1, wide = true, room = .6;
  function size() {
    vw = innerWidth; vh = innerHeight; wide = vw > 820;
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); camera.aspect = vw / vh;
    const tan = Math.tan(camera.fov * Math.PI / 360);
    // the gap between the text column and the section dots: squarer windows leave the scene less of it
    const left = clamp(vw * .045, 20, 72) + Math.min(400, vw * .36) + 24, right = vw - 56;
    room = Math.min(.6, (right - left) / vw);
    const mid = Math.max(.145, (left + right) / 2 / vw - .5);
    VIEWS.forEach((v, i) => {
      const free = v.sx && wide ? room : 1, tall = wide ? (v.sx ? .92 : vh < 760 ? .54 : .64) : .56, d = V3().subVectors(v.P, v.Tg);
      const need = Math.max(v.w / (2 * tan * camera.aspect * free), v.h / (2 * tan * tall));
      v.C = d.setLength(need).add(v.Tg);
      v.ox = v.sx && wide ? mid : 0; v.oy = wide ? (v.sx ? 0 : vh < 760 ? -.21 : v.sy) : -.17;
    });
  }
  addEventListener('resize', size); size();

  // 0 to LAST, holding still while a section is pinned and flying between them
  function progress() {
    const y = scrollY;
    for (let i = secs.length - 1; i >= 0; i--) if (y >= secs[i].offsetTop - 1) {
      const next = secs[i + 1]; if (!next) return i;
      const from = next.offsetTop - innerHeight;
      return i + clamp((y - from) / innerHeight);
    }
    return 0;
  }

  const ptr = new T.Vector2(0, 0), ray = new T.Raycaster(), look = new T.Vector2();
  let prog = progress(), active = -1, over = false, held = false, playing = false;
  const cast = e => { ptr.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2); ray.setFromCamera(ptr, camera); return ray.ray; };
  const onUI = e => e.target.closest && e.target.closest('a,button,input,output');
  const st = () => VIEWS[active].st, settled = () => Math.abs(prog - active) < .12;
  const verb = $('#verb');
  addEventListener('pointermove', e => {
    const r = cast(e); over = !onUI(e) && settled();
    if (over || held) { if (st().move && st().move(r, e)) mark(); }
    verb.style.opacity = over && e.pointerType === 'mouse' ? 1 : 0;
    verb.style.transform = `translate(${Math.min(e.clientX + 18, vw - 130)}px,${e.clientY + 18}px)`;
    if (over) verb.textContent = st().verbAt ? st().verbAt(r) : VIEWS[active].verb;
  });
  addEventListener('pointerdown', e => {
    if (onUI(e) || !settled() || e.button) return;
    held = true; mark(); const r = cast(e); st().down && st().down(r, e);
    if (e.pointerType === 'mouse') e.preventDefault(); document.activeElement && document.activeElement.blur();
  });
  addEventListener('pointerup', e => { if (held) { held = false; st().up && st().up(cast(e), e); } });
  addEventListener('pointercancel', () => { if (held) { held = false; st().leave && st().leave(); } });
  document.addEventListener('pointerleave', () => { verb.style.opacity = 0; });
  addEventListener('touchmove', e => { if (playing) e.preventDefault(); }, { passive: false });
  $('#play').onclick = e => {
    playing = !playing; document.body.classList.toggle('playing', playing);
    e.currentTarget.setAttribute('aria-pressed', playing); e.currentTarget.textContent = playing ? 'Back to scrolling' : 'Touch the scene';
  };
  addEventListener('keydown', e => {
    if (e.target.closest('input') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (settled() && !(e.key === ' ' && e.target.closest('button,a')) && st().key && st().key(e)) { e.preventDefault(); mark(); return; }
    const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); scrollTo({ top: secs[clamp(active + d, 0, LAST)].offsetTop, behavior: CALM ? 'auto' : 'smooth' }); }
  });
  $('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('jett@cuvoe.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Select it to copy'; } setTimeout(() => b.textContent = 'Copy address', 2000); };

  // which scenes have been played with: fills the nav dots, and there's a reward for all of them
  const played = new Set(), ALL = LAST; let party = 0;
  function mark(i = active) {
    const id = VIEWS[i].id; if (played.has(id)) return;
    played.add(id); links.forEach((a, k) => a.classList.toggle('played', played.has(VIEWS[k].id) && k < LAST)); score();
    if (active === LAST) finale();
  }
  function score() {
    const n = played.size;
    $('#played').textContent = n === ALL ? `You played with all ${ALL}. Respect.` : `You've played with ${n} of ${ALL}. ${n ? 'Play them all and see what the sand says.' : 'Go back and touch something.'}`;
  }
  function finale() {
    const all = played.size === ALL; STAGES.sand.say(all ? 'LEGEND' : 'SAY HI');
    if (all && !CALM) { party = 1; [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => tone(f, .35, 'triangle', .14), k * 110)); }
  }
  secs.forEach((s, i) => { s.addEventListener('click', e => { if (i < LAST && e.target.closest('.row button')) mark(i); }); s.addEventListener('input', () => mark(i)); });
  score();

  // confetti along the ring: real objects the camera flies past, and the reward shower at the end
  const NB = 420, bits = [], bitM = new T.Object3D(), pal = VIEWS.slice(0, LAST).map(v => v.bg === '#061019' ? '#19e3ff' : v.bg).concat('#ffffff', '#ffffff');
  const conf = new T.InstancedMesh(new T.BoxGeometry(.7, .7, .1), std(0xffffff, { roughness: .5 }), NB); conf.frustumCulled = false; scene.add(conf);
  for (let k = 0; k < NB; k++) { bits.push({ a: rnd(Math.PI * 2), r: rnd(RING + 6, RING + 46), y: rnd(-6, 30), s: rnd(.4, 1.5), x: rnd(6), w: rnd(-2, 2), fall: rnd(5, 9), px: rnd(-13, 13), pz: rnd(-9, 9), d: rnd(0, 14) }); conf.setColorAt(k, c2.set(pal[k % pal.length])); }
  function confetti(hop, dt) {
    if (party && active !== LAST) party = 0;
    if (party) party += dt;
    const show = party && party < 8; conf.visible = hop > .02 || !!show; if (!conf.visible) return;
    bits.forEach((b, k) => {
      if (show) { const y = 16 + b.d - party * b.fall; bitM.position.set(b.px + Math.sin(time * 1.5 + b.x) * .8, y, RING + b.pz); bitM.scale.setScalar(y < -4 ? .0001 : b.s * .42); }
      else { bitM.position.set(Math.sin(b.a) * b.r, b.y, Math.cos(b.a) * b.r); bitM.scale.setScalar(b.s * Math.min(1, hop * 2.2)); }
      bitM.rotation.set(time * b.w + b.x, time * b.w * .7 + b.x * 2, 0); bitM.updateMatrix(); conf.setMatrixAt(k, bitM.matrix);
    });
    conf.instanceMatrix.needsUpdate = true;
  }

  function activate(i) {
    if (active >= 0 && VIEWS[active].st.leave) VIEWS[active].st.leave();
    held = false; active = i; over = false; verb.style.opacity = 0;
    links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const l = light.includes(i);
    root.style.setProperty('--ui', l ? '#fff' : '#160b06'); root.style.setProperty('--uibg', l ? '#10141c' : '#fff');
    if (i === LAST) finale(); else if (i === 0) STAGES.sand.say(STAGES.sand.word());
    // the key light and its shadow box travel with the scene in view
    const a = ang(i), Y = V3(0, 1, 0);
    key.target.position.set(0, 2, RING).applyAxisAngle(Y, a); key.position.set(-8, 20, RING + 9).applyAxisAngle(Y, a);
  }

  const clock = new T.Clock(), cp = V3(), c4 = V3(), ct = V3(), Y = V3(0, 1, 0);
  let time = 0, slow = 0, lift = 0, wasDark = false, wasClose = false;
  function frame(_, step) {                                 // step: fixed seconds, for testing without a live display
    const raw = step || clock.getDelta(), dt = Math.min(raw, .05); time += dt;
    const goal = progress();
    prog = CALM ? Math.round(goal) : damp(prog, goal, 7, Math.min(raw, .25));
    if (Math.abs(prog - goal) < .0005) prog = goal;
    const i = clamp(Math.floor(prog), 0, LAST - 1), f = prog - i, k = smooth(f), a = VIEWS[i], b = VIEWS[i + 1], near = Math.round(prog);
    if (near !== active) activate(near);

    for (const id in STAGES) STAGES[id].group.visible = false;
    LAMPS.forEach(l => l.intensity = 0);
    const run = new Set(); if (f < .97) run.add(a.st); if (f > .03) run.add(b.st);

    look.x = damp(look.x, CALM || COARSE ? 0 : ptr.x, 3, dt); look.y = damp(look.y, CALM || COARSE ? 0 : ptr.y, 3, dt);
    const rocket = VIEWS[active].id === 'spaceink' && settled() ? STAGES.spaceink.lift() : 0; lift = damp(lift, rocket, 6, dt);
    const hop = Math.sin(k * Math.PI);
    cp.lerpVectors(a.C, b.C, k); ct.lerpVectors(a.Tg, b.Tg, k);
    // a scene can pull the camera in on a detail
    const fo = VIEWS[active].st.focus && VIEWS[active].st.focus(), fk = fo ? fo.k * (1 - Math.min(1, Math.abs(prog - active) * 4)) : 0;
    if (fk > 0) { const tn = 2 * Math.tan(camera.fov * Math.PI / 360), far = Math.max(fo.w / (tn * camera.aspect * (wide ? room : 1)), fo.h / (tn * (wide ? .92 : .56))); cp.lerp(c4.copy(fo.dir).multiplyScalar(far).add(fo.at), fk); ct.lerp(fo.at, fk); }
    cp.x += look.x * 1.6 * (1 - fk * .8); cp.y += look.y * -.9 + hop * 9 + lift; cp.z += hop * 16; ct.y += lift;
    shake = Math.max(0, shake - raw * 2.4); if (!CALM && shake) { const q = shake * shake * .35; cp.x += rnd(-q, q); cp.y += rnd(-q, q); }
    const th = mix(ang(i), ang(i + 1), k);
    const dist = cp.distanceTo(ct);
    cp.z += RING; ct.z += RING; cp.applyAxisAngle(Y, th); ct.applyAxisAngle(Y, th);
    camera.position.copy(cp); camera.lookAt(ct); camera.rotateZ(hop * -.12);
    const ox = mix(a.ox, b.ox, k), oy = mix(a.oy, b.oy, k);
    camera.setViewOffset(vw, vh, -ox * vw, -oy * vh, vw, vh); camera.updateMatrixWorld();

    bg.set(a.bg).lerp(c2.set(b.bg), k);
    // a scene can change the time of day: the island goes dark in an alarm, the rocket reaches space
    const m = VIEWS[active].st.mood && VIEWS[active].st.mood(), calm = m ? m.k * (1 - Math.min(1, Math.abs(prog - active) * 3)) : 0;
    if (calm > 0) bg.lerp(c3.set(m.color), calm);
    const dark = calm > .45, sec = secs[active];
    root.classList.toggle('close', fk > .4);
    const close = wide && fk > .5; if (close !== wasClose) { wasClose = close; const l = close || light.includes(active); root.style.setProperty('--ui', l ? '#fff' : '#160b06'); root.style.setProperty('--uibg', l ? '#10141c' : '#fff'); }
    if (dark !== wasDark) { wasDark = dark; secs.forEach(q => q.classList.remove('dusk')); sec.classList.toggle('dusk', dark); const l = dark || light.includes(active); root.style.setProperty('--ui', l ? '#fff' : '#160b06'); root.style.setProperty('--uibg', l ? '#10141c' : '#fff'); }
    secs[SPACE].classList.toggle('flying', lift > 2);
    scene.fog.color.copy(bg); scene.fog.near = dist * 1.7 - hop * 14; scene.fog.far = dist * 3.4 - hop * 24;
    const lit = 1 - (m ? m.dim : 0) * (calm ? 1 : 0);
    hemi.intensity = mix(a.hemi, b.hemi, k) * lit; key.intensity = mix(a.key, b.key, k) * lit;
    confetti(hop, dt);

    run.forEach(s => { s.group.visible = true; s.update(dt, time, camera); });
    renderer.render(scene, camera);

    // drop resolution if the machine is struggling
    slow = raw > .03 && raw < .3 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50 && dpr > .9) { dpr = Math.max(.9, dpr * .8); slow = 0; size(); }
  }
  renderer.compile(scene, camera);                         // build every shader up front so the first flight doesn't stutter
  document.fonts && document.fonts.ready.then(size);
  // the browser's own jump to #bkey etc. gets cut off while the scenes load
  const hop0 = () => { const to = secs.find(s => '#' + s.id === location.hash); if (to && scrollY < to.offsetTop / 2) { scrollTo({ top: to.offsetTop, behavior: 'instant' }); prog = progress(); } };
  document.readyState === 'complete' ? hop0() : addEventListener('load', () => setTimeout(hop0));
  renderer.setAnimationLoop(frame);
  window.advance = (n, step = 1 / 60) => { for (let i = 0; i < n; i++) frame(0, step); };
}
