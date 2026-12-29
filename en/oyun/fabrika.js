// Fabrika yönetimi kuralları: sorunu gör, düzelt, ekle, çıkar, günü çalıştır. Ekranı bilmez.
// Bütün jant sayıları akis.js simülasyonundan gelir. "kos(ayar, tohum)" bir günü koşturup sonucunu verir: testte doğrudan, telefonda parça parça.
import { ayarBirlestir, AD } from '../akis.js';
const sinir = (x, a, b) => Math.max(a, Math.min(b, x)), yuv = x => Math.round(x * 10) / 10;
export const sy = x => Math.round(x).toLocaleString('en-US').replace('-', '−'), bin = x => sy(x) + 'k TL', tl = x => sy(x * 1000) + ' TL';
// Ayarın tek bir yerini değiştirir: { yol: 'robot.1', kat | ekle | esit }
function islem(a, e) { const y = e.yol.split('.'), s = y.pop(), o = y.reduce((q, k) => q[k], a); o[s] = 'esit' in e ? structuredClone(e.esit) : e.kat ? o[s] * e.kat : o[s] + e.ekle; }
const DENEME = [71, 72], ESIK = 3; // deneme hesabı iki örnek günün ortalamasıdır, 3 jantın altındaki fark sayılmaz

export class Fabrika {
  constructor(V, d) { this.V = V; this.d = d; this.bellek = new Map(); }
  static yeni(V, { ad, dal = 'endustri' }) {
    const b = V.baslangic; return new Fabrika(V, { surum: V.surum, ad, dal, gun: 1, kasa: b.kasa, kredi: 0, stok: b.stok, saglik: [...b.saglik], var: Object.fromEntries(b.var.map(x => [x, { gun: 0, odenen: 0 }])), sorun: Object.fromEntries(b.sorun.map(x => [x, { gun: 1 }])), musteri: Object.fromEntries(b.musteri.map(x => [x, 0])), gecmis: [], defter: [], harca: 0, bitti: '', serbest: false });
  }
  urun(id) { return this.V.katalog.find(x => x.id === id); }
  ariza(id) { return this.V.sorunlar.find(x => x.id === id); }
  mus(id) { return this.V.musteriler.find(x => x.id === id); }
  dun() { return this.d.gecmis.at(-1) || this.d.ilk || null; }
  // Oyuncudan önceki gün: hiçbir şeye dokunulmadan hattın hâli
  async baslat(kos) { const v = await kos(this.ayar(), this.V.tohum), H = this.hesap(v.adet, v.saglam), yer = v.istasyon.map(q => yuzde(q.sure)); this.d.ilk = { gun: 0, adet: v.adet, saglam: v.saglam, satis: Math.round(H.satis), talep: H.talep, stok: 0, gelir: yuv(H.gelir), gider: H.gider, kar: yuv(H.kar), uretim: Math.round(H.uretim), yer, dar: this.darYer([yer]), kasa: this.d.kasa }; }

  // --- Hattın ayarı. "x": denenen değişiklik { ekle | cikar | duzelt | musteriEkle | musteriCikar | bakim } ---
  ayar(x = {}, saglik) {
    const d = this.d, a = ayarBirlestir(structuredClone(this.V.ayar)), bit = Object.keys(d.var).filter(k => k !== x.cikar); if (x.ekle) bit.push(x.ekle);
    for (const u of this.V.katalog) if (bit.includes(u.id)) for (const e of u.ayar) islem(a, e); for (const s of this.V.sorunlar) if (d.sorun[s.id] && s.id !== x.duzelt) for (const e of s.ayar) islem(a, e);
    a.hiz = a.hiz.map(q => Math.max(.15, q)); a.saglik = (saglik || d.saglik).map(q => bit.includes('bakimci') ? 1 : q); if (x.bakim !== undefined) { a.saglik[x.bakim] = 1; if (x.bakim === 1) a.saglik[4] = 1; } return a;
  }
  // --- Para. Bir günde çıkan jant sayısından o günün hesabı ---
  talep(l = Object.keys(this.d.musteri)) { return l.reduce((a, k) => a + this.mus(k).adet, 0); }
  malzeme(x = {}) { const E = this.V.ekonomi; return E.malzeme + this.V.sorunlar.reduce((a, s) => a + (this.d.sorun[s.id] && s.id !== x.duzelt && s.malzeme || 0), 0); }
  hesap(adet, saglam, x = {}, stok = 0) {
    const d = this.d, E = this.V.ekonomi, ms = Object.keys(d.musteri).filter(k => k !== x.musteriCikar).concat(x.musteriEkle || []).map(k => this.mus(k)).sort((a, b) => b.fiyat - a.fiyat), talep = ms.reduce((a, m) => a + m.adet, 0), pay = adet ? saglam / adet : 1;
    const gerek = Math.max(0, talep + E.stokEnCok * (x.deneme ? 0 : 1) - stok), sg = Math.min(saglam, gerek), ur = sg < saglam ? sg / pay : adet; let kal = Math.min(talep, sg + stok), gelir = 0; const satis = kal; for (const m of ms) { const n = Math.min(kal, m.adet); gelir += n * m.fiyat; kal -= n; } // depo dolarsa hat durur, fazla malzeme harcanmaz
    const var_ = Object.keys(d.var).filter(k => k !== x.cikar).concat(x.ekle || []).map(k => this.urun(k).gunluk || 0).reduce((a, b) => a + b, 0), sor = this.V.sorunlar.reduce((a, s) => a + (d.sorun[s.id] && s.id !== x.duzelt && s.gunluk || 0), 0);
    const g = { malzeme: ur * this.malzeme(x), boya: ur * E.boya, iscilik: E.iscilik, ek: var_, genel: E.genel + sor, ceza: (talep - satis) * E.ceza, faiz: d.kredi * E.krediFaiz + Math.max(0, -d.kasa) * E.eksiFaiz }; return { uretim: ur, satis, talep, stok: Math.max(0, sg + stok - satis), gelir, gider: g, kar: gelir - Object.values(g).reduce((a, b) => a + b, 0) };
  }
  // --- Deneme hesabı: bu değişiklik bir günde ne getirir? ---
  async ornek(x, kos, saglik) { return Promise.all(DENEME.map(async t => { const a = this.ayar(x, saglik), k = t + JSON.stringify(a); if (!this.bellek.has(k)) { const v = await kos(a, t); this.bellek.set(k, [v.adet, v.saglam, v.istasyon.map(q => yuzde(q.sure))]); } return this.bellek.get(k); })); }
  async etki(x, kos) {
    const s = x.bakim !== undefined || x.ekle === 'bakimci' || x.cikar === 'bakimci' ? undefined : [.8, .8, .8, .8, .8], once = await this.ornek({}, kos, s), sonra = 'musteriEkle' in x || 'musteriCikar' in x ? once : await this.ornek(x, kos, s), ort = (l, i) => l.reduce((a, q) => a + q[i], 0) / l.length;
    let a1 = ort(once, 0), s1 = ort(once, 1), a2 = ort(sonra, 0), s2 = ort(sonra, 1); const fark = Math.round(s2 - s1); if (Math.abs(fark) < ESIK) { a2 = a1; s2 = s1; }
    const h1 = this.hesap(a1, s1, { deneme: 1 }), h2 = this.hesap(a2, s2, { ...x, deneme: 1 }), kar = h2.kar - h1.kar, u = x.ekle && this.urun(x.ekle), m = u?.maliyet || 0;
    return { jant: Math.abs(fark) < ESIK ? 0 : fark, kar: yuv(kar), geri: m && kar > .5 ? Math.ceil(m / kar) : 0, talepte: s2 > h2.talep + 2 && fark >= ESIK, dar: this.darYer(once.map(q => q[2])) };
  }
  // Hattın çıkışını belirleyen yer: çıkışı dolu diye bekleyen son istasyonun bir sonrası
  darYer(l) { const o = i => l.reduce((a, q) => a + q[i].dolu, 0) / l.length; for (let i = 2; i >= 0; i--) if (o(i) >= 20) return i + 1; return 0; }

  // --- Kararlar: hepsi hemen olur, para o anda kasadan çıkar ---
  yaz(ad, tut, tur, id) { this.d.kasa -= tut; this.d.harca += tut; this.d.defter.push({ gun: this.d.gun, ad, tl: -tut, tur, id }); }
  yeter(t) { return t <= 0 || this.d.kasa >= t; }
  ekle(id) { const u = this.urun(id), d = this.d; if (!u || d.var[id] || !this.yeter(u.maliyet)) return false; d.var[id] = { gun: d.gun, odenen: u.maliyet }; if (id === 'tezgah2') d.saglik[4] = 1; this.yaz(u.ad, u.maliyet, 'ekle', id); return true; }
  geriDeger(id) { const v = this.d.var[id]; return !v ? 0 : v.gun === this.d.gun ? v.odenen : v.odenen * this.V.ekonomi.geriSatis; } // gün çalışmadan vazgeçilirse paranın tamamı döner
  cikar(id) { const d = this.d, u = this.urun(id); if (!d.var[id]) return false; const g = this.geriDeger(id), ayni = d.var[id].gun === d.gun; delete d.var[id]; if (ayni) { const i = d.defter.findLastIndex(x => x.id === id && x.tur === 'ekle'); if (i >= 0) d.defter.splice(i, 1); d.kasa += g; d.harca -= g; } else this.yaz(u.ad + ' removed', -g, 'cikar', id); return true; }
  duzelt(id) { const d = this.d, s = this.ariza(id); if (!d.sorun[id] || !this.yeter(s.maliyet)) return false; delete d.sorun[id]; this.yaz(`${s.ad}: ${s.duzelt.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}`, s.maliyet, 'duzelt', id); return true; }
  bakim(i) { const d = this.d, m = this.V.bakim.maliyet[i]; if (!this.yeter(m)) return false; d.saglik[i] = 1; if (i === 1) d.saglik[4] = 1; this.yaz(`${AD[i]} maintenance`, m, 'bakim', 'b' + i); return true; }
  musteriEkle(id) { if (id in this.d.musteri) return false; this.d.musteri[id] = this.d.gun; return true; }
  musteriCikar(id) { if (!(id in this.d.musteri)) return false; delete this.d.musteri[id]; return true; }
  krediAl() { const d = this.d, K = this.V.kredi; if (d.kredi + K.adim > K.enCok) return false; d.kredi += K.adim; d.kasa += K.adim; return true; }
  krediOde() { const d = this.d, t = Math.min(this.V.kredi.adim, d.kredi); if (!t || d.kasa < t) return false; d.kredi -= t; d.kasa -= t; return true; }

  // Açık sorunlar, hepsi tek listede: arızalar, yıpranan makineler, satış ile üretim arasındaki açık
  sorunlar(i) {
    const d = this.d, l = []; for (const s of this.V.sorunlar) if (d.sorun[s.id]) l.push({ id: s.id, i: s.i, ad: s.ad, ne: s.ne, dug: s.duzelt, maliyet: s.maliyet, risk: s.risk, dene: { duzelt: s.id } });
    if (!d.var.bakimci) d.saglik.slice(0, 4).forEach((q, j) => { const e = j === 1 && d.var.tezgah2 ? Math.min(q, d.saglik[4]) : q; if (e < this.V.bakim.uyari) l.push({ id: 'b' + j, i: j, ad: `${AD[j]} is worn`, ne: `Machine condition is ${Math.round(e * 100)} percent. Below 40 percent, breakdowns start.`, dug: 'Do maintenance', maliyet: this.V.bakim.maliyet[j], dene: { bakim: j } }); });
    const h = this.dun(), t = this.talep(); if (h && d.stok > 40 && h.saglam > t * .97) l.push({ id: 'stok', i: -1, ad: 'Unsold wheels are piling up', ne: `There are ${sy(d.stok)} ${/^\D?1$/.test(sy(d.stok)) ? 'wheel' : 'wheels'} in stock. The line makes ${sy(h.saglam)} a day, customers buy ${sy(t)}.`, dug: 'Find a customer', git: 'musteri' });
    else if (h && h.satis < h.talep - 5 && t > h.saglam + 5) l.push({ id: 'eksik', i: -1, ad: `Yesterday's delivery was ${sy(h.talep - h.satis)} ${/^\D?1$/.test(sy(h.talep - h.satis)) ? 'wheel' : 'wheels'} short`, ne: 'Every missing wheel costs a 300 TL penalty. Speed up the line or promise fewer wheels.', dug: 'See customers', git: 'musteri' });
    return i === undefined ? l : l.filter(x => x.i === i);
  }
  soz(i) { const d = this.d, h = this.dun(), dl = h?.yer || [], uy = k => !k || Object.entries(k).every(([a, v]) => a === 'sorun' ? d.sorun[v] : a === 'var' ? d.var[v] : a === 'dar' ? h?.dar === v : a === 'dolu' ? (dl[v]?.dolu || 0) >= 20 : true); return this.V.sozler.find(s => s.i === i && uy(s.kosul)); }

  // --- Günü çalıştır ---
  async gunKos(kos) {
    const d = this.d, V = this.V, g = d.gun, a = this.ayar(), t = V.tohum + g, haber = []; for (const id in d.sorun) { const s = this.ariza(id), p = s.patlar; if (p && g >= d.sorun[id].gun + p.sonra) { a.buyuk = p.buyuk; delete d.sorun[id]; this.yaz(s.ad.replace(/ is making noise$/, ': emergency repair'), p.maliyet, 'ariza', id); haber.push(p.metin); } }
    const v = await kos(a, t), H = this.hesap(v.adet, v.saglam, {}, d.stok), yer = v.istasyon.map(q => yuzde(q.sure)); d.kasa += H.kar; d.stok = Math.round(H.stok);
    for (const id in d.var) { const x = d.var[id], u = this.urun(id); if (x.gun === g && u.ayar.length && u.maliyet) { const w = await kos({ ...this.ayar({ cikar: id }), saglik: a.saglik, buyuk: a.buyuk }, t); x.gercek = v.saglam - w.saglam; const k = d.defter.findLast(q => q.id === id && q.tur === 'ekle'); if (k) k.gercek = x.gercek; } } // aynı gün, aynı tohum, o makine olmadan
    d.saglik = v.saglik.map((q, i) => i === 4 && !d.var.tezgah2 ? 1 : sinir(q, .05, 1));
    const h = { gun: g, adet: v.adet, saglam: v.saglam, ret: v.adet - v.saglam, satis: Math.round(H.satis), talep: H.talep, stok: d.stok, gelir: yuv(H.gelir), gider: Object.fromEntries(Object.entries(H.gider).map(([k, x]) => [k, yuv(x)])), kar: yuv(H.kar), harca: yuv(d.harca), kasa: yuv(d.kasa), uretim: Math.round(H.uretim), yer, dar: this.darYer([yer]), ariza: v.ariza.map(q => [q.i, q.dk]) }; d.gecmis.push(h); d.harca = 0; d.gun++;
    for (const s of V.sorunlar) { const n = d.gun, vakti = n === s.gun || s.tekrar && n > V.sure && (n - s.gun) % 27 === 0; if (vakti && !d.sorun[s.id]) { d.sorun[s.id] = { gun: n }; haber.push(`${AD[s.i]}: ${s.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}.`); } }
    if (d.kasa < V.ekonomi.dip && !d.serbest) d.bitti = 'iflas'; else if (d.gun > V.sure && !d.serbest) d.bitti = 'sure'; return { h, haber };
  }

  // --- Sonuç ---
  makineDeger() { return Object.values(this.d.var).reduce((a, v) => a + v.odenen * this.V.ekonomi.geriSatis, 0); }
  varlik() { return this.d.kasa - this.d.kredi + this.makineDeger(); }
  sonuc() { const d = this.d, v = this.varlik(); return d.bitti === 'iflas' ? 'iflas' : v >= this.V.esik.terfi ? 'terfi' : v >= this.V.esik.devam ? 'devam' : 'geri'; }
  doldur(t) { return t.replace(/\{(\w+)\}/g, (_, k) => ({ ad: this.d.ad.split(' ')[0], varlik: sy(this.varlik()), hedef: sy(this.V.esik.terfi), eksi: sy(-this.d.kasa) }[k] ?? '')); }
  jantMaliyeti(h = this.dun()) { return h?.uretim ? Object.values(h.gider).reduce((a, b) => a + b, 0) / h.uretim : 0; }
  yorum() {
    const d = this.d, g = d.gecmis, iyi = [], kac = [], say = f => g.filter(f).length, ort = l => l.reduce((a, h) => a + h.saglam, 0) / Math.max(1, l.length), ilk = d.ilk?.saglam ?? ort(g.slice(0, 1)), son = ort(g.slice(-3));
    son > ilk * 1.15 ? iyi.push(`You raised the line from ${sy(ilk)} ${/^\D?1$/.test(sy(ilk)) ? 'wheel' : 'wheels'} a day to ${sy(son)}.`) : kac.push(`The line started at ${sy(ilk)} ${/^\D?1$/.test(sy(ilk)) ? 'wheel' : 'wheels'} a day and ended at ${sy(son)}. A single station sets the output, and that one had to be opened up first.`);
    for (const x of d.defter) if (x.tur === 'ekle' && x.gercek !== undefined) (x.gercek >= ESIK ? iyi : kac).push(x.gercek >= ESIK ? `${x.ad}: ${sy(x.gercek)} extra ${/^\D?1$/.test(sy(x.gercek)) ? 'wheel' : 'wheels'} on the first day.` : `You paid ${bin(-x.tl)} for this: ${x.ad}. Output didn't rise on the first day. The bottleneck was somewhere else that day.`);
    for (const id of this.V.baslangic.var) { const u = this.urun(id); d.var[id]?.gun === 0 ? kac.push(`This stayed for the whole period: ${u.ad}. You paid ${bin(u.gunluk * g.length)} and it added nothing to output.`) : iyi.push(`You removed an expense that wasn't helping: ${u.ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())}, ${bin(u.gunluk)} a day.`); }
    const ceza = g.reduce((a, h) => a + h.gider.ceza, 0), dolu = say(h => h.stok > 100); if (ceza > 60) kac.push(`You paid ${bin(ceza)} in penalties for missing deliveries.`); if (dolu > 3) kac.push(`For ${dolu} ${/^\D?1$/.test(dolu) ? 'day' : 'days'} more than 100 unsold wheels sat in stock. Customers were added too late.`); if (d.defter.some(x => x.tur === 'ariza')) kac.push('The CNC spindle was making noise and the bearing wasn\'t replaced. The breakdown cost 85k TL and half a day.');
    const acik = Object.keys(d.sorun).filter(k => d.sorun[k].gun < d.gun - 3).map(k => this.ariza(k).ad.replace(/^(?!I )[A-Z](?=[a-z ])/, c => c.toLowerCase())); if (acik.length) kac.push(`Problems left unfixed: ${acik.join(', ')}.`); return { iyi, kac };
  }
}
// İstasyonun gün içinde neyle vakit geçirdiği, yüzde
const yuzde = s => { const t = Object.values(s).reduce((a, b) => a + b, 0) || 1, y = k => Math.round((s[k] || 0) / t * 100); return { calis: y('calisiyor'), bekle: y('bekle') + y('malzeme'), dolu: y('dolu'), ariza: y('ariza'), kisa: y('kisa') + y('uc'), renk: y('renk') + y('bidon') }; };
