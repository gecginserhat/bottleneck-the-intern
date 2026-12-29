// Yüzey ayrıntısı ve sekme ışığı. Bütün standart malzemeler bu iki eklemeden geçer.
import * as T from 'three';

// Döşenebilir gürültüden pürüz dokusu: RG = yüzey eğimi (normal), B = pürüz oynaması, A = kir
function doku(n, katlar, cizik, guc, tohum) {
  let s = tohum; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), y = new Float32Array(n * n), k = new Float32Array(n * n);
  const ekle = (h, f, g) => { const L = Float32Array.from({ length: f * f }, r); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n * f, z = j / n * f, a = x | 0, b = z | 0; let u = x - a, v = z - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a2 = (a + 1) % f, b2 = (b + 1) % f; h[j * n + i] += g * ((L[b * f + a] * (1 - u) + L[b * f + a2] * u) * (1 - v) + (L[b2 * f + a] * (1 - u) + L[b2 * f + a2] * u) * v - .5); } };
  for (const [f, g] of katlar) ekle(y, f, g); ekle(k, 4, .7); ekle(k, 9, .5); ekle(k, 27, .35);
  for (let c = 0; c < cizik; c++) { let x = r() * n, z = r() * n; const a = r() * 6.28, L = 8 + r() * n * .3, d = .25 + r() * .5; for (let i = 0; i < L; i++) { y[(((z | 0) % n + n) % n) * n + (((x | 0) % n + n) % n)] -= d; x += Math.cos(a); z += Math.sin(a); } }
  const o = new Uint8Array(n * n * 4), h = (i, j) => y[((j + n) % n) * n + ((i + n) % n)], c = v => Math.max(0, Math.min(255, v)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 4; o[q] = c(127.5 + (h(i - 1, j) - h(i + 1, j)) * guc * 127); o[q + 1] = c(127.5 + (h(i, j - 1) - h(i, j + 1)) * guc * 127); o[q + 2] = c(127.5 + (k[j * n + i] * .75 + h(i, j) * .4) * 127); o[q + 3] = c(127.5 + k[j * n + i] * 150); }
  const t = new T.DataTexture(o, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const INCE = doku(256, [[32, .5], [64, .55], [128, .3]], 60, 1.1, 11), KABA = doku(256, [[8, .8], [21, .9], [53, .7], [120, .6]], 0, 1.5, 29);

// Pişirilmiş ışık hacmi: fabrikanın içindeki her noktada altı yönden gelen sekmiş ışık (Blender Cycles)
export const G = { gH: { value: null }, gA: { value: new T.Vector3() }, gB: { value: new T.Vector3(1, 1, 1) }, gN: { value: new T.Vector3(1, 1, 1) }, gG: { value: 1 }, gZ: { value: null }, gW: { value: new T.Vector4(1, 1, 1, 0) }, gR: { value: [0, 1, 2, 3].map(() => new T.Color(1, 1, 1)) }, gS: { value: new T.Vector4(1, 1, 1, 1) } };
let V = null, karma = null;
export function hacimKur(v, zemin) {
  V = v; const [x, y, z] = v.n, d = new Uint16Array(x * y * z * 6 * 4); karma = new T.Data3DTexture(d, x, y, z * 6); karma.format = T.RGBAFormat; karma.type = T.HalfFloatType; karma.minFilter = karma.magFilter = T.LinearFilter; karma.unpackAlignment = 1;
  G.gH.value = karma; G.gA.value.set(...v.a); G.gB.value.set(...v.b); G.gN.value.set(x, y, z); G.gZ.value = zemin; ['gunes', 'gok', 'ates', 'lamba'].forEach((k, i) => G.gS.value.setComponent(i, v.zemin[k]));
}
// Dört pişirme (güneş, gök, ateş, lamba) o anki ışığa göre karışır
export function isikKar(w) { // w: { gunes:[renk, güç], ... }
  if (!V) return; const K = ['gunes', 'gok', 'ates', 'lamba'], d = karma.image.data, n = d.length / 4, c = K.map(k => new T.Color(w[k][0]).multiplyScalar(w[k][1])), H = T.DataUtils.toHalfFloat; K.forEach((k, i) => { G.gR.value[i].copy(c[i]); });
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { let t = 0; for (let k = 0; k < 4; k++) { const e = V.hac[K[k]], x = e.v[i * 3 + q] / 255; t += x * x * e.olc * [c[k].r, c[k].g, c[k].b][q]; } d[i * 4 + q] = H(Math.min(60, t)); }
  karma.needsUpdate = true;
}
const HAC = `uniform highp sampler3D gH;uniform vec3 gA,gB,gN;uniform float gG;
vec3 gY(vec3 u,float k){return texture(gH,vec3(u.xy,(clamp(u.z*gN.z,.5,gN.z-.5)+k*gN.z)/(gN.z*6.))).rgb;}
vec3 sekme(vec3 p,vec3 n){p+=n*.35;vec3 u=(clamp((p-gA)/(gB-gA),0.,1.)*(gN-1.)+.5)/gN,w=n*n;return (w.x*gY(u,n.x>0.?0.:1.)+w.y*gY(u,n.y>0.?2.:3.)+w.z*gY(u,n.z>0.?4.:5.))*gG;}\n`;
const C = T.ShaderChunk; C.lights_pars_begin = C.lights_pars_begin + `\n#if defined(STANDARD)&&!defined(ISIKSIZ)\n${HAC}\n#endif\n`;
C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `
#if defined(STANDARD)&&!defined(ISIKSIZ)
 {vec3 gW3=cameraPosition-inverseTransformDirection(vViewPosition,viewMatrix)*length(vViewPosition),gN3=inverseTransformDirection(geometryNormal,viewMatrix);
 #ifdef ZEMIN
 gL=zeminIsik();
 #else
 gL=sekme(gW3,gN3);
 #endif
 irradiance+=gL;}
#else
 iblIrradiance += getIBLIrradiance( geometryNormal );
#endif`).replace('radiance += iblRadiance;', `
#if defined(STANDARD)&&!defined(ISIKSIZ)
 iblRadiance*=mix(.35,1.,smoothstep(0.,1.6,dot(gL,vec3(.33))));
#endif
 radiance += iblRadiance;`);
C.lights_fragment_begin = 'vec3 gL=vec3(1.);\n' + C.lights_fragment_begin;
const bagla = s => { Object.assign(s.uniforms, G); }; T.MeshStandardMaterial.prototype.onBeforeCompile = bagla; T.MeshPhysicalMaterial.prototype.onBeforeCompile = bagla;

// Ayrıntı: konuma göre, en baskın eksenden izdüşürülen pürüz. { t: 'ince'|'kaba', s: tekrar/metre, g: eğim gücü, p: pürüz oynaması, kir: ayak dibi kiri, ao: modelin kendi kapanması }
export function ayrinti(m, { t = 'ince', s = 1.6, g = .35, p = .3, kir = .35, ao = false, on } = {}) {
  const u = { aT: { value: t === 'ince' ? INCE : KABA }, aK: { value: KABA }, aP: { value: new T.Vector4(s, g, p, kir) } };
  m.onBeforeCompile = c => { bagla(c); Object.assign(c.uniforms, u);
    c.vertexShader = `varying vec3 aY,aN;varying float aW;${ao ? 'attribute vec2 oz;varying vec2 vOz;' : ''}\n` + c.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\naY=position;aN=normal;${ao ? 'vOz=oz;' : ''}`).replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\naW=(modelMatrix*w).y;}');
    c.fragmentShader = `varying vec3 aY,aN;varying float aW;uniform sampler2D aT,aK;uniform vec4 aP;uniform mat3 normalMatrix;${ao ? 'varying vec2 vOz;' : ''}vec4 aO;vec3 aE;\n` + c.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{vec3 b=abs(aN);vec2 q=b.x>b.y&&b.x>b.z?aY.zy:b.y>b.z?aY.xz:aY.xy;aE=b;aO=texture2D(aT,q*aP.x);float k=texture2D(aK,q*.23+.31).a;diffuseColor.rgb*=1.-aP.w*smoothstep(.75,0.,aW+(k-.5)*1.1)*.75-.16*aP.w*smoothstep(.55,.8,k);${ao ? 'diffuseColor.rgb*=mix(.35,1.,vOz.y);' : ''}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(aO.b-.5)*aP.z*1.6,.05,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 e=(aO.rg*2.-1.)*aP.y;vec3 d=aE.x>aE.y&&aE.x>aE.z?vec3(0.,e.y,e.x):aE.y>aE.z?vec3(e.x,0.,e.y):vec3(e,0.);normal=normalize(normal+normalMatrix*d);}');
    on?.(c); };
  m.customProgramCacheKey = () => 'a' + t + ao + (on ? on.toString().length : ''); return m;
}
export { INCE, KABA, bagla };
