// Sahadaki insanlar: gerçek boy oranında (1,75 m, yaklaşık 7,5 baş), iş kıyafetli. Bakım ekibi arızada ve bakımda makinenin başına gelir.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, Yigin, kutu, silindir } from './temel.js';
import { ayrinti } from './yuzey.js';
import { MODEL } from './model.js';

// Her insan iki çizimdir: bacaklar ve belden yukarısı. Renk ve parlaklık köşelerde taşınır.
const DERI = ['#b98563', .55], LACI = ['#28364b', .9], GRI = ['#596064', .9], YELEK = ['#e4601a', .8], YESILY = ['#bccc2c', .8], BEYAZ = ['#e4e2da', .5], SARI = ['#eaae18', .38], MAVI = ['#2860a4', .38], TULUM = ['#d5d9d8', .85];
const SABIT = { serit: ['#dfe4e4', .3], cizme: ['#231d18', .6], taban: ['#121212', .8], sac: ['#211813', .6], uzunsac: ['#2c1d14', .6], dudak: ['#8a4f3d', .5], kagit: ['#f1efe6', .9] };
const mal = ayrinti(new T.MeshStandardMaterial({ vertexColors: true }), { t: 'kaba', s: 3.4, g: .16, p: .2, kir: .25, ao: true, on: c => { c.fragmentShader = c.fragmentShader.replace('roughnessFactor=clamp(roughnessFactor+', 'roughnessFactor=1.-vOz.x;roughnessFactor=clamp(roughnessFactor+'); } });
const YM = new T.MeshStandardMaterial({ color: '#e8661a', roughness: .7 }), SM = new T.MeshStandardMaterial({ color: '#dfe4e4', roughness: .35 }), CM = new T.MeshStandardMaterial({ color: '#1b1a19', roughness: .6 });
const R = new T.Color();
function ag(parcalar, renk, ek = []) {
  const l = []; for (const p of parcalar) for (const k in MODEL.insan[p]) { const g = MODEL.insan[p][k].clone(), n = g.attributes.position.count, c = new Uint8Array(n * 3), o = g.attributes.oz, [r, pr] = renk[k] || SABIT[k]; R.set(r); for (let i = 0; i < n; i++) { c.set([R.r * 255, R.g * 255, R.b * 255], i * 3); o.setX(i, 1 - pr); } g.setAttribute('color', new T.BufferAttribute(c, 3, true)); l.push(g); }
  for (const [g0, r, pr] of ek) { const g = new T.BufferGeometry(), n = g0.attributes.position.count, c = new Uint8Array(n * 3), o = new Uint8Array(n * 2), nr = new Int8Array(n * 3), q = g0.attributes.normal; R.set(r); for (let i = 0; i < n; i++) { c.set([R.r * 255, R.g * 255, R.b * 255], i * 3); o.set([(1 - pr) * 255, 255], i * 2); nr.set([q.getX(i) * 127, q.getY(i) * 127, q.getZ(i) * 127], i * 3); }
    g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', new T.BufferAttribute(nr, 3, true)); g.setAttribute('oz', new T.BufferAttribute(o, 2, true)); g.setAttribute('color', new T.BufferAttribute(c, 3, true)); g.setIndex(g0.index ? g0.index : [...Array(n).keys()]); l.push(g); }
  const m = new T.Mesh(mergeGeometries(l), mal); m.castShadow = m.receiveShadow = true; return m;
}
const BEL = .96;
export function insan({ yelek = YELEK, baret = SARI, kollar = LACI, poz = 'dur', sac = false } = {}) {
  const diz = poz === 'comel', renk = { yelek, baret, kol: kollar, pantolon: yelek === TULUM ? TULUM : LACI, deri: DERI }, ek = [];
  if (poz === 'tablet') ek.push([kutu(.21, .29, .012, .005).rotateX(-.95).translate(0, 1.165, .285), '#1b1d1f', .5], [new T.PlaneGeometry(.185, .255).rotateX(-.95).translate(0, 1.171, .29), '#9fc4cf', .25]);
  if (diz) ek.push([silindir(.012, .012, .22, 8).rotateX(1.3).translate(.07, 1.2, .5), '#aab0b2', .3]);
  const u = ag(['govde', 'bas', 'kol_' + poz, ...(sac ? ['atkuyrugu'] : [])], renk, ek); u.geometry.translate(0, -BEL, 0); const ust = new T.Group(); ust.add(u); ust.position.y = BEL;
  if (diz) { ust.position.set(0, BEL - .40, -.09); ust.rotation.x = .30; }
  const k = new T.Group(); k.add(ag([diz ? 'bacak_comel' : 'bacak'], renk), ust); k.userData.ust = ust; k.userData.y0 = ust.position.y; return k;
}

const EKIP = [[-6.15, -1.75, -2.3], [4.5, -4.72, 3.1], [4.72, .8, 1.57], [-6.6, 1.9, .5]]; // istasyon başında bakım yeri
export function insanlar(ata) {
  const yer = (o, x, z, r) => { o.position.set(x, 0, z); o.rotation.y = r; ata.add(o); return o; };
  const k = { usta: yer(insan({ yelek: YELEK, baret: SARI, poz: 'bel' }), -5.75, -1.15, -2.25), bakim: yer(insan({ yelek: YESILY, baret: MAVI, poz: 'tablet', kollar: GRI, sac: true }), 6.95, -4.35, -2.5), mudur: yer(insan({ yelek: YESILY, baret: BEYAZ, poz: 'dur', kollar: GRI }), 1.75, 1.75, -2.6),
    kalite: yer(insan({ yelek: BEYAZ, baret: BEYAZ, poz: 'tablet', kollar: BEYAZ, sac: true }), 0.7, 5.5, 2.9), boyaci: yer(insan({ yelek: TULUM, baret: BEYAZ, poz: 'dur', kollar: TULUM }), 8.75, 1.95, -2.0), depo: yer(insan({ yelek: YELEK, baret: MAVI, poz: 'tablet', kollar: LACI, sac: true }), -3.1, 5.45, 3.5), operator: yer(insan({ yelek: LACI, baret: SARI, poz: 'comel2', kollar: LACI }), 4.15, -4.72, 3.14),
    planlama: yer(insan({ yelek: YESILY, baret: BEYAZ, poz: 'tablet', kollar: LACI }), 0.7, 5.5, 2.9), satinalma: yer(insan({ yelek: YELEK, baret: BEYAZ, poz: 'dur', kollar: GRI, sac: true }), -1.75, 5.6, 3.3),
    elektrik: yer(insan({ yelek: YESILY, baret: BEYAZ, poz: 'tablet', kollar: LACI }), 6.95, -4.35, -2.5) };
  // Bakım ekibi: iki kişi, takım çantası, uyarı dubaları
  const ekip = new T.Group(); ata.add(ekip); const c = insan({ yelek: YESILY, baret: MAVI, poz: 'comel', kollar: GRI }), d = insan({ yelek: YESILY, baret: MAVI, poz: 'tablet', kollar: GRI }); c.position.set(-.3, 0, .1); d.position.set(.55, 0, -.25); d.rotation.y = -.35; ekip.add(c, d);
  const y = new Yigin().ekle(M.kirmizi, kutu(.46, .2, .24, .03), -.85, .1, -.1).ekle(M.celik, silindir(.012, .012, .3, 8), -.85, .27, -.1, 0, 0, Math.PI / 2);
  for (const x of [-1.25, 1.2]) y.ekle(YM, new T.ConeGeometry(.13, .5, 18), x, .27, -.55).ekle(SM, new T.CylinderGeometry(.062, .085, .09, 18), x, .32, -.55).ekle(CM, kutu(.34, .03, .34, .01), x, .015, -.55); y.bitir(ekip); ekip.visible = false;
  let yeri = -1;
  return { ...k, guncelle(t, akis) {
    [k.usta, k.bakim, k.mudur, d, k.kalite, k.boyaci, k.depo, k.operator, k.planlama, k.satinalma, k.elektrik].forEach((o, i) => { const u = o.userData.ust; u.rotation.y = .12 * Math.sin(t * .23 + i * 2) + .05 * Math.sin(t * .61 + i); u.position.y = o.userData.y0 + .003 * Math.sin(t * 1.6 + i); });
    { const e = akis.is[1].kisa > 0 || akis.is[1].uc > 0 ? .5 : .04, u = k.operator.userData.ust; u.rotation.x += (e - u.rotation.x) * .12; } // kısa duruşta operatör eğilip fikstürü temizler
    const i = akis.is.findIndex(q => q.ariza > 0 || q.bakim > 0); ekip.visible = i >= 0; if (i >= 0) { if (i !== yeri) { const [x, z, r] = EKIP[i]; ekip.position.set(x, 0, z); ekip.rotation.y = r; } c.userData.ust.rotation.z = .03 * Math.sin(t * 5); } yeri = i; } };
}
