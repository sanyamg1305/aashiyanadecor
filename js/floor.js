/* ==========================================================================
   LIVE FLOOR
   Draws a room in WebGL and lays the chosen tile or stone on its floor.
   Markup: [data-floor] holds a canvas, .floor-swatch buttons (data-tex,
   data-size="600x1200" in mm, data-gloss 0 to 1, data-wall hex) and
   .floor-pattern buttons (data-pattern). Draws only while something changes.
   ========================================================================== */
(() => {
  const PATTERNS = { straight: 0, brick: 1, diagonal: 2, herringbone: 3 };
  const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uLine, uWave, uSide, uSun, uScale;
uniform sampler2D uTexA, uTexB;
uniform vec4 uA, uB;      // tile short side, long side (m), pattern, gloss
uniform vec3 uWallA, uWallB;
uniform float uBare;      // 1 while nothing has been laid yet
out vec4 o;
const float D = 7., H = 2.25;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

struct Tile { vec2 id, uv, size, centre; float turn; };
Tile tileAt(vec2 p, vec4 m){
  Tile t; float w = m.x, l = m.y; int k = int(m.z + .5); t.turn = 0.;
  if (k == 3) {
    mat2 r = rot(.7853982); vec2 q = r * p; vec2 c = floor(q / w);
    float n = mod(c.x - c.y, 4.); vec2 a = c; vec2 s;
    if (n < 1.5) { if (n > .5) a.x -= 1.; s = vec2(2. * w, w); t.turn = 1.; }
    else { if (n < 2.5) a.y -= 1.; s = vec2(w, 2. * w); }
    vec2 lo = (q - a * w) / s;
    t.id = a + 7.; t.size = s; t.centre = transpose(r) * (a * w + .5 * s); t.uv = lo;
  } else {
    mat2 r = rot(k == 2 ? .7853982 : 0.); vec2 q = r * p;
    vec2 s = k == 1 ? vec2(l, w) : vec2(w, l);
    if (k == 1) { t.turn = 1.; }
    float row = floor(q.y / s.y); float off = k == 1 ? mod(row, 2.) * .5 * s.x : 0.;
    vec2 c = vec2(floor((q.x + off) / s.x), row);
    t.uv = fract(vec2((q.x + off) / s.x, q.y / s.y)); t.id = c; t.size = s;
    t.centre = transpose(r) * (vec2(c.x * s.x - off, c.y * s.y) + .5 * s);
  }
  return t;
}
float sunlight(vec3 p){
  vec3 L = normalize(vec3(-.80, .62, -.30)); float s = (p.x + 6.2) / -L.x;
  vec3 q = p + L * s; float b = .03 + .022 * s;
  float y0 = 2.9, y1 = 6.9, z0 = .9, z1 = 4.1;
  float a = smoothstep(y0 - b, y0 + b, q.y) * smoothstep(y1 + b, y1 - b, q.y)
          * smoothstep(z0 - b, z0 + b, q.z) * smoothstep(z1 + b, z1 - b, q.z);
  float bar = smoothstep(.05, .05 + b, abs(q.z - 2.5)) * smoothstep(.05, .05 + b, abs(q.y - 4.9));
  return a * bar;
}
vec3 wallPaint(vec3 p){ float r = length(vec2(p.x + 3., (p.y) * 1.2)) ;
  return mix(uWallA, uWallB, smoothstep(0., 1., uWave * 3.2 - r * .16)); }
vec3 wall(vec3 p, bool side, float soft){
  vec3 c = wallPaint(p);
  vec2 g = side ? vec2(p.z, p.y) : vec2(p.x, p.y);
  c *= .965 + .07 * ns(g * 1.3) * (1. - soft) + .035 * soft + .02 * ns(g * 9.) * (1. - soft);
  c *= side ? .66 : .94;
  c *= 1. - .30 * exp(-abs(p.x - uSide) * 2.2);
  c *= .86 + .14 * smoothstep(0., .9, p.y);
  if (p.y < .11) c = mix(c * 1.12, c * .5, smoothstep(.102, .11, p.y));
  c += c * vec3(1., .86, .66) * 1.05 * sunlight(p) * uSun * (side ? .55 : 1.);
  return c;
}
vec4 face(sampler2D s, vec4 m, Tile t, vec2 gx, vec2 gy, float grow){
  if (m.z > 1.5) { mat2 r = rot(.7853982); gx = r * gx; gy = r * gy; }
  vec2 uv = (t.uv - .5) / max(grow, .001) + .5;
  vec2 tuv = t.turn > .5 ? uv.yx : uv; float r = h1(t.id * 1.7 + 3.1);
  if (r > .5) tuv = 1. - tuv; if (fract(r * 7.) > .5) tuv.x = 1. - tuv.x;
  vec2 ts = t.turn > .5 ? t.size.yx : t.size;
  vec3 c = textureGrad(s, tuv, 1.2 * (t.turn > .5 ? gx.yx : gx) / ts, 1.2 * (t.turn > .5 ? gy.yx : gy) / ts).rgb; c = pow(c, vec3(2.2));
  c *= .95 + .10 * fract(r * 13.);
  vec2 e = min(uv, 1. - uv) * t.size; float d = min(e.x, e.y);
  vec2 fp = max(abs(gx) + abs(gy), vec2(.0008));
  vec2 cv = clamp((.002 + .5 * fp - e) / fp, 0., 1.) * min(vec2(1.), .004 / fp);
  float gr = 1. - max(cv.x, cv.y) * .9;
  float lum = dot(c, vec3(.33)); vec3 grout = mix(vec3(lum), c, .4) * .46; grout = mix(grout * .25, grout, smoothstep(.02, .22, lum));
  return vec4(mix(grout, c, gr), d);
}
vec3 render(vec2 f){
  vec2 uv = (f - .5 * uRes) / uRes.y;
  float F = 1.12, hz = uLine + F * H / D;
  vec3 d = vec3(uv.x, uv.y - hz, F);
  float tW = D / d.z, tS = d.x > 0. ? uSide / d.x : 1e5;
  float tw = min(tW, tS); bool side = tS < tW; vec3 pw = vec3(0, H, 0) + d * tw;
  float scale = uScale; vec2 fl = vec2(0);
  float tf = d.y < -.0001 ? -H / d.y : 1e5; fl = (d * min(tf, 60.)).xz;
  vec2 gx = dFdx(fl), gy = dFdy(fl);
  if (pw.y > 0.) return wall(pw, side, 0.);
  vec3 p = vec3(fl.x, 0., fl.y); vec2 q = fl * scale; gx *= scale; gy *= scale;
  Tile a = tileAt(q, uA), b = tileAt(q, uB);
  vec3 col; float gloss;
  if (uBare > .5) { float n = ns(q * 2.3) * .6 + ns(q * 11.) * .25 + ns(q * 47.) * .15; col = vec3(.25, .235, .215) * (.72 + .5 * n); gloss = .02; }
  else { col = face(uTexA, uA, a, gx, gy, 1.).rgb; gloss = uA.w; }
  float start = length(b.centre / scale - vec2(-3., 1.6)) * .105 + h1(b.id + 2.) * .10;
  float k = clamp((uWave * 1.35 - start) / .24, 0., 1.);
  if (k > 0.) {
    float g = 1. - pow(1. - k, 3.); g = mix(.72, 1., g);
    vec2 e = abs(b.uv - .5); float ins = step(max(e.x, e.y), .5 * g);
    col *= 1. - .35 * k;
    if (ins > .5) { col = face(uTexB, uB, b, gx, gy, g).rgb * mix(1.35, 1., k); gloss = mix(.0, uB.w, k); }
  }
  vec3 V = normalize(d); float ct = -V.y; float fr = pow(1. - ct, 5.);
  vec3 R = vec3(V.x, -V.y, V.z); float rw = (D - p.z) / R.z, rs = R.x > 0. ? (uSide - p.x) / R.x : 1e5;
  bool sd = rs < rw; vec3 hit = p + R * min(rw, rs);
  vec3 refl = wall(hit, sd, 1.);
  float ao = (1. - .42 * exp(-(D - p.z) * 3.2)) * (1. - .36 * exp(-(uSide - p.x) * 2.6));
  float sun = sunlight(p) * uSun;
  vec3 amb = mix(vec3(.80, .82, .86), wallPaint(vec3(p.x, .4, D)) * 1.9, .22) * (.74 + .10 * smoothstep(5., 1.5, p.z));
  vec3 c = col * (amb * ao + vec3(1.15, 1.0, .80) * sun * .72);
  float kr = gloss * (.11 + .95 * fr) ;
  c = mix(c, refl * 1.25, clamp(kr, 0., .7));
  return c;
}
void main(){
  vec3 c = render(gl_FragCoord.xy);
  c = c / (1. + .18 * c); c = pow(max(c, 0.), vec3(1. / 2.2));
  c += (h1(gl_FragCoord.xy * .37) - .5) / 190.;
  o = vec4(c, 1.);
}`;

  const hex = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start(root) {
    const canvas = root.querySelector('canvas');
    const swatches = [...root.querySelectorAll('.floor-swatch')];
    const patterns = [...root.querySelectorAll('.floor-pattern')];
    const nameEl = root.querySelector('.floor-name');
    const noteEl = root.querySelector('.floor-note');
    const ask = root.querySelector('.floor-ask');
    let current = swatches[0];
    let pattern = patterns.find((b) => b.getAttribute('aria-pressed') === 'true') || patterns[0];

    const size = (b) => b.dataset.size.split('x').map(Number);
    function describe() {
      const [w, l] = size(current);
      const square = w === l;
      patterns.forEach((b) => { b.disabled = square && b.dataset.pattern === 'herringbone'; });
      if (pattern.disabled) pattern = patterns[0];
      swatches.forEach((b) => b.setAttribute('aria-pressed', String(b === current)));
      patterns.forEach((b) => b.setAttribute('aria-pressed', String(b === pattern)));
      const label = pattern.textContent.trim().toLowerCase();
      const extra = /diagonal|herringbone/.test(pattern.dataset.pattern) ? 'about 15%' : '8% to 10%';
      nameEl.textContent = current.dataset.name;
      noteEl.textContent = `${w} × ${l} mm, ${label}. Order ${extra} extra for cutting.`;
      const msg = `Hi Aashiyana Decor, I like ${current.dataset.name} (${w} x ${l} mm) laid ${label}. Please share availability and a quote.`;
      ask.href = `https://wa.me/919468634597?text=${encodeURIComponent(msg)}`;
      root.style.setProperty('--wall', current.dataset.wall);
    }

    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) {
      root.classList.add('floor-flat');
      const flat = () => { describe(); canvas.style.backgroundImage = `url(${current.dataset.tex})`; };
      swatches.forEach((b) => b.addEventListener('click', () => { current = b; flat(); }));
      patterns.forEach((b) => b.addEventListener('click', () => { pattern = b; flat(); }));
      flat();
      return;
    }
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'p'));
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(prog, n);
    const U = {};
    ['uRes', 'uLine', 'uWave', 'uSide', 'uSun', 'uScale', 'uTexA', 'uTexB', 'uA', 'uB', 'uWallA', 'uWallB', 'uBare'].forEach((n) => { U[n] = u(n); });
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const cache = new Map();
    function texture(src) {
      if (!cache.has(src)) {
        cache.set(src, new Promise((ok, no) => {
          const img = new Image();
          img.onload = () => {
            const t = gl.createTexture();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
            if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
            ok(t);
          };
          img.onerror = no;
          img.src = src;
        }));
      }
      return cache.get(src);
    }

    const spec = async () => {
      const [w, l] = size(current);
      return { tex: await texture(current.dataset.tex), m: [w / 1000, l / 1000, PATTERNS[pattern.dataset.pattern], +current.dataset.gloss], wall: hex(current.dataset.wall) };
    };
    let A = null;
    let B = null;
    let wave = 0;
    let t0 = 0;
    let raf = 0;
    let frames = 0;
    let quality = 2;
    const LAY = 2000;

    function draw() {
      if (!B) return;
      const a = A || B;
      const wide = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(U.uTexA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.uniform1i(U.uTexB, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      const line = parseFloat(getComputedStyle(root).getPropertyValue('--floor-line')) || 0.5;
      gl.uniform1f(U.uLine, line - 0.5);
      gl.uniform1f(U.uSide, Math.max(1.1, wide * 2.45));
      gl.uniform1f(U.uSun, wide < 1 ? 0.75 : 1);
      gl.uniform1f(U.uScale, wide < 1 ? 1.1 : 1);
      gl.uniform1f(U.uWave, wave);
      gl.uniform4fv(U.uA, a.m); gl.uniform4fv(U.uB, B.m);
      gl.uniform3fv(U.uWallA, a.wall); gl.uniform3fv(U.uWallB, B.wall);
      gl.uniform1f(U.uBare, A ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.classList.add('is-drawn');
    }
    function step(now) {
      wave = Math.min((now - t0) / LAY, 1);
      frames += 1;
      // A slow phone gets a lighter picture instead of a stuttering one
      if (frames === 6 && quality > 1 && (now - t0) / frames > 45) { quality = 1; fit(); }
      draw();
      raf = wave < 1 ? requestAnimationFrame(step) : 0;
    }
    let ticket = 0;
    async function lay() {
      describe();
      const mine = ++ticket;
      const next = await spec();
      if (mine !== ticket) return;
      if (B) A = B;
      B = next;
      cancelAnimationFrame(raf);
      if (still) { wave = 1; draw(); return; }
      wave = 0;
      frames = 0;
      t0 = performance.now();
      raf = requestAnimationFrame(step);
    }
    function fit() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(quality, window.devicePixelRatio || 1, r.width * r.height > 900000 ? 1.5 : 2);
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (w && h && (w !== canvas.width || h !== canvas.height)) {
        canvas.width = w;
        canvas.height = h;
        if (!raf) draw();
      }
    }
    new ResizeObserver(fit).observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('floor-flat'); });
    fit();
    swatches.forEach((b) => {
      b.addEventListener('click', () => { if (b !== current) { current = b; lay(); } });
      b.addEventListener('pointerenter', () => texture(b.dataset.tex), { once: true });
    });
    patterns.forEach((b) => b.addEventListener('click', () => { if (b !== pattern) { pattern = b; lay(); } }));
    lay();
  }

  document.querySelectorAll('[data-floor]').forEach((root) => {
    try { start(root); } catch (err) { root.classList.add('floor-flat'); console.warn('Floor preview unavailable', err); }
  });
})();
