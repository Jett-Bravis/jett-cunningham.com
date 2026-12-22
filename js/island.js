// B-LINK: an island of duress poles. Pressing one sends a signal to the base station.
{
  const R = 7.2, poles = [], signals = [], clouds = [];
  let isl, base, beacon, dots, vel = .12, drag = null, moved = 0;
  const hill = (x, z) => {
    const f = smooth((R - Math.hypot(x, z)) / 2.6);
    const b = 1.5 * Math.exp(-((x + 3) ** 2 + (z + 2.6) ** 2) / 4) + 2.3 * Math.exp(-((x - 2.6) ** 2 + (z + 3) ** 2) / 5) + .8 * Math.exp(-((x - 3.6) ** 2 + (z - 2.6) ** 2) / 4);
    return f * (b + .16 * Math.sin(x * 1.7 + 1) * Math.cos(z * 1.4) + .25);
  };
  const M = new T.Object3D();
  function fire(i) {
    const p = poles[i]; if (!p || p.hot > .5) return;
    p.hot = 1; p.push = 1;
    signals.push({ p, t: 0, done: false });
    $('#alarm').textContent = `Pole ${i + 1} pressed`;
    tone(880, .12, 'square', .06); setTimeout(() => tone(1180, .18, 'square', .06), 120);
  }

  stage('blink', {
    build(g) {
      isl = new T.Group(); g.add(isl);
      // land: concentric rings pushed up by hill()
      const geo = new T.CircleGeometry(R, 72).toNonIndexed(), rg = new T.RingGeometry(.01, R, 72, 26); geo.dispose();
      rg.rotateX(-Math.PI / 2);
      const P = rg.attributes.position, cols = [], c = new T.Color();
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), j = Math.hypot(x, z) < R - .3 ? .12 : 0; const nx = x + rnd(-j, j), nz = z + rnd(-j, j); P.setXYZ(i, nx, hill(nx, nz), nz); }
      const flat = rg.toNonIndexed(), Q = flat.attributes.position;
      for (let i = 0; i < Q.count; i += 3) { const y = (Q.getY(i) + Q.getY(i + 1) + Q.getY(i + 2)) / 3, r = Math.hypot(Q.getX(i), Q.getZ(i)); c.set(r > R - .5 ? 0xf2d58b : y > 1.7 ? 0x9ad06a : 0x59b456).offsetHSL(0, 0, rnd(-.018, .018)); for (let k = 0; k < 3; k++) cols.push(c.r, c.g, c.b); }
      flat.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); flat.computeVertexNormals();
      mesh(flat, std(0xffffff, { vertexColors: true, flatShading: true, roughness: .9 }), isl);
      const rock = new T.CylinderGeometry(R, 1.2, 4.6, 40, 6, true), K = rock.attributes.position;
      for (let i = 0; i < K.count; i++) { const y = K.getY(i); if (y < 2.2) { const a = Math.atan2(K.getZ(i), K.getX(i)), s = 1 + .13 * Math.sin(a * 5 + y * 2) + .08 * Math.sin(a * 11 + y * 5); K.setX(i, K.getX(i) * s); K.setZ(i, K.getZ(i) * s); } }
      mesh(rock.toNonIndexed(), std(0xb5714a, { flatShading: true, roughness: .95 }), isl, [0, -2.36, 0]).geometry.computeVertexNormals();

      // trees
      const spots = [];
      while (spots.length < 64) { const a = rnd(6.28), r = Math.sqrt(rnd(1)) * (R - .9), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z) > 1.8) spots.push([x, z, rnd(.6, 1.15)]); }
      const PO = [[-4.6, 1.6], [-3, -2.6], [-1.6, 4.6], [2.6, -3], [4.9, -.4], [3.6, 2.6], [.4, -5]];
      const free = spots.filter(s => PO.every(p => Math.hypot(p[0] - s[0], p[1] - s[1]) > 1));
      const trunk = new T.InstancedMesh(new T.CylinderGeometry(.05, .07, .4, 6), std(0x7b4a2d), free.length);
      const crown = new T.InstancedMesh(new T.IcosahedronGeometry(.36, 1), std(0x2c8a4a, { flatShading: true, roughness: .9 }), free.length);
      free.forEach(([x, z, s], i) => { const y = hill(x, z); M.rotation.set(0, rnd(6), 0); M.scale.setScalar(s); M.position.set(x, y + .18 * s, z); M.updateMatrix(); trunk.setMatrixAt(i, M.matrix); M.scale.set(s, s * 1.35, s); M.position.y = y + .72 * s; M.updateMatrix(); crown.setMatrixAt(i, M.matrix); });
      M.scale.setScalar(1);
      trunk.castShadow = crown.castShadow = crown.receiveShadow = true; isl.add(trunk, crown);

      // poles
      PO.forEach(([x, z], i) => {
        const o = new T.Group(); o.position.set(x, hill(x, z) - .05, z); isl.add(o);
        mesh(new T.CylinderGeometry(.09, .11, 2.1, 12), std(0xffc21a), o, [0, 1.05, 0]);
        mesh(new T.CylinderGeometry(.24, .28, .16, 16), std(0x3a3f45), o, [0, .06, 0]);
        const a = Math.atan2(x, z), head = new T.Group(); head.position.y = 1.35; head.rotation.y = a; o.add(head);
        mesh(new T.BoxGeometry(.44, .56, .24), std(0xffffff), head, [0, 0, .08]);
        const btn = mesh(new T.CylinderGeometry(.15, .15, .14, 20), std(0xe3202b, { roughness: .3 }), head, [0, 0, .24]); btn.rotation.x = Math.PI / 2;
        const lamp = mesh(new T.SphereGeometry(.17, 16, 12), new T.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x1a6bff, emissiveIntensity: .1, roughness: .2 }), o, [0, 2.22, 0]);
        const wave = mesh(new T.TorusGeometry(1, .035, 8, 48), new T.MeshBasicMaterial({ color: 0xe3202b, transparent: true, opacity: 0 }), o, [0, 2.2, 0], false, false); wave.rotation.x = Math.PI / 2;
        poles.push({ o, btn, lamp, wave, hot: 0, push: 0, i });
      });

      // base station
      base = new T.Group(); base.position.y = hill(0, 0) - .03; isl.add(base);
      mesh(new T.BoxGeometry(1.7, .95, 1.3), std(0xffffff), base, [0, .47, 0]);
      mesh(new T.BoxGeometry(1.95, .14, 1.55), std(0xe3202b), base, [0, 1.02, 0]);
      mesh(new T.BoxGeometry(.4, .62, .05), std(0x26405a), base, [.4, .31, .66], false);
      mesh(new T.BoxGeometry(.5, .32, .05), std(0x9fd4ff, { roughness: .1 }), base, [-.35, .52, .66], false);
      mesh(new T.CylinderGeometry(.035, .05, 1.7, 8), std(0x3a3f45), base, [-.5, 1.9, 0]);
      beacon = mesh(new T.SphereGeometry(.2, 20, 14), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe3202b, emissiveIntensity: 0 }), base, [-.5, 2.8, 0]);
      dots = new T.InstancedMesh(new T.SphereGeometry(.1, 10, 8), new T.MeshBasicMaterial({ color: 0xe3202b }), 96); dots.frustumCulled = false; isl.add(dots);

      const puff = new T.IcosahedronGeometry(1, 2), cm = std(0xffffff, { roughness: 1 });
      [[-6, 4.8, 1, .7], [5.8, 5.6, -2, .85], [1, 6.6, -6, .6]].forEach(([x, y, z, s]) => { const k = new T.Group(); [[0, 0, 0, 1], [1.05, -.15, .1, .75], [-1.05, -.2, 0, .7], [.4, .45, -.1, .7]].forEach(([a, b, d, e]) => mesh(puff, cm, k, [a, b, d], true, false).scale.setScalar(e)); k.position.set(x, y, z); k.scale.setScalar(s); g.add(k); clouds.push(k); });
      isl.position.y = .6;
      $('#press').onclick = () => { const cool = poles.filter(p => p.hot < .1); if (cool.length) fire(cool[Math.random() * cool.length | 0].i); };
    },
    pick(ray) {
      let best = null, bd = .62;
      const r = localRay(ray, isl);
      for (const p of poles) for (const h of [.6, 1.35, 2.1]) { const d = r.distanceToPoint(V3(p.o.position.x, p.o.position.y + h, p.o.position.z)); if (d < bd) { bd = d; best = p; } }
      return best;
    },
    verbAt(ray) { return this.pick(ray) ? 'Press' : 'Spin'; },
    down(ray, e) { drag = e.clientX; moved = 0; },
    move(ray, e) { if (drag !== null) { const d = e.clientX - drag; drag = e.clientX; moved += Math.abs(d); isl.rotation.y += d * .008; vel = d * .3; } },
    up(ray) { if (drag !== null && moved < 6) { const p = this.pick(ray); if (p) fire(p.i); } drag = null; },
    update(dt, t) {
      if (drag === null) { vel = damp(vel, CALM ? 0 : .12, 1.5, dt); isl.rotation.y += vel * dt; }
      if (!CALM) isl.position.y = .6 + Math.sin(t * .8) * .14;
      clouds.forEach((c, i) => { c.position.x += dt * (.18 + i * .05); if (c.position.x > 11) c.position.x = -11; });
      const top = V3(-.5, base.position.y + 2.8, 0);
      let n = 0, alarm = 0;
      for (let s = signals.length - 1; s >= 0; s--) {
        const g = signals[s]; g.t += dt;
        const a = V3().copy(g.p.o.position).add(V3(0, 2.2, 0));
        for (let k = 0; k < 14 && n < 96; k++) {
          const u = g.t * 1.1 - k * .035; if (u < 0 || u > 1) continue;
          M.position.lerpVectors(a, top, u); M.position.y += Math.sin(u * Math.PI) * 2; M.scale.setScalar(1.3 - k * .07); M.rotation.set(0, 0, 0); M.updateMatrix(); dots.setMatrixAt(n++, M.matrix);
        }
        if (g.t > .9 && !g.done) { g.done = true; $('#alarm').textContent = `Alarm received from pole ${g.p.i + 1}`; tone(520, .5, 'triangle', .16, 780); }
        if (g.done) alarm = 1;
        if (g.t > 4) { signals.splice(s, 1); if (!signals.length) $('#alarm').textContent = 'All quiet'; }
      }
      M.scale.setScalar(1); dots.count = n; dots.instanceMatrix.needsUpdate = true;
      beacon.material.emissiveIntensity = alarm ? 1.6 + Math.sin(t * 14) * 1.4 : 0;
      beacon.scale.setScalar(alarm ? 1.5 + Math.sin(t * 14) * .25 : 1);
      for (const p of poles) {
        p.push = Math.max(0, p.push - dt * 3); p.hot = Math.max(0, p.hot - dt * .27);
        p.btn.position.z = .24 - p.push * .09;
        p.lamp.material.emissiveIntensity = p.hot > 0 ? 1.4 + Math.sin(t * 18) * 1.2 : .1;
        const w = (p.hot * 5) % 1; p.wave.scale.setScalar(.2 + (1 - w) * 2.2); p.wave.material.opacity = p.hot > .3 ? w : 0;
      }
    },
  });
}
