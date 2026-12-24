// Sand desk. The sand is a height map: letters become grooves, and rings spread out from their distance field.
{
  const W = 720, H = 450, SX = 16, SZ = 10, CELL = SX / W;
  const cur = new Float32Array(W * H), goal = new Float32Array(W * H), half = new Uint16Array(W * H);
  const tex = new T.DataTexture(half, W, H, T.RedFormat, T.HalfFloatType);
  tex.minFilter = tex.magFilter = T.LinearFilter;

  // Single-stroke font on a 4 x 6 grid: "xy xy|xy xy"
  const O = '10 01 05 16 36 45 41 30 10', P = '00 06 36 45 44 33 03';
  const FONT = { A: '00 26 40|12 32', B: '03 06 36 45 44 33 03 00 30 41 42 33', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '10 30|20 26|16 36', J: '16 46|36 31 20 10 01', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O, P, Q: O + '|22 40', R: P + '|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40', 0: O, 1: '15 26 20|10 30', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 42 41 30 10 01|13 33', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 10 01', 6: '45 36 16 05 01 10 30 41 42 33 13 02', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '01 10 30 41 45 36 16 05 04 13 33 44', '!': '26 22|20 20', '?': '05 16 36 45 44 23 22|20 20', '.': '20 20', '-': '13 33', "'": '26 25' };

  const soften = pts => {                                   // one round of corner cutting
    if (pts.length < 3) return pts;
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      if (i) out.push([mix(a[0], b[0], .22), mix(a[1], b[1], .22)]);
      if (i < pts.length - 2) out.push([mix(a[0], b[0], .78), mix(a[1], b[1], .78)]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  function strokes(text) {
    const chars = [...text.toUpperCase()].filter(c => c === ' ' || FONT[c]);
    const total = chars.length * 5.6 - 1.6, s = Math.min(13 / total, 5.4 / 6);
    const out = [];
    chars.forEach((c, i) => c !== ' ' && FONT[c].split('|').forEach(st => out.push(soften(
      st.split(' ').map(p => [(i * 5.6 - total / 2 + +p[0]) * s, (3 - +p[1]) * s])))));
    return { out, s };
  }

  let path = [], pathAt = 0;
  function setText(text) {
    const { out, s } = strokes(text);
    if (!out.length) return;
    const seg = [];
    out.forEach(st => { for (let i = 0; i < st.length - 1; i++) seg.push([...st[i], ...st[i + 1]]); });
    const wide = clamp(s * .62, .2, .52), gap = .37;
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const x = (i + .5) * CELL - SX / 2, z = (j + .5) * CELL - SZ / 2;
      let m = 1e9;
      for (const [ax, az, bx, bz] of seg) {
        const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
        const t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l) : 0;
        const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez;
        if (d < m) m = d;
      }
      const d = Math.sqrt(m) - wide;
      goal[k] = d < 0 ? -.19 * Math.sqrt(clamp(-d / wide * 2.2)) : -.055 * Math.cos(d / gap * Math.PI * 2 + Math.PI) - .01;
    }
    path = out.flat();
  }
  const PATTERNS = {
    ripple: (x, z) => .06 * Math.sin(Math.hypot(x + 3.4, z - .8) * 15) * .6 + .06 * Math.sin(Math.hypot(x - 3.8, z + 1) * 15) * .6,
    spiral: (x, z) => .075 * Math.sin(Math.hypot(x, z * 1.15) * 14 + Math.atan2(z, x) * 3),
    wave: (x, z) => .075 * Math.sin((z + Math.sin(x * .75) * 1.1 * Math.cos(z * .3)) * 15),
  };
  function setPattern(name) {
    const f = PATTERNS[name];
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) goal[k] = f((i + .5) * CELL - SX / 2, (j + .5) * CELL - SZ / 2);
    path = [];
    for (let a = 0; a < 60; a += .12) {
      if (name === 'spiral') { const r = 4.3 * Math.abs(1 - a / 30); path.push([Math.cos(a) * r * 1.5, Math.sin(a) * r]); }
      else if (name === 'ripple') path.push([-3.4 + Math.cos(a) * (1 + a / 25), .8 + Math.sin(a) * (1 + a / 25)]);
      else path.push([7 * Math.sin(a * .55), 4 * Math.sin(a * .31)]);
    }
  }

  const ball = V3(4, 0, 3), last = V3(4, 0, 3);
  let typed = '', typedAt = 0, typeTimer;
  let wipe = -1, wipeX = 0, wipeZ = 0, target = null, idle = 99, dirty = true, ballMesh, uni, now = '';
  const startWipe = () => { wipe = 0; wipeX = ball.x; wipeZ = ball.z; pathAt = 0; };
  const show = (kind, v) => { if (now === kind + v) return; now = kind + v; kind === 'text' ? setText(v) : setPattern(v); idle = 99; target = null; startWipe(); tone(180, .5, 'sine', .1, 320); };
  const flush = k => { half[k] = T.DataUtils.toHalfFloat(cur[k]); };

  function plough(x, z, dx, dz) {
    const r = .4, R = .74, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const i0 = Math.max(0, ((x - R + SX / 2) / CELL) | 0), i1 = Math.min(W - 1, ((x + R + SX / 2) / CELL) | 0);
    const j0 = Math.max(0, ((z - R + SZ / 2) / CELL) | 0), j1 = Math.min(H - 1, ((z + R + SZ / 2) / CELL) | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const ex = (i + .5) * CELL - SX / 2 - x, ez = (j + .5) * CELL - SZ / 2 - z, d = Math.hypot(ex, ez), k = j * W + i;
      if (d < r) cur[k] = Math.min(cur[k], -.21 * (1 - (d / r) ** 2) + .03);
      else {
        const side = Math.abs(ex * dz - ez * dx), along = Math.abs(ex * dx + ez * dz);
        if (along < .16 && side < R) cur[k] = Math.max(cur[k], .09 * Math.sin((side - r) / (R - r) * Math.PI));
      }
      flush(k);
    }
    dirty = true;
  }

  stage('sand', {
    build(g) {
      const deck = new T.Shape(roundRect(18.4, 12.4, 1).getPoints(16));
      deck.holes.push(new T.Path(roundRect(15.7, 9.7, .7).getPoints(16).reverse()));
      const white = std(0xf4f3f0, { roughness: .45 });
      const top = mesh(new T.ExtrudeGeometry(deck, { depth: 1.1, bevelSize: .08, bevelThickness: .08, bevelSegments: 4, curveSegments: 16 }), white, g, [0, -1, 0]);
      top.rotation.x = -Math.PI / 2;
      const lip = mesh(new T.TorusGeometry(1, 1, 3, 4), white); lip.geometry.dispose();
      const glow = new T.Shape(roundRect(15.74, 9.74, .72).getPoints(16));
      glow.holes.push(new T.Path(roundRect(15.56, 9.56, .64).getPoints(16).reverse()));
      const gm = mesh(new T.ExtrudeGeometry(glow, { depth: .05, bevelEnabled: false }), new T.MeshBasicMaterial({ color: 0xffa53a }), g, [0, 0, 0], false, false);
      gm.rotation.x = -Math.PI / 2;
      // frosted lower case, front screen and its little eye
      const wall = mesh(new T.ExtrudeGeometry(new T.Shape(roundRect(18, 12, .9).getPoints(16)), { depth: 1.3, bevelEnabled: false }), std(0xd9d5d0, { roughness: .3 }), g, [0, -2.4, 0]);
      wall.rotation.x = -Math.PI / 2;
      mesh(new T.BoxGeometry(4.2, .62, .1), std(0x121212, { roughness: .15 }), g, [-5.6, -.45, 6.27], false);
      const eye = mesh(new T.CircleGeometry(.15, 24), new T.MeshBasicMaterial({ color: 0xffa53a }), g, [-4, -.45, 6.33], false, false);
      this.eye = eye;
      for (const x of [-8.6, 8.6]) for (const z of [-5.6, 5.6]) mesh(new T.CylinderGeometry(.13, .13, .06, 6), std(0x1a1a1a), g, [x, .2, z], false);

      uni = { uH: { value: tex }, uBall: { value: ball }, uCam: { value: V3() }, uL: { value: V3(-.62, .42, -.5).normalize() }, uTexel: { value: new T.Vector2(1 / W, 1 / H) } };
      const mat = new T.ShaderMaterial({
        uniforms: uni,
        vertexShader: `uniform sampler2D uH; varying vec2 vU; varying vec3 vP;
          void main(){ vU=vec2(uv.x,1.-uv.y); vec3 p=position; p.y+=texture2D(uH,vU).r; vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `uniform sampler2D uH; uniform vec3 uBall,uCam,uL; uniform vec2 uTexel; varying vec2 vU; varying vec3 vP;
          float h(vec2 u){ return texture2D(uH,u).r; }
          float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
          void main(){
            vec2 e=uTexel; float c=h(vU);
            vec2 g=vec2(h(vU+vec2(e.x,0.))-h(vU-vec2(e.x,0.)), h(vU+vec2(0.,e.y))-h(vU-vec2(0.,e.y)))/(2.*${CELL.toFixed(5)});
            vec2 cell=floor(vU*vec2(${W * 2}.,${H * 2}.)); float n=hash(cell), n2=hash(cell+7.3);
            vec3 N=normalize(vec3(-g.x+(n-.5)*.5,1.,-g.y+(n2-.5)*.5));
            float sh=1.; vec2 st=uL.xz/vec2(${SX}.,${SZ}.)*.09; float up=uL.y*.09, y=c+.006;
            for(int i=1;i<=9;i++){ y+=up; sh=min(sh,1.-clamp((h(vU+st*float(i))-y)*22.,0.,1.)); }
            vec3 toB=vec3(uBall.x,.3,uBall.z)-vP; float al=dot(toB,uL); float bd=length(toB-uL*al);
            sh*=al>0.?smoothstep(.34,.46,bd):1.;
            float d=max(dot(N,uL),0.)*sh;
            vec3 V=normalize(uCam-vP), R=normalize(V+uL);
            float sp=pow(max(dot(N,R),0.),24.)*sh, spark=step(.985,n)*pow(max(dot(N,R),0.),6.)*sh;
            vec3 col=vec3(.020,.019,.022)+vec3(.30,.28,.27)*d*(.75+.5*n)+vec3(.5,.45,.4)*sp*.35+vec3(1.,.9,.75)*spark*.9;
            float edge=min(min(vU.x,1.-vU.x)*${SX}.,min(vU.y,1.-vU.y)*${SZ}.);
            col+=vec3(1.,.36,.06)*exp(-edge*2.6)*.28*(.5+.5*N.y);
            gl_FragColor=vec4(col,1.);
            #include <colorspace_fragment>
          }`,
      });
      const plane = new T.PlaneGeometry(SX, SZ, 240, 150); plane.rotateX(-Math.PI / 2);
      mesh(plane, mat, g, [0, -.12, 0], false, false);
      ballMesh = mesh(new T.SphereGeometry(.42, 40, 28), std(0xffffff, { metalness: 1, roughness: .06, envMapIntensity: 1.2 }), g, [0, 0, 0], false, false);
      floor(g, -2.42, .24, 0x5a1000);

      if (!CALM) { setPattern('wave'); cur.set(goal); }
      setText('JETT'); now = 'textJETT'; if (CALM) cur.set(goal); else startWipe();
      for (let k = 0; k < cur.length; k++) flush(k);
      let timer;
      $('#write').oninput = e => { clearTimeout(timer); timer = setTimeout(() => show('text', e.target.value.trim() || 'JETT'), 220); };
      document.querySelectorAll('[data-sand]').forEach(b => b.onclick = () => { $('#write').value = ''; show('pat', b.dataset.sand); });
    },
    say: t => { if (now.startsWith('text') || t !== 'JETT') show('text', t); },
    word: () => $('#write').value.trim() || 'JETT',
    move(ray) {
      const p = hitPlane(ray, this.group, V3(0, 1, 0), 0);
      if (p && Math.abs(p.x) < 8.6 && Math.abs(p.z) < 5.6) { target = V3(clamp(p.x, -7.4, 7.4), 0, clamp(p.z, -4.4, 4.4)); idle = 0; return true; }
    },
    down(ray) { this.move(ray); },
    key(e) {                                               // typing anywhere on the page writes in the sand
      if (performance.now() - typedAt > 2600) typed = '';
      if (e.key === 'Backspace') typed = typed.slice(0, -1); else if (e.key.length === 1 && (FONT[e.key.toUpperCase()] || (e.key === ' ' && typed))) typed = (typed + e.key).slice(-10); else return false;
      typedAt = performance.now(); $('#write').value = typed; clearTimeout(typeTimer); typeTimer = setTimeout(() => show('text', typed.trim() || 'JETT'), 200); return true;
    },
    update(dt, t, cam) {
      idle += dt;
      last.copy(ball);
      if (target && idle < 3.2) {
        const d = V3().subVectors(target, ball), step = Math.min(d.length(), 22 * dt, d.length() * 12 * dt);
        if (step > .002) {
          d.setLength(step); const n = Math.ceil(step / .06);
          for (let i = 1; i <= n; i++) plough(ball.x + d.x * i / n, ball.z + d.z * i / n, d.x, d.z);
          ball.add(d);
          if (Math.random() < .25) noise(.09, 2600, .03);
        }
      } else {
        if (target) { target = null; startWipe(); }
        if (path.length && !CALM) {                        // autopilot follows the groove without ploughing
          let go = 2.6 * dt;
          while (go > 0) {
            const q = path[pathAt % path.length], dx = q[0] - ball.x, dz = q[1] - ball.z, l = Math.hypot(dx, dz);
            if (l <= go) { ball.x = q[0]; ball.z = q[1]; pathAt++; go -= l + .001; } else { ball.x += dx / l * go; ball.z += dz / l * go; go = 0; }
          }
        }
      }
      if (wipe >= 0) {                                     // a circular front rakes the sand to its new pattern
        wipe += dt * (CALM ? 200 : 8);
        const w = wipe, inner = w - 2.6;
        for (let j = 0, k = 0; j < H; j++) {
          const z = (j + .5) * CELL - SZ / 2 - wipeZ, zz = z * z;
          for (let i = 0; i < W; i++, k++) {
            const x = (i + .5) * CELL - SX / 2 - wipeX, d = x * x + zz;
            if (d > w * w) continue;
            if (inner > 0 && d < inner * inner) { if (cur[k] !== goal[k]) { cur[k] = goal[k]; half[k] = T.DataUtils.toHalfFloat(goal[k]); } }
            else { cur[k] += (goal[k] - cur[k]) * Math.min(1, dt * 9); half[k] = T.DataUtils.toHalfFloat(cur[k]); }
          }
        }
        dirty = true;
        if (inner > 19) wipe = -1;
      }
      if (dirty) { tex.needsUpdate = true; dirty = false; }
      ballMesh.position.set(ball.x, .17, ball.z);
      this.eye.scale.y = Math.sin(t * .9) > .985 ? .1 : 1;
      this.group.updateWorldMatrix(true, false);
      uni.uCam.value.copy(cam.position).applyMatrix4(_inv.copy(this.group.matrixWorld).invert());
    },
  });
}
