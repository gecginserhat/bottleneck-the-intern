// Kayıt tabloları: simülasyonun ürettiği vardiyaları sistem kaydına çevirir, süzer, gruplar.
import { vardiya, AD, SAATLER, RENK_AD, ayarBirlestir } from '../akis.js';
import { stokAkis, kulceGun } from './stok.js';

const dak = s => SAATLER[s.saat] + ':' + String(s.dk).padStart(2, '0'), ORT = l => l.reduce((a, b) => a + b, 0) / (l.length || 1);
// Tablo türleri: her biri bir günün vardiyasından satır üretir. Vaka dosyası türü ve süzgeçleri seçer.
const TUR = {
  uretim: { kolon: ['Day', 'Hour', 'Casting', 'Shipped'], satir: (t, x) => x.s.saatler.map((s, h) => [x.ad, SAATLER[h] + ':00', s[0].adet, s[3].adet]) },
  durus: { kolon: ['Day', 'Hour', 'Station', 'Cause', 'Minutes'], satir: (t, x) => x.s.saatler.flatMap((s, h) => t.istasyon.flatMap(i => Object.keys(t.kod).map(k => [x.ad, SAATLER[h] + ':00', AD[i], t.kod[k], Math.round(s[i].sure[k] || 0)]).filter(r => r[4] > 0))) },
  ret: { kolon: ['Day', 'Hour', 'Color', 'Painter', 'Defect', 'Count'], satir: (t, x) => x.s.kontrol.filter(k => k.ret).map(k => [x.ad, SAATLER[k.saat] + ':00', k.renk, t.ekip[k.saat < 3 ? 0 : 1], k.ret, 1]) },
  kontrol: { kolon: ['Day', 'Color', 'Painter', 'Result', 'Count'], satir: (t, x) => { const m = new Map(); for (const k of x.s.kontrol) { const r = [x.ad, k.renk, t.ekip[k.saat < 3 ? 0 : 1], k.ret ? 'Reject' : 'Good'], a = r.join('|'); m.set(a, [...r, (m.get(a)?.[4] || 0) + 1]); } return [...m.values()]; } },
  bidon: { kolon: ['Day', 'Hour', 'Change', 'Count'], satir: (t, x) => [[x.ad, SAATLER[0] + ':00', SAATLER[0] + ':00', 1], ...x.s.bidon.map(k => [x.ad, SAATLER[k.saat] + ':00', dak(k), 1])] },
  saglam: { kolon: ['Day', 'Hour', 'Good', 'Reject'], satir: (t, x) => x.s.saatler.map((s, h) => { const r = x.s.kontrol.filter(k => k.ret && k.saat === h).length; return [x.ad, SAATLER[h] + ':00', Math.max(0, s[3].adet - r), r]; }) },
  olcuret: { kolon: ['Day', 'Hour', 'Operator', 'Count'], satir: (t, x) => x.s.kontrol.filter(k => k.ret).map(k => [x.ad, SAATLER[k.saat] + ':00', t.ekip[k.saat < 4 ? 0 : 1], 1]) },
  uc: { kolon: ['Day', 'Change', 'Usage', 'Count'], satir: (t, x) => x.s.uc.map(k => [x.ad, dak(k), k.n + ' wheels', 1]) },
  atma: { kolon: ['Day', 'Hour', 'Trip', 'Minutes'], satir: (t, x) => x.s.ariza.filter(k => k.i === 0).map(k => [x.ad, SAATLER[k.saat] + ':00', SAATLER[k.saat] + ':' + String(k.bas).padStart(2, '0'), k.dk]) },
  komp: { kolon: ['Day', 'Start-up', 'Furnace', 'Breaker', 'Count'], satir: (t, x) => x.s.komp.map(k => [x.ad, dak(k), k.ocak ? 'Heating' : 'Waiting', k.at ? 'Tripped' : 'Lasted', 1]) },
  siparis: { kolon: ['Day', 'Color', 'Truck', 'Status', 'Batch'], satir: (t, x, v) => x.s.siparis.map(o => [x.ad, o.renk, v.araclar[o.arac].kisa, o.gec ? 'Late' : 'On time', 1]) },
  renk: { kolon: ['Day', 'Hour', 'Start', 'Minutes'], satir: (t, x) => x.s.renkDeg.map(k => [x.ad, SAATLER[k.saat] + ':00', dak(k), k.sure]) },
  stokkart: { kolon: ['Day', 'Movement', 'Delivery note', 'Source', 'Pallets'], satir: (t, x) => [...x.s.stok.har.map(k => [x.ad, 'In', k.i, k.kim, k.n]), [x.ad, 'Out', 'none', 'Casting', x.s.stok.cikan]] },
  kantar: { kolon: ['Day', 'Delivery note', 'Freight', 'Pallets'], satir: (t, x) => x.s.stok.har.filter(k => k.kim === 'Receiving').map(k => [x.ad, k.i, k.tur, k.n]) },
  bakiye: { kolon: ['Day', 'Pallets'], satir: (t, x) => [[x.ad, x.s.stok.sistem]] },
  tuketim: { kolon: ['Day', 'Ingots', 'Wheels'], satir: (t, x) => [[x.ad, x.s.stok.cikan, x.s.istasyon[0].adet]] },
  alarm: { kolon: ['Day', 'Hour', 'Alarm', 'Count'], satir: (t, x) => x.s.saatler.flatMap((_, h) => { const a = x.s.ariza.filter(z => z.i === 1 && z.saat === h), l = [[t.alarm.kisa, x.s.kisa.filter(k => k.saat === h).length], [t.alarm.buyuk, a.filter(z => z.buyuk).length], [t.alarm.ariza, a.filter(z => !z.buyuk).length], [t.alarm.kapak, h % 4 === 1 ? 1 : 0]]; return l.filter(k => k[1]).map(k => [x.ad, SAATLER[h] + ':00', ...k]); }) },
};
export class Kayit {
  constructor(vaka, tohum) { this.v = vaka; this.tohum = tohum; this.onbellek = new Map(); }
  // Aynı gün, aynı ayar, aynı tohum: aynı sonuç
  kos(gun, ayar) { const k = gun + JSON.stringify(ayar || {}); if (!this.onbellek.has(k)) { const a = this.gunAyar(gun, ayar), s = vardiya(a, this.tohum * 100 + gun + 50); if (this.v.siparis) this.siparisler(s, a); if (this.v.stok) s.stok = this.stok(gun, a).get(gun); this.onbellek.set(k, s); } return this.onbellek.get(k); }
  // Günün tam ayarı: siparişlerin renk sırası ve rafta o gün olan külçe burada hesaplanır
  gunAyar(gun, ayar) {
    const v = this.v, a = ayarBirlestir(v.ayar, ayar);
    if (v.siparis) { a.plan ||= v.siparis.map((_, i) => i); a.boya.sira = a.plan.map(i => RENK_AD.indexOf(v.siparis[i].renk)); }
    if (v.stok) a.kulce = kulceGun(v.stok, this.stok(gun, a).get(gun)); return a;
  }
  stok(gun, a) { return stokAkis(this.v.stok, this.v.ayar.stok, a.stok?.bas ? a.stok : null, this.tohum, Math.max(gun, 1)); }
  // Partiler sırayla dolar: k. parti, (k+1) x parti sayısı kadar jant sevk edilince biter. Araca yetişmeyen gecikmiştir.
  siparisler(s, a) { const n = a.boya.parti; s.siparis = a.plan.map((i, k) => { const o = this.v.siparis[i], bit = s.sevk[(k + 1) * n - 1] ?? null, son = this.v.araclar[o.arac].dk; return { ...o, i, sira: k + 1, bit, gec: bit === null || bit > son }; }); s.gec = s.siparis.filter(x => x.gec).length; s.degisim = s.renkDeg.length; }

  // Vakanın ölçütü: günde sevk edilen jant ya da günde ret
  deger(s) { return s[this.v.olcut?.alan || 'adet']; }
  gecmis() { return this.v.gecmis.map((g, i) => ({ ad: g.gun, not: g.not, s: this.kos(i - this.v.gecmis.length, g.ayar) })); }
  ort() { const g = this.gecmis().filter((_, i) => !this.v.gecmis[i].haric); return ORT(g.map(x => this.deger(x.s))); } // olağan dışı gün (haric) ortalamaya girmez
  gunler(biten) { return [...this.gecmis(), ...biten.map(b => ({ ad: kisaGun(this.v.gunler[b.gun - 1]), s: this.kos(b.gun, b.ayar) }))]; }
  tablo(id, biten = []) {
    const t = this.v.tablolar.find(x => x.id === id), g = this.gunler(biten);
    if (t.tur === 'belge') return { kolon: t.kolon, satir: t.satir, notlar: [] };
    if (t.tur === 'maliyet') return { kolon: t.kolon, satir: this.v.oneriler.map(o => [o.ad, o.maliyet, o.odeme === 'tek' ? 'One-time' : 'Per day']), notlar: [] };
    return { kolon: TUR[t.tur].kolon, satir: g.flatMap(x => TUR[t.tur].satir(t, x, this.v)), notlar: t.notsuz ? [] : g.filter(x => x.not).map(x => x.not) };
  }
}
export const kisaGun = g => { const [w, n, m] = g.split(' '); return `${w.slice(0, 3)} ${n} ${m.slice(0, 3)}`; };
export function suz(tablo, s) { const k = Object.entries(s || {}).filter(([, d]) => d); return tablo.satir.filter(r => k.every(([ad, d]) => r[tablo.kolon.indexOf(ad)] === d)); }
export function grupla(tablo, satir, grup, deger) { const g = tablo.kolon.indexOf(grup), d = tablo.kolon.indexOf(deger), m = new Map(); for (const r of satir) m.set(r[g], (m.get(r[g]) || 0) + r[d]); const l = [...m].map(([ad, v]) => ({ ad, v })); return grup === 'Hour' ? l.sort((a, b) => a.ad.localeCompare(b.ad)) : grup === 'Day' ? l : l.sort((a, b) => b.v - a.v); }

// Hesap formülleri vaka dosyasında yazılıdır. Burada yalnız dört işlem, parantez ve alan adları okunur.
export function formul(f, o) {
  const l = f.match(/[a-zA-Z_]\w*|[\d.]+|[-+*/()]/g); let i = 0;
  const tek = () => { const x = l[i++]; if (x === '(') { const s = top(); i++; return s; } if (x === '-') return -tek(); return /[a-zA-Z_]/.test(x[0]) ? o[x] : +x; };
  const carp = () => { let s = tek(); while (l[i] === '*' || l[i] === '/') s = l[i++] === '*' ? s * tek() : s / tek(); return s; };
  const top = () => { let s = carp(); while (l[i] === '+' || l[i] === '-') s = l[i++] === '+' ? s + carp() : s - carp(); return s; };
  return top();
}
