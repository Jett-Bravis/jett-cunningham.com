// Identity disc: throw it at a wall of tiles; it ricochets and comes back.
{
  const COLS = [['Cyan', '#19e3ff'], ['Orange', '#ff7a1a'], ['White', '#ffffff'], ['Magenta', '#ff2f8e'], ['Lime', '#b6ff2e']];
  const NX = 16, NY = 8, N = NX * NY, S = .94, WALL = -5;
  const home = V3(1.5, 2.2, 6), pos = home.clone(), aim = V3();
  const tiles = Array.from({ length: N }, (_, i) => {
    const h = V3((i % NX - NX / 2 + .5) * S, ((i / NX | 0) + .5) * S, WALL);
    return { h, p: h.clone(), v: V3(), q: new T.Euler(), w: V3(), up: true, lit: 0 };
  });
  let inst, disc, twin, sparks, halo, glowMats = [], ribbon, legs = null, legT = 0, back = false, trail = [], spin = 0, rebuild = 0, color = new T.Color(COLS[0][1]);
  const M = new T.Object3D(), c = new T.Color(), base = new T.Color(0x24475a);
  const SP = Array.from({ length: 90 }, () => ({ p: V3(0, -9, 0), v: V3(0, 0, 1), a: 9 })); let spI = 0;
  const count = () => { $('#tiles').textContent = `${tiles.filter(t => t.up).length} tiles standing`; };

  function smash(at, dir) {
    let n = 0;
    for (const t of tiles) {
      const d = t.p.distanceTo(at);
      if (d < 1.75) {
        t.up = false; n++;
        t.v.set((t.p.x - at.x) * 3 + dir.x * 5 + rnd(-1, 1), rnd(1, 6) + (t.p.y - at.y) * 2, -rnd(3, 9));
        if (Math.random() < .35) t.v.z *= -.7;
        t.w.set(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)); t.lit = 1;
      } else if (d < 5) t.lit = Math.max(t.lit, 1 - d / 5);
    }
    if (n) { shake = Math.min(1, shake + .3 + n * .03); for (let k = 0; k < 30; k++) { const q = SP[spI++ % SP.length]; q.p.copy(at); q.v.set(rnd(-1, 1), rnd(-.6, 1), rnd(.1, 1)).normalize().multiplyScalar(rnd(5, 17)); q.a = 0; } noise(.35, 3200, .25); tone(190, .25, 'triangle', .2, 60); }
    count();
  }
  function plan(target) {
    const stops = [pos.clone(), target.clone()];
    const left = tiles.filter(t => t.up && t.h.distanceTo(target) > 3.5);
    for (let k = 0; k < 2 && left.length; k++) stops.push(left[Math.random() * left.length | 0].h.clone());
    legs = [];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1], m = a.clone().lerp(b, .5);
      m.z += i ? 5 : 1; m.y += i ? .6 : 1.4;
      legs.push([a, m, b, i ? .42 : .38, true]);
    }
    const e = stops[stops.length - 1], m = e.clone().lerp(home, .5); m.x += rnd(-6, 6); m.y += 3;
    legs.push([e, m, home.clone(), .75, false]);
    legT = 0;
    tone(320, .5, 'sawtooth', .05, 900);
  }
  function ring(r1, r2, depth, mat, parent, z = 0, from = 0, to = Math.PI * 2) {
    const s = new T.Shape(); s.absarc(0, 0, r2, from, to, false); s.absarc(0, 0, r1, to, from, true);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 64 });
    g.translate(0, 0, -depth / 2);
    return mesh(g, mat, parent, [0, 0, z], false, false);
  }

  stage('disc', {
    build(g) {
      inst = new T.InstancedMesh(new T.BoxGeometry(S * .93, S * .93, .34), std(0xffffff, { roughness: .28, metalness: .3, envMapIntensity: .25 }), N);
      inst.frustumCulled = false;
      for (let i = 0; i < N; i++) inst.setColorAt(i, base);
      g.add(inst);

      disc = new T.Group(); g.add(disc);
      const black = std(0x11161b, { roughness: .35, metalness: .4, envMapIntensity: .8 });
      const lit = () => { const m = new T.MeshBasicMaterial({ color }); glowMats.push(m); return m; };
      ring(.9, 1.56, .24, black, disc);
      ring(1.56, 1.7, .1, lit(), disc);
      for (const z of [-.125, .125]) {
        ring(1.06, 1.125, .02, lit(), disc, z, 1.35, 1.35 + Math.PI * 2 - .3);
        const seam = std(0x05070a);
        ring(1.33, 1.337, .012, seam, disc, z, .3, 2.6); ring(1.33, 1.337, .012, seam, disc, z, 3.5, 5.8);
        for (const a of [.1, 3.3]) { const l = mesh(new T.BoxGeometry(.2, .01, .012), seam, disc, [Math.cos(a) * 1.44, Math.sin(a) * 1.44, z * 1.12], false, false); l.rotation.z = a; }
      }
      const tx = canvasTex(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,.0)'); r.addColorStop(.36, 'rgba(255,255,255,.05)'); r.addColorStop(.53, 'rgba(255,255,255,.6)'); r.addColorStop(.7, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
      halo = mesh(new T.PlaneGeometry(6.3, 6.3), new T.MeshBasicMaterial({ map: tx, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), disc, [0, 0, 0], false, false);
      

      const rg = new T.BufferGeometry(), n = 36, idx = [];
      rg.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3));
      rg.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 6), 3));
      for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      rg.setIndex(idx);
      ribbon = mesh(rg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false, fog: false }), g, [0, 0, 0], false, false);
      ribbon.frustumCulled = false;

      // dark floor that picks up the disc's light
      const fade = canvasTex(256, 256, x => { const r = x.createRadialGradient(128, 128, 30, 128, 128, 126); r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
      const f = mesh(new T.PlaneGeometry(70, 60), std(0x0b1a24, { roughness: .32, metalness: .2, envMapIntensity: 0, alphaMap: fade, transparent: true, opacity: .86, depthWrite: false }), g, [0, 0, 0], false, true);
      f.rotation.x = -Math.PI / 2;
      // reflection: the same tiles and disc again, upside down under a see-through floor
      const under = new T.Group(); under.scale.y = -1; g.add(under);
      const mir = new T.InstancedMesh(inst.geometry, inst.material, N); mir.instanceMatrix = inst.instanceMatrix; mir.instanceColor = inst.instanceColor; mir.frustumCulled = false; under.add(mir);
      twin = disc.clone(); under.add(twin);
      sparks = new T.InstancedMesh(new T.BoxGeometry(.05, .05, .34), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), SP.length); sparks.frustumCulled = false; g.add(sparks);
      swatches('#disc-cols', COLS, v => { color.set(v); glowMats.forEach(m => m.color.copy(color)); halo.material.color.copy(color); });
      $('#rebuild').onclick = () => { rebuild = 1; tone(200, .6, 'triangle', .12, 640); };
    },
    move(ray) { const p = hitPlane(ray, this.group, V3(0, 0, 1), -WALL); if (p) aim.copy(p); },
    down(ray) {
      if (legs) return;
      this.move(ray);
      const p = aim.clone(); p.x = clamp(p.x, -NX * S / 2, NX * S / 2); p.y = clamp(p.y, .5, NY * S);
      plan(p);
    },
    update(dt, t) {
      home.set(3.2 + clamp(aim.x * .1, -1, 1), 2 + clamp(aim.y * .1, 0, .8) + (CALM ? 0 : Math.sin(t * 1.4) * .15), 6);
      if (legs) {
        const [a, m, b, d, hit] = legs[0];
        legT += dt / d;
        const k = clamp(legT), u = 1 - k, end = hit ? b : home;
        const old = pos.clone();
        pos.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(m, 2 * u * k).addScaledVector(end, k * k);
        if (legT >= 1) { if (hit) smash(b, pos.clone().sub(old).normalize()); else tone(660, .15, 'sine', .12, 880); legs.shift(); legT = 0; if (!legs.length) { legs = null; if (tiles.filter(q => q.up).length < 14) rebuild = 1; } }
        spin += dt * 26;
        disc.rotation.set(damp(disc.rotation.x, -1.25, 10, dt), damp(disc.rotation.y, 0, 10, dt), spin);
      } else {
        pos.lerp(home, 1 - Math.exp(-8 * dt)); spin += dt * .5;
        disc.rotation.set(damp(disc.rotation.x, -.25 - aim.y * .02, 6, dt), damp(disc.rotation.y, -.45 + aim.x * .05, 6, dt), spin);
      }
      disc.position.copy(pos); twin.position.copy(pos); twin.rotation.copy(disc.rotation);
      lamp(0, this.group, pos.x, pos.y, pos.z, color, 95);
      SP.forEach((q, i) => { q.a += dt * 1.7; q.v.y -= 14 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .05 && q.a < 1) { q.p.y = .05; q.v.y *= -.5; } M.position.copy(q.p); M.lookAt(V3().copy(q.p).add(q.v)); M.scale.setScalar(Math.max(.0001, 1 - q.a)); M.updateMatrix(); sparks.setMatrixAt(i, M.matrix); });
      M.scale.setScalar(1); sparks.instanceMatrix.needsUpdate = true; sparks.material.color.copy(color).lerp(c.set(0xffffff), .5);
      trail.unshift(pos.clone()); trail.length = Math.min(trail.length, 36);
      const P = ribbon.geometry.attributes.position, C = ribbon.geometry.attributes.color;
      for (let i = 0; i < 36; i++) {
        const q = trail[Math.min(i, trail.length - 1)], f = (1 - i / 36) ** 2, w = 1.4 * (1 - i / 36);
        P.setXYZ(i * 2, q.x - w * .5, q.y + w * .3, q.z); P.setXYZ(i * 2 + 1, q.x + w * .5, q.y - w * .3, q.z);
        const l = legs ? f * .45 : 0;
        for (let k = 0; k < 2; k++) C.setXYZ(i * 2 + k, color.r * l, color.g * l, color.b * l);
      }
      P.needsUpdate = C.needsUpdate = true;

      if (rebuild) { rebuild = Math.max(0, rebuild - dt * .55); if (!rebuild) { tiles.forEach(q => { q.up = true; q.p.copy(q.h); q.q.set(0, 0, 0); }); count(); } }
      tiles.forEach((q, i) => {
        if (rebuild && !q.up) {
          const k = 1 - Math.exp(-dt * 7); q.p.lerp(q.h, k); q.q.x *= 1 - k; q.q.y *= 1 - k; q.q.z *= 1 - k; q.v.set(0, 0, 0);
        } else if (!q.up) {
          q.v.y -= 20 * dt; q.p.addScaledVector(q.v, dt);
          q.q.x += q.w.x * dt; q.q.y += q.w.y * dt; q.q.z += q.w.z * dt;
          if (q.p.y < .25) { q.p.y = .25; q.v.y *= -.35; q.v.x *= .7; q.v.z *= .7; q.w.multiplyScalar(.6); if (Math.abs(q.v.y) < .8) { q.v.y = 0; q.q.x = damp(q.q.x, Math.round(q.q.x / Math.PI - .5) * Math.PI + Math.PI / 2, 12, dt); q.q.y = damp(q.q.y, Math.round(q.q.y / Math.PI) * Math.PI, 12, dt); } }
        }
        q.lit = Math.max(0, q.lit - dt * 1.3);
        const near = legs || !q.up ? 0 : clamp(1 - Math.hypot(q.h.x - aim.x, q.h.y - aim.y) / 2) * .5;
        M.position.copy(q.p); M.position.z += near * 1.1; M.rotation.copy(q.q); M.updateMatrix(); inst.setMatrixAt(i, M.matrix);
        inst.setColorAt(i, c.copy(base).lerp(color, clamp(q.lit * .8 + near)));
      });
      inst.instanceMatrix.needsUpdate = inst.instanceColor.needsUpdate = true;
    },
  });
}
