// Bina: zemin, duvarlar, çatı ışığı ve arka plandaki donanım.
import * as T from 'three';
import { M, Yigin, kutu, silindir, boru, tuval, isik, rs, ar } from './temel.js';

export const X0 = -11, X1 = 10, Z0 = -9, Z1 = 7.6;        // zeminin sınırları (metre)
const W = X1 - X0, D = Z1 - Z0;

function zeminDokusu(izler, puruz) {
  const P = 96, w = W * P, h = D * P;
  return tuval(w, h, g => {
    const X = x => (x - X0) * P, Z = z => (z - Z0) * P;
    g.fillStyle = puruz ? '#6a6a6a' : '#8d9691'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const r = ar(8, 170), x = ar(0, w), y = ar(0, h), v = puruz ? (rs() < .5 ? 30 : 190) : (rs() < .55 ? 60 : 205), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v + 4},${v},${puruz ? .1 : .035})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 9000; i++) { const v = puruz ? 160 : rs() < .5 ? 40 : 220; g.fillStyle = `rgba(${v},${v},${v},${ar(.03, .16)})`; g.fillRect(ar(0, w), ar(0, h), ar(1, 3), ar(1, 3)); }
    g.strokeStyle = puruz ? 'rgba(210,210,210,.7)' : 'rgba(40,46,44,.42)'; g.lineWidth = 2.5; g.beginPath();
    for (let x = X0 + 3.5; x < X1; x += 3.5) { g.moveTo(X(x), 0); g.lineTo(X(x), h); } for (let z = Z0 + 3.32; z < Z1; z += 3.32) { g.moveTo(0, Z(z)); g.lineTo(w, Z(z)); } g.stroke();
    // forklift izleri
    g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.strokeStyle = puruz ? 'rgba(170,170,170,.2)' : 'rgba(25,28,27,.1)'; g.lineWidth = ar(9, 17); const z = ar(5.3, 6.9); g.beginPath(); g.moveTo(X(-11), Z(z)); g.bezierCurveTo(X(-4), Z(z + ar(-.5, .5)), X(2), Z(z + ar(-.6, .4)), X(9.6), Z(ar(5.2, 7))); g.stroke(); }
    // yol çizgileri
    const cizgi = (x0, z0, x1, z1, k = .1) => { g.fillStyle = puruz ? '#585858' : '#e0a516'; g.fillRect(X(Math.min(x0, x1)) - k * P / 2, Z(Math.min(z0, z1)) - k * P / 2, Math.abs(x1 - x0) * P + k * P, Math.abs(z1 - z0) * P + k * P); };
    cizgi(-10.6, 5.35, 9.6, 5.35); cizgi(-10.6, 7.2, 9.6, 7.2); cizgi(-3.2, -1.7, 4.6, -1.7, .07); cizgi(-3.2, 2.75, 4.6, 2.75, .07); cizgi(-3.2, -1.7, -3.2, 2.75, .07); cizgi(4.6, -1.7, 4.6, 2.75, .07);
    // robot alanları: eğik uyarı şeritleri
    for (const [x, z, a, b] of [[-5, -4.6, 1.9, 1.7], [2.3, -4.9, 1.8, 1.6], [-5.2, 2.5, 2, 1.9]]) {
      g.save(); g.beginPath(); g.rect(X(x - a / 2), Z(z - b / 2), a * P, b * P); g.rect(X(x + a / 2 - .17), Z(z - b / 2 + .17), -(a - .34) * P, (b - .34) * P); g.clip('evenodd');
      g.fillStyle = puruz ? '#606060' : '#e0a516'; g.fillRect(0, 0, w, h); g.strokeStyle = puruz ? '#606060' : '#23282a'; g.lineWidth = 11; g.beginPath(); for (let i = -40; i < 80; i++) { const q = X(x - a / 2) + i * 26; g.moveTo(q, Z(z - b / 2) - 10); g.lineTo(q - b * P, Z(z + b / 2) + 10); } g.stroke(); g.restore(); }
    if (!puruz) { g.fillStyle = 'rgba(236,238,232,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${1.15 * P}px "Saira Semi Condensed", "Arial Narrow", sans-serif`; [['1', -7.9, -.9], ['2', 5.2, -4.6], ['3', 8.6, 3.5], ['4', -3.3, 6.25]].forEach(([s, x, z]) => g.fillText(s, X(x), Z(z)));
      g.strokeStyle = 'rgba(236,238,232,.75)'; g.lineWidth = 12; for (const x of [1, 6]) { g.beginPath(); g.moveTo(X(x + .9), Z(6.28)); g.lineTo(X(x - .7), Z(6.28)); g.moveTo(X(x - .25), Z(5.95)); g.lineTo(X(x - .75), Z(6.28)); g.lineTo(X(x - .25), Z(6.61)); g.stroke(); } }
    // makine altındaki yumuşak karanlık
    if (!puruz) for (const [x, z, a, b, k = .75] of izler) for (const [bl, al] of [[46, k], [120, k * .55]]) { g.save(); g.shadowColor = `rgba(12,16,17,${al})`; g.shadowBlur = bl; g.shadowOffsetX = 9000; g.fillStyle = '#000'; g.fillRect(X(x - a / 2) - 9000, Z(z - b / 2), a * P, b * P); g.restore(); }
  }, !puruz);
}

export function bina(sahne, izler) {
  const kok = new T.Group(); sahne.add(kok);
  const zeminM = new T.MeshStandardMaterial({ map: zeminDokusu(izler, false), roughnessMap: zeminDokusu(izler, true), roughness: 1, metalness: 0, defines: { STANDARD: '', ZEMIN: '' } });
  const zemin = new T.Mesh(new T.PlaneGeometry(W, D), zeminM); zemin.rotation.x = -Math.PI / 2; zemin.position.set((X0 + X1) / 2, 0, (Z0 + Z1) / 2); zemin.receiveShadow = true; zemin.layers.set(1); kok.add(zemin);
  const y = new Yigin();
  y.ekle(M.beton, kutu(W + .5, .5, D + .5, .03), (X0 + X1) / 2 - .02, -.262, (Z0 + Z1) / 2 - .02).ekle(M.koyu, kutu(W + .1, .5, D + .1, .02), (X0 + X1) / 2, -.75, (Z0 + Z1) / 2);

  // Duvarlar: denizlik, ayaklar, lento, pencere kayıtları
  const camP = isik('#dcecf2', 1.25); camP.transparent = true; camP.opacity = .2; camP.name = 'cam'; camP.depthWrite = false;
  const H = 5.6, duvar = (uz, yer, arka, kapi) => {
    const p = (mat, w, h, d, a, yy, ic = 0, r = .02) => arka ? y.ekle(mat, kutu(w, h, d, r), a, yy, yer + ic) : y.ekle(mat, kutu(d, h, w, r), yer + ic, yy, a);
    const [a0, a1] = uz, n = Math.round((a1 - a0) / 3.4), s = (a1 - a0) / n;
    for (let i = 0; i <= n; i++) p(M.yesil, .34, H, .4, a0 + i * s, H / 2, .06);
    for (let i = 0; i < n; i++) { const c = a0 + (i + .5) * s, kp = kapi && Math.abs(c - kapi) < s / 2;
      p(M.beyaz, s, .5, .24, c, H - .25);
      if (kp) { p(M.beyaz, s, 1.3, .24, c, H - 1.15); for (const f of [-1, 1]) p(M.sari, .16, 3.8, .34, c + f * (s / 2 - .24), 1.9, .08); p(M.sari, s - .3, .18, .34, c, 3.8, .08); continue; }
      p(M.beton, s, 1.25, .26, c, .625); p(M.beyaz, s, .1, .36, c, 1.3);
      for (let k = 1; k < 5; k++) p(M.koyu, .05, H - 1.8, .07, c - s / 2 + k * s / 5, (H + .8) / 2, 0, .01);
      for (let k = 1; k < 4; k++) p(M.koyu, s, k === 2 ? .09 : .05, .07, c, 1.3 + k * (H - 1.8) / 4, 0, .01);
      const g = new T.PlaneGeometry(s - .3, H - 1.8); arka ? y.ekle(camP, g, c, (H + .8) / 2, yer - .05) : y.ekle(camP, g, yer - .05, (H + .8) / 2, c, 0, Math.PI / 2); }
    p(M.koyu, a1 - a0 + .3, .14, .46, (a0 + a1) / 2, H + .05);
  };
  duvar([X0, X1], Z0 - .12, true); duvar([Z0, Z1], X0 - .12, false, 6);

  // Arka duvar donanımı: hava kanalı, kablo tavası, raflar
  y.ekle(M.celik, boru([[-9.2, 3.6, -7.2], [-9.2, 4.75, -7.4], [-8.4, 4.95, -8.3], [-4, 4.95, -8.35], [6.8, 4.95, -8.35], [8.7, 4.9, -8.2], [9.1, 4.6, -7.4]], .3, 90));
  for (let x = -7; x < 8.5; x += 1.5) y.ekle(M.ham, new T.TorusGeometry(.315, .025, 6, 22), x, 4.95, -8.35, 0, Math.PI / 2);
  for (const [r, z, yy, mt] of [[.07, -8.62, 1.75, M.kirmizi], [.05, -8.66, 1.55, M.mavi]]) y.ekle(mt, silindir(r, r, W - .6, 10), (X0 + X1) / 2, yy, z, 0, 0, Math.PI / 2);
  const kasaR = [M.karton, M.karton, M.mavi, M.ahsap, M.gri];
  const raf = (x, z, n) => { for (let i = 0; i <= n; i++) for (const dz of [-.45, .45]) y.ekle(M.mavi, kutu(.09, 3.5, .09, .01), x + i * 2.1, 1.75, z + dz);
    for (const h of [.35, 1.45, 2.55]) for (const dz of [-.45, .45]) y.ekle(M.turuncu, kutu(n * 2.1, .13, .06, .01), x + n * 1.05, h, z + dz);
    for (let i = 0; i < n; i++) for (const h of [.42, 1.52, 2.62]) { if (rs() < .12) continue; const c = x + i * 2.1 + 1.05; y.ekle(M.ahsap, kutu(1.7, .12, .95, .01), c, h + .06, z);
      if (rs() < .5) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) y.ekle(M.celik, kutu(.36, .13, .85, .03), c - .6 + b * .4, h + .2 + a * .15, z); // alüminyum külçe
      else for (let b = 0; b < 2; b++) y.ekle(kasaR[rs() * 5 | 0], kutu(.72, ar(.45, .75), .8, .02), c - .4 + b * .8, h + .4, z); } };
  raf(-5.2, -8.1, 3);
  y.ekle(M.gri, kutu(.8, 2.1, .5), 1.7, 1.05, -8.5).ekle(M.gri, kutu(.8, 2.1, .5), 2.55, 1.05, -8.5);

  // Köprü vinç: fırının üstünde
  for (const x of [-10.3, -4.4]) y.ekle(M.koyu, kutu(.3, .3, 5, .02), x, 4.62, -6.4);
  y.ekle(M.sari, kutu(6.4, .42, .3, .03), -7.35, 5, -5.55).ekle(M.sari, kutu(6.4, .42, .3, .03), -7.35, 5, -4.75).ekle(M.koyu, kutu(.95, .4, 1.15), -8.8, 5.35, -5.15).ekle(M.celik, silindir(.2, .2, .7, 20), -8.8, 5.5, -5.15, Math.PI / 2);
  for (const d of [-.12, .12]) y.ekle(M.koyu, silindir(.018, .018, 1.3, 6), -8.8 + d, 4.4, -5.15); y.ekle(M.sari, kutu(.4, .34, .26, .06), -8.8, 3.72, -5.15).ekle(M.celik, new T.TorusGeometry(.13, .035, 8, 18, 4.4), -8.8, 3.42, -5.15, 0, 0, 2.2);

  // Orta ada: kontrol masası ve takım dolapları
  y.ekle(M.koyu, kutu(2.6, .1, 1.05, .04), .3, .95, .3).ekle(M.beyaz, kutu(.5, .9, .9), -.65, .45, .3).ekle(M.beyaz, kutu(.5, .9, .9), 1.25, .45, .3).ekle(M.siyah, kutu(.9, .03, .3, .01), .3, 1.02, .55);
  for (let i = 0; i < 3; i++) { const x = -.55 + i * .85; y.ekle(M.koyu, kutu(.8, .5, .05, .02), x, 1.45, .02, -.12).ekle(M.koyu, kutu(.08, .35, .06, .01), x, 1.15, -.02); }
  for (const [x, z] of [[-2.35, -.9], [-2.35, .05]]) { y.ekle(M.kirmizi, kutu(.6, 1.05, .85, .04), x, .62, z); for (let k = 0; k < 5; k++) y.ekle(M.celik, kutu(.03, .025, .6, .01), x + .31, .3 + k * .18, z); for (const a of [-.3, .3]) y.ekle(M.siyah, silindir(.07, .07, .06, 12), x, .07, z + a, Math.PI / 2); }
  y.ekle(M.siyah, kutu(.55, .09, .5, .04), .3, .55, 1.25).ekle(M.siyah, kutu(.5, .6, .08, .04), .3, .95, 1.5, .1).ekle(M.celik, silindir(.03, .03, .42, 10), .3, .3, 1.25).ekle(M.siyah, silindir(.27, .3, .05, 20), .3, .08, 1.25);

  // Forkliftin önündeki yüklü palet
  y.ekle(M.ahsap, kutu(1.25, .14, 1.15, .01), 4.75, .16, 6.28); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 4; c++) y.ekle(M.ham, kutu(.5, .15, .5, .03), 4.47 + a * .56, .32 + c * .165, 6 + b * .56);
  y.bitir(kok);

  // Ekranlar
  const ekran = new T.MeshBasicMaterial({ map: tuval(384, 224, (g, w, h) => { g.fillStyle = '#0d1f1f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4644'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } g.strokeStyle = '#7ff0cf'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 14; i++) g.lineTo(i * 30, 120 - Math.sin(i * .7) * 42 - i * 3); g.stroke(); g.fillStyle = '#ff9b45'; for (let i = 0; i < 8; i++) g.fillRect(18 + i * 44, h - 12, 24, -ar(14, 66)); }) });
  for (let i = 0; i < 3; i++) { const o = new T.Mesh(new T.PlaneGeometry(.73, .43), ekran); o.position.set(-.55 + i * .85, 1.45, .052); o.rotation.x = -.12; kok.add(o); }

  // Görünmeyen çatı: güneş yalnız ışıklıklardan girer
  const c = new Yigin(), yok = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), hx = (X0 + X1) / 2, hz = (Z0 + Z1) / 2;
  const ACIK = [-9.4, -4.6, .2, 5]; let once = X0 - 8;
  for (const a of ACIK) { c.ekle(yok, new T.BoxGeometry(a - 1 - once, .1, D + 14), (a - 1 + once) / 2, H + .5, hz); once = a + 1; for (let z = Z0; z < Z1 + 1; z += 2.05) c.ekle(yok, new T.BoxGeometry(2.1, .1, .14), a, H + .5, z); c.ekle(yok, new T.BoxGeometry(.08, .1, D), a, H + .5, hz); }
  c.ekle(yok, new T.BoxGeometry(X1 + 6 - once, .1, D + 14), (X1 + 6 + once) / 2, H + .5, hz); c.bitir(kok); kok.children.at(-1).castShadow = true;

  kok.children.at(-1).name = 'cati';
  return { zemin, zeminM, camP, ekran };
}
