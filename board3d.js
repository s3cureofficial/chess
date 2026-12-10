// 3D-Ansicht des Schachbretts mit three.js.
// Board3D.create(container, onSquare) -> { update(view), flip(flipped), show(on) }
const Board3D = (() => {
  const T = THREE;
  const COLORS = {
    light: 0xdfe3ea, dark: 0x7f91ae, frame: 0x262b3a,
    sel: 0x4f86ff, last: 0x7fa3ff, check: 0xff3b4e,
    white: 0xf0e6d2, black: 0x202228,
  };
  const pos = i => new T.Vector3(i % 8 - 3.5, 0, Math.floor(i / 8) - 3.5);

  /* ---------- Figuren-Geometrie (Staunton-Stil) ---------- */

  // Profil aus Abschnitten: [x, y] = harter Punkt, { s: [[x, y], ...] } = weich interpolierter Bogen
  function profile(parts) {
    const out = [];
    for (const p of parts) {
      if (Array.isArray(p)) out.push(new T.Vector2(p[0], p[1]));
      else {
        const pts = new T.SplineCurve(p.s.map(([x, y]) => new T.Vector2(x, y))).getPoints(p.n || 18);
        out.push(...pts);
      }
    }
    return out;
  }
  const lathe = parts => new T.LatheGeometry(profile(parts), 64);
  const sphere = (r, y) => { const g = new T.SphereGeometry(r, 40, 24); g.translate(0, y, 0); return g; };

  // gemeinsamer Sockel mit Hohlkehle und Ring
  const BASE = [
    [0, 0], [0.36, 0], { s: [[0.375, 0.008], [0.382, 0.03], [0.378, 0.055]], n: 6 },
    { s: [[0.36, 0.07], [0.33, 0.085], [0.305, 0.11]], n: 10 },
    { s: [[0.318, 0.125], [0.33, 0.142], [0.318, 0.16], [0.29, 0.172]], n: 10 },
  ];

  function extrudeY(shape, depth, bevel = 0.012, y = 0) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    return g;
  }

  function merlons(n, rIn, rOut, y, h, gap) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2 + gap / 2, a1 = ((k + 1) / n) * Math.PI * 2 - gap / 2;
      const s = new T.Shape();
      s.absarc(0, 0, rOut, a0, a1, false);
      s.absarc(0, 0, rIn, a1, a0, true);
      out.push([extrudeY(s, h, 0.012, y), 'body']);
    }
    return out;
  }

  function knightHead() {
    const s = new T.Shape();
    s.moveTo(-0.21, 0.17);
    s.lineTo(0.22, 0.17);
    s.bezierCurveTo(0.27, 0.3, 0.2, 0.42, 0.1, 0.5);
    s.bezierCurveTo(0.16, 0.57, 0.28, 0.6, 0.36, 0.65);
    s.bezierCurveTo(0.43, 0.69, 0.44, 0.78, 0.37, 0.82);
    s.bezierCurveTo(0.3, 0.86, 0.2, 0.89, 0.15, 0.95);
    s.lineTo(0.13, 1.08);
    s.bezierCurveTo(0.09, 1.05, 0.05, 1.01, 0.03, 0.99);
    s.bezierCurveTo(-0.08, 1.0, -0.2, 0.93, -0.26, 0.78);
    s.bezierCurveTo(-0.32, 0.62, -0.31, 0.4, -0.21, 0.17);
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.2, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 8, curveSegments: 40,
    });
    g.translate(0, 0, -0.1);
    // Kopf zur Schnauze und zum Scheitel hin schmaler formen
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k);
      p.setZ(k, p.getZ(k) * taper(x, y));
    }
    g.computeVertexNormals();
    return g;
  }
  const taper = (x, y) => 1 - 0.32 * Math.max(0, Math.min(1, (x - 0.02) / 0.4)) - 0.25 * Math.max(0, (y - 0.85) / 0.25);

  function kingCross() {
    const s = new T.Shape(), a = 0.035, b = 0.1, t = 0.33, m = 0.2;
    // Kreuz mit leicht ausgestellten Enden
    s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, m - a); s.lineTo(b, m - a - 0.01); s.lineTo(b, m + a + 0.01);
    s.lineTo(a, m + a); s.lineTo(a + 0.01, t); s.lineTo(-a - 0.01, t); s.lineTo(-a, m + a); s.lineTo(-b, m + a + 0.01);
    s.lineTo(-b, m - a - 0.01); s.lineTo(-a, m - a); s.lineTo(-a, 0);
    const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 3 });
    g.translate(0, 1.2, -0.025);
    return g;
  }

  // Liefert für jeden Typ eine Liste von [Geometrie, 'body' | 'detail']
  function buildParts() {
    const crownPoints = (n, r, y, size) => {
      const out = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const g = new T.ConeGeometry(size * 0.9, size * 2.4, 16); g.translate(0, size * 1.2, 0);
        g.rotateZ(-0.35); g.rotateY(-a); g.translate(Math.cos(a) * r, y, Math.sin(a) * r);
        out.push([g, 'body']);
        out.push([sphere(size * 0.75, 0).translate(Math.cos(a) * (r + size * 0.95), y + size * 2.5, Math.sin(a) * (r + size * 0.95)), 'body']);
      }
      return out;
    };
    const slit = new T.BoxGeometry(0.13, 0.024, 0.07);
    slit.rotateZ(0.6); slit.translate(0, 0.9, 0.158);

    return {
      P: [[lathe([...BASE, { s: [[0.27, 0.19], [0.2, 0.27], [0.145, 0.38], [0.115, 0.47]] },
                  { s: [[0.17, 0.49], [0.195, 0.505], [0.19, 0.53], [0.11, 0.545]], n: 10 }, [0, 0.55]]), 'body'],
          [sphere(0.145, 0.665), 'body']],
      R: [[lathe([...BASE, { s: [[0.285, 0.19], [0.255, 0.3], [0.232, 0.45], [0.235, 0.58], [0.26, 0.64]] },
                  { s: [[0.29, 0.66], [0.305, 0.685], [0.295, 0.705]], n: 8 }, [0.28, 0.715], [0.285, 0.73],
                  { s: [[0.3, 0.76], [0.31, 0.82], [0.305, 0.87]], n: 8 }, [0.2, 0.87], [0.2, 0.83], [0, 0.83]]), 'body'],
          ...merlons(5, 0.2, 0.305, 0.87, 0.085, 0.22)],
      N: [[lathe([...BASE, { s: [[0.29, 0.19], [0.3, 0.205], [0.27, 0.215]], n: 6 }, [0, 0.215]]), 'body'], [knightHead(), 'body'],
          [sphere(0.03, 0).translate(0.16, 0.87, 0.165 * taper(0.16, 0.87)), 'detail'],
          [sphere(0.03, 0).translate(0.16, 0.87, -0.165 * taper(0.16, 0.87)), 'detail'],
          [sphere(0.022, 0).translate(0.385, 0.73, 0.1), 'detail'], [sphere(0.022, 0).translate(0.385, 0.73, -0.1), 'detail']],
      B: [[lathe([...BASE, { s: [[0.265, 0.19], [0.19, 0.3], [0.14, 0.46], [0.12, 0.6]] },
                  { s: [[0.19, 0.625], [0.21, 0.645], [0.2, 0.67], [0.12, 0.69]], n: 10 },
                  { s: [[0.15, 0.74], [0.19, 0.83], [0.18, 0.93], [0.12, 1.01], [0.04, 1.06]], n: 24 }, [0, 1.065]]), 'body'],
          [sphere(0.05, 1.11), 'body'], [slit, 'detail']],
      Q: [[lathe([...BASE, { s: [[0.285, 0.19], [0.2, 0.33], [0.145, 0.55], [0.13, 0.76]] },
                  { s: [[0.21, 0.79], [0.235, 0.81], [0.225, 0.835], [0.14, 0.855]], n: 10 },
                  { s: [[0.16, 0.93], [0.21, 1.03], [0.25, 1.1]], n: 14 }, [0.245, 1.115], [0.17, 1.11], [0, 1.1]]), 'body'],
          ...crownPoints(9, 0.215, 1.09, 0.035),
          [sphere(0.12, 1.1).scale(1, 0.75, 1).translate(0, 0.28, 0), 'body'], [sphere(0.055, 1.27), 'body']],
      K: [[lathe([...BASE, { s: [[0.29, 0.19], [0.205, 0.33], [0.15, 0.55], [0.135, 0.78]] },
                  { s: [[0.22, 0.81], [0.245, 0.83], [0.235, 0.855], [0.145, 0.875]], n: 10 },
                  { s: [[0.165, 0.95], [0.215, 1.06], [0.235, 1.13]], n: 14 }, [0.225, 1.155],
                  { s: [[0.17, 1.17], [0.1, 1.2], [0.04, 1.215]], n: 10 }, [0, 1.215]]), 'body'],
          [kingCross(), 'body']],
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
    for (const [x, y, z, w, h, c] of [[-6, 9, 6, 10, 6, 0xffffff], [8, 4, -6, 6, 4, 0x8a8478], [0, -8, 0, 30, 30, 0x0c0e14]]) {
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
    // Kameraabhängige Lichter: Fülllicht aus Blickrichtung und zwei Gegenlichter von hinten,
    // die die Kanten der Figuren aufhellen – so heben sich dunkle Figuren voneinander ab.
    const headLight = new T.DirectionalLight(0xffffff, 0.55);
    const rimL = new T.DirectionalLight(0xdfe7ff, 1.7), rimR = new T.DirectionalLight(0xfff0dc, 1.3);
    scene.add(headLight, rimL, rimR);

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
        grain(g, f * u, r * u, u, u, dark ? '#34353a' : '#ebe8e1', dark ? '#6d6e75' : '#a9a397', (r + f) % 2 === 0 ? r % 2 === 0 : f % 2 === 0);
      }
      g.strokeStyle = 'rgba(10,10,12,0.5)'; g.lineWidth = 2;
      for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * u, 0); g.lineTo(k * u, S); g.moveTo(0, k * u); g.lineTo(S, k * u); g.stroke(); }
      return canvasTex(c);
    })();

    // Rahmen: dunkles Holz mit goldener Einlage und Beschriftung
    const FR = 9.8, half = FR / 2;
    const frameTex = (() => {
      const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d'), u = S / FR, m = (FR - 8) / 2 * u;
      grain(g, 0, 0, S, m, '#1d1e22', '#46474d', false);
      grain(g, 0, S - m, S, m, '#1d1e22', '#46474d', false);
      grain(g, 0, m, m, S - 2 * m, '#1d1e22', '#46474d', true);
      grain(g, S - m, m, m, S - 2 * m, '#1d1e22', '#46474d', true);
      g.strokeStyle = '#b9bcc4'; g.lineWidth = 5;
      g.strokeRect(m - 14, m - 14, S - 2 * m + 28, S - 2 * m + 28);
      g.lineWidth = 2; g.strokeRect(m * 0.28, m * 0.28, S - m * 0.56, S - m * 0.56);
      g.fillStyle = '#cfd2d9'; g.font = `600 ${Math.round(u * 0.3)}px Georgia, "Times New Roman", serif`;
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
      new T.MeshPhysicalMaterial({ color: 0x18191c, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    ]);
    frame.position.y = -0.47;
    frame.receiveShadow = true; frame.castShadow = true;
    scene.add(frame);

    // Spielfläche leicht eingelassen
    const surfaceMat = new T.MeshPhysicalMaterial({ map: boardTex, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 });
    const surfaceSide = new T.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.6 });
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
    const markMat = new T.MeshBasicMaterial({ color: 0x0f1116, transparent: true, opacity: 0.35, depthWrite: false });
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
      w: new T.MeshPhysicalMaterial({ color: COLORS.white, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, sheen: 0.5, sheenColor: 0xfff6e6, sheenRoughness: 0.5 }),
      b: new T.MeshPhysicalMaterial({ color: COLORS.black, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.6,
        sheen: 0.6, sheenColor: 0x8a96b4, sheenRoughness: 0.35 }),
    };
    const detailMat = { w: new T.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.4 }), b: new T.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.35, metalness: 0.6 }) };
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
    const cam = { az: 0, azTarget: 0, polar: 0.8, radius: 16 };
    function placeCamera() {
      const { az, polar, radius } = cam;
      camera.position.set(Math.sin(az) * Math.sin(polar) * radius, Math.cos(polar) * radius, Math.cos(az) * Math.sin(polar) * radius);
      camera.lookAt(0, -0.6, 0.35 * Math.cos(az));
      const len = Math.hypot(camera.position.x, camera.position.z) || 1;
      const bx = -camera.position.x / len, bz = -camera.position.z / len;   // vom Betrachter weg
      headLight.position.set(camera.position.x, camera.position.y + 4, camera.position.z);
      rimL.position.set(bx * 10 - bz * 7, 5, bz * 10 + bx * 7);
      rimR.position.set(bx * 10 + bz * 7, 5, bz * 10 - bx * 7);
    }

    /* ---------- Eingabe ---------- */
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function pick(e) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      // Alle Treffer in Blickrichtung; ein erlaubtes Zielfeld hat Vorrang vor verdeckenden Figuren
      let first = null;
      for (const hit of ray.intersectObjects([...piecesRoot.children, surface], true)) {
        let sq = null;
        if (hit.object === surface) {
          const c = Math.floor(hit.point.x + 4), r = Math.floor(hit.point.z + 4);
          if (c >= 0 && c < 8 && r >= 0 && r < 8) sq = r * 8 + c;
        } else {
          let o = hit.object;
          while (o && o.userData.sq === undefined) o = o.parent;
          if (o) sq = o.userData.sq;
        }
        if (sq == null) continue;
        if (targets.has(sq)) return sq;
        if (first == null) first = sq;
      }
      return first;
    }

    let down = null, hoverSq = null, selectable = () => false, targets = new Set();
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
      targets = new Set(hints.keys());
      for (let i = 0; i < 64; i++) {
        const ov = overlays[i];
        const mark = i === v.checkSq ? [COLORS.check, 0.6] : i === v.selected ? [COLORS.sel, 0.55]
          : v.lastMove && (i === v.lastMove.from || i === v.lastMove.to) ? [COLORS.last, 0.38] : null;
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
    function screenPos(i, h = 0) {
      placeCamera(); camera.updateMatrixWorld();
      const v = pos(i).setY(h).project(camera), r = renderer.domElement.getBoundingClientRect();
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
