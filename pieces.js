// Eigene Vektor-Schachfiguren (viewBox 0 0 100 100).
// Jede Figur besteht aus gefüllten Formen ("body") und Zierlinien ("lines").
const Pieces = (() => {
  const BASE = [
    { rect: [22, 82, 56, 11, 5.5] },
    { rect: [28, 74, 44, 10, 5] },
  ];

  const SHAPES = {
    P: {
      body: [
        ...BASE,
        { d: 'M37 75 C39 64 43 58 45 54 L55 54 C57 58 61 64 63 75 Z' },
        { ellipse: [50, 54, 13, 4] },
        { circle: [50, 39, 12.5] },
      ],
      lines: [],
    },
    R: {
      body: [
        ...BASE,
        { d: 'M35 75 L38 46 L62 46 L65 75 Z' },
        { rect: [32, 41, 36, 8, 3] },
        { d: 'M31 42 L31 22 Q31 20 33 20 L39 20 Q41 20 41 22 L41 28 L45 28 L45 22 Q45 20 47 20 L53 20 Q55 20 55 22 L55 28 L59 28 L59 22 Q59 20 61 20 L67 20 Q69 20 69 22 L69 42 Z' },
      ],
      lines: ['M39 58 L61 58', 'M33 34 L67 34'],
    },
    N: {
      body: [
        ...BASE,
        { d: 'M37 75 C36 64 40 57 47 51 C42 52 37 55 33 58 C29 61 24 59 23 55 C22 51 25 47 29 43 C34 38 37 33 39 27 C40 23 42 19 44 15 L48 22 C50 19 53 17 57 16 L56 24 C66 30 72 44 69 58 C68 65 66 70 66 75 Z' },
      ],
      lines: [
        'M57 24 C63 34 64 48 60 62',
        'M30 51 L33 52',
      ],
      dots: [[43, 31, 2.8]],
    },
    B: {
      body: [
        ...BASE,
        { d: 'M37 75 C41 66 43 61 44 57 L56 57 C57 61 59 66 63 75 Z' },
        { ellipse: [50, 56, 13, 4] },
        { d: 'M50 19 C62 27 66 40 59 52 L41 52 C34 40 38 27 50 19 Z' },
        { circle: [50, 15, 4.5] },
      ],
      lines: ['M56 30 L47 41'],
    },
    Q: {
      body: [
        ...BASE,
        { d: 'M34 75 C39 64 41 56 42 49 L58 49 C59 56 61 64 66 75 Z' },
        { d: 'M35 50 L28 27 L38 38 L40 19 L47 35 L50 14 L53 35 L60 19 L62 38 L72 27 L65 50 Z' },
        { ellipse: [50, 50, 16, 4.5] },
        { circle: [28, 26, 4] }, { circle: [40, 18, 4] }, { circle: [50, 12, 4] },
        { circle: [60, 18, 4] }, { circle: [72, 26, 4] },
      ],
      lines: ['M38 62 L62 62'],
    },
    K: {
      body: [
        ...BASE,
        { d: 'M35 75 C39 65 41 58 42 51 L58 51 C59 58 61 65 65 75 Z' },
        { d: 'M37 51 C29 43 31 31 41 32 C44 27 56 27 59 32 C69 31 71 43 63 51 Z' },
        { ellipse: [50, 51, 16, 4.5] },
        { rect: [46.5, 7, 7, 22, 2] },
        { rect: [41, 12.5, 18, 7, 2] },
      ],
      lines: ['M38 62 L62 62', 'M50 32 L50 47'],
    },
  };

  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="pg-w" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#eef0f6"/><stop offset="1" stop-color="#c4cbda"/>
    </linearGradient>
    <linearGradient id="pg-b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5b6380"/><stop offset=".45" stop-color="#2c3142"/><stop offset="1" stop-color="#14161e"/>
    </linearGradient>
  </defs></svg>`;

  function shape(s) {
    if (s.d) return `<path d="${s.d}"/>`;
    if (s.rect) { const [x, y, w, h, r] = s.rect; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`; }
    if (s.circle) { const [cx, cy, r] = s.circle; return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`; }
    if (s.ellipse) { const [cx, cy, rx, ry] = s.ellipse; return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`; }
  }

  function svg(type, color) {
    const sp = SHAPES[type];
    const stroke = color === 'w' ? '#1f2433' : '#07080c';
    const detail = color === 'w' ? '#1f2433' : '#9aa3bd';
    return `<svg viewBox="5 4 90 92" class="pc pc-${color}">` +
      `<g fill="url(#pg-${color})" stroke="${stroke}" stroke-width="3" stroke-linejoin="round">${sp.body.map(shape).join('')}</g>` +
      `<g fill="none" stroke="${detail}" stroke-width="2.6" stroke-linecap="round">${sp.lines.map(d => `<path d="${d}"/>`).join('')}</g>` +
      (sp.dots || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${detail}"/>`).join('') +
      `</svg>`;
  }

  function install() {
    if (!document.getElementById('pg-w')) document.body.insertAdjacentHTML('afterbegin', DEFS);
  }

  return { svg, install };
})();
