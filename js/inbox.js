// Cuvoe: a storm of envelopes that sorts itself into three trays.
{
  const KIND = [['To-do', 34, '#ffd43a'], ['FYI', 84, '#ffffff'], ['Junk', 122, '#b9c3ff']], N = 240;
  const list = [], M = new T.Object3D(), want = new T.Object3D(), ptr = V3(0, 99, 0);
  let inst, sorted = false, since = 9;
  KIND.forEach(([, n], k) => { for (let j = 0; j < n; j++) list.push({ k, j, a: rnd(6.28), r: 1.6 + Math.sqrt(rnd(1)) * 5.6, h: rnd(.8, 9.4), sp: rnd(.35, .95), tx: rnd(6), ty: rnd(6), d: 0, p: V3(rnd(-6, 6), rnd(1, 9), rnd(-4, 4)), q: new T.Quaternion(), off: V3(), jx: rnd(-.1, .1), jz: rnd(-.08, .08), jr: rnd(-.1, .1) }); });
  list.sort(() => Math.random() - .5).forEach((e, i) => e.d = i / N * 1.3);
  const toggle = () => { sorted = !sorted; since = 0; $('#sort').textContent = sorted ? 'Mess it up again' : 'Sort the inbox'; if (sorted) for (let i = 0; i < 16; i++) setTimeout(() => tone(300 + i * 45, .08, 'triangle', .07), i * 100); else noise(.7, 1500, .25); };

  stage('cuvoe', {
    build(g) {
      const face = canvasTex(300, 200, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8b93b8'; x.lineWidth = 5; x.lineJoin = 'round'; x.strokeRect(3, 3, w - 6, h - 6); x.beginPath(); x.moveTo(4, 6); x.lineTo(w / 2, h * .6); x.lineTo(w - 4, 6); x.stroke(); });
      const pm = std(0xffffff, { roughness: .8 }), fm = std(0xffffff, { map: face, roughness: .8 });
      inst = new T.InstancedMesh(new T.BoxGeometry(1.5, 1, .045), [pm, pm, pm, pm, fm, fm], N);
      inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; g.add(inst);
      list.forEach((e, i) => inst.setColorAt(i, new T.Color(KIND[e.k][2])));
      KIND.forEach(([name, , c], k) => {
        const o = new T.Group(); o.position.set((k - 1) * 3.6, 0, 1); g.add(o);
        const m = std(0x0c1550, { roughness: .4 });
        mesh(new T.BoxGeometry(2.6, .14, 2.1), m, o, [0, .07, 0]);
        mesh(new T.BoxGeometry(.12, .8, 2.1), m, o, [-1.24, .4, 0]); mesh(new T.BoxGeometry(.12, .8, 2.1), m, o, [1.24, .4, 0]); mesh(new T.BoxGeometry(2.6, .8, .12), m, o, [0, .4, -1]);
        const tag = canvasTex(512, 160, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#0c1550'; x.font = '800 92px "Anybody","Arial Black",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, w / 2, h / 2 + 6); });
        mesh(new T.BoxGeometry(2.6, .81, .12), [m, m, m, m, new T.MeshBasicMaterial({ map: tag }), m], o, [0, .4, 1.05]);
      });
      floor(g, 0, .3, 0x000a50);
      $('#sort').onclick = toggle;
    },
    down: toggle,
    verbAt: () => sorted ? 'Mess it up' : 'Sort',
    move(ray) { const p = hitPlane(ray, this.group, V3(0, 0, 1), 0); if (p) ptr.copy(p); },
    update(dt, t) {
      since += dt; const slow = CALM ? .15 : 1;
      list.forEach((e, i) => {
        const go = since > e.d;
        if (sorted === go || (!sorted && !go && since < 9 && e.settled)) {
          const lean = Math.sin(e.k * 2 + 1) * .0009 * e.j * e.j * .12;
          M.position.set((e.k - 1) * 3.6 + e.jx + lean, .18 + e.j * .05, 1 + e.jz); M.rotation.set(-Math.PI / 2, 0, e.jr);
          e.settled = true;
        } else {
          const a = e.a + t * e.sp * slow;
          M.position.set(Math.cos(a) * e.r, e.h + Math.sin(t * .7 * slow + e.tx) * .5, Math.sin(a) * e.r * .75 - .5);
          M.rotation.set(Math.sin(t * e.sp * slow + e.tx) * .9, -a + 1.57 + Math.sin(t * .5 * slow + e.ty) * .6, Math.sin(t * e.sp * slow + e.ty) * .7);
          const dx = M.position.x - ptr.x, dy = M.position.y - ptr.y, d = Math.hypot(dx, dy);
          if (d < 2.6) { const f = (2.6 - d) * 1.1; M.position.x += dx / (d + .1) * f; M.position.y += dy / (d + .1) * f; }
          if (go) e.settled = false;
        }
        M.position.y = Math.max(M.position.y, .1);
        const k = 1 - Math.exp(-dt * (sorted ? 6.5 : 3.4));
        e.p.lerp(M.position, k); e.q.slerp(M.quaternion, k);
        want.position.copy(e.p); want.quaternion.copy(e.q); want.updateMatrix(); inst.setMatrixAt(i, want.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    },
  });
}
