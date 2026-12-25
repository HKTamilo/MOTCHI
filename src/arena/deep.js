// La tercera dimensión: dibuja la misma pelea en 3D con WebGL. No cambia las reglas.
// Cada dibujo de píxeles se infla hasta volverse un modelo con volumen. El suelo es x/z y la altura es y.
(() => {
  const canvas = document.getElementById('deep');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  const FOG = [0.2, 0.1, 0.38];
  const FAR = 1700;
  let land = null; // el mapa que se está dibujando
  let roof = false; // con tu mascota sobre una torre, los techos también son suelo
  const G = (x, z) => Arena.surface(land, x, z, roof);
  const DOWN = -Math.PI / 2;
  const cam = { yaw: DOWN, intro: 0, base: 0, wide: 0.56, eye: [0, 0, 0], vp: new Float32Array(16), right: [1, 0, 0] };

  // ---------- Programas ----------
  const SOLID_VS = `#version 300 es
    layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec3 aColor;
    uniform mat4 uVP; uniform vec4 uPlace; uniform vec2 uRot; uniform vec3 uEye; uniform vec2 uSquash; uniform vec3 uTilt;
    out vec3 vColor; out float vFog;
    void main() {
      vec3 p = aPos * uPlace.w * vec3(uSquash.x, uSquash.y, uSquash.x);
      p = vec3(p.x, uTilt.z + (p.y - uTilt.z) * uTilt.x - p.z * uTilt.y, (p.y - uTilt.z) * uTilt.y + p.z * uTilt.x); // vuelta de campana
      vec3 m = vec3(aNormal.x, aNormal.y * uTilt.x - aNormal.z * uTilt.y, aNormal.y * uTilt.y + aNormal.z * uTilt.x);
      vec3 w = vec3(p.x * uRot.x + p.z * uRot.y, p.y, -p.x * uRot.y + p.z * uRot.x) + uPlace.xyz;
      vec3 n = normalize(vec3(m.x * uRot.x + m.z * uRot.y, m.y, -m.x * uRot.y + m.z * uRot.x));
      float light = 0.62 + 0.42 * max(dot(n, normalize(vec3(-0.45, 0.8, 0.5))), 0.0) + 0.16 * max(n.y, 0.0);
      float rim = pow(1.0 - max(dot(n, normalize(uEye - w)), 0.0), 3.0); // borde encendido por el cielo
      vColor = aColor * light * mix(vec3(0.92, 0.9, 1.12), vec3(1.1, 1.03, 0.94), clamp(n.y * 0.5 + 0.5, 0.0, 1.0)) + vec3(0.42, 0.3, 0.6) * rim * 0.55;
      vFog = clamp((distance(w, uEye) - 620.0) / ${(FAR - 620).toFixed(1)}, 0.0, 1.0);
      gl_Position = uVP * vec4(w, 1.0);
    }`;
  const SOLID_FS = `#version 300 es
    precision mediump float; in vec3 vColor; in float vFog; uniform vec4 uTint; uniform float uAlpha; uniform vec3 uFogColor; out vec4 o;
    void main() { o = vec4(mix(mix(vColor, uTint.rgb, uTint.a), uFogColor, vFog), uAlpha); }`;
  const TEX_VS = `#version 300 es
    layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in vec4 aColor;
    uniform mat4 uVP; uniform vec3 uEye; out vec2 vUv; out vec4 vColor; out vec3 vAway;
    void main() { vUv = aUv; vColor = aColor; vAway = aPos - uEye; gl_Position = uVP * vec4(aPos, 1.0); }`;
  const TEX_FS = `#version 300 es
    precision highp float; in vec2 vUv; in vec4 vColor; in vec3 vAway; uniform sampler2D uTex; uniform float uMode; uniform vec3 uFogColor; out vec4 o;
    void main() {
      vec4 c = texture(uTex, vUv) * vColor;
      float vFog = clamp((length(vAway) - 620.0) / ${(FAR - 620).toFixed(1)}, 0.0, 1.0);
      if (uMode < 0.5) o = vec4(mix(c.rgb, uFogColor, vFog), 1.0); // suelo y bloques
      else if (uMode < 1.5) o = vec4(c.rgb * c.a * (1.0 - vFog), 1.0); // luces, se suman
      else o = vec4(c.rgb, 1.0); // cielo
    }`;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  // ---------- Modelos ----------
  // Infla una imagen: cada píxel es una columna, más gruesa cuanto más lejos del borde.
  function inflate(img, plain = false, twin = false) {
    const { width: w, height: h } = img;
    const px = img.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 120;
    let left = 0;
    const depth = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y)) { depth[y * w + x] = -1; left++; }
    const cap = plain ? 2 : Math.max(3, Math.round(Math.min(w, h) * 0.3));
    const inner = (x, y, n) => solid(x, y) && (depth[y * w + x] < 0 || depth[y * w + x] >= n);
    for (let n = 1; left && n <= cap; n++) {
      const ring = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (depth[y * w + x] < 0 && !(inner(x - 1, y, n) && inner(x + 1, y, n) && inner(x, y - 1, n) && inner(x, y + 1, n))) ring.push(y * w + x);
      if (n === cap) depth.forEach((d, i) => { if (d < 0) ring.push(i); });
      for (const i of ring) if (depth[i] < 0) { depth[i] = n; left--; }
    }
    const thick = (x, y) => (solid(x, y) ? Math.sqrt(depth[y * w + x] / cap) * cap * 0.72 + 0.4 : 0);
    // La espalda no lleva cara: cada fila usa su color más común.
    const back = [];
    for (let y = 0; y < h; y++) {
      const count = {};
      for (let x = 0; x < w; x++) if (solid(x, y) && depth[y * w + x] > 1) { const i = (y * w + x) * 4; const k = `${px[i]},${px[i + 1]},${px[i + 2]}`; count[k] = (count[k] || 0) + 1; }
      const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      back.push(top ? top[0].split(',').map(Number) : null);
    }
    // El contorno negro, visto de lado, taparía todo: toma el color de su vecino, más oscuro.
    const rim = (x, y, i) => {
      if (px[i] + px[i + 1] + px[i + 2] > 170 || depth[y * w + x] > 1) return [px[i], px[i + 1], px[i + 2]];
      const sum = [0, 0, 0];
      let n = 0;
      for (let r = 1; r < 3 && !n; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        if (!solid(x + a, y + b)) continue;
        const j = ((y + b) * w + x + a) * 4;
        if (px[j] + px[j + 1] + px[j + 2] <= 170) continue;
        for (let k = 0; k < 3; k++) sum[k] += px[j + k];
        n++;
      }
      return n ? sum.map((v) => Math.round((v / n) * 0.55)) : [px[i], px[i + 1], px[i + 2]];
    };
    const verts = [];
    const quad = (pts, n, c) => { const len = Math.hypot(...n) || 1; for (const p of pts) verts.push([...p, ...n.map((v) => Math.round((v / len) * 127)), ...c]); };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!solid(x, y)) continue;
        const i = (y * w + x) * 4;
        const c = rim(x, y, i);
        const b = !twin && depth[y * w + x] > 1 && back[y] ? back[y] : c;
        const t = thick(x, y);
        const [x0, x1, y0, y1] = [x - w / 2, x + 1 - w / 2, h - y - 1, h - y];
        const [nx, ny] = [thick(x - 1, y) - thick(x + 1, y), thick(x, y + 1) - thick(x, y - 1)];
        quad([[x0, y0, t], [x1, y0, t], [x1, y1, t], [x0, y1, t]], [nx, ny, 2], c);
        quad([[x1, y0, -t], [x0, y0, -t], [x0, y1, -t], [x1, y1, -t]], [nx, ny, -2], b);
        for (const [dx, dy, ax, ay, bx, by] of [[-1, 0, x0, y0, x0, y1], [1, 0, x1, y1, x1, y0], [0, -1, x0, y1, x1, y1], [0, 1, x1, y0, x0, y0]]) {
          const o = thick(x + dx, y + dy);
          if (o >= t) continue;
          const n = [dx, -dy, 0];
          if (!o) quad([[ax, ay, -t], [ax, ay, t], [bx, by, t], [bx, by, -t]], n, c);
          else { quad([[ax, ay, o], [ax, ay, t], [bx, by, t], [bx, by, o]], n, c); quad([[ax, ay, -t], [ax, ay, -o], [bx, by, -o], [bx, by, -t]], n, b); }
        }
      }
    }
    return mesh(verts, w, h);
  }
  function mesh(verts, w, h) {
    const data = new DataView(new ArrayBuffer(verts.length * 20));
    verts.forEach((v, i) => {
      for (let k = 0; k < 3; k++) { data.setFloat32(i * 20 + k * 4, v[k], true); data.setInt8(i * 20 + 12 + k, v[3 + k]); data.setUint8(i * 20 + 16 + k, v[6 + k]); }
    });
    const n = (verts.length / 4) * 6;
    const index = new Uint32Array(n);
    for (let q = 0, i = 0; i < n; q += 4) for (const k of [0, 1, 2, 0, 2, 3]) index[i++] = q + k;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = [gl.createBuffer(), gl.createBuffer()];
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
    gl.bufferData(gl.ARRAY_BUFFER, data.buffer, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    for (const [k, size, type, norm, at] of [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 3, gl.UNSIGNED_BYTE, true, 16]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, size, type, norm, 20, at); }
    gl.bindVertexArray(null);
    return { vao, n, w, h, buffers };
  }
  const models = new WeakMap(); // una vez por dibujo: los lienzos ya vienen guardados
  const modelOf = (img, twin) => { let m = models.get(img); if (!m) models.set(img, (m = inflate(img, false, twin))); return m; };

  // La mascota cambia de pose: un modelo por cada pose distinta.
  const poses = new Map();
  const stage = Object.assign(document.createElement('canvas'), { width: 40, height: 40 });
  const stageCtx = stage.getContext('2d', { willReadFrequently: true });
  function petModel(options) {
    stageCtx.clearRect(0, 0, 40, 40);
    Art.drawPet(stageCtx, 4, 6, { ...options, wear: null, hat: options.wear?.cabeza ? null : options.hat }); // la ropa va aparte
    const data = stageCtx.getImageData(0, 0, 40, 40).data;
    let key = 7;
    for (let i = 0; i < data.length; i += 4) key = (Math.imul(key, 31) + (data[i] << 16) + (data[i + 1] << 8) + data[i + 2] + data[i + 3] * 7) | 0;
    let m = poses.get(key);
    if (!m) {
      if (poses.size > 80) { for (const old of poses.values()) { gl.deleteVertexArray(old.vao); old.buffers.forEach((b) => gl.deleteBuffer(b)); } poses.clear(); }
      m = inflate(stage);
      let low = 39; // los pies tocan el suelo
      while (low > 0 && !data.subarray(low * 160, low * 160 + 160).some((v, i) => i % 4 === 3 && v > 120)) low--;
      m.sink = 39 - low;
      poses.set(key, m);
    }
    return m;
  }

  // ---------- Texturas y cuadros sueltos ----------
  function texture(img, repeat = false) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (repeat) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, repeat ? gl.NEAREST_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, repeat ? gl.NEAREST : gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return t;
  }
  const paint = (w, h, fn) => { const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }); fn(cv.getContext('2d', { willReadFrequently: true })); return cv; };
  const soft = (inner) => paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of inner) g.addColorStop(k, `rgba(255,255,255,${a})`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

  function skyArt() {
    return paint(1024, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      for (const [k, color] of [[0, '#0b0626'], [0.4, '#23124f'], [0.72, '#7a2f7d'], [0.88, '#ff7a6a'], [0.95, '#ffc06a'], [1, '#331a61']]) g.addColorStop(k, color);
      c.fillStyle = g; c.fillRect(0, 0, 1024, 256);
      const box = (color, ...r) => { c.fillStyle = color; c.fillRect(...r.map(Math.round)); };
      for (let i = 0; i < 260; i++) { const s = i % 9 ? 1 : 2; box(i % 5 ? '#ffffff' : '#9fd8ff', (i * 397) % 1024, (i * i * 13 + i * 71) % 150, s, s); }
      const disc = (x, y, r, colors) => { for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) if (i * i + j * j <= r * r) box(colors[Math.max(0, Math.min(colors.length - 1, Math.floor(((i + j) / r / 2.4 + 0.5) * colors.length)))], x + i, y + j, 2, 2); };
      disc(230, 92, 38, ['#ffe0a8', '#ff9e6a', '#d2557c', '#7a2f7d']);
      for (let i = -66; i <= 66; i += 2) { const y = 92 + i * 0.28; if (Math.abs(i) > 34 || i % 4) box('#ffe9c4', 230 + i, y, 2, 3); }
      disc(760, 60, 18, ['#d8f0ff', '#8fb8e8', '#4a5fb0']);
      for (const [x, y, w] of [[90, 176, 70], [420, 150, 96], [590, 184, 60], [860, 164, 84]]) { // islas que flotan
        for (let k = 0; k < w / 3; k++) box(k < 3 ? '#4a2a7c' : '#2a1552', x + k * 1.5, y + k * 2, w - k * 3, 2);
        box('#7af0ff', x, y - 2, w, 2); for (let k = 0; k < 4; k++) box('#3a2068', x + 8 + k * (w / 5), y - 10 - ((k * 7) % 13), 7, 8 + ((k * 7) % 13));
      }
    });
  }
  function wallArt() { // paneles de los bloques
    return paint(64, 64, (c) => {
      const box = (color, ...r) => { c.fillStyle = color; c.fillRect(...r); };
      box('#d8d0f0', 0, 0, 64, 64); box('#ffffff', 0, 0, 64, 3); box('#a89cd0', 0, 60, 64, 4); box('#a89cd0', 0, 30, 64, 2); box('#ffffff', 0, 32, 64, 1);
      for (const x of [0, 32]) { box('#a89cd0', x, 0, 2, 64); for (const y of [10, 42]) { box('#8d80bd', x + 9, y, 15, 11); box('#c5bae6', x + 9, y + 10, 15, 1); } }
    });
  }

  let layout; let solid; let flat; let tex; let batchVao; let batchBuffer; let cube;
  function setup() {
    solid = program(SOLID_VS, SOLID_FS);
    flat = program(TEX_VS, TEX_FS);
    tex = {
      ground: texture(Sprites.ground('abismo'), true), wall: texture(wallArt(), true), sky: texture(skyArt()),
      glow: texture(soft([[0, 1], [0.3, 0.45], [1, 0]])), ring: texture(soft([[0, 0], [0.7, 0.05], [0.86, 0.9], [0.93, 0.9], [1, 0]])), white: texture(paint(2, 2, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); })),
      shade: null,
    };
    layout = () => { for (const [k, size, at] of [[0, 3, 0], [1, 2, 12], [2, 4, 20]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, size, gl.FLOAT, false, 36, at); } };
    [batchVao, batchBuffer] = [gl.createVertexArray(), gl.createBuffer()];
    gl.bindVertexArray(batchVao); gl.bindBuffer(gl.ARRAY_BUFFER, batchBuffer); layout();
    gl.bindVertexArray(null);
    cube = inflate(paint(2, 2, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); }), true);
  }
  let ok = false;
  if (gl) try { setup(); ok = true; } catch (e) { console.warn('Sin 3D:', e.message); }
  canvas.addEventListener('webglcontextlost', () => { ok = false; }); // sigue en 2D

  const batches = { glow: [], ring: [], white: [] };
  const rgb = (c) => { if (Array.isArray(c)) return c; if (c[0] === '#') return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return c.split(',').map((v) => v / 255); };
  function quad(list, a, b, c, d, color, alpha, uv = [0, 0, 1, 1]) {
    const v = (p, u, w) => list.push(p[0], p[1], p[2], u, w, color[0], color[1], color[2], alpha);
    v(a, uv[0], uv[3]); v(b, uv[2], uv[3]); v(c, uv[2], uv[1]); v(a, uv[0], uv[3]); v(c, uv[2], uv[1]); v(d, uv[0], uv[1]);
  }
  // Luz redonda que siempre mira a la cámara.
  function glow(x, y, z, r, color, alpha = 1) {
    const [rx, , rz] = cam.right;
    const u = cam.up;
    y += G(x, z);
    const at = (i, j) => [x + rx * r * i + u[0] * r * j, y + u[1] * r * j, z + rz * r * i + u[2] * r * j];
    quad(batches.glow, at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), rgb(color), alpha);
  }
  // Mancha pegada al terreno: se dobla con las cuestas.
  function drape(list, x, z, r, color, alpha, y = 1.6) {
    const n = r > 60 ? 8 : r > 14 ? 4 : 2;
    const at = (i, j) => { const [a, b] = [x - r + (2 * r * i) / n, z - r + (2 * r * j) / n]; return [a, G(a, b) + y, b]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) quad(list, at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), color, alpha, [i / n, j / n, (i + 1) / n, (j + 1) / n]);
  }
  const onFloor = (kind, x, z, r, color, alpha, y) => drape(batches[kind], x, z, r, rgb(color), alpha, y);
  // Trazo con grosor entre dos puntos, de cara a la cámara.
  function beam(a, b, width, color, alpha = 1) {
    a = [a[0], a[1] + G(a[0], a[2]), a[2]];
    const [ga, gb] = [a[1], G(b[0], b[2])];
    b = [b[0], b[1] + (roof && Math.abs(gb - ga) > 120 ? ga : gb), b[2]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e = [cam.eye[0] - a[0], cam.eye[1] - a[1], cam.eye[2] - a[2]];
    let n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    const len = Math.hypot(...n) || 1;
    n = n.map((v) => (v / len) * width);
    quad(batches.white, a.map((v, i) => v - n[i]), a.map((v, i) => v + n[i]), b.map((v, i) => v + n[i]), b.map((v, i) => v - n[i]), rgb(color), alpha);
  }

  // El mundo se arma por trozos a medida que te acercas: suelo, bloques, árboles y cristales.
  const pieces = new Map();
  let piecesOf = null;
  function buildPiece(map, c) {
    const floor = [];
    const walls = [];
    const cell = Land.CELL;
    const at = (i, j) => [i * cell, Land.height(map, i, j), j * cell];
    const tri = (...p) => { // cada triángulo con su propia luz: aspecto de papel doblado
      const [u, v] = [1, 2].map((k) => p[k].map((n, i) => n - p[0][i]));
      const n = norm(cross(u, v));
      const steep = 1 - Math.abs(n[1]);
      const high = Math.min(1, (p[0][1] + p[1][1] + p[2][1]) / 3 / 290);
      const light = 0.55 + 0.75 * Math.max(0, dot(n, SUN));
      const tone = high < 0.5 ? mix([0.62, 0.85, 1.35], [1, 1, 1.05], high * 2) : mix([1, 1, 1.05], [2, 1.15, 1.15], high * 2 - 1);
      const patch = 0.93 + 0.14 * (((Math.round(p[0][0]) * 7 + Math.round(p[0][2]) * 13) / cell % 5 + 5) % 5) / 5; // manchas suaves
      const k = mix(tone, [1.9, 0.75, 1.5], Math.min(1, steep * 2.2)).map((q) => q * light * patch);
      for (const q of p) floor.push(...q, q[0] / 160, q[2] / 160, ...k, 1);
    };
    const [i0, j0, side] = [Math.round(c.x / cell), Math.round(c.y / cell), map.size / cell];
    for (let j = j0; j < j0 + side; j++) for (let i = i0; i < i0 + side; i++) { tri(at(i, j), at(i, j + 1), at(i + 1, j)); tri(at(i + 1, j + 1), at(i + 1, j), at(i, j + 1)); }
    const TONES = [[0.62, 0.42, 0.95], [0.36, 0.55, 0.95], [0.9, 0.42, 0.66]];
    for (const b of [...c.blocks, ...c.low]) {
      const color = b.jump ? [0.35, 0.95, 0.9] : TONES[b.look]; // las plataformas a las que se salta son celestes
      const k = (n) => color.map((v) => v * n);
      const [x0, x1, z0, z1, t] = [b.x, b.x + b.w, b.y, b.y + b.h, b.top];
      const lo = t - 520;
      const uv = (len) => [0, 0, len / 40, 13];
      quad(walls, [x0, lo, z1], [x1, lo, z1], [x1, t, z1], [x0, t, z1], k(0.8), 1, uv(b.w));
      quad(walls, [x1, lo, z0], [x0, lo, z0], [x0, t, z0], [x1, t, z0], k(0.5), 1, uv(b.w));
      quad(walls, [x1, lo, z1], [x1, lo, z0], [x1, t, z0], [x1, t, z1], k(0.62), 1, uv(b.h));
      quad(walls, [x0, lo, z0], [x0, lo, z1], [x0, t, z1], [x0, t, z0], k(0.7), 1, uv(b.h));
      quad(walls, [x0, t, z1], [x1, t, z1], [x1, t, z0], [x0, t, z0], k(1.15), 1, [0, 0, b.w / 40, b.h / 40]);
      const e = 3; // filo luminoso arriba: se lee bien la altura
      const hot = b.jump ? [0.9, 1.6, 1.5] : [1.5, 1.2, 1.7];
      for (const [a, d, o] of [[[x0, z1], [x1, z1], [0, 0.4]], [[x1, z0], [x0, z0], [0, -0.4]], [[x1, z1], [x1, z0], [0.4, 0]], [[x0, z0], [x0, z1], [-0.4, 0]]]) quad(walls, [a[0] + o[0], t - e, a[1] + o[1]], [d[0] + o[0], t - e, d[1] + o[1]], [d[0] + o[0], t, d[1] + o[1]], [a[0] + o[0], t, a[1] + o[1]], hot, 1, PLAIN);
    }
    // Adornos: no estorban el paso.
    let seed = Math.floor(c.r[4] * 2 ** 31) || 1;
    const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const free = (x, y) => ![...c.blocks, ...c.low].some((b) => x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 14);
    const cone = (x, z, y, wide, tall, sides, color, turn) => {
      for (let i = 0; i < sides; i++) {
        const [a, b] = [i, i + 1].map((n) => turn - (n / sides) * Math.PI * 2);
        const n = norm([Math.cos((a + b) / 2), wide / tall, Math.sin((a + b) / 2)]);
        const k = color.map((v) => v * (0.5 + 0.75 * Math.max(0, dot(n, SUN))));
        for (const q of [[x + Math.cos(a) * wide, y, z + Math.sin(a) * wide], [x + Math.cos(b) * wide, y, z + Math.sin(b) * wide], [x, y + tall, z]]) walls.push(...q, 0.3, 0.02, ...k, 1);
      }
    };
    const LEAF = [[0.15, 0.85, 0.75], [0.95, 0.35, 0.65], [0.55, 0.35, 0.95], [0.3, 0.65, 1]][Math.floor(c.r[3] * 4)]; // cada barrio con su color
    for (let i = 0; i < 74; i++) {
      const [x, z, k, turn] = [c.x + rnd() * map.size, c.y + rnd() * map.size, rnd(), rnd() * 6];
      if (!free(x, z)) continue;
      const y = G0(map, x, z) - 2;
      if (i < 9) { const s = 0.75 + k * 0.6; cone(x, z, y, 3.4 * s, 30 * s, 4, [0.5, 0.3, 0.35], turn); cone(x, z, y + 13 * s, 15 * s, 22 * s, 6, LEAF, turn); cone(x, z, y + 26 * s, 11 * s, 20 * s, 6, LEAF.map((v) => v * 1.25), turn + 0.5); } // pino
      else if (i < 18) for (let n = 0; n < 3; n++) cone(x + Math.cos(turn + n * 2) * n * 4, z + Math.sin(turn + n * 2) * n * 4, y, 4.6 - n, 22 + k * 16 - n * 8, 4, [0.55, 1.35, 1.6], turn + n); // cristal
      else for (let n = 0; n < 3; n++) cone(x + (n - 1) * 3, z + ((n * 7) % 3) * 2, y, 1.4, 7 + k * 6 - n, 3, LEAF.map((v) => v * 0.95 + 0.1), turn + n); // pasto
    }
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    layout();
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(floor.concat(walls)), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, buffer, floor: floor.length / 9, rest: walls.length / 9, x: c.x + map.size / 2, y: c.y + map.size / 2 };
  }
  const PLAIN = [0.3, 0.02, 0.3, 0.02]; // el blanco de la textura de muros
  const G0 = (map, x, z) => Land.ground(map, x, z);
  // Lo cercano se arma al llegar; lo demás, de a un trozo por cuadro y siempre antes de que se vea.
  function world(map) {
    if (piecesOf !== map) { for (const p of pieces.values()) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.buffer); } pieces.clear(); piecesOf = map; }
    const [cx, cy] = map.at.split(',').map(Number);
    const missing = (n) => Land.around(map, cx, cy, n).filter((c) => !pieces.has(c.key));
    const now = pieces.size ? missing(1) : missing(2);
    if (!now.length) now.push(...missing(2).slice(0, 1));
    if (!now.length) now.push(...missing(3).slice(0, 1));
    for (const c of now) pieces.set(c.key, buildPiece(map, c));
    if (pieces.size > 130) for (const [key, p] of pieces) if (Math.hypot(p.x - cam.eye[0], p.y - cam.eye[2]) > 3600) { gl.deleteVertexArray(p.vao); gl.deleteBuffer(p.buffer); pieces.delete(key); }
  }
  const SUN = norm3([-0.55, 0.7, 0.45]);
  function norm3(v) { const l = Math.hypot(...v); return v.map((n) => n / l); }
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const STATUES = ['disco', 'misil', 'laser', 'torre', 'dado', 'torreta']; // armas gigantes sobre algunas torres

  // ---------- Cámara ----------
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((n) => n / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ease = (k) => 1 - (1 - k) ** (cam.dt * 60);
  function aim(hero, map, jolt) {
    const [fx, fz] = [Math.cos(cam.yaw), Math.sin(cam.yaw)];
    const t = cam.intro * cam.intro * (3 - 2 * cam.intro); // 1 = desde arriba, 0 = detrás de la mascota
    let back = 168 - 158 * t;
    const high = 122 + 270 * t;
    const on = G(hero.x, hero.y) + (hero.z || 0) - Math.min((hero.z || 0) * 0.45, 34);
    cam.base = cam.back === undefined ? on : cam.base + (on - cam.base) * ease(0.12);
    cam.wide += (0.56 + (hero.hop || 0) * 0.22 - cam.wide) * ease(0.06); // más velocidad, más campo de visión
    if (t < 0.5) { // que ningún bloque tape a la mascota
      for (let d = 20; d < back; d += 8) {
        const [x, z, y] = [hero.x - fx * d, hero.y - fz * d, cam.base + 14 + (high - 14) * (d / 168)];
        if (map.blocks.some((b) => x > b.x - 6 && x < b.x + b.w + 6 && z > b.y - 6 && z < b.y + b.h + 6 && y < b.top + 6)) { back = Math.max(26, d - 8); break; }
      }
    }
    cam.back = cam.back === undefined || t > 0 ? back : cam.back + (back - cam.back) * ease(back < cam.back ? 0.35 : 0.06);
    const eye = [hero.x - fx * cam.back + jolt(), cam.base + high + (1 - cam.back / 168) * 30 * (1 - t), hero.y - fz * cam.back + jolt()];
    eye[1] = Math.max(eye[1], G(eye[0], eye[2]) + 34);
    const target = [hero.x + fx * 58 * (1 - t), cam.base + 20, hero.y + fz * 58 * (1 - t)];
    const z = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const x = norm(cross([0, 1, 0], z));
    const y = cross(z, x);
    const aspect = canvas.width / canvas.height;
    const f = 1 / Math.tan(cam.wide);
    const [near, far] = [6, 4200];
    const P = [f / aspect, f, (far + near) / (near - far), (2 * far * near) / (near - far)];
    const view = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2], -dot(x, eye), -dot(y, eye), -dot(z, eye)];
    for (let c = 0; c < 4; c++) {
      const [vx, vy, vz] = view.slice(c * 3, c * 3 + 3);
      cam.vp[c * 4] = vx * P[0];
      cam.vp[c * 4 + 1] = vy * P[1];
      cam.vp[c * 4 + 2] = vz * P[2] + (c === 3 ? P[3] : 0);
      cam.vp[c * 4 + 3] = -vz;
    }
    Object.assign(cam, { eye, right: x, up: y });
  }
  // De un punto del mundo a la pantalla (0 a 1), o null si quedó atrás.
  function project(x, y, h) {
    h += G(x, y);
    const m = cam.vp;
    const w = m[3] * x + m[7] * h + m[11] * y + m[15];
    if (w < 6) return null;
    return [((m[0] * x + m[4] * h + m[8] * y + m[12]) / w + 1) / 2, (1 - (m[1] * x + m[5] * h + m[9] * y + m[13]) / w) / 2, w];
  }

  // ---------- Dibujo ----------
  // face: hacia dónde mira el frente del modelo, como vector en el suelo.
  function put(m, x, y, h, { face = [0, 1], scale = 1, tint = null, squash = [1, 1], tilt = 0 } = {}) {
    gl.uniform4f(solid.u.uPlace, x, h + G(x, y) - (m.sink || 0) * scale, y, scale);
    gl.uniform2f(solid.u.uRot, face[1], face[0]);
    gl.uniform3f(solid.u.uTilt, Math.cos(tilt), Math.sin(tilt), tilt ? (m.h * scale) / 2 : 0);
    gl.uniform2f(solid.u.uSquash, squash[0], squash[1]);
    gl.uniform4f(solid.u.uTint, ...(tint || [0, 0, 0, 0]));
    gl.bindVertexArray(m.vao);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
  }
  const pace = { q: 1, sum: 0, n: 0 };
  const heading = (dx, dy) => { const d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };

  // scene: { run, fx, flashing, aims, kick, pet: opciones de Art.drawPet, stats, shake }
  function draw(scene, now) {
    const { run, fx, flashing } = scene;
    const h = run.hero;
    cam.dt = Math.min(0.1, Math.max(0.001, (now - (cam.last ?? now - 16)) / 1000));
    cam.last = now;
    // Parte a resolución completa; si el equipo no llega a 50 cuadros por segundo, baja de a poco.
    if (cam.dt < 0.09) { pace.sum += cam.dt; pace.n += 1; }
    if (pace.n >= 50) { if (pace.sum / pace.n > 0.0205 && pace.q > 0.5) pace.q = Math.max(0.5, pace.q * 0.84); pace.sum = pace.n = 0; }
    const sharp = Math.min(devicePixelRatio || 1, 1.5) * pace.q;
    const [cw, ch] = [Math.max(320, Math.round(innerWidth * sharp)), Math.max(200, Math.round(innerHeight * sharp))];
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    land = run.map;
    roof = !!h.roof;
    if (piecesOf !== run.map) cam.back = undefined;
    world(run.map);
    aim(h, run.map, scene.shake > 0 ? () => (Math.random() - 0.5) * 9 * Math.min(1, scene.shake * 3) : () => 0);
    for (const k in batches) batches[k].length = 0;
    const toCam = heading(cam.eye[0] - h.x, cam.eye[2] - h.y);
    const forward = [Math.cos(cam.yaw), Math.sin(cam.yaw)];
    const inView = (o) => { const [dx, dy] = [o.x - cam.eye[0], o.y - cam.eye[2]]; return dx * dx + dy * dy < FAR * FAR && (cam.intro > 0 || dx * forward[0] + dy * forward[1] > -60); };

    gl.viewport(0, 0, cw, ch);
    gl.clearColor(...FOG, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);

    // Cielo: un cilindro alrededor de la cámara
    gl.useProgram(flat.p);
    gl.uniformMatrix4fv(flat.u.uVP, false, cam.vp);
    gl.uniform3f(flat.u.uEye, ...cam.eye);
    gl.uniform3f(flat.u.uFogColor, ...FOG);
    gl.disable(gl.DEPTH_TEST);
    const sky = [];
    for (let i = 0; i < 32; i++) { const at = (k) => [cam.eye[0] + Math.cos((k / 32) * Math.PI * 2) * 2000, cam.eye[2] + Math.sin((k / 32) * Math.PI * 2) * 2000]; const [a, b] = [at(i), at(i + 1)]; quad(sky, [a[0], cam.eye[1] - 230, a[1]], [b[0], cam.eye[1] - 230, b[1]], [b[0], cam.eye[1] + 1500, b[1]], [a[0], cam.eye[1] + 1500, a[1]], [1, 1, 1], 1, [i / 32, 0, (i + 1) / 32, 1]); }
    flush(sky, tex.sky, 2);
    gl.enable(gl.DEPTH_TEST);

    gl.uniform1f(flat.u.uMode, 0);
    const shown = [...pieces.values()].filter((p) => { const [dx, dy] = [p.x - cam.eye[0], p.y - cam.eye[2]]; return dx * dx + dy * dy < (FAR + 570) ** 2 && (cam.intro > 0 || dx * forward[0] + dy * forward[1] > -640); });
    gl.bindTexture(gl.TEXTURE_2D, tex.ground);
    gl.enable(gl.POLYGON_OFFSET_FILL); // lo pegado al suelo queda siempre encima
    gl.polygonOffset(1.5, 4);
    for (const p of shown) { gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, 0, p.floor); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindTexture(gl.TEXTURE_2D, tex.wall);
    for (const p of shown) { gl.bindVertexArray(p.vao); gl.drawArrays(gl.TRIANGLES, p.floor, p.rest); }

    // Modelos
    gl.useProgram(solid.p);
    gl.uniformMatrix4fv(solid.u.uVP, false, cam.vp);
    gl.uniform3f(solid.u.uEye, ...cam.eye);
    gl.uniform3f(solid.u.uFogColor, ...FOG);
    gl.uniform1f(solid.u.uAlpha, 1);
    const shadows = [[h.x, h.y, 12]];
    const spin = [Math.sin(now / 320), Math.cos(now / 320)];
    run.map.blocks.forEach((b) => {
      if (!b.statue) return;
      const i = b.statue;
      const o = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      if (inView(o)) put(modelOf(Arsenal.get(STATUES[i - 1])), o.x, o.y, b.top - G(o.x, o.y), { scale: 4, face: [Math.sin(now / 2600 + i), Math.cos(now / 2600 + i)] });
    });
    for (const c of run.loot) if (inView(c)) put(modelOf(Sprites.sprite('moneda')), c.x, c.y, 5 + Math.sin(now / 200 + c.x) * 2, { face: spin, scale: 1.5 });
    for (const c of run.chests) if (inView(c)) { put(modelOf(Sprites.sprite('cofre')), c.x, c.y, 0, { face: heading(h.x - c.x, h.y - c.y), scale: 1.7 }); pillar(c, '#ffd04a', 0.5); }
    for (const m of run.mines) if (inView(m)) { put(modelOf(Arsenal.get('mina', Math.floor(now / 260))), m.x, m.y, 1, { scale: 0.8, face: toCam }); glow(m.x, 9, m.y, 15, Arsenal.GLOW.mina, 0.5 + 0.3 * Math.sin(now / 150 + m.x)); }
    for (const t of run.turrets) if (inView(t) && (t.life > 1.5 || Math.floor(now / 120) % 2)) { const a = t.a || 0; put(modelOf(Arsenal.get('torreta')), t.x, t.y, 0, { face: [-Math.sin(a), Math.cos(a)], scale: 1.2 }); shadows.push([t.x, t.y, 12]); }
    const ghosts = [];
    // Los que quedan entre la cámara y tu mascota se ven transparentes.
    const inFront = (f) => { const [dx, dy] = [f.x - h.x, f.y - h.y]; const along = dx * toCam[0] + dy * toCam[1]; return along > 0 && Math.abs(dx * toCam[1] - dy * toCam[0]) < 16 + f.r; };
    for (const f of run.foes) if (inView(f)) { if (f.ghost || Math.hypot(f.x - cam.eye[0], f.y - cam.eye[2]) < 90 + f.r || inFront(f)) ghosts.push(f); else foe(f, scene, now); /* los pegados a la cámara no tapan */ shadows.push([f.x, f.y, f.r * 1.3]); }

    // Cosas para pillar
    for (const d of run.drops) if (inView(d)) {
      put(modelOf(Arsenal.get(d.id, Math.floor(now / 160))), d.x, d.y, 10 + Math.sin(now / 260 + d.x) * 4, { face: spin, scale: 1.35 });
      pillar(d, Arsenal.GLOW[d.id], 0.55);
      glow(d.x, 22, d.y, 30, Arsenal.GLOW[d.id], 0.45);
    }
    for (const c of run.clothes || []) if (inView(c)) {
      const { color } = Wear.RARITY[Wear.ITEMS[c.id].rarity];
      put(modelOf(Wardrobe.get(c.id), true), c.x, c.y, 8 + Math.sin(now / 240) * 4, { face: spin, scale: 1.1 });
      pillar(c, color, 0.9);
      glow(c.x, 24, c.y, 44, color, 0.6);
    }
    for (const e of fx) if ((e.t === 'corpse' || e.t === 'duck') && inView(e)) {
      if (e.t === 'duck') { const k = e.age / e.life; put(modelOf(Wardrobe.get('pato'), true), e.x, e.y, Math.max(0, 1 - k * 2.4) * 300 - 6, { face: toCam, scale: 2.6 * (k > 0.8 ? (1 - k) * 5 : 1), squash: k > 0.42 ? [1 + 0.35 * Math.max(0, 0.7 - k), 1 - 0.9 * Math.max(0, 0.7 - k)] : [1, 1] }); continue; }
      const { age } = e; // sale volando y dando vueltas
      const [x, y] = [e.x + e.vx * age * 1.5, e.y + e.vy * age * 1.5];
      put(modelOf(Villains.get(e.id).img), x, y, Math.max(-4, 6 + e.up * 1.3 * age - 430 * age * age), { face: heading(-e.vx, -e.vy), scale: 1.05 * (1 - 0.55 * (age / e.life) ** 2), tilt: e.spin * age, tint: [1, 0.5, 0.4, 0.3] });
    }
    const ride = run.gear.time;
    // Tu mascota y sus armas
    if (!(h.safe > 0 && Math.floor(now / 70) % 2 && run.clock > 1)) {
      const m = petModel(scene.pet);
      const stretch = h.vz ? Math.max(-0.12, Math.min(0.2, h.vz / 700)) : 0;
      const lift = (h.z || 0) + (ride.patineta ? 8 : ride.resortes ? 9 : 0);
      const pose = { face: scene.look, scale: 1.05, squash: [1 - stretch * 0.6, 1 + stretch] };
      gl.depthFunc(gl.GREATER); // su silueta se ve aunque algo la tape
      gl.depthMask(false);
      put(m, h.x, h.y, lift, { ...pose, tint: [0.45, 0.95, 1, 0.75] });
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      put(m, h.x, h.y, lift, pose);
      const [fx3, fy3] = scene.look;
      for (const part of Wardrobe.parts(scene.pet)) { // cada prenda es su propio modelo: la capa atrás, los lentes adelante
        const wearing = (ahead) => { const [x, z] = [h.x + fx3 * ahead, h.y + fy3 * ahead]; put(modelOf(part.img, true), x, z, lift + G(h.x, h.y) - G(x, z) + part.y * 1.05 * (1 + stretch), { ...pose, scale: 1.05 * part.size }); };
        wearing({ cabeza: 0, cara: 6.4, cuello: 5.6, espalda: -8.5 }[part.slot]);
        if (part.wrap) wearing(-5.6);
      }
    }
    { // lo que llevas puesto, pegado a tu mascota
      const [lx, ly] = scene.look;
      const at = (ahead, side) => [h.x + lx * ahead - ly * side, h.y + ly * ahead + lx * side];
      const wear = (id, ahead, side, y, face, scale) => { const [x, z] = at(ahead, side); put(modelOf(Arsenal.get(id, Math.floor(now / 70))), x, z, y + G(h.x, h.y) + (h.z || 0) - G(x, z), { face, scale }); return [x, z]; };
      if (ride.patineta) { wear('patineta', 0, 0, -3, [-ly, lx], 1.25); if (h.moving) for (const side of [-5, 5]) { const [x, z] = at(-16, side); glow(x, 4 + (h.z || 0), z, 9 + Math.random() * 5, '120,240,255', 0.8); } }
      if (ride.resortes && !ride.patineta) wear('resortes', 0, 0, -2, [lx, ly], 0.85);
      if (ride.cohete) {
        wear('cohete', -13, 0, 8, [lx, ly], 0.95);
        if (h.jet) for (const side of [-6, 6]) for (let i = 0; i < 4; i++) { const [x, z] = at(-13, side); glow(x, (h.z || 0) + 6 - i * 8, z, 11 - i * 2 + Math.random() * 4, i ? '255,130,40' : '255,235,150', 0.9); }
      }
      if (run.gear.gun) { // apunta adonde mira la cámara
        const [cx, cy] = forward;
        const [x, z] = [h.x - cy * 17 + cx * 7, h.y + cx * 17 + cy * 7];
        put(modelOf(Arsenal.get(run.gear.gun.id, Math.floor(now / 60))), x - cx * scene.recoil * 7, z - cy * scene.recoil * 7, 9 + G(h.x, h.y) + (h.z || 0) - G(x, z), { face: [-cy, cx], scale: 1.05 });
        if (scene.recoil > 0.5) glow(x + cx * 17, 19 + G(h.x, h.y) + (h.z || 0) - G(x + cx * 17, z + cy * 17), z + cy * 17, 20, Arsenal.GLOW[run.gear.gun.id], 1);
      }
    }
    run.weapons.forEach((w, i) => {
      const base = Arena.WEAPONS[w.id];
      const p = Arena.hold(run, i);
      const free = !['shot', 'whip', 'chain'].includes(base.kind);
      const a = scene.aims[i] ?? 0;
      const back = (scene.kick[i] || 0) * 6;
      const [px, py] = [h.x + (p.x - h.x) * 1.05, h.y + (p.y + 5 - h.y) * 1.3];
      const y = 15 + G(h.x, h.y) + (h.z || 0) - G(px, py) + Math.sin(now / 260 + i) * 1.5;
      put(modelOf(Arsenal.get(w.id, Math.floor(now / 110))), px - Math.cos(a) * back, py - Math.sin(a) * back, y - 6, { face: free ? toCam : [-Math.sin(a), Math.cos(a)], scale: 0.62 });
      Arena.runesOf(w).forEach((id) => glow(px, y, py, 13, Runes.color(id), 0.45));
      if (base.kind === 'orbit') for (const o of Arena.orbs(run, i, scene.stats)) { put(modelOf(Arsenal.get('escudo')), o.x, o.y, 6, { face: heading(o.x - h.x, o.y - h.y), scale: 0.8 }); glow(o.x, 14, o.y, 18, Arsenal.GLOW.escudo, 0.6); }
    });
    for (const p of run.shots) if (inView(p)) shot(p, now);
    for (const e of fx) {
      if (e.t !== 'bit' || !inView(e)) continue;
      const [vx, vy, t] = [e.vx, e.vy, e.age];
      put(cube, e.x + vx * t, e.y + vy * t, Math.max(0, 12 + 90 * t - 420 * t * t), { scale: 2.4 * (1 - t / e.life) + 0.6, tint: [...rgb(e.goo), 1], face: spin });
    }
    if (ghosts.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(solid.u.uAlpha, 0.24); for (const f of ghosts) foe(f, scene, now); }

    // Sombras y luces, encima de todo lo sólido
    gl.useProgram(flat.p);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    const dark = [];
    for (const [x, y, r] of shadows) drape(dark, x, y, r, [0.9, 0.9, 0.9], 0.9);
    gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE); // la sombra resta
    flush(dark, tex.glow, 1);
    for (const o of run.altars) altar(o, now);
    if (h.hop > 0.1 && h.moving) for (let i = -1; i < 2; i++) { // estela al ir rápido
      const [bx, by] = [h.x - scene.look[1] * i * 11, h.y + scene.look[0] * i * 11];
      const len = 30 + h.hop * 110;
      beam([bx, 10 + (h.z || 0), by], [bx - scene.look[0] * len, 10 + (h.z || 0) * 0.8, by - scene.look[1] * len], 1.4, '120,230,255', h.hop);
    }
    for (const p of run.darts) if (inView(p)) { glow(p.x, 10, p.y, 15, '255,60,80', 0.9); glow(p.x, 10, p.y, 6, '255,255,255', 1); beam([p.x, 10, p.y], [p.x - p.vx * 0.12, 10, p.y - p.vy * 0.12], 2.4, '255,60,80', 0.7); }
    for (const e of fx) if (e.x === undefined || inView(e)) effect(e);
    gl.blendFunc(gl.ONE, gl.ONE);
    flush(batches.ring, tex.ring, 1);
    flush(batches.white, tex.white, 1);
    flush(batches.glow, tex.glow, 1);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
  function flush(list, t, mode) {
    if (!list.length) return;
    gl.uniform1f(flat.u.uMode, mode);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.bindVertexArray(batchVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, batchBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, list.length / 9);
  }

  const heights = new WeakMap();
  function rise(o) { const to = G(o.x, o.y); const was = heights.get(o) ?? to; const now = Math.abs(to - was) > 90 ? to : was + (to - was) * ease(0.22); heights.set(o, now); return now - to; }

  function foe(f, { run, flashing }, now) {
    const base = Arena.FOES[f.id];
    const v = Villains.get(f.id, Math.floor(now / (base.boss ? 380 : 190)) + f.key);
    const party = run.gag?.id === 'baile' && !base.boss;
    const k = (f.child ? 0.7 : f.elite ? 1.3 : 1) * 1.05 * (run.gag?.id === 'gigantes' && !base.boss ? 1.7 + 0.08 * Math.sin(now / 90 + f.key) : 1);
    const [dx, dy] = party ? [Math.sin(now / 170 + f.key), Math.cos(now / 170 + f.key)] : heading(run.hero.x - f.x, run.hero.y - f.y);
    const face = f.id === 'jinete' ? [dy, -dx] : [dx, dy]; // el Caballo negro está dibujado de perfil
    const lift = rise(f) + (f.air > 0 ? Math.sin(Math.PI * (1 - f.air / Arena.LEAP)) * 60 : ['spam', 'fantasma', 'popup'].includes(f.id) ? 7 + Math.sin(now / 240 + f.key) * 4 : Math.abs(Math.sin(now / (party ? 130 : 95) + f.key)) * (party ? 20 : 6));
    const hot = flashing.has(f.key);
    put(modelOf(v.img), f.x, f.y, lift, { face, scale: k, tint: hot ? [1, 1, 1, 0.5] : f.slow > 0 ? [0.55, 0.9, 1, 0.4] : f.burn > 0 ? [1, 0.45, 0.1, 0.22 + 0.12 * Math.sin(now / 60)] : null });
    if (!f.ghost && f.id !== 'jinete') for (const [sx, sy, s] of v.spots) { // los ojos brillan delante de la cara
      const side = (sx - v.w / 2) * k;
      const out = Math.min(v.w, v.h) * 0.24 * k;
      glow(f.x + dy * side + dx * out, lift + (v.h - sy) * k, f.y - dx * side + dy * out, s * 1.25 * k, '255,80,70', 0.75);
    }
    if (f.elite) onFloor('ring', f.x, f.y, f.r * 1.9, Arena.ELITES[f.elite].color, 0.9);
    if (f.air > 0) { onFloor('ring', f.tx, f.ty, 32, '#ff3b52', 1); onFloor('glow', f.tx, f.ty, 32 * (1 - f.air / Arena.LEAP), '#ff3b52', 0.8); }
    if (f.burn > 0) glow(f.x, lift + v.h * 0.5 * k, f.y, f.r * 1.6, '255,130,40', 0.5);
  }

  const pillar = (o, color, alpha) => { beam([o.x, 0, o.y], [o.x, 260, o.y], 5, color, alpha * 0.35); beam([o.x, 0, o.y], [o.x, 260, o.y], 1.6, color, alpha); onFloor('ring', o.x, o.y, 22, color, alpha); };
  function altar(o, now) {
    const { r, time } = Arena.ALTAR;
    const k = Math.min(1, o.charge / time);
    onFloor('ring', o.x, o.y, r, '#b98cff', 0.9);
    onFloor('glow', o.x, o.y, r * (0.4 + k * 0.9), '#b98cff', 0.35 + k * 0.5);
    beam([o.x, 0, o.y], [o.x, 420, o.y], 9 + k * 9, '#8f5cff', 0.16 + k * 0.2);
    beam([o.x, 0, o.y], [o.x, 420, o.y], 1.6 + k * 2, '#c9a8ff', 0.4);
    for (let i = 0; i < 6; i++) { const a = now / 700 + (i / 6) * Math.PI * 2; glow(o.x + Math.cos(a) * r * 0.75, 14 + Math.sin(now / 300 + i) * 6 + k * 26, o.y + Math.sin(a) * r * 0.75, 7, '#d9c2ff', 0.9); }
  }

  const BODY = { cursor: 0.5, disco: 0.95, misil: 0.75, rebote: 0.65 };
  function shot(p, now) {
    const color = Arsenal.GLOW[p.look] || Arsenal.GLOW.cursor;
    const a = Math.atan2(p.vy, p.vx);
    const t = 1 - p.life / p.full;
    const y = 13 + (p.z || 0) * Math.max(0, p.life / p.full);
    if (p.look === 'metralleta') { beam([p.x, y, p.y], [p.x - p.vx * 0.05, y, p.y - p.vy * 0.05], 1.6, '255,225,120', 1); return glow(p.x, y, p.y, 9, color, 0.9); }
    if (p.look === 'bazuca') { for (let i = 1; i < 6; i++) glow(p.x - p.vx * 0.022 * i, y, p.y - p.vy * 0.022 * i, 13 - i * 1.6, i < 3 ? '255,200,90' : '255,110,40', 0.8); return put(modelOf(Arsenal.get('misil')), p.x, p.y, y - 7, { face: [-Math.sin(a), Math.cos(a)], scale: 1.2 }); }
    if (p.look === 'agujero') {
      const r = p.pull * Math.min(1, (p.full - p.life) * 4, p.life * 4);
      onFloor('ring', p.x, p.y, r, color, 0.8);
      onFloor('glow', p.x, p.y, r, color, 0.7);
      for (let i = 0; i < 14; i++) { const q = i * 2.4 + now / 260; const d = r * (1 - ((now / 900 + i / 14) % 1)); glow(p.x + Math.cos(q) * d, 6 + (1 - d / r) * 16, p.y + Math.sin(q) * d, 5, '240,180,255', 0.9); }
      put(cube, p.x, p.y, 14, { scale: 7, tint: [0.03, 0.01, 0.06, 1], face: [Math.sin(now / 200), Math.cos(now / 200)] });
      return glow(p.x, 21, p.y, 34, color, 0.8);
    }
    if (p.look === 'soplete') return glow(p.x, y + t * 8, p.y, 9 + t * 16, t < 0.3 ? '255,225,120' : t < 0.65 ? '255,130,40' : '180,50,30', 1 - t * 0.7);
    const back = (k) => [p.x - p.vx * k, y, p.y - p.vy * k];
    beam([p.x, y, p.y], back(p.look === 'laser' ? 0.09 : 0.07), p.look === 'laser' ? 3 : 2.2, color, 0.7);
    glow(p.x, y, p.y, 15, color, 0.75);
    const turn = [-Math.sin(a), Math.cos(a)];
    const roll = [Math.sin(now / 90), Math.cos(now / 90)];
    if (BODY[p.look]) return put(modelOf(Arsenal.get(p.look)), p.x, p.y, y - 7, { face: p.look === 'rebote' ? roll : turn, scale: BODY[p.look] });
    if (p.look === 'correo') return put(modelOf(Sprites.sprite('sobre')), p.x, p.y, y - 4, { face: roll, scale: 1.1 });
    if (p.look === 'monedero') return put(modelOf(Sprites.sprite('moneda')), p.x, p.y, y - 3, { face: roll, scale: 1.2 });
    if (p.look === 'teclado') return put(modelOf(Sprites.sprite('tecla')), p.x, p.y, y - 3, { face: roll, scale: 1.4 });
    if (p.look === 'dado' || p.look === 'cubitos') return put(cube, p.x, p.y, y - 5, { face: roll, scale: p.look === 'dado' ? 5 : 3.4, tint: p.look === 'dado' ? [1, 0.94, 0.8, 1] : [0.72, 0.93, 1, 1] });
    beam([p.x, y, p.y], back(0.045), 0.9, '#ffffff', 1);
    glow(p.x, y, p.y, 5, '#ffffff', 1);
  }

  // Lo que está dentro de la pasada de modelos no puede encolar luces sin orden: por eso todo brillo va a batches.
  function effect(e) {
    const k = e.age / e.life;
    if (e.t === 'blast') {
      const c = e.look === 'agujero' ? '190,90,255' : e.look === 'nube' ? '255,225,100' : '255,140,50';
      glow(e.x, 14, e.y, e.r * (0.8 + k * 0.6), c, 1 - k); glow(e.x, 14, e.y, e.r * 0.55 * (1 - k), '#ffffff', 1 - k); onFloor('ring', e.x, e.y, e.r * (0.4 + 0.8 * Math.sqrt(k)), c, 1 - k);
      for (let i = 0; i < 8; i++) { const a = i * 0.8 + e.x; const d = e.r * Math.sqrt(k); glow(e.x + Math.cos(a) * d, 10 + 34 * k * (1 + (i % 3) * 0.4), e.y + Math.sin(a) * d, 9 * (1 - k), c, 1 - k); }
    } else if (e.t === 'area') onFloor('ring', e.x, e.y, e.r * (0.75 + 0.3 * k), e.hot ? '255,140,50' : '170,240,255', 1 - k, 6);
    else if (e.t === 'slam') { onFloor('ring', e.x, e.y, e.r * (0.6 + k), '#ff5a6e', 1 - k); onFloor('glow', e.x, e.y, e.r, '#ff5a6e', 0.7 * (1 - k)); } else if (e.t === 'mend') { onFloor('ring', e.x, e.y, e.r * Math.sqrt(k), '#6ff09a', 1 - k); for (let i = 0; i < 6; i++) { const a = i * 2.4; glow(e.x + Math.cos(a) * e.r * 0.5, 8 + k * 40, e.y + Math.sin(a) * e.r * 0.5, 6, '#b8ffcf', 1 - k); } } else if (e.t === 'mate') { for (const y of [2, 14, 28]) onFloor('ring', e.x, e.y, e.r * Math.sqrt(k), '#ffd04a', 1 - k, y); glow(e.x, 20, e.y, 90, '#ffd04a', 1 - k); } else if (e.t === 'whip') beam([e.x, 14, e.y], [e.tx, 12, e.ty], 4 * (1 - k), '90,160,255', 1);
    else if (e.t === 'chain') for (let i = 1; i < e.points.length; i++) jag(e.points[i - 1], e.points[i], 14, 14, '170,120,255', 1 - k * 0.6);
    else if (e.t === 'strike') { jag({ x: e.x + 14, y: e.y }, e, 240, 2, '255,225,90', 1 - k * 0.6); glow(e.x, 8, e.y, 44, '255,225,90', 1 - k); } else if (e.t === 'stomp') { glow(e.x, 10 + Math.max(0, 1 - k * 2.4) * 80, e.y, 26, '255,170,100', 1 - k); beam([e.x, 120 * (1 - k), e.y], [e.x, 4, e.y], 7 * (1 - k), '255,170,100', 0.8); } else if (e.t === 'flash') glow(e.x, 14, e.y, 12 * (1 - k) + 3, Arsenal.GLOW[e.look] || '#ffffff', 1);
    else if (e.t === 'spark') glow(e.x, 14, e.y, 5 + 9 * k, Arsenal.GLOW[e.look] || '#ffffff', 0.8 * (1 - k));
  }
  function jag(a, b, h0, h1, color, alpha) {
    const n = 5;
    let was = [a.x, h0, a.y];
    for (let i = 1; i <= n; i++) {
      const j = i === n ? 0 : 14;
      const to = [a.x + ((b.x - a.x) * i) / n + (Math.random() - 0.5) * j, h0 + ((h1 - h0) * i) / n + (Math.random() - 0.5) * j, a.y + ((b.y - a.y) * i) / n + (Math.random() - 0.5) * j];
      beam(was, to, 2.6, color, alpha); beam(was, to, 0.9, '#ffffff', alpha);
      was = to;
    }
  }

  globalThis.Deep = {
    canvas, cam, draw, project,
    get ok() { return ok; },
    // Prepara los modelos más usados para que el salto a 3D no se trabe.
    warm(ids) { if (ok) for (const id of ids) for (const f of [0, 1]) modelOf(Villains.get(id, f).img); },
    get quality() { return pace.q; },
    enter() { cam.yaw = DOWN; cam.last = undefined; cam.intro = 1; cam.back = undefined; },
  };
})();
