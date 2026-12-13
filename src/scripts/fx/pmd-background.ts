
const PALETTE: readonly (readonly [number, number, number])[] = [
  [255, 174, 255], [255, 100, 140], [255, 34, 57], [254, 26, 1], [255, 91, 1], [255, 142, 2],
  [255, 189, 35], [255, 232, 67], [172, 247, 49], [82, 255, 25], [1, 255, 25], [2, 254, 140],
  [1, 254, 255], [26, 222, 255], [59, 173, 255], [116, 157, 255], [198, 166, 254],
];

export const CYCLE_SECONDS = 8.5;
export const STILL_TIME = 3.5;

function paletteAt(t: number): [number, number, number] {
  const n = PALETTE.length;
  const position = ((((t / CYCLE_SECONDS) % 1) + 1) % 1) * n;
  const i = Math.floor(position);
  const f = position - i;
  const a = PALETTE[i % n] ?? PALETTE[0]!;
  const b = PALETTE[(i + 1) % n] ?? PALETTE[0]!;
  return [0, 1, 2].map((k) => (a[k]! * (1 - f) + b[k]! * f) / 255) as [number, number, number];
}

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision mediump float;
#define WAVELENGTH 0.36
uniform vec2 resolution;
uniform float time;
uniform vec3 base;

float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }

float layer(vec2 uv, float aspect, float center, float amp, float wavelength,
            float speed, float phase, float thickness, float softness, float opacity) {
  float y = center + amp * (tri(uv.x * aspect / wavelength + speed * time + phase) - 0.5);
  float d = abs(uv.y - y);
  return opacity * (1.0 - smoothstep(thickness - softness, thickness + softness, d));
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float aspect = resolution.x / resolution.y;
  float light = 0.0;
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.50, 0.20, WAVELENGTH, 0.110, 0.00, 0.090, 0.050, 0.80));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.40, 0.20, WAVELENGTH, 0.125, 0.03, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.60, 0.20, WAVELENGTH, 0.095, 0.02, 0.070, 0.045, 0.45));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.30, 0.20, WAVELENGTH, 0.135, 0.05, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.70, 0.20, WAVELENGTH, 0.085, 0.04, 0.060, 0.040, 0.30));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.21, 0.20, WAVELENGTH, 0.145, 0.07, 0.050, 0.040, 0.18));
  light = 1.0 - (1.0 - light) * (1.0 - layer(uv, aspect, 0.79, 0.20, WAVELENGTH, 0.075, 0.06, 0.050, 0.040, 0.18));
  float core = exp(-pow((uv.y - 0.5) / 0.14, 2.0)) * 0.30;
  light = 1.0 - (1.0 - light) * (1.0 - core);
  vec3 white = mix(vec3(1.0), base, 0.12);
  gl_FragColor = vec4(mix(base, white, light), 1.0);
}
`;

export interface BackgroundRenderer {
  draw(t: number): void;
  resize(): void;
  destroy(): void;
}

const RENDER_SCALE = 0.5;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Impossible de créer le shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export async function createBackgroundRenderer(canvas: HTMLCanvasElement): Promise<BackgroundRenderer | null> {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  const parallel = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  if (parallel) {
    while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await nextFrame();
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uResolution = gl.getUniformLocation(program, 'resolution');
  const uTime = gl.getUniformLocation(program, 'time');
  const uBase = gl.getUniformLocation(program, 'base');
  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * RENDER_SCALE));
    const height = Math.max(1, Math.round(canvas.clientHeight * RENDER_SCALE));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(uResolution, width, height);
  };
  resize();
  return {
    draw(t) {
      gl.uniform1f(uTime, t);
      gl.uniform3f(uBase, ...paletteAt(t));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize,
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
