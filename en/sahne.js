// 3D sahne: kamera, ışık, görüntü işleme ve döngü. Kuralları bilmez, akis.js ne derse onu çizer.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Parcacik, topla, ar, rs } from '../temel.js';
import { modelYukle, MODEL, isikVeri } from '../model.js';
import { ayrinti, bagla, hacimKur, isikKar, G, KABA } from '../yuzey.js';
import { Hacim } from '../hacim.js';
import { disKur } from '../dis.js';
import { bina, X0, X1, Z0, Z1 } from '../bina.js';
import { konveyor, Robot, dokum, cnc, boya, tasiyici, citler, kulceSahasi, sogutucu, boyaSeti, forklift } from '../makineler.js';
import { KALIP, AYNA, AYNA2, ROBOTLAR, ROBOT2, S } from '../yerlesim.js';
import { Akis, ADIM, OLCEK } from './akis.js';
import { insanlar, insan } from '../insan.js';

const az = matchMedia('(prefers-reduced-motion:reduce)').matches, telefon = Math.min(innerWidth, innerHeight) < 700, nefes = () => new Promise(r => setTimeout(r));
export const YERI = [[-7.7, 4.7, -3.1], [4.6, 3.75, -6.2], [6.6, 3.35, 2.3], [-5.2, 3.1, 3]];

export async function sahneKur(tuval, cub) {
cub(20); const modeller = modelYukle(k => cub(20 + k * 25)); await Promise.race([document.fonts.load('700 40px "Saira Semi Condensed"'), new Promise(r => setTimeout(r, 1200))]).catch(() => {}); await modeller; await nefes();

const cizer = new T.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance' });
cizer.toneMapping = T.ACESFilmicToneMapping; cizer.shadowMap.enabled = true; cizer.shadowMap.type = T.PCFShadowMap;
const sahne = new T.Scene(), kam = new T.PerspectiveCamera(30, 1, 2, 140); kam.layers.enable(1);

// Işık
const gunes = new T.DirectionalLight('#ffd9a6', 7); gunes.position.set(-14, 15, -9); gunes.target.position.set(0, 0, 0); gunes.castShadow = true;
gunes.shadow.mapSize.set(telefon ? 2048 : 3072, telefon ? 2048 : 3072); Object.assign(gunes.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 45 }); gunes.shadow.bias = -.0004; gunes.shadow.normalBias = .025; gunes.shadow.radius = 2.5; sahne.add(gunes, gunes.target);
const ocak = new T.PointLight('#ff6a1a', 60, 11, 1.7); ocak.position.set(-8.4, 3.5, -4.6); sahne.add(ocak);
const tepe = [[-1.5, -2.5], [2.5, 4.2]].map(([x, z]) => { const l = new T.SpotLight('#ffe2b4', 0, 14, 1.05, .8, 1.4); l.position.set(x, 6.4, z); l.target.position.set(x, 0, z); sahne.add(l, l.target); return l; });

cub(45); await nefes();
const b = bina(sahne, []), dis = await disKur(sahne, telefon, cizer, az);
if (isikVeri) { const zt = await new T.TextureLoader().loadAsync(isikVeri.zeminR); zt.colorSpace = T.NoColorSpace; zt.generateMipmaps = false; zt.minFilter = T.LinearFilter; zt.flipY = false; hacimKur(isikVeri, zt); }
cub(65); await nefes();
const rulo = konveyor(sahne), dk = dokum(sahne), cn = cnc(sahne), by = boya(sahne), arac = tasiyici(sahne), saha = kulceSahasi(sahne, -9.15, .35), cit = citler(sahne); forklift(sahne, 6.75, 6.25, Math.PI + .05);
const kol = ROBOTLAR.map(q => new Robot(sahne, ...q)), kisi = insanlar(sahne);

// Oyuncunun ekleyip çıkardığı donanım. İlk eklendiğinde kurulur, çıkarılınca gizlenir.
const ek = {}, kisiKoy = (g, x, z, a, o) => { const i = insan(o); i.position.set(x, 0, z); i.rotation.y = a; g.add(i); }, KUR = {
  tezgah2: g => { ek.cn = cnc(g, AYNA2); ek.cn.ic.intensity = cn.ic.intensity; ek.kol = new Robot(g, ...ROBOT2); }, sogutma: g => sogutucu(g, -5.75, -7), kabin: g => boyaSeti(g, 8.55, 1.75), forklift: g => forklift(g, 2.6, 6.3, .12), paletci: g => { const a = tasiyici(g); a.position.set(-9.9, 0, 3.55); },
  dokumcu: g => kisiKoy(g, -5.9, -5.35, -1.2, { poz: 'bel' }), operator2: g => kisiKoy(g, 6.75, -5.1, -2.2, { poz: 'dur', sac: true }), bakimci: g => kisiKoy(g, 1.2, -1.1, 2.6, { poz: 'tablet' }) };
function donat(l) { for (const k in KUR) { const v = l.includes(k); if (v && !ek['g_' + k]) { const g = ek['g_' + k] = new T.Group(); KUR[k](g); sahne.add(g); } if (ek['g_' + k]) ek['g_' + k].visible = v; } cit.visible = !l.includes('tezgah2'); }

// Jantlar: tek çizimde hepsi, her birinin rengi ve ısısı ayrı
const jg = MODEL.jant.jant.jant; jg.setAttribute('isi', new T.InstancedBufferAttribute(new Float32Array(90), 1)); jg.setAttribute('kus', new T.InstancedBufferAttribute(new Float32Array(90), 1));
const jm = new T.MeshStandardMaterial({ metalness: .92, roughness: .3 });
jm.onBeforeCompile = s => { bagla(s); s.uniforms.dT = { value: KABA }; s.vertexShader = 'attribute float isi,kus;attribute vec2 oz;varying float vIsi,vKus;varying vec3 vYer;varying vec2 vOz;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIsi=isi;vKus=kus;vYer=position;vOz=oz;');
  // Parlak yüz: tezgâhtan çıkan kol yüzleri çıplak alüminyum kalır, boya çukurda tutar. kus: reddedilen jantta pütürlü, donuk lekeler
  s.fragmentShader = 'varying float vIsi,vKus;varying vec3 vYer;varying vec2 vOz;uniform sampler2D dT;uniform mat3 normalMatrix;\n' + s.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 d1=texture2D(dT,vYer.xz*2.3+vYer.y*1.7),d2=texture2D(dT,vYer.xz*7.+vYer.yx*5.);float lK=vKus*smoothstep(.42,.6,d1.a*.6+d2.b*.4);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.6+vec3(.11,.1,.085),lK*.85)*mix(.3,1.,vOz.y);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalMatrix*vec3(d2.r-.5,0.,d2.g-.5)*(.1+.35*lK+.35*vIsi));')
    .replace('#include <emissivemap_fragment>', 'float q=clamp(vIsi,0.,1.),kb=q*(.88+.26*(d1.a-.5)+.2*(d2.b-.5))+.16*q*(1.-vOz.y);totalEmissiveRadiance+=vec3(3.1,.42,.035)*pow(max(kb,0.),2.4)+vec3(2.1,1.35,.32)*pow(max(kb,0.),7.);')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness+.35*vIsi+.5*lK+(d2.b-.5)*.22-.05*vOz.x,.06,1.);'); };
const jantlar = new T.InstancedMesh(jg, jm, 90); jantlar.castShadow = jantlar.receiveShadow = true; jantlar.frustumCulled = false; sahne.add(jantlar);
// Ret etiketi: kontrol kapısının reddettiği jantın göbeğine yapışan kırmızı kâğıt
const etk = new T.InstancedMesh(new T.BoxGeometry(.2, .012, .15), new T.MeshStandardMaterial({ color: '#d8281a', roughness: .8 }), 40); etk.frustumCulled = false; etk.count = 0; sahne.add(etk);
const kivilcim = new Parcacik(420, true, sahne), duman = new Parcacik(150, false, sahne);
let akis = new Akis({}, 1), anahtar = '';
const RENK = ['#17191b', '#8a5526', '#c9cdce', '#17191b'].map(c => new T.Color(c)), HAM = new T.Color('#8f9495'), PARLAK = new T.Color('#eceeee'), cR = new T.Color(), cO = new T.Object3D();
function kaydet(o) { // her jantın yeri, rengi, sıcaklığı
  let i = 0; etk.count = 0; for (const j of akis.jant) { cO.position.copy(j.p); cO.rotation.set(0, j.a, 0); cO.updateMatrix(); o.setMatrixAt(i, cO.matrix); cR.copy(HAM).lerp(PARLAK, j.ton).lerp(RENK[j.renk], j.boya); o.setColorAt(i, cR); o.geometry.attributes.isi.array[i] = j.isi; o.geometry.attributes.kus.array[i] = j.ret && !j.olcu ? j.boya : 0; if (j.ret && j.s >= S.kapi && etk.count < 40) { cO.position.y += .2; cO.updateMatrix(); etk.setMatrixAt(etk.count++, cO.matrix); } i++; }
  o.count = i; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; o.geometry.attributes.isi.needsUpdate = o.geometry.attributes.kus.needsUpdate = etk.instanceMatrix.needsUpdate = true;
  akis.robot.forEach((r, k) => kol[k].isle(r)); if (akis.robot2) ek.kol?.isle(akis.robot2); arac.position.copy(akis.aracYer);
}

// Parlak zemin: sahnenin aynadaki görüntüsü, pürüze göre bulanık
const ayna = new Reflector(new T.PlaneGeometry(1, 1), { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: .002 }); ayna.rotation.x = -Math.PI / 2; ayna.position.y = .004; ayna.updateMatrixWorld();
const yT = { value: ayna.getRenderTarget().texture }, yM = { value: new T.Matrix4() }, yG = { value: 1 }, tersA = ayna.matrixWorld.clone().invert(), yagis = { value: 0 }; dis.ayna({ yT, yM, yG });
ayrinti(b.zeminM, { t: 'ince', s: .9, g: .1, p: .3, kir: 0, on: s => { Object.assign(s.uniforms, { yT, yM, yG, yagis }); s.vertexShader = 'uniform mat4 yM;varying vec4 vY;varying vec3 vD;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvD=(modelMatrix*vec4(position,1.)).xyz;vY=yM*vec4(vD,1.);');
  s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D yT,gZ;uniform float yG,yagis;uniform vec3 gR[4];uniform vec4 gS;varying vec4 vY;varying vec3 vD;float isl=0.;
  vec3 zk(vec2 u,vec2 k){vec3 c=texture2D(gZ,(clamp(u,.003,.997)+k)*.5).rgb;return c*c;}
  vec3 zeminIsik(){vec2 u=(vD.xz-vec2(${X0}.,${Z0}.))/vec2(${X1 - X0}.,${Z1 - Z0});return zk(u,vec2(0.))*gS.x*gR[0]+zk(u,vec2(1.,0.))*gS.y*gR[1]+zk(u,vec2(0.,1.))*gS.z*gR[2]+zk(u,vec2(1.,1.))*gS.w*gR[3];}
  void main() {`)
    // Kapıdan giren su ve kabin yıkamasından kalan ıslaklık
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{float k=texture2D(aK,vD.xz*.085+.13).a*.7+texture2D(aK,vD.xz*.31).a*.3,y=max(smoothstep(4.2,.6,length((vD.xz-vec2(-8.4,5.9))*vec2(.55,1.1))),max(smoothstep(2.6,.5,length((vD.xz-vec2(8.75,1.2))*vec2(1.1,.6))),smoothstep(3.,.4,length((vD.xz-vec2(3.4,6.3))*vec2(.5,1.4)))*.8));y=max(y,yagis*1.25*smoothstep(3.6,.4,length((vD.xz-vec2(-9.4,5.2))*vec2(.62,.8))));isl=smoothstep(.62,.7,k*.75+y*.42);roughnessFactor=mix(roughnessFactor,.035,isl);diffuseColor.rgb*=1.-.42*isl;aO.rg=mix(aO.rg,vec2(.5),isl);}`)
    .replace('#include <opaque_fragment>', `{vec2 u=vY.xy/vY.w+(aO.rg-.5)*.02;float r=.0012+.03*roughnessFactor*roughnessFactor;vec3 k=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*2.4,d=sqrt((float(i)+.5)/12.)*r;k+=min(texture2D(yT,u+vec2(cos(a)*.7,sin(a)*1.6)*d).rgb,vec3(5.));}
  float f=mix(.055,.09,isl)+.94*pow(clamp(1.-dot(normalize(vViewPosition),normal),0.,1.),4.2);outgoingLight+=k/12.*f*(1.12-roughnessFactor)*yG;}\n#include <opaque_fragment>`); } });

// Son işlemler
const hedef = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) }), kat = new EffectComposer(cizer, hedef);
kat.addPass(new RenderPass(sahne, kam));
// Köşe ve temas gölgesi (ekran uzayında ortam kapanması): parçaları yere bastıran şey
class Kapanma extends ShaderPass { render(c, y, o, ...k) { derin = this.uniforms.tD.value = o.depthTexture; this.uniforms.P.value.copy(kam.projectionMatrix); this.uniforms.I.value.copy(kam.projectionMatrixInverse); super.render(c, y, o, ...k); } }
const kap = new Kapanma({ uniforms: { tDiffuse: { value: null }, tD: { value: null }, P: { value: new T.Matrix4() }, I: { value: new T.Matrix4() }, px: { value: new T.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse,tD;uniform mat4 P,I;uniform vec2 px;varying vec2 u;
  vec3 yer(vec2 q){vec4 p=I*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return p.xyz/p.w;}
  void main(){vec4 c=texture2D(tDiffuse,u);if(texture2D(tD,u).r>.9999){gl_FragColor=vec4(c.rgb,1.);return;}vec3 o=yer(u),a=yer(u+vec2(px.x,0.)),b=yer(u-vec2(px.x,0.)),d=yer(u+vec2(0.,px.y)),e=yer(u-vec2(0.,px.y));
  vec3 dx=abs(a.z-o.z)<abs(o.z-b.z)?a-o:o-b,dy=abs(d.z-o.z)<abs(o.z-e.z)?d-o:o-e,n=normalize(cross(dx,dy));float t=0.,g=0.;{vec2 h=mod(floor(gl_FragCoord.xy),4.);g=6.2832*fract((h.x*5.+h.y*4.*2.75+mod(h.x*h.y,3.)*3.)/16.+.03);}
  for(int i=0;i<14;i++){float k=(float(i)+fract(g*3.1))/14.,r=mix(.05,.85,k*k),w=g+float(i)*2.4;vec2 q=u+vec2(cos(w)*P[0][0],sin(w)*P[1][1])*r*.5/-o.z;vec3 v=yer(q)-o;float m=length(v);t+=max(0.,dot(v/m,n)-.12)*(1.-smoothstep(.5,1.3,m));}
  float s=1.-clamp(t/14.*1.9,0.,.82);float l=dot(c.rgb,vec3(.33));gl_FragColor=vec4(c.rgb,mix(s,1.,smoothstep(1.5,3.,l)));}` }); kat.addPass(kap);
// 4x4 desenli gürültüyü derinliğe saygılı 4x4 ortalamayla siler
class Duzelt extends ShaderPass { render(c, y, o, ...k) { this.uniforms.tD.value = derin; this.uniforms.hG.value = kalite > 1 ? 1 : 0; if (kalite > 1) hac.ciz(c, derin, t); super.render(c, y, o, ...k); } }
const hac = new Hacim(kam, gunes, new T.Box3(new T.Vector3(X0, 0, Z0), new T.Vector3(X1, 5.9, Z1)), KABA); let derin = null; const duz = new Duzelt({ uniforms: { tDiffuse: { value: null }, tD: { value: null }, tH: { value: null }, hG: { value: 1 }, px: kap.uniforms.px }, vertexShader: kap.material.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse,tD,tH;uniform float hG;uniform vec2 px;varying vec2 u;float z(vec2 q){return 1./(1.0001-texture2D(tD,q).r);}void main(){vec4 c=texture2D(tDiffuse,u);if(any(isnan(c))||any(isinf(c)))c=vec4(.2,.2,.2,1.);c=min(c,vec4(200.));float o=z(u),t=0.,w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=u+(vec2(i,j)-1.5+.01)*px;float k=max(.0001,1.-abs(z(q)-o)/o*40.);t+=texture2D(tDiffuse,q).a*k;w+=k;}float s=t/w;vec3 h=vec3(0.);if(hG>0.){for(int i=0;i<4;i++)for(int j=0;j<4;j++)h+=min(texture2D(tH,u+(vec2(i,j)-1.5)*px*2.).rgb,vec3(8.));h/=16.;}gl_FragColor=vec4(c.rgb*mix(s*s,s,.35)+h,1.);}` }); duz.uniforms.px = kap.uniforms.px; duz.uniforms.tH.value = hac.rt.texture; kat.addPass(duz);
// Tek bir bozuk piksel parlama adımında bütün ekrana siyah yayılır. Düşük kalitede bu işi gören ayrı süzgeç
const temiz = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: kap.material.vertexShader, fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);if(any(isnan(c))||any(isinf(c)))c=vec4(.2,.2,.2,1.);gl_FragColor=vec4(min(c.rgb,vec3(200.)),1.);}' }); kat.addPass(temiz);
const parla = new UnrealBloomPass(new T.Vector2(256, 256), .26, .5, 1.7); kat.addPass(parla); kat.addPass(new OutputPass());
const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, z: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform sampler2D tDiffuse;uniform float z;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+z)*43758.5453);}void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c=mix(c*vec3(.95,1.,1.05),c*vec3(1.03,1.,.955),smoothstep(.15,.75,l));c=(c-.5)*1.05+.5;float v=length((u-.5)*vec2(.9,1.));c*=1.-.32*smoothstep(.42,.86,v);c+=(h(u)-.5)*.022;gl_FragColor=vec4(c,1.);}' });
kat.addPass(film);

// Gündüz ve gece
const pm = new T.PMREMGenerator(cizer); let gece = false, ortam;
const YUK = {
  false: { a: '#d8d2c4', g: 6.2, gr: '#ffd29a', dis: ['#c4d6e6', .95], c: '#e6f0f4', cg: 1.5, o: 16, t: 0, e: .62, h: 1.15, at: 1, ex: 1.08, i: [4, 8], isik: { gunes: ['#ffd29a', 9], gok: ['#d6e2ec', 1.85], ates: ['#ffffff', 1.2], lamba: ['#fff', 0] } },
  true: { a: '#1b2835', g: 1, gr: '#9cc0ff', dis: ['#4a6f98', .62], c: '#2a4560', cg: .7, o: 70, t: 95, e: .6, h: 3, at: 2.4, ex: 1.1, i: [12, 20], isik: { gunes: ['#9cc0ff', .75], gok: ['#6f98c6', .42], ates: ['#ffffff', 2.3], lamba: ['#ffe2b4', 330] } } };
// Hava yalnız görüntüdür, üretimi ve sonuçları etkilemez
const HAVA = {
  acik: { false: {}, true: {} },
  bulutlu: { false: { a: '#c3c8c9', g: 2.4, gr: '#ffe9cc', dis: ['#cbd6de', 1.15], h: .6, isik: { gunes: ['#ffe9cc', 3.6], gok: ['#dbe3e8', 2.15], ates: ['#ffffff', 1.25], lamba: ['#fff', 0] } }, true: { g: .7, a: '#19232d' } },
  yagmurlu: { false: { a: '#8e9aa2', g: .8, gr: '#e4ebf2', dis: ['#a9b8c4', 1.0], c: '#b4c4cf', cg: 1.05, o: 34, t: 62, h: .5, at: 1.5, i: [8, 14], isik: { gunes: ['#e4ebf2', 1.1], gok: ['#bccad5', 1.55], ates: ['#ffffff', 1.6], lamba: ['#ffe2b4', 215] } }, true: { a: '#1b2632', g: .8, dis: ['#54789c', 1.0] } } };
const GOKYUZU = { acik: { bulut: .42, islak: 0, yag: 0, pus: 46 }, bulutlu: { bulut: .85, islak: 0, yag: 0, pus: 42 }, yagmurlu: { bulut: 1, islak: 1, yag: 1, pus: 30 } }, ZEN = { acik: ['#4f8ac6', '#0b131f'], bulutlu: ['#7d95aa', '#0c131c'], yagmurlu: ['#6d7a85', '#0a1017'] };
let hava = 'acik';
function vardiya(g, h = hava) {
  gece = g; hava = h; const y = { ...YUK[g], ...HAVA[h][g] }; yagis.value = GOKYUZU[h].islak; sahne.background = new T.Color(y.a); document.body.style.background = y.a; gunes.intensity = y.g; gunes.color.set(y.gr); b.camP.color.set(y.c).multiplyScalar(y.cg); ocak.userData.g = y.o; ocak.intensity = y.o; tepe.forEach(l => l.intensity = y.t); cizer.toneMappingExposure = y.ex; cn.ic.intensity = y.i[0]; if (ek.cn) ek.cn.ic.intensity = y.i[0]; by.ic.intensity = y.i[1];
  isikKar(y.isik); dis.isik(y.gr, y.g, y.dis, y.a, { ...GOKYUZU[h], zen: ZEN[h][+g] }); hac.u.gR.value.set(y.gr).multiplyScalar(y.g * y.h * .16); hac.u.gt.value.set('#ff7a26').multiplyScalar(y.at);
  sahne.environment = null; const e = pm.fromScene(sahne, .03, .1, 60, { position: new T.Vector3(.5, 2.2, .8), size: 256 }).texture; ortam?.dispose(); ortam = e; sahne.environment = e; sahne.environmentIntensity = y.e; jm.envMap = e; jm.envMapIntensity = g ? 1.35 : 1.3; jm.needsUpdate = true;
}

// Kamera
const kon = new OrbitControls(kam, tuval); Object.assign(kon, { enableDamping: true, dampingFactor: .07, minDistance: 6, maxDistance: 95, minPolarAngle: .35, maxPolarAngle: 1.5, minAzimuthAngle: -.35, maxAzimuthAngle: 1.75, screenSpacePanning: false });
const BAK = [{ h: [-1.2, .6, -.3], y: .72, e: .98, d: 1 }, { h: [-7, 1.7, -4.2], y: .62, e: 1.17, d: 11 }, { h: [3.5, 1.25, -5], y: -.12, e: 1.1, d: 10 }, { h: [6.4, 1.2, 1.2], y: .95, e: 1.1, d: 11 }, { h: [-5.6, .9, 3.6], y: .72, e: 1.1, d: 11 },
  // izleme ve ölçme açıları: hem makine hem önündeki bant görünsün
  { h: [-6, 1.2, -3.3], y: .5, e: 1.02, d: 11.5 }, { h: [-.1, .8, -4.1], y: 1.0, e: .78, d: 17 }, { h: [6, .9, -1.9], y: 1.72, e: .85, d: 13.5 }, { h: [-4.9, .7, 3.8], y: .3, e: .85, d: 17 },
  { h: [6.2, .9, .3], y: 1.6, e: .85, d: 19 }, { h: [3, 1.1, -4.9], y: .05, e: .95, d: 15 },
  // çetele: kontrol kapısı; tezgâhın önü, ikaz lambasıyla; vernik bidonu
  { h: [2.35, 1.1, 4.1], y: .3, e: 1.0, d: 8 }, { h: [4.75, 2.15, -5.8], y: -.05, e: 1.2, d: 10.5 }, { h: [7.8, .9, .9], y: .95, e: 1.0, d: 8.5 },
  // külçe sahası, arkasında pres
  { h: [-8.7, .6, -.6], y: .7, e: .86, d: 11 },
  // döküm panosu ve kompresör; tezgâhın üstündeki iğ motoru
  { h: [-9.6, 1.5, -2.7], y: .62, e: .98, d: 9.5 }, { h: [4.3, 2.7, -6.7], y: .1, e: 1.0, d: 8 }];
let sec = 0, gecis = null;
function yer(i) { const k = BAK[i], dik = innerWidth < innerHeight; let d = i ? k.d * (dik ? 1.5 : 1) : 0; if (!i) { const a = kam.aspect * (dik ? 1 : .92); d = Math.max(27, (dik ? 18.2 : 27) / (2 * Math.tan(T.MathUtils.degToRad(15)) * a)); }
  const h = new T.Vector3(...k.h); if (dik && !i) h.add(new T.Vector3(.5, 0, -.45)); return { h, p: new T.Vector3().setFromSphericalCoords(d, dik && !i ? .86 : k.e, k.y).add(h) }; }
function git(i, hemen) { sec = i; const y = yer(i); if (hemen || az || self.__elle) { kam.position.copy(y.p); kon.target.copy(y.h); kon.update(); gecis = null; } else gecis = { t: 0, p0: kam.position.clone(), h0: kon.target.clone(), ...y }; }
// Seyir: panelsiz, alçak ve yavaş dönen görünüm. Parmakla dokununca dönüş durur, kamera oyuncuda kalır
let seyirde = false, donus = null, odenen = null;
function seyirKur(x) { if (x === seyirde) return; if (x) { odenen = [ustPay, altPay]; seyirde = true; ustPay = 0; altPay = 0; orta(); const dik = innerWidth < innerHeight, d = Math.max(34, (dik ? 17.5 : 25) / (2 * Math.tan(T.MathUtils.degToRad(15)) * kam.aspect)); donus = { z: 0, d, h: new T.Vector3(-.6, 1.6, .2), e: dik ? 1.27 : 1.33 }; gecis = { t: 0, p0: kam.position.clone(), h0: kon.target.clone(), h: donus.h, p: new T.Vector3().setFromSphericalCoords(d, donus.e, .7).add(donus.h) }; if (az || self.__elle) { kam.position.copy(gecis.p); kon.target.copy(gecis.h); kon.update(); gecis = null; } }
  else { seyirde = false; donus = null; [ustPay, altPay] = odenen; orta(); git(sec); } }
function seyirDon(dt) { if (!donus || gecis || az) return; donus.z += dt; kam.position.setFromSphericalCoords(donus.d, donus.e, .7 + .8 * Math.sin(donus.z * .07)).add(donus.h); kon.target.copy(donus.h); }
kon.addEventListener('start', () => { gecis = null; donus = null; });

// Boyut ve kalite: kare süresi uzarsa çözünürlük, sonra yansıma düşer
let kalite = 2, sabit = false, tamHiz = false, yavas = 0, ustPay = 60, altPay = 250; const DPR = [1, 1.35, telefon ? 1.8 : 1.6];
function orta() { const w = innerWidth, h = innerHeight; kam.aspect = w / h; if (w >= 900) kam.setViewOffset(w, h, -w * .08, -h * .035, w, h); else kam.setViewOffset(w, h, 0, (altPay - ustPay) / 2, w, h); kam.updateProjectionMatrix(); }
function boyut() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, DPR[kalite]); cizer.setPixelRatio(d); cizer.setSize(w, h, false); kat.setPixelRatio(d); kat.setSize(w, h); parla.setSize(w * d / 2, h * d / 2); ayna.getRenderTarget().setSize(w * d * .5 | 0, h * d * .5 | 0); hac.boyut(w * d, h * d); yG.value = kalite ? 1 : 0; kap.enabled = duz.enabled = !!kalite; temiz.enabled = !kalite; kap.uniforms.px.value.set(1 / (w * d), 1 / (h * d)); dis.hafif(!kalite); orta(); }
addEventListener('resize', () => { boyut(); if (!sec && !seyirde) git(0, true); });

// Efektler
const v = new T.Vector3();
let kapiY = 0, istif = -1; const YESIL = new T.Color('#2dffa0'), KIRMIZI = new T.Color('#ff2a14');
function efekt(dt, t) {
  const g = 1 + .1 * Math.sin(t * 9) + .07 * Math.sin(t * 23.7); hac.u.ates.value.w = g; ocak.intensity = ocak.userData.g * g * (akis.dur(0) ? .5 : 1); dk.sicak.uniforms.z.value = t; dis.zaman(t); dk.kor.material.uniforms.z.value = t;
  const ac = akis.pres === 'acik' ? 1 : 0; dk.ust.position.y += ((ac ? 2.18 : 1.2) - dk.ust.position.y) * Math.min(1, dt * 5); dk.kor.material.uniforms.g.value = ac ? 0 : .8; dk.kor.visible = !ac;
  const kis = akis.is[1].kisa > 0 || akis.is[1].uc > 0; kapiY += ((kis ? .12 : akis.kapi) - kapiY) * Math.min(1, dt ? dt * (kis ? 3 : 14) : 1); cn.kapi.position.y = 1.52 + (1 - kapiY) * 1.18; const is = akis.cnc === 'isle' && !akis.dur(1); if (is) { cn.ayna.rotation.y += dt * 13; cn.kafa.position.y += (1.52 + .03 * Math.sin(t * 5) - cn.kafa.position.y) * .1; cn.kafa.position.x = AYNA.x + .28 + .12 * Math.sin(t * 1.4); } else cn.kafa.position.y += (2.0 - cn.kafa.position.y) * Math.min(1, dt * 4);
  const rt = akis.t - akis.retT < 1.6; by.lazer.material.color.copy(rt ? KIRMIZI : YESIL); by.lazer.material.opacity = rt ? .42 : .08 + .1 * Math.max(0, Math.sin(t * 2.2)); by.uyari.material.color.copy(rt ? KIRMIZI : YESIL).multiplyScalar(rt ? 3.2 : .5);
  { const g = akis.a.boya.degisim, q = akis.renkT > 0 ? 1 - akis.renkT / akis.a.boya.renkSure : akis.bidonT > 0 ? 1 - akis.bidonT / g : 1; by.bidon.visible = !!(akis.a.boya.bidon || akis.a.boya.sira); by.bidon.position.x = by.bidonX + (q < .5 ? q * 2 : 2 - q * 2) * 1.5; } // boş bidon çekilir, yenisi gelir
  [dk.lamba, cn.lamba, by.lamba].forEach((l, i) => { const d = akis.is[i].durum, k = d === 'ariza' ? 2 : d === 'calisiyor' ? 0 : 1; l(k, k === 2 ? 2 + 2.5 * (Math.sin(t * 9) > 0) : d === 'kisa' ? .4 + 4 * (Math.sin(t * 7) > 0) : 2.4); });
  { const k = akis.a.kulce ? Math.max(0, Math.min(24, Math.ceil(akis.kulce / 20))) : 7; if (k !== istif) saha.goster(istif = k); }
  { const e = akis.el, at = !!e && akis.is[0].ariza > 0; dk.pano(at, !!e?.komp, dt, t); const k = is && akis.a.mil.hiza > .1 ? .02 : 0; cn.motor.position.set(cn.motorX + k * Math.sin(t * 71), k * .6 * Math.sin(t * 57), cn.motorZ); cn.fan.rotation.y += dt * (is ? 16 : 0); } // pano ışığı, kompresör ve sarsılan iğ motoru
  const h2 = akis.h2, c2 = ek.cn; if (h2 && c2) { const dr = h2.ariza > 0 || h2.kisa > 0, i2 = h2.cnc === 'isle' && !dr; c2.kapi.position.y = 1.52 + (1 - h2.kapi) * 1.18; if (i2) { c2.ayna.rotation.y += dt * 13; c2.kafa.position.y += (1.52 - c2.kafa.position.y) * .1; c2.kafa.position.x = AYNA2.x + .28 + .12 * Math.sin(t * 1.4 + 1); } else c2.kafa.position.y += (2 - c2.kafa.position.y) * Math.min(1, dt * 4);
    c2.fan.rotation.y += dt * (i2 ? 16 : 0); c2.lamba(h2.ariza > 0 ? 2 : h2.cnc === 'bos' || dr ? 1 : 0, dr ? .4 + 4 * (Math.sin(t * 7) > 0) : 2.4); }
  if (dt <= 0) return;
  if (akis.renkT > 0) for (let n = dt * 70; n > rs(); n--) { const f = rs() < .5 ? -1 : 1; duman.at(6.6 + f * ar(.2, .7), ar(1.3, 1.9), .45 + ar(-.5, .5), -f * ar(.1, .5), ar(-1.2, -.4), ar(-.2, .2), .9, .46, .8, .86, .88, .42); } // kabin yıkanıyor
  if (akis.pres === 'dok' && !akis.dur(0) && rs() < dt * 34) { const a = ar(0, 6.28), h = ar(1, 3); kivilcim.at(KALIP.x + Math.cos(a) * .6, 1.15, KALIP.z + Math.sin(a) * .6, Math.cos(a) * h, ar(.8, 3), Math.sin(a) * h, ar(.4, 1), .05, 5, 1.7, .3, 1, 7); }
  if (rs() < dt * 16) kivilcim.at(-9.25 + ar(-.9, .9), 2.7, -6.6 + ar(-.9, .9), ar(-.25, .25), ar(.7, 1.8), ar(-.2, .3), ar(.6, 1.6), .035, 4, 1.3, .2, .9);
  if (rs() < dt * 5) duman.at(-9.25, 4.3, -6.6, ar(-.05, .25), ar(.5, .8), ar(0, .2), 3.4, .7, .62, .57, .52, .16);
  if (is) for (let i = 0; i < 3; i++) if (rs() < dt * 60) { const a = ar(-.4, 1.6); kivilcim.at(cn.kafa.position.x, 1.42, AYNA.z + .05, Math.cos(a) * ar(1, 3.4), ar(.2, 2), Math.sin(a) * ar(1, 3), ar(.18, .5), .035, 4.5, 3, 1.2, 1, 8); }
  if (akis.boyuyor && rs() < dt * 60) { const c = RENK[akis.boyuyor.renk], f = rs() < .5 ? -1 : 1; duman.at(6.6 + f * .62, ar(1.2, 1.7), .45 + ar(-.1, .1), -f * ar(.5, 1.1), ar(-.7, -.1), ar(-.35, .35), .8, .42, .3 + c.r * .7, .3 + c.g * .7, .3 + c.b * .7, .3); }
  akis.is.forEach((d, i) => { if (d.ariza > 0 && !(i ? akis.a.mil.hiza > .1 : akis.el) && rs() < dt * 22) { const [x, y, z] = YERI[i]; duman.at(x + ar(-.3, .3), y - 1.4, z + ar(-.3, .3), ar(-.15, .25), ar(.7, 1.3), ar(-.1, .2), 2.4, .85, .1, .1, .1, .42); } });
  kivilcim.adim(dt); duman.adim(dt, 2.2);
}
const etiket = {}; // ekrandaki yazıların 3D yeri
function etiketle() { const dolu = []; for (const k in etiket) { const { e, p, g, kenar } = etiket[k]; v.set(...p).project(kam); let x = (v.x * .5 + .5) * innerWidth, y = (-v.y * .5 + .5) * innerHeight; if (kenar) { x = Math.max(62, Math.min(innerWidth - 62, x)); y = Math.max(ustPay + 36, Math.min(innerHeight - altPay - 6, y)); for (const [a, b] of dolu) if (Math.abs(a - x) < 104 && Math.abs(b - y) < 36) y = b + 36; dolu.push([x, y]); } const a = g() && !gecis && v.z < 1 && x > 34 && x < innerWidth - 34 && y > ustPay + 30 && y < innerHeight - altPay; e.style.visibility = a ? 'visible' : 'hidden'; if (a) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } }

let t = 0, sira = 0, birik = 0, carp = 1, dur = false, acik = true;
const dinle = { kare: () => {}, olay: () => {} };
function ilerle(dt) { t += dt; birik += dt; while (birik >= 1 / 60) { akis.adim(1 / 60); birik -= 1 / 60; dinle.kare(1 / 60); } }
// Sahneyi oyun saatine getirir. Kayıtlardaki vardiya ile aynı ayar, aynı tohum.
function zaman(ayar, tohum, netDakika) {
  const k = tohum + JSON.stringify(ayar), h = 200 + netDakika * 60 / OLCEK; if (k !== anahtar || akis.t > h + 200) { anahtar = k; akis = new Akis(ayar, tohum); akis.olay = (...o) => dinle.olay(...o); }
  const ses = akis.olay; akis.olay = () => {}; while (akis.t < h) akis.adim(ADIM); akis.olay = ses;
}
// Beklenen olay başlayana kadar hattı ilerletir: bidon değişimi, kısa duruş ya da kapıdan geçecek yeni bidon
function bekle(k) { const ses = akis.olay; akis.olay = () => {}; for (let i = 0; i < 900 / ADIM && !k(akis); i++) akis.adim(ADIM); akis.olay = ses; }
function ciz(dt) {
  seyirDon(dt); if (gecis) { const g = gecis; g.t = Math.min(1, g.t + dt / 1.3); const e = g.t < .5 ? 4 * g.t ** 3 : 1 - (-2 * g.t + 2) ** 3 / 2; kam.position.lerpVectors(g.p0, g.p, e); kon.target.lerpVectors(g.h0, g.h, e); kam.lookAt(kon.target); if (g.t >= 1) gecis = null; } else kon.update();
  kaydet(jantlar); kisi.guncelle(t, akis); kam.updateMatrixWorld();
  // Gölge ve yansıma sırayla yenilenir: her kare ikisini birden çizmek telefonu yorar
  sira ^= 1; cizer.shadowMap.needsUpdate = !!sira || !dt; if (yG.value && (!sira || !dt)) { ayna.getReflectionCamera(kam).layers.set(0); ayna.forceUpdate = true; ayna.onBeforeRender(cizer, sahne, kam); yM.value.copy(ayna.material.uniforms.textureMatrix.value).multiply(tersA); }
  film.uniforms.z.value = t % 10; kat.render(); etiketle();
}
cizer.shadowMap.autoUpdate = false; let once = 0, etkin = 0; // etkin: kamera elle oynatılırken tam hız
kon.addEventListener('start', () => { etkin = Infinity; }); kon.addEventListener('end', () => { etkin = performance.now() + 900; });
function kare(z) {
  requestAnimationFrame(kare); if (document.hidden || !acik) { once = z; return; }
  const az30 = telefon && !tamHiz && !gecis && z > etkin; if (az30 && z - once < 30) return; // boştayken saniyede 30 kare: telefon ısınmasın
  const ham = (z - once) / 1000, dt = Math.min(.05, Math.max(0, ham)); once = z;
  const s = dur ? 0 : dt * carp; if (s) ilerle(s); efekt(s, t); ciz(dt);
  if (ham > (az30 ? .045 : .03) && ham < 2) yavas += ham > .12 ? 6 : 1; else yavas = Math.max(0, yavas - .5); if (yavas > (az30 ? 25 : 45) && kalite && !sabit) { kalite--; yavas = 0; boyut(); }
}
cub(85); await nefes(); const toplanan = topla(sahne); boyut(); vardiya(false); git(0, true);
return { hac, toplanan, goruntu(g) { sabit = g !== 'oto'; tamHiz = g === 'yuksek'; kalite = g === 'hafif' ? 0 : g === 'oto' && (navigator.deviceMemory || 8) <= 3 ? 1 : 2; yavas = 0; boyut(); }, get kalite() { return kalite; }, sahne, cizer, kam, efektAdim(dt) { ilerle(dt); efekt(dt, t); }, bilgi: () => { const i = cizer.info; i.autoReset = false; i.reset(); ciz(0); return { cizim: i.render.calls, ucgen: i.render.triangles }; }, donat, git, bekle, vardiya, zaman, dinle, etiket, kisi, ilerle, ciz: () => { efekt(0, t); ciz(0); }, basla() { if (!self.__elle) requestAnimationFrame(z => { once = z; kare(z); }); efekt(0, t); ciz(0); },
  seyir: seyirKur, get seyirde() { return seyirde; }, pay(u, a) { if (seyirde) { odenen = [u, a]; return; } ustPay = u; altPay = a; orta(); }, get akis() { return akis; }, get sec() { return sec; }, get gece() { return gece; }, get hava() { return hava; }, get dur() { return dur; }, set dur(x) { dur = x; }, set carp(x) { carp = x; }, get carp() { return carp; }, set acik(x) { acik = x; if (x) boyut(); }, bak: BAK };
}
