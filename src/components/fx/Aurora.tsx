import { useEffect, useRef } from 'react';
import { useInView, useIsDark, useReducedMotionPref } from '@/hooks/useFx';

/**
 * Animated aurora ribbon rendered with a single WebGL fragment shader (no deps).
 * Pauses offscreen / in background tabs, renders one still frame for reduced motion,
 * and silently renders nothing if WebGL is unavailable.
 */

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform float uAmp;
uniform float uBlend;
uniform float uAlpha;
uniform float uLight;

vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy));
  vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz;
  x12.xy-=i1;
  i=mod(i,289.0);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m;m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0;
  vec3 h=abs(x)-0.5;
  vec3 ox=floor(x+0.5);
  vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g;
  g.x=a0.x*x0.x+h.x*x0.y;
  g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}

void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 ramp=uv.x<0.5?mix(uC0,uC1,uv.x*2.0):mix(uC1,uC2,(uv.x-0.5)*2.0);
  float h=snoise(vec2(uv.x*2.0+uTime*0.1,uTime*0.25))*0.5*uAmp;
  h=exp(h);
  h=(uv.y*2.0-h+0.2);
  float intensity=0.6*h;
  float a=smoothstep(0.2-uBlend*0.5,0.2+uBlend*0.5,intensity);
  if(uLight>0.5){
    // light theme: pure hue at partial alpha -> pastel tint over white (no grey muddiness)
    float A=a*clamp(intensity,0.0,1.0)*uAlpha;
    gl_FragColor=vec4(ramp*A,A);
  }else{
    vec3 col=intensity*ramp;
    gl_FragColor=vec4(col*a,a)*uAlpha;
  }
}`;

const hex = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

type AuroraProps = {
  colors?: [string, string, string];
  amplitude?: number;
  blend?: number;
  speed?: number;
  className?: string;
};

export function Aurora({
  colors = ['#3186fc', '#8b5cf6', '#22d3ee'],
  amplitude = 1.1,
  blend = 0.55,
  speed = 0.6,
  className = '',
}: AuroraProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef);
  const dark = useIsDark();
  const reduced = useReducedMotionPref();
  const themeRef = useRef({ alpha: 1, light: 0 });
  themeRef.current = dark ? { alpha: 0.95, light: 0 } : { alpha: 0.5, light: 1 };

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !inView) return;
    // A fresh canvas per run: a lost context can never be revived, and StrictMode /
    // scrolling away both tear this effect down. Cleanup disposes the context explicitly.
    const canvas = document.createElement('canvas');
    canvas.className = 'block h-full w-full';
    wrap.appendChild(canvas);
    const dispose = () => {
      canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      canvas.remove();
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('[Aurora] shader:', gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (import.meta.env.DEV) console.warn('[Aurora] link:', gl.getProgramInfoLog(prog));
      dispose();
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const [uTime, uRes, uAlpha, uLight] = [u('uTime'), u('uRes'), u('uAlpha'), u('uLight')];
    gl.uniform3fv(u('uC0'), hex(colors[0]));
    gl.uniform3fv(u('uC1'), hex(colors[1]));
    gl.uniform3fv(u('uC2'), hex(colors[2]));
    gl.uniform1f(u('uAmp'), amplitude);
    gl.uniform1f(u('uBlend'), blend);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(wrap.clientWidth * dpr));
      const h = Math.max(1, Math.floor(wrap.clientHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      gl.uniform1f(uTime, ((now - t0) / 1000) * speed);
      gl.uniform1f(uAlpha, themeRef.current.alpha);
      gl.uniform1f(uLight, themeRef.current.light);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      dispose();
    };
    // colors are a tuple literal; join keeps the dep stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduced, amplitude, blend, speed, colors.join()]);

  return (
    <div ref={wrapRef} aria-hidden className={`pointer-events-none absolute inset-0 ${className}`} />
  );
}
