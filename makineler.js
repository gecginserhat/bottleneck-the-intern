// Makineler: robot kolu, döküm presi ve fırın, CNC, boya kabini, konveyör, taşıyıcı.
import * as T from 'three';
import { M, Yigin, kutu, silindir, boru, isik, tuval, ar, modelKoy } from './temel.js';
import { MODEL } from './model.js';
import { yol, YOL, KX, KZ, KALIP, AYNA, PALET, RobotIsi } from './yerlesim.js';
const PI = Math.PI, H2 = PI / 2;

// Makine levhası: gövdedeki beyaz plakanın üstüne basılı yazı
const EN = document.documentElement.lang === 'en';
function levha(ata, yazi, w, h, x, y, z, ry = 0) {
  const t = tuval(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d2b28'; let b = H * .62; do g.font = `600 ${b}px "Saira Semi Condensed", "Arial Narrow", Arial, sans-serif`; while (g.measureText(yazi).width > W * .88 && (b -= 2)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(yazi, W / 2, H * .54); });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .5 })); o.position.set(x, y, z); o.rotation.y = ry; ata.add(o);
}

export function konveyor(ata) {
  const y = new Yigin(), p = new T.Vector3(), n = Math.round((YOL + 1) / .2);
  const rulo = new T.InstancedMesh(new T.CylinderGeometry(.062, .062, 1.0, 12), M.celik, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const a = yol(i * .2 - .5, p); o.position.copy(p).y -= .27; o.rotation.set(H2, -a, 0, 'YXZ'); o.updateMatrix(); rulo.setMatrixAt(i, o.matrix); }
  rulo.castShadow = rulo.receiveShadow = true; ata.add(rulo);
  for (const f of [-1, 1]) { const pts = []; for (let s = -.6; s <= YOL + .5; s += .15) { const a = yol(s, p); pts.push([p.x + Math.sin(a) * f * .56, p.y - .25, p.z - Math.cos(a) * f * .56]); }
    const sh = new T.Shape(); sh.moveTo(-.11, -.03); sh.lineTo(.11, -.03); sh.lineTo(.11, .03); sh.lineTo(-.11, .03); // ray kesiti
    y.ekle(M.yesil, new T.ExtrudeGeometry(sh, { steps: 120, extrudePath: new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)), false, 'catmullrom', 0) })); }
  for (let s = .2; s < YOL + .3; s += 1.55) { const a = yol(s, p), dx = Math.sin(a) * .5, dz = -Math.cos(a) * .5; for (const f of [-1, 1]) y.ekle(M.koyu, kutu(.08, .6, .08, .01), p.x + dx * f, .3, p.z + dz * f).ekle(M.koyu, kutu(.2, .03, .2, .01), p.x + dx * f, .02, p.z + dz * f); y.ekle(M.koyu, kutu(.05, .05, 1, .01), p.x, .3, p.z, 0, -a, 0); }
  yol(1.6, p); y.ekle(M.mavi, silindir(.16, .16, .5, 20), p.x, .42, p.z + .3, 0, 0, H2);
  y.bitir(ata); return rulo;
}

const a1 = 1.7, a2 = 1.62, OMUZ = 1.12;
export class Robot {
  constructor(ata, x, z, bakis) {
    this.x = x; this.z = z; this.ac = 1; const k = this.kok = new T.Group(); k.position.set(x, 0, z); ata.add(k);
    const R = MODEL.robot; modelKoy(R.taban, k); this.don = modelKoy(R.don, new T.Group()); k.add(this.don);
    this.omuz = modelKoy(R.omuz, new T.Group()); this.omuz.position.y = OMUZ; this.don.add(this.omuz); this.dirsek = modelKoy(R.dirsek, new T.Group()); this.dirsek.position.z = a1; this.omuz.add(this.dirsek);
    this.bilek = new T.Group(); this.bilek.position.z = a2; this.dirsek.add(this.bilek); this.tut = modelKoy(R.tut, new T.Group()); this.bilek.add(this.tut);
    this.parmak = [0, 1, 2].map(i => { const g = new T.Group(), q = modelKoy(R.parmak, new T.Group()); g.rotation.y = i * PI * 2 / 3; g.add(q); this.tut.add(g); return q; });
    this.isle(new RobotIsi(x, z, bakis));
  }
  isle(r) { this.h = r.h; this.ac = r.ac; this.coz(); } // simülasyondaki robotun duruşunu kola uygular
  coz() { // ters kinematik: bilek hedefi h
    const dx = this.h.x - this.x, dz = this.h.z - this.z, r = Math.hypot(dx, dz), v = this.h.y - OMUZ, d = Math.min(a1 + a2 - .02, Math.max(.5, Math.hypot(r, v)));
    const u = Math.atan2(v, r) + Math.acos((a1 * a1 + d * d - a2 * a2) / (2 * a1 * d)), k = PI - Math.acos((a1 * a1 + a2 * a2 - d * d) / (2 * a1 * a2));
    this.don.rotation.y = Math.atan2(dx, dz); this.omuz.rotation.x = -u; this.dirsek.rotation.x = k; this.bilek.rotation.x = u - k; for (const p of this.parmak) p.position.z = this.ac * .09;
  }
}

export function lamba(ata, x, y, z) { // üç renkli ikaz direği
  new Yigin().ekle(M.celik, silindir(.025, .025, .4, 8), x, y + .2, z).bitir(ata);
  const r = ['#3dff8a', '#ffb52e', '#ff3b24'].map((c, i) => { const m = new T.MeshBasicMaterial({ color: c }), o = new T.Mesh(silindir(.075, .075, .13, 16), m); o.position.set(x, y + .46 + i * .14, z); ata.add(o); return { m, c: new T.Color(c) }; });
  return (i, guc) => r.forEach((q, k) => q.m.color.copy(q.c).multiplyScalar(k === i ? guc : .13));
}

export function dokum(ata) {
  const y = new Yigin(), sicak = new T.ShaderMaterial({ uniforms: { z: { value: 0 }, g: { value: 1 } }, vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 w;uniform float z,g;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=w.xz*3.+w.y*2.;float k=n(p+vec2(z*.25,-z*.18))*.6+n(p*2.3-z*.3)*.4;vec3 c=mix(vec3(1.5,.16,.01),vec3(5.,2.1,.45),smoothstep(.25,.8,k));gl_FragColor=vec4(c*g,1.);}' });
  // Ergitme ocağı ve prese metal akıtan oluk
  const fx = -9.25, fz = -6.6, yer = (parca, x, yy, z, rx = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, yy, z); g.rotation.set(rx, ry, 0); modelKoy(parca, g, true); ata.add(g); return g; };
  yer(MODEL.ocak.govde, fx, 0, fz); yer(MODEL.ocak.oluk, -8.35, 2.32, -4.95, .13, .42);
  y.ekle(sicak, new T.CircleGeometry(1.08, 36).rotateX(-H2), fx, 2.56, fz).ekle(sicak, kutu(.46, .42, .06, .03), fx + .98, 1.25, fz + .98, 0, PI / 4).ekle(sicak, kutu(.34, .05, 2.5, .01), -8.35, 2.36, -4.95, .13, .42);
  // Döküm presi: dört kolon, sabit alt ve inen üst kalıp
  const [px, , pz] = KALIP.toArray(); yer(MODEL.pres.govde, px, 0, pz); y.ekle(isik('#8ff5d6', .9), new T.PlaneGeometry(.4, .32), px + 1.0, 1.6, pz + 1.498); levha(ata, EN ? 'CASTING PRESS' : 'DÖKÜM PRESİ', .50, .115, px, 3.33, pz + .94);
  y.bitir(ata);
  const ust = modelKoy(MODEL.pres.ust, new T.Group()); ust.position.set(px, 1.2, pz); ata.add(ust);
  const kor = new T.Mesh(new T.CylinderGeometry(.6, .6, .07, 36, 1, true), sicak.clone()); kor.position.set(px, 1.14, pz); ata.add(kor);
  // Döküm panosu ve kompresör: sol duvarın önünde
  const p = new Yigin(), wx = -10.55, wz = -3.55; p.ekle(M.gri, kutu(.5, 2.05, 1.5, .03), wx, 1.12, wz).ekle(M.koyu, kutu(.52, .1, 1.52, .01), wx, .06, wz); for (const s of [-.37, .37]) p.ekle(M.gri, kutu(.03, 1.86, .7, .01), wx + .26, 1.14, wz + s).ekle(M.siyah, kutu(.04, .22, .035, .01), wx + .29, 1.15, wz + s * .16);
  p.ekle(M.sari, kutu(.012, .16, .16, .002), wx + .282, 1.75, wz + .37).ekle(M.siyah, kutu(.05, .2, .12, .01), wx + .3, 1.42, wz - .37).ekle(M.koyu, kutu(.06, .06, 1.9, .01), wx, 3.1, wz).ekle(M.koyu, kutu(.12, 1.1, .3, .01), wx - .1, 2.65, wz);
  const cx = -10.25, cz = -2.05; p.ekle(M.mavi, silindir(.3, .3, 1.05, 28), cx, .52, cz, H2).ekle(M.mavi, new T.SphereGeometry(.3, 24, 12).scale(1, 1, .4), cx, .52, cz + .525).ekle(M.mavi, new T.SphereGeometry(.3, 24, 12).scale(1, 1, .4), cx, .52, cz - .525).ekle(M.koyu, kutu(.42, .07, 1, .02), cx, .84, cz).ekle(M.koyu, silindir(.15, .15, .36, 20), cx, 1.02, cz - .28, H2).ekle(M.celik, kutu(.24, .34, .24, .04), cx, 1.05, cz + .2); for (const a of [-.2, .2]) for (const c of [-.35, .35]) p.ekle(M.koyu, kutu(.06, .3, .06, .01), cx + a, .14, cz + c);
  p.bitir(ata); const kasnak = new T.Group(); new Yigin().ekle(M.koyu, new T.TorusGeometry(.2, .03, 8, 24)).ekle(M.koyu, kutu(.4, .035, .03, .005)).ekle(M.koyu, kutu(.035, .4, .03, .005)).bitir(kasnak); kasnak.rotation.y = H2; kasnak.position.set(cx + .18, 1.05, cz + .2); ata.add(kasnak);
  const isikci = (z, r) => { const o = new T.Mesh(new T.SphereGeometry(.05, 14, 10), new T.MeshBasicMaterial({ color: r })); o.position.set(wx + .31, 1.9, wz + z); ata.add(o); return o.material.color; }, yesilI = isikci(-.45, '#1d6b43'), kirI = isikci(-.28, '#5a120b'), kompI = isikci(.3, '#5a4708'), renk = (c, r, g) => c.set(r).multiplyScalar(g);
  const pano = (at, komp, dt, t) => { renk(yesilI, '#2dffa0', at ? .15 : 1.6); renk(kirI, '#ff2a14', at ? 2 + 2 * (Math.sin(t * 9) > 0) : .25); renk(kompI, '#ffb400', komp && !at ? 2.4 : .25); if (komp && !at) kasnak.rotation.x += dt * 14; };
  return { pano, sicak, ust, kor, lamba: lamba(ata, px + .35, 3.64, pz + .85) };
}

export function cnc(ata, merkez = AYNA) {
  const [x, , z] = merkez.toArray(), y = new Yigin(), d = 2.3, cz = z - .1, on = cz + d / 2, P = MODEL.tezgah, yer = (parca, px, py, pz, sabit) => { const g = modelKoy(parca, new T.Group(), sabit); g.position.set(px, py, pz); ata.add(g); return g; };
  yer(P.govde, x, 0, cz, true); y.ekle(isik('#cfe9e4', 1.5), kutu(1.9, .05, .1, .01), x - .4, 2.17, cz + .5).bitir(ata); // iç aydınlatma
  // İğ motoru: tezgâhın üstünde, kaplinle iğe bağlı
  const fan = new T.Group(), motorX = x - .3, motorZ = cz - .3, motor = yer(P.motor, motorX, 0, motorZ);
  new Yigin().ekle(M.koyu, silindir(.17, .17, .03, 20), 0, 0, 0).ekle(M.celik, kutu(.3, .02, .05, .005), 0, .025, 0).ekle(M.celik, kutu(.05, .02, .3, .005), 0, .025, 0).bitir(fan); fan.position.set(0, 3.735, 0); motor.add(fan);
  const ayna = yer(P.ayna, x, .97, z), kafa = yer(P.kafa, x, 1.75, z), kapi = yer(P.kapi, x - .42, 1.52, on + .035); kapi.add(new T.Mesh(new T.BoxGeometry(1.92, .96, .02), M.cam));
  const ekran = new T.Mesh(new T.PlaneGeometry(.5, .48), new T.MeshBasicMaterial({ map: tuval(128, 128, g => { g.fillStyle = '#0c2a33'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#79e3ff'; for (let i = 0; i < 9; i++) g.fillRect(10, 12 + i * 12, ar(20, 80), 5); g.fillStyle = '#ffd36b'; g.fillRect(96, 12, 20, 100); }) })); ekran.position.set(x + 1.28, 1.83, on + .06); ata.add(ekran);
  const ic = new T.PointLight('#d8f2ee', 5, 4, 1.6); ic.position.set(x - .4, 2, z + .4); ata.add(ic);
  return { motor, fan, motorX, motorZ, ayna, kafa, kapi, ic, x0: kapi.position.x, lamba: lamba(ata, x + 1.35, 2.75, cz + .7) };
}

export function boya(ata) {
  const y = new Yigin(), x = KX, z0 = -1.55, z1 = 2.45, c = (z0 + z1) / 2, u = z1 - z0, w = 2.3;
  const kg = modelKoy(MODEL.kabin.govde, new T.Group(), true); kg.position.set(x, 0, c); ata.add(kg); for (const f of [-1, 1]) levha(ata, EN ? 'PAINT BOOTH' : 'BOYA KABİNİ', .96, .19, x, 2.42, c + f * (u / 2 + .05 + .072), f > 0 ? 0 : PI);
  for (const f of [-1, 1]) y.ekle(M.cam, new T.BoxGeometry(.03, 1.5, u - .2), x + f * w / 2, 1.5, c).ekle(isik('#fff3dc', 2.2), kutu(.08, .06, u - .5, .01), x + f * .8, 2.62, c);
  for (let i = 0; i < 3; i++) { const g = modelKoy(MODEL.kabin.varil, new T.Group(), true); g.position.set(x + 1.75, 0, z0 + .6 + i * .62); g.rotation.y = i * .7 - .4; ata.add(g); y.ekle(M.siyah, boru([[x + 1.75, 1.0, z0 + .6 + i * .62], [x + 1.6, 1.35, z0 + .6 + i * .62], [x + 1.25, 1.4 + i * .1, z0 + .9 + i * .3]], .025, 16)); }
  y.bitir(ata);
  const ic = new T.PointLight('#ffe9c4', 9, 5, 1.6); ic.position.set(x, 2.2, c); ata.add(ic);
  // Kontrol kapısı: boya sonrası lazer ölçüm
  const g = new Yigin(), gx = 2.2; for (const f of [-1, 1]) g.ekle(M.koyu, kutu(.2, 2.1, .2, .03), gx, 1.05, KZ + f * .85); g.ekle(M.koyu, kutu(.3, .3, 2, .05), gx, 2.15, KZ).ekle(M.celik, kutu(.18, .2, .3, .03), gx, 1.93, KZ).ekle(isik('#2dffa0', 3), kutu(.02, .02, 1.5, .005), gx, 1.99, KZ); g.bitir(ata);
  const lazer = new T.Mesh(new T.PlaneGeometry(1.05, 1).rotateY(H2), new T.MeshBasicMaterial({ color: '#2dffa0', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); lazer.position.set(gx, 1.48, KZ); lazer.layers.set(1); ata.add(lazer);
  const uyari = new T.Mesh(kutu(.16, .16, .5, .03), new T.MeshBasicMaterial({ color: '#2dffa0' })); uyari.position.set(gx + .16, 2.17, KZ + .75); ata.add(uyari);
  // Kullanılan vernik bidonu: ayrı parça, değişince çekilip yenisi gelir
  const bidon = new T.Group(), bidonX = x + 1.75; new Yigin().ekle(M.sari, silindir(.25, .25, .74, 24), 0, .42, 0).ekle(M.celik, silindir(.26, .26, .04, 24), 0, .81, 0).ekle(M.koyu, silindir(.256, .256, .1, 24), 0, .42, 0).ekle(M.koyu, kutu(.62, .05, .62, .01), 0, .025, 0).ekle(M.siyah, boru([[0, .82, 0], [-.05, 1.35, -.1], [-.35, 1.5, -.25]], .025, 14)).bitir(bidon); bidon.position.set(bidonX, 0, z0 + 2.62); ata.add(bidon);
  return { ic, merkez: new T.Vector3(x, 1.4, c), lamba: lamba(ata, x + .95, 2.8, z1 - .25), lazer, uyari, bidon, bidonX };
}

const KULCE = new T.MeshStandardMaterial({ color: '#c3c8ca', roughness: .36, metalness: .85 });
// Pres yanındaki külçe sahası: her palette dört sıra alüminyum külçe. goster(n) sahada n palet bırakır.
export function kulceSahasi(ata, x, z) {
  const g = new T.Group(), p = []; g.position.set(x, 0, z); ata.add(g); const cizgi = new Yigin(); for (const [a, b, w, d] of [[0, -1.72, 2.6, .06], [0, 1.72, 2.6, .06], [-1.3, 0, .06, 3.5], [1.3, 0, .06, 3.5]]) cizgi.ekle(M.sari, kutu(w, .008, d, .002), a, .006, b); cizgi.bitir(g);
  const y = new Yigin(), tek = new T.Group(), n = 24, o = new T.Object3D(); for (const q of [-.38, 0, .38]) y.ekle(M.ahsap, kutu(.98, .07, .1, .01), 0, .04, q); for (const q of [-.4, -.2, 0, .2, .4]) y.ekle(M.ahsap, kutu(.13, .025, .9, .006), q, .09, 0);
  for (let s = 0; s < 4; s++) for (let j = 0; j < 5; j++) { const e = -.36 + j * .18, h = .14 + s * .082; if (s % 2) y.ekle(KULCE, kutu(.86, .07, .14, .02), 0, h, e); else y.ekle(KULCE, kutu(.14, .07, .84, .02), e, h, 0); } y.bitir(tek);
  tek.traverse(k => { if (!k.isMesh) return; const m = new T.InstancedMesh(k.geometry, k.material, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) { o.position.set(i % 2 ? .62 : -.62, (i / 6 | 0) * .44, -1.12 + (i % 6 >> 1) * 1.12); o.rotation.y = ((i * 7) % 5 - 2) * .012; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } g.add(m); p.push(m); });
  return { grup: g, goster(n) { p.forEach(m => { m.count = n; m.visible = n > 0; }); } };
}
export function tasiyici(ata) { // paleti götüren alçak robot araç
  const g = new T.Group(), y = new Yigin();
  y.ekle(M.koyu, kutu(1.9, .2, 1.9, .08), 0, .17, 0).ekle(M.sari, kutu(1.94, .06, 1.94, .03), 0, .17, 0).ekle(M.celik, kutu(1.5, .05, 1.5, .02), 0, .3, 0).ekle(isik('#58d8ff', 2.4), kutu(1.2, .04, .02, .005), 0, .22, .965).ekle(isik('#58d8ff', 2.4), kutu(.02, .04, 1.2, .005), .965, .22, 0);
  for (let i = 0; i < 5; i++) y.ekle(M.ahsap, kutu(.3, .04, 1.86, .005), -.76 + i * .38, .52, 0); for (const a of [-.8, 0, .8]) y.ekle(M.ahsap, kutu(.16, .14, 1.86, .005), a, .42, 0).ekle(M.ahsap, kutu(1.86, .03, .16, .005), 0, .5, a);
  y.bitir(g); g.position.copy(PALET); ata.add(g); return g;
}

export function citler(ata) { // robot hücrelerinin tel çitleri
  const t = tuval(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.strokeRect(0, 0, 64, 64); }, false); t.wrapS = t.wrapT = T.RepeatWrapping;
  const y = new Yigin(), tel = new T.MeshStandardMaterial({ color: '#1c2021', roughness: .6, alphaMap: t, transparent: true, depthWrite: false, side: T.DoubleSide });
  const cit = (x0, z0, x1, z1) => { const u = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(u / 1.5)), a = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) y.ekle(M.sari, kutu(.07, 1.75, .07, .01), x0 + (x1 - x0) * i / n, .87, z0 + (z1 - z0) * i / n);
    const g = new T.PlaneGeometry(u, 1.4), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u * 9, uv.getY(i) * 12.6); y.ekle(tel, g, (x0 + x1) / 2, .95, (z0 + z1) / 2, 0, a); };
  cit(-8.7, 1.3, -4.1, 1.3); cit(-4.1, 1.3, -4.1, 3.3); y.bitir(ata);
  // Döküm hücresinin çiti ayrı durur: ikinci tezgâh gelince sökülür
  y.m.clear(); const g = new T.Group(); cit(-4.5, -6.9, -.4, -6.9); cit(-.4, -6.9, -.4, -4.1); y.bitir(g); ata.add(g); return g;
}
// Sonradan eklenen donanım: kapalı su soğutucu, ikinci boya seti, forklift
export function sogutucu(ata, x, z) {
  const y = new Yigin(); y.ekle(M.koyu, kutu(1.5, .16, 1, .03), x, .08, z).ekle(M.beyaz, kutu(1.4, 1.3, .9, .06), x, .82, z).ekle(M.mavi, kutu(1.42, .16, .92, .03), x, 1.3, z).ekle(M.siyah, kutu(.5, .34, .03, .01), x - .35, .95, z + .46);
  for (const f of [-.34, .34]) y.ekle(M.koyu, silindir(.27, .27, .14, 24), x + f, 1.54, z).ekle(M.celik, silindir(.08, .08, .16, 14), x + f, 1.55, z); for (let i = 0; i < 5; i++) y.ekle(M.ham, kutu(.5, .03, .02, .005), x + .36, .5 + i * .1, z + .455);
  y.ekle(M.mavi, boru([[x - .7, .5, z], [x - 1, .5, z + .1], [x - 1.15, .8, z + .9], [x - 1.2, 1.1, z + 1.7]], .05, 30)).ekle(M.kirmizi, boru([[x - .7, .3, z + .15], [x - .95, .3, z + .3], [x - 1.05, .6, z + 1], [x - 1.1, .9, z + 1.7]], .05, 30)); return y.bitir(ata);
}
export function boyaSeti(ata, x, z) {
  const y = new Yigin(); y.ekle(M.koyu, kutu(.95, .1, .95, .02), x, .05, z).ekle(M.beyaz, kutu(.8, 1.25, .7, .05), x, .75, z).ekle(M.turuncu, kutu(.82, .14, .72, .03), x, 1.2, z).ekle(M.siyah, kutu(.02, .3, .36, .01), x - .41, .95, z).ekle(M.celik, silindir(.2, .2, .5, 22), x, 1.64, z).ekle(M.ham, silindir(.06, .16, .12, 18), x, 1.95, z);
  for (const f of [-.2, .2]) y.ekle(M.siyah, boru([[x - .3, 1.3, z + f], [x - .7, 1.7, z + f], [x - 1.05, 1.62, z + f * 1.6]], .028, 20)).ekle(M.turuncu, silindir(.05, .07, .3, 14), x - 1.12, 1.6, z + f * 1.6, 0, 0, H2); return y.bitir(ata);
}
export function forklift(ata, x, z, a) {
  const g = modelKoy(MODEL.forklift.govde, new T.Group(), true), y = new Yigin(); g.position.set(x, 0, z); g.rotation.y = a; ata.add(g);
  y.ekle(isik('#ffb020', 1.8), silindir(.06, .06, .1, 12), -.62, 2.26, 0); for (const f of [-.4, .4]) y.ekle(isik('#fff2d8', 1.1), silindir(.05, .05, .012, 14), .46, 1.8, f, 0, 0, H2); return y.bitir(g);
}
