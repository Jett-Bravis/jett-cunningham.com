// Crystals on fabric: a small cloth simulation with stones that flash when they face the light.
{
  const NX = 38, NY = 30, W = 10, H = 7.6, TOP = 8.9, MAX = 900;
  const COLS = [['Violet', '#5a1fb8'], ['Black', '#17141c'], ['Teal', '#0a7f86'], ['Red', '#c4122f']];
  const pos = new Float32Array(NX * NY * 3), old = new Float32Array(NX * NY * 3), pin = new Map(), links = [];
  let geo, mat, gems, flares, top = [], spots = [], grab = -1, plane = 0, ptr = V3(0, 0, 99), wind = 0, chime = 0;
  const id = (i, j) => j * NX + i;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = id(i, j) * 3; pos[k] = (i / (NX - 1) - .5) * W; pos[k + 1] = TOP - j / (NY - 1) * H; pos[k + 2] = Math.sin(i * .55) * .3;
    if (j === 0 && i % 4 === 0 || j === 0 && i === NX - 1) pin.set(id(i, j), [pos[k] * .8, TOP, Math.sin(i * .785) * .55]);
    if (i) links.push(id(i - 1, j), id(i, j), W / (NX - 1));
    if (j) links.push(id(i, j - 1), id(i, j), H / (NY - 1));
  }
  old.set(pos);
  const LAY = {
    chevron() { const o = []; for (let r = 0; r < 6; r++) for (let i = 0; i <= 44; i++) { const u = .04 + i / 44 * .92, v = .1 + r * .12 + Math.abs(u - .5) * .42 - .02; if (v < .97) o.push([u, v, r % 2 ? .75 : 1.1]); } return o; },
    wave() { const o = []; for (let r = 0; r < 7; r++) for (let i = 0; i <= 48; i++) { const u = .03 + i / 48 * .94; o.push([u, .12 + r * .12 + Math.sin(u * 11 + r * .7) * .045, .65 + .5 * Math.abs(Math.sin(i * .3))]); } return o; },
    scatter() { const o = []; for (let n = 0; n < 6000 && o.length < 520; n++) { const u = rnd(.03, .97), v = rnd() ** 1.5 * .93 + .04; if (o.every(p => Math.hypot((p[0] - u) * W, (p[1] - v) * H) > .24)) o.push([u, v, rnd(.55, 1.3)]); } return o; },
  };
  const M = new T.Matrix4(), q = new T.Quaternion(), n = V3(), p = V3(), s = V3(), Z = V3(0, 1, 0), c = new T.Color(), LD = V3(-.25, .35, .9).normalize();

  function step(dt, t) {
    const damping = .985, g = -9 * dt * dt;
    for (let v = 0; v < NX * NY; v++) {
      const k = v * 3, x = pos[k], y = pos[k + 1], z = pos[k + 2];
      const w = CALM ? 0 : (Math.sin(t * 1.3 + x * .5) + Math.sin(t * .7 + y * .6)) * 1.5 * dt * dt;
      pos[k] += (x - old[k]) * damping; pos[k + 1] += (y - old[k + 1]) * damping + g; pos[k + 2] += (z - old[k + 2]) * damping + w;
      old[k] = x; old[k + 1] = y; old[k + 2] = z;
      if (grab < 0) { const dx = pos[k] - ptr.x, dy = pos[k + 1] - ptr.y, d = dx * dx + dy * dy; if (d < 1.7) pos[k + 2] -= (1.7 - d) * .022; }
    }
    for (let it = 0; it < 7; it++) {
      for (let l = 0; l < links.length; l += 3) {
        const a = links[l] * 3, b = links[l + 1] * 3, r = links[l + 2];
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - r) / d * .5;
        pos[a] += dx * f; pos[a + 1] += dy * f; pos[a + 2] += dz * f; pos[b] -= dx * f; pos[b + 1] -= dy * f; pos[b + 2] -= dz * f;
      }
      pin.forEach((v, i) => { pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2]; });
      if (grab >= 0) { const k = grab * 3; for (let a = 0; a < 3; a++) pos[k + a] = mix(pos[k + a], ptr.getComponent(a), .6); }
    }
    for (let v = 0; v < NX * NY; v++) if (pos[v * 3 + 1] < .06) pos[v * 3 + 1] = .06;
  }

  stage('crystals', {
    build(g) {
      geo = new T.PlaneGeometry(W, H, NX - 1, NY - 1); geo.attributes.position.setUsage(T.DynamicDrawUsage);
      mat = new T.MeshPhysicalMaterial({ color: COLS[0][1], roughness: .5, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color(0xffffff), side: T.DoubleSide, envMapIntensity: .3 });
      const cl = mesh(geo, mat, g); cl.frustumCulled = false;
      gems = new T.InstancedMesh(new T.CylinderGeometry(.5, 1, .55, 8), new T.MeshStandardMaterial({ metalness: 1, roughness: .06, flatShading: true, envMapIntensity: 1.7 }), MAX);
      gems.frustumCulled = false; g.add(gems);
      for (let i = 0; i < MAX; i++) gems.setColorAt(i, c.set(0xffffff));
      const star = canvasTex(128, 128, x => { x.translate(64, 64); const r = x.createRadialGradient(0, 0, 0, 0, 0, 26); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(-64, -64, 128, 128); x.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(-3.2, 0); x.lineTo(0, -62); x.lineTo(3.2, 0); x.fill(); } });
      flares = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: star, transparent: true, depthWrite: false, fog: false }), 46); flares.frustumCulled = false; g.add(flares);
      const steel = std(0xffffff, { metalness: .8, roughness: .2, envMapIntensity: 1 });
      const rail = mesh(new T.CylinderGeometry(.1, .1, W + 1.6, 16), steel, g, [0, TOP + .28, 0]); rail.rotation.z = Math.PI / 2;
      for (const x of [-1, 1]) { mesh(new T.CylinderGeometry(.1, .1, TOP + .3, 16), steel, g, [x * (W / 2 + .7), TOP / 2 + .14, 0]); mesh(new T.CylinderGeometry(.9, .95, .14, 40), steel, g, [x * (W / 2 + .7), .07, 0]); mesh(new T.SphereGeometry(.2, 20, 14), steel, g, [x * (W / 2 + .8), TOP + .28, 0]); }
      pin.forEach(v => mesh(new T.TorusGeometry(.17, .03, 8, 20), steel, g, [v[0], TOP + .16, v[2] * .4], false, false).rotation.y = Math.PI / 2);
      floor(g, 0, .22, 0x7a003c);
      spots = LAY.chevron();
      swatches('#fab-cols', COLS, v => mat.color.set(v));
      document.querySelectorAll('[data-gems]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-gems]').forEach(k => k.setAttribute('aria-pressed', k === b)); spots = LAY[b.dataset.gems](); tone(900, .2, 'sine', .08, 1500); });
      for (let i = 0; i < 90; i++) step(1 / 60, i / 60);
    },
    down(ray) {
      const r = localRay(ray, this.group); let b = .8;
      for (let v = 0; v < NX * NY; v++) { p.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); const d = r.distanceToPoint(p); if (d < b) { b = d; grab = v; plane = p.z + 1.2; } }
      if (grab >= 0) this.move(ray);
    },
    move(ray) { const h = hitPlane(ray, this.group, V3(0, 0, 1), -(grab >= 0 ? plane : .3)); if (h) { ptr.copy(h); if (grab >= 0) { ptr.x = clamp(ptr.x, -9, 9); ptr.y = clamp(ptr.y, .2, 11); } } },
    up() { if (grab >= 0) tone(700, .4, 'sine', .07, 1400); grab = -1; },
    leave() { grab = -1; },
    update(dt, t) {
      const h = Math.min(dt, 1 / 30) / 2; step(h, t); step(h, t + h);
      const A = geo.attributes.position; A.array.set(pos); A.needsUpdate = true; geo.computeVertexNormals();
      const Nn = geo.attributes.normal.array;
      gems.count = Math.min(spots.length, MAX); top.length = 0;
      for (let g = 0; g < gems.count; g++) {
        const [u, v, sz] = spots[g], fx = u * (NX - 1), fy = v * (NY - 1), i = Math.min(NX - 2, fx | 0), j = Math.min(NY - 2, fy | 0), a = fx - i, b = fy - j;
        const k = [id(i, j) * 3, id(i + 1, j) * 3, id(i, j + 1) * 3, id(i + 1, j + 1) * 3], w = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b];
        p.set(0, 0, 0); n.set(0, 0, 0);
        for (let m = 0; m < 4; m++) { p.x += pos[k[m]] * w[m]; p.y += pos[k[m] + 1] * w[m]; p.z += pos[k[m] + 2] * w[m]; n.x += Nn[k[m]] * w[m]; n.y += Nn[k[m] + 1] * w[m]; n.z += Nn[k[m] + 2] * w[m]; }
        n.normalize(); p.addScaledVector(n, .03); q.setFromUnitVectors(Z, n); s.setScalar(sz * .08); M.compose(p, q, s); gems.setMatrixAt(g, M);
        const tw = Math.pow(Math.max(0, n.dot(LD) + Math.sin(g * 12.9 + n.x * 20) * .12), 22) * 5, hue = g * 1.7 + n.x * 9 + n.y * 6;
        c.setRGB(1.15 + .35 * Math.sin(hue) + tw, 1.15 + .35 * Math.sin(hue + 2.1) + tw, 1.3 + .3 * Math.sin(hue + 4.2) + tw); gems.setColorAt(g, c);
        const fl = Math.pow(Math.max(0, n.dot(LD) + Math.sin(g * 78.2 + n.x * 60 + n.y * 40) * .09), 40); if (fl > .75) top.push([fl, p.x, p.y, p.z + .12, g]);
      }
      top.sort((a, b) => b[0] - a[0]); flares.count = Math.min(46, top.length);
      for (let i = 0; i < flares.count; i++) { const f = top[i], z = Math.min(1.5, f[0] * .32) * (.75 + .25 * Math.sin(t * 7 + f[4])); M.compose(p.set(f[1], f[2], f[3]), q.setFromAxisAngle(n.set(0, 0, 1), f[4]), s.setScalar(z)); flares.setMatrixAt(i, M); }
      flares.instanceMatrix.needsUpdate = true;
      gems.instanceMatrix.needsUpdate = gems.instanceColor.needsUpdate = true;
    },
  });
}
