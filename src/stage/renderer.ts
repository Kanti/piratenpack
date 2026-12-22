// Puts a scene on the canvas: depth of field, paper grain and dark edges. When the picture is too slow, it uses fewer pixels.
import * as THREE from 'three';
import { TAU, rng } from './paintbox.js';

export interface Shot { focus: number; range: number; sky: THREE.Color; /** 1 is the full light, 0 is black */ light?: number }

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const BLUR = 'varying vec2 v;uniform sampler2D a;uniform vec2 d;void main(){vec4 s=texture2D(a,v)*.16;float w=.16;for(int i=1;i<7;i++){float g=exp(-float(i*i)/14.)*.16;s+=(texture2D(a,v+d*float(i))+texture2D(a,v-d*float(i)))*g;w+=2.*g;}gl_FragColor=s/w;}';
const FINISH = `varying vec2 v;uniform sampler2D a,b,z,grain;uniform float focus,range,near,far,light;uniform vec2 res;
float dist(float d){float n=d*2.-1.;return 2.*near*far/(far+near-n*(far-near));}
void main(){float d=dist(texture2D(z,v).x);float q=smoothstep(.22,1.0,abs(d-focus)/(focus*range+.8));vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,q*.92);
c*=.86+.28*texture2D(grain,v*res/256.).r;vec2 e=v-.5;c*=1.-dot(e,e)*.55;c=clamp(c*light,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`;
const material = <U extends Record<string, THREE.IUniform>>(fragmentShader: string, uniforms: U) => Object.assign(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false }), { uniforms });

function grainTexture(): THREE.Texture {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, D = g.createImageData(n, n), r = rng(5);
  for (let i = 0; i < n * n; i++) { const q = 128 + (r() - .5) * 50; D.data[i * 4] = D.data[i * 4 + 1] = D.data[i * 4 + 2] = q; D.data[i * 4 + 3] = 255; } g.putImageData(D, 0, 0); g.globalAlpha = .10;
  for (let i = 0; i < 300; i++) { const x = r() * n, y = r() * n, a = r() * TAU, l = 6 + r() * 18; g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; return q;
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  /** Part of the full resolution, 1 is all pixels */
  quality = 1;
  private sharp!: THREE.WebGLRenderTarget; private blurA!: THREE.WebGLRenderTarget; private blurB!: THREE.WebGLRenderTarget;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.Scene(); private flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private blur = material(BLUR, { a: { value: null as THREE.Texture | null }, d: { value: new THREE.Vector2() } });
  private finish;
  private frameTime = 0; private watched = 0;

  /** The canvas fills its parent. The picture is never wider than 2.1 : 1. */
  constructor(private view: HTMLCanvasElement, far = 170) {
    const gl = this.gl = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping;
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, .3, far); this.quad.frustumCulled = false; this.flat.add(this.quad);
    const t = () => ({ value: null as THREE.Texture | null }); this.finish = material(FINISH, { a: t(), b: t(), z: t(), grain: { value: grainTexture() }, focus: { value: 10 }, range: { value: .8 }, light: { value: 1 }, near: { value: .3 }, far: { value: far }, res: { value: new THREE.Vector2(1, 1) } });
  }

  resize(): void {
    const B = this.view.parentElement!, W = B.clientWidth, H = B.clientHeight, target = W / H < .9 ? 1 : W / H > 2.1 ? 2.1 : W / H, w = Math.min(W, H * target), h = w / target, dpr = Math.min(devicePixelRatio || 1, 2) * this.quality;
    this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.view.style.width = w + 'px'; this.view.style.height = h + 'px'; const x = this.view.width, y = this.view.height; for (const r of [this.sharp, this.blurA, this.blurB] as (THREE.WebGLRenderTarget | undefined)[]) { r?.depthTexture?.dispose(); r?.dispose(); }
    this.sharp = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4 }); this.sharp.depthTexture = new THREE.DepthTexture(x, y, THREE.UnsignedIntType); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.blurA = new THREE.WebGLRenderTarget(x >> 1, y >> 1, o); this.blurB = new THREE.WebGLRenderTarget(x >> 1, y >> 1, o);
    this.camera.aspect = w / h; this.finish.uniforms.res.value.set(x / Math.max(1, dpr * .9), y / Math.max(1, dpr * .9));
  }

  private pass(m: THREE.Material, target: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.gl.setRenderTarget(target); this.gl.render(this.flat, this.flatCamera); }

  render(scene: THREE.Scene, s: Shot): void {
    const { gl, blur, sharp, blurA, blurB } = this; gl.setRenderTarget(sharp); gl.setClearColor(s.sky, 1); gl.clear(); gl.render(scene, this.camera);
    blur.uniforms.a.value = sharp.texture; blur.uniforms.d.value.set(1.5 / blurA.width, 0); this.pass(blur, blurA); blur.uniforms.a.value = blurA.texture; blur.uniforms.d.value.set(0, 1.5 / blurA.height); this.pass(blur, blurB);
    const u = this.finish.uniforms; u.a.value = sharp.texture; u.b.value = blurB.texture; u.z.value = sharp.depthTexture; u.focus.value = s.focus; u.range.value = s.range; u.light.value = s.light ?? 1; this.pass(this.finish, null);
  }

  /** Call it in each frame with the real time since the last one. Slow pictures get fewer pixels. */
  watchSpeed(dt: number): void {
    if (dt > 1 || (this.watched += dt) < 4) return;             // The first seconds are always slow. A hidden tab makes long breaks.
    this.frameTime += (dt - this.frameTime) * (1 - Math.exp(-dt * 1.5));
    if (this.frameTime > .026 && this.quality > .45) { this.quality = Math.max(.45, this.quality * Math.min(.85, Math.max(.6, Math.sqrt(.018 / this.frameTime)))); this.frameTime = .016; this.resize(); }
  }
}
