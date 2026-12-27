// Puts a scene on the canvas: sharp from front to back, with light that glows, strong contrast and dark edges. When the picture is too slow, it uses fewer pixels.
import * as THREE from 'three';
import { TAU, rng } from './paintbox.js';
import { GpuClock } from './gpu-clock.ts';
import { Pace } from './pace.ts';

export interface Shot { sky: THREE.Color; /** 1 is the full light, 0 is black */ light?: number; /** The colour that the camera sees when it looks up. Without it, this is the same as sky. */ above?: THREE.Color; /** 0 has all colours, 1 is only grey */ grey?: number; /** The picture stands still while the sky covers it. */ still?: boolean }
/** One plain colour over the picture, from 0 to 1. The camera looks into the sky then, and behind the colour the stage changes. */
export const cover = { k: 0, /** how far the camera looks up */ up: 0, color: new THREE.Color() };

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const BLUR = 'varying vec2 v;uniform sampler2D a;uniform vec2 d;void main(){vec4 s=texture2D(a,v)*.16;float w=.16;for(int i=1;i<7;i++){float g=exp(-float(i*i)/14.)*.16;s+=(texture2D(a,v+d*float(i))+texture2D(a,v-d*float(i)))*g;w+=2.*g;}gl_FragColor=s/w;}';
// a: the picture, b: the same picture soft and small. Its bright places glow. After that everything counts in the colours of the screen: strong contrast, cool shadows, dark edges.
const FINISH = `varying vec2 v;uniform sampler2D a,b,grain;uniform float light,grey,k;uniform vec3 plain;uniform vec2 res;
void main(){vec2 e=v-.5;vec3 c=mix(texture2D(a,v).rgb*light,plain,k);c*=(.96+.08*texture2D(grain,v*res/256.).r)*(1.-dot(e,e)*.4);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
vec3 soft=pow(max(texture2D(b,v).rgb*light*(1.-k),0.),vec3(.4545));c=1.-(1.-c)*(1.-clamp((soft-.50)*.62,0.,1.));float L=dot(c,vec3(.3,.59,.11));c=(mix(vec3(L),c,.92)-.5)*1.12+.5+vec3(-.004,.004,.020)*(1.-L);
c*=1.-smoothstep(.36,.86,length(e*vec2(1.12,1.05)))*.42;gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.3,.59,.11))),grey),1.);}`;
const material = <U extends Record<string, THREE.IUniform>>(fragmentShader: string, uniforms: U) => Object.assign(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false }), { uniforms });

function grainTexture(): THREE.Texture {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!, D = g.createImageData(n, n), r = rng(5);
  for (let i = 0; i < n * n; i++) { const q = 128 + (r() - .5) * 50; D.data[i * 4] = D.data[i * 4 + 1] = D.data[i * 4 + 2] = q; D.data[i * 4 + 3] = 255; } g.putImageData(D, 0, 0); g.globalAlpha = .10;
  for (let i = 0; i < 300; i++) { const x = r() * n, y = r() * n, a = r() * TAU, l = 6 + r() * 18; g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const q = new THREE.CanvasTexture(c); q.wrapS = q.wrapT = THREE.RepeatWrapping; return q;
}

// The shadows of three.js read 16 points of the shadow picture for each pixel. Four are enough for paper, and the graphics card has much less to do.
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), to = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
  if (from > 0 && to > from) THREE.ShaderChunk.shadowmap_pars_fragment = `${chunk.slice(0, from)}#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 cell = shadowCoord.xy * shadowMapSize - .5, f = smoothstep( .1, .9, fract( cell ) ), t = 1. / shadowMapSize, at = ( floor( cell ) + .5 ) * t;
      shadow = mix( mix( texture2DCompare( shadowMap, at, shadowCoord.z ), texture2DCompare( shadowMap, at + vec2( t.x, 0. ), shadowCoord.z ), f.x ),
        mix( texture2DCompare( shadowMap, at + vec2( 0., t.y ), shadowCoord.z ), texture2DCompare( shadowMap, at + t, shadowCoord.z ), f.x ), f.y );
    ${chunk.slice(to)}`;
}

/**
 * Puts the sun behind its target. It moves only by full points of the shadow picture, so the edges of the shadows do not flicker while the camera moves.
 * from: where the sun is, as seen from the target
 */
export function moveSun(sun: THREE.DirectionalLight, from: THREE.Vector3): void {
  const T = sun.target.position, C = sun.shadow.camera, z = from.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
  for (const [a, size] of [[x, (C.right - C.left) / sun.shadow.mapSize.x], [y, (C.top - C.bottom) / sun.shadow.mapSize.y]] as const) { const d = T.dot(a); T.addScaledVector(a, Math.round(d / size) * size - d); }
  sun.position.copy(T).add(from); sun.target.updateMatrixWorld();
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  private pace = new Pace();
  /** How long the graphics card needs for the parts of a picture */
  readonly clock: GpuClock;
  private sharp!: THREE.WebGLRenderTarget; private blurA!: THREE.WebGLRenderTarget; private blurB!: THREE.WebGLRenderTarget;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.Scene(); private flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private blur = material(BLUR, { a: { value: null as THREE.Texture | null }, d: { value: new THREE.Vector2() } });
  private finish;
  private stale = true;

  /** The canvas fills its parent. The picture is never wider than 2.1 : 1. */
  constructor(private view: HTMLCanvasElement, far = 170) {
    const gl = this.gl = new THREE.WebGLRenderer({ canvas: view, antialias: false, powerPreference: 'high-performance' });
    gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping;
    this.clock = new GpuClock(gl.getContext() as WebGL2RenderingContext);
    { const M = gl.shadowMap, draw = M.render; M.render = (...a) => { draw.apply(M, a); this.clock.shadowsReady(); }; }   // The shadows come first in each picture.
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, .3, far); this.quad.frustumCulled = false; this.flat.add(this.quad);
    const t = () => ({ value: null as THREE.Texture | null }); this.finish = material(FINISH, { a: t(), b: t(), grain: { value: grainTexture() }, light: { value: 1 }, grey: { value: 0 }, k: { value: 0 }, plain: { value: new THREE.Color() }, res: { value: new THREE.Vector2(1, 1) } });
  }

  /** The size changes at the start of the next picture. A new size empties the canvas, so a change after the drawing shows one black picture. */
  resize(): void { this.stale = true; }

  private fit(scene: THREE.Scene): void {
    this.stale = false;
    // All shadows come from one sun. Few pixels do not need a fine shadow.
    scene.traverse(o => { if (!(o instanceof THREE.DirectionalLight) || !o.castShadow) return; const S = o.shadow, n = this.pace.quality < .5 ? 1024 : 1536; if (S.mapSize.x === n) return; S.mapSize.set(n, n); S.map?.dispose(); S.map = null; });
    const B = this.view.parentElement!, W = B.clientWidth, H = B.clientHeight, target = W / H < .9 ? 1 : W / H > 2.1 ? 2.1 : W / H, w = Math.min(W, H * target), h = w / target, most = Math.sqrt(2560 * 1440 / (w * h)), dpr = Math.min(devicePixelRatio || 1, most * this.pace.quality);
    this.gl.setPixelRatio(1); this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.view.style.width = w + 'px'; this.view.style.height = h + 'px'; const x = this.view.width, y = this.view.height; for (const r of [this.sharp, this.blurA, this.blurB] as (THREE.WebGLRenderTarget | undefined)[]) { r?.dispose(); }
    this.sharp = new THREE.WebGLRenderTarget(x, y, { colorSpace: THREE.SRGBColorSpace, samples: this.pace.quality < .45 ? 2 : 4 }); const o = { colorSpace: THREE.SRGBColorSpace, depthBuffer: false }; this.blurA = new THREE.WebGLRenderTarget(x >> 2, y >> 2, o); this.blurB = new THREE.WebGLRenderTarget(x >> 2, y >> 2, o);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.finish.uniforms.res.value.set(x / Math.max(1, dpr * .9), y / Math.max(1, dpr * .9));
  }

  private pass(m: THREE.Material, target: THREE.WebGLRenderTarget | null): void { this.quad.material = m; this.gl.setRenderTarget(target); this.gl.render(this.flat, this.flatCamera); }

  render(scene: THREE.Scene, s: Shot): void {
    if (this.stale) this.fit(scene);
    const { gl, blur, sharp, blurA, blurB, clock } = this; clock.frame(); clock.part('shadow');
    gl.setRenderTarget(sharp); gl.setClearColor(cover.up && s.above || s.sky, 1); gl.clear(); gl.render(scene, this.camera); this.calls = gl.info.render.calls; this.triangles = gl.info.render.triangles; clock.part('blur');
    blur.uniforms.a.value = sharp.texture; blur.uniforms.d.value.set(1.1 / blurA.width, 0); this.pass(blur, blurA); blur.uniforms.a.value = blurA.texture; blur.uniforms.d.value.set(0, 1.1 / blurA.height); this.pass(blur, blurB); clock.part('finish');
    const u = this.finish.uniforms; u.a.value = sharp.texture; u.b.value = blurB.texture; u.light.value = s.light ?? 1; u.grey.value = s.grey ?? 0; u.k.value = cover.k; u.plain.value.copy(cover.color); this.pass(this.finish, null); clock.part(null);
  }
  calls = 0; triangles = 0;
  /** Only the plain colour, while the next stage gets ready */
  plain(): void { if (!this.sharp) return; const u = this.finish.uniforms; u.k.value = 1; u.plain.value.copy(cover.color); u.light.value = 1; u.grey.value = 0; this.pass(this.finish, null); }

  /** Builds all shaders and sends all paintings to the graphics card, before anybody sees something. Later nothing has to wait for them. */
  async warmUp(scene: THREE.Scene): Promise<void> {
    const hidden: THREE.Object3D[] = [], culled: THREE.Object3D[] = [];
    scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
    try { await this.gl.compileAsync(scene, this.camera); } catch { /* Then the first picture builds them. */ }
    this.render(scene, { sky: new THREE.Color(0), light: 0 });
    const g = this.gl.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));   // Waits until the graphics card is ready
    for (const o of hidden) o.visible = false; for (const o of culled) o.frustumCulled = true;
  }

  get quality(): number { return this.pace.quality; }
  /** Lines of the picture in real pixels */
  get lines(): number { return this.view.height; }

  /** Call it in each frame. dt: real seconds since the last one. quiet: nobody steers now, so more pixels can be tried. */
  watchSpeed(dt: number, quiet: boolean): void { if (this.pace.frame(dt, quiet, { exact: this.clock.last, atMost: this.clock.atMost })) { this.clock.forget(); this.resize(); } }
  /** Call it when another scene comes. */
  newScene(): void { this.pace.newScene(); this.clock.forget(); this.resize(); }
}
