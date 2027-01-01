import { ic } from '../utils/icons';
import { readStore, saveStore, watchStore } from './storage';
import { isNightMode } from './theme';

export interface NebulaController {
  readonly paused: boolean;
  readonly animated: boolean;
  flip(): void;
  setDark(value: boolean): void;
  stop(): void;
}

const { sin, cos, PI, sqrt, pow, abs } = Math;
const TAU = PI * 2;

function randomStream(seed: number) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

function swarm(lean: boolean): Float32Array {
  const random = randomStream(41277);
  const gaussian = () => sqrt(-2 * Math.log(1 - random())) * cos(TAU * random());
  const list: number[] = [];
  const point = (x: number, y: number, z: number, size: number, light: number, hue: number, kind = 0) =>
    list.push(x, y, z, size, light, hue, kind, random() * TAU);

  for (let j = 0; j < 190; j++) {
    const band = j < 118 ? 0 : j < 168 ? 1 : 2;
    const phase = band * 2.14 + gaussian() * (j % 5 ? 0.43 : 1.72);
    const bias = gaussian() * 0.04;
    const width = j % 5 === 0 ? 0.008 : 0.013 + 0.102 * pow(random(), 2);
    const base = random();
    const offset = random() * TAU;
    for (let k = 0; k < (lean ? 530 : 1160); k++) {
      const t = random() * TAU;
      const ca = cos(t), sa = sin(t);
      const f = 2 * t + 0.5 * sin(3 * t - 0.6) + phase + 0.75;
      const scatter = width * (0.75 + 0.48 * cos(t * 3 + phase - 0.9));
      let r = 0.788 + 0.052 * cos(3 * t + 0.6) + 0.165 * cos(f) + bias + 0.026 * sin(6 * t + offset);
      let h = 0.183 * sin(f) + 0.12 * sin(2 * t - 0.7) + 0.055 * cos(3 * t);
      r += gaussian() * scatter;
      h += gaussian() * scatter;
      const x = r * ca, z = r * sa;
      const trail = 0.5 + 0.5 * sin(t * 2 + 0.57 + 0.57 * cos(t + phase) + phase * 0.16);
      const intensity = (0.18 + pow(trail, 1.4) * 0.78) * (band === 0 ? 1 : 0.6) * (0.42 + base);
      const pale = 0.5 + 0.5 * sin(2 * t - 1.25 + 0.58 * sin(3 * t) + band * 0.91);
      const hue = Math.min(1, Math.max(0, pale * 1.36 - 0.32 + 0.24 * gaussian()));
      const glow = random() < 0.054;
      const hot = random() < 0.026;
      const size = glow ? 6 + random() * 28 : hot ? 1.3 + random() * 1.9 : 0.53 + random() * 0.96;
      const light = glow ? 0.021 : hot ? 1.04 : 0.36 + random() * 0.34;
      point(x, h, z, size, light * intensity * (lean ? 1.68 : 1), hue, glow ? 1 : 0);
    }
  }
  for (let i = 0; i < 34; i++) {
    const phase = i < 16 ? 0.8 : 3.45;
    const bias = gaussian() * 0.024;
    const offset = random();
    const count = lean ? 850 : 2150;
    for (let j = 0; j < count; j++) {
      const t = ((j + random()) / count) * TAU;
      const f = 2 * t + 0.5 * sin(3 * t - 0.6) + phase;
      const r = 0.808 + 0.052 * cos(3 * t + 0.6) + 0.18 * cos(f) + bias + 0.016 * sin(6 * t + offset) + gaussian() * 0.003;
      const h = 0.201 * sin(f) + 0.12 * sin(2 * t - 0.7) + 0.055 * cos(3 * t) + bias + 0.016 * sin(t * 4 + offset) + gaussian() * 0.003;
      const light = pow(0.5 + 0.5 * cos(2 * t - phase * 0.4 + 0.87), 1.5) * 0.34 + 0.06;
      point(r * cos(t), h, r * sin(t), 1.04, light * (lean ? 1.9 : 1), 0.32 + 0.32 * cos(t * 2));
    }
  }
  for (let i = 0; i < (lean ? 6000 : 15100); i++) {
    const t = random() * TAU;
    const r = 0.64 + abs(gaussian()) * 0.52;
    const x = cos(t) * r, z = sin(t) * r, y = gaussian() * 0.24 + sin(t * 2) * 0.14;
    const size = 0.5 + pow(random(), 6) * 2.75;
    const white = random() > 0.59 ? 0.96 : 0.04;
    const strength = pow(random(), 2) * 0.84 + 0.08;
    point(x, y, z, size, strength, white);
    if (size > 2.4 && strength > 0.6) point(x, y, z, size * 5, 0.11, white, 1);
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3400; i++) {
      const t = (i / 3400) * TAU;
      const r = [1.22, 1.43, 1.06][j];
      const h = [0.24, -0.36, 0.44][j] * sin(t + 0.3 + j * 0.6);
      point(r * cos(t), h, r * sin(t), 0.82, 0.102 * (0.55 + 0.45 * cos(t * 3 + j)), j === 0 ? 0.8 : 0.08, 2);
    }
  }
  return new Float32Array(list);
}

const VERTEX = `
  attribute vec3 pos;
  attribute vec4 params;
  attribute float phase;
  uniform vec2 dims;
  uniform vec2 drift;
  uniform vec4 pose;
  uniform float spread;
  uniform float daylight;
  varying vec4 ink;
  varying float glow;
  void main() {
    float time = pose.x;
    float turn = pose.y + time*.135 + spread*(.5+.11*sin(phase));
    float pitch = .60 + pose.z + .07*sin(time*.49);
    float x = pos.x*cos(turn) - pos.z*sin(turn);
    float z = pos.x*sin(turn) + pos.z*cos(turn);
    float up = pos.y;
    if(params.w < 1.5) {
      up += .027*sin(time*.87+pos.x*6.+pos.z*4.) + .011*sin(time*1.3+phase);
      up += spread*.28*cos(phase+pos.z*2.);
      x *= 1. + spread*(.38+.22*sin(phase));
    }
    float y = up*cos(pitch) + z*sin(pitch);
    float depth = z*cos(pitch) - up*sin(pitch);
    float tilt = .48 + .12*sin(time*.32)+.18*pose.z;
    float focal = 1./(1.-depth*.16);
    vec2 p = vec2(x*cos(tilt)-y*sin(tilt), y*cos(tilt)+x*sin(tilt))*focal;
    p += drift * (.56 + .42 * depth);
    gl_Position = vec4(p*pose.w*2./dims, 0., 1.);
    float scale = clamp(pose.w/345.,.56,2.5);
    float d = params.x*scale*focal;
    gl_PointSize = max(1.,d);
    float alpha = params.y * min(1., d*d) * (.9+.16*sin(time*1.72+phase));
    float fade = 1.-smoothstep(1.22,1.96,length(p));
    glow = params.w;
    vec3 emission = mix(vec3(.19,.62,1.),vec3(.68,.87,1.),params.z);
    vec3 absorption = mix(vec3(.96,.46,.018),vec3(.81,.27,.031),params.z);
    vec3 color = mix(emission,absorption,daylight);
    ink = vec4(color,alpha*fade);
  }`;

const FRAGMENT = `
  precision mediump float;
  varying vec4 ink;
  varying float glow;
  void main() {
    vec2 q = gl_PointCoord*2.-1.;
    float rr = dot(q,q);
    float alpha = glow > .5 && glow < 1.5 ? exp(-rr*4.8) : 1.-smoothstep(.32,1.,rr);
    gl_FragColor = vec4(ink.rgb*ink.a*alpha,1.);
  }`;

export function createSpace(
  canvas: HTMLCanvasElement,
  opts: { still?: boolean; lean?: boolean; dark?: boolean; startPaused?: boolean } = {},
): NebulaController {
  const { still = false, startPaused = matchMedia('(prefers-reduced-motion: reduce)').matches } = opts;
  let dark = opts.dark ?? false;
  const conn = (navigator as any).connection;
  const lean = Boolean(opts.lean || conn?.saveData || navigator.hardwareConcurrency <= 4);

  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });
  const data = swarm(lean);
  let frame: (time: number, turn: number, pitch: number, scale: number) => void;

  let dx = 0, dy = 0, aimX = 0, aimY = 0;
  let time = 0, turn = 0, pitch = 0, goal = 0, leanTo = 0, clock = 0, next = 0;
  let alive = true, visible = true;
  let drag: [number, number, number, number] | null = null;
  let paused = still || startPaused || !gl;
  const intro = !paused;
  let offset = 0;

  if (gl) {
    const compileShader = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
      return sh;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compileShader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(program) || 'link');
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [attr, n, k] of [['pos', 3, 0], ['params', 4, 3], ['phase', 1, 7]] as const) {
      const id = gl.getAttribLocation(program, attr);
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id, n, gl.FLOAT, false, 32, 4 * k);
    }
    const drift = gl.getUniformLocation(program, 'drift');
    const dims = gl.getUniformLocation(program, 'dims');
    const pose = gl.getUniformLocation(program, 'pose');
    const spread = gl.getUniformLocation(program, 'spread');
    const daylight = gl.getUniformLocation(program, 'daylight');
    gl.enable(gl.BLEND);
    frame = (t, tr, pt, sc) => {
      const paper = dark ? 0 : 1;
      gl.clearColor(paper, paper, paper, 1);
      gl.blendFunc(dark ? gl.ONE : gl.ZERO, dark ? gl.ONE : gl.ONE_MINUS_SRC_COLOR);
      gl.uniform1f(daylight, paper);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(drift, dx, dy);
      gl.uniform2f(dims, canvas.width, canvas.height);
      gl.uniform4f(pose, t, tr, pt, sc);
      gl.uniform1f(spread, intro ? Math.pow(Math.max(0, 1 - t / 1.55), 3) : 0);
      gl.drawArrays(gl.POINTS, 0, data.length / 8);
    };
  } else {
    const ctx = canvas.getContext('2d')!;
    frame = (_, tr, pt, sc) => {
      ctx.fillStyle = dark ? 'black' : 'white';
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'multiply';
      const p = 0.6 + pt;
      for (let i = 0; i < data.length; i += 8) {
        const x = data[i] * cos(tr) - data[i + 2] * sin(tr);
        const z = data[i] * sin(tr) + data[i + 2] * cos(tr);
        const y = data[i + 1] * cos(p) + z * sin(p);
        const f = 1 / (1 - 0.16 * (z * cos(p) - data[i + 1] * sin(p)));
        const X = canvas.width / 2 + (x * cos(0.48) - y * sin(0.48)) * sc * f;
        const Y = canvas.height / 2 - (x * sin(0.48) + y * cos(0.48)) * sc * f;
        const d = ((data[i + 3] * sc) / 350) * f;
        ctx.fillStyle = dark ? (data[i + 5] > 0.5 ? '#bcdeff' : '#369fff') : data[i + 5] > 0.5 ? '#35b6ff' : '#097ffb';
        ctx.globalAlpha = Math.min(1, data[i + 4] * (data[i + 6] === 1 ? 0.1 : 0.79));
        ctx.fillRect(X - d * 0.5, Y - d * 0.5, d, d);
      }
      ctx.globalAlpha = 1;
    };
  }

  const paint = () => {
    if (!paused) offset = Math.min(1, scrollY / Math.max(1, canvas.clientHeight));
    const s = canvas.width * (still ? 0.433 : 0.317) * (1 + offset * 0.18);
    frame(time, turn + offset * 0.39, pitch + offset * 0.12, s);
  };

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, lean ? 1.75 : 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    paint();
  };

  const tick = (now: number) => {
    next = 0;
    if (paused || !visible || !alive || document.hidden) return;
    if (now - clock >= (lean ? 40 : 30)) {
      const delta = Math.min((now - clock) / 1000, 0.06);
      const ease = 1 - Math.exp(-8 * delta);
      time += delta;
      clock = now;
      dx += (aimX - dx) * ease * 0.62;
      dy += (aimY - dy) * ease * 0.62;
      turn += (goal - turn) * ease;
      pitch += (leanTo - pitch) * ease;
      paint();
    }
    next = requestAnimationFrame(tick);
  };

  const run = () => {
    cancelAnimationFrame(next);
    clock = performance.now();
    if (!paused && visible && alive && !document.hidden) next = requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let io: IntersectionObserver | undefined;
  if (!still) {
    io = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      run();
    });
    io.observe(canvas);
    document.addEventListener('visibilitychange', run);
    canvas.onpointerdown = e => {
      aimX = aimY = 0;
      drag = [e.clientX, e.clientY, turn, pitch];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (drag) {
        goal = drag[2] + (e.clientX - drag[0]) * 0.008;
        leanTo = Math.max(-1.23, Math.min(0.92, drag[3] + (e.clientY - drag[1]) * 0.006));
        if (paused) {
          turn = goal;
          pitch = leanTo;
          paint();
        }
      } else if (!paused && e.pointerType === 'mouse') {
        const rect = canvas.getBoundingClientRect();
        aimX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.16;
        aimY = (0.5 - (e.clientY - rect.top) / rect.height) * 0.13;
        leanTo = aimY * 2;
      }
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onpointerleave = () => {
      if (!drag) aimX = aimY = leanTo = 0;
    };
    run();
  }

  return {
    get paused() {
      return paused;
    },
    animated: !!gl,
    flip() {
      paused = !paused;
      run();
    },
    setDark(value: boolean) {
      dark = value;
      paint();
    },
    stop() {
      alive = false;
      cancelAnimationFrame(next);
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', run);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export function initHomeNebula(): void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const phoneSky = matchMedia('(max-width: 600px)');
  const smallSky = matchMedia('(max-width: 800px)');
  let pause = reduced.matches || readStore('paused') === 'true';
  let stars: NebulaController | null = null;

  const syncMotion = () => {
    const b = document.querySelector<HTMLButtonElement>('[data-do="motion"]');
    if (!b || !stars) return;
    if (b.parentElement) b.parentElement.hidden = !stars.animated;
    if (!stars.animated) return;
    if (stars.paused !== pause) stars.flip();
    const label = pause ? '播放星云动效' : '暂停星云动效';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.innerHTML = ic(pause ? 'play' : 'pause', 16);
  };

  const fitSky = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('.nebula canvas');
    if (!canvas || (!stars && phoneSky.matches)) return;
    if (stars) {
      stars.stop();
      stars = null;
      const fresh = canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(fresh);
    }
    if (phoneSky.matches) return;
    const activeCanvas = document.querySelector<HTMLCanvasElement>('.nebula canvas');
    if (!activeCanvas) return;
    stars = createSpace(activeCanvas, {
      lean: smallSky.matches,
      startPaused: pause,
      dark: isNightMode(),
    });
    syncMotion();
  };

  fitSky();
  phoneSky.addEventListener('change', fitSky);
  smallSky.addEventListener('change', fitSky);
  reduced.addEventListener('change', e => {
    pause = e.matches || readStore('paused') === 'true';
    if (stars) syncMotion();
  });
  watchStore(['paused'], () => {
    pause = reduced.matches || readStore('paused') === 'true';
    if (stars) syncMotion();
  });
  window.addEventListener('aurora:theme-changed', (ev: Event) => {
    stars?.setDark(Boolean((ev as CustomEvent).detail?.dark));
  });
  document.addEventListener('click', e => {
    const btn = (e.target as HTMLElement)?.closest<HTMLButtonElement>('button[data-do="motion"]');
    if (!btn) return;
    pause = !pause;
    saveStore('paused', String(pause));
    syncMotion();
  });
}
