// 3D-Ansicht des Schachbretts mit three.js.
// Board3D.create(container, onSquare) -> { update(view), flip(flipped), show(on) }
const Board3D = (() => {
  const T = THREE;
  const COLORS = {
    light: 0xdfe3ea, dark: 0x7f91ae, frame: 0x262b3a,
    sel: 0x6f8dff, last: 0xf2c94c, check: 0xff3b4e,
    white: 0xf3ece0, black: 0x1d1f26,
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
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.domElement.className = 'board3d-canvas';
    container.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);

    // Umgebung für Spiegelungen: weiches Studio mit zwei Lichtflächen
    const pmrem = new T.PMREMGenerator(renderer);
    const envScene = new T.Scene();
    envScene.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: 0x1b1f2c, side: T.BackSide })));
    for (const [x, y, z, w, h, c] of [[-6, 9, 6, 10, 6, 0xffffff], [8, 4, -6, 6, 4, 0xb9a6ff], [0, -8, 0, 30, 30, 0x0c0e14]]) {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    }
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;

    // Licht
    scene.add(new T.HemisphereLight(0xe8ecff, 0x20180f, 0.35));
    const sun = new T.DirectionalLight(0xfff4e6, 2.6);
    sun.position.set(-5, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 5;
    scene.add(sun);
    const rim = new T.DirectionalLight(0xb7a8f5, 0.45);
    rim.position.set(6, 5, -8);
    scene.add(rim);

    /* ---------- Holztexturen (prozedural) ---------- */
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function grain(g, x, y, w, h, base, dark, vertical) {
      g.save();
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = base; g.fillRect(x, y, w, h);
      const len = vertical ? h : w, across = vertical ? w : h;
      for (let k = 0; k < across * 0.55; k++) {
        const o = rnd() * across, amp = 1 + rnd() * 4, freq = 0.004 + rnd() * 0.01, ph = rnd() * 6;
        g.strokeStyle = dark; g.globalAlpha = 0.04 + rnd() * 0.12; g.lineWidth = 0.6 + rnd() * 1.8;
        g.beginPath();
        for (let t = 0; t <= len; t += 8) {
          const d = o + Math.sin(t * freq + ph) * amp + Math.sin(t * freq * 3.1) * amp * 0.3;
          vertical ? (t ? g.lineTo(x + d, y + t) : g.moveTo(x + d, y + t)) : (t ? g.lineTo(x + t, y + d) : g.moveTo(x + t, y + d));
        }
        g.stroke();
      }
      // leichte Helligkeitsschwankung
      const lg = vertical ? g.createLinearGradient(x, y, x + w, y) : g.createLinearGradient(x, y, x, y + h);
      lg.addColorStop(0, 'rgba(255,255,255,0.06)'); lg.addColorStop(0.5, 'rgba(0,0,0,0.05)'); lg.addColorStop(1, 'rgba(255,255,255,0.04)');
      g.globalAlpha = 1; g.fillStyle = lg; g.fillRect(x, y, w, h);
      g.restore();
    }
    const canvasTex = (c, srgb = true) => {
      const t = new T.CanvasTexture(c);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };

    // Spielfläche: Ahorn & Nussbaum, Maserung wechselt die Richtung (Parkett)
    const boardTex = (() => {
      const S = 2048, u = S / 8, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d');
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
        const dark = (r + f) % 2 === 1;
        grain(g, f * u, r * u, u, u, dark ? '#6a4630' : '#e9d4ae', dark ? '#2b170c' : '#a7804f', (r + f) % 2 === 0 ? r % 2 === 0 : f % 2 === 0);
      }
      g.strokeStyle = 'rgba(30,15,5,0.55)'; g.lineWidth = 2;
      for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * u, 0); g.lineTo(k * u, S); g.moveTo(0, k * u); g.lineTo(S, k * u); g.stroke(); }
      return canvasTex(c);
    })();

    // Rahmen: dunkles Holz mit goldener Einlage und Beschriftung
    const FR = 9.8, half = FR / 2;
    const frameTex = (() => {
      const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d'), u = S / FR, m = (FR - 8) / 2 * u;
      grain(g, 0, 0, S, m, '#3a2416', '#140904', false);
      grain(g, 0, S - m, S, m, '#3a2416', '#140904', false);
      grain(g, 0, m, m, S - 2 * m, '#3a2416', '#140904', true);
      grain(g, S - m, m, m, S - 2 * m, '#3a2416', '#140904', true);
      g.strokeStyle = '#c9a25a'; g.lineWidth = 5;
      g.strokeRect(m - 14, m - 14, S - 2 * m + 28, S - 2 * m + 28);
      g.lineWidth = 2; g.strokeRect(m * 0.28, m * 0.28, S - m * 0.56, S - m * 0.56);
      g.fillStyle = '#d8b46a'; g.font = `600 ${Math.round(u * 0.3)}px Georgia, "Times New Roman", serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k < 8; k++) {
        const p = m + (k + 0.5) * u, e = m * 0.62;
        g.fillText('abcdefgh'[k], p, S - e); g.fillText('abcdefgh'[k], p, e);
        g.fillText(8 - k, e, p); g.fillText(8 - k, S - e, p);
      }
      const t = canvasTex(c);
      t.repeat.set(1 / FR, 1 / FR); t.offset.set(0.5, 0.5);
      return t;
    })();

    const shape = new T.Shape(), rr = 0.35;
    shape.moveTo(-half + rr, -half); shape.lineTo(half - rr, -half); shape.quadraticCurveTo(half, -half, half, -half + rr);
    shape.lineTo(half, half - rr); shape.quadraticCurveTo(half, half, half - rr, half); shape.lineTo(-half + rr, half);
    shape.quadraticCurveTo(-half, half, -half, half - rr); shape.lineTo(-half, -half + rr); shape.quadraticCurveTo(-half, -half, -half + rr, -half);
    const frameGeo = new T.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 5, curveSegments: 12 });
    frameGeo.rotateX(-Math.PI / 2);
    const frame = new T.Mesh(frameGeo, [
      new T.MeshPhysicalMaterial({ map: frameTex, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.18 }),
      new T.MeshPhysicalMaterial({ color: 0x2a190f, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    ]);
    frame.position.y = -0.47;
    frame.receiveShadow = true; frame.castShadow = true;
    scene.add(frame);

    // Spielfläche leicht eingelassen
    const surfaceMat = new T.MeshPhysicalMaterial({ map: boardTex, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 });
    const surfaceSide = new T.MeshStandardMaterial({ color: 0x1c100a, roughness: 0.6 });
    const surface = new T.Mesh(new T.BoxGeometry(8, 0.06, 8), [surfaceSide, surfaceSide, surfaceMat, surfaceSide, surfaceSide, surfaceSide]);
    surface.position.y = -0.03;
    surface.receiveShadow = true;
    scene.add(surface);

    // Schatten auf dem "Tisch" unter dem Brett
    const ground = new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.45 }));
    ground.position.y = -0.55; ground.receiveShadow = true;
    scene.add(ground);

    // Farbige Feldmarkierungen (letzter Zug, Auswahl, Schach)
    const overlayGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const overlays = [];
    for (let i = 0; i < 64; i++) {
      const m = new T.Mesh(overlayGeo, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      m.position.copy(pos(i)).setY(0.003); m.visible = false; m.renderOrder = 1;
      scene.add(m); overlays.push(m);
    }

    // Zugmarkierungen
    const markMat = new T.MeshBasicMaterial({ color: 0x1a0f06, transparent: true, opacity: 0.38, depthWrite: false });
    const dotGeo = new T.CircleGeometry(0.15, 32).rotateX(-Math.PI / 2);
    const ringGeo = new T.RingGeometry(0.4, 0.47, 48).rotateX(-Math.PI / 2);
    const dots = [], rings = [];
    for (let i = 0; i < 64; i++) {
      for (const [geo, arr] of [[dotGeo, dots], [ringGeo, rings]]) {
        const m = new T.Mesh(geo, markMat);
        m.position.copy(pos(i)).setY(0.006);
        m.visible = false; m.renderOrder = 1;
        scene.add(m); arr.push(m);
      }
    }

    // Figuren-Vorlagen
    const mats = {
      w: new T.MeshPhysicalMaterial({ color: COLORS.white, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.3 }),
      b: new T.MeshPhysicalMaterial({ color: COLORS.black, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1 }),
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
    const cam = { az: 0, azTarget: 0, polar: 0.66, radius: 19.8 };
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
      const hit = ray.intersectObjects([...piecesRoot.children, surface], true)[0];
      if (!hit) return null;
      if (hit.object === surface) {
        const c = Math.floor(hit.point.x + 4), r = Math.floor(hit.point.z + 4);
        return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : null;
      }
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

    function update(v) {
      selectable = v.selectable || selectable;
      sync(v.board, v.animMove);
      const hints = new Map(v.hints.map(m => [m.to, true]));
      for (let i = 0; i < 64; i++) {
        const ov = overlays[i];
        const mark = i === v.checkSq ? [COLORS.check, 0.6] : i === v.selected ? [COLORS.sel, 0.55]
          : v.lastMove && (i === v.lastMove.from || i === v.lastMove.to) ? [COLORS.last, 0.42] : null;
        ov.visible = !!mark;
        if (mark) { ov.material.color.set(mark[0]); ov.material.opacity = mark[1]; }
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
