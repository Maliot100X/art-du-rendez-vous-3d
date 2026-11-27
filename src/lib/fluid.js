/**
 * A fluid, slow-moving shader backdrop — no library, one fullscreen triangle pair.
 * It only renders while its view is active, so leaving the Home tab costs nothing.
 */

const VERT = `#version 300 es
in vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * noise(p);
    p = p * 2.03 + vec2(2.7, 1.3);
    amp *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);

  float t = uTime * 0.055;

  vec2 warp = p * 1.28 + vec2(t * 0.42, -t * 0.30) + uPointer * 0.16;
  float n1 = fbm(warp + fbm(warp * 1.9 + t) * 0.9);
  float n2 = fbm(warp * 2.35 - n1 * 1.35 + vec2(-t * 0.8, t * 0.6));

  float field = smoothstep(0.08, 0.95, n1 * 0.64 + n2 * 0.36);

  vec3 deep = vec3(0.012, 0.052, 0.038);
  vec3 forest = vec3(0.028, 0.150, 0.098);
  vec3 green = vec3(0.120, 0.430, 0.275);
  vec3 teal = vec3(0.075, 0.330, 0.330);
  vec3 brass = vec3(0.910, 0.720, 0.350);

  vec3 col = mix(deep, forest, smoothstep(0.0, 0.82, field));
  col = mix(col, teal, smoothstep(0.25, 0.85, n2) * 0.45);
  col = mix(col, green, smoothstep(0.36, 1.0, field) * 0.88);
  col = mix(col, brass, smoothstep(0.78, 1.0, field) * 0.72);

  // thin bright filaments where the field folds over itself
  float fold = abs(sin((field * 5.4 + n2 * 1.2) * 3.14159));
  col += brass * smoothstep(0.95, 1.0, fold) * 0.22;

  // warm ember rising from the bottom of the frame
  float ember = smoothstep(0.55, 0.0, uv.y) * (0.5 + 0.5 * n1);
  col += vec3(0.42, 0.22, 0.06) * ember * 0.34;

  // soft vignette keeps the type readable
  float vig = smoothstep(1.35, 0.15, length(p * vec2(0.92, 1.0)));
  col *= mix(0.62, 1.12, vig);

  // fine grain
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.018;

  outColor = vec4(col, 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[fluid] shader error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createFluid(canvas, options = {}) {
  const noop = {
    ok: false,
    start() {},
    stop() {},
    destroy() {},
    resize() {},
    setPointer() {},
  };

  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false,
  });
  if (!gl) return noop;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return noop;

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[fluid] link error:', gl.getProgramInfoLog(program));
    return noop;
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, 'uRes');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uPointer = gl.getUniformLocation(program, 'uPointer');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quality = options.quality ?? (window.innerWidth < 780 ? 0.55 : 0.75);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  let last = 0;
  let elapsed = reduced ? 8 : 0;
  let w = 1;
  let h = 1;
  let running = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6) * quality;
    w = Math.max(1, Math.round(rect.width * dpr));
    h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    if (!running) draw(0);
  }

  function draw(dt) {
    elapsed += dt;
    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;

    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uPointer, pointer.x, pointer.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    draw(reduced ? 0 : dt);
    raf = requestAnimationFrame(loop);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    resize();
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function setPointer(nx, ny) {
    pointer.tx = nx;
    pointer.ty = ny;
  }

  const onPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = -((e.clientY - r.top) / r.height - 0.5) * 2;
  };

  if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

  resize();

  return {
    ok: true,
    start,
    stop,
    resize,
    setPointer,
    destroy() {
      stop();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
