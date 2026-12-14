import { useEffect, useRef } from 'react';

interface FluidRippleOverlayProps {
  active?: boolean;
}

/**
 * FluidRippleOverlay (Idle-Sleep Optimized WebGL Water Ripple)
 * ---------------------------------------------------------------------------
 * - Runs at DPR 1.0 (75% less GPU fillrate, visibly identical soft ripples).
 * - Automatic Idle Sleep: stops the rAF render loop completely when no ripples
 *   are active or when scrolled away from Hero (0% idle GPU usage).
 */
export function FluidRippleOverlay({ active = true }: FluidRippleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vertexSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    // Lightweight 10-drop water ripple wavefield (fast even on integrated GPUs)
    const fragmentSrc = `
      precision mediump float;
      varying vec2 v_uv;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec4 u_drops[10];

      void main() {
        float aspect = u_res.x / u_res.y;
        vec2 p = vec2(v_uv.x * aspect, v_uv.y);

        float height = 0.0;
        vec2 grad = vec2(0.0);

        for (int i = 0; i < 10; i++) {
          vec4 d = u_drops[i];
          if (d.w <= 0.001) continue;
          float age = u_time - d.z;
          if (age < 0.0 || age > 1.8) continue;

          vec2 delta = p - vec2(d.x * aspect, d.y);
          float dist = length(delta);

          float speed = mix(0.24, 0.42, d.w);
          float radius = age * speed;
          float band = mix(0.022, 0.045, d.w);
          float env = exp(-pow((dist - radius) / band, 2.0));
          float decay = exp(-age * 2.4) * d.w;
          float freq = mix(105.0, 68.0, d.w);

          height += sin((dist - radius) * freq) * env * decay;
          if (dist > 0.001) {
            grad += (delta / dist) * (cos((dist - radius) * freq) * env * decay);
          }
        }

        float slope = length(grad);
        if (slope < 0.01) {
          gl_FragColor = vec4(0.0);
          return;
        }

        vec3 normal = normalize(vec3(grad * 1.6, 1.0));
        float spec = pow(max(dot(normal, normalize(vec3(-0.35, 0.65, 0.7))), 0.0), 12.0);
        vec3 color = vec3(0.96, 0.95, 0.90) + vec3(spec * 0.5);
        float alpha = clamp(slope * 0.42 + spec * 0.32, 0.0, 0.55);
        gl_FragColor = vec4(color, alpha);
      }
    `;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, vertexSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uDrops = gl.getUniformLocation(prog, 'u_drops');

    const MAX_DROPS = 10;
    const drops = new Float32Array(MAX_DROPS * 4);
    let dropCursor = 0;
    const startTime = performance.now();
    let lastDropTime = -10;
    let lastMove = { x: 0, y: 0, t: 0 };
    let rafId = 0;
    let isRunning = false;

    const render = () => {
      const t = (performance.now() - startTime) / 1000;
      if (!activeRef.current || t - lastDropTime > 1.9) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        isRunning = false;
        rafId = 0;
        return;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform4fv(uDrops, drops);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(render);
    };

    const wake = () => {
      if (!isRunning) {
        isRunning = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const pushDrop = (clientX: number, clientY: number, strength: number) => {
      const t = (performance.now() - startTime) / 1000;
      const offset = dropCursor * 4;
      drops[offset] = clientX / window.innerWidth;
      drops[offset + 1] = 1.0 - clientY / window.innerHeight;
      drops[offset + 2] = t;
      drops[offset + 3] = strength;
      dropCursor = (dropCursor + 1) % MAX_DROPS;
      lastDropTime = t;
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (!activeRef.current) return;
      const now = performance.now();
      const dist = Math.hypot(e.clientX - lastMove.x, e.clientY - lastMove.y);
      if (dist > 45 && now - lastMove.t > 75) {
        lastMove = { x: e.clientX, y: e.clientY, t: now };
        pushDrop(e.clientX, e.clientY, 0.34);
      }
    };

    const onDown = (e: PointerEvent) => {
      if (!activeRef.current) return;
      pushDrop(e.clientX, e.clientY, 1.0);
    };

    const resize = () => {
      // Lock DPR = 1 for water ripples: 4x faster on Retina displays
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}
