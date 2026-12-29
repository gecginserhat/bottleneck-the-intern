// Akış: jantlar, makineler, arıza ve sayaçlar. Görüntüden bağımsız kurallar burada.
// Hız: 1 simülasyon saniyesi = OLCEK fabrika saniyesi. Ekranda hat bu yüzden 20 kat hızlı görünür.
import { yol, YOL, S, KALIP, AYNA, AYNA2, ROBOT2, PALET, yuva, Nokta, RobotIsi, ROBOTLAR, rastgele } from '../yerlesim.js';

export const AD = ['Casting', 'Machining', 'Painting', 'Shipping'], RENK_AD = ['Black', 'Bronze', 'Silver', 'Black'], OLCEK = 20, ADIM = 1 / 30;
const ARA = 1.06;
// Bir vaka ya da bir öneri bu ayarların yalnız değişen kısmını yazar.
export const VARSAYILAN = {
  hiz: [1, 1, 1, 1],            // istasyonun tamamı
  robot: [1, 1, 1, 1],          // yalnız robotun hareketleri
  isleme: 1,                    // yalnız tezgâhın kesme süresi
  asinma: [.004, .007, .002, .002], arizaSans: .35, arizaSure: [24, 60],
  oglenBakim: [0, 0, 0, 0],     // 1 ise mola sırasında bakım yapılır
  mesai: 0,                     // vardiya sonuna eklenen dakika
  // Boya: "bidon" jantta bir vernik bidonu değişir (0: hiç). Yeni bidonun ilk "ilk" jantı "ilkRet", kalanı "ret" olasılığıyla reddedilir.
  // "sira": günün partileri (renk numarası), her parti "parti" jant. Renk değişince kabin "renkSure" boyunca yıkanır.
  boya: { bidon: 0, degisim: 4.5, ilk: 0, ilkRet: 0, ret: 0, sira: null, parti: 10, renkSure: 0 },
  plan: null,                   // partilerin sipariş sırası: siparişlerin vaka dosyasındaki numaraları
  // Dökümün külçesi (jant karşılığı): vardiya başında "bas" kadar, gün içinde "gelis" { dk, adet }. null: hiç bitmez.
  kulce: null, stok: null,
  // Tezgâh: her jantta "olasilik" ile kısa duruş. Süresi simülasyon saniyesi. Duruş kaydına girmez, makinenin alarm sayacına girer.
  kisa: { olasilik: 0, sure: [6, 12] },
  // Kesici uç: "aralik" jantta bir değişir (0: aşınma hesaplanmaz), değişim "degisim" sürer. Göbek deliğindeki sapma mikron: bas + egim*n + hiz*n*n.
  takim: { aralik: 0, degisim: 18, bas: 8, egim: .5, hiz: .025, gurultu: 5, tol: 50 },
  mil: { hiza: 0, zorla: 0 },   // motor ile iğ arasındaki eksen kaçıklığı (mm). Her jantta rulmanı "zorla" kadar fazla yıpratır.
  // Tezgâh robotu "hazır" sinyalinden sonra "gecikme" kadar bekler. Sinyal ilk "titrek" sürede gidip gelir, daha erken başlayan robot alarma düşer.
  plc: { gecikme: 0, titrek: 0 },
  // Döküm panosu (amper): ocak ve kompresör kendi başına çalışıp durur. Toplam, şalterin ya da ana girişin sınırını geçince şalter atar.
  akim: null,                   // { ocak, ocakAc, ocakKapa, komp, kompAc, kompKapa, kalkis, kalkisSure, pres, sinir, ana, sure: [en az, en çok], kilit }
  ikinci: 0,                    // 1: bandın başına ikinci bir tezgâh hücresi eklenir
  saglik: null,                 // makinelerin sabahki durumu, 0-1 [döküm, tezgâh, boya, sevkiyat, ikinci tezgâh]. null: rastgele
  buyuk: null,                  // { saat, i, dk }: vardiyanın o saatinde tek büyük arıza
};
const nesne = x => x && typeof x === 'object' && !Array.isArray(x);
export const ayarBirlestir = (...l) => { const o = structuredClone(VARSAYILAN); for (const a of l) for (const k in a || {}) o[k] = Array.isArray(a[k]) ? a[k].map((x, i) => x ?? o[k][i]) : nesne(a[k]) && nesne(o[k]) ? { ...o[k], ...a[k] } : a[k]; return o; };

export class Akis {
  constructor(ayar, tohum = 1) {
    this.a = ayarBirlestir(ayar); this.r = rastgele(tohum); this.rk = rastgele(tohum * 7919 + 13); // ret ve kısa duruş ayrı zar atar, hattın akışını bozmaz
    this.jant = []; this.t = 0; this.toplam = 0; this.no = 0; this.palet = 0; this.arac = null;
    this.robot = ROBOTLAR.map(q => new RobotIsi(...q)); this.aracYer = PALET.clone();
    this.is = AD.map(() => ({ saglik: .72 + this.r() * .28, ariza: 0, bakim: 0, kisa: 0, durum: 'bekle', sure: {}, adet: 0, arizaNo: 0 }));
    this.sonBoya = -9; this.presT = 0; this.pres = 'dok'; this.cnc = 'bos'; this.cncT = 0; this.kapi = 0; this.olay = () => {}; this.kapiBekle = false; this.bidonSay = 0; this.bidonT = 0; this.retT = -9; this.basladi = false; this.sonRenk = this.a.boya.sira?.[0]; this.renkT = 0; this.boyaNo = 0; this.kulce = Infinity; this.geldi = false; this.dolu = false;
    if (this.a.ikinci) { this.robot2 = new RobotIsi(...ROBOT2); this.rh = rastgele(tohum * 613 + 3); this.h2 = { cnc: 'bos', t: 0, kapi: 0, isle: null, saglik: .8 + this.rh() * .2, ariza: 0, kisa: 0, adet: 0 }; }
    if (this.a.saglik) { this.is.forEach((d, i) => d.saglik = this.a.saglik[i]); if (this.h2) this.h2.saglik = this.a.saglik[4] ?? 1; }
    this.ro = rastgele(tohum * 104729 + 7); this.ucN = this.ro() * this.a.takim.aralik | 0; this.olculer = []; this.hazirT = 0; this.hatali = false; if (this.a.akim) this.el = { ocak: true, ocakT: this.ro() * this.a.akim.ocakAc, komp: false, kompT: (.3 + this.ro() * .7) * this.a.akim.kompKapa, kalk: 0, A: [0, 0, 0] };
  }
  f(i) { return this.a.hiz[i]; }
  dur(i) { const d = this.is[i]; return d.ariza > 0 || d.bakim > 0 || d.kisa > 0 || d.uc > 0; }
  yipran(i) { const d = this.is[i], a = this.a, zor = a.hiz[i] * (i === 1 ? a.isleme : 1); d.saglik = Math.max(0, d.saglik - (a.asinma[i] + (i === 1 ? a.mil.hiza * a.mil.zorla : 0)) * zor ** 2); if (d.saglik < .4 && this.r() < (.4 - d.saglik) * a.arizaSans) { d.ariza = a.arizaSure[0] + this.r() * (a.arizaSure[1] - a.arizaSure[0]); d.arizaNo++; this.olay('ariza', i, d.ariza); } }
  siraRenk() { const q = this.a.boya; return q.sira[Math.min(this.basladi ? this.boyaNo / q.parti | 0 : 0, q.sira.length - 1)]; }
  bakimYap(i, sure = 5) { const d = this.is[i]; if (!this.dur(i)) d.bakim = sure; }
  bant() { return this.jant.filter(j => j.d === 'bant').sort((a, b) => b.s - a.s); }
  bosMu(s) { return !this.jant.some(j => j.d === 'bant' && Math.abs(j.s - s) < ARA); }
  kuyruk(i) { const b = this.bant(); return i === 1 ? b.filter(j => j.s < S.al + .1 && j.sira > 0).length : i === 2 ? b.filter(j => j.s > S.koy - .1 && j.s < S.boya0 + .1 && j.sira > 0).length : i === 3 ? b.filter(j => j.s > S.boya1 && j.sira > 0).length : 0; }

  adim(dt) {
    this.t += dt; const [r1, r2, r3] = this.robot, a = this.a;
    this.is.forEach((d, i) => { if (d.ariza > 0 && (d.ariza -= dt) <= 0) { d.saglik = .62; this.olay('onarim', i); } if (d.bakim > 0 && (d.bakim -= dt) <= 0) d.saglik = 1; if (d.kisa > 0 && (d.kisa -= dt) <= 0) this.olay('kisaBitti', i); if (d.uc > 0 && (d.uc -= dt) <= 0) this.olay('ucBitti', i);
      d.durum = d.ariza > 0 ? 'ariza' : d.bakim > 0 ? 'bakim' : d.kisa > 0 ? 'kisa' : d.uc > 0 ? 'uc' : i === 2 && this.renkT > 0 ? 'renk' : i === 2 && this.bidonT > 0 ? 'bidon' : i === 0 && d.malzeme ? 'malzeme' : d.tikali ? 'dolu' : d.calisiyor ? 'calisiyor' : 'bekle'; d.sure[d.durum] = (d.sure[d.durum] || 0) + dt; });
    if (!this.basladi && this.t >= VARDIYA_BASI) { this.basladi = true; this.bidonSay = 0; this.boyaNo = this.jant.filter(j => j.boya > 0 && j.d !== 'palet' || j.d === 'bant' && j.s > S.boya0).length; if (a.kulce) this.kulce = a.kulce.bas; } // her vardiya yeni bidonla başlar
    if (this.bidonT > 0) this.bidonT -= dt;
    if (a.kulce?.gelis && this.basladi && !this.geldi && this.t >= VARDIYA_BASI + a.kulce.gelis.dk * 60 / OLCEK) { this.geldi = true; this.kulce += a.kulce.gelis.adet; this.olay('kulce', 0); }
    if (a.boya.sira) { if (this.renkT > 0) { if ((this.renkT -= dt) <= 0) { this.sonRenk = this.siraRenk(); this.olay('renkBitti', 2); } } else if (this.siraRenk() !== this.sonRenk && !this.jant.some(j => j.d === 'bant' && j.s > S.boya0 && j.s < S.boya1)) { this.renkT = a.boya.renkSure; this.olay('renk', 2, this.renkT); } }
    if (!this.dur(0)) r1.adim(dt * a.hiz[0] * a.robot[0]); if (!this.dur(1)) r2.adim(dt * a.hiz[1] * a.robot[1]); if (!this.dur(3)) r3.adim(dt * a.hiz[3] * a.robot[3]);

    if (this.el) this.elektrik(dt, a.akim);

    // 1. Döküm: kalıp dolar, açılır, robot kor halindeki jantı banda koyar
    const d0 = this.is[0]; d0.calisiyor = true; d0.tikali = false;
    d0.malzeme = false; if (a.kulce && this.pres === 'dok' && !this.dolu) { if (this.kulce > 0) { this.kulce--; this.dolu = true; } else { d0.malzeme = true; d0.calisiyor = false; } }
    if (!this.dur(0) && !d0.malzeme) {
      if (this.pres === 'dok' && (this.presT += dt * this.f(0)) > 3.4) { this.pres = 'acik'; this.dolu = false; this.sicak = this.yeni(); this.yipran(0); this.olay('dokum'); }
      if (this.pres === 'acik' && this.sicak && !r1.is.length && !r1.tasi) { const j = this.sicak; this.sicak = null; this.tasi(r1, j, KALIP, 0, () => { this.pres = 'dok'; this.presT = 0; d0.adet++; this.olay('bit', 0); this.olay('basla', 0); }); }
    }
    const k0 = !!(r1.tasi && r1.is[0]?.kapi); if (k0 && !this.kapiBekle) this.olay('hazir', 0); this.kapiBekle = k0;
    if (k0 && !this.bosMu(0)) d0.tikali = true;

    // 2. Tezgâh: robot yükler, kapı iner, işler, robot boşaltır
    const d1 = this.is[1], b = this.bant(); d1.tikali = false;
    const bas = b.find(j => j.s < S.al + .05 && j.s > S.al - .06 && !j.islendi);
    const hz = this.cnc === 'bos' && !r2.is.length && !this.dur(1); if (hz && a.takim.aralik && this.ucN >= a.takim.aralik) { d1.uc = a.takim.degisim; this.olay('uc', 1, this.ucN); this.ucN = 0; } this.hazirT = hz && bas && !(d1.uc > 0) ? this.hazirT + dt : 0;
    if (!this.dur(1)) {
      if (this.cnc === 'bos' && bas && !r2.is.length && this.hazirT >= a.plc.gecikme) { this.hatali = this.hazirT < a.plc.titrek && this.rk() < .45; this.cnc = 'yukle'; this.olay('basla', 1); const j = bas; this.koyma(r2, j, new Nokta().copy(j.p), AYNA, () => { j.d = 'makine'; this.isle = j; this.cnc = 'kapan'; this.cncT = 0; this.olay('yuklendi', 1); }); }
      if (this.cnc === 'kapan') { this.kapi = Math.min(1, this.kapi + dt * 2.4); if (this.kapi === 1 && !r2.tasi) { this.cnc = 'isle'; const q = a.kisa; if (q.olasilik && this.rk() < q.olasilik) { d1.kisa = q.sure[0] + this.rk() * (q.sure[1] - q.sure[0]); this.olay('kisa', 1, d1.kisa); } if (this.hatali) { this.hatali = false; d1.kisa = 9 + this.rk() * 6; this.olay('kisa', 1, d1.kisa); } } }
      if (this.cnc === 'isle') { const g = this.f(1) * a.isleme; this.cncT += dt * g; this.isle.a += dt * 13 * g; this.isle.ton = Math.max(this.isle.ton, Math.min(1, this.cncT / 2.6)); if (this.cncT > 2.6) { this.cnc = 'ac'; this.yipran(1); } }
      if (this.cnc === 'ac') { this.kapi = Math.max(0, this.kapi - dt * 2.4); if (!this.kapi && !r2.is.length) { this.cnc = 'bosalt'; if (a.takim.aralik) this.olc(this.isle); this.olay('islendi', 1); this.tasi(r2, this.isle, AYNA, S.koy, () => { this.cnc = 'bos'; d1.adet++; this.olay('bit', 1); }); } }
    }
    d1.calisiyor = this.cnc !== 'bos' || r2.is.length > 0;
    if (r2.is[0]?.kapi && !this.bosMu(S.koy)) d1.tikali = true;

    if (this.h2) this.hucre2(dt, a, d1);

    // Bant: her jant öndekini ve durma noktasını gözetir
    let on = null; const son = yolSon, v = 1.15 * dt;
    for (const j of b) {
      const ham = !j.islendi; let lim = this.h2 && ham && j.s < S.al2 + .05 && (this.h2Bos() || b.filter(q => !q.islendi && q.s > S.al2 + .05 && q.s < S.al + .1).length > 1) ? S.al2 : j.s < S.al + .05 && ham ? S.al : j.s < S.boya0 + .01 && !(this.t - this.sonBoya > 3.7 / this.f(2) && !this.dur(2) && !(this.bidonT > 0) && !(a.boya.sira && j.s <= S.boya0 && (this.renkT > 0 || this.siraRenk() !== this.sonRenk))) ? S.boya0 : son;
      if (j.s > S.boya0 && j.s < S.boya1 && this.dur(2)) lim = j.s;
      if (on && on.s - ARA < lim && !(ham && j.s < S.al + .05 && on.s > S.koy - .1)) lim = Math.min(lim, on.s - ARA);
      const y = Math.min(j.s + v, Math.max(j.s, lim)); j.dur = y - j.s < v * .3 ? 1 : 0; j.sira = j.dur ? 2.5 : (j.sira || 0) - dt;
      if (j.s <= S.boya0 && y > S.boya0) { this.sonBoya = this.t; this.yipran(2); this.olay('basla', 2); if (a.boya.sira) { j.renk = this.siraRenk(); if (this.basladi) this.boyaNo++; } this.bidonSay++; j.sirasi = this.bidonSay; if (a.boya.bidon && this.bidonSay >= a.boya.bidon) { this.bidonSay = 0; this.bidonT = a.boya.degisim; this.olay('bidon', 2); } } if (j.s < S.boya1 && y >= S.boya1) { this.is[2].adet++; if (a.boya.bidon) { const q = a.boya, ilk = j.sirasi <= q.ilk, z = this.rk(), w = this.rk(); if (z < (ilk ? q.ilkRet : q.ret)) j.ret = ilk ? (w < .88 ? 'Rough spots' : 'Runs') : ['Porosity', 'Scratch', 'Rough spots', 'Runs'][w * 4 | 0]; } this.olay('bit', 2); }
      if (j.s < S.kapi && y >= S.kapi && j.sirasi) { if (j.ret) this.retT = this.t; this.sonKapi = j.sirasi; this.olay('kontrol', 2, j); }
      j.s = y; on = j; const u = yol(j.s, j.p); j.a = j.a0 - u; const orta = (S.boya0 + S.boya1) / 2; if (j.s > orta - .5) j.boya = Math.min(1, Math.max(j.boya, j.s - orta + .5));
    }
    const d2 = this.is[2]; d2.calisiyor = b.some(j => j.s > S.boya0 && j.s < S.boya1); this.boyuyor = !this.dur(2) && b.find(j => j.s > S.boya0 + 1 && j.boya < 1); d2.tikali = !!b.find(j => j.s > S.boya0 && j.s < S.boya1 && j.dur) && !this.dur(2);

    // 4. Sevkiyat: robot palete dizer, dolan paleti araç götürür
    const d3 = this.is[3]; d3.calisiyor = !!r3.is.length || !!this.arac; const u = b[0];
    if (!this.dur(3) && u && u.s > son - .02 && !r3.is.length && !this.arac && this.palet < 8) { const i = this.palet, h = yuva(i); this.olay('basla', 3); this.koyma(r3, u, u.p.clone(), new Nokta(PALET.x + h[0], h[1], PALET.z + h[2]), () => { u.d = 'palet'; u.yuva = i; this.palet++; d3.adet++; this.olay('bit', 3); this.yipran(3); if (this.palet === 8) this.arac = { t: 0 }; }); }
    const g = this.aracYer;
    if (this.arac && !r3.tasi) { const c = this.arac; if (!this.dur(3)) c.t += dt * .5 * this.f(3); const e = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      if (c.t < 1) g.set(PALET.x, 0, PALET.z + (5.95 - PALET.z) * e(c.t)); else if (c.t < 2) g.set(PALET.x + (-13.4 - PALET.x) * e(c.t - 1), 0, 5.95);
      else { if (!c.git) { c.git = 1; const n = this.jant.length; this.jant = this.jant.filter(j => j.d !== 'palet'); this.toplam += n - this.jant.length; this.palet = 0; this.olay('sevk'); }
        if (c.t < 3) g.set(-13.4 + (PALET.x + 13.4) * e(c.t - 2), 0, 5.95); else if (c.t < 4) g.set(PALET.x, 0, 5.95 + (PALET.z - 5.95) * e(c.t - 3)); else { g.copy(PALET); this.arac = null; } } }
    for (const j of this.jant) { if (j.d === 'palet') { const h = yuva(j.yuva); j.p.set(g.x + h[0], h[1], g.z + h[2]); } j.isi = Math.max(0, j.isi - dt * (j.d === 'bant' ? .115 : .05)); }
  }
  // İkinci tezgâh: bandın başında, birincinin aynısı. İşlediği jant bantta birincinin önünden durmadan geçer.
  h2Bos() { const h = this.h2; return h.cnc === 'bos' && !this.robot2.is.length && !(h.ariza > 0 || h.kisa > 0); }
  hucre2(dt, a, d1) {
    const h = this.h2, r = this.robot2; if (h.ariza > 0 && (h.ariza -= dt) <= 0) h.saglik = .62; if (h.kisa > 0) h.kisa -= dt; if (h.ariza > 0 || h.kisa > 0) return; r.adim(dt * a.hiz[1] * a.robot[1]);
    if (h.cnc === 'bos' && !r.is.length) { const j = this.bant().find(q => !q.islendi && Math.abs(q.s - S.al2) < .06); if (j) { h.cnc = 'yukle'; this.koyma(r, j, new Nokta().copy(j.p), AYNA2, () => { j.d = 'makine'; h.isle = j; h.cnc = 'kapan'; h.t = 0; }); } }
    if (h.cnc === 'kapan') { h.kapi = Math.min(1, h.kapi + dt * 2.4); if (h.kapi === 1 && !r.tasi) { h.cnc = 'isle'; const q = a.kisa; if (q.olasilik && this.rh() < q.olasilik) h.kisa = q.sure[0] + this.rh() * (q.sure[1] - q.sure[0]); } }
    if (h.cnc === 'isle') { const g = this.f(1) * a.isleme; h.t += dt * g; h.isle.a += dt * 13 * g; h.isle.ton = Math.max(h.isle.ton, Math.min(1, h.t / 2.6)); if (h.t > 2.6) { h.cnc = 'ac'; h.saglik = Math.max(0, h.saglik - a.asinma[1] * g * g); if (h.saglik < .4 && this.rh() < (.4 - h.saglik) * a.arizaSans) h.ariza = a.arizaSure[0] + this.rh() * (a.arizaSure[1] - a.arizaSure[0]); } }
    if (h.cnc === 'ac') { h.kapi = Math.max(0, h.kapi - dt * 2.4); if (!h.kapi && !r.is.length) { h.cnc = 'bosalt'; h.isle.islendi = 1; this.tasi(r, h.isle, AYNA2, S.koy2, () => { h.cnc = 'bos'; h.adet++; d1.adet++; }); } }
  }
  // Kesici uç aşındıkça göbek deliği kayar
  olc(j) { const q = this.a.takim, n = ++this.ucN; j.sapma = Math.round(q.bas + q.egim * n + q.hiz * n * n + (this.ro() - .5) * 2 * q.gurultu); if (j.sapma > q.tol) { j.ret = 'Center bore'; j.olcu = 1; } this.olculer.push({ t: this.t, n, sapma: j.sapma }); if (this.olculer.length > 60) this.olculer.shift(); }
  // Döküm panosu: kim çalışıyor, kaç amper çekiyor, şalter atıyor mu
  elektrik(dt, q) {
    const e = this.el, d = this.is[0], oy = () => .8 + this.ro() * .4; if (d.ariza > 0) { e.ocak = true; e.ocakT = q.ocakAc; if (e.komp || e.kompT < 12) { e.komp = false; e.kompT = q.kompKapa * oy() * .6 + 12; } e.kalk = 0; e.A = [0, 0, 0]; return; }
    if ((e.ocakT -= dt) <= 0) { e.ocak = !e.ocak; e.ocakT = (e.ocak ? q.ocakAc : q.ocakKapa) * oy(); }
    if ((e.kompT -= dt) <= 0) { if (e.komp) { e.komp = false; e.kompT = q.kompKapa * oy(); } else if (!(q.kilit && e.ocak)) { e.komp = true; e.kompT = q.kompAc * oy(); e.kalk = q.kalkisSure; } }
    e.A = [e.ocak ? q.ocak : 0, e.komp ? q.komp * (e.kalk > 0 ? q.kalkis : 1) : 0, this.pres === 'dok' ? q.pres : q.pres * .4]; const top = e.A[0] + e.A[1] + e.A[2], at = top > Math.min(q.sinir, q.ana);
    if (e.komp && e.kalk === q.kalkisSure) this.olay('komp', 0, { ocak: e.ocak, at, A: Math.round(top) }); if (e.kalk > 0) e.kalk -= dt;
    if (at) { this.tepe = e.A.slice(); d.ariza = q.sure[0] + this.ro() * (q.sure[1] - q.sure[0]); d.arizaNo++; this.olay('ariza', 0, d.ariza); }
  }
  // Kayıt cihazının gördüğü sinyaller: jant var, tezgâh hazır, robot çalışıyor, iş mili dönüyor
  sinyal() { const h = this.cnc === 'bos' && !this.robot[1].is.length && !this.dur(1), t = this.hazirT; return [this.jant.some(j => j.d === 'bant' && j.s < S.al + .05 && j.s > S.al - .06), h && (t >= this.a.plc.titrek || !(t * 9 & 1)), this.robot[1].is.length > 0, this.cnc === 'isle' && !this.dur(1)]; }
  yeni() { const j = { no: this.no++, d: 'kalip', s: 0, p: KALIP.clone(), a: 0, a0: 0, isi: 1, ton: 0, boya: 0, renk: (this.no / 8 | 0) % 4 }; this.jant.push(j); return j; }
  // Al, taşı, bırak. "sBant" sayı ise bandın o noktası boşalana kadar üstünde bekler.
  tasi(r, j, al, sBant, son) { const p = new Nokta(); yol(sBant, p); this.koyma(r, j, al, p, () => { j.d = 'bant'; j.s = sBant; j.a0 = j.a + yol(sBant, new Nokta()); son(); }, sBant); }
  koyma(r, j, al, ko, son, sBant) {
    const u = .6, ust = 2.35, A = al.clone(), K = ko.clone(), up = v => v === AYNA || v === AYNA2 ? 1.98 : v === KALIP ? 2.02 : ust;
    r.git(A.x, up(al), A.z, .75, null, 1).git(A.x, A.y + u, A.z, .4, () => { r.tasi = j; j.d = 'robot'; r.is[0].ac = 0; }).git(A.x, A.y + u, A.z, .22, null, 0).git(A.x, up(al), A.z, .4);
    if (al === AYNA || al === AYNA2 || al === KALIP) r.git(...ara(r, A), .45);
    if (ko === AYNA || ko === AYNA2) r.git(...ara(r, K), .55);
    r.git(K.x, up(ko), K.z, .7);
    if (sBant !== undefined) r.is.push({ kapi: 1, x: K.x, y: up(ko), z: K.z, sure: .01, bekle: () => this.bosMu(sBant) });
    r.git(K.x, K.y + u, K.z, .4, () => { r.tasi = null; j.p.copy(K); son(); }).git(K.x, K.y + u, K.z, .2, null, 1).git(K.x, up(ko), K.z, .35);
    r.git(r.bekle.x, r.bekle.y, r.bekle.z, .7);
  }
}
const yolSon = YOL - .05;
const ara = (r, p) => { const a = Math.atan2(p.x - r.x, p.z - r.z), R = 1.45; return [r.x + Math.sin(a) * R, 2.05, r.z + Math.cos(a) * R]; };

// Bir vardiyayı baştan sona, çizmeden koşturur. Kayıt tabloları ve öneri sonuçları buradan çıkar.
export const MOLA = 3, VARDIYA_BASI = 200, SAATLER = ['09', '10', '11', '13', '14', '15', '16', '17', '18', '19', '20'];
export function vardiya(ayar, tohum) { const g = vardiyaParca(ayar, tohum); let x; while (!(x = g.next()).done); return x.value; }
// Aynı hesap, parça parça: arayüz iki parça arasında ekranı çizebilir
export function* vardiyaParca(ayar, tohum) {
  const k = new Akis(ayar, tohum), sa = 3600 / OLCEK; for (let i = 0; i < VARDIYA_BASI / ADIM; i++) { k.adim(ADIM); if (i % 400 === 399) yield; } // bant dolu başlar
  const uc = [], komp = [], saatler = [], ariza = [], kontrol = [], bidon = [], kisa = [], sevk = [], renkDeg = [], n = 8 + Math.round(k.a.mesai / 60); let h = 0;
  k.is.forEach(d => { d.adet = 0; d.sure = {}; d.arizaNo = 0; }); k.toplam = 0; let bas = k.t; const dak = () => Math.min(59, (k.t - bas) * OLCEK / 60 | 0);
  k.olay = (o, i, s) => { if (o === 'ariza') ariza.push({ saat: h, i, dk: Math.round(s * OLCEK / 60), bas: dak() }); else if (o === 'kontrol') kontrol.push({ saat: h, dk: dak(), renk: RENK_AD[s.renk], ret: s.ret || '', sira: s.sirasi }); else if (o === 'uc') uc.push({ saat: h, dk: dak(), n: s }); else if (o === 'komp') komp.push({ saat: h, dk: dak(), ...s }); else if (o === 'bidon') bidon.push({ saat: h, dk: dak() }); else if (o === 'bit' && i === 3) sevk.push(h * 60 + dak()); else if (o === 'renk') renkDeg.push({ saat: h, dk: dak(), sure: Math.round(s * OLCEK / 60) }); else if (o === 'kisa') kisa.push({ saat: h, dk: dak(), sn: s * OLCEK }); };
  for (; h < n; h++) {
    bas = k.t; const by = k.a.buyuk; if (by && by.saat === h) { k.is[by.i].ariza = by.dk * 60 / OLCEK; ariza.push({ saat: h, i: by.i, dk: by.dk, buyuk: true }); }
    if (h === MOLA) k.a.oglenBakim.forEach((b, i) => { if (b && i === 1 && k.h2) { k.h2.saglik = 1; k.h2.ariza = 0; } if (b) { k.is[i].saglik = 1; k.is[i].ariza = 0; } });
    const o = k.is.map(d => ({ adet: d.adet, sure: { ...d.sure } })); for (let i = 0; i < sa / ADIM; i++) { k.adim(ADIM); if (i % 400 === 399) yield; }
    saatler.push(k.is.map((d, i) => { const sure = {}; for (const q in d.sure) sure[q] = (d.sure[q] - (o[i].sure[q] || 0)) * OLCEK / 60; return { adet: d.adet - o[i].adet, sure }; }));
  }
  return { saglik: [...k.is.map(d => d.saglik), k.h2?.saglik ?? 1], adet: k.is[3].adet, istasyon: k.is.map(d => ({ adet: d.adet, sure: Object.fromEntries(Object.entries(d.sure).map(([q, s]) => [q, s * OLCEK / 60])) })), saatler, ariza, ikinci: k.h2?.adet || 0, kontrol, bidon, kisa, sevk, renkDeg, uc, komp, ret: kontrol.filter(x => x.ret).length, saglam: k.is[3].adet - kontrol.filter(x => x.ret).length };
}

// Arızasız, tıkır tıkır giden hatta gerçek süreler. Oyuncunun kronometresi bununla karşılaştırılır.
const sureBellek = new Map();
export function sureler(ayar) {
  ayar = { ...ayar, plan: null, stok: null, kulce: null, akim: null, mil: { hiza: 0, zorla: 0 }, takim: { ...ayar.takim, aralik: 0 }, boya: { ...ayar.boya, sira: null } }; const an = JSON.stringify(ayar); if (sureBellek.has(an)) return sureBellek.get(an);
  const k = new Akis({ ...ayar, kulce: null, boya: { ...ayar.boya, sira: null }, asinma: [0, 0, 0, 0], kisa: { ...ayar.kisa, olasilik: 0 } }, 5), bas = [], son = [], is = [[], [], [], []], ara = [[], [], [], []], ad = [[], [], []]; let yuk = 0, isl = 0, say = false;
  k.olay = (o, i) => { if (o === 'basla') { bas[i] = k.t; } else if (o === 'hazir') { if (say) is[0].push(k.t - bas[0]); } else if (o === 'yuklendi') { yuk = k.t; } else if (o === 'islendi') { isl = k.t; }
    else if (o === 'bit') { if (say) { if (i) is[i].push(k.t - bas[i]); if (son[i]) ara[i].push(k.t - son[i]); if (i === 1) { ad[0].push(yuk - bas[1]); ad[1].push(isl - yuk); ad[2].push(k.t - isl); } } son[i] = k.t; } };
  for (let i = 0; i < 420 / ADIM; i++) { say = k.t > 200; k.adim(ADIM); }
  const o = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length * OLCEK : 0; const ks = ayar.kisa?.sure || [0, 0], y = { is: is.map(o), ara: ara.map(o), adim: ad.map(o), durus: AD.map((_, i) => i === 1 ? (ks[0] + ks[1]) / 2 * OLCEK : 0), renk: [0, 0, (ayar.boya.renkSure || 0) * OLCEK, 0] }; sureBellek.set(an, y); return y;
}
