// 3D-Ansicht des Schachbretts mit three.js.
// Board3D.create(container, onSquare) -> { update(view), flip(flipped), show(on) }
const Board3D = (() => {
  const T = THREE;
  const COLORS = {
    light: 0xdfe3ea, dark: 0x7f91ae, frame: 0x262b3a,
    sel: 0x7c9cff, last: 0xf5c84b, check: 0xff4b5e,
    white: 0xf4f1ea, black: 0x23262f,
  };
  const pos = i => new T.Vector3(i % 8 - 3.5, 0, Math.floor(i / 8) - 3.5);

  /* ---------- Figuren-Geometrie ---------- */

  const BASE = [[0, 0], [0.4, 0], [0.42, 0.025], [0.42, 0.075], [0.385, 0.105], [0.34, 0.115], [0.34, 0.145], [0.3, 0.165]];
  const lathe = pts => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 48);
  const sphere = (r, y) => { const g = new T.SphereGeometry(r, 32, 20); g.translate(0, y, 0); return g; };
  const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

  function knightHead() {
    const s = new T.Shape();
    s.moveTo(-0.24, 0.16);
    s.lineTo(0.22, 0.16);
    s.quadraticCurveTo(0.24, 0.3, 0.12, 0.46);
    s.quadraticCurveTo(0.2, 0.56, 0.3, 0.6);
    s.quadraticCurveTo(0.37, 0.64, 0.35, 0.72);
    s.quadraticCurveTo(0.33, 0.79, 0.22, 0.83);
    s.lineTo(0.12, 0.9);
    s.lineTo(0.09, 1.02);
    s.lineTo(0.02, 0.93);
    s.lineTo(-0.04, 0.99);
    s.lineTo(-0.08, 0.88);
    s.quadraticCurveTo(-0.24, 0.8, -0.28, 0.58);
    s.quadraticCurveTo(-0.31, 0.36, -0.24, 0.16);
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4, curveSegments: 16,
    });
    g.translate(0, 0, -0.1);
    return g;
  }

  // Liefert für jeden Typ eine Liste von [Geometrie, 'body' | 'detail']
  function buildParts() {
    const merlons = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2, g = box(0.13, 0.11, 0.1, 0, 0, 0);
      g.rotateY(-a); g.translate(Math.cos(a) * 0.255, 0.84, Math.sin(a) * 0.255);
      merlons.push([g, 'body']);
    }
    const crownBalls = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2, g = sphere(0.04, 0);
      g.translate(Math.cos(a) * 0.235, 0.99, Math.sin(a) * 0.235);
      crownBalls.push([g, 'body']);
    }
    const slit = box(0.02, 0.16, 0.16, 0, 0, 0);
    slit.rotateY(Math.PI / 2); slit.rotateX(0.55); slit.translate(0, 0.79, 0.13);

    return {
      P: [[lathe([...BASE, [0.26, 0.2], [0.19, 0.3], [0.14, 0.43], [0.13, 0.48], [0.2, 0.5], [0.2, 0.535], [0.1, 0.56], [0, 0.56]]), 'body'],
          [sphere(0.15, 0.67), 'body']],
      R: [[lathe([...BASE, [0.29, 0.2], [0.25, 0.32], [0.24, 0.62], [0.3, 0.66], [0.32, 0.7], [0.32, 0.79], [0.2, 0.79], [0.2, 0.75], [0, 0.75]]), 'body'],
          ...merlons],
      N: [[lathe([...BASE, [0.3, 0.2], [0, 0.2]]), 'body'], [knightHead(), 'body'],
          [sphere(0.035, 0.0).translate(0.13, 0.8, 0.155), 'detail'], [sphere(0.035, 0.0).translate(0.13, 0.8, -0.155), 'detail']],
      B: [[lathe([...BASE, [0.25, 0.2], [0.17, 0.32], [0.13, 0.5], [0.2, 0.53], [0.2, 0.565], [0.12, 0.59], [0.18, 0.67], [0.205, 0.76],
                  [0.17, 0.86], [0.09, 0.94], [0, 0.97]]), 'body'],
          [sphere(0.055, 1.01), 'body'], [slit, 'detail']],
      Q: [[lathe([...BASE, [0.28, 0.2], [0.19, 0.35], [0.14, 0.62], [0.23, 0.67], [0.23, 0.705], [0.14, 0.73], [0.2, 0.88], [0.25, 0.97],
                  [0.2, 0.98], [0.12, 0.95], [0, 0.96]]), 'body'],
          [sphere(0.08, 1.0), 'body'], [sphere(0.045, 1.1), 'body'], ...crownBalls],
      K: [[lathe([...BASE, [0.29, 0.2], [0.2, 0.35], [0.15, 0.66], [0.24, 0.71], [0.24, 0.745], [0.15, 0.77], [0.215, 0.95], [0.215, 0.99],
                  [0.12, 1.02], [0, 1.03]]), 'body'],
          [box(0.075, 0.28, 0.075, 0, 1.16, 0), 'body'], [box(0.22, 0.075, 0.075, 0, 1.18, 0), 'body']],
    };
  }

  function create(container, onSquare) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.domElement.className = 'board3d-canvas';
    container.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);

    // Licht
    scene.add(new T.HemisphereLight(0xdfe6ff, 0x1a1d27, 0.9));
    const sun = new T.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-5, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    scene.add(sun);
    const rim = new T.DirectionalLight(0xa78bfa, 0.7);
    rim.position.set(6, 5, -8);
    scene.add(rim);

    // Rahmen mit Beschriftung
    const frameTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 1024;
      const g = c.getContext('2d');
      g.fillStyle = '#262b3a'; g.fillRect(0, 0, 1024, 1024);
      g.fillStyle = '#9aa6c2'; g.font = '600 40px Inter, system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const u = 1024 / 9.2, off = 0.6 * u;
      for (let k = 0; k < 8; k++) {
        const p = off + (k + 0.5) * u;
        g.fillText('abcdefgh'[k], p, 1024 - off / 2); g.fillText('abcdefgh'[k], p, off / 2);
        g.fillText(8 - k, off / 2, p); g.fillText(8 - k, 1024 - off / 2, p);
      }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
      return t;
    })();
    const frameMat = new T.MeshStandardMaterial({ color: COLORS.frame, roughness: 0.55, metalness: 0.1 });
    const frame = new T.Mesh(new T.BoxGeometry(9.2, 0.42, 9.2), [
      frameMat, frameMat, new T.MeshStandardMaterial({ map: frameTex, roughness: 0.55 }), frameMat, frameMat, frameMat,
    ]);
    frame.position.y = -0.235;
    frame.receiveShadow = true;
    scene.add(frame);

    // Felder
    const tiles = [], tileBase = [];
    const tileGeo = new T.BoxGeometry(1, 0.06, 1);
    for (let i = 0; i < 64; i++) {
      const r = Math.floor(i / 8), c = i % 8, base = new T.Color((r + c) % 2 ? COLORS.dark : COLORS.light);
      const m = new T.Mesh(tileGeo, new T.MeshStandardMaterial({ color: base.clone(), roughness: 0.45, metalness: 0.05 }));
      m.position.copy(pos(i)).setY(-0.03);
      m.receiveShadow = true;
      m.userData.sq = i;
      tiles.push(m); tileBase.push(base);
      scene.add(m);
    }

    // Zugmarkierungen
    const markMat = new T.MeshBasicMaterial({ color: 0x141e3c, transparent: true, opacity: 0.3, depthWrite: false });
    const dotGeo = new T.CircleGeometry(0.15, 32).rotateX(-Math.PI / 2);
    const ringGeo = new T.RingGeometry(0.4, 0.47, 48).rotateX(-Math.PI / 2);
    const dots = [], rings = [];
    for (let i = 0; i < 64; i++) {
      for (const [geo, arr] of [[dotGeo, dots], [ringGeo, rings]]) {
        const m = new T.Mesh(geo, markMat);
        m.position.copy(pos(i)).setY(0.005);
        m.visible = false; m.renderOrder = 1;
        scene.add(m); arr.push(m);
      }
    }

    // Figuren-Vorlagen
    const mats = {
      w: new T.MeshPhysicalMaterial({ color: COLORS.white, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      b: new T.MeshPhysicalMaterial({ color: COLORS.black, roughness: 0.28, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    };
    const detailMat = { w: new T.MeshStandardMaterial({ color: 0x2a2f3d }), b: new T.MeshStandardMaterial({ color: 0x9aa3bd }) };
    const parts = buildParts();
    function makePiece(p) {
      const g = new T.Group();
      for (const [geo, kind] of parts[p[1]]) {
        const m = new T.Mesh(geo, kind === 'body' ? mats[p[0]] : detailMat[p[0]]);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }
      // Springer im Profil, Läufer-Kerbe zum Betrachter
      if (p[1] === 'N') g.rotation.y = p[0] === 'w' ? Math.PI : 0;
      if (p[1] === 'B') g.rotation.y = p[0] === 'w' ? 0 : Math.PI;
      g.userData.p = p;
      return g;
    }

    const pieceObjs = Array(64).fill(null);
    const piecesRoot = new T.Group();
    scene.add(piecesRoot);
    const tweens = [];

    function place(obj, i) { obj.position.copy(pos(i)); obj.userData.sq = i; }

    function tweenMove(obj, from, to, hop) {
      const a = pos(from), b = pos(to), dist = a.distanceTo(b);
      tweens.push({ obj, a, b, t0: performance.now(), dur: 260 + dist * 45, h: hop ? 0.9 : Math.min(0.35, 0.08 * dist) });
    }

    function sync(board, anim) {
      if (anim) {
        const { from, to } = anim;
        const moving = pieceObjs[from];
        const capSq = anim.enPassant ? to + (from < to ? -8 : 8) : to;
        if (pieceObjs[capSq] && capSq !== from) { fadeOut(pieceObjs[capSq]); pieceObjs[capSq] = null; }
        if (moving) {
          pieceObjs[from] = null; pieceObjs[to] = moving; moving.userData.sq = to;
          tweenMove(moving, from, to, moving.userData.p[1] === 'N');
        }
        if (anim.castle) {
          const row = to < 8 ? 0 : 7, [rf, rt] = anim.castle === 'K' ? [7, 5] : [0, 3];
          const rook = pieceObjs[row * 8 + rf];
          if (rook) { pieceObjs[row * 8 + rf] = null; pieceObjs[row * 8 + rt] = rook; rook.userData.sq = row * 8 + rt; tweenMove(rook, row * 8 + rf, row * 8 + rt, true); }
        }
      }
      for (let i = 0; i < 64; i++) {
        const p = board[i], o = pieceObjs[i];
        if (o && o.userData.p !== p) {
          // Umwandlung: Figur nach der Bewegung austauschen
          if (p && anim && i === anim.to && o.userData.p[1] === 'P') {
            const n = makePiece(p); place(n, i); n.visible = false; piecesRoot.add(n);
            pieceObjs[i] = n;
            setTimeout(() => { piecesRoot.remove(o); n.visible = true; dirty = true; }, 420);
            continue;
          }
          piecesRoot.remove(o); pieceObjs[i] = null;
        }
        if (p && !pieceObjs[i]) { const n = makePiece(p); place(n, i); piecesRoot.add(n); pieceObjs[i] = n; }
      }
    }

    function fadeOut(obj) {
      tweens.push({ obj, fade: true, t0: performance.now(), dur: 250 });
    }

    /* ---------- Kamera ---------- */
    const cam = { az: 0, azTarget: 0, polar: 0.68, radius: 17.2 };
    function placeCamera() {
      const { az, polar, radius } = cam;
      camera.position.set(Math.sin(az) * Math.sin(polar) * radius, Math.cos(polar) * radius, Math.cos(az) * Math.sin(polar) * radius);
      camera.lookAt(0, -0.6, 0.35 * Math.cos(az));
    }

    /* ---------- Eingabe ---------- */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function pick(e) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects([...piecesRoot.children, ...tiles], true)[0];
      if (!hit) return null;
      let o = hit.object;
      while (o && o.userData.sq === undefined) o = o.parent;
      return o ? o.userData.sq : null;
    }

    let down = null, hoverSq = null, selectable = () => false;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, az: cam.azTarget, polar: cam.polar, moved: false }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; el.style.cursor = 'grabbing'; }
        if (down.moved) {
          cam.azTarget = cam.az = down.az - dx * 0.008;
          cam.polar = Math.min(1.25, Math.max(0.15, down.polar - dy * 0.006));
          dirty = true;
        }
        return;
      }
      const sq = pick(e);
      if (sq !== hoverSq) { hoverSq = sq; el.style.cursor = sq != null && selectable(sq) ? 'pointer' : 'default'; }
    });
    el.addEventListener('pointerup', e => {
      if (down && !down.moved) { const sq = pick(e); if (sq != null) onSquare(sq); }
      down = null; el.style.cursor = 'default';
    });
    el.addEventListener('wheel', e => {
      e.preventDefault();
      cam.radius = Math.min(28, Math.max(10, cam.radius * (1 + Math.sign(e.deltaY) * 0.08)));
      dirty = true;
    }, { passive: false });

    /* ---------- Darstellung ---------- */
    let dirty = true, visible = true;
    const tmp = new T.Color();

    function update(v) {
      selectable = v.selectable || selectable;
      sync(v.board, v.animMove);
      const hints = new Map(v.hints.map(m => [m.to, true]));
      for (let i = 0; i < 64; i++) {
        tmp.copy(tileBase[i]);
        if (v.lastMove && (i === v.lastMove.from || i === v.lastMove.to)) tmp.lerp(new T.Color(COLORS.last), 0.45);
        if (i === v.selected) tmp.lerp(new T.Color(COLORS.sel), 0.7);
        if (i === v.checkSq) tmp.lerp(new T.Color(COLORS.check), 0.75);
        tiles[i].material.color.copy(tmp);
        const h = hints.has(i);
        dots[i].visible = h && !v.board[i];
        rings[i].visible = h && !!v.board[i];
        const o = pieceObjs[i];
        if (o && !tweens.some(t => t.obj === o)) o.position.y = i === v.selected ? 0.12 : 0;
      }
      dirty = true;
    }

    function flip(f) { cam.azTarget = f ? Math.PI : 0; }

    function resize() {
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      dirty = true;
    }
    new ResizeObserver(resize).observe(container);

    function tick(now) {
      requestAnimationFrame(tick);
      if (!visible) return;
      if (Math.abs(cam.azTarget - cam.az) > 0.001) { cam.az += (cam.azTarget - cam.az) * 0.12; dirty = true; }
      for (let k = tweens.length - 1; k >= 0; k--) {
        const tw = tweens[k], t = Math.min(1, (now - tw.t0) / tw.dur);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        if (tw.fade) {
          tw.obj.scale.setScalar(1 - e);
          if (t >= 1) piecesRoot.remove(tw.obj);
        } else {
          tw.obj.position.lerpVectors(tw.a, tw.b, e);
          tw.obj.position.y = Math.sin(Math.PI * e) * tw.h;
        }
        if (t >= 1) tweens.splice(k, 1);
        dirty = true;
      }
      if (dirty) { placeCamera(); renderer.render(scene, camera); dirty = tweens.length > 0; }
    }
    requestAnimationFrame(tick);
    resize();

    // Bildschirmposition eines Feldes (für Tests)
    function screenPos(i) {
      placeCamera(); camera.updateMatrixWorld();
      const v = pos(i).project(camera), r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    }

    return {
      update, flip, screenPos,
      show(on) { visible = on; if (on) { resize(); dirty = true; } },
    };
  }

  const supported = (() => {
    try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch { return false; }
  })();

  return { create, supported: () => supported && typeof THREE !== 'undefined' };
})();
