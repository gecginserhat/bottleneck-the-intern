// Ortak parçalar: malzemeler, dokular, geometri birleştirme.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ayrinti, KABA } from './yuzey.js';

let tohum = 7;
export const rs = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
export const ar = (a, b) => a + rs() * (b - a);

export function tuval(w, h, ciz, renk = true, tekrar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (renk) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (tekrar) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...tekrar); }
  return t;
}
const m = (color, roughness, metalness = 0, ek) => ayrinti(new T.MeshStandardMaterial({ color, roughness, metalness }), ek);
export const M = {
  beyaz: m('#d6d3ca', .44, 0, { g: .16 }), gri: m('#7d8583', .46, .2, { g: .18 }), koyu: m('#2a2f30', .5, .3, { t: 'kaba', s: 2.6, g: .3 }), yesil: m('#35564d', .42, 0, { g: .2 }), siyah: m('#141616', .8, 0, { s: 3, g: .4 }),
  celik: m('#b4babc', .34, 1, { s: 2.2, g: .16, p: .5, kir: .2 }), ham: m('#8b9091', .58, .9, { t: 'kaba', s: 1.8, g: .45, p: .5 }), turuncu: m('#e2520f', .36, 0, { g: .14 }), sari: m('#e5a40c', .42, 0, { g: .18, kir: .5 }), mavi: m('#22508c', .46, 0, { g: .18 }), kirmizi: m('#a8231a', .42, 0, { g: .16 }),
  beton: m('#a39f95', .92, 0, { t: 'kaba', s: 1.1, g: .28, kir: .5 }), tugla: m('#7b4a38', .95, 0, { t: 'kaba', s: 2, g: .8 }), ahsap: m('#b08552', .86, 0, { t: 'kaba', s: 2.4, g: .5 }), karton: m('#b08a58', .9, 0, { s: 1.2, g: .25 }),
  cam: new T.MeshStandardMaterial({ color: '#a9c8c8', roughness: .06, metalness: .2, transparent: true, opacity: .2, depthWrite: false }),
};
// Blender modellerinin malzemeleri: aynı renkler, üstüne modelin kendi gölgesi
export const MM = Object.fromEntries([['turuncu', '#e04c0c', .3, 0, { g: .12 }], ['koyu', '#23282a', .46, .35, { t: 'kaba', s: 3, g: .28 }], ['celik', '#b4babc', .28, 1, { g: .1, p: .4 }], ['siyah', '#0f1111', .62, 0, { s: 4, g: .3 }], ['gri', '#7d8583', .46, .2, {}], ['beyaz', '#d6d3ca', .44, 0, {}], ['yesil', '#2f5147', .4, 0, { g: .14 }], ['sari', '#e0a010', .38, 0, { g: .12, kir: .4 }], ['mavi', '#1f4d8a', .42, 0, { g: .12 }], ['kirmizi', '#a8231a', .4, 0, {}], ['ham', '#8b9091', .52, .9, { t: 'kaba', s: 1.8, g: .3, p: .5 }], ['tugla', '#6d4334', .95, 0, { t: 'kaba', s: 2, g: .6 }]].map(([k, c, r, me, e]) => [k, m(c, r, me, { kir: .2, ...e, ao: true })]));
// sabit: ışık hesabına katılan, yeri değişmeyen parça
export function modelKoy(parca, ata, sabit) { for (const k in parca) { const o = new T.Mesh(parca[k], MM[k]); if (sabit) o.name = 'sabit'; o.castShadow = o.receiveShadow = true; ata.add(o); } return ata; }
export const isik = (renk, guc = 1) => new T.MeshBasicMaterial({ color: new T.Color(renk).multiplyScalar(guc) });

export const kutu = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const silindir = (r1, r2, h, n = 28) => new T.CylinderGeometry(r1, r2, h, n);
export function boru(noktalar, r, n = 40) { return new T.TubeGeometry(new T.CatmullRomCurve3(noktalar.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), n, r, 10); }

// Aynı malzemedeki bütün parçaları tek çizime indirir.
const M4 = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), B = new T.Vector3(1, 1, 1);
export class Yigin {
  constructor() { this.m = new Map(); }
  ekle(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), B)); g.clearGroups?.();
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  bitir(ata, golge = true) {
    for (const [mat, l] of this.m) { const o = new T.Mesh(mergeGeometries(l), mat); o.castShadow = golge && !mat.transparent && !mat.isMeshBasicMaterial; o.receiveShadow = !mat.isMeshBasicMaterial; ata.add(o); }
    return ata;
  }
}

// Yeri hiç değişmeyen parçaları malzemeye göre tek çizimde toplar. Gölgeleri de tek, renksiz bir ağdan düşer.
export function topla(sahne) {
  sahne.updateMatrixWorld(true); const G = new Map(), sil = [], golge = [];
  const uygun = o => o.isMesh && !o.isInstancedMesh && o.visible && o.layers.mask === 1 && o.material.isMeshStandardMaterial && !o.material.transparent && !o.material.defines?.ZEMIN && o.name !== 'cati' && o.name !== 'cam' && !o.children.length;
  const al = o => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const k = o.material.uuid + Object.keys(g.attributes).sort() + !!g.index + o.castShadow; if (!G.has(k)) G.set(k, { m: o.material, golge: o.castShadow, sabit: o.name === 'sabit', l: [] }); G.get(k).l.push(g); sil.push(o); };
  for (const o of [...sahne.children]) if (uygun(o)) al(o); else if (o.isGroup) o.children.filter(c => (o.name === 'duragan' || c.name === 'sabit') && uygun(c)).forEach(al);
  sil.forEach(o => o.removeFromParent());
  for (const { m, golge: c, sabit, l } of G.values()) { const g = mergeGeometries(l), o = new T.Mesh(g, m); o.receiveShadow = true; if (sabit) o.name = 'sabit'; o.matrixAutoUpdate = false; sahne.add(o); if (c) { const p = new T.BufferGeometry(); p.setAttribute('position', g.attributes.position); if (g.index) p.setIndex(g.index); golge.push(p); } }
  const d = new T.Mesh(mergeGeometries(golge.map(g => g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]))), new T.MeshBasicMaterial()); d.name = 'golge'; d.castShadow = true; d.frustumCulled = false; d.matrixAutoUpdate = false; const r = d.geometry.drawRange; r.count = 0;
  d.onBeforeShadow = () => { r.count = Infinity; }; d.onAfterShadow = () => { r.count = 0; }; sahne.add(d); return sil.length;
}

// Kısa ömürlü parçacıklar. Kıvılcım hızı yönünde uzayan çizgi, duman kabaran ve dağılan küme olarak çizilir.
export class Parcacik {
  constructor(n, ekleme, ata) {
    this.n = n; this.i = 0; this.v = new Float32Array(n * 3); this.o = new Float32Array(n); this.sure = new Float32Array(n).fill(1); this.yer = new Float32Array(n);
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    this.p = new Float32Array(n * 3).fill(-99); this.c = new Float32Array(n * 4); this.b = new Float32Array(n * 2); this.boy = new Float32Array(n); this.renk = new Float32Array(n * 4);
    for (const [k, a, b] of [['yer', this.p, 3], ['renk', this.c, 4], ['boy', this.b, 2], ['hiz', this.v, 3]]) g.setAttribute(k, new T.InstancedBufferAttribute(a, b).setUsage(T.DynamicDrawUsage));
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: ekleme ? T.AdditiveBlending : T.NormalBlending, uniforms: { dT: { value: KABA } }, defines: ekleme ? { CIZGI: 1 } : {},
      vertexShader: `attribute vec4 renk;attribute vec3 yer,hiz;attribute vec2 boy;varying vec4 c;varying vec2 u;varying float t;void main(){c=renk;u=position.xy;t=boy.y;vec4 p=modelViewMatrix*vec4(yer,1.);
      #ifdef CIZGI
      vec3 h=(modelViewMatrix*vec4(hiz,0.)).xyz;float L=length(h.xy);vec2 y=L>.01?h.xy/L:vec2(0.,1.);p.xy+=y*u.y*(boy.x*.5+L*.028)+vec2(-y.y,y.x)*u.x*boy.x*.3;
      #else
      float a=t*6.28;p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*u*boy.x*.62;
      #endif
      gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec4 c;varying vec2 u;varying float t;uniform sampler2D dT;void main(){float d=length(u);
      #ifdef CIZGI
      float a=(1.-smoothstep(0.,1.,abs(u.x)))*(1.-smoothstep(.2,1.,abs(u.y)));gl_FragColor=vec4(c.rgb,c.a*a);
      #else
      float k=texture2D(dT,u*.17+t*7.).a*.65+texture2D(dT,u*.41-t*3.).b*.35,a=smoothstep(1.,.15,d+(k-.5)*1.3);gl_FragColor=vec4(c.rgb*(.75+.5*k+.12*u.y),c.a*a);
      #endif
      }` });
    const o = new T.Mesh(g, this.mat); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 3; ata.add(o);
  }
  at(x, y, z, vx, vy, vz, sure, boy, r, gr, b, a, yer = 0) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.o[i] = this.sure[i] = sure; this.boy[i] = boy; this.b[i * 2 + 1] = rs(); this.renk.set([r, gr, b, a], i * 4); this.yer[i] = yer; }
  adim(dt, buyume = 0) {
    for (let i = 0; i < this.n; i++) {
      if (this.o[i] <= 0) { this.b[i * 2] = 0; continue; }
      this.o[i] -= dt; const k = Math.max(0, this.o[i] / this.sure[i]), j = i * 3;
      this.v[j + 1] -= this.yer[i] * dt; for (let q = 0; q < 3; q++) this.p[j + q] += this.v[j + q] * dt;
      if (this.yer[i] && this.p[j + 1] < .03) { this.p[j + 1] = .03; this.v[j + 1] *= -.35; this.v[j] *= .6; this.v[j + 2] *= .6; }
      this.b[i * 2] = this.boy[i] * (1 + buyume * (1 - k)); this.c.set([this.renk[i * 4], this.renk[i * 4 + 1], this.renk[i * 4 + 2], this.renk[i * 4 + 3] * (buyume ? k * Math.min(1, (1 - k) * 6) : k)], i * 4);
    }
    for (const a of ['yer', 'renk', 'boy', 'hiz']) this.g.attributes[a].needsUpdate = true;
  }
}
